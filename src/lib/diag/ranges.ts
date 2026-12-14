// The pre-made practice exams on #/generate, by run of lessons. Plain data, so Dr Phil's site map and the
// chat's link check can use it without loading the page.

export type Range = { a: number; b: number; label: string; code?: string };
const pad = (n: number) => String(n).padStart(2, "0");
export const codeOf = (r: Range) => r.code ?? `${pad(r.a)}${pad(r.b)}`;
export const genId = (r: Range) => `dx:gen${codeOf(r)}`;
const R = (a: number, b: number, label = `Lessons ${a}–${b}`): Range => ({ a, b, label });

/** The pre-made exams. There was no Lesson 19, and regression runs to Lesson 23, so the last range of each size ends there. Lesson 5 (the trivia quiz) has no lesson page here; its topics sit in Lessons 4 and 6. */
export const GROUPS: { title: string; blurb: string; minutes: number; ranges: Range[] }[] = [
  { title: "By unit", blurb: "About an hour each, laid out like that unit's midterm.", minutes: 60,
    ranges: [{ a: 1, b: 11, label: "Unit 1 · Lessons 1–11", code: "u1" }, { a: 12, b: 18, label: "Unit 2 · Lessons 12–18", code: "u2" }, { a: 20, b: 23, label: "Unit 3 · Lessons 20–23 (regression)", code: "u3" }] },
  { title: "Three lessons", blurb: "About 30 minutes. One small chunk at a time.", minutes: 30,
    ranges: [R(1, 3), R(4, 6), R(7, 9), R(10, 12), R(13, 15), R(16, 18), R(20, 23)] },
  { title: "Five lessons", blurb: "About an hour, the length of a midterm.", minutes: 60,
    ranges: [R(1, 5), R(6, 10), R(11, 15), R(16, 23)] },
  { title: "Ten lessons", blurb: "About two hours, the length of the final.", minutes: 120,
    ranges: [R(1, 10), R(11, 23)] },
];
export const ALL_RANGES = GROUPS.flatMap((g) => g.ranges);
