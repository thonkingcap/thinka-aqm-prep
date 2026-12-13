// Practice exam on Lessons 7–9 (30 minutes, 22 points), in the in-worksheet format of gen1618.ts: there is no
// Word paper, every question is written in the workbook itself (question number in column B, its text in
// column C, the answer cells right under it with a label to their left, data tables on the right headed "Table k").
//   Descriptive statistics [4]  1 mean, median, mode of e-bike rental times (L7)  2 the skew and why (L7, pink + written)
//   Linear models [9]           3 V and F from two points (L8)  4 the R and TC lines in a table (L7)
//                               5 breakeven and the least number to sell (L8)  6 slope/intercept meaning and
//                               why not round to nearest (L8, written)  7 supply and demand equilibrium (L8)
//   Empirical probability [5]   8 and / or / given with COUNTIF(S) on airline on-time records (L8)
//                               9 independent vs mutually exclusive (L9, written)
//   Random variables [4]        10 complete the table: missing probability, (x − E[X])² (L9)
//                               11 E[X], Var[X], SD[X] (L9)  12 what E[X] means for revenue (L9, written)
// About 16 points of Excel work and 6 of written explanation. New scenarios (an e-bike rental shop, an artisan
// bakery's costs, airline on-time records); every number fixed by a mulberry32 seed (202607090 onwards) and
// every answer computed here from the data.
import { qn, table, label, text, hint, col, data, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, int, round, tolFor } from "../lessons/kit.ts";

// ---------- local helpers (as in gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b), h = 0.5 * (s.length - 1), lo = Math.floor(h);
  return lo + 1 >= s.length ? s[lo] : s[lo] + (h - lo) * (s[lo + 1] - s[lo]);
}
/** The most common value and how often it and the runner-up appear. */
function modeOf(xs: number[]) {
  const m = new Map<number, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  const byCount = [...m.entries()].sort((a, b) => b[1] - a[1]);
  return { mode: byCount[0][0], top: byCount[0][1], second: byCount[1]?.[1] ?? 0 };
}
/** A part, dropping any trap that sits too close to the answer (checkPaper rejects those). */
function part(p: DPart): DPart {
  if (!p.traps) return p;
  const tol = tolFor(p);
  const keep = [Number(p.answer), ...(p.alts ?? []).map(Number)];
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && keep.every((a) => Math.abs(t.value - a) > tol * 1.5 + 1e-12));
  const q = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
const r4 = (x: number) => round(x, 4);
const r2 = (x: number) => round(x, 2);
const usd = (x: number) => `$${x.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 })}`;
const SHAPES = ["Symmetric", "Skewed right", "Skewed left"];
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J) are kept to ≤ 96 characters. */
const WIDTHS = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 10, 10: 14, 11: 14, 12: 12 };

/** Writes a tab top to bottom: question text in C, labels in C, answer cells in D, written boxes over D:I. */
function writer(c: Record<string, Cell>) {
  let r = 2;
  return {
    get row() { return r; },
    skip(k = 1) { r += k; },
    say(...lines: string[]) { for (const t of lines) text(c, `C${r++}`, t); },
    ask(n: number, ...lines: string[]) { qn(c, n, r); for (const t of lines) text(c, `C${r++}`, t); },
    ans(lab: string, note?: string) { label(c, `C${r}`, lab); if (note) hint(c, `E${r}`, note); return `D${r++}`; },
    box(lab: string, rows = 4) { label(c, `C${r}`, lab); const cell = `D${r}`, box = `D${r}:I${r + rows - 1}`; r += rows; return { cell, box }; },
  };
}

// =====================================================================================================
// Data
// =====================================================================================================
// Table 1: 30 e-bike rental durations (minutes), right-skewed: a unique mode below the median, below the mean.
const N1 = 30;
const T1 = (() => {
  const rng = mulberry32(202607090);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: N1 }, () => 5 * Math.round(Math.exp(Math.log(38) + 0.5 * gauss(rng)) / 5));
    if (xs.some((x) => x < 10 || x > 200)) continue;
    const { mode, top, second } = modeOf(xs), md = median(xs), m = mean(xs);
    if (top < 4 || second >= top) continue;
    if (!(mode <= md - 5 && md <= m - 4)) continue;
    return xs;
  }
  throw new Error("gen0709: no rental data");
})();

// Table 2: the bakery. Price P; total cost at two weekly quantities; breakeven not a whole number and its
// fractional part below 0.5, so rounding it to the nearest whole number gives a loss (Question 6b).
const BAKE = (() => {
  const rng = mulberry32(202607091);
  for (let k = 0; k < 50000; k++) {
    const P = [8, 8.5, 9, 9.5][int(rng, 0, 3)];
    const V = round(0.2 * int(rng, 13, 22), 2);
    const F = 10 * int(rng, 180, 320);
    const Q1 = 50 * int(rng, 5, 8), Q2 = Q1 + 50 * int(rng, 3, 6);
    const be = F / (P - V), frac = be - Math.floor(be);
    if (be < 250 || be > 750 || frac < 0.08 || frac > 0.45) continue;
    return { P, V, F, Q1, Q2, C1: round(F + V * Q1, 2), C2: round(F + V * Q2, 2) };
  }
  throw new Error("gen0709: no bakery numbers");
})();
const QS = [0, 200, 400, 600, 800];
// Partial-credit values for Questions 4 and 5 (for a student who couldn't do Question 3), as in his papers' notes.
const FB_V = 4.5, FB_F = 2000;
if (Math.abs(FB_V - (BAKE.C2 - BAKE.C1) / (BAKE.Q2 - BAKE.Q1)) < 0.05 || BAKE.P - FB_V <= 0 || Number.isInteger(FB_F / (BAKE.P - FB_V))) throw new Error("gen0709: bad partial-credit values");

