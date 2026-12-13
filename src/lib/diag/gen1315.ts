// Practice exam on Lessons 13–15 (30 minutes, 20 points), in the in-worksheet format of gen1618.ts: there is
// no Word paper, every question is written in the workbook itself (question number in column B, its text in
// column C, the answer cells right under it with a label to their left, data tables on the right headed "Table k").
//   Confidence intervals I [11]   1 standard error and Pr(x̄ < a) (L13)  2 the 1 − α range for x̄ at 80/90/95/99% (L13)
//                                 3 the lab's x̄: inside or outside the 95% and 99% ranges (L13)
//                                 4 doubt the claim at α = 0.05? at α = 0.01? (L13, written)
//                                 5 σ known: 95% interval for the true mean (L14)
//                                 6 must Questions 3 and 5 agree? (L14, written)  7 which is a parameter (L14, multiple choice)
//   Confidence intervals II [9]   8 nothing known: 90% t interval with STDEV.S and T.INV, ν = n − 1 (L15)
//                                 9 why T.INV, not NORM.S.INV (L15, written)
//                                 10 what the interval means, and the bank's 5-minute target (L14, written)
//                                 11 sample variance, "dumb variance", true variance (L15)
//                                 12 closer is not unbiased (L15, written)
// About 13 points of Excel work, 6 of written explanation and 1 multiple choice. Settings: phone battery life
// tests, bank branch wait times, cereal box fill weights. Every number is fixed by a mulberry32 seed and every
// answer is computed here from the data.
// The professor's conventions: NORM.DIST / NORM.INV with the standard error for the sample mean, Z_α/2 =
// NORM.S.INV(1 − α/2), T_α/2 = T.INV(1 − α/2, n − 1) with S = STDEV.S; no T.INV.2T, no ABS.
import { qn, table, label, text, hint, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";
import { tinv } from "../lessons/regkit.ts";
import { normCdf, normInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts) ----------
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
const ABCD = ["A", "B", "C", "D"];
const INOUT = ["Inside", "Outside"];
/** "D7" → "$D$7", for a formula filled down a column. */
const abs = (a: string) => a.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2");
/** NORM.INV(p, μ, σ) from the standard normal. */
const ninv = (p: number, m: number, s: number) => m + s * normInv(p);
/** NORM.DIST(x, μ, σ, TRUE). */
const ndist = (x: number, m: number, s: number) => normCdf((x - m) / s);
/** Column widths (0-based index → Excel width), as in the pilot: C holds labels, D the answers; lines on rows
 * that have a table beside them (column J) are kept to ≤ 96 characters so they never get cut off. */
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
// Table 1: battery life (hours of video playback) of 12 phones. The maker claims μ = 26.5, σ = 2.4. The lab's
// sample mean is low: outside the 95% range for x̄ but inside the 99% one (so the written answers can turn on α).
const MU1 = 26.5, SIG1 = 2.4, N1 = 12, A1 = 25.5;
const T1 = (() => {
  const rng = mulberry32(202613150);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: N1 }, () => round(25.0 + SIG1 * gauss(rng), 1));
    if (xs.some((x) => x < 19 || x > 33)) continue;
    const z = (mean(xs) - MU1) / (SIG1 / Math.sqrt(N1)), s = sdS(xs);
    if (z < -2.42 || z > -2.12 || s < 1.9 || s > 2.9) continue;
    return xs;
  }
  throw new Error("gen1315: no battery data");
})();
// Table 2: waiting times (minutes) of 15 customers at a bank branch; nothing known. The 90% t interval sits
// wholly above the bank's 5-minute target, and many single waits fall outside the interval.
const N2 = 15, TARGET = 5;
const T2 = (() => {
  const rng = mulberry32(202613151);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: N2 }, () => round(6.6 + 2.3 * gauss(rng), 1));
    if (xs.some((x) => x < 1.2 || x > 13)) continue;
    const m = mean(xs), s = sdS(xs), h = tinv(0.95, N2 - 1) * s / Math.sqrt(N2);
    if (s < 1.8 || s > 2.8 || m - h < 5.3 || m - h > 6 || m + h > 8.4) continue;
    if (xs.filter((x) => x < m - h || x > m + h).length < 8) continue;
    return xs;
  }
  throw new Error("gen1315: no wait-time data");
})();
// Table 3: fill weights (g) of 6 cereal boxes; the machine's σ = 4 g is known (σ² = 16). The sample variance
// comes out above 16 and the "dumb variance" (÷ n) closer to 16 in this sample, though it is the biased one.
const N3 = 6, SIG3 = 4, V3 = SIG3 * SIG3;
const T3 = (() => {
  const rng = mulberry32(202613152);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: N3 }, () => round(368 + SIG3 * gauss(rng), 1));
    const v = varS(xs);
    if (v < 19.5 || v > 23.5) continue;
    return xs;
  }
  throw new Error("gen1315: no cereal data");
})();

