// "Make your own" practice exams (Practice Generation). The site picks fresh Excel exercises from the chosen
// lessons' practice generators (the same makers as the lesson workbooks), so every number and every answer is
// computed here and checked like the rest of the site. Claude, on the student's key, only writes the written
// questions (in the professor's voice, with a model answer and key points) that Dr Phil later marks.
//
// A made exam is saved in this browser as a small spec (lessons, the makers picked, the written questions); the
// paper is rebuilt from it whenever it's downloaded or an upload is marked, with seeds tied to its id.
import type { DPaper, DPart, DQuestion, DSection, Cell } from "./kit.ts";
import { rangeCells } from "./kit.ts";
import { registerResolver } from "./index.ts";
import { LESSONS } from "../lessons/index.ts";
import { hash, mulberry32, rngFor, shuffle, type Block, type BlockMaker } from "../lessons/kit.ts";

export type MyWritten = { lesson: number; q: string; model: string; points: string[]; marks: number };
export type MySpec = {
  id: string;
  lessons: number[];
  minutes: number;
  /** Maker keys, in order: one Excel question each. */
  makers: string[];
  written: MyWritten[];
  made: number;
  focus?: string;
};

export const LENGTHS = [
  { minutes: 30, label: "30 minutes", excelParts: 18, written: 3 },
  { minutes: 60, label: "1 hour", excelParts: 38, written: 5 },
  { minutes: 120, label: "2 hours", excelParts: 78, written: 8 },
] as const;

const makerIndex = () => new Map<string, { lesson: number; m: BlockMaker }>(LESSONS.flatMap((L) => L.makers.map((m) => [m.key, { lesson: L.n, m }] as const)));
const lessonList = (ns: number[]) => [...ns].sort((a, b) => a - b);
export const lessonsLabel = (ns: number[]) => {
  const s = lessonList(ns);
  return s.length === 1 ? `Lesson ${s[0]}` : `Lessons ${s.slice(0, -1).join(", ")} and ${s[s.length - 1]}`;
};

/** A block built with seeds tied to the exam id, so the same id always gives the same numbers. */
function makeBlock(id: string, i: number, m: BlockMaker): Block {
  return m.make(rngFor(`${id}|${i}|${m.key}`));
}

/**
 * Pick Excel exercises for an exam. First every chosen lesson gets one exercise (its shortest few, so one long
 * exercise can't eat the whole exam), in random lesson order, while the time allows; then more are added
 * round-robin until the part budget is used. With more lessons than the length can hold, the exam covers as
 * many as fit.
 */
export function pickMakers(id: string, lessons: number[], minutes: number): string[] {
  const len = LENGTHS.find((l) => l.minutes === minutes) ?? LENGTHS[0];
  const budget = len.excelParts;
  const rng = mulberry32(hash(`pick|${id}`));
  const out: string[] = [];
  let parts = 0;
  const sizeOf = (m: BlockMaker) => makeBlock(id, out.length, m).parts.length;
  const pools = shuffle(rng, lessonList(lessons))
    .map((n) => shuffle(rng, LESSONS.find((L) => L.n === n)?.makers ?? []).map((m) => ({ m, size: sizeOf(m) })).filter((x) => x.size > 0))
    .filter((p) => p.length);
  const per = budget / Math.max(1, pools.length);
  // Round one: one exercise per lesson, the first in random order that fits about its share (else the shortest).
  for (const pool of pools) {
    const fit = pool.find((x) => x.size <= Math.max(per * 1.6, 4)) ?? [...pool].sort((x, y) => x.size - y.size)[0];
    if (out.length && parts + fit.size > budget * 1.15) continue;
    out.push(fit.m.key); parts += fit.size;
    pool.splice(pool.indexOf(fit), 1);
  }
  // Then fill: round-robin over the lessons, only exercises that fit in what's left.
  for (let progress = true; progress && parts < budget * 0.9;) {
    progress = false;
    for (const pool of pools) {
      const k = pool.findIndex((x) => parts + x.size <= budget * 1.1);
      if (k < 0) continue;
      out.push(pool[k].m.key); parts += pool[k].size; pool.splice(k, 1); progress = true;
      if (parts >= budget * 0.9) break;
    }
  }
  return out;
}

