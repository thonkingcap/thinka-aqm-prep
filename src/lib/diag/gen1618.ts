// Practice exam on Lessons 16–18 (30 minutes, 20 points), the pilot of the in-worksheet format: there is no
// Word paper, every question is written in the workbook itself, the way his lesson workbooks and homework
// sheets do it (question number in column B, its text in column C, the answer cells right under it with a
// label to their left, data tables on the right headed "Table k").
//   Hypothesis testing [13]  1 Z test, σ known, two tails (L16)  2 what the p-value means (L16, written)
//                            3 T test, σ unknown, right tail (L17)  4 must 1 and 3 agree? (L17, written)
//                            5 χ² test for a variance, left tail (L18)  6 a smaller α (L18, written)
//                            7 the shape of χ² (L18, multiple choice)
//   Two-sample tests [7]     8 the column of differences D (L18)  9 paired T test with "if you can't, use
//                            x̄ = 2 and S = 3" partial credit (L18)  10 why paired, not pooled (L18, written)
//                            11 Type I and Type II errors in context (L16, written)
// About 13 points of Excel work, 6 of written explanation and 1 multiple choice. New scenarios; every number
// fixed by a mulberry32 seed and every answer computed here from the data.
// The professor's conventions: one-tail functions only (NORM.S.DIST, T.DIST(…,TRUE), CHISQ.DIST, .INV), a
// two-tailed p-value chosen by the sign of the statistic, right tail = 1 − DIST, never T.DIST.2T/.RT or ABS.
import { qn, table, label, text, hint, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";
import { tinv, tcdf } from "../lessons/regkit.ts";
import { normCdf, normInv, chisqCdf, chisqInv } from "../stats.ts";

// ---------- local helpers (as in final2.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
/** A part, dropping any trap that sits too close to the answer (checkPaper rejects those). */
function part(p: DPart): DPart {
  if (!p.traps) return p;
  const tol = tolFor(p);
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && Math.abs(t.value - Number(p.answer)) > tol * 1.5 + 1e-12);
  const q = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
const r4 = (x: number) => round(x, 4);
const r2 = (x: number) => round(x, 2);
const pct = (p: number) => `${round(100 * p, 1)}%`;
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const ABCD = ["A", "B", "C", "D"];
const RDR = "Write R for reject and DR for don't reject";
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J) are kept to ≤ 96 characters and never get cut off. */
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
// Table 1: call answer times (s). Contract mean 45, last year's σ = 12. Two-tailed Z doesn't reject; with the
// new phone system's own S (smaller than 12) the right-tailed T test does, so Questions 1 and 3 disagree.
const MU1 = 45, SIG1 = 12, N1 = 20;
const T1 = (() => {
  const rng = mulberry32(20261216);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: N1 }, () => Math.round(49 + 9.5 * gauss(rng)));
    if (xs.some((x) => x < 18 || x > 90)) continue;
    const m = mean(xs), s = sdS(xs);
    const z = (m - MU1) / (SIG1 / Math.sqrt(N1)), pz = z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z));
    const t = (m - MU1) / (s / Math.sqrt(N1)), pt = 1 - tcdf(t, N1 - 1);
    if (pz < 0.08 || pz > 0.3 || pt < 0.008 || pt > 0.035 || s < 7.5 || s > 10.5) continue;
    return xs;
  }
  throw new Error("gen1618: no call data");
})();
// Table 2: hotel check-in times (min) with kiosks; old σ = 4, H₀ : σ² ≥ 16, left tail. Rejects at 5% but not 1%.
const S0 = 4, V0 = S0 * S0, N2 = 15;
const T2 = (() => {
  const rng = mulberry32(20261217);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: N2 }, () => round(6.4 + 2.5 * gauss(rng), 1));
    if (xs.some((x) => x < 1.5)) continue;
    const chi = (N2 - 1) * varS(xs) / V0, p = chisqCdf(chi, N2 - 1);
    if (p < 0.013 || p > 0.035) continue;
    return xs;
  }
  throw new Error("gen1618: no check-in data");
})();
// Table 3: average sale per transaction ($) at 12 stores, before and after a sales training. The paired test
// rejects H₀ : μ_D ≤ 0; a pooled test on the same numbers would not (the point of Question 10).
const N3 = 12, FB_MEAN = 2, FB_SD = 3;
const T3 = (() => {
  const rng = mulberry32(20261218);
  for (let k = 0; k < 20000; k++) {
    const before = Array.from({ length: N3 }, () => round(46 + 8 * gauss(rng), 2));
    const after = before.map((b) => round(b + 2.3 + 2.8 * gauss(rng), 2));
    if ([...before, ...after].some((x) => x < 25 || x > 75)) continue;
    const d = after.map((a, i) => a - before[i]);
    const t = mean(d) / (sdS(d) / Math.sqrt(N3)), p = 1 - tcdf(t, N3 - 1);
    const sp2 = (varS(before) + varS(after)) / 2, tp = (mean(after) - mean(before)) / Math.sqrt(2 * sp2 / N3), pp = 1 - tcdf(tp, 2 * N3 - 2);
    if (p < 0.006 || p > 0.03 || pp < 0.2) continue;
    return { before, after };
  }
  throw new Error("gen1618: no store data");
})();