// Table 4: supply and demand for sourdough in town (two price points), equilibrium strictly between them.
const SD = (() => {
  const rng = mulberry32(202607092);
  for (let k = 0; k < 50000; k++) {
    const d = 10 * int(rng, 4, 9), c = -10 * int(rng, 5, 25), b = -10 * int(rng, 5, 12), a = 10 * int(rng, 100, 160);
    const p1 = int(rng, 4, 6), p2 = p1 + int(rng, 4, 6);
    const pe = (a - c) / (d - b);
    const pts = [p1, p2].map((p) => ({ p, s: c + d * p, dm: a + b * p }));
    if (pts.some((x) => x.s <= 50 || x.dm <= 50)) continue;
    if (pe <= p1 + 0.5 || pe >= p2 - 0.5 || Number.isInteger(pe * 4)) continue;
    return { a, b, c, d, p1, p2, pts, pe, qe: a + b * pe };
  }
  throw new Error("gen0709: no supply and demand numbers");
})();

// Table 5: 60 flights. International flights are late far more often than flights overall (Question 9).
const N5 = 60;
type Flight = { air: string; route: string; arr: string };
const T5 = (() => {
  const rng = mulberry32(202607093);
  for (let k = 0; k < 50000; k++) {
    const rows: Flight[] = Array.from({ length: N5 }, () => {
      const air = rng() < 0.55 ? "Bluewing" : "Stratus";
      const intl = rng() < 0.35;
      const pl = (intl ? 0.42 : 0.15) + (air === "Bluewing" ? 0.05 : 0);
      return { air, route: intl ? "International" : "Domestic", arr: rng() < pl ? "Late" : "On time" };
    });
    const nI = rows.filter((r) => r.route === "International").length;
    const nL = rows.filter((r) => r.arr === "Late").length;
    const nB = rows.filter((r) => r.air === "Bluewing").length;
    const nBL = rows.filter((r) => r.air === "Bluewing" && r.arr === "Late").length;
    const nIL = rows.filter((r) => r.route === "International" && r.arr === "Late").length;
    if (nI < 16 || nI > 26 || nL < 12 || nL > 20 || nB < 28 || nB > 36 || nBL < 4) continue;
    if (nIL / nI - nL / N5 < 0.12 || nIL < 5) continue;
    return rows;
  }
  throw new Error("gen0709: no flight data");
})();

// Table 6: rental length X (hours), probabilities in 5% steps, Pr(X = 8) missing.
const XS = [1, 2, 3, 4, 8];
const PS = (() => {
  const rng = mulberry32(202607094);
  for (let k = 0; k < 5000; k++) {
    const ks = [int(rng, 5, 8), int(rng, 4, 6), int(rng, 2, 4), int(rng, 1, 3)];
    const k8 = 20 - sum(ks);
    if (k8 < 1 || k8 > 4) continue;
    return [...ks, k8].map((x) => x / 20);
  }
  throw new Error("gen0709: no distribution");
})();
const RATE = 14;