/** Lines of at most `w` characters, broken at spaces. */
function wrap(t: string, w = 100): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of t.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > w) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}

const BAD = /[[\]:*?/\\]/g;
const toneFor = (formula: string, options?: string[]): "blue" | "pink" => (options || /^".*"$/.test(formula.trim()) ? "pink" : "blue");

/** One lesson exercise as one tab: title and question text in rows 1–6 like the lesson workbooks, its cells as made. */
function blockSection(b: Block, n: number, lesson: number): DSection {
  const cells: Record<string, Cell> = { ...b.cells };
  const pts = b.parts.length;
  cells.B1 = { v: `Question ${n}. ${b.title} [${pts}]`, role: "title" };
  b.text.forEach((t, k) => { cells[`B${2 + k}`] = { v: t, role: "text" }; });
  if (b.manual?.length) {
    let r = Object.keys(cells).reduce((m, a) => Math.max(m, Number(/\d+$/.exec(a)?.[0] ?? 0)), 0) + 2;
    cells[`B${r}`] = { v: "Also practise (not marked by the site):", role: "header" };
    for (const t of b.manual) cells[`B${++r}`] = { v: `• ${t}`, role: "hint" };
  }
  const parts: DPart[] = b.parts.map((p) => ({ ...p, tone: toneFor(p.formula, p.options) }));
  const q: DQuestion = { n, points: pts, lesson, title: b.title, parts };
  const widths: Record<number, number> = {};
  const widest = Object.keys(cells).reduce((m, a) => Math.max(m, (/^[A-Z]+/.exec(a)?.[0] ?? "A").split("").reduce((t, ch) => t * 26 + ch.charCodeAt(0) - 64, 0)), 0);
  for (let k = 0; k < Math.max(widest, 8); k++) widths[k] = b.colWidths?.[k] ?? (k === 0 ? 3 : 14);
  return {
    tab: `Q${n} ${b.tab.replace(BAD, " ")}`.slice(0, 31).trim(),
    title: b.title,
    items: [{ kind: "q", n, text: b.title, points: pts }],
    cells,
    questions: [q],
    widths,
  };
}

/** The written questions on one tab: number in B, the question in C, a pink box over D:I to type in. */
function writtenSection(ws: MyWritten[], first: number): DSection {
  const cells: Record<string, Cell> = {};
  const questions: DQuestion[] = [];
  const items: DSection["items"] = [];
  cells.B1 = { v: "Written answers: explain in a few sentences, as you would on the exam.", role: "title" };
  let r = 3;
  ws.forEach((w, k) => {
    const n = first + k;
    cells[`B${r}`] = { v: n, role: "title" };
    const lines = wrap(`${w.q} [${w.marks}]`);
    for (const t of lines) cells[`C${r++}`] = { v: t, role: "text" };
    cells[`C${r}`] = { v: "Your answer", role: "label" };
    const box = `D${r}:I${r + 3}`;
    const part: DPart = {
      label: w.q, cell: `D${r}`, box, answer: w.model, formula: "", explain: w.model, written: w.points, tone: "pink",
    };
    questions.push({ n, points: w.marks, lesson: w.lesson, title: wrap(w.q, 60)[0] + (w.q.length > 60 ? "…" : ""), parts: [part] });
    items.push({ kind: "q", n, text: w.q, points: w.marks });
    r += 5;
  });
  // Every cell of each box must be free: nothing above was written into D:I.
  for (const q of questions) for (const a of rangeCells(q.parts[0].box!)) delete cells[a];
  return { tab: "Written answers", title: "Written answers", items, cells, questions, widths: { 0: 3, 1: 6, 2: 16, 3: 14, 4: 14, 5: 14, 6: 14, 7: 14, 8: 14 } };
}

