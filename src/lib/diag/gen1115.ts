// Practice exam on Lessons 11–15 (60 minutes, 45 points) in the in-worksheet format of the pilot (gen1618.ts):
// every question is written in the workbook itself (number in column B, text in column C, labelled answer cells
// under it, data tables on the right from column J headed "Table k"). Laid out like his Exam 2 (F25 Exam 2 and
// S26 Exam 2: a Normal tab, a Simulation tab, a Confidence Intervals tab) with the confidence-interval questions
// worded like the Spring 2026 Exam 3 ("construct an interval inside which there is a 95% chance…").
//   Normal distribution [8]     1–3 NORM.DIST below / above / between (L11)  4 NORM.INV for a top 3% (L11)
//                               5 all four independent (L11)  6 at least one of four (L11)  7 why multiply (L11, written)
//   Simulation [8]              8 Pr(the ATM runs out) (L11)  9 cash to load for a 1% run-out (L11)
//                               10 Monte Carlo of 100 days, marked live on the student's own numbers (L11)
//                               11 simulation versus exact probability (L11, written)
//   Central Limit Theorem [10]  12 standard error and Pr(x̄ > 7.5) (L12)  13 Pr(6 < x̄ < 7) (L12)
//                               14 Z-score of a sample mean (L12)  15 why NORM.DIST for a skewed variable (L12, written)
//                               16 standard error for a bigger sample (L12, multiple choice)
//                               17 E[X], SD[X] and the CLT for an average of a discrete variable (L12)
//   Confidence intervals [19]   18 the 95% range for x̄, μ and σ known (L13)  19 x̄ of Table 3 (L13)
//                               20 outside the range: do we suspect the machine? (L13, written)
//                               21 90% interval for μ, σ known (L14)  22 interpret it (L14, written)
//                               23 a 99% interval instead (L14, written)  24 sample variance and "dumb variance" (L15)
//                               25 which is unbiased (L15, multiple choice)  26 95% interval, nothing known (L15)
//                               27 why T.INV with n − 1 (L15, written)
// About 31 points of Excel work, 12 of written explanation and 2 multiple choice. New scenarios (ATM withdrawals,
// mobile-app sessions, coffee-pod fill weights); every number fixed by a mulberry32 seed (202611150…) and every
// answer computed here from the data.
// The professor's conventions: one-tail functions only (NORM.DIST(…,TRUE), NORM.S.INV, NORM.INV, T.INV), the
// two-sided interval through 1 − α/2, standard error σ/√n, S = STDEV.S, ν = n − 1.
import { qn, table, label, text, hint, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";
import { tinv } from "../lessons/regkit.ts";
import { normCdf, normInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts / final60.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const nd = (x: number, m: number, s: number) => normCdf((x - m) / s);
const ninv = (p: number, m: number, s: number) => m + s * normInv(p);
const phi = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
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
const r2 = (x: number) => round(x, 2);
const r3 = (x: number) => round(x, 3);
const ABCD = ["A", "B", "C", "D"];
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
const fmtUSD = (x: number) => `$${x.toLocaleString("en-US")}`;

// =====================================================================================================
// Data
// =====================================================================================================
// Normal tab: one ATM withdrawal X ~ N(150, 50) dollars.
const WMU = 150, WSD = 50, W_LO = 90, W_HI = 240, W_A = 120, W_B = 200, W_TOP = 0.03, W_K = 4, W_KW = "four";
// Simulation tab: an ATM loaded with $10,000 each morning; a day's demand D ~ N(8400, 1500).
const DMU = 8400, DSD = 1500, LOAD = 10000, ND = 100, RUN1 = 0.01;
const SIMD = (() => {
  const rng = mulberry32(202611150);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: ND }, () => round(DMU + DSD * gauss(rng), 2));
    const p = xs.filter((x) => x > LOAD).length / ND;
    // A typical run: about the expected number of run-out days and a mean near μ.
    if (p < 0.11 || p > 0.18 || Math.abs(mean(xs) - DMU) > 150 || xs.some((x) => x <= 1000)) continue;
    return xs;
  }
  throw new Error("gen1115: no ATM simulation");
})();
// Central Limit Theorem tab: app session length (right-skewed) with μ = 6.4, σ = 4.8 minutes, samples of 64.
const SMU = 6.4, SSD = 4.8, SN = 64, S_HI = 7.5, S_A = 6, S_B = 7, S_OBS = 7.9, SN4 = 256;
// Table 2: in-app purchases per session.
const PX = [0, 1, 2, 3], PP = [0.72, 0.18, 0.07, 0.03], PN = 200, P_CUT = 0.5;
// Confidence intervals tab: coffee pods, the machine's claim μ = 5.6 g, σ = 0.12 g; Table 3 is 12 pods whose mean
// has drifted: outside the 95% range for x̄, the 90% interval for μ misses 5.6, the 99% interval catches it.
const CMU = 5.6, CSD = 0.12, CN = 12;
const T3 = (() => {
  const rng = mulberry32(202611151);
  const se = CSD / Math.sqrt(CN);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: CN }, () => round(5.52 + CSD * gauss(rng), 2));
    const m = mean(xs), s = sdS(xs);
    if (s < 0.08 || s > 0.16) continue;
    const lo95 = CMU - normInv(0.975) * se, up90 = m + normInv(0.95) * se, up99 = m + normInv(0.995) * se;
    if (m > lo95 - 0.004 || up90 > CMU - 0.004 || up99 < CMU + 0.004) continue;
    return xs;
  }
  throw new Error("gen1115: no pod data");
})();
// Table 4: 10 pods from a new machine, nothing known.
const T4N = 10;
const T4 = (() => {
  const rng = mulberry32(202611152);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: T4N }, () => round(5.63 + 0.09 * gauss(rng), 2));
    const s = sdS(xs);
    if (s < 0.07 || s > 0.12) continue;
    return xs;
  }
  throw new Error("gen1115: no new-machine data");
})();

const PICK = "Write A, B, C or D";

