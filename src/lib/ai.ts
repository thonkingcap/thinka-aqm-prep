// One-shot Claude calls on the student's key: marking written answers, and designing a custom practice set.
// Both force a single tool call so the output is structured; the parsing lives in aiParse.ts (tested offline).
import type Anthropic from "@anthropic-ai/sdk";
import { makeClient, explainError, isModelError } from "./claude.ts";
import { providerFor, resolveModel } from "./provider.ts";
import { addUsage } from "./spend.ts";
import { logClaude, type ClaudeFeature } from "./usage.ts";
import type { CustomSpec } from "./sets.ts";
import type { WorkbookGrade } from "./grade.ts";
import type { ReadWorkbook } from "./xlsxRead.ts";
import { CHECK_SYSTEM, CHECK_TOOL, checkId, checkPrompt, parseCheck, type CheckResult } from "./gradeCheck.ts";
import {
  MARK_TOOL, MARK_SYSTEM, markPrompt, parseMarks, BLANK_MARK, isBlank, RECALL_SYSTEM, recallPrompt,
  DESIGN_TOOL, DESIGN_SYSTEM, designPrompt, specFromDesign,
  COACH_TOOL, COACH_SYSTEM, coachPrompt, parseAdvice,
  EXAM_TOOL, EXAM_SYSTEM, examPrompt, parseExamWritten, type ParsedWritten,
  type WrittenItem, type WrittenMark, type CoachAdvice,
} from "./aiParse.ts";

export type { WrittenItem, WrittenMark, CoachAdvice };

type Tool = { name: string; description: string; input_schema: Anthropic.Messages.Tool.InputSchema };

/** Models that refused a forced tool_choice this visit. */
const AUTO_ONLY = new Set<string>();
/** A 400 saying this model doesn't support tool_choice "tool"/"any" (it may arrive through this site's proxy as text). */
export function isToolChoiceError(e: unknown): boolean {
  const status = (e as { status?: number })?.status;
  const text = e instanceof Error ? e.message : String(e);
  return (status === 400 || /\b400\b/.test(text)) && /tool_choice/i.test(text) && /not supported/i.test(text);
}

/** How each model takes "thinking off": Sonnet 5.5 refuses "disabled" and wants "between_tools"; Opus 5.5, Fable
 * and Mythos can't turn it off at all (leave the field out); the rest take "disabled". Learned per model this visit. */
type NoThink = "disabled" | "between_tools" | "omit";
const NO_THINK = new Map<string, NoThink>();
export function noThinkFor(model: string): NoThink {
  const known = NO_THINK.get(model);
  if (known) return known;
  if (/^claude-sonnet-5-5/.test(model)) return "between_tools";
  if (/^claude-(opus-5-5|fable|mythos)/.test(model)) return "omit";
  return "disabled";
}
/** A 400 about the thinking setting (e.g. "To turn thinking off on this model, send between_tools…"). */
export function isThinkingError(e: unknown): boolean {
  const status = (e as { status?: number })?.status;
  const text = e instanceof Error ? e.message : String(e);
  return (status === 400 || /\b400\b/.test(text)) && /thinking/i.test(text);
}
/** After a thinking 400, the form to try next: the one the error names, else leave thinking out. */
export function nextNoThink(e: unknown, tried: NoThink): NoThink | null {
  if (tried === "omit") return null;
  const text = e instanceof Error ? e.message : String(e);
  return tried !== "between_tools" && /between_tools/.test(text) ? "between_tools" : "omit";
}

/** One request that must answer with `tool`; returns the tool's input object. */
async function forcedToolCall(feature: ClaudeFeature, apiKey: string, keyFp: string, system: string, user: string, tool: Tool, maxTokens: number, signal?: AbortSignal, opts: { noThinking?: boolean } = {}): Promise<unknown> {
  let p = providerFor(apiKey);
  logClaude(feature);
  const client = makeClient(apiKey);
  let msg: Anthropic.Messages.Message;
  // Newer models (and some gateways) refuse a forced tool_choice with a 400. Then the tool is offered with
  // tool_choice "auto" and the prompt says to call it, which those models follow.
  const send = () => {
    const forced = !AUTO_ONLY.has(p.model);
    // The shared key's model thinks by default; on a long input that can spend the whole budget before the tool
    // call. Turn it off in the form this model takes; where it can't be turned off, give thinking its own room.
    const nt = opts.noThinking ? noThinkFor(p.model) : null;
    const thinking = nt === "disabled" ? { thinking: { type: "disabled" as const } }
      : nt === "between_tools" ? { thinking: { type: "between_tools" } as unknown as Anthropic.Messages.ThinkingConfigParam }
      : {};
    return client.messages.create(
      {
        model: p.model,
        max_tokens: nt === "omit" ? maxTokens + 6000 : maxTokens,
        system: forced ? system : `${system}\n\nAnswer only by calling the ${tool.name} tool, once, with no text before or after it.`,
        tools: [tool],
        tool_choice: forced ? { type: "tool", name: tool.name } : { type: "auto" },
        ...thinking,
        messages: [{ role: "user", content: user }],
      },
      { signal },
    );
  };
  // Up to three tries: a refused forced tool_choice switches to "auto"; a refused thinking setting switches
  // to the form the model takes. Each is remembered for this model, so later calls get it right first time.
  const sendOrAuto = async () => {
    for (let tries = 0; ; tries++) {
      try { return await send(); } catch (e) {
        if (signal?.aborted || tries >= 2) throw e;
        if (isToolChoiceError(e) && !AUTO_ONLY.has(p.model)) { AUTO_ONLY.add(p.model); continue; }
        if (opts.noThinking && isThinkingError(e)) {
          const next = nextNoThink(e, noThinkFor(p.model));
          if (next) { NO_THINK.set(p.model, next); continue; }
        }
        throw e;
      }
    }
  };
  try {
    try {
      msg = await sendOrAuto();
    } catch (e) {
      // The key can't use this model: pick one it can and try once more.
      if (signal?.aborted || !isModelError(e)) throw e;
      await resolveModel(apiKey);
      p = providerFor(apiKey);
      msg = await sendOrAuto();
    }
  } catch (e) {
    if (signal?.aborted) throw new Error("Stopped.");
    throw new Error(explainError(e, p));
  }
  addUsage(keyFp, msg.usage);
  const block = msg.content.find((b) => b.type === "tool_use" && b.name === tool.name);
  if (!block || block.type !== "tool_use") {
    if (msg.stop_reason === "refusal") throw new Error("Claude declined this request.");
    throw new Error("Claude didn't return a usable answer. Try again.");
  }
  return block.input;
}