// =====================================================================================================
// 1. Confidence intervals I [11]  (Lessons 13–14: where x̄ lands when μ and σ are known; σ known, μ unknown)
// =====================================================================================================
const ci1: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R1 = `K5:K${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Phone"); table(c, "K4", "Battery life (h)");
  col(c, "J", 5, T1.map((_, i) => i + 1)); col(c, "K", 5, T1);

  // ---- numbers ----
  const se = SIG1 / Math.sqrt(N1), pA = ndist(A1, MU1, se);
  const AL = [0.2, 0.1, 0.05, 0.01];
  const lims = AL.map((a) => [ninv(a / 2, MU1, se), ninv(1 - a / 2, MU1, se)]);
  const m1 = mean(T1);
  const in95 = m1 >= lims[2][0] && m1 <= lims[2][1], in99 = m1 >= lims[3][0] && m1 <= lims[3][1];
  if (in95 || !in99) throw new Error("gen1315: Table 1 should be outside the 95% range and inside the 99% range");
  const z95 = normInv(0.975), lo5 = m1 - z95 * se, hi5 = m1 + z95 * se;
  const muIn = MU1 >= lo5 && MU1 <= hi5;
  if (muIn !== in95) throw new Error("gen1315: Questions 3 and 5 must agree");
  const zObs = (m1 - MU1) / se;

  // ---- Q1 ----
  w.say(
    "A phone maker says the battery life of its new model, in hours of video playback on a full",
    `charge, is normally distributed with mean μ = ${MU1} hours and standard deviation σ = ${SIG1} hours.`,
    `A testing lab will charge ${N1} of the phones, chosen at random, and play video until each dies.`,
  );
  w.skip();
  w.ask(1,
    "If the maker is telling the truth, what is the standard error of the lab's sample mean, and",
    `what is the probability that the lab's sample mean is less than ${A1} hours? [2]`,
  );
  const q1 = { se: w.ans("Standard error"), p: w.ans(`Pr(sample mean < ${A1})`) };
  w.skip();
  // ---- Q2: the 1 − α ranges, a small grid (α in C, lower in D, upper in E) ----
  w.ask(2,
    "Before the lab tests the phones, for each significance α below construct the interval inside",
    "which there is a (1 − α) chance the lab's sample mean will belong, if the maker is right. [2]",
  );
  const g0 = w.row;
  label(c, `C${g0}`, "alpha"); label(c, `D${g0}`, "lower limit"); label(c, `E${g0}`, "upper limit"); label(c, `F${g0}`, "chance inside");
  const grid = AL.map((a, i) => {
    const row = g0 + 1 + i;
    c[`C${row}`] = { v: a, role: "data", align: "left" };
    c[`F${row}`] = { v: `${Math.round((1 - a) * 100)}%`, role: "data", align: "left" };
    return { row, lo: `D${row}`, hi: `E${row}` };
  });
  w.skip(1 + AL.length);
  w.skip();
  // ---- Q3 ----
  w.say(`Table 1 shows the battery lives, in hours, that the lab recorded for its ${N1} phones.`);
  w.skip();
  w.ask(3,
    "Find the lab's sample mean. Is it inside or outside your 95% interval from Question 2?",
    "And your 99% interval? [1]",
  );
  const q3 = { m: w.ans("Sample mean"), i95: w.ans("95% interval", "Write Inside or Outside"), i99: w.ans("99% interval", "Write Inside or Outside") };
  w.skip();
  // ---- Q4 ----
  w.ask(4,
    `Using your answers to Question 3, should the lab doubt the maker's claim that μ = ${MU1} hours if`,
    "it uses the significance α = 0.05? What if it uses α = 0.01? Explain your answer. [1]",
  );
  const q4 = w.box("Your answer");
  w.skip();
  // ---- Q5 ----
  w.say(
    `The lab begins to suspect that the true mean battery life is not ${MU1} hours. It does, however,`,
    `continue to trust that the standard deviation is σ = ${SIG1} hours.`,
  );
  w.skip();
  w.ask(5,
    "Using the sample in Table 1, construct an interval inside which there is a 95% chance the true",
    "mean battery life belongs. [3]",
  );
  const q5 = { a: w.ans("alpha"), n: w.ans("n"), z: w.ans("Z"), s: w.ans("sigma"), m: w.ans("X^bar"), lo: w.ans("lower limit"), hi: w.ans("upper limit") };
  w.skip();
  // ---- Q6 ----
  w.ask(6,
    `Is μ = ${MU1} hours inside your interval in Question 5? Must this answer agree with your answer in`,
    "Question 3, about whether the sample mean is inside the 95% interval? Explain your answer. [1]",
  );
  const q6 = w.box("Your answer");
  w.skip();
  // ---- Q7 ----
  w.ask(7,
    "Which one of the following is a parameter? [1]",
    `A.   The sample mean battery life of the ${N1} phones in Table 1`,
    "B.   The true mean battery life of all phones of this model",
    "C.   The lower limit of your interval in Question 5",
    `D.   The sample standard deviation of the ${N1} battery lives in Table 1`,
  );
  const q7 = w.ans("Answer", "Write A, B, C or D");

  const gridParts: DPart[] = grid.flatMap((g, i) => {
    const a = AL[i], [lo, hi] = lims[i], pc = `${Math.round((1 - a) * 100)}%`;
    return [
      part({ label: `lower limit, α = ${a}`, cell: g.lo, tone: "blue", answer: lo, formula: `=NORM.INV(C${g.row}/2,${MU1},${abs(q1.se)})`,
        explain: `${pc}: α/2 = ${a / 2} to the left: NORM.INV(${a / 2}, ${MU1}, SE) = ${MU1} − NORM.S.INV(${1 - a / 2})·SE = ${r4(lo)}.`,
        traps: [{ value: ninv(a, MU1, se), why: "Used α instead of α/2: the two tails share α." }, { value: ninv(a / 2, MU1, SIG1), why: "Used σ: the sample mean's standard deviation is the standard error σ/√n." }] }),
      part({ label: `upper limit, α = ${a}`, cell: g.hi, tone: "blue", answer: hi, formula: `=NORM.INV(1-C${g.row}/2,${MU1},${abs(q1.se)})`,
        explain: `${pc}: NORM.INV(${1 - a / 2}, ${MU1}, SE) = ${r4(hi)}${i === AL.length - 1 ? "; the smaller α, the wider the interval" : ""}.`,
        traps: [{ value: ninv(1 - a, MU1, se), why: "Used 1 − α: the right tail holds only α/2." }, { value: ninv(1 - a / 2, MU1, SIG1), why: "Used σ instead of the standard error σ/√n." }] }),
    ];
  });
  const g95 = grid[2], g99 = grid[3];

  return {
    tab: "Confidence intervals I", title: "Confidence intervals I",
    items: [
      { kind: "lead", text: `A phone maker says the battery life of its new model, in hours of video playback on a full charge, is normally distributed with mean μ = ${MU1} hours and standard deviation σ = ${SIG1} hours. A testing lab will charge ${N1} of the phones, chosen at random, and play video until each dies.` },
      { kind: "q", n: 1, text: `If the maker is telling the truth, what is the standard error of the lab's sample mean, and what is the probability that the lab's sample mean is less than ${A1} hours?`, points: 2 },
      { kind: "q", n: 2, text: "Before the lab tests the phones, for each significance α = 0.2, 0.1, 0.05 and 0.01 construct the interval inside which there is a (1 − α) chance the lab's sample mean will belong, if the maker is right.", points: 2 },
      { kind: "lead", text: `Table 1 shows the battery lives, in hours, that the lab recorded for its ${N1} phones.` },
      { kind: "q", n: 3, text: "Find the lab's sample mean. Is it inside or outside your 95% interval from Question 2? And your 99% interval?", points: 1 },
      { kind: "q", n: 4, text: `Using your answers to Question 3, should the lab doubt the maker's claim that μ = ${MU1} hours if it uses the significance α = 0.05? What if it uses α = 0.01? Explain your answer.`, points: 1 },
      { kind: "lead", text: `The lab begins to suspect that the true mean battery life is not ${MU1} hours. It does, however, continue to trust that the standard deviation is σ = ${SIG1} hours.` },
      { kind: "q", n: 5, text: "Using the sample in Table 1, construct an interval inside which there is a 95% chance the true mean battery life belongs.", points: 3 },
      { kind: "q", n: 6, text: `Is μ = ${MU1} hours inside your interval in Question 5? Must this answer agree with your answer in Question 3, about whether the sample mean is inside the 95% interval? Explain your answer.`, points: 1 },
      { kind: "q", n: 7, text: `Which one of the following is a parameter? A. The sample mean battery life of the ${N1} phones in Table 1. B. The true mean battery life of all phones of this model. C. The lower limit of your interval in Question 5. D. The sample standard deviation of the ${N1} battery lives in Table 1.`, points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 2, lesson: 13, title: "Standard error and a probability for the sample mean", parts: [
        part({ label: "Standard error", cell: q1.se, tone: "blue", answer: se, tol: 0.0005, formula: `=${SIG1}/SQRT(${N1})`,
          explain: `X̄ is normal with mean μ and standard error σ/√n = ${SIG1}/√${N1} = ${r4(se)}.`,
          traps: [{ value: SIG1 / N1, why: "Divided by n instead of √n." }, { value: SIG1 * SIG1 / N1, why: "That is σ²/n, the variance of X̄: take its square root." }] }),
        part({ label: `Pr(sample mean < ${A1})`, cell: q1.p, tone: "blue", format: "prob", answer: pA, formula: `=NORM.DIST(${A1},${MU1},${q1.se},TRUE)`,
          explain: `Left tail for X̄, with the standard error as its standard deviation: NORM.DIST(${A1}, ${MU1}, ${r4(se)}, TRUE) = ${r4(pA)}.`,
          traps: [{ value: ndist(A1, MU1, SIG1), why: `Used σ = ${SIG1}: the sample mean's standard deviation is the standard error.` }, { value: 1 - pA, why: `That is Pr(sample mean > ${A1}); the question asks for less than ${A1} hours.` }] }),
      ] },
      { n: 2, points: 2, lesson: 13, title: "The (1 − α) range for the sample mean at 80/90/95/99%", parts: gridParts },
      { n: 3, points: 1, lesson: 13, title: "Is the lab's sample mean inside the range?", parts: [
        part({ label: "Sample mean", cell: q3.m, tone: "blue", answer: m1, formula: `=AVERAGE(${R1})`, explain: `AVERAGE of Table 1: x̄ = ${r4(m1)} hours.` }),
        { label: "Inside or outside the 95% interval", cell: q3.i95, tone: "pink", options: INOUT, answer: in95 ? "Inside" : "Outside", formula: in95 ? "\"Inside\"" : "\"Outside\"",
          explain: `x̄ = ${r2(m1)} is ${in95 ? "inside" : "below"} the 95% interval ${r2(lims[2][0])} to ${r2(lims[2][1])} (cells ${g95.lo}:${g95.hi}).` },
        { label: "Inside or outside the 99% interval", cell: q3.i99, tone: "pink", options: INOUT, answer: in99 ? "Inside" : "Outside", formula: in99 ? "\"Inside\"" : "\"Outside\"",
          explain: `x̄ = ${r2(m1)} is ${in99 ? "inside" : "outside"} the wider 99% interval ${r2(lims[3][0])} to ${r2(lims[3][1])} (cells ${g99.lo}:${g99.hi}).` },
      ] },
      { n: 4, points: 1, lesson: 13, title: "Doubt the claim at α = 0.05 and at α = 0.01", parts: [
        { label: "Doubt the claim at α = 0.05? At α = 0.01?", cell: q4.cell, box: q4.box, tone: "pink", formula: "",
          answer: `At α = 0.05, yes. If the maker is right, the sample mean lands outside the 95% interval (${r2(lims[2][0])} to ${r2(lims[2][1])}) only 5% of the time, and the lab's x̄ = ${r2(m1)} hours is outside it, so the lab should doubt the claim. At α = 0.01, no. The lab's x̄ is inside the 99% interval (${r2(lims[3][0])} to ${r2(lims[3][1])}), so the result is not suspicious enough. Even at α = 0.05 this is not proof: a true claim gives a sample mean outside the 95% interval 5% of the time.`,
          written: [
            `At α = 0.05: yes. x̄ = ${r2(m1)} is outside the 95% interval, an outcome with only a 5% chance if μ = ${MU1}, so the lab should doubt the claim`,
            `At α = 0.01: no. x̄ is inside the 99% interval (${r2(lims[3][0])} to ${r2(lims[3][1])}), so it is not suspicious enough to doubt the claim`,
            "α is the small probability we deem suspiciously small: a smaller α needs a more unusual sample mean before we doubt the claim",
            "Landing outside is not proof the claim is false: it happens α of the time even when the claim is true",
          ],
          explain: "His Lesson 13 definition: the significance α is a small probability which you deem suspiciously small; S26 Exam 3 Q2: a sample mean outside the interval is a reason to suspect, not proof." },
      ] },
      { n: 5, points: 3, lesson: 14, title: "σ known: 95% interval for the true mean", parts: [
        part({ label: "alpha", cell: q5.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "95% confidence: α = 0.05." }),
        part({ label: "n", cell: q5.n, tone: "pink", answer: N1, tol: 0, formula: `=COUNT(${R1})`, explain: `${N1} phones in Table 1.` }),
        part({ label: "Z", cell: q5.z, tone: "blue", answer: z95, formula: `=NORM.S.INV(1-${q5.a}/2)`,
          explain: "σ is known, so Z_α/2 = NORM.S.INV(1 − α/2) = NORM.S.INV(0.975) = 1.96.",
          traps: [{ value: normInv(0.95), why: "Used 1 − α: a two-sided interval puts α/2 in each tail." }, { value: tinv(0.975, N1 - 1), why: "Used T.INV: σ = 2.4 is trusted, so the critical value is a Z value." }] }),
        part({ label: "sigma", cell: q5.s, tone: "pink", answer: SIG1, tol: 0, formula: `=${SIG1}`, explain: `The trusted σ = ${SIG1} hours.`,
          traps: [{ value: sdS(T1), why: "That is the sample's S: σ = 2.4 is still trusted, so use it." }] }),
        part({ label: "X^bar", cell: q5.m, tone: "blue", answer: m1, formula: `=AVERAGE(${R1})`, explain: `The point estimate of the true mean: x̄ = ${r4(m1)}.` }),
        part({ label: "lower limit", cell: q5.lo, tone: "blue", answer: lo5, formula: `=${q5.m}-${q5.z}*${q5.s}/SQRT(${q5.n})`,
          explain: `μ is unknown, so centre on x̄: x̄ − Z_α/2·σ/√n = ${r4(m1)} − 1.96 × ${r4(se)} = ${r4(lo5)}.`,
          traps: [{ value: MU1 - z95 * se, why: "Centred on 26.5: the true mean is unknown now, so centre on the sample mean." }, { value: m1 - z95 * SIG1, why: "Used σ instead of the standard error σ/√n." }, { value: m1 - tinv(0.975, N1 - 1) * se, why: "Used T.INV: σ is known, so use NORM.S.INV." }, { value: m1 - normInv(0.95) * se, why: "Used Z for 1 − α instead of 1 − α/2." }] }),
        part({ label: "upper limit", cell: q5.hi, tone: "blue", answer: hi5, formula: `=${q5.m}+${q5.z}*${q5.s}/SQRT(${q5.n})`,
          explain: `x̄ + Z_α/2·σ/√n = ${r4(hi5)}.`,
          traps: [{ value: MU1 + z95 * se, why: "Centred on 26.5: centre on the sample mean." }, { value: m1 + z95 * SIG1, why: "Used σ instead of σ/√n." }, { value: m1 + tinv(0.975, N1 - 1) * se, why: "Used T.INV: σ is known, so use NORM.S.INV." }] }),
      ] },
      { n: 6, points: 1, lesson: 14, title: "Must Questions 3 and 5 agree?", parts: [
        { label: `Is ${MU1} inside, and must it agree with Q3`, cell: q6.cell, box: q6.box, tone: "pink", formula: "",
          answer: `${muIn ? "Yes" : "No"}: ${MU1} is ${muIn ? "inside" : "above"} the interval ${r2(lo5)} to ${r2(hi5)}. And yes, this must agree with Question 3, where x̄ was ${in95 ? "inside" : "outside"} the 95% interval. Both 95% intervals reach the same distance, 1.96 × σ/√n = ${r2(z95 * se)} hours, either side of their centre: one is centred on μ = ${MU1} and the other on x̄ = ${r2(m1)}. So x̄ is outside the first interval exactly when ${MU1} is outside the second. Both say the same thing: x̄ and μ are ${r2(Math.abs(m1 - MU1))} hours apart, ${Math.abs(m1 - MU1) > z95 * se ? "more" : "less"} than ${r2(z95 * se)}.`,
          written: [
            `${MU1} is ${muIn ? "inside" : "outside (above)"} the interval ${r2(lo5)} to ${r2(hi5)}, matching x̄ being ${in95 ? "inside" : "outside"} the 95% interval in Question 3`,
            `Yes, they must agree: both intervals use the same σ = ${SIG1}, n and Z = 1.96, so both reach 1.96·σ/√n = ${r2(z95 * se)} either side of their centre`,
            `One is centred on μ, the other on x̄: x̄ is outside μ ± ${r2(z95 * se)} exactly when μ is outside x̄ ± ${r2(z95 * se)} (x̄ and μ are ${r2(Math.abs(m1 - MU1))} apart, ${Math.abs(m1 - MU1) > z95 * se ? "more" : "less"} than ${r2(z95 * se)})`,
          ],
          explain: `Like his "Must your answers to Questions 7 and 8 be the same?", but here the answer is yes: both times the distance between x̄ and μ (${r4(Math.abs(m1 - MU1))} hours, Z = ${zObs < 0 ? "−" : ""}${r2(Math.abs(zObs))}) is compared with the same 1.96·σ/√n.` },
      ] },
      { n: 7, points: 1, lesson: 14, title: "Parameter or statistic?", parts: [
        { label: "Which is a parameter", cell: q7, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "His definition: true numbers about a population are parameters; numbers computed from a sample (x̄, S, and the limits of an interval built from them) are statistics." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Confidence intervals II [9]  (Lesson 15: nothing known, the t interval; sample variance; Lesson 14: meaning)
// =====================================================================================================
const ci2: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R2 = `K5:K${4 + N2}`;
  table(c, "J3", "Table 2"); table(c, "J4", "Customer"); table(c, "K4", "Wait (minutes)");
  col(c, "J", 5, T2.map((_, i) => i + 1)); col(c, "K", 5, T2);

  // ---- numbers ----
  const m2 = mean(T2), s2 = sdS(T2), sP2 = s2 * Math.sqrt((N2 - 1) / N2), nu = N2 - 1;
  const t90 = tinv(0.95, nu), z90 = normInv(0.95), se2 = s2 / Math.sqrt(N2);
  const lo = m2 - t90 * se2, hi = m2 + t90 * se2;
  const loZ = m2 - z90 * se2, hiZ = m2 + z90 * se2;
  const outside = T2.filter((x) => x < lo || x > hi).length;
  const vS = varS(T3), vP = vS * (N3 - 1) / N3, vDumbMean = V3 * (N3 - 1) / N3;
  if (!(Math.abs(vP - V3) < Math.abs(vS - V3))) throw new Error("gen1315: the dumb variance should be the closer one in Table 3");

  // ---- Q8 ----
  w.say(
    `A bank's service target is that customers at its branches wait ${TARGET} minutes on average to be seen.`,
    `Table 2 shows the waiting times, in minutes, of ${N2} customers chosen at random at one branch.`,
    "Waiting times are normally distributed, but we don't know their true mean or standard deviation.",
  );
  w.skip();
  w.ask(8,
    "Construct a confidence interval inside which there is a 90% chance the true mean waiting time",
    "at the branch belongs. [3]",
  );
  const q8 = { a: w.ans("alpha"), n: w.ans("n"), m: w.ans("X^bar"), s: w.ans("Sample std dev S"), nu: w.ans("Degrees of freedom ν"), t: w.ans("T"), lo: w.ans("lower limit"), hi: w.ans("upper limit") };
  w.skip();
  // ---- Q9 ----
  w.ask(9,
    "A colleague used NORM.S.INV instead of T.INV in Question 8. Would her interval be wider or",
    "narrower than yours? Why is T.INV the right function here? [1]",
  );
  const q9 = w.box("Your answer");
  w.skip();
  // ---- Q10 ----
  w.ask(10,
    "(a) The branch manager says your interval in Question 8 means that 90% of the branch's customers",
    "wait between your lower and upper limits. Is she right? Explain.",
    `(b) What does your interval tell the bank about its ${TARGET}-minute target at this branch? [2]`,
  );
  const q10a = w.box("(a) Is she right?", 3);
  w.skip();
  const q10b = w.box(`(b) The ${TARGET}-minute target`, 3);
  w.skip();
  // ---- Q11 (Table 3 starts beside its context) ----
  const t3 = w.row;
  table(c, `J${t3}`, "Table 3"); table(c, `J${t3 + 1}`, "Box"); table(c, `K${t3 + 1}`, "Fill weight (g)");
  col(c, "J", t3 + 2, T3.map((_, i) => i + 1)); col(c, "K", t3 + 2, T3);
  const R3 = `K${t3 + 2}:K${t3 + 1 + N3}`;
  w.say(
    "A cereal company's filling machine puts an amount of cereal into each box which is normally",
    `distributed with standard deviation σ = ${SIG3} g. Table 3 shows the fill weights, in grams,`,
    `of ${N3} boxes taken at random from one shift.`,
  );
  w.skip();
  w.ask(11,
    "Find the sample variance of the fill weights, the \"dumb variance\" (which divides by n",
    "instead of n − 1), and the true variance of the fill weights. [2]",
  );
  const q11 = { vs: w.ans("Sample variance"), vd: w.ans("Dumb variance"), vt: w.ans("True variance σ²") };
  w.skip();
  // ---- Q12 ----
  w.ask(12,
    "Which of your first two answers in Question 11 is closer to the true variance? Does this make",
    "that formula the better way to estimate σ²? Explain, using the words biased and unbiased. [1]",
  );
  const q12 = w.box("Your answer");

  return {
    tab: "Confidence intervals II", title: "Confidence intervals II",
    items: [
      { kind: "lead", text: `A bank's service target is that customers at its branches wait ${TARGET} minutes on average to be seen. Table 2 shows the waiting times, in minutes, of ${N2} customers chosen at random at one branch. Waiting times are normally distributed, but we don't know their true mean or standard deviation.` },
      { kind: "q", n: 8, text: "Construct a confidence interval inside which there is a 90% chance the true mean waiting time at the branch belongs.", points: 3 },
      { kind: "q", n: 9, text: "A colleague used NORM.S.INV instead of T.INV in Question 8. Would her interval be wider or narrower than yours? Why is T.INV the right function here?", points: 1 },
      { kind: "q", n: 10, text: `(a) The branch manager says your interval in Question 8 means that 90% of the branch's customers wait between your lower and upper limits. Is she right? Explain. (b) What does your interval tell the bank about its ${TARGET}-minute target at this branch?`, points: 2 },
      { kind: "lead", text: `A cereal company's filling machine puts an amount of cereal into each box which is normally distributed with standard deviation σ = ${SIG3} g. Table 3 shows the fill weights, in grams, of ${N3} boxes taken at random from one shift.` },
      { kind: "q", n: 11, text: "Find the sample variance of the fill weights, the \"dumb variance\" (which divides by n instead of n − 1), and the true variance of the fill weights.", points: 2 },
      { kind: "q", n: 12, text: "Which of your first two answers in Question 11 is closer to the true variance? Does this make that formula the better way to estimate σ²? Explain, using the words biased and unbiased.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 8, points: 3, lesson: 15, title: "Nothing known: the t interval", parts: [
        part({ label: "alpha", cell: q8.a, tone: "pink", answer: 0.1, tol: 0, formula: "=0.1", explain: "90% confidence: α = 0.1." }),
        part({ label: "n", cell: q8.n, tone: "pink", answer: N2, tol: 0, formula: `=COUNT(${R2})`, explain: `${N2} customers in Table 2.` }),
        part({ label: "X^bar", cell: q8.m, tone: "blue", answer: m2, formula: `=AVERAGE(${R2})`, explain: `AVERAGE of Table 2: x̄ = ${r4(m2)} minutes.` }),
        part({ label: "Sample std dev S", cell: q8.s, tone: "blue", answer: s2, formula: `=STDEV.S(${R2})`, explain: `σ is unknown, so estimate it with S = STDEV.S (divides by n − 1) = ${r4(s2)}.`,
          traps: [{ value: sP2, why: "Used STDEV.P (divides by n): the sample standard deviation is STDEV.S." }, { value: s2 * s2, why: "That is the sample variance S²: take its square root." }] }),
        part({ label: "Degrees of freedom ν", cell: q8.nu, tone: "pink", answer: nu, tol: 0, formula: `=${q8.n}-1`, explain: `ν = n − 1 = ${nu}.`,
          traps: [{ value: N2, why: "ν is n − 1, not n." }] }),
        part({ label: "T", cell: q8.t, tone: "blue", answer: t90, formula: `=T.INV(1-${q8.a}/2,${q8.nu})`,
          explain: `T_α/2 = T.INV(1 − α/2, n − 1) = T.INV(0.95, ${nu}) = ${r4(t90)}.`,
          traps: [{ value: z90, why: "Used NORM.S.INV: σ is unknown, so use T.INV with ν = n − 1." }, { value: tinv(0.95, N2), why: "Used ν = n instead of n − 1." }, { value: tinv(0.9, nu), why: "Used 1 − α instead of 1 − α/2." }, { value: tinv(0.05, nu), why: "That is the negative T value: use 1 − α/2." }] }),
        part({ label: "lower limit", cell: q8.lo, tone: "blue", answer: lo, formula: `=${q8.m}-(${q8.s}/SQRT(${q8.n}))*${q8.t}`,
          explain: `x̄ − (S/√n)·T_α/2 = ${r4(m2)} − (${r4(s2)}/√${N2}) × ${r4(t90)} = ${r4(lo)}.`,
          traps: [{ value: loZ, why: "Used a Z value: with σ unknown use T.INV." }, { value: m2 - t90 * sP2 / Math.sqrt(N2), why: "Used STDEV.P instead of STDEV.S." }, { value: m2 - t90 * s2, why: "Forgot to divide S by √n." }, { value: m2 - tinv(0.95, N2) * se2, why: "Used ν = n instead of n − 1." }] }),
        part({ label: "upper limit", cell: q8.hi, tone: "blue", answer: hi, formula: `=${q8.m}+(${q8.s}/SQRT(${q8.n}))*${q8.t}`,
          explain: `x̄ + (S/√n)·T_α/2 = ${r4(hi)}.`,
          traps: [{ value: hiZ, why: "Used a Z value: with σ unknown use T.INV." }, { value: m2 + t90 * s2, why: "Forgot to divide S by √n." }] }),
      ] },
      { n: 9, points: 1, lesson: 15, title: "Why T.INV and not NORM.S.INV", parts: [
        { label: "Wider or narrower, and why T.INV", cell: q9.cell, box: q9.box, tone: "pink", formula: "",
          answer: `Narrower: NORM.S.INV(0.95) = ${r4(z90)} is smaller than T.INV(0.95, ${nu}) = ${r4(t90)}, so her interval would be ${r2(loZ)} to ${r2(hiZ)}, too narrow to really have a 90% chance. We don't know σ, so we replace it with S, and (x̄ − μ)/(S/√n) follows the t-distribution with ν = n − 1 = ${nu} degrees of freedom, not the standard normal.`,
          written: [
            `Narrower: NORM.S.INV(0.95) = ${round(z90, 3)} < T.INV(0.95, ${nu}) = ${round(t90, 3)}`,
            "σ is unknown, so the standard error uses the sample's S instead of σ",
            `With S in place of σ the statistic (x̄ − μ)/(S/√n) follows the t-distribution with ν = n − 1 = ${nu}, which is more spread out than the standard normal`,
            "So the Z interval would be too narrow: its real chance of holding the true mean is less than 90%",
          ],
          explain: "His Lesson 15: if you don't know σ you don't know the standard error or the Z-score; T.DIST and T.INV work like the normal ones but need the degrees of freedom." },
      ] },
      { n: 10, points: 2, lesson: 14, title: "What the interval means", parts: [
        { label: "(a) Is the manager right", cell: q10a.cell, box: q10a.box, tone: "pink", formula: "",
          answer: `No. The interval ${r2(lo)} to ${r2(hi)} minutes is for the true mean waiting time: we are 90% sure the branch's average wait is in it. Single customers' waits are much more spread out: ${outside} of the ${N2} waits in Table 2 are outside it.`,
          written: [
            "No: the interval is for the true mean (average) waiting time, not for single customers",
            `We are 90% sure the true average wait at the branch is between ${r2(lo)} and ${r2(hi)} minutes`,
            `Individual waits vary much more (S = ${r2(s2)}): ${outside} of the ${N2} customers in Table 2 waited outside the interval`,
          ],
          explain: "His Lesson 14 interpretation: \"we are 95% sure the true average is in between 595 and 788\": it is about the true mean, not single days or customers." },
        { label: `(b) The ${TARGET}-minute target`, cell: q10b.cell, box: q10b.box, tone: "pink", formula: "",
          answer: `The whole interval lies above ${TARGET} minutes (lower limit ${r2(lo)}), so we are 90% sure the branch's true average wait is above the target: the branch looks to be missing it. This isn't proof, since 10% of such intervals miss the true mean.`,
          written: [
            `The whole interval is above ${TARGET}: the lower limit is ${r2(lo)} minutes`,
            `So we are 90% sure the true average wait is more than ${TARGET} minutes: the branch is likely missing its target`,
            "It is not proof: a 90% interval misses the true mean 10% of the time",
          ],
          explain: "His Lesson 15 recap: \"I am 90% sure the new average is in between 1.784 and 1.9 miles. Beware! This isn't proof.\"" },
      ] },
      { n: 11, points: 2, lesson: 15, title: "Sample variance, dumb variance, true variance", parts: [
        part({ label: "Sample variance", cell: q11.vs, tone: "blue", answer: vS, formula: `=VAR.S(${R3})`,
          explain: `VAR.S divides the sum of squared distances from x̄ by n − 1 = ${N3 - 1}: S² = ${r4(vS)}.`,
          traps: [{ value: vP, why: "Used VAR.P (divides by n): that is the dumb variance." }, { value: Math.sqrt(vS), why: "That is S; the variance is S²." }] }),
        part({ label: "Dumb variance", cell: q11.vd, tone: "blue", answer: vP, formula: `=VAR.P(${R3})`,
          explain: `Divide by n = ${N3} instead of n − 1: VAR.P, or VAR.S × ${N3 - 1}/${N3} = ${r4(vP)}.`,
          traps: [{ value: vS, why: "That is the sample variance (divides by n − 1)." }, { value: Math.sqrt(vP), why: "That is a standard deviation: the dumb variance is not square-rooted." }] }),
        part({ label: "True variance σ²", cell: q11.vt, tone: "blue", answer: V3, formula: `=${SIG3}^2`,
          explain: `The true variance is the parameter σ² = ${SIG3}² = ${V3}.`,
          traps: [{ value: SIG3, why: "That is σ: square it." }] }),
      ] },
      { n: 12, points: 1, lesson: 15, title: "Closer this time is not unbiased", parts: [
        { label: "Closer, and is it the better formula", cell: q12.cell, box: q12.box, tone: "pink", formula: "",
          answer: `Here the dumb variance ${r2(vP)} is closer to σ² = ${V3} than the sample variance ${r2(vS)}, but that does not make it the better formula: one sample can land either side of σ². The dumb variance is biased, since on average it is only (n − 1)/n × ${V3} = ${r2(vDumbMean)}, while the sample variance is unbiased: averaged over many samples it equals ${V3}.`,
          written: [
            `In this sample the dumb variance (${r2(vP)}) is closer to ${V3} than the sample variance (${r2(vS)})`,
            "No: one sample doesn't decide which formula is better; any estimate misses in a single sample",
            `The sample variance (divide by n − 1) is unbiased: on average over many samples it equals σ² = ${V3}`,
            `The dumb variance (divide by n) is biased: on average it is (n − 1)/n × σ² = ${r2(vDumbMean)}, too small`,
          ],
          explain: "His Lesson 15: an estimate is biased if on average it is not equal to the true parameter; the dumb variance is biased, the sample variance is unbiased." },
      ] },
    ],
  };
})();

export const GEN_1315: DPaper = {
  id: "dx:gen1315",
  title: "Practice exam: Lessons 13–15",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 13–15 (AQM Prep)",
  file: "AQM-Practice-exam-L13-15",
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
  sections: [ci1, ci2],
};
