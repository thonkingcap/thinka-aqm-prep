// The mini error log: after an upload, review mode asks "why did you get this wrong?" for each mistake. Kept
// in this browser. The reasons decide what the targeted practice exam leans on.

export const REASONS = [
  { id: "silly", label: "Silly mistake", hint: "I knew it, but slipped" },
  { id: "gap", label: "Content gap", hint: "I didn't know the idea" },
  { id: "excel", label: "Excel / formula", hint: "Knew the idea, not the function" },
  { id: "misread", label: "Misread the question", hint: "Answered something else" },
  { id: "time", label: "Ran out of time", hint: "Rushed or left it blank" },
  { id: "rounding", label: "Rounding / format", hint: "Typed a rounded number" },
] as const;
export type ReasonId = (typeof REASONS)[number]["id"];
export const reasonLabel = (r: ReasonId) => REASONS.find((x) => x.id === r)?.label ?? r;

export type LoggedError = {
  /** Paper id + question/part, e.g. "dx:final60|q3:b". */
  key: string;
  paper: string;
  title: string;
  part: string;
  lesson?: number;
  reason: ReasonId;
  note?: string;
  ts: number;
};

const STORE = "aqm.errorLog.v1";
export function loadLog(): LoggedError[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "[]") as LoggedError[];
    return Array.isArray(v) ? v.filter((e) => e && typeof e.key === "string" && REASONS.some((r) => r.id === e.reason)) : [];
  } catch { return []; }
}
export function logError(e: LoggedError) {
  const all = [e, ...loadLog().filter((x) => x.key !== e.key)].slice(0, 400);
  try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* storage off: the review still works */ }
}

/** How much a reason should pull practice towards a lesson: content gaps most, slips least. */
const WEIGHT: Record<ReasonId, number> = { gap: 3, excel: 2.5, misread: 1.5, silly: 1, time: 1, rounding: 0.5 };

/** Lessons to practise, most needed first, from this review's mistakes (unlabelled ones count as 1.5). */
export function targetLessons(items: { lesson?: number; reason?: ReasonId }[], max = 4): number[] {
  const score = new Map<number, number>();
  for (const it of items) {
    if (!it.lesson) continue;
    score.set(it.lesson, (score.get(it.lesson) ?? 0) + (it.reason ? WEIGHT[it.reason] : 1.5));
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, max).map(([n]) => n);
}
