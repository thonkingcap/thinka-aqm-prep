// Practice exam on Lessons 10–12 (30 minutes, 21 points), in the in-worksheet format of the pilot (gen1618.ts):
// no Word paper, every question is written in the workbook itself (question number in column B, its text in
// column C, the answer cells right under it with a label to their left, data tables on the right headed "Table k").
//   Continuous random variables [4]  1 the height of a piecewise density (L10)  2 a right-tail triangle (L10)
//                                    3 an area spanning the rectangle and the triangle (L10)
//                                    4 Pr(X = 4) is 0, p(4) is a height (L10, written)
//   The normal distribution [9]      5 NORM.DIST left tail (L10)  6 between (L10)  7 NORM.INV for a top 12% (L10)
//                                    8 Z-score, exact share within 2σ, the empirical rule (L10, part written)
//                                    9 all of five, at least one of five (L11)  10 the independence assumption (L11, written)
//   Central Limit Theorem [8]        11 standard error σ/√n (L12)  12 NORM.DIST and NORM.INV for x̄ (L12)
//                                    13 x̄ of raw claims and how unusual it is (L12, part written)
//                                    14 the CLT in words; why not for one claim (L12, written)
// About 15 points of Excel work and 6 of written explanation. The Monte Carlo part of Lesson 11 is left out (a
// live simulation needs final2's pattern; Lesson 11 is covered by its normal-and-independence half).
// New scenarios (warehouse order picking, hotel booking lead times, insurance claim sizes); the claims are fixed by
// a mulberry32 seed and every answer is computed here from the data.
// The professor's conventions: NORM.DIST(x, μ, σ, TRUE) is the left tail, right tail = 1 − NORM.DIST, NORM.INV takes
// the probability to the LEFT; for a sample mean the standard deviation is the standard error σ/√n.
import { qn, table, label, text, hint, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";
import { normCdf, normInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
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
const usd = (x: number) => `$${x.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 })}`;
const nd = (x: number, m: number, s: number) => normCdf((x - m) / s);
const npdf = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));
const ninv = (p: number, m: number, s: number) => m + s * normInv(p);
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
// Warehouse picking time X (minutes): sample space A..B, density flat at height h from A to M, then a straight
// line down to p(B) = 0. Area h(M − A) + ½h(B − M) = 1.
const A = 2, M = 6, B = 12;
const H = 1 / ((M - A) + 0.5 * (B - M));
const PT = 10;          // Q2: Pr(X > 10)
const L3 = 5, U3 = 8;   // Q3: Pr(5 < X < 8), across the corner at x = 6
// Hotel booking lead times (days), normal.
const LMU = 46, LSD = 14;
const LCUT = 25, LLO = 30, LHI = 60, TOP = 0.12, K = 2, NB = 5; // NB is written "five" in the question text
// Insurance claim sizes ($): the long-run mean and standard deviation; the claims are right-skewed.
const CMU = 3800, CSD = 2400, CN = 36, CCUT = 4300, CQ = 0.95;
// Table 2: this month's 36 claims, right-skewed (lognormal), with a mean high enough that a mean of 36 claims this
// large would be unusual if μ were still $3,800 (probability between 1.5% and 5%).
const CLAIMS = (() => {
  const rng = mulberry32(202610120);
  const s = Math.sqrt(Math.log(1 + 0.6 ** 2)), mu = Math.log(4550) - s * s / 2;
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: CN }, () => Math.round(Math.exp(mu + s * gauss(rng))));
    if (xs.some((x) => x < 400 || x > 16000)) continue;
    const m = mean(xs), p = 1 - nd(m, CMU, CSD / Math.sqrt(CN));
    const med = (sorted(xs)[CN / 2 - 1] + sorted(xs)[CN / 2]) / 2;
    if (p < 0.015 || p > 0.05) continue;
    if (m - med < 400 || Math.max(...xs) < 9000) continue; // visibly right-skewed
    return xs;
  }
  throw new Error("gen1012: no claims data");
})();

