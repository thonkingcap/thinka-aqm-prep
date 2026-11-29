// Active recall for a lesson: its brain map is the lesson's own definitions and Excel functions, shown by
// name only. The student writes what they remember; Dr Phil marks each against the professor's wording
// (the definition text, or how he uses the function), and the map remembers how it went, on this device.
//
// Nothing new is authored here: every answer comes from the lesson file, which comes from his notes.
import type { Lesson } from "./types.ts";

export type RecallKind = "def" | "excel";
export type RecallNode = {
  /** Stable id: "<lesson>|d|<term>" or "<lesson>|x|<function>". */
  id: string;
  kind: RecallKind;
  /** What the student sees. */
  name: string;
  /** What they're asked to write. */
  ask: string;
  /** His answer, from the lesson file. */
  answer: string;
  /** Highlighted red in his notes. */
  red?: boolean;
  source?: string;
};

export const recallNodes = (L: Lesson): RecallNode[] => [
  ...L.defs.map((d) => ({
    id: `${L.n}|d|${d.term}`,
    kind: "def" as const,
    name: d.term,
    ask: "What is it? Define it the way he did, with an example if you can.",
    answer: d.text,
    red: !!d.red,
    source: d.source,
  })),
  ...L.excel.map((x) => ({
    id: `${L.n}|x|${x.fn}`,
    kind: "excel" as const,
    name: x.fn,
    ask: "What does it do, and how does he use it in this lesson?",
    answer: x.use,
  })),
];

// ---------- what the student remembered ----------
export type Score = 0 | 0.5 | 1;
export type RecallMark = { score: Score; ts: number };
const KEY = "aqm.recall.v1";
export const RECALL_EVENT = "aqm:recall";

/** Pure. The saved marks from storage text, keeping only well-formed ones. */
export function parseRecall(raw: string | null): Record<string, RecallMark> {
  try {
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, RecallMark> = {};
    for (const [k, m] of Object.entries(v as Record<string, unknown>)) {
      const o = m as Partial<RecallMark> | null;
      if (o && (o.score === 0 || o.score === 0.5 || o.score === 1) && typeof o.ts === "number") out[k] = { score: o.score, ts: o.ts };
    }
    return out;
  } catch {
    return {};
  }
}

export function readRecall(): Record<string, RecallMark> {
  try { return parseRecall(localStorage.getItem(KEY)); } catch { return {}; }
}

export function saveRecall(marks: Record<string, Score>) {
  const all = { ...readRecall() };
  const ts = Date.now();
  for (const [id, score] of Object.entries(marks)) all[id] = { score, ts };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private window: progress just isn't kept */ }
  window.dispatchEvent(new CustomEvent(RECALL_EVENT));
}

export type Strength = "new" | "weak" | "partial" | "solid";
export const strengthOf = (m: RecallMark | undefined): Strength => (!m ? "new" : m.score === 1 ? "solid" : m.score === 0.5 ? "partial" : "weak");

/** Pure. How many of a lesson's nodes are solid, and how many have been tried. */
export function recallSummary(nodes: RecallNode[], marks: Record<string, RecallMark>) {
  let solid = 0, tried = 0;
  for (const n of nodes) {
    const m = marks[n.id];
    if (!m) continue;
    tried++;
    if (m.score === 1) solid++;
  }
  return { solid, tried, total: nodes.length };
}

/** Pure. The nodes worth another go: never tried, or not yet solid. */
export const notSolid = (nodes: RecallNode[], marks: Record<string, RecallMark>) => nodes.filter((n) => marks[n.id]?.score !== 1);