// =====================================================================================================
// 1. Normal distribution [8]  (Lesson 11: NORM.DIST below / above / between, NORM.INV, independence)
// =====================================================================================================
const normal: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const pLo = nd(W_LO, WMU, WSD), pHi = 1 - nd(W_HI, WMU, WSD), pAB = nd(W_B, WMU, WSD) - nd(W_A, WMU, WSD);
  const lim = ninv(1 - W_TOP, WMU, WSD), pB = nd(W_B, WMU, WSD), all4 = pB ** W_K, atl = 1 - (1 - pHi) ** W_K;

  w.say(
    "The amount X, in dollars, that a customer withdraws from a bank's ATMs is normally distributed",
    `with mean ${fmtUSD(WMU)} and standard deviation ${fmtUSD(WSD)}. Use exact Excel formulas and do not round.`,
  );
  w.skip();
  w.ask(1, `What is the probability that a withdrawal is less than ${fmtUSD(W_LO)}? [1]`);
  const q1 = w.ans("Probability");
  w.skip();
  w.ask(2, `What is the probability that a withdrawal is more than ${fmtUSD(W_HI)}? [1]`);
  const q2 = w.ans("Probability");
  w.skip();
  w.ask(3, `What is the probability that a withdrawal is between ${fmtUSD(W_A)} and ${fmtUSD(W_B)}? [1]`);
  const q3 = w.ans("Probability");
  w.skip();
  w.ask(4,
    `The bank wants a limit on a single withdrawal that only ${round(100 * W_TOP, 0)}% of withdrawals would go over.`,
    "What should the limit be? [1]",
  );
  const q4 = w.ans("Limit ($)");
  w.skip();
  w.say(`Four customers use the ATM one after another, and their withdrawals are independent of each other.`);
  w.skip();
  w.ask(5, `What is the probability that all ${W_KW} customers withdraw less than ${fmtUSD(W_B)}? [1]`);
  const q5 = w.ans("Probability");
  w.skip();
  w.ask(6, `What is the probability that at least one of the ${W_KW} customers withdraws more than ${fmtUSD(W_HI)}? [1]`);
  const q6 = w.ans("Probability");
  w.skip();
  w.ask(7,
    "In Questions 5 and 6 you multiplied probabilities together. What assumption allows you to do this?",
    `Give one reason why it might not hold for ${W_KW} customers who use the same ATM one after another. [2]`,
  );
  const q7 = w.box("Your answer");

  const lead = `The amount X, in dollars, that a customer withdraws from a bank's ATMs is normally distributed with mean ${fmtUSD(WMU)} and standard deviation ${fmtUSD(WSD)}.`;
  return {
    tab: "Normal distribution", title: "The normal distribution",
    items: [
      { kind: "lead", text: lead },
      { kind: "q", n: 1, text: `What is the probability that a withdrawal is less than ${fmtUSD(W_LO)}?`, points: 1 },
      { kind: "q", n: 2, text: `What is the probability that a withdrawal is more than ${fmtUSD(W_HI)}?`, points: 1 },
      { kind: "q", n: 3, text: `What is the probability that a withdrawal is between ${fmtUSD(W_A)} and ${fmtUSD(W_B)}?`, points: 1 },
      { kind: "q", n: 4, text: `The bank wants a limit on a single withdrawal that only ${round(100 * W_TOP, 0)}% of withdrawals would go over. What should the limit be?`, points: 1 },
      { kind: "lead", text: `Four customers use the ATM one after another, and their withdrawals are independent of each other.` },
      { kind: "q", n: 5, text: `What is the probability that all ${W_KW} customers withdraw less than ${fmtUSD(W_B)}?`, points: 1 },
      { kind: "q", n: 6, text: `What is the probability that at least one of the ${W_KW} customers withdraws more than ${fmtUSD(W_HI)}?`, points: 1 },
      { kind: "q", n: 7, text: `In Questions 5 and 6 you multiplied probabilities together. What assumption allows you to do this? Give one reason why it might not hold for ${W_KW} customers who use the same ATM one after another.`, points: 2 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 1, lesson: 11, title: "Less than: NORM.DIST", parts: [
        part({ label: "Pr(X < 90)", cell: q1, tone: "blue", format: "prob", answer: pLo, formula: `=NORM.DIST(${W_LO},${WMU},${WSD},TRUE)`,
          explain: `Left tail: NORM.DIST(${W_LO}, ${WMU}, ${WSD}, TRUE) = ${r4(pLo)}.`,
          traps: [{ value: 1 - pLo, why: "That is Pr(X > 90); 'less than' is NORM.DIST itself." }, { value: nd(W_LO, WMU, WSD * WSD), why: "Put the variance 2500 in NORM.DIST; it takes the standard deviation 50." }] }),
      ] },
      { n: 2, points: 1, lesson: 11, title: "More than: 1 − NORM.DIST", parts: [
        part({ label: "Pr(X > 240)", cell: q2, tone: "blue", format: "prob", answer: pHi, formula: `=1-NORM.DIST(${W_HI},${WMU},${WSD},TRUE)`,
          explain: `Right tail: 1 − NORM.DIST(${W_HI}, ${WMU}, ${WSD}, TRUE) = ${r4(pHi)}.`,
          traps: [{ value: 1 - pHi, why: "Forgot the 1 −: NORM.DIST(…, TRUE) is the area below 240." }] }),
      ] },
      { n: 3, points: 1, lesson: 11, title: "Between: the difference of two NORM.DISTs", parts: [
        part({ label: "Pr(120 < X < 200)", cell: q3, tone: "blue", format: "prob", answer: pAB, formula: `=NORM.DIST(${W_B},${WMU},${WSD},TRUE)-NORM.DIST(${W_A},${WMU},${WSD},TRUE)`,
          explain: `NORM.DIST of the upper value minus NORM.DIST of the lower value: ${r4(nd(W_B, WMU, WSD))} − ${r4(nd(W_A, WMU, WSD))} = ${r4(pAB)}.`,
          traps: [{ value: nd(W_B, WMU, WSD), why: "Only found Pr(X < 200); subtract Pr(X < 120)." }, { value: 1 - pAB, why: "That is the probability of being outside the range." }] }),
      ] },
      { n: 4, points: 1, lesson: 11, title: "A value with a given tail: NORM.INV", parts: [
        part({ label: "Limit", cell: q4, tone: "blue", answer: lim, formula: `=NORM.INV(${1 - W_TOP},${WMU},${WSD})`,
          explain: `The top ${round(100 * W_TOP, 0)}% lie above the value with ${round(100 * (1 - W_TOP), 0)}% to its left: NORM.INV(${1 - W_TOP}, ${WMU}, ${WSD}) = ${r2(lim)} dollars.`,
          traps: [{ value: ninv(W_TOP, WMU, WSD), why: "Used 0.03: NORM.INV gives the value with that probability to its LEFT, so the top 3% need 0.97." }, { value: normInv(1 - W_TOP), why: "That is the Z value; convert it to dollars with NORM.INV(0.97, 150, 50)." }] }),
      ] },
      { n: 5, points: 1, lesson: 11, title: "All of n independent: a power", parts: [
        part({ label: "Pr(all 4 under 200)", cell: q5, tone: "blue", format: "prob", answer: all4, formula: `=NORM.DIST(${W_B},${WMU},${WSD},TRUE)^${W_K}`,
          explain: `Each is under ${fmtUSD(W_B)} with probability ${r4(pB)}; independent, so multiply ${W_K} times: ${r4(pB)}^${W_K} = ${r4(all4)}.`,
          traps: [{ value: pB, why: "That is one customer; for all 4 independent customers raise it to the power 4." }, { value: Math.min(1, W_K * pB), why: "Multiplied by 4; 'all 4' is p^4." }] }),
      ] },
      { n: 6, points: 1, lesson: 11, title: "At least one: 1 − Pr(none)", parts: [
        part({ label: "Pr(at least one > 240)", cell: q6, tone: "blue", format: "prob", answer: atl, formula: `=1-(1-${q2})^${W_K}`,
          explain: `'At least one over ${fmtUSD(W_HI)}' is the opposite of 'none over': 1 − (1 − ${r4(pHi)})^${W_K} = ${r4(atl)}.`,
          traps: [{ value: pHi ** W_K, why: "That is Pr(all 4 over 240)." }, { value: W_K * pHi, why: "Multiplied by 4; 'at least one' is 1 − Pr(none over 240) = 1 − (1 − p)^4." }, { value: 1 - pHi ** W_K, why: "That is 1 − Pr(all 4 over): 'at least one over' is 1 − Pr(none over) = 1 − (1 − p)^4." }] }),
      ] },
      { n: 7, points: 2, lesson: 11, title: "Why we may multiply: independence", parts: [
        { label: "The assumption, and why it might fail", cell: q7.cell, box: q7.box, tone: "pink", formula: "",
          answer: `We assume the ${W_KW} withdrawals are independent: how much one customer takes out tells us nothing about the others, so Pr(all ${W_K} under ${fmtUSD(W_B)}) = ${r4(pB)}^${W_K}. It may fail if the customers are linked, for example friends taking out cash together before a night out, or a payday or holiday rush when everyone withdraws more, so their amounts rise and fall together.`,
          written: [
            `Independence: one customer's withdrawal tells us nothing about another's`,
            `That is what lets us multiply: Pr(all ${W_K} under ${fmtUSD(W_B)}) = Pr(one under ${fmtUSD(W_B)})^${W_K} ≈ ${round(all4, 3)}`,
            "A specific reason it can fail here: linked customers (a group of friends, a payday, holiday or event rush) whose amounts move together",
          ],
          explain: "His Lesson 11 notes: \"the product of the two probabilities, thanks to independence\". The product rule needs independent events." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Simulation [8]  (Lesson 11: exact normal answers, then a Monte Carlo of 100 days marked on the student's numbers)
// =====================================================================================================
const sim: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R0 = 5, R9 = R0 + ND - 1, SR = `K${R0}:K${R9}`;
  table(c, "J3", "Table 1");
  table(c, "J4", "Day"); table(c, "K4", "Demand ($)", "center"); table(c, "L4", "Cash paid out ($)", "center"); table(c, "M4", "Shortfall ($)", "center");
  col(c, "J", R0, SIMD.map((_, i) => i + 1));
  const example: Record<string, Cell> = {};
  SIMD.forEach((x, i) => {
    const r = R0 + i, paid = Math.min(x, LOAD);
    c[`K${r}`] = { role: "answer", tone: "purple" }; example[`K${r}`] = { role: "answer", tone: "purple", v: x };
    c[`L${r}`] = { role: "answer", tone: "blue" }; example[`L${r}`] = { role: "answer", tone: "blue", f: `=MIN(K${r},${LOAD})`, v: round(paid, 2) };
    c[`M${r}`] = { role: "answer", tone: "blue" }; example[`M${r}`] = { role: "answer", tone: "blue", f: `=K${r}-L${r}`, v: round(x - paid, 2) };
  });

  // ---- exact numbers ----
  const z = (LOAD - DMU) / DSD, pOut = 1 - nd(LOAD, DMU, DSD), load1 = ninv(1 - RUN1, DMU, DSD);
  // Moments of the shortfall S = (D − L)+ and the cash paid out P = D − S, for the live bands (5 standard deviations
  // of an average of 100 days): E[S] = σ(φ(z) − z(1 − Φ(z))), E[S²] = σ²((1 + z²)(1 − Φ(z)) − zφ(z)), Cov(D, S) = σ²(1 − Φ(z)).
  const ES = DSD * (phi(z) - z * pOut), ES2 = DSD * DSD * ((1 + z * z) * pOut - z * phi(z)), VS = ES2 - ES * ES;
  const EP = DMU - ES, VP = DSD * DSD + VS - 2 * DSD * DSD * pOut;
  const band = (mu: number, sd: number): [number, number] => [round(mu - 5 * sd / Math.sqrt(ND), 3), round(mu + 5 * sd / Math.sqrt(ND), 3)];
  const check = `=AND(COUNT(${SR})=${ND},COUNTIFS(${SR},">0")=${ND},STDEV.S(${SR})>${DSD / 2})`;
  const out = SIMD.filter((x) => x > LOAD);
  const exMean = mean(SIMD), exProp = out.length / ND;
  const exPaid = (sum(SIMD.filter((x) => x <= LOAD)) + LOAD * out.length) / ND, exShort = (sum(out) - LOAD * out.length) / ND;

  w.say(
    `A bank's ATM at a train station is loaded with ${fmtUSD(LOAD)} in cash every morning. The total amount`,
    "customers want to withdraw from it in a day (the demand) is normally distributed with mean",
    `${fmtUSD(DMU)} and standard deviation ${fmtUSD(DSD)}. If the demand is more than ${fmtUSD(LOAD)} the ATM runs`,
    `out of cash: it pays out ${fmtUSD(LOAD)} and the rest of the demand is a shortfall.`,
    "Days are independent.",
  );
  w.skip();
  w.ask(8, "What is the probability that the ATM runs out of cash on a given day? [1]");
  const q8 = w.ans("Probability");
  w.skip();
  w.ask(9, `How much cash should the bank load each morning so that the ATM runs out on only ${round(100 * RUN1, 0)}% of days? [1]`);
  const q9 = w.ans("Cash to load ($)");
  w.skip();
  w.ask(10,
    `Use the Toolpak's Random Number Generation (Number of Variables 1, Number of Random Numbers ${ND},`,
    `Distribution Normal, Mean ${DMU}, Standard deviation ${DSD}, Random Seed blank, Output Range K${R0})`,
    `to fill the Demand column K${R0}:K${R9} of Table 1. Then fill in Cash paid out (column L) and`,
    "Shortfall (column M) for each day. According to your simulation, what are: [4]",
  );
  const q10 = {
    a: w.ans("(a) Mean demand", "the average daily demand over your 100 days"),
    b: w.ans("(b) Proportion out", "the proportion of your 100 days on which the ATM ran out"),
    c: w.ans("(c) Mean paid out", "the average cash paid out per day"),
    d: w.ans("(d) Mean shortfall", "the average shortfall per day (over all 100 days)"),
  };
  w.skip();
  w.ask(11,
    "Your answer to 10(b) is unlikely to be exactly the same as your answer to Question 8. Explain",
    `why, and say what you would expect to happen if you simulated 10,000 days instead of ${ND}. [2]`,
  );
  const q11 = w.box("Your answer");

  return {
    tab: "Simulation", title: "Simulation",
    items: [
      { kind: "lead", text: `A bank's ATM at a train station is loaded with ${fmtUSD(LOAD)} in cash every morning. The total amount customers want to withdraw from it in a day (the demand) is normally distributed with mean ${fmtUSD(DMU)} and standard deviation ${fmtUSD(DSD)}. If the demand is more than ${fmtUSD(LOAD)} the ATM runs out of cash: it pays out ${fmtUSD(LOAD)} and the rest of the demand is a shortfall. Days are independent.` },
      { kind: "q", n: 8, text: "What is the probability that the ATM runs out of cash on a given day?", points: 1 },
      { kind: "q", n: 9, text: `How much cash should the bank load each morning so that the ATM runs out on only ${round(100 * RUN1, 0)}% of days?`, points: 1 },
      { kind: "q", n: 10, text: `Use the Data Analysis Toolpak's Random Number Generation (Number of Variables 1, Number of Random Numbers ${ND}, Distribution Normal, Mean ${DMU}, Standard deviation ${DSD}, Random Seed blank, Output Range K${R0}) to fill the Demand column K${R0}:K${R9} of Table 1 with the demand on ${ND} days. Then fill in Cash paid out (column L) and Shortfall (column M) for each day. According to your simulation, what are (a) the mean daily demand, (b) the proportion of days on which the ATM ran out, (c) the mean cash paid out per day and (d) the mean shortfall per day?`, points: 4 },
      { kind: "q", n: 11, text: `Your answer to 10(b) is unlikely to be exactly the same as your answer to Question 8. Explain why, and say what you would expect to happen if you simulated 10,000 days instead of ${ND}.`, points: 2 },
    ],
    cells: c, example, widths: { ...WIDTHS, 9: 6, 10: 13, 11: 17, 12: 14 },
    questions: [
      { n: 8, points: 1, lesson: 11, title: "Probability the ATM runs out", parts: [
        part({ label: "Pr(demand > 10000)", cell: q8, tone: "blue", format: "prob", answer: pOut, formula: `=1-NORM.DIST(${LOAD},${DMU},${DSD},TRUE)`,
          explain: `It runs out when the demand is more than ${fmtUSD(LOAD)}: 1 − NORM.DIST(${LOAD}, ${DMU}, ${DSD}, TRUE) = ${r4(pOut)}.`,
          traps: [{ value: 1 - pOut, why: "That is the probability it does NOT run out: 'more than' is 1 − NORM.DIST." }] }),
      ] },
      { n: 9, points: 1, lesson: 11, title: "Cash to load: NORM.INV", parts: [
        part({ label: "Cash to load", cell: q9, tone: "blue", answer: load1, formula: `=NORM.INV(${1 - RUN1},${DMU},${DSD})`,
          explain: `Runs out on 1% of days means the load has 99% of demands below it: NORM.INV(0.99, ${DMU}, ${DSD}) = ${r2(load1)} dollars.`,
          traps: [{ value: ninv(RUN1, DMU, DSD), why: "Used 0.01: that load would run out on 99% of days. Use NORM.INV(0.99, …)." }, { value: normInv(1 - RUN1), why: "That is the Z value; NORM.INV(0.99, 8400, 1500) gives dollars." }] }),
      ] },
      { n: 10, points: 4, lesson: 11, title: "Monte Carlo: 100 days of the ATM", parts: [
        { label: "(a) Mean daily demand", cell: q10.a, tone: "blue", live: true, liveCheck: check, band: band(DMU, DSD), answer: exMean, formula: `=AVERAGE(${SR})`,
          explain: `AVERAGE of your ${ND} simulated demands: close to μ = ${DMU}, but it changes with every simulation.` },
        { label: "(b) Proportion of days it ran out", cell: q10.b, tone: "blue", live: true, liveCheck: check, band: band(pOut, Math.sqrt(pOut * (1 - pOut))), answer: exProp, formula: `=COUNTIF(${SR},">${LOAD}")/${ND}`,
          explain: `COUNTIF(demand, ">${LOAD}")/${ND} (or COUNTIF(shortfall, ">0")/${ND}): close to the exact ${r4(pOut)} of Question 8.` },
        { label: "(c) Mean cash paid out", cell: q10.c, tone: "blue", live: true, liveCheck: check, band: band(EP, Math.sqrt(VP)), answer: exPaid, formula: `=(SUMIF(${SR},"<=${LOAD}")+${LOAD}*COUNTIF(${SR},">${LOAD}"))/${ND}`,
          explain: `Cash paid out each day = MIN(demand, ${LOAD}); then AVERAGE that column (about ${Math.round(EP)} in the long run).` },
        { label: "(d) Mean shortfall", cell: q10.d, tone: "blue", live: true, liveCheck: check, band: band(ES, Math.sqrt(VS)), answer: exShort, formula: `=(SUMIF(${SR},">${LOAD}")-${LOAD}*COUNTIF(${SR},">${LOAD}"))/${ND}`,
          explain: `Shortfall each day = demand − cash paid out (0 on most days); AVERAGE over all ${ND} days, zeros included (about ${Math.round(ES)} in the long run).` },
      ] },
      { n: 11, points: 2, lesson: 11, title: "Simulation versus the exact probability", parts: [
        { label: "Why they differ, and 10,000 days", cell: q11.cell, box: q11.box, tone: "pink", formula: "",
          answer: `Question 8 is the exact probability from the normal model, ${r4(pOut)}. The proportion in 10(b) is an estimate from only ${ND} random days, so it depends on the random numbers drawn and changes every time we simulate (about ${Math.round(100 * pOut)} run-out days in ${ND}, give or take a few). With 10,000 days the simulated proportion would be much closer to ${r3(pOut)}, because averages over more trials vary less.`,
          written: [
            `Question 8 is the exact model probability (${r3(pOut)}); 10(b) is an estimate from ${ND} simulated days`,
            "The simulated proportion depends on the random numbers: it changes from one simulation to the next",
            `With 10,000 days it would get much closer to ${r3(pOut)} (more trials, less random variation)`,
          ],
          explain: "His Lesson 11 task: the simulation's sample mean is close to E[X] but changes from run to run; more trials give a better estimate." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Central Limit Theorem [10]  (Lesson 12: standard error, probabilities for x̄, Z of an average, the CLT)
// =====================================================================================================
const clt: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const se = SSD / Math.sqrt(SN), pHi = 1 - nd(S_HI, SMU, se), pAB = nd(S_B, SMU, se) - nd(S_A, SMU, se), zObs = (S_OBS - SMU) / se;
  const EX = sum(PX.map((x, i) => x * PP[i])), VX = sum(PX.map((x, i) => PP[i] * (x - EX) ** 2)), SX = Math.sqrt(VX);
  const seP = SX / Math.sqrt(PN), pP = 1 - nd(P_CUT, EX, seP);

  w.say(
    "The length of a session on a food-delivery app is not normally distributed: most sessions are short",
    `and a few are very long. The mean session length is μ = ${SMU} minutes and the standard deviation is`,
    `σ = ${SSD} minutes. The app's analytics team looks at random samples of ${SN} independent sessions.`,
  );
  w.skip();
  w.ask(12,
    "What is the standard error of the sample mean x̄, and what is the probability that the",
    `sample mean x̄ of ${SN} sessions is more than ${S_HI} minutes? [2]`,
  );
  const q12 = { se: w.ans("Standard error"), p: w.ans(`Pr(x̄ > ${S_HI})`) };
  w.skip();
  w.ask(13, `What is the probability that the sample mean of ${SN} sessions is between ${S_A} and ${S_B} minutes? [1]`);
  const q13 = w.ans(`Pr(${S_A} < x̄ < ${S_B})`);
  w.skip();
  w.ask(14, `Last Saturday the team's sample of ${SN} sessions had a mean of ${S_OBS} minutes.`, "What is the Z-score of this sample mean? [1]");
  const q14 = w.ans("Z-score");
  w.skip();
  w.ask(15,
    "Session lengths are not normally distributed. Explain why you could still use NORM.DIST in Questions 12",
    "and 13, and whether you could do the same if the team looked at samples of only 4 sessions. [2]",
  );
  const q15 = w.box("Your answer");
  w.skip();
  w.ask(16,
    `If the team looked at samples of ${SN4} sessions instead of ${SN}, the standard error of the sample`,
    "mean would… [1]",
    "A.   be 4 times as large",
    "B.   be 2 times as large",
    "C.   be half as large",
    "D.   be a quarter as large",
  );
  const q16 = w.ans("Answer", PICK);
  w.skip();
  // ---- Q17 with Table 2 beside it ----
  const t2 = w.row;
  table(c, `J${t2}`, "Table 2"); table(c, `J${t2 + 1}`, "x", "center"); table(c, `K${t2 + 1}`, "Pr(X=x)", "center");
  col(c, "J", t2 + 2, PX); col(c, "K", t2 + 2, PP);
  const RX = `J${t2 + 2}:J${t2 + 1 + PX.length}`, RP = `K${t2 + 2}:K${t2 + 1 + PP.length}`;
  w.say(
    "The number of in-app purchases X a user makes in a session is a random variable with the",
    "probability distribution in Table 2. Sessions are independent.",
  );
  w.skip();
  w.ask(17,
    `Find the expectation and the standard deviation of X. The team looks at a random sample of ${PN}`,
    `sessions. What is the probability that their mean number of purchases x̄ is more than ${P_CUT}? [3]`,
  );
  const q17 = { e: w.ans("E[X]"), s: w.ans("Std dev of X"), p: w.ans(`Pr(x̄ > ${P_CUT})`) };

  return {
    tab: "Central Limit Theorem", title: "The Central Limit Theorem",
    items: [
      { kind: "lead", text: `The length of a session on a food-delivery app is not normally distributed: most sessions are short and a few are very long. The mean session length is μ = ${SMU} minutes and the standard deviation is σ = ${SSD} minutes. The app's analytics team looks at random samples of ${SN} independent sessions.` },
      { kind: "q", n: 12, text: `What is the standard error of the sample mean x̄, and what is the probability that the sample mean x̄ of ${SN} sessions is more than ${S_HI} minutes?`, points: 2 },
      { kind: "q", n: 13, text: `What is the probability that the sample mean of ${SN} sessions is between ${S_A} and ${S_B} minutes?`, points: 1 },
      { kind: "q", n: 14, text: `Last Saturday the team's sample of ${SN} sessions had a mean of ${S_OBS} minutes. What is the Z-score of this sample mean?`, points: 1 },
      { kind: "q", n: 15, text: "Session lengths are not normally distributed. Explain why you could still use NORM.DIST in Questions 12 and 13, and whether you could do the same if the team looked at samples of only 4 sessions.", points: 2 },
      { kind: "q", n: 16, text: `If the team looked at samples of ${SN4} sessions instead of ${SN}, the standard error of the sample mean would… A. be 4 times as large. B. be 2 times as large. C. be half as large. D. be a quarter as large.`, points: 1 },
      { kind: "lead", text: `The number of in-app purchases X a user makes in a session is a random variable with the probability distribution in Table 2: ${PX.map((x, i) => `Pr(X=${x}) = ${PP[i]}`).join(", ")}. Sessions are independent.` },
      { kind: "q", n: 17, text: `Find the expectation and the standard deviation of X. The team looks at a random sample of ${PN} sessions: what is the probability that their mean number of purchases x̄ is more than ${P_CUT}?`, points: 3 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 8, 10: 11 },
    questions: [
      { n: 12, points: 2, lesson: 12, title: "Standard error and a probability for x̄", parts: [
        part({ label: "Standard error", cell: q12.se, tone: "blue", answer: se, formula: `=${SSD}/SQRT(${SN})`,
          explain: `Standard error = σ/√n = ${SSD}/√${SN} = ${r4(se)}: the standard deviation of the sample mean.`,
          traps: [{ value: SSD / SN, why: "Divided by n; the standard error is σ/√n." }, { value: SSD, why: "That is σ for one session; the sample mean varies by σ/√n." }] }),
        part({ label: `Pr(x̄ > ${S_HI})`, cell: q12.p, tone: "blue", format: "prob", answer: pHi, formula: `=1-NORM.DIST(${S_HI},${SMU},${q12.se},TRUE)`,
          explain: `By the CLT x̄ ≈ N(${SMU}, standard error ${r4(se)}): 1 − NORM.DIST(${S_HI}, ${SMU}, ${r4(se)}, TRUE) = ${r4(pHi)}.`,
          traps: [{ value: 1 - nd(S_HI, SMU, SSD), why: `Used σ = ${SSD}: the sample mean varies by the standard error σ/√n.` }, { value: 1 - pHi, why: "That is the left tail; 'more than' is 1 − NORM.DIST." }] }),
      ] },
      { n: 13, points: 1, lesson: 12, title: "x̄ between two values", parts: [
        part({ label: `Pr(${S_A} < x̄ < ${S_B})`, cell: q13, tone: "blue", format: "prob", answer: pAB, formula: `=NORM.DIST(${S_B},${SMU},${q12.se},TRUE)-NORM.DIST(${S_A},${SMU},${q12.se},TRUE)`,
          explain: `NORM.DIST(${S_B}, ${SMU}, SE, TRUE) − NORM.DIST(${S_A}, ${SMU}, SE, TRUE) with SE = ${r4(se)}: ${r4(pAB)}.`,
          traps: [{ value: nd(S_B, SMU, SSD) - nd(S_A, SMU, SSD), why: `Used σ = ${SSD}; for the sample mean use σ/√n.` }, { value: nd(S_B, SMU, se), why: `Only found Pr(x̄ < ${S_B}); subtract Pr(x̄ < ${S_A}).` }] }),
      ] },
      { n: 14, points: 1, lesson: 12, title: "Z-score of a sample mean", parts: [
        part({ label: "Z-score", cell: q14, tone: "blue", answer: zObs, formula: `=(${S_OBS}-${SMU})/${q12.se}`,
          explain: `Z = (x̄ − μ)/(σ/√n) = (${S_OBS} − ${SMU})/${r4(se)} = ${r4(zObs)}: the sample mean is ${r2(zObs)} standard errors above μ.`,
          traps: [{ value: (S_OBS - SMU) / SSD, why: "Divided by σ; the Z-score of a sample mean divides by the standard error σ/√n." }] }),
      ] },
      { n: 15, points: 2, lesson: 12, title: "Why NORM.DIST works for a skewed variable: the CLT", parts: [
        { label: "Why NORM.DIST, and samples of 4", cell: q15.cell, box: q15.box, tone: "pink", formula: "",
          answer: `The Central Limit Theorem: the sessions in a sample are independent and identical, so for a large n the sample mean is approximately normal, x̄ ≈ N(${SMU}, ${SSD}/√${SN} = ${r2(se)}), even though single session lengths are skewed. n = ${SN} is large, so NORM.DIST with the standard error is fine. With only 4 sessions the average of such a skewed variable is still skewed, not close to normal, so NORM.DIST would not give reliable answers (and it never works for a single session).`,
          written: [
            "The Central Limit Theorem: the X_i are independent and identical, so for large n the sample mean (its Z-score) is approximately normal whatever the shape of X",
            `n = ${SN} is large, so x̄ ≈ N(${SMU}, standard error ${r2(se)}) and NORM.DIST with σ/√n applies`,
            "With n = 4 the average of a right-skewed variable is not close to normal, so NORM.DIST would be unreliable",
          ],
          explain: "His CLT statement (Lesson 12): identical and independent X_i; for large n the Z-score of the sample mean is approximately N(0, 1). The X_i need not be normal." },
      ] },
      { n: 16, points: 1, lesson: 12, title: "Standard error and the sample size", parts: [
        { label: "Answer", cell: q16, tone: "pink", options: ABCD, answer: "C", formula: "\"C\"",
          explain: `σ/√n: going from n = ${SN} to ${SN4} multiplies √n by √(${SN4}/${SN}) = 2, so the standard error halves (${r2(se)} to ${r2(SSD / Math.sqrt(SN4))}). F25 Exam 2: the standard error decreases as the sample size increases.` },
      ] },
      { n: 17, points: 3, lesson: 12, title: "E[X], the standard deviation and the CLT for an average", parts: [
        part({ label: "E[X]", cell: q17.e, tone: "blue", answer: EX, tol: 1e-6, formula: `=SUMPRODUCT(${RX},${RP})`,
          explain: `E[X] = Σ x·Pr(X=x) = ${round(EX, 6)}.`,
          traps: [{ value: mean(PX), why: "The plain average of 0–3; weight each value by its probability." }] }),
        part({ label: "Std dev of X", cell: q17.s, tone: "blue", answer: SX, tol: 1e-6, formula: `=SQRT(SUMPRODUCT(${RX},${RX},${RP})-${q17.e}^2)`,
          explain: `Var[X] = Σ Pr(X=x)(x − E[X])² = ${round(VX, 6)} (a helper column of (x − E[X])² works too), so the standard deviation = √Var[X] = ${round(SX, 6)}.`,
          traps: [{ value: VX, why: "That is the variance; the standard deviation is its square root." }, { value: Math.sqrt(sum(PX.map((x, i) => x * x * PP[i]))), why: "Forgot to subtract E[X]²: Var[X] = E[X²] − E[X]²." }] }),
        part({ label: `Pr(x̄ > ${P_CUT})`, cell: q17.p, tone: "blue", format: "prob", answer: pP, formula: `=1-NORM.DIST(${P_CUT},${q17.e},${q17.s}/SQRT(${PN}),TRUE)`,
          explain: `By the CLT the average of ${PN} sessions is ≈ N(E[X], standard error σ/√${PN}) = N(${round(EX, 4)}, ${r4(seP)}): 1 − NORM.DIST(${P_CUT}, …, TRUE) = ${r4(pP)}.`,
          traps: [{ value: 1 - nd(P_CUT, EX, SX), why: `Used the standard deviation of X: the average of ${PN} sessions varies by the standard error σ/√${PN}.` }, { value: 1 - pP, why: "That is the left tail; 'more than' is 1 − NORM.DIST." }, { value: 1 - nd(P_CUT, EX, VX / Math.sqrt(PN)), why: "Used the variance instead of the standard deviation in the standard error." }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Confidence intervals [19]  (Lessons 13–15: the range for x̄, σ known, nothing known, sample variance)
// =====================================================================================================
const ci: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  // Table 3 beside the first context.
  table(c, "J3", "Table 3"); table(c, "J4", "Pod"); table(c, "K4", "Weight (g)", "center");
  col(c, "J", 5, T3.map((_, i) => i + 1)); col(c, "K", 5, T3);
  const R3 = `K5:K${4 + CN}`;

  // ---- numbers ----
  const se = CSD / Math.sqrt(CN), z95 = normInv(0.975), z90 = normInv(0.95), z99 = normInv(0.995);
  const lo20 = CMU - z95 * se, up20 = CMU + z95 * se;
  const m3 = mean(T3), lo23 = m3 - z90 * se, up23 = m3 + z90 * se, lo99 = m3 - z99 * se, up99 = m3 + z99 * se;
  const n4 = T4.length, m4 = mean(T4), v4 = varS(T4), s4 = Math.sqrt(v4), dumb4 = v4 * (n4 - 1) / n4;
  const t4 = tinv(0.975, n4 - 1), lo28 = m4 - t4 * s4 / Math.sqrt(n4), up28 = m4 + t4 * s4 / Math.sqrt(n4);
  const zlo28 = m4 - z95 * s4 / Math.sqrt(n4), zup28 = m4 + z95 * s4 / Math.sqrt(n4);

  // ---- Q18–20 (the range for x̄) ----
  w.say(
    "A machine fills coffee pods. Its manufacturer claims that the weight of coffee it puts in a pod is",
    `normally distributed with mean μ = ${CMU} g and standard deviation σ = ${CSD} g. An inspector will`,
    `weigh a random sample of ${CN} pods filled by the machine.`,
  );
  w.skip();
  w.ask(18,
    "Before the inspector takes the sample, construct an interval inside which there is a 95% chance",
    "that the inspector's sample mean will belong. [3]",
  );
  const q18 = { a: w.ans("alpha"), n: w.ans("n"), z: w.ans("Z"), se: w.ans("Standard error"), lo: w.ans("Lower limit"), up: w.ans("Upper limit") };
  w.skip();
  w.say(`Table 3 shows the weights of the ${CN} pods the inspector weighed.`);
  w.skip();
  w.ask(19, "What is the sample mean of the pods in Table 3? [1]");
  const q19 = w.ans("Sample mean");
  w.skip();
  w.ask(20,
    "Does the inspector's sample mean belong inside your interval in Question 18? Should the inspector",
    "suspect that the machine is not working as the manufacturer claims? Explain your answer. [1]",
  );
  const q20 = w.box("Your answer", 3);
  w.skip();
  // ---- Q21–23 (σ known) ----
  w.say(
    "The inspector now believes the machine's mean has drifted, but continues to trust σ = " + `${CSD} g`,
    "(the spread is a property of the machine).",
  );
  w.skip();
  w.ask(21, "Use the sample in Table 3 to construct an interval inside which there is a 90% chance the true mean", "belongs. [3]");
  const q21 = { a: w.ans("alpha"), n: w.ans("n"), z: w.ans("Z"), lo: w.ans("Lower limit"), up: w.ans("Upper limit") };
  w.skip();
  w.ask(22, "Interpret your interval in Question 21 for the coffee company. Does it prove that the true mean is", `no longer ${CMU} g? [2]`);
  const q22 = w.box("Your answer");
  w.skip();
  w.ask(23,
    "If the inspector had asked for a 99% interval instead, would it be wider or narrower than your interval",
    `in Question 21? Would it contain ${CMU} g? Explain your answer. [1]`,
  );
  const q23 = w.box("Your answer", 3);
  w.skip();
  // ---- Q24–27 (nothing known), Table 4 beside them ----
  const t4row = w.row;
  table(c, `J${t4row}`, "Table 4"); table(c, `J${t4row + 1}`, "Pod"); table(c, `K${t4row + 1}`, "Weight (g)", "center");
  col(c, "J", t4row + 2, T4.map((_, i) => i + 1)); col(c, "K", t4row + 2, T4);
  const R4 = `K${t4row + 2}:K${t4row + 1 + n4}`;
  w.say(
    "The company buys a second filling machine from a new supplier, who gives no figures at all.",
    `Table 4 shows the weights of ${n4} pods filled by the new machine. They are independent and`,
    "normally distributed, but we know neither the mean nor the standard deviation.",
  );
  w.skip();
  w.ask(24,
    "Find the sample variance of the weights in Table 4, and the \"dumb variance\" that divides the",
    "sum of squared distances from the sample mean by n instead of n − 1. [1]",
  );
  const q24 = { v: w.ans("Sample variance"), d: w.ans("Dumb variance") };
  w.skip();
  w.ask(25,
    "Which statement about the two variances in Question 24 is true? [1]",
    "A.   The dumb variance is unbiased because it divides by the sample size n",
    "B.   The sample variance is an unbiased estimator of σ²: on average it equals the true variance",
    "C.   Both are parameters of the new machine, so they do not depend on the sample",
    "D.   The sample variance is always smaller than the dumb variance",
  );
  const q25 = w.ans("Answer", PICK);
  w.skip();
  w.ask(26, "Construct a confidence interval inside which there is a 95% chance the true mean of the new", "machine belongs. [4]");
  const q26 = { a: w.ans("alpha"), n: w.ans("n"), t: w.ans("T"), s: w.ans("Sample std dev S"), m: w.ans("Sample mean"), lo: w.ans("Lower limit"), up: w.ans("Upper limit") };
  w.skip();
  w.ask(27,
    `In Question 26 why do you use T.INV with ${n4 - 1} degrees of freedom and not NORM.S.INV? What does this`,
    "do to the width of the interval? [2]",
  );
  const q27 = w.box("Your answer");

  return {
    tab: "Confidence intervals", title: "Confidence intervals",
    items: [
      { kind: "lead", text: `A machine fills coffee pods. Its manufacturer claims that the weight of coffee it puts in a pod is normally distributed with mean μ = ${CMU} g and standard deviation σ = ${CSD} g. An inspector will weigh a random sample of ${CN} pods filled by the machine.` },
      { kind: "q", n: 18, text: "Before the inspector takes the sample, construct an interval inside which there is a 95% chance that the inspector's sample mean will belong.", points: 3 },
      { kind: "lead", text: `Table 3 shows the weights of the ${CN} pods the inspector weighed.` },
      { kind: "q", n: 19, text: "What is the sample mean of the pods in Table 3?", points: 1 },
      { kind: "q", n: 20, text: "Does the inspector's sample mean belong inside your interval in Question 18? Should the inspector suspect that the machine is not working as the manufacturer claims? Explain your answer.", points: 1 },
      { kind: "lead", text: `The inspector now believes the machine's mean has drifted, but continues to trust σ = ${CSD} g (the spread is a property of the machine).` },
      { kind: "q", n: 21, text: "Use the sample in Table 3 to construct an interval inside which there is a 90% chance the true mean belongs.", points: 3 },
      { kind: "q", n: 22, text: `Interpret your interval in Question 21 for the coffee company. Does it prove that the true mean is no longer ${CMU} g?`, points: 2 },
      { kind: "q", n: 23, text: `If the inspector had asked for a 99% interval instead, would it be wider or narrower than your interval in Question 21? Would it contain ${CMU} g? Explain your answer.`, points: 1 },
      { kind: "lead", text: `The company buys a second filling machine from a new supplier, who gives no figures at all. Table 4 shows the weights of ${n4} pods filled by the new machine. They are independent and normally distributed, but we know neither the mean nor the standard deviation.` },
      { kind: "q", n: 24, text: "Find the sample variance of the weights in Table 4, and the \"dumb variance\" that divides the sum of squared distances from the sample mean by n instead of n − 1.", points: 1 },
      { kind: "q", n: 25, text: "Which statement about the two variances in Question 24 is true? A. The dumb variance is unbiased because it divides by the sample size n. B. The sample variance is an unbiased estimator of σ^{2}: on average it equals the true variance. C. Both are parameters of the new machine, so they do not depend on the sample. D. The sample variance is always smaller than the dumb variance.", points: 1 },
      { kind: "q", n: 26, text: "Construct a confidence interval inside which there is a 95% chance the true mean of the new machine belongs.", points: 4 },
      { kind: "q", n: 27, text: `In Question 26 why do you use T.INV with ${n4 - 1} degrees of freedom and not NORM.S.INV? What does this do to the width of the interval?`, points: 2 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 18, points: 3, lesson: 13, title: "Where the sample mean will land (μ and σ known)", parts: [
        part({ label: "alpha", cell: q18.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "A 95% chance: α = 0.05." }),
        part({ label: "n", cell: q18.n, tone: "pink", answer: CN, tol: 0, formula: `=${CN}`, explain: `The inspector weighs ${CN} pods.` }),
        part({ label: "Z", cell: q18.z, tone: "blue", answer: z95, formula: `=NORM.S.INV(1-${q18.a}/2)`, explain: "Z_α/2 = NORM.S.INV(1 − α/2) = NORM.S.INV(0.975) = 1.96.",
          traps: [{ value: z90, why: "Used NORM.S.INV(1 − α): split α over the two tails, 1 − α/2 = 0.975." }, { value: -z95, why: "That is NORM.S.INV(α/2); use the positive value NORM.S.INV(1 − α/2) and subtract it for the lower limit." }] }),
        part({ label: "Standard error", cell: q18.se, tone: "blue", answer: se, formula: `=${CSD}/SQRT(${q18.n})`, explain: `σ/√n = ${CSD}/√${CN} = ${round(se, 6)}.`,
          traps: [{ value: CSD / CN, why: "Divided by n; the standard error is σ/√n." }] }),
        part({ label: "Lower limit", cell: q18.lo, tone: "blue", answer: lo20, formula: `=${CMU}-${q18.z}*${q18.se}`,
          explain: `μ and σ are known, so centre on μ: ${CMU} − 1.96 × ${round(se, 5)} = ${r4(lo20)} (NORM.INV(0.025, ${CMU}, SE) gives the same).`,
          traps: [{ value: CMU - z95 * CSD, why: "Used σ instead of the standard error σ/√n." }, { value: CMU - z90 * se, why: "Used α instead of α/2 (that is a 90% range)." }, { value: m3 - z95 * se, why: "Centred on the sample mean: before the sample is taken, μ and σ are known, so centre on μ = 5.6." }] }),
        part({ label: "Upper limit", cell: q18.up, tone: "blue", answer: up20, formula: `=${CMU}+${q18.z}*${q18.se}`,
          explain: `${CMU} + 1.96 × ${round(se, 5)} = ${r4(up20)} (NORM.INV(0.975, ${CMU}, SE)).`,
          traps: [{ value: CMU + z95 * CSD, why: "Used σ instead of the standard error σ/√n." }, { value: CMU + z90 * se, why: "Used α instead of α/2 (that is a 90% range)." }] }),
      ] },
      { n: 19, points: 1, lesson: 13, title: "The sample mean", parts: [
        part({ label: "Sample mean", cell: q19, tone: "blue", answer: m3, formula: `=AVERAGE(${R3})`, explain: `AVERAGE of the ${CN} weights: x̄ = ${r4(m3)} g.` }),
      ] },
      { n: 20, points: 1, lesson: 13, title: "Outside the range: suspicious, not proof", parts: [
        { label: "Inside? Suspect the machine?", cell: q20.cell, box: q20.box, tone: "pink", formula: "",
          answer: `No: x̄ = ${r3(m3)} g is below the lower limit ${r3(lo20)} g. If the machine really had μ = ${CMU} and σ = ${CSD}, the sample mean would land outside this range only 5% of the time, so the inspector should be suspicious that the machine underfills. It is not proof: 5% of samples from a working machine also land outside.`,
          written: [
            `No: x̄ = ${r3(m3)} g is outside (below) the range ${r3(lo20)} to ${r3(up20)} g`,
            "If the claim were true this would happen only 5% of the time, so it is reasonable to suspect the machine (underfilling)",
            "It is not proof: a working machine gives a sample mean outside the range 5% of the time",
          ],
          explain: "Like his Spring 2026 Exam 3 Q2: landing outside a 95% range happens 5% of the time even when everything is right, but it makes us suspicious." },
      ] },
      { n: 21, points: 3, lesson: 14, title: "Interval for the true mean, σ known", parts: [
        part({ label: "alpha", cell: q21.a, tone: "pink", answer: 0.1, tol: 0, formula: "=0.1", explain: "A 90% chance: α = 0.1." }),
        part({ label: "n", cell: q21.n, tone: "pink", answer: CN, tol: 0, formula: `=COUNT(${R3})`, explain: `${CN} pods in Table 3.` }),
        part({ label: "Z", cell: q21.z, tone: "blue", answer: z90, formula: `=NORM.S.INV(1-${q21.a}/2)`, explain: "Z_α/2 = NORM.S.INV(1 − α/2) = NORM.S.INV(0.95) = 1.6449.",
          traps: [{ value: normInv(0.9), why: "Used NORM.S.INV(1 − α) = NORM.S.INV(0.9); a two-sided 90% interval needs 0.95." }, { value: tinv(0.95, CN - 1), why: "Used T.INV: σ is known, so use NORM.S.INV." }] }),
        part({ label: "Lower limit", cell: q21.lo, tone: "blue", answer: lo23, formula: `=${q19}-${q21.z}*${CSD}/SQRT(${q21.n})`,
          explain: `σ known but μ unknown, so centre on x̄: ${r4(m3)} − 1.6449 × ${CSD}/√${CN} = ${r4(lo23)}.`,
          traps: [{ value: CMU - z90 * se, why: `Centred on ${CMU}: the true mean is what we are estimating, so centre on the sample mean x̄.` }, { value: m3 - z90 * CSD, why: "Used σ instead of σ/√n." }, { value: m3 - tinv(0.95, CN - 1) * se, why: "Used T.INV; σ is known, so use NORM.S.INV." }, { value: m3 - normInv(0.9) * se, why: "Used NORM.S.INV(0.9); a 90% interval needs NORM.S.INV(0.95)." }] }),
        part({ label: "Upper limit", cell: q21.up, tone: "blue", answer: up23, formula: `=${q19}+${q21.z}*${CSD}/SQRT(${q21.n})`,
          explain: `${r4(m3)} + 1.6449 × ${CSD}/√${CN} = ${r4(up23)}.`,
          traps: [{ value: CMU + z90 * se, why: `Centred on ${CMU}: centre on the sample mean x̄.` }, { value: m3 + z90 * CSD, why: "Used σ instead of σ/√n." }] }),
      ] },
      { n: 22, points: 2, lesson: 14, title: "Interpreting the interval", parts: [
        { label: "What the interval means", cell: q22.cell, box: q22.box, tone: "pink", formula: "",
          answer: `We are 90% sure that the machine's true mean fill weight is between ${r3(lo23)} g and ${r3(up23)} g. The claimed ${CMU} g is above this interval, which is evidence that the machine now underfills the pods. But it is not proof: the interval misses the true mean 10% of the time, so the true mean could still be ${CMU} g.`,
          written: [
            `We are 90% sure the true mean weight is between ${r3(lo23)} and ${r3(up23)} g (it is about μ, not single pods)`,
            `${CMU} g is not inside (it is above the interval): evidence the machine underfills`,
            `Not proof: 10% of such intervals miss the true mean, so it could still be ${CMU} g`,
          ],
          explain: "His Lesson 15 notes: \"I am 90% sure the new average is in between … Beware! This isn't proof. The true average could still be 2 miles.\"" },
      ] },
      { n: 23, points: 1, lesson: 14, title: "A higher confidence level", parts: [
        { label: "99%: wider or narrower?", cell: q23.cell, box: q23.box, tone: "pink", formula: "",
          answer: `Wider: to be 99% sure we need Z = NORM.S.INV(0.995) = 2.576 instead of 1.645, so the interval becomes ${r3(lo99)} to ${r3(up99)} g. That does contain ${CMU} g, so at 99% confidence the sample is not strong enough evidence that the mean has drifted.`,
          written: [
            "Wider: Z_α/2 grows from NORM.S.INV(0.95) = 1.645 to NORM.S.INV(0.995) = 2.576",
            `The 99% interval is about ${r3(lo99)} to ${r3(up99)} g, which does contain ${CMU} g`,
          ],
          explain: "More confidence needs a wider interval (F25 Exam 2: as α decreases the distance between the two critical values increases)." },
      ] },
      { n: 24, points: 1, lesson: 15, title: "Sample variance and \"dumb variance\"", parts: [
        part({ label: "Sample variance", cell: q24.v, tone: "blue", answer: v4, tol: 1e-6, formula: `=VAR.S(${R4})`,
          explain: `VAR.S divides the sum of squared distances by n − 1 = ${n4 - 1}: S² = ${round(v4, 6)}.`,
          traps: [{ value: s4, why: "That is S (STDEV.S); the variance is its square." }, { value: dumb4, why: "VAR.P divides by n: that is the dumb variance." }] }),
        part({ label: "Dumb variance", cell: q24.d, tone: "blue", answer: dumb4, tol: 1e-6, formula: `=VAR.S(${R4})*(COUNT(${R4})-1)/COUNT(${R4})`,
          explain: `Divide by n = ${n4} instead: (n − 1)/n × S² = ${round(dumb4, 6)} (VAR.P, or the sum of squared distances divided by ${n4}).`,
          traps: [{ value: v4, why: "That is the sample variance (n − 1); the dumb variance divides by n." }] }),
      ] },
      { n: 25, points: 1, lesson: 15, title: "Biased and unbiased estimators", parts: [
        { label: "Answer", cell: q25, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "An estimate is biased if on average it is not equal to the true parameter. His Lesson 15 notes: the dumb variance is biased (on average it underestimates σ²), the sample variance is unbiased. Both are statistics: they change with the sample. Dividing by n − 1 makes the sample variance the LARGER of the two." },
      ] },
      { n: 26, points: 4, lesson: 15, title: "Interval for the true mean, nothing known", parts: [
        part({ label: "alpha", cell: q26.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "A 95% chance: α = 0.05." }),
        part({ label: "n", cell: q26.n, tone: "pink", answer: n4, tol: 0, formula: `=COUNT(${R4})`, explain: `${n4} pods in Table 4.` }),
        part({ label: "T", cell: q26.t, tone: "blue", answer: t4, formula: `=T.INV(1-${q26.a}/2,${q26.n}-1)`,
          explain: `Nothing known: T_α/2 = T.INV(1 − α/2, n − 1) = T.INV(0.975, ${n4 - 1}) = ${r4(t4)}.`,
          traps: [{ value: z95, why: "Used NORM.S.INV: σ is unknown, so use T.INV with n − 1 degrees of freedom." }, { value: tinv(0.975, n4), why: `Used n = ${n4} degrees of freedom; ν = n − 1 = ${n4 - 1}.` }, { value: tinv(0.95, n4 - 1), why: "Used 1 − α: a two-sided 95% interval needs T.INV(0.975, …)." }] }),
        part({ label: "Sample std dev S", cell: q26.s, tone: "blue", answer: s4, formula: `=STDEV.S(${R4})`, explain: `STDEV.S (divides by n − 1): S = ${r4(s4)}.`,
          traps: [{ value: Math.sqrt(dumb4), why: "STDEV.P divides by n; use STDEV.S." }, { value: v4, why: "That is the variance S²; S is its square root." }] }),
        part({ label: "Sample mean", cell: q26.m, tone: "blue", answer: m4, formula: `=AVERAGE(${R4})`, explain: `AVERAGE of the ${n4} weights: x̄ = ${r4(m4)}.` }),
        part({ label: "Lower limit", cell: q26.lo, tone: "blue", answer: lo28, formula: `=${q26.m}-(${q26.s}/SQRT(${q26.n}))*${q26.t}`,
          explain: `x̄ − (S/√n)·T_α/2 = ${r4(m4)} − (${r4(s4)}/√${n4}) × ${r4(t4)} = ${r4(lo28)}.`,
          traps: [{ value: zlo28, why: "Used NORM.S.INV(0.975) = 1.96: with σ unknown use T.INV(0.975, n − 1)." }, { value: m4 - t4 * s4, why: "Forgot to divide S by √n." }, { value: m4 - tinv(0.95, n4 - 1) * s4 / Math.sqrt(n4), why: "Used T.INV(1 − α, …); a 95% interval needs T.INV(0.975, …)." }] }),
        part({ label: "Upper limit", cell: q26.up, tone: "blue", answer: up28, formula: `=${q26.m}+(${q26.s}/SQRT(${q26.n}))*${q26.t}`,
          explain: `x̄ + (S/√n)·T_α/2 = ${r4(up28)}.`,
          traps: [{ value: zup28, why: "Used NORM.S.INV(0.975) = 1.96: with σ unknown use T.INV(0.975, n − 1)." }, { value: m4 + t4 * s4, why: "Forgot to divide S by √n." }] }),
      ] },
      { n: 27, points: 2, lesson: 15, title: "Why T.INV with n − 1 degrees of freedom", parts: [
        { label: "Why T.INV, and the width", cell: q27.cell, box: q27.box, tone: "pink", formula: "",
          answer: `We don't know σ, so we can't compute the standard error or a Z-score; we replace σ by the sample standard deviation S. Then (x̄ − μ)/(S/√n) follows the t-distribution with ν = n − 1 = ${n4 - 1} degrees of freedom, not the standard normal. The t-distribution is more spread out, so T.INV(0.975, ${n4 - 1}) = ${r3(t4)} is bigger than 1.96 and the interval is wider (${r3(lo28)} to ${r3(up28)} instead of ${r3(zlo28)} to ${r3(zup28)}), allowing for the extra uncertainty of estimating σ.`,
          written: [
            "σ is unknown, so we use S (STDEV.S) in its place: without σ there is no standard error or Z-score",
            `With S the statistic (x̄ − μ)/(S/√n) follows the t-distribution with ν = n − 1 = ${n4 - 1} degrees of freedom`,
            `The t-distribution is more spread out than N(0, 1): T.INV(0.975, ${n4 - 1}) = ${r3(t4)} > 1.96, so the interval is wider`,
            "As n grows the t-distribution approaches N(0, 1) and the difference disappears",
          ],
          explain: "His Lesson 15 notes: if you don't know σ, you don't know the standard error and you don't know the Z-score; the T-statistic follows the t-distribution with ν = n − 1." },
      ] },
    ],
  };
})();

export const GEN_1115: DPaper = {
  id: "dx:gen1115",
  title: "Practice exam: Lessons 11–15",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 11–15 (AQM Prep)",
  file: "AQM-Practice-exam-L11-15",
  minutes: 60,
  inSheet: true,
  instructions: [
    "This exam is 60 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "For the simulation, use the random number generator in the Data Analysis Toolpak.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [normal, sim, clt, ci],
};