// =====================================================================================================
// 1. Continuous random variables [4]  (Lesson 10: a piecewise density, probabilities as areas)
// =====================================================================================================
const cont: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const p2 = 0.5 * (B - PT) * (H * (B - PT) / (B - M));
  const p3 = (M - L3) * H + 0.5 * (H + H * (B - U3) / (B - M)) * (U3 - M);

  w.say(
    "A warehouse times how long its staff take to pick an online order. The picking time X, in minutes,",
    `is a continuous random variable whose sample space is all numbers from ${A} to ${B}. Its density p(x) is flat`,
    `(constant) from x = ${A} to x = ${M}, and then a straight line down from that height at x = ${M} to p(${B}) = 0.`,
    "Sketch the graph first: it is a rectangle and a triangle. Give your answers as Excel formulas.",
  );
  w.skip();
  w.ask(1, `What is p(${A}), the height of the flat part of the density? [1]`);
  const q1 = w.ans(`p(${A})`);
  w.skip();
  w.ask(2, `What is the probability that an order takes more than ${PT} minutes to pick? [1]`);
  const q2 = w.ans(`Pr(X > ${PT})`);
  w.skip();
  w.ask(3, `What is the probability that an order takes between ${L3} and ${U3} minutes to pick? [1]`);
  const q3 = w.ans(`Pr(${L3} < X < ${U3})`);
  w.skip();
  w.ask(4,
    "A supervisor says that the probability that an order takes exactly 4 minutes to pick is p(4),",
    "which is your answer to Question 1. Is the supervisor right? Explain your answer. [1]",
  );
  const q4 = w.box("Your answer", 3);

  return {
    tab: "Continuous random variables", title: "Continuous random variables",
    items: [
      { kind: "lead", text: `A warehouse times how long its staff take to pick an online order. The picking time X, in minutes, is a continuous random variable whose sample space is all numbers from ${A} to ${B}. Its density p(x) is flat (constant) from x = ${A} to x = ${M}, and then a straight line down from that height at x = ${M} to p(${B}) = 0.` },
      { kind: "q", n: 1, text: `What is p(${A}), the height of the flat part of the density?`, points: 1 },
      { kind: "q", n: 2, text: `What is the probability that an order takes more than ${PT} minutes to pick?`, points: 1 },
      { kind: "q", n: 3, text: `What is the probability that an order takes between ${L3} and ${U3} minutes to pick?`, points: 1 },
      { kind: "q", n: 4, text: "A supervisor says that the probability that an order takes exactly 4 minutes to pick is p(4), which is your answer to Question 1. Is the supervisor right? Explain your answer.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 1, lesson: 10, title: "The height of a piecewise density", parts: [
        part({ label: `p(${A})`, cell: q1, tone: "blue", answer: H, tol: 1e-6, formula: `=1/((${M}-${A})+0.5*(${B}-${M}))`,
          explain: `The total area is 1: rectangle p(${A})·(${M} − ${A}) plus triangle ½·(${B} − ${M})·p(${A}), so p(${A}) = 1/${(M - A) + 0.5 * (B - M)} = ${r4(H)}.`,
          traps: [{ value: 1 / (B - A), why: "Treated X as uniform over 2 to 12; only the first part is flat." }, { value: 1 / (M - A), why: "Made the rectangle alone have area 1; the triangle's area counts too." }, { value: 2 / (B - A), why: "Treated the whole graph as one triangle." }] }),
      ] },
      { n: 2, points: 1, lesson: 10, title: "A right-tail triangle", parts: [
        part({ label: `Pr(X > ${PT})`, cell: q2, tone: "blue", format: "prob", answer: p2, tol: 1e-5, formula: `=0.5*(${B}-${PT})*(${q1}*(${B}-${PT})/(${B}-${M}))`,
          explain: `A triangle from ${PT} to ${B}: its height at ${PT} is p(${A})·(${B} − ${PT})/(${B} − ${M}) (the line falls evenly from p(${A}) at ${M} to 0 at ${B}), so ½ × ${B - PT} × ${r4(H * (B - PT) / (B - M))} = ${r4(p2)}.`,
          traps: [{ value: 0.5 * (B - PT) * H, why: "Used the full height p(2) at x = 10; the line has already fallen to a third of it." }, { value: (B - PT) * H, why: "Treated the tail as a rectangle; it is a triangle." }, { value: 1 - p2, why: "That is Pr(X < 10)." }] }),
      ] },
      { n: 3, points: 1, lesson: 10, title: "An area across the corner", parts: [
        part({ label: `Pr(${L3} < X < ${U3})`, cell: q3, tone: "blue", format: "prob", answer: p3, tol: 1e-5, formula: `=(${M}-${L3})*${q1}+0.5*(${q1}+${q1}*(${B}-${U3})/(${B}-${M}))*(${U3}-${M})`,
          explain: `Split at ${M}: rectangle ${L3}–${M} = 1 × p(${A}), plus the trapezium ${M}–${U3} with heights p(${A}) and p(${A})·${B - U3}/${B - M}: total ${r4(p3)} (or 1 − Pr(X < ${L3}) − Pr(X > ${U3})).`,
          traps: [{ value: (U3 - L3) * H, why: "Treated 5 to 8 as all flat; after x = 6 the density falls." }, { value: (M - L3) * H, why: "Only counted the flat part from 5 to 6." }, { value: (M - L3) * H + 0.5 * (U3 - M) * H, why: "Counted 6 to 8 as a triangle; it is a trapezium (the line doesn't reach 0 until 12)." }] }),
      ] },
      { n: 4, points: 1, lesson: 10, title: "A density is not a probability", parts: [
        { label: "Is the supervisor right", cell: q4.cell, box: q4.box, tone: "pink", formula: "",
          answer: `No. X is continuous, so probabilities are areas under p(x), and the area above the single point x = 4 has no width, so Pr(X = 4) = 0. p(4) = ${r4(H)} is the height of the density, not a probability; for example Pr(3.5 < X < 4.5) = 1 × ${r4(H)} = ${r4(H)} is the area over an interval of width 1.`,
          written: [
            "No: X is continuous, so Pr(X = 4) = 0",
            "Probabilities are areas under p(x); a single point (a line) has no width, so its area is 0",
            `p(4) = ${r4(H)} is a height of the density, not a probability (it only gives probabilities through areas, e.g. Pr(3.5 < X < 4.5) = ${r4(H)})`,
          ],
          explain: "His Lesson 10 definition: for a continuous random variable the probability of an event is the area under the density; any single exact value has probability 0." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. The normal distribution [9]  (Lessons 10–11: NORM.DIST, NORM.INV, Z-scores, the empirical rule, independence)
// =====================================================================================================
const norm: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  table(c, "J3", "Table 1"); table(c, "J4", "μ (days)", "center"); table(c, "K4", "σ (days)", "center");
  col(c, "J", 5, [LMU]); col(c, "K", 5, [LSD]);
  const MU = "J5", SD = "K5";
  const lo2 = LMU - K * LSD, hi2 = LMU + K * LSD;

  const pCut = nd(LCUT, LMU, LSD), pBetween = nd(LHI, LMU, LSD) - nd(LLO, LMU, LSD);
  const xTop = ninv(1 - TOP, LMU, LSD), zHi = (hi2 - LMU) / LSD, pWithin = nd(hi2, LMU, LSD) - nd(lo2, LMU, LSD);
  const pAll = (1 - pCut) ** NB, pHi = nd(LHI, LMU, LSD), pOne = 1 - pHi ** NB;

  w.say(
    "A hotel records the lead time X of each booking: the number of days between the day a room",
    `is booked and the day the guest arrives. X is normally distributed with mean μ = ${LMU} days`,
    `and standard deviation σ = ${LSD} days (Table 1). Give your answers as Excel formulas.`,
  );
  w.skip();
  w.ask(5, `What is the probability that a booking is made less than ${LCUT} days ahead? [1]`);
  const q5 = w.ans(`Pr(X < ${LCUT})`);
  w.skip();
  w.ask(6, `What is the probability that a booking is made between ${LLO} and ${LHI} days ahead? [1]`);
  const q6 = w.ans(`Pr(${LLO} < X < ${LHI})`);
  w.skip();
  w.ask(7,
    `The hotel gives an early-booking discount to the ${Math.round(TOP * 100)}% of bookings made furthest ahead.`,
    "What is the shortest lead time, in days, that gets the discount? Do not round. [1]",
  );
  const q7 = w.ans("Days ahead");
  w.skip();
  w.ask(8,
    `The revenue manager says that about 95% of bookings are made between ${lo2} and ${hi2} days ahead.`,
    `(a) Find the Z-score of a booking made ${hi2} days ahead. (b) Find the exact probability that a booking`,
    `is made between ${lo2} and ${hi2} days ahead. (c) Is the manager right? Explain using (a) and (b). [3]`,
  );
  const q8 = { z: w.ans(`(a) Z-score of ${hi2}`), p: w.ans(`(b) Pr(${lo2} < X < ${hi2})`), e: w.box("(c) Your answer", 3) };
  w.skip();
  w.ask(9,
    "Five bookings are chosen at random, independently of each other. What is the probability that",
    `(a) all five were made at least ${LCUT} days ahead, (b) at least one was made more than ${LHI} days ahead? [2]`,
  );
  const q9 = { a: w.ans(`(a) All ${NB} ≥ ${LCUT} days`), b: w.ans(`(b) One or more > ${LHI}`) };
  w.skip();
  w.ask(10,
    "Your answers to Question 9 multiply probabilities together. What must be true of the five bookings",
    "for this to be right? Give one reason why it might not hold for bookings at a hotel. [1]",
  );
  const q10 = w.box("Your answer", 3);

  return {
    tab: "The normal distribution", title: "The normal distribution",
    items: [
      { kind: "lead", text: `A hotel records the lead time X of each booking: the number of days between the day a room is booked and the day the guest arrives. X is normally distributed with mean μ = ${LMU} days and standard deviation σ = ${LSD} days (Table 1).` },
      { kind: "q", n: 5, text: `What is the probability that a booking is made less than ${LCUT} days ahead?`, points: 1 },
      { kind: "q", n: 6, text: `What is the probability that a booking is made between ${LLO} and ${LHI} days ahead?`, points: 1 },
      { kind: "q", n: 7, text: `The hotel gives an early-booking discount to the ${Math.round(TOP * 100)}% of bookings made furthest ahead. What is the shortest lead time, in days, that gets the discount? Do not round.`, points: 1 },
      { kind: "q", n: 8, text: `The revenue manager says that about 95% of bookings are made between ${lo2} and ${hi2} days ahead. (a) Find the Z-score of a booking made ${hi2} days ahead. (b) Find the exact probability that a booking is made between ${lo2} and ${hi2} days ahead. (c) Is the manager right? Explain using (a) and (b).`, points: 3 },
      { kind: "q", n: 9, text: `Five bookings are chosen at random, independently of each other. What is the probability that (a) all five were made at least ${LCUT} days ahead, (b) at least one was made more than ${LHI} days ahead?`, points: 2 },
      { kind: "q", n: 10, text: "Your answers to Question 9 multiply probabilities together. What must be true of the five bookings for this to be right? Give one reason why it might not hold for bookings at a hotel.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 5, points: 1, lesson: 10, title: "NORM.DIST: less than", parts: [
        part({ label: `Pr(X < ${LCUT})`, cell: q5, tone: "blue", format: "prob", answer: pCut, formula: `=NORM.DIST(${LCUT},${MU},${SD},TRUE)`,
          explain: `NORM.DIST(x, μ, σ, TRUE) is the probability of being below x: NORM.DIST(${LCUT}, ${LMU}, ${LSD}, TRUE) = ${r4(pCut)}.`,
          traps: [{ value: 1 - pCut, why: "That is Pr(X > 25); 'less than' is NORM.DIST itself." }, { value: npdf(LCUT, LMU, LSD), why: "Used FALSE: that is the height of the bell curve, not a probability." }] }),
      ] },
      { n: 6, points: 1, lesson: 10, title: "NORM.DIST: between", parts: [
        part({ label: `Pr(${LLO} < X < ${LHI})`, cell: q6, tone: "blue", format: "prob", answer: pBetween, formula: `=NORM.DIST(${LHI},${MU},${SD},TRUE)-NORM.DIST(${LLO},${MU},${SD},TRUE)`,
          explain: `Area below ${LHI} minus area below ${LLO}: ${r4(nd(LHI, LMU, LSD))} − ${r4(nd(LLO, LMU, LSD))} = ${r4(pBetween)}.`,
          traps: [{ value: nd(LHI, LMU, LSD), why: "Only found Pr(X < 60)." }, { value: 1 - pBetween, why: "That is the probability of being outside 30 to 60." }, { value: nd(LHI, LMU, LSD) + nd(LLO, LMU, LSD), why: "Added the two NORM.DIST values; subtract them." }] }),
      ] },
      { n: 7, points: 1, lesson: 10, title: "NORM.INV for the top 12%", parts: [
        part({ label: "Days ahead", cell: q7, tone: "blue", answer: xTop, formula: `=NORM.INV(1-${TOP},${MU},${SD})`,
          explain: `The top ${Math.round(TOP * 100)}% starts where ${Math.round((1 - TOP) * 100)}% of lead times are below: NORM.INV(${1 - TOP}, ${LMU}, ${LSD}) = ${r4(xTop)} days.`,
          traps: [{ value: ninv(TOP, LMU, LSD), why: "Used NORM.INV(0.12, …): NORM.INV takes the probability to the LEFT, so use 1 − 0.12." }, { value: normInv(1 - TOP), why: "Used NORM.S.INV: that is a Z-score; put in μ and σ (or μ + Z·σ)." }] }),
      ] },
      { n: 8, points: 3, lesson: 10, title: "Z-scores and the empirical rule", parts: [
        part({ label: `(a) Z-score of ${hi2}`, cell: q8.z, tone: "blue", answer: zHi, tol: 1e-6, formula: `=(${hi2}-${MU})/${SD}`,
          explain: `Z = (x − μ)/σ = (${hi2} − ${LMU})/${LSD} = ${zHi}: ${hi2} days is ${zHi} standard deviations above the mean (STANDARDIZE gives the same).`,
          traps: [{ value: hi2 - LMU, why: "Forgot to divide by σ." }, { value: nd(hi2, LMU, LSD), why: "That is NORM.DIST, a probability; the Z-score is (x − μ)/σ." }] }),
        part({ label: `(b) Pr(${lo2} < X < ${hi2})`, cell: q8.p, tone: "blue", format: "prob", answer: pWithin, formula: `=NORM.DIST(${hi2},${MU},${SD},TRUE)-NORM.DIST(${lo2},${MU},${SD},TRUE)`,
          explain: `NORM.DIST(${hi2}) − NORM.DIST(${lo2}) = ${r4(pWithin)} (the same as NORM.S.DIST(2,TRUE) − NORM.S.DIST(−2,TRUE)).`,
          traps: [{ value: 0.95, why: "Typed the empirical rule's 95%; the question asks for the exact value." }, { value: nd(hi2, LMU, LSD), why: "Only found Pr(X < 74)." }] }),
        { label: "(c) Is the manager right", cell: q8.e.cell, box: q8.e.box, tone: "pink", formula: "",
          answer: `Yes, approximately. ${lo2} and ${hi2} are ${K} standard deviations below and above the mean (Z = −${K} and Z = ${K}), and the empirical rule says about 95% of a normal distribution lies within 2 standard deviations of its mean. The exact value is ${r4(pWithin)}, about ${pct(pWithin)}.`,
          written: [
            `${lo2} and ${hi2} are μ ∓ 2σ: Z-scores −2 and +2`,
            "Empirical rule: about 95% of a normal distribution lies within 2 standard deviations of the mean (68% within 1, 99.7% within 3)",
            `The exact probability is ${r4(pWithin)} (${pct(pWithin)}), so the manager is right (approximately)`,
          ],
          explain: "The empirical rule is the rounded version of the exact normal areas within 1, 2 and 3 standard deviations." },
      ] },
      { n: 9, points: 2, lesson: 11, title: "All of five and at least one", parts: [
        part({ label: `(a) All ${NB} ≥ ${LCUT} days`, cell: q9.a, tone: "blue", format: "prob", answer: pAll, formula: `=(1-${q5})^${NB}`,
          explain: `Each booking is at least ${LCUT} days ahead with probability 1 − ${r4(pCut)} = ${r4(1 - pCut)}; independent, so multiply ${NB} times: ${r4(1 - pCut)}^${NB} = ${r4(pAll)}.`,
          traps: [{ value: 1 - pCut, why: "That is one booking; for all five raise it to the power 5." }, { value: 1 - pCut ** NB, why: "That is 1 − Pr(all five under 25 days)." }, { value: pCut ** NB, why: "That is all five under 25 days." }] }),
        part({ label: `(b) One or more > ${LHI}`, cell: q9.b, tone: "blue", format: "prob", answer: pOne, formula: `=1-NORM.DIST(${LHI},${MU},${SD},TRUE)^${NB}`,
          explain: `'At least one over ${LHI}' is the opposite of 'all ${NB} at most ${LHI}': 1 − NORM.DIST(${LHI}, ${LMU}, ${LSD}, TRUE)^${NB} = 1 − ${r4(pHi)}^${NB} = ${r4(pOne)}.`,
          traps: [{ value: Math.min(1, NB * (1 - pHi)), why: "Multiplied by 5; use 1 − Pr(none over 60)." }, { value: (1 - pHi) ** NB, why: "That is all five over 60 days." }, { value: 1 - pHi, why: "That is for one booking." }, { value: pHi ** NB, why: "That is all five at most 60 days: take 1 minus it." }] }),
      ] },
      { n: 10, points: 1, lesson: 11, title: "When can you multiply?", parts: [
        { label: "Independence", cell: q10.cell, box: q10.box, tone: "pink", formula: "",
          answer: `The five lead times must be independent: knowing one booking's lead time tells you nothing about another's, and only then is Pr(all five) the product of the five probabilities. At a hotel this can fail when bookings are linked, for example several rooms booked on the same day for one wedding or conference, which all have nearly the same lead time.`,
          written: [
            "The bookings must be independent (one booking's lead time tells nothing about another's)",
            "Only for independent events is Pr(all five) the product of the probabilities (Pr(A and B) = Pr(A)Pr(B))",
            "A realistic reason it fails: linked bookings, e.g. a group, wedding or conference booking several rooms at once, so their lead times are the same",
          ],
          explain: "His definition of independence: Pr(A and B) = Pr(A)Pr(B). Multiplying is only valid when it holds." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Central Limit Theorem [8]  (Lesson 12: standard error σ/√n, NORM.DIST and NORM.INV for x̄, the CLT in words)
// =====================================================================================================
const clt: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R0 = 5, R9 = R0 + CN - 1, RC = `K${R0}:K${R9}`;
  table(c, "J3", "Table 2"); table(c, "J4", "Claim"); table(c, "K4", "Claim size ($)");
  col(c, "J", R0, CLAIMS.map((_, i) => i + 1)); col(c, "K", R0, CLAIMS);

  const se = CSD / Math.sqrt(CN);
  const pMore = 1 - nd(CCUT, CMU, se), xq = ninv(CQ, CMU, se);
  const xbar = mean(CLAIMS), pX = 1 - nd(xbar, CMU, se);
  const pNeg = nd(0, CMU, CSD);

  w.say(
    `An insurer's records show that its home-contents claims have mean size μ = ${usd(CMU)} and standard`,
    `deviation σ = ${usd(CSD)}. Claim sizes are strongly right-skewed: most claims are a few thousand`,
    "dollars, but a few are very large. Treat a sample of claims as independent, identical",
    "random variables.",
  );
  w.skip();
  w.ask(11, `What is the standard error of the mean of a random sample of ${CN} claims? [1]`);
  const q11 = w.ans("Standard error");
  w.skip();
  w.ask(12,
    `Use μ = ${usd(CMU)} and σ = ${usd(CSD)}, and let x̄ be the mean of a random sample of ${CN} claims.`,
    `(a) What is the probability that x̄ is more than ${usd(CCUT)}? (b) Below what value does x̄ fall`,
    `with probability ${CQ}? [2]`,
  );
  const q12 = { a: w.ans(`(a) Pr(x̄ > ${CCUT})`), b: w.ans("(b) Value ($)") };
  w.skip();
  w.ask(13,
    `Table 2 shows the sizes of ${CN} claims made this month. (a) Find their sample mean.`,
    `(b) If μ and σ are still ${usd(CMU)} and ${usd(CSD)}, what is the probability that the mean of ${CN}`,
    "claims is at least as large as this month's? (c) What does (b) suggest to the insurer? [3]",
  );
  const q13 = { m: w.ans("(a) Sample mean"), p: w.ans("(b) Probability"), e: w.box("(c) Your answer", 3) };
  w.skip();
  w.ask(14,
    "(a) Claim sizes are far from normally distributed. Why could you still use NORM.DIST in",
    `Questions 12 and 13? (b) Would =1-NORM.DIST(${CCUT},${CMU},${CSD},TRUE) give the probability that`,
    `a single claim is more than ${usd(CCUT)}? Explain your answer. [2]`,
  );
  const q14a = w.box("(a) Your answer", 3);
  w.skip();
  const q14b = w.box("(b) Your answer", 3);

  return {
    tab: "Central Limit Theorem", title: "The Central Limit Theorem",
    items: [
      { kind: "lead", text: `An insurer's records show that its home-contents claims have mean size μ = ${usd(CMU)} and standard deviation σ = ${usd(CSD)}. Claim sizes are strongly right-skewed: most claims are a few thousand dollars, but a few are very large. Treat a sample of claims as independent, identical random variables.` },
      { kind: "q", n: 11, text: `What is the standard error of the mean of a random sample of ${CN} claims?`, points: 1 },
      { kind: "q", n: 12, text: `Use μ = ${usd(CMU)} and σ = ${usd(CSD)}, and let x̄ be the mean of a random sample of ${CN} claims. (a) What is the probability that x̄ is more than ${usd(CCUT)}? (b) Below what value does x̄ fall with probability ${CQ}?`, points: 2 },
      { kind: "q", n: 13, text: `Table 2 shows the sizes of ${CN} claims made this month. (a) Find their sample mean. (b) If μ and σ are still ${usd(CMU)} and ${usd(CSD)}, what is the probability that the mean of ${CN} claims is at least as large as this month's? (c) What does (b) suggest to the insurer?`, points: 3 },
      { kind: "q", n: 14, text: `(a) Claim sizes are far from normally distributed. Why could you still use NORM.DIST in Questions 12 and 13? (b) Would =1-NORM.DIST(${CCUT},${CMU},${CSD},TRUE) give the probability that a single claim is more than ${usd(CCUT)}? Explain your answer.`, points: 2 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 11, points: 1, lesson: 12, title: "The standard error σ/√n", parts: [
        part({ label: "Standard error", cell: q11, tone: "blue", answer: se, formula: `=${CSD}/SQRT(${CN})`,
          explain: `Standard error = σ/√n = ${CSD}/√${CN} = ${se}: the standard deviation of the sample mean x̄.`,
          traps: [{ value: CSD / CN, why: "Divided by n; the standard error is σ/√n." }, { value: CSD, why: "That is σ, the spread of one claim; the mean of 36 is less spread out." }, { value: CSD * CSD / CN, why: "That is σ²/n, the variance of x̄; take its square root." }] }),
      ] },
      { n: 12, points: 2, lesson: 12, title: "NORM.DIST and NORM.INV for the sample mean", parts: [
        part({ label: `(a) Pr(x̄ > ${CCUT})`, cell: q12.a, tone: "blue", format: "prob", answer: pMore, formula: `=1-NORM.DIST(${CCUT},${CMU},${q11},TRUE)`,
          explain: `x̄ is approximately N(μ, standard error) = N(${CMU}, ${se}): 1 − NORM.DIST(${CCUT}, ${CMU}, ${se}, TRUE) = ${r4(pMore)}.`,
          traps: [{ value: 1 - nd(CCUT, CMU, CSD), why: "Used σ = 2400: the mean of 36 claims has standard deviation σ/√n." }, { value: 1 - pMore, why: "Forgot the 1 −: NORM.DIST is the probability of less than." }, { value: 1 - nd(CCUT, CMU, CSD / CN), why: "Used σ/n instead of σ/√n." }] }),
        part({ label: "(b) Value ($)", cell: q12.b, tone: "blue", answer: xq, formula: `=NORM.INV(${CQ},${CMU},${q11})`,
          explain: `NORM.INV(probability to the left, mean, std_dev) with the standard error: NORM.INV(${CQ}, ${CMU}, ${se}) = ${r2(xq)}.`,
          traps: [{ value: ninv(CQ, CMU, CSD), why: "Used σ instead of the standard error." }, { value: ninv(1 - CQ, CMU, se), why: "Put in 1 − 0.95: NORM.INV wants the probability to the left." }] }),
      ] },
      { n: 13, points: 3, lesson: 12, title: "How unusual is this month's mean claim?", parts: [
        part({ label: "(a) Sample mean", cell: q13.m, tone: "blue", answer: xbar, formula: `=AVERAGE(${RC})`,
          explain: `AVERAGE of the ${CN} claims in Table 2: x̄ = ${r2(xbar)}.`,
          traps: [{ value: (sorted(CLAIMS)[CN / 2 - 1] + sorted(CLAIMS)[CN / 2]) / 2, why: "That is the median; the sample mean is AVERAGE." }] }),
        part({ label: "(b) Probability", cell: q13.p, tone: "blue", format: "prob", answer: pX, formula: `=1-NORM.DIST(${q13.m},${CMU},${q11},TRUE)`,
          explain: `If μ = ${CMU}, x̄ ~ N(${CMU}, ${se}) approximately: Pr(x̄ ≥ ${r2(xbar)}) = 1 − NORM.DIST(${r2(xbar)}, ${CMU}, ${se}, TRUE) = ${r4(pX)}.`,
          traps: [{ value: 1 - nd(xbar, CMU, CSD), why: "Used σ = 2400: for a mean of 36 claims use the standard error." }, { value: 1 - pX, why: "That is the probability of a smaller mean; 'at least as large' is 1 − NORM.DIST." }] }),
        { label: "(c) What it suggests", cell: q13.e.cell, box: q13.e.box, tone: "pink", formula: "",
          answer: `If the mean claim size were still ${usd(CMU)}, a mean of ${CN} claims as large as this month's ${usd(r2(xbar))} would happen only about ${pct(pX)} of the time. That is unusual, so it suggests the mean claim size has gone up (or this month was exceptional), and the insurer should look into it; it does not prove the mean has changed.`,
          written: [
            `Assuming μ = ${usd(CMU)} and σ = ${usd(CSD)}, a mean of ${CN} claims at least ${usd(r2(xbar))} has probability only about ${round(pX, 3)} (${pct(pX)})`,
            "That is unusual (under 5%), so this month's claims are larger than the records would lead you to expect",
            `It suggests the true mean claim size may have risen above ${usd(CMU)}, though a small probability is evidence, not proof`,
          ],
          explain: "A small probability for the observed mean, under the old μ, is evidence against the old μ (the idea behind the hypothesis tests of Lesson 16)." },
      ] },
      { n: 14, points: 2, lesson: 12, title: "The CLT in words", parts: [
        { label: "(a) Why NORM.DIST for x̄", cell: q14a.cell, box: q14a.box, tone: "pink", formula: "",
          answer: `By the Central Limit Theorem: if the ${CN} claims are independent and identical random variables with mean μ and standard deviation σ, then for large n the sample mean is approximately normal with mean μ = ${CMU} and standard deviation σ/√n = ${se} (its Z-score is approximately N(0,1)), whatever the shape of a single claim. n = ${CN} is large enough for this.`,
          written: [
            "The Central Limit Theorem: for large n the sample mean (its Z-score) is approximately normal, even though single claims are not",
            `x̄ is approximately N(μ, σ/√n) = N(${CMU}, ${se}), so NORM.DIST uses the standard error`,
            `It needs the claims to be independent and identical; n = ${CN} is large`,
          ],
          explain: "His statement: let X₁, …, Xₙ be identical and independent random variables with mean μ and standard deviation σ; for large n the Z-score of the sample mean is approximately N(0, 1)." },
        { label: "(b) A single claim", cell: q14b.cell, box: q14b.box, tone: "pink", formula: "",
          answer: `No. The CLT is about the mean of many claims, not one claim. A single claim is strongly right-skewed, not normal, so NORM.DIST with σ = ${CSD} gives the wrong probability; for example it would give Pr(claim < 0) = ${r4(pNeg)}, but a claim can't be negative. You would need the actual distribution of claim sizes (or the data) instead.`,
          written: [
            "No: a single claim is right-skewed, not normally distributed",
            "The CLT only makes averages of many claims approximately normal, not single values",
            `The normal model gives nonsense for one claim, e.g. Pr(claim < 0) = NORM.DIST(0, ${CMU}, ${CSD}, TRUE) ≈ ${round(pNeg, 3)}, though claims can't be negative`,
          ],
          explain: "NORM.DIST for one value needs that value to be normal; the CLT only rescues sample means." },
      ] },
    ],
  };
})();

export const GEN_1012: DPaper = {
  id: "dx:gen1012",
  title: "Practice exam: Lessons 10–12",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 10–12 (AQM Prep)",
  file: "AQM-Practice-exam-L10-12",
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
  sections: [cont, norm, clt],
};