// =====================================================================================================
// 1. Descriptive statistics [4]  (Lesson 7: skew from the mean, median and mode)
// =====================================================================================================
const desc: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R1 = `K5:K${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Rental"); table(c, "K4", "Duration (min)");
  col(c, "J", 5, T1.map((_, i) => i + 1)); col(c, "K", 5, T1);
  const m = mean(T1), md = median(T1), { mode: mo } = modeOf(T1);

  w.say(
    "An e-bike rental kiosk on the waterfront recorded how long, in minutes, each of its 30 rentals",
    "lasted on a Saturday. The durations are in Table 1.",
  );
  w.skip();
  w.ask(1, "Find the mean, the median and the mode of the rental durations. [2]");
  const q1 = { m: w.ans("Mean"), md: w.ans("Median"), mo: w.ans("Mode") };
  w.skip();
  w.ask(2,
    "Without drawing a histogram, is the distribution of rental durations symmetric, skewed left or",
    "skewed right? Explain how your answers to Question 1 tell you. [2]",
  );
  const q2s = w.ans("Shape", "Write Symmetric, Skewed right or Skewed left");
  const q2 = w.box("Explanation", 3);

  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: "An e-bike rental kiosk on the waterfront recorded how long, in minutes, each of its 30 rentals lasted on a Saturday. The durations are in Table 1." },
      { kind: "q", n: 1, text: "Find the mean, the median and the mode of the rental durations.", points: 2 },
      { kind: "q", n: 2, text: "Without drawing a histogram, is the distribution of rental durations symmetric, skewed left or skewed right? Explain how your answers to Question 1 tell you.", points: 2 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 2, lesson: 7, title: "Mean, median and mode", parts: [
        part({ label: "Mean", cell: q1.m, tone: "blue", answer: m, formula: `=AVERAGE(${R1})`, explain: `AVERAGE of the 30 durations: ${r4(m)} minutes.`,
          traps: [{ value: md, why: "That is the median." }] }),
        part({ label: "Median", cell: q1.md, tone: "blue", answer: md, formula: `=MEDIAN(${R1})`, explain: `MEDIAN: the middle of the sorted durations (the average of the 15th and 16th) = ${md}.`,
          traps: [{ value: m, why: "That is the mean." }] }),
        part({ label: "Mode", cell: q1.mo, tone: "blue", answer: mo, tol: 0, formula: `=MODE.SNGL(${R1})`, explain: `MODE.SNGL: the most common duration, ${mo} minutes.` }),
      ] },
      { n: 2, points: 2, lesson: 7, title: "Skew from the mean, median and mode", parts: [
        { label: "Shape", cell: q2s, tone: "pink", options: SHAPES, answer: "Skewed right", formula: "\"Skewed right\"",
          explain: `Mode ${mo} < median ${md} < mean ${r2(m)}: the peak is pushed left and a long tail of long rentals on the right pulls the mean up, so the distribution is skewed right.` },
        { label: "Why it is skewed right", cell: q2.cell, box: q2.box, tone: "pink", formula: "",
          answer: `It is skewed right. The mode (${mo} min) is below the median (${md} min), which is below the mean (${r2(m)} min). A few very long rentals form a long tail on the right that pulls the mean above the median, while the peak (the mode) is pushed to the left.`,
          written: [
            `Mode ${mo} < median ${md} < mean ${r2(m)}`,
            "The mean is above the median because a few long rentals (a long right tail) pull it up",
            "The peak (mode) is pushed to the left, so by the definition the histogram is right (positively) skewed",
          ],
          explain: "His Lesson 7 rule: if the mode is pushed left the histogram is right-skewed, and the tail drags the mean furthest (the mortality example in reverse)." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Linear models [9]  (Lessons 7–8: R and TC lines, V and F from two points, breakeven, supply and demand)
// =====================================================================================================
const lin: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { P, Q1, Q2, C1, C2 } = BAKE;
  // Table 2: the givens
  table(c, "J3", "Table 2");
  label(c, "J4", "Price ($)"); data(c, "K4", P);
  table(c, "K5", "Loaves (Q)", "center"); table(c, "L5", "Total cost ($)", "center");
  label(c, "J6", "Week 1"); data(c, "K6", Q1); data(c, "L6", C1);
  label(c, "J7", "Week 2"); data(c, "K7", Q2); data(c, "L7", C2);
  // Table 3: R and TC
  table(c, "J9", "Table 3");
  table(c, "J10", "Loaves (Q)"); table(c, "K10", "Revenue R ($)", "center"); table(c, "L10", "Total cost TC ($)", "center");
  col(c, "J", 11, QS);

  // ---- numbers ----
  const V = (C2 - C1) / (Q2 - Q1), F = C1 - V * Q1, be = F / (P - V), least = Math.ceil(be);
  const beFb = FB_F / (P - FB_V), leastFb = Math.ceil(beFb);
  const fbNote = `with the partial-credit V = ${FB_V} and F = ${FB_F}`;

  w.say(
    `An artisan bakery sells its sourdough loaves at a price P = ${usd(P)} each. Its weekly total cost is a`,
    `linear function of the number of loaves Q it sells: in a week when it sold ${Q1} loaves its total`,
    `cost was ${usd(C1)}, and in a week when it sold ${Q2} loaves it was ${usd(C2)} (see Table 2).`,
  );
  w.skip();
  w.ask(3, "Find the variable cost V of each loaf and the bakery's fixed cost F per week. [2]");
  const q3 = { v: w.ans("Variable cost V"), f: w.ans("Fixed cost F") };
  w.skip();
  w.ask(4,
    "Complete Table 3 with the total revenue R and total cost TC for each number of loaves. [1]",
    `Note: if you could not answer Question 3, use V = ${usd(FB_V)} and F = ${usd(FB_F)} in Questions 4 and 5.`,
  );
  w.ask(5, "Find the breakeven quantity, and the least number of loaves the bakery must sell in a week", "in order to make a profit. [2]");
  const q5 = { be: w.ans("Breakeven quantity"), l: w.ans("Least number of loaves") };
  w.skip();
  w.ask(6, "(a) Explain what the slope and the y-intercept of the bakery's total cost line mean. [1]");
  const q6a = w.box("(a) Your answer", 3);
  w.skip();
  w.say(
    "(b) The owner says the least number of loaves for a profit is the breakeven quantity rounded",
    "to the nearest whole number. Is she right? Explain your answer. [1]",
  );
  const q6b = w.box("(b) Your answer", 3);
  w.skip();
  // ---- Q7: Table 4 beside its context ----
  const t4 = w.row;
  table(c, `J${t4}`, "Table 4");
  table(c, `K${t4 + 1}`, "Price ($)", "center"); table(c, `L${t4 + 1}`, "Supply", "center"); table(c, `M${t4 + 1}`, "Demand", "center");
  SD.pts.forEach((x, i) => { label(c, `J${t4 + 2 + i}`, `Point ${i + 1}`); data(c, `K${t4 + 2 + i}`, x.p); data(c, `L${t4 + 2 + i}`, x.s); data(c, `M${t4 + 2 + i}`, x.dm); });
  const [a1, a2] = [t4 + 2, t4 + 3];
  const [s1, s2] = SD.pts;
  w.say(
    `The bakeries in town all sell sourdough. At a price of ${usd(s1.p)} a loaf they are willing to supply`,
    `${s1.s} loaves a week and customers demand ${s1.dm}. At ${usd(s2.p)} the supply rises to ${s2.s} loaves`,
    `and the demand falls to ${s2.dm} (Table 4).`,
  );
  w.skip();
  w.ask(7,
    "Assuming a linear model for supply and demand in terms of price, find the y-intercept and slope",
    "for the supply and demand equations, then the equilibrium price and the demand at equilibrium. [2]",
  );
  const q7 = { si: w.ans("Supply y-intercept"), ss: w.ans("Supply slope"), di: w.ans("Demand y-intercept"), ds: w.ans("Demand slope"), pe: w.ans("Equilibrium price"), qe: w.ans("Demand at equilibrium") };

  const tParts: DPart[] = QS.flatMap((q, i) => {
    const row = 11 + i;
    return [
      part({ label: `R at Q = ${q}`, cell: `K${row}`, tone: "blue", answer: P * q, formula: `=$K$4*J${row}`,
        explain: i === 0 ? `R = P·Q with P = ${P}: =$K$4*J11, filled down.` : `${P} × ${q} = ${r2(P * q)}.`,
        traps: [{ value: V * q, why: "Used the variable cost V instead of the price P." }] }),
      part({ label: `TC at Q = ${q}`, cell: `L${row}`, tone: "blue", answer: F + V * q, alts: [FB_F + FB_V * q], formula: `=${q3.f.replace(/(\D+)(\d+)/, "$$$1$$$2")}+${q3.v.replace(/(\D+)(\d+)/, "$$$1$$$2")}*J${row}`,
        explain: i === 0 ? `TC = F + V·Q: at Q = 0 it is the fixed cost, ${r2(F)} (anchor F and V with $ and fill down). With the partial-credit V = ${FB_V} and F = ${FB_F}: ${FB_F}, also accepted.` : `${r2(F)} + ${r2(V)} × ${q} = ${r2(F + V * q)} (${fbNote}: ${r2(FB_F + FB_V * q)}, also accepted).`,
        traps: q > 0 ? [{ value: V * q, why: "Forgot the fixed cost F." }, { value: P * q, why: "That is revenue, not cost." }] : undefined }),
    ];
  });

  return {
    tab: "Linear models", title: "Linear models",
    items: [
      { kind: "lead", text: `An artisan bakery sells its sourdough loaves at a price P = ${usd(P)} each. Its weekly total cost is a linear function of the number of loaves Q it sells: in a week when it sold ${Q1} loaves its total cost was ${usd(C1)}, and in a week when it sold ${Q2} loaves it was ${usd(C2)} (see Table 2).` },
      { kind: "q", n: 3, text: "Find the variable cost V of each loaf and the bakery's fixed cost F per week.", points: 2 },
      { kind: "q", n: 4, text: `Complete Table 3 with the total revenue R and total cost TC for each number of loaves. Note: if you could not answer Question 3, use V = ${usd(FB_V)} and F = ${usd(FB_F)} in Questions 4 and 5.`, points: 1 },
      { kind: "q", n: 5, text: "Find the breakeven quantity, and the least number of loaves the bakery must sell in a week in order to make a profit.", points: 2 },
      { kind: "q", n: 6, text: "(a) Explain what the slope and the y-intercept of the bakery's total cost line mean. (b) The owner says the least number of loaves for a profit is the breakeven quantity rounded to the nearest whole number. Is she right? Explain your answer.", points: 2 },
      { kind: "lead", text: `The bakeries in town all sell sourdough. At a price of ${usd(s1.p)} a loaf they are willing to supply ${s1.s} loaves a week and customers demand ${s1.dm}. At ${usd(s2.p)} the supply rises to ${s2.s} loaves and the demand falls to ${s2.dm} (Table 4).` },
      { kind: "q", n: 7, text: "Assuming a linear model for supply and demand in terms of price, find the y-intercept and slope for the supply and demand equations, then the equilibrium price and the demand at equilibrium.", points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 10, 10: 14, 11: 16, 12: 10 },
    questions: [
      { n: 3, points: 2, lesson: 8, title: "Variable and fixed cost from two points", parts: [
        part({ label: "Variable cost V", cell: q3.v, tone: "blue", answer: V, formula: "=(L7-L6)/(K7-K6)",
          explain: `V is the slope of the TC line: (${C2} − ${C1})/(${Q2} − ${Q1}) = ${r4(V)} dollars per loaf.`,
          traps: [{ value: C2 / Q2, why: "Divided TC by Q: that is the average cost per loaf, which includes the fixed cost." }, { value: (Q2 - Q1) / (C2 - C1), why: "Upside down: slope = change in TC ÷ change in Q." }] }),
        part({ label: "Fixed cost F", cell: q3.f, tone: "blue", answer: F, formula: `=L6-${q3.v}*K6`,
          explain: `F is the intercept: TC − V·Q at either point = ${C1} − ${r4(V)} × ${Q1} = ${r2(F)}.`,
          traps: [{ value: C1, why: "That is the whole total cost in week 1; subtract V·Q." }, { value: C1 - P * Q1, why: "Subtracted P·Q; the cost line uses V." }] }),
      ] },
      { n: 4, points: 1, lesson: 7, title: "The revenue and total cost lines", parts: tParts },
      { n: 5, points: 2, lesson: 8, title: "Breakeven and the least number to sell", parts: [
        part({ label: "Breakeven quantity", cell: q5.be, tone: "blue", answer: be, alts: [beFb], formula: `=${q3.f}/(K4-${q3.v})`,
          explain: `Q_BE = F/(P − V) = ${r2(F)}/(${P} − ${r4(V)}) = ${r4(be)} loaves (${fbNote}: ${r4(beFb)}, also accepted).`,
          traps: [{ value: F / P, why: "Divided F by P; each loaf only contributes P − V towards the fixed cost." }, { value: F / V, why: "Divided F by V; use P − V." }] }),
        part({ label: "Least number of loaves", cell: q5.l, tone: "blue", answer: least, alts: [leastFb], tol: 0, formula: `=ROUNDUP(${q5.be},0)`,
          explain: `A profit needs strictly more than ${r4(be)} loaves, so round up: ${least} (=ROUNDUP(…, 0), as in his Exam 1 solution; ${fbNote}: ${leastFb}, also accepted).`,
          traps: [{ value: Math.floor(be), why: `Rounded down (or to the nearest): ${Math.floor(be)} loaves still make a loss.` }, { value: be, why: "Gave the exact breakeven; the answer is a whole number of loaves above it." }] }),
      ] },
      { n: 6, points: 2, lesson: 8, title: "Slope and intercept; rounding the breakeven", parts: [
        { label: "(a) Slope and intercept of TC", cell: q6a.cell, box: q6a.box, tone: "pink", formula: "",
          answer: `The slope is the variable cost V = ${usd(r2(V))}: each extra loaf adds ${usd(r2(V))} to the weekly total cost. The y-intercept is the fixed cost F = ${usd(r2(F))}: what the bakery pays each week even if it sells no loaves (rent, ovens, wages).`,
          written: [
            `Slope = V = ${usd(r2(V))}: each extra loaf adds ${usd(r2(V))} to the weekly total cost`,
            `Intercept = F = ${usd(r2(F))}: the cost per week when Q = 0, paid whatever the number of loaves`,
          ],
          explain: "TC = F + V·Q is a line y = mx + c: the slope m is V and the intercept c is F (Lesson 7, Linear models)." },
        { label: "(b) Rounding to the nearest whole number", cell: q6b.cell, box: q6b.box, tone: "pink", formula: "",
          answer: `No. The breakeven quantity is ${r2(be)}, which rounds to the nearest whole number ${Math.round(be)}, but ${Math.round(be)} loaves is still below breakeven, so the bakery makes a loss. A profit needs strictly more than ${r2(be)} loaves, so she must round up: ${least} loaves.`,
          written: [
            `No: Q_BE = ${r2(be)} rounds to ${Math.round(be)}, which is below breakeven, so still a loss`,
            `A profit needs strictly more than Q_BE, so always round up: ${least} loaves`,
          ],
          explain: "His Lesson 8 notes: for Q_BE = 16.67, \"Answer: 17. Not the answer: 16.7\"; here rounding to the nearest goes down." },
      ] },
      { n: 7, points: 2, lesson: 8, title: "Supply and demand equilibrium", parts: [
        part({ label: "Supply y-intercept", cell: q7.si, tone: "blue", answer: SD.c, formula: `=L${a1}-${q7.ss}*K${a1}`,
          explain: `Supply = c + d·P: c = ${s1.s} − ${SD.d} × ${s1.p} = ${SD.c}.`, traps: [{ value: s1.s, why: "That is the supply at point 1, not at a price of $0." }] }),
        part({ label: "Supply slope", cell: q7.ss, tone: "blue", answer: SD.d, formula: `=(L${a2}-L${a1})/(K${a2}-K${a1})`,
          explain: `d = (${s2.s} − ${s1.s})/(${s2.p} − ${s1.p}) = ${SD.d} loaves per dollar.`, traps: [{ value: 1 / SD.d, why: "Upside down: change in supply ÷ change in price." }] }),
        part({ label: "Demand y-intercept", cell: q7.di, tone: "blue", answer: SD.a, formula: `=M${a1}-${q7.ds}*K${a1}`,
          explain: `Demand = a + b·P: a = ${s1.dm} − (${SD.b}) × ${s1.p} = ${SD.a}.`, traps: [{ value: s1.dm + SD.b * s1.p, why: "Added b·P instead of subtracting it." }] }),
        part({ label: "Demand slope", cell: q7.ds, tone: "blue", answer: SD.b, formula: `=(M${a2}-M${a1})/(K${a2}-K${a1})`,
          explain: `b = (${s2.dm} − ${s1.dm})/(${s2.p} − ${s1.p}) = ${SD.b}: negative, demand falls as the price rises.`, traps: [{ value: -SD.b, why: "Lost the minus sign: demand falls as the price rises." }] }),
        part({ label: "Equilibrium price", cell: q7.pe, tone: "blue", answer: SD.pe, formula: `=(${q7.di}-${q7.si})/(${q7.ss}-${q7.ds})`,
          explain: `Supply = demand: c + d·P = a + b·P, so P_E = (a − c)/(d − b) = (${SD.a} − (${SD.c}))/(${SD.d} − (${SD.b})) = ${r4(SD.pe)}.`,
          traps: [{ value: (SD.a - SD.c) / (SD.d + SD.b), why: "Used d + b; it is d − b (b is negative)." }, { value: (SD.a + SD.c) / (SD.d - SD.b), why: "Used a + c; it is a − c." }] }),
        part({ label: "Demand at equilibrium", cell: q7.qe, tone: "blue", answer: SD.qe, formula: `=${q7.di}+${q7.ds}*${q7.pe}`,
          explain: `Demand = a + b·P_E = ${SD.a} + (${SD.b}) × ${r4(SD.pe)} = ${r4(SD.qe)} loaves a week (the supply line gives the same).` }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Empirical probability [5]  (Lesson 8: COUNTIF(S) for and, or, given; Lesson 9: independent vs mutually exclusive)
// =====================================================================================================
const emp: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const last = 4 + N5;
  const RA = `K5:K${last}`, RR = `L5:L${last}`, RL = `M5:M${last}`;
  table(c, "J3", "Table 5");
  table(c, "J4", "Flight"); table(c, "K4", "Airline"); table(c, "L4", "Route"); table(c, "M4", "Arrival");
  col(c, "J", 5, T5.map((_, i) => i + 1));
  col(c, "K", 5, T5.map((r) => r.air), "left"); col(c, "L", 5, T5.map((r) => r.route), "left"); col(c, "M", 5, T5.map((r) => r.arr), "left");

  const cnt = (f: (r: Flight) => boolean) => T5.filter(f).length;
  const nL = cnt((r) => r.arr === "Late"), nB = cnt((r) => r.air === "Bluewing"), nI = cnt((r) => r.route === "International");
  const nBL = cnt((r) => r.air === "Bluewing" && r.arr === "Late"), nIL = cnt((r) => r.route === "International" && r.arr === "Late");
  const pL = nL / N5, pBL = nBL / N5, pBoL = (nB + nL - nBL) / N5, pLgI = nIL / nI;

  w.say(
    "An analyst at a regional airport recorded 60 randomly chosen arriving flights (Table 5): the",
    "airline (Bluewing or Stratus), the route (Domestic or International) and whether the flight",
    "arrived On time or Late. A flight is picked at random. Let L be the event it arrived late,",
    "I the event it was international and B the event it was flown by Bluewing.",
    "Use the empirical probabilities implied by the sample. Keep your answers exact and do not round.",
  );
  w.skip();
  w.ask(8, "Find Pr(L), Pr(B and L), Pr(B or L) and Pr(L given I). [3]");
  const q8 = { l: w.ans("Pr(L)"), bl: w.ans("Pr(B and L)"), bol: w.ans("Pr(B or L)"), lgi: w.ans("Pr(L given I)") };
  w.skip();
  w.ask(9, "(a) Are the events L and I independent? Explain using your answers to Question 8. [1]");
  const q9a = w.box("(a) Your answer", 3);
  w.skip();
  w.say("(b) Are the events L and I mutually exclusive? Explain how this differs from (a). [1]");
  const q9b = w.box("(b) Your answer", 3);

  return {
    tab: "Empirical probability", title: "Empirical probability",
    items: [
      { kind: "lead", text: "An analyst at a regional airport recorded 60 randomly chosen arriving flights (Table 5): the airline (Bluewing or Stratus), the route (Domestic or International) and whether the flight arrived On time or Late. A flight is picked at random. Let L be the event it arrived late, I the event it was international and B the event it was flown by Bluewing. Use the empirical probabilities implied by the sample. Keep your answers exact and do not round." },
      { kind: "q", n: 8, text: "Find Pr(L), Pr(B and L), Pr(B or L) and Pr(L given I).", points: 3 },
      { kind: "q", n: 9, text: "(a) Are the events L and I independent? Explain using your answers to Question 8. (b) Are the events L and I mutually exclusive? Explain how this differs from (a).", points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 8, 10: 11, 11: 13, 12: 10 },
    questions: [
      { n: 8, points: 3, lesson: 8, title: "And, or, given with COUNTIF(S)", parts: [
        part({ label: "Pr(L)", cell: q8.l, tone: "blue", format: "prob", tol: 1e-6, answer: pL, formula: `=COUNTIF(${RL},"Late")/COUNTA(${RL})`,
          explain: `${nL} of the ${N5} flights were late: ${nL}/${N5} = ${r4(pL)}.` }),
        part({ label: "Pr(B and L)", cell: q8.bl, tone: "blue", format: "prob", tol: 1e-6, answer: pBL, formula: `=COUNTIFS(${RA},"Bluewing",${RL},"Late")/COUNTA(${RL})`,
          explain: `'And' is both at once: ${nBL} late Bluewing flights out of all ${N5}: ${r4(pBL)}.`,
          traps: [{ value: nBL / nB, why: "That is Pr(L given B); 'and' divides by the whole sample." }] }),
        part({ label: "Pr(B or L)", cell: q8.bol, tone: "blue", format: "prob", tol: 1e-6, answer: pBoL,
          formula: `=(COUNTIF(${RA},"Bluewing")+COUNTIF(${RL},"Late")-COUNTIFS(${RA},"Bluewing",${RL},"Late"))/COUNTA(${RL})`,
          explain: `Pr(B) + Pr(L) − Pr(B and L) = (${nB} + ${nL} − ${nBL})/${N5} = ${r4(pBoL)}.`,
          traps: [{ value: (nB + nL) / N5, why: "Counted the late Bluewing flights twice: subtract Pr(B and L)." }] }),
        part({ label: "Pr(L given I)", cell: q8.lgi, tone: "blue", format: "prob", tol: 1e-6, answer: pLgI,
          formula: `=COUNTIFS(${RR},"International",${RL},"Late")/COUNTIF(${RR},"International")`,
          explain: `Given I, only the ${nI} international flights count: ${nIL}/${nI} = ${r4(pLgI)}.`,
          traps: [{ value: nIL / N5, why: "Divided by all 60: that is Pr(L and I), not Pr(L given I)." }, { value: nIL / nL, why: "That is Pr(I given L): divide by the number of international flights." }] }),
      ] },
      { n: 9, points: 2, lesson: 9, title: "Independent vs mutually exclusive", parts: [
        { label: "(a) Are L and I independent", cell: q9a.cell, box: q9a.box, tone: "pink", formula: "",
          answer: `No. Pr(L given I) = ${nIL}/${nI} ≈ ${round(pLgI, 3)} but Pr(L) = ${nL}/${N5} ≈ ${round(pL, 3)}. Knowing a flight is international makes it much more likely to be late, so the events are not independent (dependent).`,
          written: [
            "No, L and I are not independent",
            `Pr(L given I) = ${nIL}/${nI} ≈ ${round(pLgI, 3)} is not equal to Pr(L) = ${nL}/${N5} ≈ ${round(pL, 3)}`,
            "Being international changes (raises) the chance of arriving late",
          ],
          explain: "His definition: A and B are independent if Pr(A given B) = Pr(A)." },
        { label: "(b) Are L and I mutually exclusive", cell: q9b.cell, box: q9b.box, tone: "pink", formula: "",
          answer: `No. Pr(L and I) = ${nIL}/${N5}, not 0: ${nIL} flights were both international and late, so the events can happen together. Mutually exclusive is about whether two events can happen at the same time; independence is about whether one changes the probability of the other.`,
          written: [
            `No: Pr(L and I) = ${nIL}/${N5} ≠ 0 (${nIL} flights were international and late)`,
            "Mutually exclusive means the events cannot happen together (Pr(A and B) = 0); independent means one does not change the other's probability: different ideas",
          ],
          explain: "His definition: mutually exclusive if Pr(A and B) = 0, i.e. no outcome in common." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Random variables [4]  (Lesson 9: complete the table, E[X], Var[X], SD, what E[X] means)
// =====================================================================================================
const rv: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  table(c, "J3", "Table 6");
  table(c, "J4", "x (hours)", "center"); table(c, "K4", "Pr(X=x)", "center"); table(c, "L4", "(x−E[X])^2", "center");
  col(c, "J", 5, XS); col(c, "K", 5, PS.slice(0, 4));

  const EX = sum(XS.map((x, i) => x * PS[i]));
  const VX = sum(XS.map((x, i) => PS[i] * (x - EX) ** 2));
  const SDX = Math.sqrt(VX);
  const EX2 = sum(XS.map((x, i) => x * x * PS[i]));

  w.say(
    "An e-bike rental shop rents bikes by the hour. The length X, in hours, of a rental is a random",
    "variable with sample space {1, 2, 3, 4, 8}, where 8 is a full-day rental. Table 6 shows its",
    "probability distribution, except for Pr(X = 8), which is missing.",
  );
  w.skip();
  w.ask(10,
    "Complete Table 6: the missing probability Pr(X = 8) and the (x − E[X])^2 column. [1]",
    "E[X] is the expectation of X: find it first (Question 11, cell D9), then use it here.",
  );
  w.ask(11, "Find the expectation, the variance and the standard deviation of X. [2]");
  const q11 = { e: w.ans("E[X]"), v: w.ans("Var[X]"), s: w.ans("Standard deviation") };
  if (q11.e !== "D9") throw new Error("gen0709: Question 10's text names cell D9 for E[X]");
  w.skip();
  w.ask(12,
    `The shop charges ${usd(RATE)} an hour. What is the expected revenue from one rental, and what does`,
    "this number mean for the shop? Will any single rental bring in exactly this amount? [1]",
  );
  const q12 = w.box("Your answer", 4);

  const eAbs = q11.e.replace(/(\D+)(\d+)/, "$$$1$$$2");
  const devParts: DPart[] = XS.map((x, i) => part({
    label: `(x − E[X])^2 at x = ${x}`, cell: `L${5 + i}`, tone: "blue", answer: (x - EX) ** 2, formula: `=(J${5 + i}-${eAbs})^2`,
    explain: i === 0 ? `=(J5-${eAbs})^2, filled down (the $ keeps E[X] fixed): (1 − ${r4(EX)})² = ${r4((x - EX) ** 2)}.` : `(${x} − ${r4(EX)})² = ${r4((x - EX) ** 2)}.`,
    traps: [{ value: x - EX, why: "Forgot to square." }, { value: PS[i] * (x - EX) ** 2, why: "Multiplied by the probability: this column is just (x − E[X])²; SUMPRODUCT weights it." }],
  }));

  return {
    tab: "Random variables", title: "Random variables",
    items: [
      { kind: "lead", text: "An e-bike rental shop rents bikes by the hour. The length X, in hours, of a rental is a random variable with sample space {1, 2, 3, 4, 8}, where 8 is a full-day rental. Table 6 shows its probability distribution, except for Pr(X = 8), which is missing." },
      { kind: "q", n: 10, text: "Complete Table 6: the missing probability Pr(X = 8) and the (x − E[X])^{2} column. E[X] is the expectation of X: find it first (Question 11), then use it here.", points: 1 },
      { kind: "q", n: 11, text: "Find the expectation, the variance and the standard deviation of X.", points: 2 },
      { kind: "q", n: 12, text: `The shop charges ${usd(RATE)} an hour. What is the expected revenue from one rental, and what does this number mean for the shop? Will any single rental bring in exactly this amount?`, points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 10, 10: 10, 11: 13 },
    questions: [
      { n: 10, points: 1, lesson: 9, title: "Complete the probability table", parts: [
        part({ label: "Pr(X = 8)", cell: "K9", tone: "blue", format: "prob", tol: 1e-6, answer: PS[4], formula: "=1-SUM(K5:K8)",
          explain: `All probabilities add to 1: 1 − (${PS.slice(0, 4).join(" + ")}) = ${r4(PS[4])}.` }),
        ...devParts,
      ] },
      { n: 11, points: 2, lesson: 9, title: "Expectation, variance and standard deviation", parts: [
        part({ label: "E[X]", cell: q11.e, tone: "blue", answer: EX, formula: "=SUMPRODUCT(J5:J9,K5:K9)",
          explain: `E[X] = Σ x·Pr(X=x) = ${r4(EX)} hours.`,
          traps: [{ value: mean(XS), why: "The plain average of 1, 2, 3, 4, 8: weight each value by its probability." }] }),
        part({ label: "Var[X]", cell: q11.v, tone: "blue", answer: VX, formula: "=SUMPRODUCT(K5:K9,L5:L9)",
          explain: `Var[X] = Σ (x − E[X])²·Pr(X=x) = ${r4(VX)}.`,
          traps: [{ value: varS(XS), why: "VAR.S of the x column: weight by the probabilities instead." }, { value: EX2, why: "That is E[X²]; subtract E[X]² (or use the (x − E[X])² column)." }, { value: sum(XS.map((x) => (x - EX) ** 2)), why: "Summed (x − E[X])² without the probabilities." }] }),
        part({ label: "Standard deviation", cell: q11.s, tone: "blue", answer: SDX, formula: `=SQRT(${q11.v})`,
          explain: `SD = √Var = ${r4(SDX)} hours.`,
          traps: [{ value: VX, why: "That is the variance; take its square root." }] }),
      ] },
      { n: 12, points: 1, lesson: 9, title: "What the expectation means", parts: [
        { label: "Expected revenue per rental", cell: q12.cell, box: q12.box, tone: "pink", formula: "",
          answer: `The expected revenue is ${RATE} × E[X] = ${RATE} × ${r4(EX)} = ${usd(r2(RATE * EX))} per rental. It is the long-run average: over many rentals the shop takes about ${usd(r2(RATE * EX))} per rental on average. No single rental pays exactly this, because a rental lasts a whole number of hours (1, 2, 3, 4 or 8), so it pays ${XS.map((x) => usd(RATE * x)).join(", ")}.`,
          written: [
            `Expected revenue = ${RATE} × E[X] = ${usd(r2(RATE * EX))}`,
            "It is the long-run average revenue per rental over many rentals",
            `No single rental pays exactly ${usd(r2(RATE * EX))}: X is 1, 2, 3, 4 or 8 hours, so a rental pays ${XS.map((x) => usd(RATE * x)).join(", ")}`,
          ],
          explain: "Like his Fall 2026 Exam 1 tip question (25 × E[X]) and the dice game: E[X] is what you'd pay to play, the average over many plays, not a value X takes." },
      ] },
    ],
  };
})();

export const GEN_0709: DPaper = {
  id: "dx:gen0709",
  title: "Practice exam: Lessons 7–9",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 7–9 (AQM Prep)",
  file: "AQM-Practice-exam-L07-09",
  minutes: 30,
  inSheet: true,
  instructions: [
    "This exam is 30 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [desc, lin, emp, rv],
};
