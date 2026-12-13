// Practice exam on Unit 2, Lessons 12–18 (60 minutes, 45 points), in the in-worksheet format of the pilot
// (gen1618.ts): every question is written in the workbook itself (question number in column B, its text in column C,
// the answer cells right under it with a label to their left, data tables on the right headed "Table k"). Laid out
// like his Spring 2026 Exam 3 (Confidence intervals / Hypothesis testing / Two-sample tests, the n / alpha / test
// statistic / critical value / p value / Decision block, "Must your answers … be the same?", the partial-credit note)
// with a Central Limit Theorem tab in front for Lessons 12–13, worded like F25 Exam 2.
//   Central Limit Theorem [9]   1 standard error and Pr(x̄ > 52) (L12)  2 why NORM.DIST for a skewed variable, and not
//                               for a single test (L12, written)  3 the 90% and 99% ranges for x̄ (L13)
//                               4 x̄, its Z-score, inside or outside each range (L13)  5 the CLT's conditions (L12, MC)
//   Confidence intervals [11]   6 95% interval, σ known (L14)  7 a 99% interval: wider or narrower (L14, written)
//                               8 90% t interval, nothing known (L15)  9 the $24 claim; four times the sample (L15, written)
//                               10 sample variance and "dumb variance" (L15)  11 which is unbiased (L15, written)
//   Hypothesis testing [13]     12 Z test, σ known, right tail (L16)  13 must it agree with the interval? (L17, written)
//                               14 χ² test for a variance, right tail (L18)  15 does DR prove σ = 5? (L18, written)
//                               16 T test, σ unknown, left tail (L17)  17 Type I and II errors in context (L16, written)
//   Two-sample tests [12]       18 Toolpak z test, variances known, one tail (L18)  19 pooled T test (L18)
//                               20 why 18 and 19 differ (L18, written)  21 the D column (L18)
//                               22 paired T test on D with H₀ : μ ≤ 4 and partial credit (L18)  23 x̄ > 4 is not enough (L18, written)
// About 32 points of Excel work, 12 of written explanation and 1 multiple choice; 24 of the 45 points on Lessons 16–18.
// Settings: a hospital lab's turnaround times, a vending-machine operator's fill volumes, a gig-delivery app's courier
// earnings, a language-learning app's before/after test scores. Every number is fixed by a mulberry32 seed
// (202691020 onwards) and every answer is computed here from the data.
// The professor's conventions: one-tail functions only (NORM.DIST/NORM.S.DIST(…,TRUE), T.DIST(…,TRUE), CHISQ.DIST,
// NORM.INV, NORM.S.INV, T.INV, CHISQ.INV), right tail = 1 − DIST, standard error σ/√n, S = STDEV.S, ν = n − 1;
// never T.DIST.2T/.RT, CHISQ.DIST.RT, T.INV.2T or ABS.
import { qn, table, label, text, hint, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";
import { tinv, tcdf } from "../lessons/regkit.ts";
import { normCdf, normInv, chisqCdf, chisqInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
/** A part, dropping any trap that sits too close to the answer or an accepted alternative (checkPaper rejects those). */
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
const r3 = (x: number) => round(x, 3);
const r2 = (x: number) => round(x, 2);
const pct = (p: number) => `${round(100 * p, 1)}%`;
const usd = (x: number) => x.toFixed(2);
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const ABCD = ["A", "B", "C", "D"];
const INOUT = ["Inside", "Outside"];
const RDR = "Write R for reject and DR for do not reject";
/** "D7" → "$D$7", for a formula filled down a column. */
const abs = (a: string) => a.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2");
/** NORM.INV(p, μ, σ) from the standard normal. */
const ninv = (p: number, m: number, s: number) => m + s * normInv(p);
/** NORM.DIST(x, μ, σ, TRUE). */
const ndist = (x: number, m: number, s: number) => normCdf((x - m) / s);
/** Column widths (0-based index → Excel width), as in the pilot: C holds labels, D the answers; C..I fit a
 * ~100-character line, so lines on rows that have a table beside them (column J) are kept to ≤ 96 characters. */
const WIDTHS = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 8, 10: 13, 11: 13, 12: 20 };

/** Writes a tab top to bottom: question text in C, labels in C, answer cells in D, written boxes over D:I. */
function writer(c: Record<string, Cell>) {
  let r = 2;
  return {
    get row() { return r; },
    skip(k = 1) { r += k; },
    /** Lines of shared context (no number). */
    say(...lines: string[]) { for (const t of lines) text(c, `C${r++}`, t); },
    /** A question: its number in B and its lines in C. */
    ask(n: number, ...lines: string[]) { qn(c, n, r); for (const t of lines) text(c, `C${r++}`, t); },
    /** One labelled answer cell; returns its address. */
    ans(lab: string, note?: string) { label(c, `C${r}`, lab); if (note) hint(c, `E${r}`, note); return `D${r++}`; },
    /** A written box (label in C, the merged box over D:I); returns the cell and the range. */
    box(lab: string, rows = 4) { label(c, `C${r}`, lab); const cell = `D${r}`, box = `D${r}:I${r + rows - 1}`; r += rows; return { cell, box }; },
  };
}

// =====================================================================================================
// Data
// =====================================================================================================
// Table 1: turnaround times (min) of 40 routine blood tests, right-skewed (lognormal). Records say μ = 48, σ = 20.
// This week's sample mean lands outside the 90% range for x̄ but inside the 99% range.
const MU1 = 48, SIG1 = 20, N1 = 40, A1 = 52;
const T1 = (() => {
  const rng = mulberry32(202691020);
  for (let k = 0; k < 100000; k++) {
    const xs = Array.from({ length: N1 }, () => Math.round(Math.exp(Math.log(50.5) + 0.4 * gauss(rng))));
    if (xs.some((x) => x < 18 || x > 150)) continue;
    const m = mean(xs), s = sdS(xs);
    const skew = sum(xs.map((x) => ((x - m) / s) ** 3)) / N1;
    if (m < 53.7 || m > 55.6 || s < 15 || s > 26 || skew < 0.7) continue;
    return xs;
  }
  throw new Error("genu2: no turnaround data");
})();
// Table 2: fill volumes (ml) of 16 cups from one vending machine. Maker's σ = 5, nominal fill 300. The 95% interval
// (σ known) contains 300, but the right-tailed Z test of H₀ : μ ≤ 300 rejects; the χ² test of H₀ : σ² ≤ 25 does not.
const MU2 = 300, SIG2 = 5, V2 = SIG2 * SIG2, N2 = 16;
const T2 = (() => {
  const rng = mulberry32(202691021);
  for (let k = 0; k < 100000; k++) {
    const xs = Array.from({ length: N2 }, () => round(302.3 + 5.2 * gauss(rng), 1));
    if (xs.some((x) => x < 288 || x > 316)) continue;
    const m = mean(xs), s = sdS(xs);
    const z = (m - MU2) / (SIG2 / Math.sqrt(N2));
    const pc = 1 - chisqCdf((N2 - 1) * s * s / V2, N2 - 1);
    if (z < 1.74 || z > 1.9 || s < 4.4 || s > 6.1 || pc < 0.15 || pc > 0.7) continue;
    return xs;
  }
  throw new Error("genu2: no fill data");
})();
// Table 3: hourly earnings ($) of 18 couriers. The app claims $24. The 90% t interval lies wholly below 24 and the
// left-tailed T test of H₀ : μ ≥ 24 rejects at 5% (the two must agree).
const CLAIM = 24, N3 = 18;
const T3 = (() => {
  const rng = mulberry32(202691022);
  for (let k = 0; k < 100000; k++) {
    const xs = Array.from({ length: N3 }, () => round(22.4 + 3.3 * gauss(rng), 2));
    if (xs.some((x) => x < 14 || x > 33)) continue;
    const m = mean(xs), s = sdS(xs);
    const t = (m - CLAIM) / (s / Math.sqrt(N3)), p = tcdf(t, N3 - 1);
    if (p < 0.008 || p > 0.035 || s < 2.6 || s > 4.2) continue;
    return xs;
  }
  throw new Error("genu2: no earnings data");
})();
// Table 4: turnaround times (min) of urgent potassium tests, 14 on the old analyser and 12 on the new one. Records
// say σ = 7 for both. The Toolpak z test of H₀ : μ_Old ≤ μ_New rejects; the pooled T test (S_p > 7) does not.
const SIG4 = 7, VAR4 = SIG4 * SIG4, NO = 14, NN = 12;
const T4 = (() => {
  const rng = mulberry32(202691023);
  for (let k = 0; k < 100000; k++) {
    const o = Array.from({ length: NO }, () => round(37.5 + 8.6 * gauss(rng), 1));
    const nw = Array.from({ length: NN }, () => round(32 + 8.6 * gauss(rng), 1));
    if ([...o, ...nw].some((x) => x < 14 || x > 62)) continue;
    const z = (mean(o) - mean(nw)) / Math.sqrt(VAR4 / NO + VAR4 / NN), pz = 1 - normCdf(z);
    const df = NO + NN - 2, sp2 = ((NO - 1) * varS(o) + (NN - 1) * varS(nw)) / df;
    const t = (mean(o) - mean(nw)) / Math.sqrt(sp2 * (1 / NO + 1 / NN)), pt = 1 - tcdf(t, df);
    const ratio = varS(o) / varS(nw);
    if (pz < 0.012 || pz > 0.04 || pt < 0.065 || pt > 0.2 || ratio < 0.6 || ratio > 1.7) continue;
    return { o, nw };
  }
  throw new Error("genu2: no analyser data");
})();
// Table 5: placement-test scores (out of 100) of 12 learners before and after eight weeks on a language app. The app
// claims a gain of more than 4 points: the paired T test of H₀ : μ ≤ 4 does not reject, although x̄_D > 4 (and a test
// of H₀ : μ ≤ 0 would reject easily). The partial-credit values x̄ = 6, S = 10 give the same decision.
const N5 = 12, MU5 = 4, FB_MEAN = 6, FB_SD = 10;
const T5 = (() => {
  const rng = mulberry32(202691024);
  for (let k = 0; k < 100000; k++) {
    const before = Array.from({ length: N5 }, () => Math.round(58 + 10 * gauss(rng)));
    const after = before.map((b) => Math.round(b + 5.4 + 5.2 * gauss(rng)));
    if ([...before, ...after].some((x) => x < 30 || x > 96)) continue;
    const d = after.map((a, i) => a - before[i]);
    const m = mean(d), s = sdS(d);
    const t = (m - MU5) / (s / Math.sqrt(N5)), p = 1 - tcdf(t, N5 - 1);
    const p0 = 1 - tcdf(m / (s / Math.sqrt(N5)), N5 - 1);
    if (m < 4.8 || m > 6.3 || s < 4 || s > 7 || p < 0.1 || p > 0.32 || p0 > 0.005) continue;
    return { before, after };
  }
  throw new Error("genu2: no app data");
})();

// =====================================================================================================
// 1. Central Limit Theorem [9]  (Lessons 12–13: standard error, the CLT for a skewed variable, the 1 − α range for x̄)
// =====================================================================================================
const clt: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R1 = `K5:K${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Test"); table(c, "K4", "Turnaround (min)");
  col(c, "J", 5, T1.map((_, i) => i + 1)); col(c, "K", 5, T1);

  // ---- numbers ----
  const se = SIG1 / Math.sqrt(N1), pA = 1 - ndist(A1, MU1, se);
  const AL = [0.1, 0.01];
  const lims = AL.map((a) => [ninv(a / 2, MU1, se), ninv(1 - a / 2, MU1, se)]);
  const m1 = mean(T1), z1 = (m1 - MU1) / se;
  const in90 = m1 >= lims[0][0] && m1 <= lims[0][1], in99 = m1 >= lims[1][0] && m1 <= lims[1][1];
  if (in90 || !in99) throw new Error("genu2: Table 1 should be outside the 90% range and inside the 99% range");

  // ---- Q1 ----
  w.say(
    "A hospital lab tracks the turnaround time of a routine blood test: the minutes from the sample",
    "arriving at the lab to the result being sent. From years of records the turnaround time has a",
    `true mean of μ = ${MU1} minutes and a true standard deviation of σ = ${SIG1} minutes, but it is not`,
    "normally distributed: it is right-skewed, as most tests are quick and a few take a long time.",
    `Each week an auditor picks ${N1} tests at random and works out their sample mean turnaround time.`,
  );
  w.skip();
  w.ask(1,
    "If the lab is running as usual, what is the standard error of the auditor's sample mean, and",
    `what is the probability that the sample mean is more than ${A1} minutes? [2]`,
  );
  const q1 = { se: w.ans("Standard error"), p: w.ans(`Pr(sample mean > ${A1})`) };
  w.skip();
  // ---- Q2 ----
  w.ask(2,
    "(a) Single turnaround times are not normally distributed. Why can you still use NORM.DIST to",
    "answer Question 1?",
    `(b) Could the lab use =1-NORM.DIST(${A1},${MU1},${SIG1},TRUE) to find the probability that a single test`,
    `takes more than ${A1} minutes? Explain your answer. [2]`,
  );
  const q2a = w.box("(a) Why NORM.DIST", 3);
  w.skip();
  const q2b = w.box("(b) A single test", 3);
  w.skip();
  // ---- Q3: the 1 − α ranges, a small grid (α in C, lower in D, upper in E) ----
  w.ask(3,
    "Before this week's audit, for each significance α below construct the interval inside which",
    "there is a (1 − α) chance the auditor's sample mean will belong, if the lab is running as",
    "usual. [2]",
  );
  const g0 = w.row;
  label(c, `C${g0}`, "alpha α"); label(c, `D${g0}`, "lower limit"); label(c, `E${g0}`, "upper limit"); label(c, `F${g0}`, "chance inside");
  const grid = AL.map((a, i) => {
    const row = g0 + 1 + i;
    c[`C${row}`] = { v: a, role: "data", align: "left" };
    c[`F${row}`] = { v: `${Math.round((1 - a) * 100)}%`, role: "data", align: "left" };
    return { row, lo: `D${row}`, hi: `E${row}` };
  });
  w.skip(1 + AL.length);
  w.skip();
  // ---- Q4 ----
  w.say(`Table 1 shows the turnaround times, in minutes, of the ${N1} tests the auditor picked this week.`);
  w.skip();
  w.ask(4,
    "Find this week's sample mean and its Z-score. Is the sample mean inside or outside your 90%",
    "interval from Question 3? And your 99% interval? [2]",
  );
  const q4 = { m: w.ans("Sample mean"), z: w.ans("Z-score of the mean"), i90: w.ans("90% interval", "Write Inside or Outside"), i99: w.ans("99% interval", "Write Inside or Outside") };
  w.skip();
  // ---- Q5 ----
  w.ask(5,
    `For the Central Limit Theorem to apply to the auditor's sample mean, the ${N1} turnaround times`,
    "X_1, X_2, …, X_40 must be… [1]",
    "A.   normally distributed",
    "B.   independent and identically distributed",
    "C.   symmetric about their mean",
    "D.   all less than 100 minutes",
  );
  const q5 = w.ans("Answer", "Write A, B, C or D");

  const gridParts: DPart[] = grid.flatMap((g, i) => {
    const a = AL[i], [lo, hi] = lims[i], pc = `${Math.round((1 - a) * 100)}%`;
    return [
      part({ label: `lower limit, α = ${a}`, cell: g.lo, tone: "blue", answer: lo, formula: `=NORM.INV(C${g.row}/2,${MU1},${abs(q1.se)})`,
        explain: `${pc}: α/2 = ${a / 2} in the left tail: NORM.INV(${a / 2}, ${MU1}, SE) = ${MU1} − NORM.S.INV(${1 - a / 2})·SE = ${r4(lo)}.`,
        traps: [{ value: ninv(a, MU1, se), why: "Used α instead of α/2: the two tails share α." }, { value: ninv(a / 2, MU1, SIG1), why: "Used σ = 20: the sample mean's standard deviation is the standard error σ/√n." }] }),
      part({ label: `upper limit, α = ${a}`, cell: g.hi, tone: "blue", answer: hi, formula: `=NORM.INV(1-C${g.row}/2,${MU1},${abs(q1.se)})`,
        explain: `${pc}: NORM.INV(${1 - a / 2}, ${MU1}, SE) = ${r4(hi)}${i === AL.length - 1 ? "; the smaller α, the wider the interval" : ""}.`,
        traps: [{ value: ninv(1 - a, MU1, se), why: "Used 1 − α: the right tail holds only α/2." }, { value: ninv(1 - a / 2, MU1, SIG1), why: "Used σ = 20 instead of the standard error σ/√n." }] }),
    ];
  });

  return {
    tab: "Central Limit Theorem", title: "The Central Limit Theorem",
    items: [
      { kind: "lead", text: `A hospital lab tracks the turnaround time of a routine blood test: the minutes from the sample arriving at the lab to the result being sent. From years of records the turnaround time has a true mean of μ = ${MU1} minutes and a true standard deviation of σ = ${SIG1} minutes, but it is not normally distributed: it is right-skewed, as most tests are quick and a few take a very long time. Each week an auditor picks ${N1} tests at random and works out their sample mean turnaround time.` },
      { kind: "q", n: 1, text: `If the lab is running as usual, what is the standard error of the auditor's sample mean, and what is the probability that the sample mean is more than ${A1} minutes?`, points: 2 },
      { kind: "q", n: 2, text: `(a) Single turnaround times are not normally distributed. Why can you still use NORM.DIST to answer Question 1? (b) Could the lab use =1-NORM.DIST(${A1},${MU1},${SIG1},TRUE) to find the probability that a single test takes more than ${A1} minutes? Explain your answer.`, points: 2 },
      { kind: "q", n: 3, text: "Before this week's audit, for each significance α = 0.1 and α = 0.01 construct the interval inside which there is a (1 − α) chance the auditor's sample mean will belong, if the lab is running as usual.", points: 2 },
      { kind: "lead", text: `Table 1 shows the turnaround times, in minutes, of the ${N1} tests the auditor picked this week.` },
      { kind: "q", n: 4, text: "Find this week's sample mean and its Z-score. Is the sample mean inside or outside your 90% interval from Question 3? And your 99% interval?", points: 2 },
      { kind: "q", n: 5, text: `For the Central Limit Theorem to apply to the auditor's sample mean, the ${N1} turnaround times X_{1}, X_{2}, …, X_{40} must be… A. normally distributed. B. independent and identically distributed. C. symmetric about their mean. D. all less than 100 minutes.`, points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 2, lesson: 12, title: "Standard error and Pr(x̄ > a)", parts: [
        part({ label: "Standard error", cell: q1.se, tone: "blue", answer: se, tol: 0.0005, formula: `=${SIG1}/SQRT(${N1})`,
          explain: `The standard deviation of the sample mean is the standard error σ/√n = ${SIG1}/√${N1} = ${r4(se)}.`,
          traps: [{ value: SIG1 / N1, why: "Divided by n instead of √n." }, { value: SIG1 * SIG1 / N1, why: "That is σ²/n, the variance of X̄: take its square root." }] }),
        part({ label: `Pr(sample mean > ${A1})`, cell: q1.p, tone: "blue", format: "prob", answer: pA, formula: `=1-NORM.DIST(${A1},${MU1},${q1.se},TRUE)`,
          explain: `By the CLT X̄ ≈ N(${MU1}, SE): right tail 1 − NORM.DIST(${A1}, ${MU1}, ${r4(se)}, TRUE) = ${r4(pA)}.`,
          traps: [{ value: 1 - ndist(A1, MU1, SIG1), why: "Used σ = 20: the sample mean's standard deviation is the standard error." }, { value: 1 - pA, why: `That is Pr(sample mean < ${A1}): "more than" is the right tail.` }] }),
      ] },
      { n: 2, points: 2, lesson: 12, title: "Why NORM.DIST for the mean of a skewed variable, but not for one test", parts: [
        { label: "(a) Why NORM.DIST", cell: q2a.cell, box: q2a.box, tone: "pink", formula: "",
          answer: `The Central Limit Theorem: the ${N1} turnaround times are independent and identically distributed, so for large n their sample mean is approximately normal with mean μ = ${MU1} and standard deviation the standard error σ/√n = ${r2(se)}, whatever the shape of single times. n = ${N1} is large enough.`,
          written: [
            "The Central Limit Theorem",
            `The ${N1} times are independent and identically distributed (randomly picked tests) and n = ${N1} is large`,
            `So the sample mean is approximately normal, X̄ ≈ N(${MU1}, σ/√n = ${r2(se)}), even though single times are skewed`,
          ],
          explain: "His Lesson 13 notes: even if the X_i are not normally distributed, for large n, X̄ ~ N(μ, standard error) is approximately true." },
        { label: "(b) A single test", cell: q2b.cell, box: q2b.box, tone: "pink", formula: "",
          answer: `No. A single turnaround time is right-skewed, not normal, so a normal probability (NORM.DIST) doesn't apply to it: the CLT is only about the average of many tests. (For one test σ = ${SIG1} would be the right spread, not the standard error; the problem is the shape.)`,
          written: [
            "No: a single test's time is right-skewed, not normally distributed, so NORM.DIST gives the wrong probability",
            "The CLT only makes the sample mean (an average of many tests) approximately normal, not one value",
          ],
          explain: "The CLT changes the distribution of the average, not of single draws: his simulation shows single draws keep their own shape while averages become bell-shaped." },
      ] },
      { n: 3, points: 2, lesson: 13, title: "The (1 − α) range for the sample mean at 90% and 99%", parts: gridParts },
      { n: 4, points: 2, lesson: 13, title: "This week's sample mean: Z-score, inside or outside", parts: [
        part({ label: "Sample mean", cell: q4.m, tone: "blue", answer: m1, formula: `=AVERAGE(${R1})`, explain: `AVERAGE of Table 1: x̄ = ${r4(m1)} minutes.` }),
        part({ label: "Z-score of the mean", cell: q4.z, tone: "blue", answer: z1, formula: `=(${q4.m}-${MU1})/${q1.se}`,
          explain: `Z = (x̄ − μ)/(σ/√n) = (${r4(m1)} − ${MU1})/${r4(se)} = ${r4(z1)}.`,
          traps: [{ value: (m1 - MU1) / SIG1, why: "Divided by σ: the Z-score of a sample mean divides by the standard error σ/√n." }, { value: (m1 - MU1) / sdS(T1), why: "Divided by the sample's S: σ = 20 is known, and the mean's spread is σ/√n." }] }),
        { label: "Inside or outside the 90% interval", cell: q4.i90, tone: "pink", options: INOUT, answer: in90 ? "Inside" : "Outside", formula: in90 ? "\"Inside\"" : "\"Outside\"",
          explain: `x̄ = ${r2(m1)} is ${in90 ? "inside" : "above"} the 90% interval ${r2(lims[0][0])} to ${r2(lims[0][1])}.` },
        { label: "Inside or outside the 99% interval", cell: q4.i99, tone: "pink", options: INOUT, answer: in99 ? "Inside" : "Outside", formula: in99 ? "\"Inside\"" : "\"Outside\"",
          explain: `x̄ = ${r2(m1)} is ${in99 ? "inside" : "outside"} the wider 99% interval ${r2(lims[1][0])} to ${r2(lims[1][1])}.` },
      ] },
      { n: 5, points: 1, lesson: 12, title: "The conditions of the Central Limit Theorem", parts: [
        { label: "Which condition", cell: q5, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "His CLT: let X_1, …, X_n be identical and independent random variables with true mean μ and standard deviation σ; for large n the Z-score of the sample mean is approximately N(0, 1). They need not be normal or symmetric (F25 Exam 2: independent and identical)." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Confidence intervals [11]  (Lessons 14–15: σ known; nothing known; sample variance, biased and unbiased)
// =====================================================================================================
const ci: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R2 = `K5:K${4 + N2}`;
  table(c, "J3", "Table 2"); table(c, "J4", "Cup"); table(c, "K4", "Fill volume (ml)");
  col(c, "J", 5, T2.map((_, i) => i + 1)); col(c, "K", 5, T2);

  // ---- numbers ----
  const m2 = mean(T2), se2 = SIG2 / Math.sqrt(N2), z95 = normInv(0.975), lo6 = m2 - z95 * se2, hi6 = m2 + z95 * se2;
  if (!(lo6 < MU2 && MU2 < hi6)) throw new Error("genu2: 300 should be inside the 95% interval");
  const z99 = normInv(0.995), lo99 = m2 - z99 * se2, hi99 = m2 + z99 * se2;
  const m3 = mean(T3), s3 = sdS(T3), sP3 = s3 * Math.sqrt((N3 - 1) / N3), nu = N3 - 1, se3 = s3 / Math.sqrt(N3);
  const t90 = tinv(0.95, nu), z90 = normInv(0.95), lo8 = m3 - t90 * se3, hi8 = m3 + t90 * se3;
  if (!(hi8 < CLAIM)) throw new Error("genu2: the 90% interval should lie below 24");
  const N3b = 4 * N3, t90b = tinv(0.95, N3b - 1), wid = 2 * t90 * se3, widB = 2 * t90b * s3 / Math.sqrt(N3b);
  const vS = varS(T3), vP = vS * (N3 - 1) / N3;

  // ---- Q6 ----
  w.say(
    "A vending-machine operator's drinks machines pour each drink into a cup. The machines' maker",
    `states that the fill volume is normally distributed with standard deviation σ = ${SIG2} ml, and the`,
    `operator sets every machine to a nominal fill of ${MU2} ml. Table 2 shows the fill volumes, in ml,`,
    `of ${N2} cups taken at random from one machine.`,
  );
  w.skip();
  w.ask(6,
    `The operator trusts the maker's σ = ${SIG2} ml, but not that this machine really fills ${MU2} ml`,
    "on average. Given the sample in Table 2, construct an interval inside which there is a 95%",
    "chance the machine's true mean fill volume belongs. [3]",
  );
  const q6 = { a: w.ans("alpha"), n: w.ans("n"), z: w.ans("Z"), s: w.ans("sigma"), m: w.ans("X^bar"), lo: w.ans("lower limit"), hi: w.ans("upper limit") };
  w.skip();
  // ---- Q7 ----
  w.ask(7,
    "The operator's manager asks for an interval with 99% confidence instead. Without working it out,",
    "would it be wider or narrower than your interval in Question 6? Explain your answer. [1]",
  );
  const q7 = w.box("Your answer");
  w.skip();
  // ---- Q8 (Table 3 starts beside its context) ----
  const t3 = w.row;
  table(c, `J${t3}`, "Table 3"); table(c, `J${t3 + 1}`, "Courier"); table(c, `K${t3 + 1}`, "Earnings ($/hour)");
  col(c, "J", t3 + 2, T3.map((_, i) => i + 1)); col(c, "K", t3 + 2, T3);
  const R3 = `K${t3 + 2}:K${t3 + 1 + N3}`;
  w.say(
    "A gig-delivery app tells people thinking of signing up that its couriers \"earn $24 an hour on",
    `average\". Table 3 shows the hourly earnings, in $, of ${N3} of the app's couriers chosen at random.`,
    "We know neither the true mean nor the true standard deviation of couriers' hourly earnings.",
  );
  w.skip();
  w.ask(8,
    "Construct a confidence interval inside which there is a 90% chance the true mean hourly",
    "earnings of the app's couriers belong. [3]",
  );
  const q8 = { a: w.ans("alpha"), n: w.ans("n"), m: w.ans("X^bar"), s: w.ans("Sample std dev S"), nu: w.ans("Degrees of freedom ν"), t: w.ans("T"), lo: w.ans("lower limit"), hi: w.ans("upper limit") };
  w.skip();
  // ---- Q9 ----
  w.ask(9,
    "(a) What does your interval in Question 8 tell someone thinking of signing up about the app's",
    "claim of $24 an hour?",
    `(b) Suppose the app had surveyed ${N3b} couriers instead of ${N3}, and found about the same sample`,
    "mean and standard deviation. Would the interval be wider or narrower, and by roughly how",
    "much? [2]",
  );
  const q9a = w.box("(a) The $24 claim", 3);
  w.skip();
  const q9b = w.box(`(b) ${N3b} couriers`, 3);
  w.skip();
  // ---- Q10 ----
  w.ask(10,
    "Find the sample variance of the hourly earnings in Table 3, and the \"dumb variance\", which",
    "divides by n instead of n − 1. [1]",
  );
  const q10 = { vs: w.ans("Sample variance"), vd: w.ans("Dumb variance") };
  w.skip();
  // ---- Q11 ----
  w.ask(11,
    "Which of your two answers in Question 10 is an unbiased estimator of the true variance σ²?",
    "Explain what unbiased means. [1]",
  );
  const q11 = w.box("Your answer");

  return {
    tab: "Confidence intervals", title: "Confidence intervals",
    items: [
      { kind: "lead", text: `A vending-machine operator's drinks machines pour each drink into a cup. The machines' maker states that the fill volume is normally distributed with standard deviation σ = ${SIG2} ml, and the operator sets every machine to a nominal fill of ${MU2} ml. Table 2 shows the fill volumes, in ml, of ${N2} cups taken at random from one machine.` },
      { kind: "q", n: 6, text: `The operator trusts the maker's σ = ${SIG2} ml, but not that this machine really fills ${MU2} ml on average. Given the sample in Table 2, construct an interval inside which there is a 95% chance the machine's true mean fill volume belongs.`, points: 3 },
      { kind: "q", n: 7, text: "The operator's manager asks for an interval with 99% confidence instead. Without working it out, would it be wider or narrower than your interval in Question 6? Explain your answer.", points: 1 },
      { kind: "lead", text: `A gig-delivery app tells people thinking of signing up that its couriers "earn $24 an hour on average". Table 3 shows the hourly earnings, in $, of ${N3} of the app's couriers chosen at random. We know neither the true mean nor the true standard deviation of couriers' hourly earnings.` },
      { kind: "q", n: 8, text: "Construct a confidence interval inside which there is a 90% chance the true mean hourly earnings of the app's couriers belong.", points: 3 },
      { kind: "q", n: 9, text: `(a) What does your interval in Question 8 tell someone thinking of signing up about the app's claim of $24 an hour? (b) Suppose the app had surveyed ${N3b} couriers instead of ${N3}, and found about the same sample mean and standard deviation. Would the interval be wider or narrower, and by roughly how much?`, points: 2 },
      { kind: "q", n: 10, text: "Find the sample variance of the hourly earnings in Table 3, and the \"dumb variance\", which divides by n instead of n − 1.", points: 1 },
      { kind: "q", n: 11, text: "Which of your two answers in Question 10 is an unbiased estimator of the true variance σ^{2}? Explain what unbiased means.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 6, points: 3, lesson: 14, title: "σ known: 95% interval for the true mean", parts: [
        part({ label: "alpha", cell: q6.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "95% confidence: α = 0.05." }),
        part({ label: "n", cell: q6.n, tone: "pink", answer: N2, tol: 0, formula: `=COUNT(${R2})`, explain: `${N2} cups in Table 2.` }),
        part({ label: "Z", cell: q6.z, tone: "blue", answer: z95, formula: `=NORM.S.INV(1-${q6.a}/2)`,
          explain: "σ is known, so Z_α/2 = NORM.S.INV(1 − α/2) = NORM.S.INV(0.975) = 1.96.",
          traps: [{ value: normInv(0.95), why: "Used 1 − α: a two-sided interval puts α/2 in each tail." }, { value: tinv(0.975, N2 - 1), why: "Used T.INV: σ = 5 is trusted, so the critical value is a Z value." }] }),
        part({ label: "sigma", cell: q6.s, tone: "pink", answer: SIG2, tol: 0, formula: `=${SIG2}`, explain: `The maker's σ = ${SIG2} ml, which the operator trusts.`,
          traps: [{ value: sdS(T2), why: "That is the sample's S: σ = 5 is trusted, so use it." }] }),
        part({ label: "X^bar", cell: q6.m, tone: "blue", answer: m2, formula: `=AVERAGE(${R2})`, explain: `The point estimate of the true mean: x̄ = ${r4(m2)} ml.` }),
        part({ label: "lower limit", cell: q6.lo, tone: "blue", answer: lo6, formula: `=${q6.m}-${q6.z}*${q6.s}/SQRT(${q6.n})`,
          explain: `μ is unknown, so centre on x̄: x̄ − Z_α/2·σ/√n = ${r4(m2)} − 1.96 × ${r4(se2)} = ${r4(lo6)}.`,
          traps: [{ value: MU2 - z95 * se2, why: "Centred on 300: the true mean is unknown, so centre on the sample mean." }, { value: m2 - z95 * SIG2, why: "Used σ instead of the standard error σ/√n." }, { value: m2 - tinv(0.975, N2 - 1) * se2, why: "Used T.INV: σ is known, so use NORM.S.INV." }, { value: m2 - normInv(0.95) * se2, why: "Used Z for 1 − α instead of 1 − α/2." }] }),
        part({ label: "upper limit", cell: q6.hi, tone: "blue", answer: hi6, formula: `=${q6.m}+${q6.z}*${q6.s}/SQRT(${q6.n})`,
          explain: `x̄ + Z_α/2·σ/√n = ${r4(hi6)}.`,
          traps: [{ value: MU2 + z95 * se2, why: "Centred on 300: centre on the sample mean." }, { value: m2 + z95 * SIG2, why: "Used σ instead of σ/√n." }, { value: m2 + tinv(0.975, N2 - 1) * se2, why: "Used T.INV: σ is known, so use NORM.S.INV." }] }),
      ] },
      { n: 7, points: 1, lesson: 14, title: "A 99% interval: wider or narrower?", parts: [
        { label: "Wider or narrower at 99%", cell: q7.cell, box: q7.box, tone: "pink", formula: "",
          answer: `Wider. It has the same centre x̄ = ${r2(m2)} and the same standard error σ/√n = ${r2(se2)}, but Z grows from NORM.S.INV(0.975) = 1.96 to NORM.S.INV(0.995) = ${r3(z99)}, so the half-width grows from ${r2(z95 * se2)} to ${r2(z99 * se2)} ml (${r2(lo99)} to ${r2(hi99)}). To be more sure of catching the true mean the interval must be wider.`,
          written: [
            "Wider",
            `Same centre x̄ and same standard error σ/√n = ${r2(se2)}; only Z changes`,
            `Z = NORM.S.INV(1 − 0.01/2) = ${r3(z99)} is bigger than 1.96 (α is smaller, so less probability is left in the tails)`,
          ],
          explain: "F25 Exam 2 MC: as the significance α decreases, the distance between the two critical values increases; the interval is x̄ ± Z_α/2·σ/√n." },
      ] },
      { n: 8, points: 3, lesson: 15, title: "Nothing known: the 90% t interval", parts: [
        part({ label: "alpha", cell: q8.a, tone: "pink", answer: 0.1, tol: 0, formula: "=0.1", explain: "90% confidence: α = 0.1." }),
        part({ label: "n", cell: q8.n, tone: "pink", answer: N3, tol: 0, formula: `=COUNT(${R3})`, explain: `${N3} couriers in Table 3.` }),
        part({ label: "X^bar", cell: q8.m, tone: "blue", answer: m3, formula: `=AVERAGE(${R3})`, explain: `AVERAGE of Table 3: x̄ = ${r4(m3)} $/hour.` }),
        part({ label: "Sample std dev S", cell: q8.s, tone: "blue", answer: s3, formula: `=STDEV.S(${R3})`, explain: `σ is unknown, so estimate it with S = STDEV.S (divides by n − 1) = ${r4(s3)}.`,
          traps: [{ value: sP3, why: "Used STDEV.P (divides by n): the sample standard deviation is STDEV.S." }, { value: s3 * s3, why: "That is the sample variance S²: take its square root." }] }),
        part({ label: "Degrees of freedom ν", cell: q8.nu, tone: "pink", answer: nu, tol: 0, formula: `=${q8.n}-1`, explain: `ν = n − 1 = ${nu}.`,
          traps: [{ value: N3, why: "ν is n − 1, not n." }] }),
        part({ label: "T", cell: q8.t, tone: "blue", answer: t90, formula: `=T.INV(1-${q8.a}/2,${q8.nu})`,
          explain: `T_α/2 = T.INV(1 − α/2, n − 1) = T.INV(0.95, ${nu}) = ${r4(t90)}.`,
          traps: [{ value: z90, why: "Used NORM.S.INV: σ is unknown, so use T.INV with ν = n − 1." }, { value: tinv(0.95, N3), why: "Used ν = n instead of n − 1." }, { value: tinv(0.9, nu), why: "Used 1 − α instead of 1 − α/2." }, { value: tinv(0.05, nu), why: "That is the negative T value: use 1 − α/2." }] }),
        part({ label: "lower limit", cell: q8.lo, tone: "blue", answer: lo8, formula: `=${q8.m}-(${q8.s}/SQRT(${q8.n}))*${q8.t}`,
          explain: `x̄ − (S/√n)·T_α/2 = ${r4(m3)} − (${r4(s3)}/√${N3}) × ${r4(t90)} = ${r4(lo8)}.`,
          traps: [{ value: m3 - z90 * se3, why: "Used a Z value: with σ unknown use T.INV." }, { value: m3 - t90 * sP3 / Math.sqrt(N3), why: "Used STDEV.P instead of STDEV.S." }, { value: m3 - t90 * s3, why: "Forgot to divide S by √n." }] }),
        part({ label: "upper limit", cell: q8.hi, tone: "blue", answer: hi8, formula: `=${q8.m}+(${q8.s}/SQRT(${q8.n}))*${q8.t}`,
          explain: `x̄ + (S/√n)·T_α/2 = ${r4(hi8)}.`,
          traps: [{ value: m3 + z90 * se3, why: "Used a Z value: with σ unknown use T.INV." }, { value: m3 + t90 * s3, why: "Forgot to divide S by √n." }] }),
      ] },
      { n: 9, points: 2, lesson: 15, title: "The $24 claim, and a bigger sample", parts: [
        { label: "(a) The $24 claim", cell: q9a.cell, box: q9a.box, tone: "pink", formula: "",
          answer: `We are 90% sure the true mean hourly earnings are between $${usd(lo8)} and $${usd(hi8)}. The whole interval is below $${CLAIM}, so the app's claim looks too high: couriers probably earn less than $${CLAIM} an hour on average. It is not proof, as 10% of such intervals miss the true mean.`,
          written: [
            `90% sure the true mean hourly earnings are between $${usd(lo8)} and $${usd(hi8)}`,
            `The whole interval is below $${CLAIM} (upper limit $${usd(hi8)}), so the claim of $${CLAIM} looks too high`,
            "It is not proof: a 90% interval misses the true mean 10% of the time",
          ],
          explain: "His Lesson 15 recap: \"I am 90% sure the new average is in between … Beware! This isn't proof.\"" },
        { label: `(b) ${N3b} couriers`, cell: q9b.cell, box: q9b.box, tone: "pink", formula: "",
          answer: `Narrower, to roughly half the width. The half-width is T·S/√n: with ${N3b} = 4 × ${N3} couriers, √n doubles, so S/√n halves, and T.INV(0.95, ${N3b - 1}) = ${r3(t90b)} is also a little smaller than ${r3(t90)}. The width would fall from about $${usd(wid)} to about $${usd(widB)}, a bit less than half.`,
          written: [
            "Narrower",
            `About half as wide: the standard error S/√n halves when n is multiplied by 4 (√4 = 2)`,
            `T.INV(0.95, ${N3b - 1}) = ${r3(t90b)} is slightly below T.INV(0.95, ${nu}) = ${r3(t90)}, so a bit less than half (width ≈ $${usd(widB)} instead of $${usd(wid)})`,
          ],
          explain: "F25 Exam 2 MC: the standard error of the mean decreases as the sample size increases; it falls like 1/√n." },
      ] },
      { n: 10, points: 1, lesson: 15, title: "Sample variance and dumb variance", parts: [
        part({ label: "Sample variance", cell: q10.vs, tone: "blue", answer: vS, formula: `=VAR.S(${R3})`,
          explain: `VAR.S divides the sum of squared distances from x̄ by n − 1 = ${N3 - 1}: S² = ${r4(vS)}.`,
          traps: [{ value: vP, why: "Used VAR.P (divides by n): that is the dumb variance." }, { value: Math.sqrt(vS), why: "That is S; the variance is S²." }] }),
        part({ label: "Dumb variance", cell: q10.vd, tone: "blue", answer: vP, formula: `=VAR.P(${R3})`,
          explain: `Divide by n = ${N3} instead of n − 1: VAR.P, or VAR.S × ${N3 - 1}/${N3} = ${r4(vP)}.`,
          traps: [{ value: vS, why: "That is the sample variance (divides by n − 1)." }, { value: Math.sqrt(vP), why: "That is a standard deviation: the dumb variance is not square-rooted." }] }),
      ] },
      { n: 11, points: 1, lesson: 15, title: "Which estimator is unbiased", parts: [
        { label: "Which is unbiased", cell: q11.cell, box: q11.box, tone: "pink", formula: "",
          answer: `The sample variance (VAR.S, dividing by n − 1), ${r2(vS)}. Unbiased means that on average, over many samples, the estimator equals the true parameter σ². The dumb variance divides by n and on average is only (n − 1)/n = ${N3 - 1}/${N3} of σ², so it is biased (too small).`,
          written: [
            `The sample variance S² (VAR.S, divide by n − 1) = ${r2(vS)} is unbiased`,
            "Unbiased: averaged over many samples the estimator equals the true parameter σ²",
            `The dumb variance (divide by n) is biased: on average it is (n − 1)/n = ${N3 - 1}/${N3} of σ², too small`,
          ],
          explain: "His Lesson 15: an estimate is biased if on average it is not equal to the true parameter; the dumb variance is biased, the sample variance is unbiased." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Hypothesis testing [13]  (Lessons 16–18: Z right tail, χ² right tail, T left tail, Type I and II errors)
// =====================================================================================================
const ht: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R2 = `K5:K${4 + N2}`;
  table(c, "J3", "Table 2"); table(c, "J4", "Cup"); table(c, "K4", "Fill volume (ml)");
  col(c, "J", 5, T2.map((_, i) => i + 1)); col(c, "K", 5, T2);

  // ---- numbers ----
  const m2 = mean(T2), s2 = sdS(T2), se2 = SIG2 / Math.sqrt(N2);
  const z = (m2 - MU2) / se2, zc = normInv(0.95), pz = 1 - normCdf(z), rz = pz < 0.05;
  if (!rz || z > normInv(0.975)) throw new Error("genu2: the Z test should reject while 300 is inside the 95% interval");
  const v2 = varS(T2), chi = (N2 - 1) * v2 / V2, cc = chisqInv(0.95, N2 - 1), pc = 1 - chisqCdf(chi, N2 - 1), rc = pc < 0.05;
  if (rc) throw new Error("genu2: the χ² test should not reject");
  const m3 = mean(T3), s3 = sdS(T3);
  const t = (m3 - CLAIM) / (s3 / Math.sqrt(N3)), tc = tinv(0.05, N3 - 1), pt = tcdf(t, N3 - 1), rt = pt < 0.05;
  if (!rt) throw new Error("genu2: the T test should reject");

  // ---- Q12 ----
  w.say(
    `Table 2 again shows the fill volumes, in ml, of the ${N2} cups from the operator's machine. The`,
    `operator suspects that the machine is overfilling, giving away drink, but continues to trust`,
    `σ = ${SIG2} ml.`,
  );
  w.skip();
  w.ask(12,
    `Test the null hypothesis H₀ : μ ≤ ${MU2} with α = 0.05, where μ is the machine's true mean fill`,
    "volume in ml. [3]",
  );
  const q12 = { n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q13 ----
  w.ask(13,
    `Your 95% interval in Question 6 contains ${MU2} ml. Must your decision in Question 12 then be DR?`,
    "Explain your answer. [1]",
  );
  const q13 = w.box("Your answer");
  w.skip();
  // ---- Q14 ----
  w.say(
    `The operator now wonders whether the maker's σ = ${SIG2} ml can still be trusted: a worn valve would`,
    "make the fill volumes more variable. Assume the fill volumes are normally distributed.",
  );
  w.skip();
  w.ask(14,
    `Use Table 2 to test the null hypothesis H₀ : σ² ≤ ${V2} with α = 0.05, where σ² is the true`,
    "variance of the machine's fill volumes. [3]",
  );
  const q14 = { n: w.ans("n"), a: w.ans("alpha"), v: w.ans("Sample variance"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q15 ----
  w.ask(15, `Does your decision in Question 14 prove that σ = ${SIG2} ml? Explain your answer. [1]`);
  const q15 = w.box("Your answer");
  w.skip();
  // ---- Q16 (Table 3 starts beside its context) ----
  const t3 = w.row;
  table(c, `J${t3}`, "Table 3"); table(c, `J${t3 + 1}`, "Courier"); table(c, `K${t3 + 1}`, "Earnings ($/hour)");
  col(c, "J", t3 + 2, T3.map((_, i) => i + 1)); col(c, "K", t3 + 2, T3);
  const R3 = `K${t3 + 2}:K${t3 + 1 + N3}`;
  w.say(
    `Table 3 again shows the hourly earnings, in $, of the ${N3} couriers. A consumer group suspects`,
    `that the app's claim that couriers "earn $${CLAIM} an hour on average" is too high. Nothing is known`,
    "about the true mean or the true standard deviation of couriers' hourly earnings.",
  );
  w.skip();
  w.ask(16,
    `Test the null hypothesis H₀ : μ ≥ ${CLAIM} with α = 0.05, where μ is the true mean hourly earnings`,
    "of the app's couriers. [3]",
  );
  const q16 = { n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q17 ----
  w.ask(17,
    "(a) In the context of Question 16, what would a Type I error be? And a Type II error?",
    "(b) Given your decision in Question 16, which of these two errors could you have made?",
    "Explain your answer. [2]",
  );
  const q17a = w.box("(a) Type I and Type II", 4);
  w.skip();
  const q17b = w.box("(b) Which one here", 3);

  return {
    tab: "Hypothesis testing", title: "Hypothesis testing",
    items: [
      { kind: "lead", text: `Table 2 again shows the fill volumes, in ml, of the ${N2} cups from the operator's machine. The operator suspects that the machine is overfilling, giving away drink, but continues to trust σ = ${SIG2} ml.` },
      { kind: "q", n: 12, text: `Test the null hypothesis H_{0} : μ ≤ ${MU2} with α = 0.05, where μ is the machine's true mean fill volume in ml.`, points: 3 },
      { kind: "q", n: 13, text: `Your 95% interval in Question 6 contains ${MU2} ml. Must your decision in Question 12 then be DR? Explain your answer.`, points: 1 },
      { kind: "lead", text: `The operator now wonders whether the maker's σ = ${SIG2} ml can still be trusted: a worn valve would make the fill volumes more variable. Assume the fill volumes are normally distributed.` },
      { kind: "q", n: 14, text: `Use Table 2 to test the null hypothesis H_{0} : σ^{2} ≤ ${V2} with α = 0.05, where σ^{2} is the true variance of the machine's fill volumes.`, points: 3 },
      { kind: "q", n: 15, text: `Does your decision in Question 14 prove that σ = ${SIG2} ml? Explain your answer.`, points: 1 },
      { kind: "lead", text: `Table 3 again shows the hourly earnings, in $, of the ${N3} couriers. A consumer group suspects that the app's claim that couriers "earn $${CLAIM} an hour on average" is too high. Nothing is known about the true mean or the true standard deviation of couriers' hourly earnings.` },
      { kind: "q", n: 16, text: `Test the null hypothesis H_{0} : μ ≥ ${CLAIM} with α = 0.05, where μ is the true mean hourly earnings of the app's couriers.`, points: 3 },
      { kind: "q", n: 17, text: "(a) In the context of Question 16, what would a Type I error be? And a Type II error? (b) Given your decision in Question 16, which of these two errors could you have made? Explain.", points: 2 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 12, points: 3, lesson: 16, title: "Z test, σ known, right tail", parts: [
        part({ label: "n", cell: q12.n, tone: "pink", answer: N2, tol: 0, formula: `=COUNT(${R2})`, explain: `${N2} cups in Table 2.` }),
        part({ label: "alpha", cell: q12.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q12.st, tone: "blue", answer: z, formula: `=(AVERAGE(${R2})-${MU2})/(${SIG2}/SQRT(${q12.n}))`,
          explain: `σ = ${SIG2} is trusted, so Z = (x̄ − ${MU2})/(σ/√n) = (${r4(m2)} − ${MU2})/(${SIG2}/√${N2}) = ${r4(z)}.`,
          traps: [{ value: (m2 - MU2) / SIG2, why: "Divided by σ instead of the standard error σ/√n." }, { value: (m2 - MU2) / (s2 / Math.sqrt(N2)), why: "Used the sample's S: σ = 5 is trusted, so divide by σ/√n." }] }),
        part({ label: "Critical value", cell: q12.cv, tone: "blue", answer: zc, formula: `=NORM.S.INV(1-${q12.a})`,
          explain: `H₀ : μ ≤ ${MU2} is rejected only by large Z: right tail, NORM.S.INV(1 − α) = NORM.S.INV(0.95) = ${r4(zc)}.`,
          traps: [{ value: -zc, why: "Wrong sign: a right-tail critical value is positive." }, { value: normInv(0.975), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, N2 - 1), why: "Used T.INV: σ is known, so use NORM.S.INV." }] }),
        part({ label: "p-value", cell: q12.p, tone: "blue", format: "prob", answer: pz, formula: `=1-NORM.S.DIST(${q12.st},TRUE)`,
          explain: `Right tail: 1 − NORM.S.DIST(Z, TRUE) = ${r4(pz)}.`,
          traps: [{ value: 1 - pz, why: "Took the left tail: H₀ : μ ≤ 300 is a right-tail test." }, { value: 2 * pz, why: "Doubled it, but this test is one-tailed." }, { value: 1 - tcdf(z, N2 - 1), why: "Used T.DIST: σ is known, so use NORM.S.DIST." }] }),
        { label: "Decision", cell: q12.d, tone: "pink", options: DECISIONS, answer: decide(rz), formula: DEC(rz),
          explain: `p = ${r4(pz)} < 0.05 (Z = ${r4(z)} > ${r4(zc)}): reject H₀; evidence the machine fills more than ${MU2} ml on average.` },
      ] },
      { n: 13, points: 1, lesson: 17, title: "Must the test agree with the 95% interval?", parts: [
        { label: "Must the decision be DR", cell: q13.cell, box: q13.box, tone: "pink", formula: "",
          answer: `No. The 95% interval matches a two-tailed test at α = 0.05, with 2.5% in each tail (critical values ±1.96). Question 12 is one-tailed: all 5% is in the right tail, so the critical value is only ${r3(zc)}. Here Z = ${r3(z)} is between ${r3(zc)} and 1.96, so we reject in Question 12 even though ${MU2} is inside the interval.`,
          written: [
            "No, it need not be DR",
            "The 95% interval corresponds to a two-tailed test (2.5% in each tail, ±1.96)",
            `Q12 is right-tailed with all 5% in one tail, critical value ${r3(zc)}`,
            `Here Z = ${r3(z)} is between ${r3(zc)} and 1.96: R in Q12 although ${MU2} is inside the interval`,
          ],
          explain: "Like his Exam 3 \"Must your answers to Questions 7 and 8 be the same?\": one tail or two changes the threshold." },
      ] },
      { n: 14, points: 3, lesson: 18, title: "Chi-squared test for a variance, right tail", parts: [
        part({ label: "n", cell: q14.n, tone: "pink", answer: N2, tol: 0, formula: `=COUNT(${R2})`, explain: `${N2} cups in Table 2.` }),
        part({ label: "alpha", cell: q14.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Sample variance", cell: q14.v, tone: "blue", answer: v2, formula: `=VAR.S(${R2})`, explain: `VAR.S: the sample variance S² (divides by n − 1) = ${r4(v2)}.`,
          traps: [{ value: Math.sqrt(v2), why: "That is S; the test uses the variance S²." }, { value: v2 * (N2 - 1) / N2, why: "VAR.P divides by n; use VAR.S." }] }),
        part({ label: "Test statistic", cell: q14.st, tone: "blue", answer: chi, formula: `=(${q14.n}-1)*${q14.v}/${V2}`,
          explain: `χ² = ((n − 1)/σ₀²)·S² = ${N2 - 1} × ${r4(v2)}/${V2} = ${r4(chi)}.`,
          traps: [{ value: N2 * v2 / V2, why: "Used n instead of n − 1." }, { value: (N2 - 1) * v2 / SIG2, why: "Divided by σ₀ = 5 instead of σ₀² = 25." }, { value: (N2 - 1) * Math.sqrt(v2) / SIG2, why: "Used S and σ; the statistic uses the variances S² and σ₀²." }] }),
        part({ label: "Critical value", cell: q14.cv, tone: "blue", answer: cc, formula: `=CHISQ.INV(1-${q14.a},${q14.n}-1)`,
          explain: `H₀ : σ² ≤ ${V2} is rejected only by a large statistic: right tail, CHISQ.INV(1 − α, n − 1) = CHISQ.INV(0.95, ${N2 - 1}) = ${r4(cc)}.`,
          traps: [{ value: chisqInv(0.05, N2 - 1), why: "Used the left tail: H₀ : σ² ≤ 25 is a right-tail test." }, { value: chisqInv(0.95, N2), why: "Used n degrees of freedom; it is n − 1." }, { value: chisqInv(0.975, N2 - 1), why: "Used α/2, but this test is one-tailed." }] }),
        part({ label: "p-value", cell: q14.p, tone: "blue", format: "prob", answer: pc, formula: `=1-CHISQ.DIST(${q14.st},${q14.n}-1,TRUE)`,
          explain: `Right tail: 1 − CHISQ.DIST(χ², ${N2 - 1}, TRUE) = ${r4(pc)}.`,
          traps: [{ value: 1 - pc, why: "Took the left tail: H₀ : σ² ≤ 25 is a right-tail test." }, { value: 1 - chisqCdf(chi, N2), why: "Used n degrees of freedom; it is n − 1." }, { value: 2 * pc, why: "Doubled it, but this test is one-tailed." }] }),
        { label: "Decision", cell: q14.d, tone: "pink", options: DECISIONS, answer: decide(rc), formula: DEC(rc),
          explain: `p = ${r4(pc)} > 0.05 (χ² = ${r4(chi)} < ${r4(cc)}): do not reject H₀; no evidence the fills have become more variable.` },
      ] },
      { n: 15, points: 1, lesson: 18, title: "Does DR prove σ = 5?", parts: [
        { label: "Does DR prove σ = 5", cell: q15.cell, box: q15.box, tone: "pink", formula: "",
          answer: `No. DR only means that a sample variance of ${r2(v2)} (S = ${r2(s2)}) is not unusually large if σ² = ${V2}: there is a ${pct(pc)} chance of a statistic this big or bigger. The true σ could still be somewhat above ${SIG2} ml and the test missed it (a Type II error). We have no evidence against σ = ${SIG2}, which is not the same as proof.`,
          written: [
            "No: not rejecting H₀ does not prove it",
            `DR means S² = ${r2(v2)} is not unusual if σ² = ${V2} (p = ${r3(pc)} > 0.05): there is no evidence against σ = ${SIG2}`,
            `σ could still be above ${SIG2} and the test missed it: that would be a Type II error`,
          ],
          explain: "His Lesson 16: we either reject or do not reject H₀; we never accept it. Not rejecting a false H₀ is a Type II error." },
      ] },
      { n: 16, points: 3, lesson: 17, title: "T test, σ unknown, left tail", parts: [
        part({ label: "n", cell: q16.n, tone: "pink", answer: N3, tol: 0, formula: `=COUNT(${R3})`, explain: `${N3} couriers in Table 3.` }),
        part({ label: "alpha", cell: q16.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q16.st, tone: "blue", answer: t, formula: `=(AVERAGE(${R3})-${CLAIM})/(STDEV.S(${R3})/SQRT(${q16.n}))`,
          explain: `σ is unknown, so T = (x̄ − ${CLAIM})/(S/√n) with S = STDEV.S = ${r4(s3)}: T = (${r4(m3)} − ${CLAIM})/(${r4(s3)}/√${N3}) = ${r4(t)}.`,
          traps: [{ value: (m3 - CLAIM) / s3, why: "Divided by S instead of S/√n." }, { value: (m3 - CLAIM) / (s3 * Math.sqrt((N3 - 1) / N3) / Math.sqrt(N3)), why: "Used STDEV.P; the sample standard deviation is STDEV.S." }, { value: -t, why: "Subtracted the wrong way: x̄ − 24." }] }),
        part({ label: "Critical value", cell: q16.cv, tone: "blue", answer: tc, formula: `=T.INV(${q16.a},${q16.n}-1)`,
          explain: `H₀ : μ ≥ ${CLAIM} is rejected only by small (negative) T: left tail, T.INV(α, n − 1) = T.INV(0.05, ${N3 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a left-tail critical value is negative." }, { value: tinv(0.025, N3 - 1), why: "Used α/2, but this test is one-tailed." }, { value: normInv(0.05), why: "Used NORM.S.INV: σ is unknown, so T.INV with n − 1 degrees of freedom." }, { value: tinv(0.05, N3), why: "Used n degrees of freedom; it is n − 1." }] }),
        part({ label: "p-value", cell: q16.p, tone: "blue", format: "prob", answer: pt, formula: `=T.DIST(${q16.st},${q16.n}-1,TRUE)`,
          explain: `Left tail: T.DIST(T, ${N3 - 1}, TRUE) = ${r4(pt)}.`,
          traps: [{ value: 1 - pt, why: "Took the right tail: H₀ : μ ≥ 24 is a left-tail test." }, { value: 2 * pt, why: "Doubled it, but this test is one-tailed." }, { value: normCdf(t), why: "Used NORM.S.DIST: σ is unknown, so T.DIST." }] }),
        { label: "Decision", cell: q16.d, tone: "pink", options: DECISIONS, answer: decide(rt), formula: DEC(rt),
          explain: `p = ${r4(pt)} < 0.05 (T = ${r4(t)} < ${r4(tc)}): reject H₀; evidence couriers earn less than $${CLAIM} an hour on average.` },
      ] },
      { n: 17, points: 2, lesson: 16, title: "Type I and Type II errors in context", parts: [
        { label: "(a) Type I and Type II", cell: q17a.cell, box: q17a.box, tone: "pink", formula: "",
          answer: `A Type I error is rejecting H₀ when it is true: concluding the app overstates earnings when couriers really do average $${CLAIM} or more (its chance is at most α = 5%). A Type II error is not rejecting H₀ when it is false: couriers really average less than $${CLAIM}, but the test finds no evidence, so the misleading claim stands.`,
          written: [
            `Type I: rejecting H₀ : μ ≥ ${CLAIM} when it is true, i.e. saying the claim is too high when couriers really average $${CLAIM} or more`,
            `Type II: not rejecting H₀ when it is false, i.e. couriers really average less than $${CLAIM} but the test misses it`,
            "The chance of a Type I error (when H₀ is true) is α = 0.05",
          ],
          explain: "A Type I error is rejecting a true null hypothesis; a Type II error is not rejecting a false one." },
        { label: "(b) Which one here", cell: q17b.cell, box: q17b.box, tone: "pink", formula: "",
          answer: `Only a Type I error. We rejected H₀ (p = ${r4(pt)}), and a Type II error can only happen when we do not reject. If couriers really do average $${CLAIM} or more, our rejection would be a Type I error.`,
          written: [
            `Type I only: we rejected H₀ in Question 16 (p = ${r4(pt)} < 0.05)`,
            "A Type II error needs a DR decision, so it cannot have happened here",
          ],
          explain: "Which error is possible depends only on the decision: R → only Type I, DR → only Type II." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Two-sample tests [12]  (Lesson 18: Toolpak z with known variances, pooled T, paired T on D)
// =====================================================================================================
const two: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { o, nw } = T4;
  const RO = `K5:K${4 + NO}`, RN = `L5:L${4 + NN}`;
  table(c, "J3", "Table 4"); table(c, "J4", "Test"); table(c, "K4", "Old (min)", "center"); table(c, "L4", "New (min)", "center");
  col(c, "J", 5, o.map((_, i) => i + 1)); col(c, "K", 5, o); col(c, "L", 5, nw);

  // ---- numbers ----
  const mO = mean(o), mN = mean(nw), seZ = Math.sqrt(VAR4 / NO + VAR4 / NN);
  const z = (mO - mN) / seZ, zc = normInv(0.95), pz = 1 - normCdf(z), rz = pz < 0.05;
  const vO = varS(o), vN = varS(nw), df = NO + NN - 2, sp2 = ((NO - 1) * vO + (NN - 1) * vN) / df;
  const tp = (mO - mN) / Math.sqrt(sp2 * (1 / NO + 1 / NN)), tpc = tinv(0.95, df), pp = 1 - tcdf(tp, df), rp = pp < 0.05;
  if (!rz || rp || !(Math.sqrt(sp2) > SIG4)) throw new Error("genu2: z should reject, pooled T should not, with S_p > 7");
  const { before, after } = T5;
  const d = after.map((a, i) => a - before[i]);
  const md = mean(d), sd = sdS(d), t = (md - MU5) / (sd / Math.sqrt(N5)), tc = tinv(0.95, N5 - 1), p = 1 - tcdf(t, N5 - 1), rej = p < 0.05;
  const tFb = (FB_MEAN - MU5) / (FB_SD / Math.sqrt(N5)), pFb = 1 - tcdf(tFb, N5 - 1);
  if ((pFb < 0.05) !== rej || rej) throw new Error("genu2: the paired test should not reject, also with the partial-credit values");
  const t0 = md / (sd / Math.sqrt(N5)), p0 = 1 - tcdf(t0, N5 - 1);

  // ---- Q18 ----
  w.say(
    "A hospital lab is trialling a new analyser for urgent potassium tests. Table 4 shows the",
    `turnaround times, in minutes, of ${NO} urgent tests on the old analyser and ${NN} on the new one, all`,
    `chosen at random. From years of records the standard deviation of these times is σ = ${SIG4} minutes`,
    `on either analyser, so both known variances are σ² = ${VAR4}. The lab hopes the new one is faster.`,
  );
  w.skip();
  w.ask(18,
    "Use the Data Analysis Toolpak's z-Test: Two Sample for Means to test the null hypothesis",
    "H₀ : μ_Old ≤ μ_New with α = 0.05, where μ_Old and μ_New are the true mean turnaround times",
    "on the old and new analysers. In the Toolpak box set:",
    `   Variable 1 Range = K4:K${4 + NO} (Old) and Variable 2 Range = L4:L${4 + NN} (New), with Labels ticked`,
    `   Hypothesized Mean Difference = 0, and both Variance (known) boxes = ${VAR4}`,
    "   Alpha = 0.05, and Output Range = cell N3. [2]",
  );
  const q18 = { st: w.ans("Test statistic z"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q19 ----
  w.say(
    "The lab's manager doubts the records still apply. Assume instead that the turnaround times on",
    "the two analysers have the same, unknown, variance.",
  );
  w.skip();
  w.ask(19,
    "Test the same null hypothesis with a two-sample T test assuming equal variances, α = 0.05.",
    "You may use Sp² = ((n_Old − 1)S_Old² + (n_New − 1)S_New²)/(n_Old + n_New − 2) and",
    "T = (x̄_Old − x̄_New)/√(Sp²(1/n_Old + 1/n_New)), with n_Old + n_New − 2 degrees of freedom. [3]",
  );
  const q19 = { vO: w.ans("Variance (Old)"), vN: w.ans("Variance (New)"), sp: w.ans("Pooled variance"), df: w.ans("Degrees of freedom"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q20 ----
  w.ask(20,
    "Questions 18 and 19 test the same null hypothesis on the same data. Why do they give different",
    "p-values? [1]",
  );
  const q20 = w.box("Your answer");
  w.skip();
  // ---- Q21 (Table 5 starts beside its context) ----
  const t5 = w.row, R0 = t5 + 2, R9 = R0 + N5 - 1, RD = `M${R0}:M${R9}`;
  table(c, `J${t5}`, "Table 5");
  table(c, `J${t5 + 1}`, "Learner"); table(c, `K${t5 + 1}`, "Before", "center"); table(c, `L${t5 + 1}`, "After", "center"); table(c, `M${t5 + 1}`, "D = After − Before", "center");
  col(c, "J", R0, before.map((_, i) => i + 1)); col(c, "K", R0, before); col(c, "L", R0, after);
  w.say(
    `A language-learning app gave ${N5} new users a placement test, scored out of 100, before they`,
    "started and again after eight weeks of daily lessons. Table 5 shows both scores. The app",
    `advertises that learners "gain more than ${MU5} points in eight weeks". Let D = After − Before.`,
  );
  w.skip();
  w.ask(21, "Complete the D column of Table 5. [1]");
  w.skip();
  // ---- Q22 ----
  w.ask(22,
    `Test the null hypothesis H₀ : μ ≤ ${MU5} with α = 0.05, where μ is the true mean of D. [4]`,
    "Note: if you could not complete the D column you can obtain partial credit for this question",
    `by using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`,
  );
  const q22 = { m: w.ans("Sample mean of D"), s: w.ans("Sample std dev of D"), n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q23 ----
  w.ask(23,
    `Your sample mean of D is above ${MU5}. Is that enough on its own to back the app's claim? Explain,`,
    "using your answer to Question 22. [1]",
  );
  const q23 = w.box("Your answer");

  const dParts: DPart[] = d.map((x, i) => part({
    label: `D, learner ${i + 1}`, cell: `M${R0 + i}`, tone: "blue", answer: x, tol: 0, formula: `=L${R0 + i}-K${R0 + i}`,
    explain: i === 0 ? `=L${R0}-K${R0}, filled down: After − Before for each learner (learner 1: ${x}).` : `${after[i]} − ${before[i]} = ${x}.`,
    traps: x !== 0 ? [{ value: -x, why: "Took Before − After; D = After − Before." }] : undefined,
  }));
  return {
    tab: "Two-sample tests", title: "Two-sample tests",
    items: [
      { kind: "lead", text: `A hospital lab is trialling a new analyser for urgent potassium tests. Table 4 shows the turnaround times, in minutes, of ${NO} urgent tests on the old analyser and ${NN} on the new one, all chosen at random. From years of records the standard deviation of these times is σ = ${SIG4} minutes on either analyser, so both known variances are σ^{2} = ${VAR4}. The lab hopes the new one is faster.` },
      { kind: "q", n: 18, text: `Use the Data Analysis Toolpak's z-Test: Two Sample for Means to test the null hypothesis H_{0} : μ_{Old} ≤ μ_{New} with α = 0.05, where μ_{Old} and μ_{New} are the true mean turnaround times on the old and new analysers. In the Toolpak box set Variable 1 Range = K4:K${4 + NO} (Old), Variable 2 Range = L4:L${4 + NN} (New), tick Labels, Hypothesized Mean Difference = 0, both Variance (known) boxes = ${VAR4}, Alpha = 0.05, and Output Range = cell N3.`, points: 2 },
      { kind: "lead", text: "The lab's manager doubts the records still apply. Assume instead that the turnaround times on the two analysers have the same, unknown, variance." },
      { kind: "q", n: 19, text: "Test the same null hypothesis with a two-sample T test assuming equal variances, α = 0.05. You may use S_{p}^{2} = ((n_{Old} − 1)S_{Old}^{2} + (n_{New} − 1)S_{New}^{2})/(n_{Old} + n_{New} − 2) and T = (x̄_{Old} − x̄_{New})/√(S_{p}^{2}(1/n_{Old} + 1/n_{New})), with n_{Old} + n_{New} − 2 degrees of freedom.", points: 3 },
      { kind: "q", n: 20, text: "Questions 18 and 19 test the same null hypothesis on the same data. Why do they give different p-values?", points: 1 },
      { kind: "lead", text: `A language-learning app gave ${N5} new users a placement test, scored out of 100, before they started and again after eight weeks of daily lessons. Table 5 shows both scores. The app advertises that learners "gain more than ${MU5} points in eight weeks". Let D = After − Before.` },
      { kind: "q", n: 21, text: "Complete the D column of Table 5.", points: 1 },
      { kind: "q", n: 22, text: `Test the null hypothesis H_{0} : μ ≤ ${MU5} with α = 0.05, where μ is the true mean of D. Note: if you could not complete the D column you can obtain partial credit for this question by using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`, points: 4 },
      { kind: "q", n: 23, text: `Your sample mean of D is above ${MU5}. Is that enough on its own to back the app's claim? Explain, using your answer to Question 22.`, points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 7, 10: 11, 11: 11, 12: 19 },
    questions: [
      { n: 18, points: 2, lesson: 18, title: "Two-sample z test with the Toolpak, one tail", parts: [
        part({ label: "Test statistic z", cell: q18.st, tone: "blue", answer: z, formula: `=(AVERAGE(${RO})-AVERAGE(${RN}))/SQRT(${VAR4}/COUNT(${RO})+${VAR4}/COUNT(${RN}))`,
          explain: `The Toolpak's "z" (Variable 1 Variance (known) ${VAR4}, Variable 2 Variance (known) ${VAR4}, Hypothesized Mean Difference 0): z = (x̄_Old − x̄_New)/√(σ²/n_Old + σ²/n_New) = (${r2(mO)} − ${r2(mN)})/√(${VAR4}/${NO} + ${VAR4}/${NN}) = ${r4(z)}.`,
          traps: [{ value: -z, why: "Swapped the variables: Old is Variable 1." }, { value: (mO - mN) / Math.sqrt(SIG4 / NO + SIG4 / NN), why: `Entered σ = ${SIG4} where the Toolpak wants the variance σ² = ${VAR4}.` }, { value: tp, why: "That is the pooled T statistic (Question 19); here the variances are known." }] }),
        part({ label: "Critical value", cell: q18.cv, tone: "blue", answer: zc, formula: "=NORM.S.INV(1-0.05)",
          explain: `H₀ : μ_Old ≤ μ_New is rejected only by large z (old slower than new): right tail, NORM.S.INV(0.95) = ${r4(zc)}, the Toolpak's "z Critical one-tail".`,
          traps: [{ value: normInv(0.975), why: "That is z Critical two-tail; this test is one-tailed." }, { value: -zc, why: "Wrong sign: a right-tail critical value is positive." }] }),
        part({ label: "p-value", cell: q18.p, tone: "blue", format: "prob", answer: pz, formula: `=1-NORM.S.DIST(${q18.st},TRUE)`,
          explain: `Right tail: 1 − NORM.S.DIST(z, TRUE) = ${r4(pz)} (the Toolpak's "P(Z<=z) one-tail", since z is positive).`,
          traps: [{ value: 2 * pz, why: "That is the two-tail p-value; this H₀ is one-tailed." }, { value: 1 - pz, why: "Took the left tail: H₀ : μ_Old ≤ μ_New is rejected on the right." }] }),
        { label: "Decision", cell: q18.d, tone: "pink", options: DECISIONS, answer: decide(rz), formula: DEC(rz),
          explain: `p = ${r4(pz)} < 0.05 (z = ${r4(z)} > ${r4(zc)}): reject H₀; with σ = ${SIG4} known, evidence the new analyser is faster.` },
      ] },
      { n: 19, points: 3, lesson: 18, title: "Pooled two-sample T test, one tail", parts: [
        part({ label: "Variance (Old)", cell: q19.vO, tone: "blue", answer: vO, formula: `=VAR.S(${RO})`, explain: `S_Old² = VAR.S of the old analyser's times = ${r4(vO)}.`,
          traps: [{ value: vO * (NO - 1) / NO, why: "VAR.P divides by n; use VAR.S." }, { value: Math.sqrt(vO), why: "That is S_Old; the formula uses the variance." }] }),
        part({ label: "Variance (New)", cell: q19.vN, tone: "blue", answer: vN, formula: `=VAR.S(${RN})`, explain: `S_New² = VAR.S of the new analyser's times = ${r4(vN)}.`,
          traps: [{ value: vN * (NN - 1) / NN, why: "VAR.P divides by n; use VAR.S." }, { value: Math.sqrt(vN), why: "That is S_New; the formula uses the variance." }] }),
        part({ label: "Pooled variance", cell: q19.sp, tone: "blue", answer: sp2, formula: `=((COUNT(${RO})-1)*${q19.vO}+(COUNT(${RN})-1)*${q19.vN})/(COUNT(${RO})+COUNT(${RN})-2)`,
          explain: `S_p² = (${NO - 1} × ${r4(vO)} + ${NN - 1} × ${r4(vN)})/${df} = ${r4(sp2)} (the Toolpak's "Pooled Variance").`,
          traps: [{ value: (vO + vN) / 2, why: "Averaged the two variances: with unequal sizes weight each by n − 1." }, { value: Math.sqrt(sp2), why: "That is S_p; the pooled variance is S_p²." }] }),
        part({ label: "Degrees of freedom", cell: q19.df, tone: "pink", answer: df, tol: 0, formula: `=COUNT(${RO})+COUNT(${RN})-2`, explain: `n_Old + n_New − 2 = ${NO} + ${NN} − 2 = ${df}.`,
          traps: [{ value: NO + NN - 1, why: "Subtracted 1; the pooled test loses one degree of freedom per sample." }, { value: NN - 1, why: "That is one sample's n − 1." }] }),
        part({ label: "Test statistic", cell: q19.st, tone: "blue", answer: tp, formula: `=(AVERAGE(${RO})-AVERAGE(${RN}))/SQRT(${q19.sp}*(1/COUNT(${RO})+1/COUNT(${RN})))`,
          explain: `T = (x̄_Old − x̄_New)/√(S_p²(1/n_Old + 1/n_New)) = (${r2(mO)} − ${r2(mN)})/√(${r4(sp2)} × (1/${NO} + 1/${NN})) = ${r4(tp)}.`,
          traps: [{ value: -tp, why: "Subtracted the wrong way: Old minus New." }, { value: (mO - mN) / Math.sqrt(sp2), why: "Forgot the (1/n_Old + 1/n_New) factor." }, { value: z, why: "That is the z statistic with the known variances (Question 18)." }] }),
        part({ label: "Critical value", cell: q19.cv, tone: "blue", answer: tpc, formula: `=T.INV(1-0.05,${q19.df})`,
          explain: `Right tail with ν = ${df}: T.INV(0.95, ${df}) = ${r4(tpc)}.`,
          traps: [{ value: zc, why: "Used NORM.S.INV: the variance is estimated, so T.INV." }, { value: tinv(0.975, df), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, NN - 1), why: `Used ${NN - 1} degrees of freedom; the pooled test has ${df}.` }] }),
        part({ label: "p-value", cell: q19.p, tone: "blue", format: "prob", answer: pp, formula: `=1-T.DIST(${q19.st},${q19.df},TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${df}, TRUE) = ${r4(pp)}.`,
          traps: [{ value: 2 * pp, why: "Doubled it, but this test is one-tailed." }, { value: 1 - normCdf(tp), why: "Used NORM.S.DIST: the variance is estimated, so T.DIST." }, { value: 1 - pp, why: "Took the left tail: H₀ : μ_Old ≤ μ_New is rejected on the right." }] }),
        { label: "Decision", cell: q19.d, tone: "pink", options: DECISIONS, answer: decide(rp), formula: DEC(rp),
          explain: `p = ${r4(pp)} > 0.05 (T = ${r4(tp)} < ${r4(tpc)}): do not reject H₀; without the known σ the evidence is not strong enough.` },
      ] },
      { n: 20, points: 1, lesson: 18, title: "Why the z and pooled T tests differ", parts: [
        { label: "Why different p-values", cell: q20.cell, box: q20.box, tone: "pink", formula: "",
          answer: `Question 18 uses the known σ = ${SIG4} for both analysers and the standard normal distribution. Question 19 estimates the common standard deviation from the data, S_p = √${r2(sp2)} = ${r2(Math.sqrt(sp2))}, which is larger than ${SIG4}, and uses the t-distribution with ${df} degrees of freedom, which has fatter tails. A larger standard error gives a smaller statistic (${r3(tp)} instead of ${r3(z)}), and fatter tails add probability, so the p-value is larger: ${r3(pp)} instead of ${r3(pz)}.`,
          written: [
            `Q18 uses the known σ = ${SIG4} (z, standard normal); Q19 estimates it from the data (S_p, t-distribution with ${df} df)`,
            `Here S_p = ${r2(Math.sqrt(sp2))} > ${SIG4}: a bigger standard error, so a smaller statistic (${r3(tp)} vs ${r3(z)})`,
            `The t-distribution has fatter tails than the normal, so the p-value is larger (${r3(pp)} vs ${r3(pz)}): DR instead of R`,
          ],
          explain: "His Lesson 17 Exercise 4: a larger standard deviation means a larger standard error and a statistic closer to zero, so more probability in the tail." },
      ] },
      { n: 21, points: 1, lesson: 18, title: "The differences D", parts: dParts },
      { n: 22, points: 4, lesson: 18, title: "Paired test: T test on D against 4, right tail", parts: [
        part({ label: "Sample mean of D", cell: q22.m, tone: "blue", answer: md, formula: `=AVERAGE(${RD})`, explain: `AVERAGE of the D column: x̄ = ${r4(md)} points.`,
          traps: [{ value: -md, why: "Used Before − After." }] }),
        part({ label: "Sample std dev of D", cell: q22.s, tone: "blue", answer: sd, formula: `=STDEV.S(${RD})`, explain: `STDEV.S of the D column (divides by n − 1): S = ${r4(sd)}.`,
          traps: [{ value: sd * Math.sqrt((N5 - 1) / N5), why: "STDEV.P divides by n; use STDEV.S." }, { value: sd * sd, why: "That is the variance; the standard deviation is its square root." }] }),
        part({ label: "n", cell: q22.n, tone: "pink", answer: N5, tol: 0, formula: `=COUNT(${RD})`, explain: `${N5} learners, so ${N5} differences (not ${2 * N5} numbers).`,
          traps: [{ value: 2 * N5, why: "Counted both columns: a paired sample has one difference per learner." }] }),
        part({ label: "alpha", cell: q22.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q22.st, tone: "blue", answer: t, alts: [tFb], formula: `=(${q22.m}-${MU5})/(${q22.s}/SQRT(${q22.n}))`,
          explain: `T = (x̄ − ${MU5})/(S/√n) = (${r4(md)} − ${MU5})/(${r4(sd)}/√${N5}) = ${r4(t)} (with the partial-credit x̄ = ${FB_MEAN}, S = ${FB_SD}: ${r4(tFb)}, also accepted).`,
          traps: [{ value: t0, why: `Tested against 0: H₀ says the mean gain is at most ${MU5}, so subtract ${MU5}.` }, { value: (md - MU5) / sd, why: "Divided by S instead of S/√n." }] }),
        part({ label: "Critical value", cell: q22.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q22.a},${q22.n}-1)`,
          explain: `H₀ : μ ≤ ${MU5} is a right-tail test: T.INV(1 − α, n − 1) = T.INV(0.95, ${N5 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N5 - 1), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, 2 * N5 - 2), why: `Used ${2 * N5 - 2} degrees of freedom (pooled); paired data has n − 1 = ${N5 - 1}.` }, { value: normInv(0.95), why: "Used NORM.S.INV: σ is unknown, so T.INV." }] }),
        part({ label: "p-value", cell: q22.p, tone: "blue", format: "prob", answer: p, alts: [pFb], formula: `=1-T.DIST(${q22.st},${q22.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N5 - 1}, TRUE) = ${r4(p)} (partial-credit values give ${r4(pFb)}, also accepted).`,
          traps: [{ value: 1 - p, why: `Took the left tail: H₀ : μ ≤ ${MU5} is a right-tail test.` }, { value: 2 * p, why: "Doubled it, but this test is one-tailed." }, { value: p0, why: `That tests H₀ : μ ≤ 0; the claim is about gains of more than ${MU5}.` }] }),
        { label: "Decision", cell: q22.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `p = ${r4(p)} > 0.05 (T = ${r4(t)} < ${r4(tc)}): do not reject H₀; no strong evidence that the mean gain is more than ${MU5} points.` },
      ] },
      { n: 23, points: 1, lesson: 18, title: "x̄ above 4 is not enough", parts: [
        { label: "Is x̄ > 4 enough", cell: q23.cell, box: q23.box, tone: "pink", formula: "",
          answer: `No. x̄ = ${r2(md)} is only ${r2(md - MU5)} above the claimed ${MU5}, while its standard error S/√n = ${r2(sd / Math.sqrt(N5))} is bigger than that. If the true mean gain were exactly ${MU5}, a sample of ${N5} learners would give a mean this high or higher with probability ${r3(p)}, more than 5%, so we do not reject H₀ in Question 22. The data back a gain (a test of H₀ : μ ≤ 0 rejects easily), but not a gain of more than ${MU5}.`,
          written: [
            "No: a sample mean above 4 can happen by chance even if the true mean gain is 4 or less",
            `x̄ − ${MU5} = ${r2(md - MU5)} is less than one standard error S/√n = ${r2(sd / Math.sqrt(N5))} (T = ${r3(t)})`,
            `p = ${r3(p)} > 0.05, so DR: not enough evidence for the claim of more than ${MU5} points (DR doesn't prove the claim false either)`,
          ],
          explain: "The test asks whether x̄ is far enough above the hypothesized mean, measured in standard errors, not just whether it is above it." },
      ] },
    ],
  };
})();

export const GEN_U2: DPaper = {
  id: "dx:genu2",
  title: "Practice exam: Unit 2",
  header: "AQM1000, Fall 2026, Practice exam on Unit 2, Lessons 12–18 (AQM Prep)",
  file: "AQM-Practice-exam-Unit-2",
  minutes: 60,
  inSheet: true,
  instructions: [
    "This exam is 60 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "For hypothesis testing simply write R for reject and DR for don't reject.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [clt, ci, ht, two],
};