/**
 * Marks written answers against the model answer and key points, in one call. Returns one mark per item,
 * in input order. Blank answers are marked 0 locally and never sent.
 */
export async function markWritten(apiKey: string, keyFp: string, items: WrittenItem[], signal?: AbortSignal): Promise<WrittenMark[]> {
  const toSend = items.filter((it) => !isBlank(it.answer));
  let marked: WrittenMark[] = [];
  if (toSend.length) {
    const maxTokens = Math.min(4000, 400 + 120 * toSend.length);
    const input = await forcedToolCall("mark", apiKey, keyFp, MARK_SYSTEM, markPrompt(toSend), MARK_TOOL, Math.max(1500, maxTokens), signal);
    marked = parseMarks(input, toSend.map((it) => it.id));
  }
  const byId = new Map(marked.map((m) => [m.id, m]));
  return items.map((it) => byId.get(it.id) ?? BLANK_MARK(it.id));
}

/**
 * Checks active-recall answers for one lesson against the professor's wording, in one call. Blank answers
 * are 0 locally and never sent. Logged as "mark" (the usage table only knows the existing features).
 */
export async function checkRecall(apiKey: string, keyFp: string, lesson: string, items: WrittenItem[], signal?: AbortSignal): Promise<WrittenMark[]> {
  const toSend = items.filter((it) => !isBlank(it.answer));
  let marked: WrittenMark[] = [];
  if (toSend.length) {
    const maxTokens = Math.min(5000, 400 + 140 * toSend.length);
    const input = await forcedToolCall("mark", apiKey, keyFp, RECALL_SYSTEM, recallPrompt(lesson, toSend), MARK_TOOL, Math.max(1500, maxTokens), signal);
    marked = parseMarks(input, toSend.map((it) => it.id));
  }
  const byId = new Map(marked.map((m) => [m.id, m]));
  return items.map((it) => byId.get(it.id) ?? { id: it.id, score: 0, feedback: "Nothing written." });
}

/**
 * Asks Claude for a question mix (and optional story settings) matching the student's request, then builds
 * a custom-set spec from it. Claude chooses kinds and wording only; the site's engine makes every number.
 */
export async function designCustomSet(apiKey: string, keyFp: string, request: string, signal?: AbortSignal): Promise<{ spec: CustomSpec; summary: string }> {
  const input = await forcedToolCall("design", apiKey, keyFp, DESIGN_SYSTEM, designPrompt(request), DESIGN_TOOL, 1500, signal);
  return specFromDesign(input);
}

/** Practice Generation: the written questions for a "Make your own" exam (the site already wrote the Excel ones). */
export async function writeExamQuestions(apiKey: string, keyFp: string, brief: string, lessons: number[], count: number, focus?: string, signal?: AbortSignal): Promise<ParsedWritten[]> {
  const input = await forcedToolCall("design", apiKey, keyFp, EXAM_SYSTEM, examPrompt(brief, count, focus), EXAM_TOOL, Math.min(6000, 900 + 450 * count), signal);
  const qs = parseExamWritten(input, lessons, count);
  if (!qs.length) throw new Error("Claude didn't return usable questions. Try again.");
  return qs;
}

/** Study advice from a marked Exam 3: what to fix first, by area, and a request for one targeted set. */
export async function coachExam3(apiKey: string, keyFp: string, lines: string[], score: string, signal?: AbortSignal): Promise<CoachAdvice> {
  const input = await forcedToolCall("plan", apiKey, keyFp, COACH_SYSTEM, coachPrompt(lines, score), COACH_TOOL, 1200, signal);
  return parseAdvice(input);
}

/** Claude's second look at a marked upload (lib/gradeCheck.ts verifies whatever it finds before the score moves). */
export async function checkGrading(apiKey: string, keyFp: string, g: WorkbookGrade, wb: ReadWorkbook, signal?: AbortSignal): Promise<CheckResult> {
  const ids = g.questions.flatMap((q) => q.parts.map((p) => checkId(q, p)));
  const input = await forcedToolCall("mark", apiKey, keyFp, CHECK_SYSTEM, checkPrompt(g, wb), CHECK_TOOL, 3000, signal, { noThinking: true });
  return parseCheck(input, ids);
}