// =====================================================================================================
// 1. Hypothesis testing [13]  (Lessons 16–18: Z two tails, T right tail, χ² left tail, α, the χ² shape)
// =====================================================================================================
const ht: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R1 = `K5:K${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Call"); table(c, "K4", "Answer time (s)");
  col(c, "J", 5, T1.map((_, i) => i + 1)); col(c, "K", 5, T1);

  // ---- numbers ----
  const m1 = mean(T1), s1 = sdS(T1), se1 = SIG1 / Math.sqrt(N1);
  const z = (m1 - MU1) / se1, zc = normInv(0.975), pz = z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z)), rz = pz < 0.05;
  const t = (m1 - MU1) / (s1 / Math.sqrt(N1)), tc = tinv(0.95, N1 - 1), pt = 1 - tcdf(t, N1 - 1), rt = pt < 0.05;
  const v2 = varS(T2), chi = (N2 - 1) * v2 / V0, cc = chisqInv(0.05, N2 - 1), pc = chisqCdf(chi, N2 - 1), rc = pc < 0.05;
  const cc01 = chisqInv(0.01, N2 - 1), rc01 = pc < 0.01;

  // ---- Q1 ----
  w.say(
    `A call centre's contract with a client says that calls are answered in a mean time of ${MU1} seconds.`,
    `From last year's records the standard deviation of answer times is known to be σ = ${SIG1} seconds.`,
    `Table 1 shows the answer times, in seconds, of ${N1} calls sampled at random this week.`,
  );
  w.skip();
  w.ask(1, `Test the null hypothesis H₀ : μ = ${MU1} with α = 0.05. [3]`);
  const q1 = { n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), lo: w.ans("Lower critical value"), hi: w.ans("Upper critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q2 ----
  w.ask(2, "In a sentence or two, explain what your p-value in Question 1 means for the call centre. [1]");
  const q2 = w.box("Your answer");
  w.skip();
  // ---- Q3 ----
  w.say(
    "This year the call centre moved to a new phone system, so the client no longer trusts",
    `last year's σ = ${SIG1} and suspects that calls now take longer than ${MU1} seconds to answer on average.`,
  );
  w.skip();
  w.ask(3, `Use the sample in Table 1 to test the null hypothesis H₀ : μ ≤ ${MU1} with α = 0.05. [3]`);
  const q3 = { n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q4 ----
  w.ask(4, "Must your decisions in Questions 1 and 3 be the same? Explain your answer. [1]");
  const q4 = w.box("Your answer");
  w.skip();
  // ---- Q5 (Table 2 starts beside the question, below its context) ----
  const t2 = w.row + 4;
  table(c, `J${t2}`, "Table 2"); table(c, `J${t2 + 1}`, "Guest"); table(c, `K${t2 + 1}`, "Check-in (min)");
  col(c, "J", t2 + 2, T2.map((_, i) => i + 1)); col(c, "K", t2 + 2, T2);
  const R2 = `K${t2 + 2}:K${t2 + 1 + N2}`;
  w.say(
    `A hotel chain's check-in times had a standard deviation of ${S0} minutes with its old front-desk system.`,
    "It has installed self check-in kiosks, which it hopes will make check-in times more consistent.",
    `Table 2 shows ${N2} check-in times, in minutes, with the kiosks. Assume they are normally distributed.`,
  );
  w.skip();
  w.ask(5, `Test the null hypothesis H₀ : σ² ≥ ${V0} with α = 0.05. [3]`);
  const q5 = { n: w.ans("n"), a: w.ans("alpha"), v: w.ans("Sample variance"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Q6 ----
  w.ask(6, "Would your decision in Question 5 change if the hotel chain used α = 0.01 instead?", "Explain your answer. [1]");
  const q6 = w.box("Your answer");
  w.skip();
  // ---- Q7 ----
  w.ask(7,
    "The test statistic in Question 5 follows a chi-squared distribution. Which statement about this",
    "distribution is true? [1]",
    "A.   It is symmetric, so its two critical values are always negatives of each other",
    "B.   It takes only positive values and is right-skewed",
    "C.   It is the same whatever the sample size",
    "D.   It approaches the uniform distribution as the sample size grows",
  );
  const q7 = w.ans("Answer", "Write A, B, C or D");

  return {
    tab: "Hypothesis testing", title: "Hypothesis testing",
    items: [
      { kind: "lead", text: `A call centre's contract with a client says that calls are answered in a mean time of ${MU1} seconds. From last year's records the standard deviation of answer times is known to be σ = ${SIG1} seconds. Table 1 shows the answer times, in seconds, of ${N1} calls sampled at random this week.` },
      { kind: "q", n: 1, text: `Test the null hypothesis H_{0} : μ = ${MU1} with α = 0.05.`, points: 3 },
      { kind: "q", n: 2, text: "In a sentence or two, explain what your p-value in Question 1 means for the call centre.", points: 1 },
      { kind: "lead", text: `This year the call centre moved to a new phone system, so the client no longer trusts last year's σ = ${SIG1}. The client suspects that calls now take longer than ${MU1} seconds to answer on average.` },
      { kind: "q", n: 3, text: `Use the sample in Table 1 to test the null hypothesis H_{0} : μ ≤ ${MU1} with α = 0.05.`, points: 3 },
      { kind: "q", n: 4, text: "Must your decisions in Questions 1 and 3 be the same? Explain your answer.", points: 1 },
      { kind: "lead", text: `A hotel chain's check-in times had a standard deviation of ${S0} minutes with its old front-desk system. It has installed self check-in kiosks, which it hopes make check-in times more consistent. Table 2 shows ${N2} check-in times, in minutes, with the kiosks. Assume check-in times are normally distributed.` },
      { kind: "q", n: 5, text: `Test the null hypothesis H_{0} : σ^{2} ≥ ${V0} with α = 0.05.`, points: 3 },
      { kind: "q", n: 6, text: "Would your decision in Question 5 change if the hotel chain used α = 0.01 instead? Explain your answer.", points: 1 },
      { kind: "q", n: 7, text: "The test statistic in Question 5 follows a chi-squared distribution. Which statement about this distribution is true? A. It is symmetric, so its two critical values are always negatives of each other. B. It takes only positive values and is right-skewed. C. It is the same whatever the sample size. D. It approaches the uniform distribution as the sample size grows.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 3, lesson: 16, title: "Z test, σ known, two tails", parts: [
        part({ label: "n", cell: q1.n, tone: "pink", answer: N1, tol: 0, formula: `=COUNT(${R1})`, explain: `${N1} calls in Table 1.` }),
        part({ label: "alpha", cell: q1.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q1.st, tone: "blue", answer: z, formula: `=(AVERAGE(${R1})-${MU1})/(${SIG1}/SQRT(${q1.n}))`,
          explain: `σ = ${SIG1} is known, so Z = (x̄ − ${MU1})/(σ/√n) = (${r4(m1)} − ${MU1})/(${SIG1}/√${N1}) = ${r4(z)}.`,
          traps: [{ value: (m1 - MU1) / SIG1, why: "Divided by σ instead of the standard error σ/√n." }, { value: t, why: "Used the sample's S: σ = 12 is known, so divide by σ/√n." }] }),
        part({ label: "Lower critical value", cell: q1.lo, tone: "blue", answer: -zc, formula: `=NORM.S.INV(${q1.a}/2)`, explain: "H₀ has an equals sign, so two tails: NORM.S.INV(α/2) = −1.96.",
          traps: [{ value: normInv(0.05), why: "Used α instead of α/2 for a two-tailed test." }, { value: tinv(0.025, N1 - 1), why: "Used T.INV: σ is known, so the critical values come from the standard normal." }] }),
        part({ label: "Upper critical value", cell: q1.hi, tone: "blue", answer: zc, formula: `=NORM.S.INV(1-${q1.a}/2)`, explain: "NORM.S.INV(1 − α/2) = 1.96.",
          traps: [{ value: normInv(0.95), why: "Used α instead of α/2 for a two-tailed test." }, { value: tinv(0.975, N1 - 1), why: "Used T.INV: σ is known, so use NORM.S.INV." }] }),
        part({ label: "p-value", cell: q1.p, tone: "blue", format: "prob", answer: pz, formula: z < 0 ? `=2*NORM.S.DIST(${q1.st},TRUE)` : `=2*(1-NORM.S.DIST(${q1.st},TRUE))`,
          explain: `Two tails and Z is ${z < 0 ? "negative: 2·NORM.S.DIST(Z, TRUE)" : "positive: 2·(1 − NORM.S.DIST(Z, TRUE))"} = ${r4(pz)}.`,
          traps: [{ value: pz / 2, why: "Gave one tail: an equals-sign H₀ is two-tailed, so double it." }, { value: 2 - pz, why: "Took the wrong side: double the tail beyond the statistic." }, { value: z < 0 ? 2 * tcdf(z, N1 - 1) : 2 * (1 - tcdf(z, N1 - 1)), why: "Used T.DIST: σ is known, so use NORM.S.DIST." }] }),
        { label: "Decision", cell: q1.d, tone: "pink", options: DECISIONS, answer: decide(rz), formula: DEC(rz),
          explain: `p = ${r4(pz)} ${rz ? "<" : ">"} 0.05 (Z = ${r4(z)} is ${Math.abs(z) > zc ? "outside" : "inside"} ±1.96): ${rz ? "reject" : "do not reject"} H₀.` },
      ] },
      { n: 2, points: 1, lesson: 16, title: "What the p-value means", parts: [
        { label: "What the p-value means", cell: q2.cell, box: q2.box, tone: "pink", formula: "",
          answer: `If the true mean answer time really is ${MU1} seconds (with σ = ${SIG1}), there is a ${pct(pz)} chance that a sample of ${N1} calls has a mean at least as far from ${MU1} as our ${r2(m1)} seconds, in either direction. That is more than 5%, so the sample is not unusual enough to reject H₀, though it doesn't prove the mean is ${MU1}.`,
          written: [
            `It assumes H₀ is true: the mean answer time really is ${MU1} seconds (σ = ${SIG1})`,
            `p ≈ ${round(pz, 3)} is the probability of a sample mean of ${N1} calls at least as far from ${MU1} as x̄ = ${r2(m1)}, in either direction (two tails)`,
            `p > 0.05, so the result is not unusual enough to reject; this does not prove μ = ${MU1}`,
          ],
          explain: "The p-value is the probability, assuming H₀, of a sample result this extreme or worse; it is not the probability that H₀ is true." },
      ] },
      { n: 3, points: 3, lesson: 17, title: "T test, σ unknown, right tail", parts: [
        part({ label: "n", cell: q3.n, tone: "pink", answer: N1, tol: 0, formula: `=COUNT(${R1})`, explain: `${N1} calls in Table 1.` }),
        part({ label: "alpha", cell: q3.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q3.st, tone: "blue", answer: t, formula: `=(AVERAGE(${R1})-${MU1})/(STDEV.S(${R1})/SQRT(${q3.n}))`,
          explain: `σ is no longer trusted, so T = (x̄ − ${MU1})/(S/√n) with S = STDEV.S = ${r4(s1)}: T = ${r4(t)}.`,
          traps: [{ value: z, why: "Used σ = 12: the client no longer trusts it, so use the sample's S." }, { value: (m1 - MU1) / s1, why: "Divided by S instead of S/√n." }] }),
        part({ label: "Critical value", cell: q3.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q3.a},${q3.n}-1)`,
          explain: `H₀ : μ ≤ ${MU1} is rejected only by large T: right tail, T.INV(1 − α, n − 1) = T.INV(0.95, ${N1 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N1 - 1), why: "Used α/2, but this test is one-tailed." }, { value: normInv(0.95), why: "Used NORM.S.INV: σ is unknown, so T.INV with n − 1 degrees of freedom." }, { value: tinv(0.95, N1), why: "Used n degrees of freedom; it is n − 1." }] }),
        part({ label: "p-value", cell: q3.p, tone: "blue", format: "prob", answer: pt, formula: `=1-T.DIST(${q3.st},${q3.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N1 - 1}, TRUE) = ${r4(pt)}.`,
          traps: [{ value: 1 - pt, why: "Took the left tail: H₀ : μ ≤ 45 is a right-tail test." }, { value: 2 * pt, why: "Doubled it, but this test is one-tailed." }, { value: 1 - normCdf(t), why: "Used NORM.S.DIST: σ is unknown, so T.DIST." }] }),
        { label: "Decision", cell: q3.d, tone: "pink", options: DECISIONS, answer: decide(rt), formula: DEC(rt),
          explain: `p = ${r4(pt)} ${rt ? "<" : ">"} 0.05 (T = ${r4(t)} ${t > tc ? ">" : "<"} ${r4(tc)}): ${rt ? "reject H₀; calls take longer than 45 seconds on average" : "do not reject H₀"}.` },
      ] },
      { n: 4, points: 1, lesson: 17, title: "Must the two decisions agree?", parts: [
        { label: "Must the decisions be the same", cell: q4.cell, box: q4.box, tone: "pink", formula: "",
          answer: `No. Question 1 tests H₀ : μ = ${MU1} with two tails and trusts σ = ${SIG1} (a Z test), while Question 3 tests H₀ : μ ≤ ${MU1} with only the right tail and uses the sample's S = ${r2(s1)} (a T test with ${N1 - 1} degrees of freedom). Different hypotheses and statistics can give different decisions, and here they do: ${rz ? "R" : "DR"} in Question 1 but ${rt ? "R" : "DR"} in Question 3.`,
          written: [
            "No, they need not be the same",
            `Different hypotheses: Q1 is two-tailed (μ = ${MU1}, α split 2.5% per tail), Q3 is right-tailed (μ ≤ ${MU1}, all 5% in one tail)`,
            `Different standard deviation: Q1 uses σ = ${SIG1} (Z), Q3 uses S = ${r2(s1)} (T with ${N1 - 1} degrees of freedom)`,
            `Here they differ: ${rz ? "R" : "DR"} in Q1 (p = ${round(pz, 3)}) but ${rt ? "R" : "DR"} in Q3 (p = ${round(pt, 3)})`,
          ],
          explain: "Like his Exam 3 question \"Must your answers to Questions 7 and 8 be the same?\": changing the tail or the standard deviation changes the test." },
      ] },
      { n: 5, points: 3, lesson: 18, title: "Chi-squared test for a variance, left tail", parts: [
        part({ label: "n", cell: q5.n, tone: "pink", answer: N2, tol: 0, formula: `=COUNT(${R2})`, explain: `${N2} check-in times in Table 2.` }),
        part({ label: "alpha", cell: q5.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Sample variance", cell: q5.v, tone: "blue", answer: v2, formula: `=VAR.S(${R2})`, explain: `VAR.S: the sample variance S² (divides by n − 1) = ${r4(v2)}.`,
          traps: [{ value: Math.sqrt(v2), why: "That is S; the test uses the variance S²." }, { value: v2 * (N2 - 1) / N2, why: "VAR.P divides by n; use VAR.S." }] }),
        part({ label: "Test statistic", cell: q5.st, tone: "blue", answer: chi, formula: `=(${q5.n}-1)*${q5.v}/${V0}`,
          explain: `χ² = (n − 1)S²/σ₀² = ${N2 - 1} × ${r4(v2)}/${V0} = ${r4(chi)}.`,
          traps: [{ value: N2 * v2 / V0, why: "Used n instead of n − 1." }, { value: (N2 - 1) * v2 / S0, why: "Divided by σ₀ = 4 instead of σ₀² = 16." }, { value: (N2 - 1) * Math.sqrt(v2) / S0, why: "Used S and σ; the statistic uses the variances S² and σ₀²." }] }),
        part({ label: "Critical value", cell: q5.cv, tone: "blue", answer: cc, formula: `=CHISQ.INV(${q5.a},${q5.n}-1)`,
          explain: `H₀ : σ² ≥ ${V0} is rejected only by a small statistic: left tail, CHISQ.INV(α, n − 1) = CHISQ.INV(0.05, ${N2 - 1}) = ${r4(cc)}.`,
          traps: [{ value: chisqInv(0.95, N2 - 1), why: "Used the right tail: H₀ : σ² ≥ 16 is a left-tail test." }, { value: chisqInv(0.05, N2), why: "Used n degrees of freedom; it is n − 1." }, { value: chisqInv(0.025, N2 - 1), why: "Used α/2, but this test is one-tailed." }] }),
        part({ label: "p-value", cell: q5.p, tone: "blue", format: "prob", answer: pc, formula: `=CHISQ.DIST(${q5.st},${q5.n}-1,TRUE)`,
          explain: `Left tail: CHISQ.DIST(χ², ${N2 - 1}, TRUE) = ${r4(pc)}.`,
          traps: [{ value: 1 - pc, why: "Took the right tail: H₀ : σ² ≥ 16 is a left-tail test." }, { value: chisqCdf(chi, N2), why: "Used n degrees of freedom; it is n − 1." }, { value: 2 * pc, why: "Doubled it, but this test is one-tailed." }] }),
        { label: "Decision", cell: q5.d, tone: "pink", options: DECISIONS, answer: decide(rc), formula: DEC(rc),
          explain: `p = ${r4(pc)} ${rc ? "<" : ">"} 0.05 (χ² = ${r4(chi)} ${chi < cc ? "<" : ">"} ${r4(cc)}): ${rc ? "reject H₀; evidence the kiosks made check-in times more consistent" : "do not reject H₀"}.` },
      ] },
      { n: 6, points: 1, lesson: 18, title: "A smaller significance", parts: [
        { label: "Would the decision change at α = 0.01", cell: q6.cell, box: q6.box, tone: "pink", formula: "",
          answer: `${rc !== rc01 ? "Yes" : "No"}. The p-value ${round(pc, 4)} doesn't change with α because it only depends on the data, but it is ${pc < 0.01 ? "still below" : "now above"} 0.01, so we would ${rc01 ? "still reject" : "not reject"} H₀. In the same way the critical value moves left to CHISQ.INV(0.01, ${N2 - 1}) = ${r2(cc01)}, and the statistic ${r2(chi)} is ${chi < cc01 ? "still below" : "no longer below"} it.`,
          written: [
            `${rc !== rc01 ? "Yes: R at α = 0.05 becomes DR at α = 0.01" : "No: the decision stays the same"}`,
            `The p-value (${round(pc, 4)}) depends only on the data, not on α; it is ${pc < 0.01 ? "below" : "above"} 0.01`,
            `The critical value moves further into the left tail, CHISQ.INV(0.01, ${N2 - 1}) = ${r2(cc01)}, and χ² = ${r2(chi)} is ${chi < cc01 ? "below" : "not below"} it`,
            "A smaller α makes rejecting harder (less chance of a Type I error)",
          ],
          explain: "Only the threshold moves with α: the p-value and the test statistic come from the data." },
      ] },
      { n: 7, points: 1, lesson: 18, title: "The shape of the chi-squared distribution", parts: [
        { label: "Which statement is true", cell: q7, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "The chi-squared distribution is a (scaled) sample variance, so it is never negative, and it is right-skewed (his notes: \"Unlike the normal and t-distributions it is not symmetric\"). Like the t-distribution it depends on the sample size (n − 1 degrees of freedom), and as that grows it looks more normal, not uniform." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Two-sample tests [7]  (Lesson 18: paired test on the differences D; paired vs pooled; Type I and II)
// =====================================================================================================
const two: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { before, after } = T3;
  const d = after.map((a, i) => a - before[i]);
  const R0 = 5, R9 = R0 + N3 - 1, RD = `M${R0}:M${R9}`;
  table(c, "J3", "Table 3");
  table(c, "J4", "Store"); table(c, "K4", "Before ($)", "center"); table(c, "L4", "After ($)", "center"); table(c, "M4", "D = After − Before", "center");
  col(c, "J", R0, before.map((_, i) => i + 1)); col(c, "K", R0, before); col(c, "L", R0, after);

  const md = mean(d), sd = sdS(d), t = md / (sd / Math.sqrt(N3)), tc = tinv(0.95, N3 - 1), p = 1 - tcdf(t, N3 - 1), rej = p < 0.05;
  const tFb = FB_MEAN / (FB_SD / Math.sqrt(N3)), pFb = 1 - tcdf(tFb, N3 - 1);
  if ((pFb < 0.05) !== rej) throw new Error("gen1618: the partial-credit values give a different decision");
  const sp2 = (varS(before) + varS(after)) / 2, tp = (mean(after) - mean(before)) / Math.sqrt(2 * sp2 / N3), pp = 1 - tcdf(tp, 2 * N3 - 2);

  w.say(
    `A retail chain ran a one-day sales training for the staff of ${N3} of its stores. Table 3 shows`,
    "each store's average sale per transaction, in dollars, in the month before and the month after.",
    "Let D = After − Before, so D is positive if a store's average sale went up.",
  );
  w.skip();
  w.ask(8, "Complete the D column of Table 3. [1]");
  w.skip();
  w.ask(9,
    "Test the null hypothesis H₀ : μ_D ≤ 0 with α = 0.05, where μ_D is the true mean of D. [3]",
    "Note: if you could not complete the D column you can obtain partial credit for this question",
    `by using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`,
  );
  const q9 = { m: w.ans("Sample mean of D"), s: w.ans("Sample std dev of D"), n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(10,
    "A colleague says Before and After should be treated as two independent samples and compared with a",
    "two-sample test assuming equal variances. Why is the paired test in Question 9 the right one here? [1]",
  );
  const q10 = w.box("Your answer");
  w.skip();
  w.ask(11, "In the context of Question 9, what would a Type I error mean for the chain? And a Type II error? [2]");
  const q11a = w.box("(a) Type I error", 3);
  w.skip();
  const q11b = w.box("(b) Type II error", 3);

  const dParts: DPart[] = d.map((x, i) => part({
    label: `D, store ${i + 1}`, cell: `M${R0 + i}`, tone: "blue", answer: x, tol: 0.005, formula: `=L${R0 + i}-K${R0 + i}`,
    explain: i === 0 ? `=L5-K5, filled down: After − Before for each store (store 1: ${r2(x)}).` : `${after[i]} − ${before[i]} = ${r2(x)}.`,
    traps: [{ value: -x, why: "Took Before − After; D = After − Before." }],
  }));
  return {
    tab: "Two-sample tests", title: "Two-sample tests",
    items: [
      { kind: "lead", text: `A retail chain ran a one-day sales training for the staff of ${N3} of its stores. Table 3 shows each store's average sale per transaction, in dollars, in the month before and in the month after the training. Let D = After − Before, so D is positive if a store's average sale went up.` },
      { kind: "q", n: 8, text: "Complete the D column of Table 3.", points: 1 },
      { kind: "q", n: 9, text: `Test the null hypothesis H_{0} : μ_{D} ≤ 0 with α = 0.05, where μ_{D} is the true mean of D. Note: if you could not complete the D column you can obtain partial credit for this question by using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`, points: 3 },
      { kind: "q", n: 10, text: "A colleague says Before and After should be treated as two independent samples and compared with a two-sample test assuming equal variances. Why is the paired test in Question 9 the right one here?", points: 1 },
      { kind: "q", n: 11, text: "In the context of Question 9, what would a Type I error mean for the chain? And a Type II error?", points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 7, 10: 11, 11: 11, 12: 19 },
    questions: [
      { n: 8, points: 1, lesson: 18, title: "The differences D", parts: dParts },
      { n: 9, points: 3, lesson: 18, title: "Paired test: T test on D, right tail", parts: [
        part({ label: "Sample mean of D", cell: q9.m, tone: "blue", answer: md, formula: `=AVERAGE(${RD})`, explain: `AVERAGE of the D column: x̄ = ${r4(md)}.`,
          traps: [{ value: -md, why: "Used Before − After." }] }),
        part({ label: "Sample std dev of D", cell: q9.s, tone: "blue", answer: sd, formula: `=STDEV.S(${RD})`, explain: `STDEV.S of the D column (divides by n − 1): S = ${r4(sd)}.`,
          traps: [{ value: sd * Math.sqrt((N3 - 1) / N3), why: "STDEV.P divides by n; use STDEV.S." }, { value: sd * sd, why: "That is the variance; the standard deviation is its square root." }] }),
        part({ label: "n", cell: q9.n, tone: "pink", answer: N3, tol: 0, formula: `=COUNT(${RD})`, explain: `${N3} stores, so ${N3} differences (not ${2 * N3} numbers).`,
          traps: [{ value: 2 * N3, why: "Counted both columns: a paired sample has one difference per store." }] }),
        part({ label: "alpha", cell: q9.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q9.st, tone: "blue", answer: t, alts: [tFb], formula: `=(${q9.m}-0)/(${q9.s}/SQRT(${q9.n}))`,
          explain: `T = (x̄ − 0)/(S/√n) = ${r4(md)}/(${r4(sd)}/√${N3}) = ${r4(t)} (with the partial-credit x̄ = ${FB_MEAN}, S = ${FB_SD}: ${r4(tFb)}, also accepted).`,
          traps: [{ value: md / sd, why: "Divided by S instead of S/√n." }, { value: tp, why: "Ran a pooled two-sample test: the samples are paired, so test the differences D." }] }),
        part({ label: "Critical value", cell: q9.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q9.a},${q9.n}-1)`,
          explain: `H₀ : μ_D ≤ 0 is a right-tail test: T.INV(1 − α, n − 1) = T.INV(0.95, ${N3 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N3 - 1), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, 2 * N3 - 2), why: `Used ${2 * N3 - 2} degrees of freedom (pooled); paired data has n − 1 = ${N3 - 1}.` }, { value: normInv(0.95), why: "Used NORM.S.INV: σ is unknown, so T.INV." }] }),
        part({ label: "p-value", cell: q9.p, tone: "blue", format: "prob", answer: p, alts: [pFb], formula: `=1-T.DIST(${q9.st},${q9.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N3 - 1}, TRUE) = ${r4(p)} (partial-credit values give ${r4(pFb)}, also accepted).`,
          traps: [{ value: 1 - p, why: "Took the left tail: H₀ : μ_D ≤ 0 is a right-tail test." }, { value: 2 * p, why: "Doubled it, but this test is one-tailed." }, { value: pp, why: "That is a pooled two-sample p-value: test the paired differences instead." }] }),
        { label: "Decision", cell: q9.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `p = ${r4(p)} ${rej ? "<" : ">"} 0.05 (T = ${r4(t)} ${t > tc ? ">" : "<"} ${r4(tc)}): ${rej ? "reject H₀; evidence the training raised the average sale" : "do not reject H₀"}.` },
      ] },
      { n: 10, points: 1, lesson: 18, title: "Paired, not two independent samples", parts: [
        { label: "Why the paired test", cell: q10.cell, box: q10.box, tone: "pink", formula: "",
          answer: `The same ${N3} stores are measured twice, so Before and After come in linked pairs and are not independent samples. Big stores have high sales in both months; taking D for each store removes these store-to-store differences and leaves the effect of the training. A two-sample test assuming equal variances (the pooled test) would count the large spread between stores as noise and here would miss the improvement (one-tailed p ≈ ${round(pp, 2)}).`,
          written: [
            `The same ${N3} stores appear in both columns: each Before is paired with its After, so the samples are not independent`,
            "D removes the store-to-store differences (big vs small stores), leaving only the change due to the training",
            `A two-sample test assuming equal variances (pooled) treats the spread between stores as noise; here it would not reject (p ≈ ${round(pp, 2)}) while the paired test does (p ≈ ${round(p, 3)})`,
          ],
          explain: "His Midterm 3 syllabus: know the difference between an unpaired and a paired two-sample; for a paired sample test the differences between grouped pairs." },
      ] },
      { n: 11, points: 2, lesson: 16, title: "Type I and Type II errors in context", parts: [
        { label: "(a) Type I error", cell: q11a.cell, box: q11a.box, tone: "pink", formula: "",
          answer: "Rejecting H₀ when it is true: concluding that the training raised the average sale per transaction when really it did not, so the chain might roll out a training that doesn't work. Its probability is α = 5%.",
          written: [
            "Rejecting H₀ : μ_D ≤ 0 when it is actually true",
            "Concluding the training raised the average sale when it really did not (e.g. paying to roll it out to every store for nothing)",
            "Its chance (when H₀ is true) is α = 0.05",
          ],
          explain: "A Type I error is rejecting a true null hypothesis." },
        { label: "(b) Type II error", cell: q11b.cell, box: q11b.box, tone: "pink", formula: "",
          answer: "Not rejecting H₀ when it is false: the training really does raise the average sale, but the test finds no evidence of it, so the chain might drop a training that works.",
          written: [
            "Not rejecting H₀ : μ_D ≤ 0 when it is actually false",
            "The training really raises the average sale but the test misses it, so the chain may drop a training that works",
          ],
          explain: "A Type II error is not rejecting a false null hypothesis." },
      ] },
    ],
  };
})();

export const GEN_1618: DPaper = {
  id: "dx:gen1618",
  title: "Practice exam: Lessons 16–18",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 16–18 (AQM Prep)",
  file: "AQM-Practice-exam-L16-18",
  minutes: 30,
  inSheet: true,
  instructions: [
    "This exam is 30 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "For hypothesis testing simply write R for reject and DR for don't reject.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [ht, two],
};