/** The exam a spec describes. Makers that no longer exist are skipped. */
export function buildMyPaper(s: MySpec): DPaper {
  const idx = makerIndex();
  const sections: DSection[] = [];
  let n = 1;
  s.makers.forEach((key, i) => {
    const hit = idx.get(key);
    if (!hit) return;
    const b = makeBlock(s.id, i, hit.m);
    if (!b.parts.length) return;
    sections.push(blockSection(b, n++, hit.lesson));
  });
  if (s.written.length) sections.push(writtenSection(s.written, n));
  const label = lessonsLabel(s.lessons);
  return {
    id: s.id,
    title: `My exam: ${label}`,
    header: `AQM1000, Fall 2026, Practice exam on ${label} (AQM Prep, made for you)`,
    file: `AQM-My-exam-${s.id.slice(5)}`,
    minutes: s.minutes,
    inSheet: true,
    instructions: [
      `This exam is ${s.minutes} minutes long.`,
      "Your answers are to be inputted in the Excel file provided.",
      "Answers should be inputted into the designated cells.",
      "Do not move the location of an answer cell in the spreadsheet.",
      "Do not rename sheets.",
      "Do not round numerical answers, leave them as exact as possible.",
      "For hypothesis testing simply write R for reject and DR for don't reject.",
    ],
    sections,
  };
}

// ---------- saved in this browser ----------
const STORE = "aqm.myexams.v1";
export function loadMine(): MySpec[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "[]") as MySpec[];
    return Array.isArray(v) ? v.filter((s) => s && typeof s.id === "string" && /^dx:my[a-z0-9]+$/.test(s.id)) : [];
  } catch { return []; }
}
export function saveMine(s: MySpec) {
  const all = [s, ...loadMine().filter((x) => x.id !== s.id)].slice(0, 40);
  try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* storage full or off: the exam still works this visit */ }
  memo.delete(s.id);
}
export function deleteMine(id: string) {
  try { localStorage.setItem(STORE, JSON.stringify(loadMine().filter((x) => x.id !== id))); } catch { /* ignore */ }
  memo.delete(id);
}
export const newMyId = () => `dx:my${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, "0")}`;

const memo = new Map<string, DPaper>();
/** Papers this browser made, for diagById (downloads and marking). */
export function myPaper(id: string): DPaper | null {
  if (!id.startsWith("dx:my")) return null;
  if (memo.has(id)) return memo.get(id)!;
  const s = loadMine().find((x) => x.id === id);
  if (!s) return null;
  const P = buildMyPaper(s);
  memo.set(id, P);
  return P;
}
registerResolver(myPaper);

/** What Claude is told about the exam: each lesson and each Excel question's text, so written questions can refer to them. */
export function writtenBrief(lessons: number[], makers: string[], id: string): string {
  const idx = makerIndex();
  const lines: string[] = ["Lessons:"];
  for (const n of lessonList(lessons)) {
    const L = LESSONS.find((x) => x.n === n);
    if (!L) continue;
    lines.push(`- Lesson ${n}: ${L.title}. ${L.summary}`);
    lines.push(`  Terms: ${L.defs.slice(0, 14).map((d) => d.term).join("; ")}`);
    if (L.watch.length) lines.push(`  Exam tips: ${L.watch.slice(0, 3).join(" ")}`);
  }
  lines.push("", "The Excel questions already on the exam (the site wrote these; the numbers are set):");
  makers.forEach((key, i) => {
    const hit = idx.get(key);
    if (!hit) return;
    const b = makeBlock(id, i, hit.m);
    lines.push(`Question ${i + 1} (Lesson ${hit.lesson}): ${b.title}. ${b.text.join(" ")}`.slice(0, 700));
  });
  return lines.join("\n");
}
