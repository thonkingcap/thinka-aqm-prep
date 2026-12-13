// Practice exam on Lessons 11–23 (120 minutes, 90 points): a full final-length paper in the in-worksheet format of
// the pilot (gen1618.ts): every question is written in the workbook (number in column B, text in column C, answer
// cells under it with a label to their left, written answers in merged pink boxes over D:I, tables on the right
// headed "Table k"). No Lesson 19 (there was none). Regression (Lessons 20–23) carries about a third of the points.
//   Normal distribution [16]   1 NORM.DIST/NORM.INV, independence (L11)  2 standard error, Pr(X̄ > 33) (L12)
//                              3 must the two probabilities agree? (L12, written)  4 E[Y], SD[Y] (L11)
//                              5 a simulated sample: mean, proportion (L11)  6 why x̄ ≠ E[Y] (L12, written)
//                              7 the CLT for a day's average (L12)  8 CLT conditions (L12, multiple choice)
//   Confidence intervals [13]  9 the 1 − α range for x̄ (L13)  10 outside the range? (L13, written)
//                              11 Z interval, σ known (L14)  12 interpret it (L14, written)  13 T interval (L15)
//                              14 why T, why wider (L15, written)  15 why n − 1 (L15, multiple choice)
//   Hypothesis testing [19]    16 Z test, two tails (L16)  17 the p-value (L16, written)  18 T test, right tail (L17)
//                              19 must 16 and 18 agree? (L17, written)  20 χ² variance test, right tail (L18)
//                              21 Type I / II in context (L16, written)  22 a smaller α (L17, multiple choice)
//   Two-sample tests [11]      23 the D column (L18)  24 paired T test (L18)  25 pooled T test (L18)
//                              26 paired vs unpaired (L18, written)
//   Regression [21]            27 scatter + trendline (L20, unmarked)  28 β₀, β₁, a prediction (L20)
//                              29 interpret β₁ and β₀ (L20, written)  30 prediction and residual columns (L20)
//                              31 one car's residual (L22, written)  32 SST/SSE/SSR/standard error/R² (L21)
//                              33 interpret R² and the standard error (L21, written)  34 slope test, critical values (L22)
//                              35 LINE assumptions and their charts (L22, written)
//   Multiple regression [10]   36 Toolpak coefficients (L23)  37 a prediction (L23)  38 p-values (L23)
//                              39 adjusted R², full vs reduced (L23)  40 the mileage coefficient vs the slope (L23, written)
// Settings: a shipping company's deliveries, solar-panel output, hospital ER wait times, used-car prices vs mileage.
// Every number is fixed by a mulberry32 seed (202611230 onwards) and every answer is computed here from the data.
// The professor's conventions: one-tail functions only (NORM.S.DIST, T.DIST(…,TRUE), CHISQ.DIST, .INV), a two-tailed
// p-value chosen by the sign of the statistic, right tail = 1 − DIST, never T.DIST.2T/.RT or ABS.
import { qn, table, label, text, hint, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type DItem, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";
import { ols, tinv, tcdf, correl } from "../lessons/regkit.ts";
import { normCdf, normInv, chisqCdf, chisqInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const nd = (x: number, m: number, s: number) => normCdf((x - m) / s);
/** A part, dropping any trap that sits too close to the answer (checkPaper rejects those). */
function part(p: DPart): DPart {
  if (!p.traps) return p;
  const tol = tolFor(p);
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && Math.abs(t.value - Number(p.answer)) > tol * 1.5 + 1e-12);
  const q = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
/** A typed number as a key formula, at full precision (Toolpak values). */
const num = (v: number) => `=${String(v)}`;
const r4 = (x: number) => round(x, 4);
const r3 = (x: number) => round(x, 3);
const r2 = (x: number) => round(x, 2);
const pct = (p: number) => `${round(100 * p, 1)}%`;
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const ABCD = ["A", "B", "C", "D"];
const RDR = "Write R for reject and DR for do not reject";
const pTwoZ = (z: number) => (z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z)));
const pTwoT = (t: number, df: number) => (t < 0 ? 2 * tcdf(t, df) : 2 * (1 - tcdf(t, df)));
/** Column widths (0-based index → Excel width): C holds labels (≤ 24 characters), D the answers; C..I fit a ~100-character
 *  line, so lines on rows with a table beside them (column J on) are kept to ≤ 96 characters. */
const WIDTHS = { 2: 25, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 9, 10: 14, 11: 14, 12: 14, 13: 14 };

/** Writes a tab top to bottom: question text in C, labels in C, answer cells in D, written boxes over D:I.
 *  It also records the section's items (leads and questions with their points) as it goes. */
function writer(c: Record<string, Cell>) {
  let r = 2;
  const items: DItem[] = [];
  const word = (s: string) => s.replace(/H0/g, "H_{0}").replace(/σ²/g, "σ^{2}").replace(/\s+/g, " ").trim();
  return {
    items,
    get row() { return r; },
    skip(k = 1) { r += k; },
    /** Lines of shared context (no number). */
    say(...lines: string[]) { for (const t of lines) text(c, `C${r++}`, t); items.push({ kind: "lead", text: word(lines.join(" ")) }); },
    /** A question: its number in B, its lines in C, " [points]" added to the last line. */
    ask(n: number, points: number, ...lines: string[]) {
      qn(c, n, r);
      lines.forEach((t, i) => text(c, `C${r++}`, i === lines.length - 1 ? `${t} [${points}]` : t));
      items.push({ kind: "q", n, text: word(lines.join(" ")), points });
    },
    /** One labelled answer cell; returns its address. */
    ans(lab: string, note?: string) { label(c, `C${r}`, lab); if (note) hint(c, `E${r}`, note); return `D${r++}`; },
    /** A written box (label in C, the merged box over D:I); returns the cell and the range. */
    box(lab: string, rows = 4) { label(c, `C${r}`, lab); const cell = `D${r}`, box = `D${r}:I${r + rows - 1}`; r += rows; return { cell, box }; },
  };
}
const written = (lab: string, b: { cell: string; box: string }, answer: string, points: string[], explain: string): DPart =>
  ({ label: lab, cell: b.cell, box: b.box, tone: "pink", formula: "", answer, written: points, explain });

// =====================================================================================================
// Data
// =====================================================================================================
// Section 1: delivery time X ~ N(31, 7²) hours; delivery attempts, a discrete random variable, and a colleague's
// simulation of 50 parcels whose sample mean sits 0.12–0.22 above E[X] (about 1–2 standard errors: not unusual).
const MU1 = 31, SG1 = 7, NS1 = 16, X33 = 33;
const AX = [1, 2, 3, 4], AP = [0.64, 0.22, 0.09, 0.05];
const EA = sum(AX.map((x, i) => x * AP[i]));
const SDA = Math.sqrt(sum(AX.map((x, i) => AP[i] * (x - EA) ** 2)));
const NSIM = 50, DEPOT = 50, CUT = 1.75;
const SIM = (() => {
  const rng = mulberry32(202611230);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: NSIM }, () => { const u = rng(); let a = 0; for (let j = 0; j < AX.length; j++) { a += AP[j]; if (u < a) return AX[j]; } return AX[AX.length - 1]; });
    const d = mean(xs) - EA;
    if (d < 0.12 || d > 0.22 || !AX.every((x) => xs.includes(x))) continue;
    return xs;
  }
  throw new Error("gen1123: no simulation data");
})();
// Section 2: solar panels, μ = 1.9 kWh, σ = 0.35. Table 3 (north-east roof): the 95% Z interval ends just below 1.9.
// Table 4 (cheaper supplier): nothing known, a 99% T interval.
const MU2 = 1.9, SG2 = 0.35, N9 = 12;
const T3 = (() => {
  const rng = mulberry32(202611231);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: 12 }, () => round(1.66 + SG2 * gauss(rng), 2));
    if (xs.some((x) => x < 0.8 || x > 2.8)) continue;
    const up = mean(xs) + normInv(0.975) * SG2 / Math.sqrt(12);
    if (up < 1.78 || up > 1.87) continue;
    return xs;
  }
  throw new Error("gen1123: no roof data");
})();
const T4 = (() => {
  const rng = mulberry32(202611232);
  for (let k = 0; k < 20000; k++) {
    const xs = Array.from({ length: 15 }, () => round(1.82 + 0.3 * gauss(rng), 2));
    if (xs.some((x) => x < 0.9)) continue;
    const s = sdS(xs);
    if (s < 0.24 || s > 0.36) continue;
    return xs;
  }
  throw new Error("gen1123: no supplier data");
})();
// Section 3: ER wait times (min). Target 45, last year's σ = 15. The sample's S is about 20 (bigger than 15), so the
// two-tailed Z test rejects, the right-tailed T test does not, and the χ² test of σ² ≤ 225 rejects.
const MU3 = 45, SG3 = 15, V3 = SG3 * SG3, N5 = 25;
const T5 = (() => {
  const rng = mulberry32(202611233);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: N5 }, () => Math.round(51 + 20 * gauss(rng)));
    if (xs.some((x) => x < 5)) continue;
    const m = mean(xs), s = sdS(xs);
    const z = (m - MU3) / (SG3 / Math.sqrt(N5)), pz = pTwoZ(z);
    const t = (m - MU3) / (s / Math.sqrt(N5)), pt = 1 - tcdf(t, N5 - 1);
    const pc = 1 - chisqCdf((N5 - 1) * s * s / V3, N5 - 1);
    if (z < 0 || pz < 0.012 || pz > 0.045 || pt < 0.055 || pt > 0.12 || s < 18 || s > 23 || pc < 0.005 || pc > 0.045) continue;
    return xs;
  }
  throw new Error("gen1123: no ER data");
})();
// Section 4: routes before/after routing software (paired, rejects; an unpaired test would not), and two panel brands
// (pooled T, two tails, rejects at 5%).
const N6 = 10, FB_MEAN = 1.5, FB_SD = 2;
const T6 = (() => {
  const rng = mulberry32(202611234);
  for (let k = 0; k < 50000; k++) {
    const before = Array.from({ length: N6 }, () => round(30 + 6.5 * gauss(rng), 1));
    const after = before.map((b) => round(b - 1.7 + 1.7 * gauss(rng), 1));
    if ([...before, ...after].some((x) => x < 14 || x > 50)) continue;
    const d = before.map((b, i) => round(b - after[i], 1));
    if (d.some((x) => x === 0)) continue;
    const t = mean(d) / (sdS(d) / Math.sqrt(N6)), p = 1 - tcdf(t, N6 - 1);
    const sp2 = (varS(before) + varS(after)) / 2, tp = (mean(before) - mean(after)) / Math.sqrt(2 * sp2 / N6), pp = 1 - tcdf(tp, 2 * N6 - 2);
    if (p < 0.004 || p > 0.03 || pp < 0.3) continue;
    return { before, after };
  }
  throw new Error("gen1123: no route data");
})();
const NA = 12, NB = 14;
const T7 = (() => {
  const rng = mulberry32(202611235);
  for (let k = 0; k < 50000; k++) {
    const a = Array.from({ length: NA }, () => round(1.95 + 0.22 * gauss(rng), 2));
    const b = Array.from({ length: NB }, () => round(1.76 + 0.22 * gauss(rng), 2));
    const ratio = varS(a) / varS(b);
    if (ratio < 0.67 || ratio > 1.5) continue;
    const sp2 = ((NA - 1) * varS(a) + (NB - 1) * varS(b)) / (NA + NB - 2);
    const t = (mean(a) - mean(b)) / Math.sqrt(sp2 * (1 / NA + 1 / NB)), p = pTwoT(t, NA + NB - 2);
    if (p < 0.01 || p > 0.04) continue;
    return { a, b };
  }
  throw new Error("gen1123: no brand data");
})();
// Sections 5–6: 20 used cars, price ($000) against mileage (000 miles) and age (years). Older cars have more miles,
// so the simple slope on mileage also carries the effect of age; with age in the model both are significant and
// the adjusted R² goes up.
const NC = 20, X60 = 60, M45 = 45, A4 = 4;
const CARS = (() => {
  const rng = mulberry32(202611236);
  for (let k = 0; k < 200000; k++) {
    const mil = Array.from({ length: NC }, () => round(6 + 84 * rng(), 1));
    const age = mil.map((m) => Math.min(9, Math.max(1, Math.round(m / 11 + 0.6 + 1.3 * gauss(rng)))));
    const price = mil.map((m, i) => round(33.8 - 0.085 * m - 0.95 * age[i] + 1.3 * gauss(rng), 1));
    if (price.some((p) => p < 8)) continue;
    const s = ols([mil], price), f = ols([mil, age], price);
    if (s.t[1] > -6 || f.p[1] > 0.03 || f.p[2] > 0.03 || f.adj < s.adj + 0.02) continue;
    const rr = correl(mil, age);
    if (rr < 0.6 || rr > 0.88 || s.b[1] / f.b[1] < 1.4) continue;
    const sr = [...s.resid].sort((a, b) => b - a);
    if (sr[0] - sr[1] < 0.3) continue; // one clear largest residual
    return { mil, age, price, s, f };
  }
  throw new Error("gen1123: no car data");
})();

// =====================================================================================================
// 1. Normal distribution [16]  (Lessons 11–12: NORM.DIST/INV, independence, E[X], simulation, standard error, CLT)
// =====================================================================================================
const s1: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  // ---- numbers ----
  const pA = 1 - nd(40, MU1, SG1), pB = nd(36, MU1, SG1) - nd(24, MU1, SG1), x95 = MU1 + SG1 * normInv(0.95), p36 = nd(36, MU1, SG1), pD = p36 ** 4;
  const p33 = 1 - nd(X33, MU1, SG1), se2 = SG1 / Math.sqrt(NS1), pM33 = 1 - nd(X33, MU1, se2);
  const mSim = mean(SIM), propSim = SIM.filter((x) => x > 1).length / NSIM, seSim = SDA / Math.sqrt(NSIM);
  const se7 = SDA / Math.sqrt(DEPOT), p7 = 1 - nd(CUT, EA, se7);

  w.say(
    "A shipping company's delivery time X, the time from collecting a parcel to delivering it, is normally",
    `distributed with mean μ = ${MU1} hours and standard deviation σ = ${SG1} hours.`,
  );
  w.skip();
  w.ask(1, 3,
    "Find (a) the probability that a parcel takes more than 40 hours; (b) the probability that it takes",
    "between 24 and 36 hours; (c) the time within which 95% of parcels are delivered; (d) a customer sends 4",
    "parcels whose delivery times are independent: the probability that all 4 arrive within 36 hours.",
  );
  const q1 = { a: w.ans("(a) Pr(X > 40)"), b: w.ans("(b) Pr(24 < X < 36)"), c: w.ans("(c) 95% delivered within"), d: w.ans("(d) All 4 within 36 h") };
  w.skip();
  w.ask(2, 2,
    `An auditor records the delivery times of a random sample of ${NS1} parcels. Find the probability that one`,
    `parcel takes more than ${X33} hours, the standard error of the sample mean X̄, and the probability that`,
    `the sample mean of the ${NS1} parcels is more than ${X33} hours.`,
  );
  const q2 = { p: w.ans("Pr(X > 33)"), se: w.ans("Standard error"), pm: w.ans("Pr(X̄ > 33)") };
  w.skip();
  w.ask(3, 2, "Must your two probabilities in Question 2 be the same? Explain your answer.");
  const q3 = w.box("Your answer");
  w.skip();
  // ---- Table 1 beside the attempts context ----
  const t1 = w.row;
  table(c, `J${t1}`, "Table 1"); table(c, `J${t1 + 1}`, "y", "center"); table(c, `K${t1 + 1}`, "Pr(Y=y)", "center");
  col(c, "J", t1 + 2, AX); col(c, "K", t1 + 2, AP);
  const RX = `J${t1 + 2}:J${t1 + 5}`, RP = `K${t1 + 2}:K${t1 + 5}`;
  w.say(
    "When a parcel can't be delivered the driver tries again on a later day. The number of attempts Y",
    "needed to deliver a parcel has the probability distribution in Table 1. (Y is a new random",
    "variable: X is still the delivery time.)",
  );
  w.skip();
  w.ask(4, 2, "Find the expectation E[Y] and the standard deviation SD[Y] of the number of attempts.");
  const q4 = { e: w.ans("E[Y]"), sd: w.ans("SD[Y]") };
  w.skip();
  // ---- Table 2: the colleague's 50 simulated parcels, a 10 × 5 grid ----
  const t2 = w.row;
  table(c, `J${t2}`, "Table 2");
  SIM.forEach((x, i) => { c[`${"JKLMN"[Math.floor(i / 10)]}${t2 + 1 + (i % 10)}`] = { v: x, role: "data" }; });
  const RS = `J${t2 + 1}:N${t2 + 10}`;
  w.say(
    "A colleague used the Toolpak's Random Number Generation tool (Discrete distribution, with the",
    `values and probabilities of Table 1) to simulate the number of attempts Y for ${NSIM} parcels. The`,
    "results are in Table 2.",
  );
  w.skip();
  w.ask(5, 2, `Find the sample mean of the ${NSIM} simulated parcels and the proportion of them that needed`, "more than one attempt.");
  const q5 = { m: w.ans("Sample mean"), p: w.ans("Proportion > 1 attempt") };
  w.skip();
  w.ask(6, 2,
    "Your sample mean in Question 5 is not equal to E[Y]. Did the colleague make a mistake? What",
    "would you expect to happen to the sample mean if 5,000 parcels were simulated instead?",
  );
  const q6 = w.box("Your answer");
  w.skip();
  w.ask(7, 2,
    `A depot delivers ${DEPOT} parcels a day, independently of each other. Use the Central Limit Theorem to find`,
    "the standard error of the day's average number of attempts, and the probability that the average",
    `number of attempts for the day is more than ${CUT}.`,
  );
  const q7 = { se: w.ans("Standard error"), p: w.ans(`Pr(average > ${CUT})`) };
  w.skip();
  w.ask(8, 1,
    "For the Central Limit Theorem to justify Question 7, the numbers of attempts Y₁, Y₂, …, Y₅₀ must be…",
    "A.   normally distributed, like the delivery times",
    "B.   independent and identically distributed; they need not be normally distributed",
    "C.   whole numbers, so that the sample mean is also a whole number",
    "D.   equal to E[Y], with no spread at all",
  );
  const q8 = w.ans("Answer", "Write A, B, C or D");

  const sdTerms = AX.map((_, i) => `(J${t1 + 2 + i}-${q4.e})^2*K${t1 + 2 + i}`).join("+");
  return {
    tab: "Normal distribution", title: "Normal distribution and the sample mean", items: w.items,
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 3, lesson: 11, title: "NORM.DIST, NORM.INV and independence", parts: [
        part({ label: "(a) Pr(X > 40)", cell: q1.a, tone: "blue", format: "prob", answer: pA, formula: `=1-NORM.DIST(40,${MU1},${SG1},TRUE)`,
          explain: `Right tail: 1 − NORM.DIST(40, ${MU1}, ${SG1}, TRUE) = ${r4(pA)}.`,
          traps: [{ value: 1 - pA, why: "Took the left tail: 'more than' is 1 − NORM.DIST." }] }),
        part({ label: "(b) Pr(24 < X < 36)", cell: q1.b, tone: "blue", format: "prob", answer: pB, formula: `=NORM.DIST(36,${MU1},${SG1},TRUE)-NORM.DIST(24,${MU1},${SG1},TRUE)`,
          explain: `NORM.DIST(36, …) − NORM.DIST(24, …) = ${r4(p36)} − ${r4(nd(24, MU1, SG1))} = ${r4(pB)}.`,
          traps: [{ value: -pB, why: "Subtracted the wrong way round: the larger value's NORM.DIST comes first." }, { value: p36, why: "Only found Pr(X < 36); subtract Pr(X < 24)." }] }),
        part({ label: "(c) 95% delivered within", cell: q1.c, tone: "blue", answer: x95, formula: `=NORM.INV(0.95,${MU1},${SG1})`,
          explain: `95% of parcels are below the 95th percentile: NORM.INV(0.95, ${MU1}, ${SG1}) = ${r4(x95)} hours.`,
          traps: [{ value: MU1 + SG1 * normInv(0.05), why: "Used 0.05: 95% are delivered within NORM.INV(0.95, …)." }, { value: MU1 + SG1 * normInv(0.975), why: "Used 0.975: this is a one-sided 'within', so 0.95." }] }),
        part({ label: "(d) All 4 within 36 h", cell: q1.d, tone: "blue", format: "prob", answer: pD, formula: `=NORM.DIST(36,${MU1},${SG1},TRUE)^4`,
          explain: `Independent, so multiply: Pr(X < 36)⁴ = ${r4(p36)}⁴ = ${r4(pD)}.`,
          traps: [{ value: p36, why: "That is one parcel; for all 4 independent parcels raise it to the power 4." }, { value: 4 * p36, why: "Multiplied by 4: 'all 4' is the product of the four probabilities." }] }),
      ] },
      { n: 2, points: 2, lesson: 12, title: "The standard error and the sample mean", parts: [
        part({ label: "Pr(X > 33)", cell: q2.p, tone: "blue", format: "prob", answer: p33, formula: `=1-NORM.DIST(${X33},${MU1},${SG1},TRUE)`,
          explain: `One parcel: 1 − NORM.DIST(${X33}, ${MU1}, ${SG1}, TRUE) = ${r4(p33)}.` }),
        part({ label: "Standard error", cell: q2.se, tone: "blue", answer: se2, formula: `=${SG1}/SQRT(${NS1})`,
          explain: `σ/√n = ${SG1}/√${NS1} = ${se2}.`, traps: [{ value: SG1 / NS1, why: "Divided by n; the standard error is σ/√n." }, { value: SG1, why: "That is σ; the sample mean's standard deviation is σ/√n." }] }),
        part({ label: "Pr(X̄ > 33)", cell: q2.pm, tone: "blue", format: "prob", answer: pM33, formula: `=1-NORM.DIST(${X33},${MU1},${q2.se},TRUE)`,
          explain: `X̄ ~ N(${MU1}, ${se2}²): 1 − NORM.DIST(${X33}, ${MU1}, ${se2}, TRUE) = ${r4(pM33)}.`,
          traps: [{ value: p33, why: "Used σ = 7: the sample mean varies by the standard error σ/√n." }] }),
      ] },
      { n: 3, points: 2, lesson: 12, title: "One parcel vs the sample mean", parts: [
        written("Must the probabilities agree", q3,
          `No. One parcel's time has standard deviation σ = ${SG1} hours, but the mean of ${NS1} parcels has standard error ${SG1}/√${NS1} = ${se2} hours, so it stays much closer to ${MU1}. ${X33} hours is only ${r2((X33 - MU1) / SG1)} standard deviations above the mean for one parcel but ${r2((X33 - MU1) / se2)} standard errors above it for the sample mean, so Pr(X̄ > ${X33}) = ${r3(pM33)} is much smaller than Pr(X > ${X33}) = ${r3(p33)}.`,
          [
            "No, they need not be (and are not) the same",
            `X̄ is less spread out than one X: its standard error is σ/√n = ${SG1}/√${NS1} = ${se2}, not σ = ${SG1}`,
            `So ${X33} is further out in the tail for X̄ (Z = ${r2((X33 - MU1) / se2)}) than for one parcel (Z = ${r2((X33 - MU1) / SG1)})`,
            `Pr(X̄ > ${X33}) ≈ ${r3(pM33)} is smaller than Pr(X > ${X33}) ≈ ${r3(p33)}: averages of many parcels rarely stray far from ${MU1}`,
          ],
          "Like his \"Must your answers be the same?\" questions: same cut-off, different spread (σ vs σ/√n)."),
      ] },
      { n: 4, points: 2, lesson: 11, title: "Expectation and standard deviation of a discrete random variable", parts: [
        part({ label: "E[Y]", cell: q4.e, tone: "blue", answer: EA, formula: `=SUMPRODUCT(${RX},${RP})`,
          explain: `E[Y] = Σ y·Pr(Y=y) = SUMPRODUCT(y, Pr) = ${r4(EA)}.`, traps: [{ value: mean(AX), why: "Averaged the y values: each must be weighted by its probability." }] }),
        part({ label: "SD[Y]", cell: q4.sd, tone: "blue", answer: SDA, formula: `=SQRT(${sdTerms})`,
          explain: `Var[Y] = Σ (y − E[Y])²·Pr(Y=y) = ${r4(SDA * SDA)}, so SD[Y] = √Var[Y] = ${r4(SDA)} (SQRT(SUMPRODUCT(…)) of a (y − E[Y])² column also works).`,
          traps: [{ value: SDA * SDA, why: "That is the variance; the standard deviation is its square root." }, { value: sdS(AX), why: "Used STDEV.S on the y values: the probabilities must weight them." }] }),
      ] },
      { n: 5, points: 2, lesson: 11, title: "Reading a simulation", parts: [
        part({ label: "Sample mean", cell: q5.m, tone: "blue", answer: mSim, formula: `=AVERAGE(${RS})`, explain: `AVERAGE of the 50 simulated values: ${r4(mSim)}.`,
          traps: [{ value: EA, why: "That is E[Y]; the sample mean comes from the 50 simulated values." }] }),
        part({ label: "Proportion > 1 attempt", cell: q5.p, tone: "blue", format: "prob", answer: propSim, formula: `=COUNTIF(${RS},">1")/COUNT(${RS})`,
          explain: `COUNTIF(…, ">1")/COUNT(…) = ${SIM.filter((x) => x > 1).length}/${NSIM} = ${propSim}.`,
          traps: [{ value: SIM.filter((x) => x > 1).length, why: "Gave the count; the proportion divides it by 50." }, { value: SIM.filter((x) => x > 2).length / NSIM, why: "Counted more than two attempts: 'more than one' is \">1\"." }, { value: 1 - AP[0], why: "That is the true probability 1 − 0.64; the question asks about the simulation." }] }),
      ] },
      { n: 6, points: 2, lesson: 12, title: "Why the simulated mean is not E[Y]", parts: [
        written("Did the colleague make a mistake", q6,
          `Not necessarily. The sample mean is itself a random variable: 50 random parcels give a mean of ${r2(mSim)} rather than E[Y] = ${r2(EA)} just by chance. Its standard error is SD[Y]/√50 = ${r3(seSim)}, and the difference ${r2(mSim - EA)} is only about ${round((mSim - EA) / seSim, 1)} standard errors, which is not unusual. With 5,000 parcels the standard error would be ten times smaller (${r3(SDA / Math.sqrt(5000))}), so the sample mean would be very close to ${r2(EA)}.`,
          [
            "No mistake is needed: the sample mean is a random variable and varies from sample to sample",
            `Its standard error is SD[Y]/√50 = ${r3(seSim)}; the gap ${r2(mSim - EA)} is about ${round((mSim - EA) / seSim, 1)} standard errors, not unusual`,
            `With 5,000 parcels the standard error is √100 = 10 times smaller (${r3(SDA / Math.sqrt(5000))}), so the sample mean would be much closer to E[Y] = ${r2(EA)}`,
          ],
          "His Lesson 11–12 simulations: the average of many trials settles near E[Y], and the spread of the sample mean is σ/√n."),
      ] },
      { n: 7, points: 2, lesson: 12, title: "The Central Limit Theorem for a day's average", parts: [
        part({ label: "Standard error", cell: q7.se, tone: "blue", answer: se7, formula: `=${q4.sd}/SQRT(${DEPOT})`,
          explain: `SD[Y]/√n = ${r4(SDA)}/√${DEPOT} = ${r4(se7)}.`, traps: [{ value: SDA / DEPOT, why: "Divided by n; the standard error is SD[Y]/√n." }, { value: SDA * SDA / Math.sqrt(DEPOT), why: "Used the variance; divide the standard deviation by √n." }] }),
        part({ label: `Pr(average > ${CUT})`, cell: q7.p, tone: "blue", format: "prob", answer: p7, formula: `=1-NORM.DIST(${CUT},${q4.e},${q7.se},TRUE)`,
          explain: `By the CLT the day's average is approximately N(${r4(EA)}, ${r4(se7)}²): 1 − NORM.DIST(${CUT}, E[Y], standard error, TRUE) = ${r4(p7)}.`,
          traps: [{ value: 1 - nd(CUT, EA, SDA), why: "Used SD[Y]: the average of 50 parcels varies by SD[Y]/√50." }, { value: nd(CUT, EA, se7), why: "Took the left tail: 'more than' is 1 − NORM.DIST." }] }),
      ] },
      { n: 8, points: 1, lesson: 12, title: "When the CLT applies", parts: [
        { label: "Answer", cell: q8, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "His Lesson 13 notes: the CLT says that even if the Yᵢ are not normally distributed, for large n the sample mean Ȳ is approximately N(μ, σ/√n). It needs a sample of independent and identically distributed random variables; the attempts (1–4) are far from normal, and that is fine." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Confidence intervals [13]  (Lessons 13–15: the 1 − α range for x̄, Z interval with σ known, T interval)
// =====================================================================================================
const s2: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const z90 = normInv(0.95), z95 = normInv(0.975), se9 = SG2 / Math.sqrt(N9);
  const lo9 = MU2 - z90 * se9, hi9 = MU2 + z90 * se9;
  const m3 = mean(T3), n3 = T3.length, lo11 = m3 - z95 * SG2 / Math.sqrt(n3), hi11 = m3 + z95 * SG2 / Math.sqrt(n3);
  const m4 = mean(T4), s4 = sdS(T4), n4 = T4.length, t99 = tinv(0.995, n4 - 1), z99 = normInv(0.995);
  const lo13 = m4 - t99 * s4 / Math.sqrt(n4), hi13 = m4 + t99 * s4 / Math.sqrt(n4);

  w.say(
    "A solar installer fits 400-watt panels. The manufacturer says that a panel's daily output X is normally",
    `distributed with mean μ = ${MU2} kWh and standard deviation σ = ${SG2} kWh.`,
  );
  w.skip();
  w.ask(9, 2,
    `Before collecting any data, the installer plans to record one panel's output on ${N9} days (independent of`,
    "each other) and find the sample mean. Construct an interval inside which there is a 90% chance that",
    "the sample mean will belong.",
  );
  const q9 = { lo: w.ans("Lower limit"), hi: w.ans("Upper limit") };
  w.skip();
  w.ask(10, 1,
    "If the installer's sample mean lands outside your interval in Question 9, does that prove the",
    "manufacturer is wrong? Explain your answer.",
  );
  const q10 = w.box("Your answer", 3);
  w.skip();
  // ---- Table 3 ----
  const t3 = w.row;
  table(c, `J${t3}`, "Table 3"); table(c, `J${t3 + 1}`, "Day"); table(c, `K${t3 + 1}`, "Output (kWh)", "center");
  col(c, "J", t3 + 2, T3.map((_, i) => i + 1)); col(c, "K", t3 + 2, T3);
  const R3 = `K${t3 + 2}:K${t3 + 1 + n3}`;
  w.say(
    `Table 3 shows ${n3} days of output from one panel on a roof that faces north-east. The installer`,
    `trusts σ = ${SG2} kWh for this panel model, but the roof's direction may have changed the mean.`,
  );
  w.skip();
  w.ask(11, 3, "Construct an interval inside which there is a 95% chance the true mean output on this roof", "belongs.");
  const q11 = { m: w.ans("Sample mean"), lo: w.ans("Lower limit"), hi: w.ans("Upper limit") };
  w.skip();
  w.ask(12, 1,
    "Interpret your interval in Question 11 for the installer. Is a true mean of 1.9 kWh believable",
    "on this roof?",
  );
  const q12 = w.box("Your answer", 3);
  w.skip();
  // ---- Table 4 ----
  const t4 = w.row;
  table(c, `J${t4}`, "Table 4"); table(c, `J${t4 + 1}`, "Panel"); table(c, `K${t4 + 1}`, "Output (kWh)", "center");
  col(c, "J", t4 + 2, T4.map((_, i) => i + 1)); col(c, "K", t4 + 2, T4);
  const R4 = `K${t4 + 2}:K${t4 + 1 + n4}`;
  w.say(
    `A cheaper supplier offers a different panel. Table 4 shows the output of ${n4} of its panels on`,
    "one day. Assume the outputs are independent and normally distributed; neither μ nor σ is known.",
  );
  w.skip();
  w.ask(13, 3,
    "Construct a confidence interval inside which there is a 99% chance the true mean output of the",
    "cheaper panel belongs.",
  );
  const q13 = { m: w.ans("Sample mean"), s: w.ans("Sample std dev"), lo: w.ans("Lower limit"), hi: w.ans("Upper limit") };
  w.skip();
  w.ask(14, 2,
    "In Question 13, why do you use T.INV rather than NORM.S.INV, and how does this change the width",
    "of the interval?",
  );
  const q14 = w.box("Your answer");
  w.skip();
  w.ask(15, 1,
    "STDEV.S, used in Question 13, divides by n − 1 rather than by n. Why?",
    "A.   Dividing by n gives a biased estimate that is too small on average; n − 1 removes the bias",
    "B.   Dividing by n − 1 makes the interval narrower, which suits the supplier",
    "C.   One panel is always left out of the sample as a check",
    "D.   Dividing by n − 1 makes S exactly equal to σ",
  );
  const q15 = w.ans("Answer", "Write A, B, C or D");

  return {
    tab: "Confidence intervals", title: "Confidence intervals", items: w.items, cells: c, widths: WIDTHS,
    questions: [
      { n: 9, points: 2, lesson: 13, title: "Where the sample mean will land (μ and σ known)", parts: [
        part({ label: "Lower limit", cell: q9.lo, tone: "blue", answer: lo9, formula: `=${MU2}-NORM.S.INV(0.95)*${SG2}/SQRT(${N9})`,
          explain: `μ − NORM.S.INV(1 − α/2)·σ/√n with α = 0.10: ${MU2} − ${r4(z90)} × ${r4(se9)} = ${r4(lo9)}.`,
          traps: [{ value: MU2 - z90 * SG2, why: "Used σ instead of the standard error σ/√n." }, { value: MU2 - normInv(0.9) * se9, why: "Used α instead of α/2: 90% needs NORM.S.INV(0.95)." }, { value: MU2 - z95 * se9, why: "That is a 95% range; 90% needs NORM.S.INV(0.95)." }] }),
        part({ label: "Upper limit", cell: q9.hi, tone: "blue", answer: hi9, formula: `=${MU2}+NORM.S.INV(0.95)*${SG2}/SQRT(${N9})`,
          explain: `μ + NORM.S.INV(0.95)·σ/√n = ${r4(hi9)} (NORM.INV(0.95, ${MU2}, σ/√n) gives the same).`,
          traps: [{ value: MU2 + z90 * SG2, why: "Used σ instead of the standard error σ/√n." }, { value: MU2 + normInv(0.9) * se9, why: "Used α instead of α/2." }] }),
      ] },
      { n: 10, points: 1, lesson: 13, title: "A sample mean outside the range", parts: [
        written("Does it prove the claim wrong", q10,
          `No. Even if the manufacturer is right (μ = ${MU2}, σ = ${SG2}) there is a 10% chance (α = 0.10) that the sample mean of ${N9} days falls outside the interval. Landing outside is suspicious and is evidence against the claim, but it is not proof.`,
          [
            "No, it does not prove it",
            `If the claim is true there is still a 10% chance (α = 0.10) the sample mean lands outside the 90% interval`,
            "It is suspicious (evidence against the claim) and worth checking further, not proof",
          ],
          "His Exam 3 question: the significance α is the chance of landing outside even when everything is as claimed."),
      ] },
      { n: 11, points: 3, lesson: 14, title: "Confidence interval for the mean, σ known", parts: [
        part({ label: "Sample mean", cell: q11.m, tone: "blue", answer: m3, formula: `=AVERAGE(${R3})`, explain: `AVERAGE of Table 3: x̄ = ${r4(m3)}.` }),
        part({ label: "Lower limit", cell: q11.lo, tone: "blue", answer: lo11, formula: `=${q11.m}-NORM.S.INV(0.975)*${SG2}/SQRT(COUNT(${R3}))`,
          explain: `x̄ − NORM.S.INV(0.975)·σ/√n = ${r4(m3)} − 1.96 × ${SG2}/√${n3} = ${r4(lo11)} (centred on x̄: the mean is unknown).`,
          traps: [{ value: MU2 - z95 * SG2 / Math.sqrt(n3), why: "Centred on 1.9: the mean on this roof is unknown, so centre on x̄." }, { value: m3 - tinv(0.975, n3 - 1) * sdS(T3) / Math.sqrt(n3), why: "Used T.INV and S: σ = 0.35 is known, so NORM.S.INV and σ." }, { value: m3 - normInv(0.95) * SG2 / Math.sqrt(n3), why: "Used α instead of α/2." }] }),
        part({ label: "Upper limit", cell: q11.hi, tone: "blue", answer: hi11, formula: `=${q11.m}+NORM.S.INV(0.975)*${SG2}/SQRT(COUNT(${R3}))`,
          explain: `x̄ + NORM.S.INV(0.975)·σ/√n = ${r4(hi11)}.`,
          traps: [{ value: MU2 + z95 * SG2 / Math.sqrt(n3), why: "Centred on 1.9: centre on x̄." }, { value: m3 + normInv(0.95) * SG2 / Math.sqrt(n3), why: "Used α instead of α/2." }] }),
      ] },
      { n: 12, points: 1, lesson: 14, title: "Interpreting the interval", parts: [
        written("Interpret the interval", q12,
          `We are 95% sure that the true mean daily output of this panel on the north-east roof is between ${r3(lo11)} and ${r3(hi11)} kWh. ${hi11 < MU2 ? `1.9 kWh is above the whole interval, so it is not believable: the roof's panels seem to produce less than the manufacturer's 1.9 kWh on average (though a 95% interval misses the true mean 5% of the time, so this is not proof).` : "1.9 kWh is inside the interval, so it is still believable."}`,
          [
            `We are 95% sure the true mean daily output on this roof is between ${r3(lo11)} and ${r3(hi11)} kWh`,
            hi11 < MU2 ? `1.9 kWh lies above the upper limit ${r3(hi11)}, so it is not believable: the roof probably lowers the mean output` : "1.9 kWh lies inside the interval, so it is believable",
            "It is not proof: 5% of such intervals miss the true mean",
          ],
          "His Lesson 15 interpretation: \"I am 90% sure the new average is in between … Beware! This isn't proof.\""),
      ] },
      { n: 13, points: 3, lesson: 15, title: "Confidence interval for the mean, nothing known", parts: [
        part({ label: "Sample mean", cell: q13.m, tone: "blue", answer: m4, formula: `=AVERAGE(${R4})`, explain: `AVERAGE of Table 4: x̄ = ${r4(m4)}.` }),
        part({ label: "Sample std dev", cell: q13.s, tone: "blue", answer: s4, formula: `=STDEV.S(${R4})`, explain: `STDEV.S (divides by n − 1): S = ${r4(s4)}.`,
          traps: [{ value: s4 * Math.sqrt((n4 - 1) / n4), why: "STDEV.P divides by n; use STDEV.S." }, { value: s4 * s4, why: "That is the variance S²." }] }),
        part({ label: "Lower limit", cell: q13.lo, tone: "blue", answer: lo13, formula: `=${q13.m}-T.INV(0.995,COUNT(${R4})-1)*${q13.s}/SQRT(COUNT(${R4}))`,
          explain: `x̄ − T.INV(0.995, ${n4 - 1})·S/√n = ${r4(m4)} − ${r4(t99)} × ${r4(s4)}/√${n4} = ${r4(lo13)}.`,
          traps: [{ value: m4 - z99 * s4 / Math.sqrt(n4), why: "Used NORM.S.INV: σ is unknown, so T.INV with n − 1 degrees of freedom." }, { value: m4 - tinv(0.99, n4 - 1) * s4 / Math.sqrt(n4), why: "Used α instead of α/2: 99% needs T.INV(0.995, n − 1)." }, { value: m4 - tinv(0.995, n4) * s4 / Math.sqrt(n4), why: "Used n degrees of freedom; it is n − 1." }] }),
        part({ label: "Upper limit", cell: q13.hi, tone: "blue", answer: hi13, formula: `=${q13.m}+T.INV(0.995,COUNT(${R4})-1)*${q13.s}/SQRT(COUNT(${R4}))`,
          explain: `x̄ + T.INV(0.995, ${n4 - 1})·S/√n = ${r4(hi13)}.`,
          traps: [{ value: m4 + z99 * s4 / Math.sqrt(n4), why: "Used NORM.S.INV: σ is unknown, so T.INV." }, { value: m4 + tinv(0.99, n4 - 1) * s4 / Math.sqrt(n4), why: "Used α instead of α/2." }] }),
      ] },
      { n: 14, points: 2, lesson: 15, title: "Why T, and why wider", parts: [
        written("Why T.INV", q14,
          `σ is unknown, so we replace it with the sample standard deviation S = ${r3(s4)}. The statistic (X̄ − μ)/(S/√n) then follows a t-distribution with n − 1 = ${n4 - 1} degrees of freedom, not the standard normal. The t-distribution has heavier tails, so T.INV(0.995, ${n4 - 1}) = ${r3(t99)} is bigger than NORM.S.INV(0.995) = ${r3(z99)}, and the interval is wider: the extra width pays for not knowing σ.`,
          [
            `σ is unknown, so S = ${r3(s4)} estimates it and the statistic follows a t-distribution, not the normal`,
            `Degrees of freedom n − 1 = ${n4 - 1}`,
            `T.INV(0.995, ${n4 - 1}) = ${r3(t99)} > NORM.S.INV(0.995) = ${r3(z99)} (heavier tails), so the interval is wider, reflecting the extra uncertainty from estimating σ`,
          ],
          "His Lesson 15: if you don't know σ you don't know the standard error or the Z-score, so use S and the T-statistic."),
      ] },
      { n: 15, points: 1, lesson: 15, title: "Why n − 1", parts: [
        { label: "Answer", cell: q15, tone: "pink", options: ABCD, answer: "A", formula: "\"A\"",
          explain: "His Lesson 15 'Sample variance' sheet: the \"dumb variance\" (divide by n) is a biased estimator that is too small on average; the sample variance (divide by n − 1) is unbiased." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Hypothesis testing [19]  (Lessons 16–18: Z two tails, T right tail, χ² right tail, Type I/II, α)
// =====================================================================================================
const s3: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R5 = `K5:K${4 + N5}`;
  table(c, "J3", "Table 5"); table(c, "J4", "Patient"); table(c, "K4", "Wait (min)", "center");
  col(c, "J", 5, T5.map((_, i) => i + 1)); col(c, "K", 5, T5);
  const m = mean(T5), s = sdS(T5), v = s * s;
  const z = (m - MU3) / (SG3 / Math.sqrt(N5)), zc = normInv(0.975), pz = pTwoZ(z), rz = pz < 0.05;
  const t = (m - MU3) / (s / Math.sqrt(N5)), tc = tinv(0.95, N5 - 1), pt = 1 - tcdf(t, N5 - 1), rt = pt < 0.05;
  const chi = (N5 - 1) * v / V3, cc = chisqInv(0.95, N5 - 1), pc = 1 - chisqCdf(chi, N5 - 1), rc = pc < 0.05;

  w.say(
    "A hospital's target is that patients in its emergency room (ER) wait a mean of 45 minutes to see a",
    `doctor. From last year's records the standard deviation of wait times is σ = ${SG3} minutes. Table 5`,
    `shows the wait times, in minutes, of ${N5} patients chosen at random this month.`,
  );
  w.skip();
  w.ask(16, 4, `Assume last year's σ = ${SG3} minutes still holds. Test the null hypothesis H0 : μ = ${MU3}`, "with α = 0.05.");
  const q16 = { n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), lo: w.ans("Lower critical value"), hi: w.ans("Upper critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(17, 2, "In a sentence or two, explain what your p-value in Question 16 means for the hospital.");
  const q17 = w.box("Your answer");
  w.skip();
  w.say(
    `The hospital's board no longer trusts last year's σ = ${SG3}, so treat σ as unknown. The board`,
    `suspects that patients now wait more than ${MU3} minutes on average.`,
  );
  w.skip();
  w.ask(18, 4, `Use the sample in Table 5 to test the null hypothesis H0 : μ ≤ ${MU3} with α = 0.05.`);
  const q18 = { n: w.ans("n"), a: w.ans("alpha"), s: w.ans("Sample std dev"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(19, 2, "Must your decisions in Questions 16 and 18 be the same? Explain your answer.");
  const q19 = w.box("Your answer");
  w.skip();
  w.say(
    `The board also wants wait times to be consistent: a standard deviation of at most ${SG3} minutes.`,
    "Assume wait times are normally distributed.",
  );
  w.skip();
  w.ask(20, 4, `Use the sample in Table 5 to test the null hypothesis H0 : σ² ≤ ${V3} with α = 0.05.`);
  const q20 = { n: w.ans("n"), a: w.ans("alpha"), v: w.ans("Sample variance"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(21, 2, "In the context of Question 20, what would a Type I error mean for the hospital? And a Type II error?");
  const q21a = w.box("(a) Type I error", 3);
  w.skip();
  const q21b = w.box("(b) Type II error", 3);
  w.skip();
  w.ask(22, 1,
    "Suppose the hospital had used α = 0.01 instead of 0.05 in Question 16. Which statement is true?",
    "A.   The critical values move further from 0, and the p-value does not change",
    "B.   The critical values move closer to 0, and the p-value gets smaller",
    "C.   The critical values do not change, but the p-value gets larger",
    "D.   Both the critical values and the p-value are divided by 5",
  );
  const q22 = w.ans("Answer", "Write A, B, C or D");

  return {
    tab: "Hypothesis testing", title: "Hypothesis testing", items: w.items, cells: c, widths: WIDTHS,
    questions: [
      { n: 16, points: 4, lesson: 16, title: "Z test, σ known, two tails", parts: [
        part({ label: "n", cell: q16.n, tone: "pink", answer: N5, tol: 0, formula: `=COUNT(${R5})`, explain: `${N5} patients in Table 5.` }),
        part({ label: "alpha", cell: q16.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q16.st, tone: "blue", answer: z, formula: `=(AVERAGE(${R5})-${MU3})/(${SG3}/SQRT(${q16.n}))`,
          explain: `σ = ${SG3} is known: Z = (x̄ − ${MU3})/(σ/√n) = (${r4(m)} − ${MU3})/(${SG3}/√${N5}) = ${r4(z)}.`,
          traps: [{ value: (m - MU3) / SG3, why: "Divided by σ instead of σ/√n." }, { value: t, why: "Used the sample's S: σ = 15 is given, so divide by σ/√n." }] }),
        part({ label: "Lower critical value", cell: q16.lo, tone: "blue", answer: -zc, formula: `=NORM.S.INV(${q16.a}/2)`, explain: "H0 has an equals sign: two tails, NORM.S.INV(α/2) = −1.96.",
          traps: [{ value: normInv(0.05), why: "Used α instead of α/2 for a two-tailed test." }, { value: tinv(0.025, N5 - 1), why: "Used T.INV: σ is known, so the standard normal." }] }),
        part({ label: "Upper critical value", cell: q16.hi, tone: "blue", answer: zc, formula: `=NORM.S.INV(1-${q16.a}/2)`, explain: "NORM.S.INV(1 − α/2) = 1.96.",
          traps: [{ value: normInv(0.95), why: "Used α instead of α/2 for a two-tailed test." }] }),
        part({ label: "p-value", cell: q16.p, tone: "blue", format: "prob", answer: pz, formula: z < 0 ? `=2*NORM.S.DIST(${q16.st},TRUE)` : `=2*(1-NORM.S.DIST(${q16.st},TRUE))`,
          explain: `Two tails and Z is ${z < 0 ? "negative: 2·NORM.S.DIST(Z, TRUE)" : "positive: 2·(1 − NORM.S.DIST(Z, TRUE))"} = ${r4(pz)}.`,
          traps: [{ value: pz / 2, why: "Gave one tail: an equals-sign H0 is two-tailed, so double it." }, { value: 2 - pz, why: "Doubled the wrong side: double the tail beyond the statistic." }, { value: pTwoT(z, N5 - 1), why: "Used T.DIST: σ is known, so NORM.S.DIST." }] }),
        { label: "Decision", cell: q16.d, tone: "pink", options: DECISIONS, answer: decide(rz), formula: DEC(rz),
          explain: `p = ${r4(pz)} ${rz ? "<" : ">"} 0.05 (Z = ${r4(z)} ${Math.abs(z) > zc ? "outside" : "inside"} ±1.96): ${rz ? "reject H0; the mean wait differs from 45 minutes" : "do not reject H0"}.` },
      ] },
      { n: 17, points: 2, lesson: 16, title: "What the p-value means", parts: [
        written("What the p-value means", q17,
          `If the true mean wait really is ${MU3} minutes (with σ = ${SG3}), there is only a ${pct(pz)} chance that ${N5} random patients have a mean wait at least as far from ${MU3} as our ${r2(m)} minutes, in either direction. That is below 5%, so such a sample would be unusual if the target were being met: we reject H0 and conclude the mean wait differs from ${MU3} minutes (here it looks longer).`,
          [
            `It assumes H0 is true: the mean wait is ${MU3} minutes (σ = ${SG3})`,
            `p ≈ ${r3(pz)} is the probability of a sample mean of ${N5} patients at least as far from ${MU3} as x̄ = ${r2(m)}, in either direction`,
            `p < 0.05: the sample is too unusual, so reject; evidence the mean wait is not ${MU3} (it is not the probability that H0 is true)`,
          ],
          "The p-value is the probability, assuming H0, of a result this extreme or more; it is not the probability that H0 is true."),
      ] },
      { n: 18, points: 4, lesson: 17, title: "T test, σ unknown, right tail", parts: [
        part({ label: "n", cell: q18.n, tone: "pink", answer: N5, tol: 0, formula: `=COUNT(${R5})`, explain: `${N5} patients.` }),
        part({ label: "alpha", cell: q18.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Sample std dev", cell: q18.s, tone: "blue", answer: s, formula: `=STDEV.S(${R5})`, explain: `STDEV.S: S = ${r4(s)} (bigger than last year's 15).`,
          traps: [{ value: s * Math.sqrt((N5 - 1) / N5), why: "STDEV.P divides by n; use STDEV.S." }] }),
        part({ label: "Test statistic", cell: q18.st, tone: "blue", answer: t, formula: `=(AVERAGE(${R5})-${MU3})/(${q18.s}/SQRT(${q18.n}))`,
          explain: `T = (x̄ − ${MU3})/(S/√n) = (${r4(m)} − ${MU3})/(${r4(s)}/√${N5}) = ${r4(t)}.`,
          traps: [{ value: z, why: "Used σ = 15: the board no longer trusts it, so use S." }, { value: (m - MU3) / s, why: "Divided by S instead of S/√n." }] }),
        part({ label: "Critical value", cell: q18.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q18.a},${q18.n}-1)`,
          explain: `H0 : μ ≤ ${MU3} is rejected only by large T: right tail, T.INV(1 − α, n − 1) = T.INV(0.95, ${N5 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N5 - 1), why: "Used α/2, but this test is one-tailed." }, { value: normInv(0.95), why: "Used NORM.S.INV: σ is unknown, so T.INV." }, { value: tinv(0.95, N5), why: "Used n degrees of freedom; it is n − 1." }] }),
        part({ label: "p-value", cell: q18.p, tone: "blue", format: "prob", answer: pt, formula: `=1-T.DIST(${q18.st},${q18.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N5 - 1}, TRUE) = ${r4(pt)}.`,
          traps: [{ value: 1 - pt, why: "Took the left tail: H0 : μ ≤ 45 is a right-tail test." }, { value: 2 * pt, why: "Doubled it, but this test is one-tailed." }, { value: 1 - normCdf(t), why: "Used NORM.S.DIST: σ is unknown, so T.DIST." }] }),
        { label: "Decision", cell: q18.d, tone: "pink", options: DECISIONS, answer: decide(rt), formula: DEC(rt),
          explain: `p = ${r4(pt)} ${rt ? "<" : ">"} 0.05 (T = ${r4(t)} ${t > tc ? ">" : "<"} ${r4(tc)}): ${rt ? "reject H0" : "do not reject H0; not enough evidence that the mean wait is above 45 minutes"}.` },
      ] },
      { n: 19, points: 2, lesson: 17, title: "Must the two decisions agree?", parts: [
        written("Must the decisions agree", q19,
          `No. Question 16 trusts σ = ${SG3} (a Z test) and has two tails (H0 : μ = ${MU3}); Question 18 uses the sample's S = ${r2(s)} (a T test with ${N5 - 1} degrees of freedom) and only the right tail (H0 : μ ≤ ${MU3}). Because S is larger than ${SG3}, T = ${r2(t)} is smaller than Z = ${r2(z)}, so here they disagree: ${rz ? "R" : "DR"} in Question 16 but ${rt ? "R" : "DR"} in Question 18, even though the one-tailed test puts all 5% in one tail.`,
          [
            "No, they need not be the same",
            `Different hypotheses: Q16 two-tailed (μ = ${MU3}, 2.5% each tail), Q18 right-tailed (μ ≤ ${MU3}, 5% in one tail)`,
            `Different standard deviations: σ = ${SG3} (Z) vs S = ${r2(s)} (T, ${N5 - 1} df); the larger S makes T = ${r2(t)} smaller than Z = ${r2(z)}`,
            `Here they differ: ${rz ? "R" : "DR"} in Q16 (p = ${r3(pz)}) but ${rt ? "R" : "DR"} in Q18 (p = ${r3(pt)})`,
          ],
          "Like his Exam 3 \"Must your answers to Questions 7 and 8 be the same?\"."),
      ] },
      { n: 20, points: 4, lesson: 18, title: "Chi-squared test for a variance, right tail", parts: [
        part({ label: "n", cell: q20.n, tone: "pink", answer: N5, tol: 0, formula: `=COUNT(${R5})`, explain: `${N5} patients.` }),
        part({ label: "alpha", cell: q20.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Sample variance", cell: q20.v, tone: "blue", answer: v, formula: `=VAR.S(${R5})`, explain: `VAR.S: S² = ${r4(v)}.`,
          traps: [{ value: s, why: "That is S; the test uses the variance S²." }, { value: v * (N5 - 1) / N5, why: "VAR.P divides by n; use VAR.S." }] }),
        part({ label: "Test statistic", cell: q20.st, tone: "blue", answer: chi, formula: `=(${q20.n}-1)*${q20.v}/${V3}`,
          explain: `χ² = (n − 1)S²/σ0² = ${N5 - 1} × ${r4(v)}/${V3} = ${r4(chi)}.`,
          traps: [{ value: N5 * v / V3, why: "Used n instead of n − 1." }, { value: (N5 - 1) * v / SG3, why: "Divided by σ0 = 15 instead of σ0² = 225." }, { value: (N5 - 1) * s / SG3, why: "Used S and σ; the statistic uses the variances." }] }),
        part({ label: "Critical value", cell: q20.cv, tone: "blue", answer: cc, formula: `=CHISQ.INV(1-${q20.a},${q20.n}-1)`,
          explain: `H0 : σ² ≤ ${V3} is rejected only by a large statistic: right tail, CHISQ.INV(1 − α, n − 1) = CHISQ.INV(0.95, ${N5 - 1}) = ${r4(cc)}.`,
          traps: [{ value: chisqInv(0.05, N5 - 1), why: "Used the left tail: H0 : σ² ≤ 225 is a right-tail test." }, { value: chisqInv(0.95, N5), why: "Used n degrees of freedom; it is n − 1." }, { value: chisqInv(0.975, N5 - 1), why: "Used α/2, but this test is one-tailed." }] }),
        part({ label: "p-value", cell: q20.p, tone: "blue", format: "prob", answer: pc, formula: `=1-CHISQ.DIST(${q20.st},${q20.n}-1,TRUE)`,
          explain: `Right tail: 1 − CHISQ.DIST(χ², ${N5 - 1}, TRUE) = ${r4(pc)}.`,
          traps: [{ value: 1 - pc, why: "Took the left tail: H0 : σ² ≤ 225 is a right-tail test." }, { value: 2 * pc, why: "Doubled it, but this test is one-tailed." }] }),
        { label: "Decision", cell: q20.d, tone: "pink", options: DECISIONS, answer: decide(rc), formula: DEC(rc),
          explain: `p = ${r4(pc)} ${rc ? "<" : ">"} 0.05 (χ² = ${r4(chi)} ${chi > cc ? ">" : "<"} ${r4(cc)}): ${rc ? "reject H0; evidence wait times are more variable than σ = 15" : "do not reject H0"}.` },
      ] },
      { n: 21, points: 2, lesson: 16, title: "Type I and Type II errors in context", parts: [
        written("(a) Type I error", q21a,
          `Rejecting H0 : σ² ≤ ${V3} when it is true: concluding that wait times are more variable than a standard deviation of ${SG3} minutes when they really are consistent enough, so the hospital might spend money reorganising triage for nothing. Its chance is α = 5%.`,
          [
            `Rejecting H0 : σ² ≤ ${V3} when it is actually true`,
            `Concluding waits are more variable than σ = ${SG3} minutes when they are not (e.g. needlessly changing triage)`,
            "Its probability (when H0 is true) is α = 0.05",
          ],
          "A Type I error is rejecting a true null hypothesis."),
        written("(b) Type II error", q21b,
          `Not rejecting H0 : σ² ≤ ${V3} when it is false: wait times really are more variable than the target, but the test finds no evidence of it, so the hospital does nothing and some patients keep waiting far longer than others.`,
          [
            `Not rejecting H0 : σ² ≤ ${V3} when it is actually false`,
            "The waits really are too variable but the test misses it, so the problem is left unfixed",
          ],
          "A Type II error is not rejecting a false null hypothesis."),
      ] },
      { n: 22, points: 1, lesson: 17, title: "A smaller significance", parts: [
        { label: "Answer", cell: q22, tone: "pink", options: ABCD, answer: "A", formula: "\"A\"",
          explain: `With α = 0.01 the critical values become ±NORM.S.INV(0.995) = ±2.576, further from 0 than ±1.96. The p-value (${r4(pz)}) depends only on the data, so it does not change; only the threshold it is compared with does.` },
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Two-sample tests [11]  (Lesson 18: paired T on the differences D, pooled T with equal variances)
// =====================================================================================================
const s4: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { before, after } = T6;
  const d = before.map((b, i) => b - after[i]);
  const R0 = 5, R9 = R0 + N6 - 1, RD = `M${R0}:M${R9}`;
  table(c, "J3", "Table 6");
  table(c, "J4", "Route"); table(c, "K4", "Before (h)", "center"); table(c, "L4", "After (h)", "center"); table(c, "M4", "D = Before − After", "center");
  col(c, "J", R0, before.map((_, i) => i + 1)); col(c, "K", R0, before); col(c, "L", R0, after);

  const md = mean(d), sd = sdS(d), t = md / (sd / Math.sqrt(N6)), tc = tinv(0.95, N6 - 1), p = 1 - tcdf(t, N6 - 1), rej = p < 0.05;
  const tFb = FB_MEAN / (FB_SD / Math.sqrt(N6)), pFb = 1 - tcdf(tFb, N6 - 1);
  if ((pFb < 0.05) !== rej) throw new Error("gen1123: the partial-credit values give a different decision");
  const sp2u = (varS(before) + varS(after)) / 2, tpu = (mean(before) - mean(after)) / Math.sqrt(2 * sp2u / N6), ppu = 1 - tcdf(tpu, 2 * N6 - 2);

  const { a, b } = T7;
  const df7 = NA + NB - 2, sp2 = ((NA - 1) * varS(a) + (NB - 1) * varS(b)) / df7;
  const t7 = (mean(a) - mean(b)) / Math.sqrt(sp2 * (1 / NA + 1 / NB)), tc7 = tinv(0.975, df7), p7 = pTwoT(t7, df7), rej7 = p7 < 0.05;

  w.say(
    `A shipping company installed routing software on ${N6} of its delivery routes. Table 6 shows each`,
    "route's average delivery time, in hours, in the month before and the month after the software",
    "was installed. Let D = Before − After, so D is positive if a route got faster.",
  );
  w.skip();
  w.ask(23, 1, "Complete the D column of Table 6.");
  w.skip();
  w.ask(24, 4,
    "Test the null hypothesis H0 : μ ≤ 0 with α = 0.05, where μ is the true mean of D.",
    "Note: if you could not complete the D column you can obtain partial credit for this question by",
    `using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`,
  );
  const q24 = { m: w.ans("Sample mean of D"), s: w.ans("Sample std dev of D"), n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  // ---- Table 7 ----
  const t7r = w.row;
  table(c, `J${t7r}`, "Table 7"); table(c, `J${t7r + 1}`, "Brand A (kWh)", "center"); table(c, `K${t7r + 1}`, "Brand B (kWh)", "center");
  col(c, "J", t7r + 2, a); col(c, "K", t7r + 2, b);
  const RA = `J${t7r + 2}:J${t7r + 1 + NA}`, RB = `K${t7r + 2}:K${t7r + 1 + NB}`;
  w.say(
    `A solar farm tests two brands of panel side by side. Table 7 shows the output (kWh) of ${NA}`,
    `Brand A panels and ${NB} Brand B panels on the same day. Assume the two populations have equal`,
    "variances.",
    "You may use the following formulae, where ν is the number of degrees of freedom:",
    "S_p² = ((n_A − 1)S_A² + (n_B − 1)S_B²)/(n_A + n_B − 2)",
    "T = (x̄_A − x̄_B)/√(S_p²(1/n_A + 1/n_B))        ν = n_A + n_B − 2",
  );
  w.skip();
  w.ask(25, 4,
    "Test the null hypothesis that the mean outputs of the two brands are equal with α = 0.05. You",
    "may use the Toolpak's t-Test: Two-Sample Assuming Equal Variances with Variable 1 Range =",
    `Brand A (J${t7r + 1}:J${t7r + 1 + NA}), Variable 2 Range = Brand B (K${t7r + 1}:K${t7r + 1 + NB}), Hypothesized Mean Difference 0,`,
    "Labels ticked, Alpha 0.05 and Output Range = cell P3.",
  );
  const q25 = { sp: w.ans("Pooled variance"), df: w.ans("Degrees of freedom"), st: w.ans("Test statistic"), lo: w.ans("Lower critical value"), hi: w.ans("Upper critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(26, 2,
    "Why is the test in Question 24 a paired test while the test in Question 25 is not? Why does",
    "pairing matter for the routes?",
  );
  const q26 = w.box("Your answer");

  const dParts: DPart[] = d.map((x, i) => part({
    label: `D, route ${i + 1}`, cell: `M${R0 + i}`, tone: "blue", answer: x, tol: 0.005, formula: `=K${R0 + i}-L${R0 + i}`,
    explain: i === 0 ? `=K5-L5, filled down: Before − After for each route (route 1: ${r2(x)}).` : `${before[i]} − ${after[i]} = ${r2(x)}.`,
    traps: [{ value: -x, why: "Took After − Before; D = Before − After." }],
  }));
  return {
    tab: "Two-sample tests", title: "Two-sample tests", items: w.items, cells: c,
    widths: { ...WIDTHS, 9: 15, 10: 15, 11: 11, 12: 19 },
    questions: [
      { n: 23, points: 1, lesson: 18, title: "The differences D", parts: dParts },
      { n: 24, points: 4, lesson: 18, title: "Paired test: T test on D, right tail", parts: [
        part({ label: "Sample mean of D", cell: q24.m, tone: "blue", answer: md, formula: `=AVERAGE(${RD})`, explain: `AVERAGE of the D column: x̄ = ${r4(md)} hours.`,
          traps: [{ value: -md, why: "Used After − Before." }] }),
        part({ label: "Sample std dev of D", cell: q24.s, tone: "blue", answer: sd, formula: `=STDEV.S(${RD})`, explain: `STDEV.S of the D column: S = ${r4(sd)}.`,
          traps: [{ value: sd * Math.sqrt((N6 - 1) / N6), why: "STDEV.P divides by n; use STDEV.S." }, { value: sd * sd, why: "That is the variance." }] }),
        part({ label: "n", cell: q24.n, tone: "pink", answer: N6, tol: 0, formula: `=COUNT(${RD})`, explain: `${N6} routes, so ${N6} differences.`,
          traps: [{ value: 2 * N6, why: "Counted both columns: one difference per route." }] }),
        part({ label: "alpha", cell: q24.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q24.st, tone: "blue", answer: t, alts: [tFb], formula: `=(${q24.m}-0)/(${q24.s}/SQRT(${q24.n}))`,
          explain: `T = (x̄ − 0)/(S/√n) = ${r4(md)}/(${r4(sd)}/√${N6}) = ${r4(t)} (partial credit x̄ = ${FB_MEAN}, S = ${FB_SD}: ${r4(tFb)}, also accepted).`,
          traps: [{ value: md / sd, why: "Divided by S instead of S/√n." }, { value: tpu, why: "Ran an unpaired two-sample test: the routes are paired, so test D." }] }),
        part({ label: "Critical value", cell: q24.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q24.a},${q24.n}-1)`,
          explain: `H0 : μ ≤ 0 is a right-tail test: T.INV(0.95, ${N6 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N6 - 1), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, 2 * N6 - 2), why: `Used ${2 * N6 - 2} degrees of freedom; paired data has n − 1 = ${N6 - 1}.` }, { value: normInv(0.95), why: "Used NORM.S.INV: σ is unknown, so T.INV." }] }),
        part({ label: "p-value", cell: q24.p, tone: "blue", format: "prob", answer: p, alts: [pFb], formula: `=1-T.DIST(${q24.st},${q24.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N6 - 1}, TRUE) = ${r4(p)} (partial-credit values give ${r4(pFb)}, also accepted).`,
          traps: [{ value: 1 - p, why: "Took the left tail: H0 : μ ≤ 0 is a right-tail test." }, { value: 2 * p, why: "Doubled it, but this test is one-tailed." }, { value: ppu, why: "That is an unpaired two-sample p-value: test the differences D." }] }),
        { label: "Decision", cell: q24.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `p = ${r4(p)} ${rej ? "<" : ">"} 0.05 (T = ${r4(t)} ${t > tc ? ">" : "<"} ${r4(tc)}): ${rej ? "reject H0; evidence the software made the routes faster" : "do not reject H0"}.` },
      ] },
      { n: 25, points: 4, lesson: 18, title: "Pooled T test, equal variances, two tails", parts: [
        part({ label: "Pooled variance", cell: q25.sp, tone: "blue", answer: sp2, formula: `=((COUNT(${RA})-1)*VAR.S(${RA})+(COUNT(${RB})-1)*VAR.S(${RB}))/(COUNT(${RA})+COUNT(${RB})-2)`,
          explain: `S_p² = (${NA - 1} × ${r4(varS(a))} + ${NB - 1} × ${r4(varS(b))})/${df7} = ${r4(sp2)}.`,
          traps: [{ value: (varS(a) + varS(b)) / 2, why: "Averaged the variances: with unequal sizes weight each by n − 1." }, { value: Math.sqrt(sp2), why: "That is S_p; the pooled variance is S_p²." }] }),
        part({ label: "Degrees of freedom", cell: q25.df, tone: "pink", answer: df7, tol: 0, formula: `=COUNT(${RA})+COUNT(${RB})-2`, explain: `ν = n_A + n_B − 2 = ${NA} + ${NB} − 2 = ${df7}.`,
          traps: [{ value: NA - 1, why: "That is one sample's n − 1; the pooled test has n_A + n_B − 2." }, { value: NA + NB - 1, why: "Subtract 2, one for each sample mean." }] }),
        part({ label: "Test statistic", cell: q25.st, tone: "blue", answer: t7, formula: `=(AVERAGE(${RA})-AVERAGE(${RB}))/SQRT(${q25.sp}*(1/COUNT(${RA})+1/COUNT(${RB})))`,
          explain: `T = (x̄_A − x̄_B)/√(S_p²(1/n_A + 1/n_B)) = (${r4(mean(a))} − ${r4(mean(b))})/√(${r4(sp2)} × (1/${NA} + 1/${NB})) = ${r4(t7)}.`,
          traps: [{ value: -t7, why: "Did B − A; the formula has x̄_A − x̄_B." }, { value: (mean(a) - mean(b)) / Math.sqrt(sp2), why: "Left out (1/n_A + 1/n_B)." }] }),
        part({ label: "Lower critical value", cell: q25.lo, tone: "blue", answer: -tc7, formula: `=T.INV(0.05/2,${q25.df})`, explain: `Equal means: two tails, T.INV(α/2, ${df7}) = ${r4(-tc7)}.`,
          traps: [{ value: tinv(0.05, df7), why: "Used α instead of α/2." }, { value: -normInv(0.975), why: "Used NORM.S.INV: the variances are unknown, so T.INV." }] }),
        part({ label: "Upper critical value", cell: q25.hi, tone: "blue", answer: tc7, formula: `=T.INV(1-0.05/2,${q25.df})`, explain: `T.INV(1 − α/2, ${df7}) = ${r4(tc7)}.`,
          traps: [{ value: tinv(0.95, df7), why: "Used α instead of α/2." }] }),
        part({ label: "p-value", cell: q25.p, tone: "blue", format: "prob", answer: p7, formula: t7 < 0 ? `=2*T.DIST(${q25.st},${q25.df},TRUE)` : `=2*(1-T.DIST(${q25.st},${q25.df},TRUE))`,
          explain: `Two tails and T is ${t7 < 0 ? "negative: 2·T.DIST(T, ν, TRUE)" : "positive: 2·(1 − T.DIST(T, ν, TRUE))"} = ${r4(p7)}.`,
          traps: [{ value: p7 / 2, why: "Gave one tail: equal means is two-tailed." }, { value: 2 - p7, why: "Doubled the wrong side." }] }),
        { label: "Decision", cell: q25.d, tone: "pink", options: DECISIONS, answer: decide(rej7), formula: DEC(rej7),
          explain: `p = ${r4(p7)} ${rej7 ? "<" : ">"} 0.05 (T = ${r4(t7)} ${Math.abs(t7) > tc7 ? "outside" : "inside"} ±${r4(tc7)}): ${rej7 ? "reject H0; the brands' mean outputs differ" : "do not reject H0"}.` },
      ] },
      { n: 26, points: 2, lesson: 18, title: "Paired or unpaired", parts: [
        written("Paired vs unpaired", q26,
          `In Question 24 the same ${N6} routes are measured twice, so each Before is linked to its own After and the two columns are not independent; we test the differences D. In Question 25 the Brand A and Brand B panels are different panels with no natural partner (even the sample sizes differ), so the samples are independent. Pairing matters for the routes because long routes are slow both before and after: taking D removes these route-to-route differences and leaves the effect of the software. An unpaired test would count the big spread between routes as noise and would not reject (one-tailed p ≈ ${r2(ppu)}), while the paired test gives p ≈ ${r3(p)}.`,
          [
            `Q24: the same ${N6} routes are measured before and after, so the data are paired (dependent); test D`,
            `Q25: different panels from two brands (sizes ${NA} and ${NB}), no partner for each panel: independent, unpaired samples`,
            "D removes the route-to-route differences (long vs short routes), leaving the effect of the software",
            `Unpaired on the route data would miss the improvement (p ≈ ${r2(ppu)} vs ${r3(p)} paired)`,
          ],
          "His Midterm 3 syllabus: know the difference between an unpaired and a paired two-sample."),
      ] },
    ],
  };
})();

// =====================================================================================================
// 5. Regression [21]  (Lessons 20–22: chart, line of best fit, residuals, SST/SSE/SSR, R², slope test, LINE)
// =====================================================================================================
const s5: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { mil, price, s: o } = CARS;
  const [b0, b1] = o.b;
  const first = 5, last = first + NC - 1, df = NC - 2;
  const Y = `K${first}:K${last}`, X = `L${first}:L${last}`;
  table(c, "J3", "Table 8");
  ["Car", "Price ($000)", "Mileage (000 mi)", "Prediction", "Residual"].forEach((h, j) => table(c, `${"JKLMN"[j]}4`, h, "center"));
  col(c, "J", first, mil.map((_, i) => i + 1)); col(c, "K", first, price); col(c, "L", first, mil);
  const kTop = o.resid.indexOf(Math.max(...o.resid));
  const ox = ols([price], mil);
  const seB1 = o.se[1], t = o.t[1], tc = tinv(1 - 0.01 / 2, df), rej = Math.abs(t) > tc;
  const pred60 = b0 + b1 * X60;

  w.say(
    `Table 8 shows ${NC} used cars of the same model for sale at a dealer: each car's price, in thousands of`,
    "dollars, and its mileage, in thousands of miles. Mileage is the predictor x and price is the",
    "response y.",
  );
  w.skip();
  w.ask(27, 2,
    "Produce an appropriate chart showing how the price depends on the mileage, and include a",
    "trendline. Insert it to the right of Table 8, from cell P3.",
  );
  w.skip();
  w.ask(28, 3,
    "Find the y-intercept β₀ and the slope β₁ of the line of best fit, and use them to predict the",
    "price of a car of this model with 60,000 miles.",
  );
  const q28 = { b0: w.ans("y-intercept"), b1: w.ans("slope"), p: w.ans("Predicted price ($000)") };
  w.skip();
  w.ask(29, 2, "Interpret your slope and your y-intercept in the context of these cars.");
  const q29 = w.box("Your answer");
  w.skip();
  w.ask(30, 2, "Using your y-intercept and slope, complete the Prediction and Residual columns of Table 8.");
  w.skip();
  w.ask(31, 1, `Car ${kTop + 1} has the largest residual in Table 8. What does its residual tell a buyer about`, "this car?");
  const q31 = w.box("Your answer", 3);
  w.skip();
  w.ask(32, 3,
    "Use the Regression feature of the Data Analysis Toolpak or Excel formulas to find SST, SSE, SSR,",
    "the standard error and the R-squared score. Toolpak settings: Input Y Range = Price",
    `(K4:K${last}), Input X Range = Mileage (L4:L${last}), Labels ticked, the default 95% confidence level`,
    "(leave the Confidence Level box unticked) and Output Range = cell P25.",
  );
  const q32 = { sst: w.ans("SST"), sse: w.ans("SSE"), ssr: w.ans("SSR"), se: w.ans("Standard error"), r2: w.ans("R-squared") };
  w.skip();
  w.ask(33, 2, "Interpret your R-squared score and your standard error for the dealer.");
  const q33 = w.box("Your answer");
  w.skip();
  w.say(
    "We will test the null hypothesis that there is no linear relationship between mileage and price,",
    "i.e. that the true slope is zero, H0 : β₁ = 0.",
  );
  w.skip();
  w.ask(34, 4, "Perform a critical value test of this null hypothesis with α = 0.01.");
  const q34 = { a: w.ans("alpha"), df: w.ans("Degrees of freedom"), se: w.ans("Std error of the slope"), st: w.ans("Test statistic"), lo: w.ans("Lower critical value"), hi: w.ans("Upper critical value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(35, 2,
    "Before trusting the test in Question 34, which assumptions must the residuals satisfy (LINE)? For",
    "each one, say which residual chart you would use to check it and what you would hope to see.",
  );
  const q35 = w.box("Your answer");

  const preds: DPart[] = [], res: DPart[] = [];
  for (let i = 0; i < NC; i++) {
    const r = first + i;
    preds.push(part({ label: `Prediction, car ${i + 1}`, cell: `M${r}`, tone: "blue", answer: o.fitted[i], formula: `=$${q28.b0.replace(/(\d+)/, "$$$1")}+$${q28.b1.replace(/(\d+)/, "$$$1")}*L${r}`,
      explain: i === 0 ? "ŷ = β₀ + β₁x with the y-intercept and slope cells locked ($), filled down." : `${r3(b0)} + (${r4(b1)}) × ${mil[i]} = ${r3(o.fitted[i])}.`,
      traps: [{ value: b1 + b0 * mil[i], why: "Swapped the intercept and the slope." }] }));
    res.push(part({ label: `Residual, car ${i + 1}`, cell: `N${r}`, tone: "blue", answer: o.resid[i], formula: `=K${r}-M${r}`,
      explain: i === 0 ? "Residual εᵢ = yᵢ − ŷᵢ (observed − predicted), filled down." : `${price[i]} − ${r3(o.fitted[i])} = ${r3(o.resid[i])}.`,
      traps: [{ value: -o.resid[i], why: "Did predicted − observed: the residual is observed − predicted." }] }));
  }
  const slopeSE = `(STEYX(${Y},${X})/SQRT(DEVSQ(${X})))`;
  return {
    tab: "Regression", title: "Regression", items: w.items, cells: c,
    widths: { ...WIDTHS, 9: 7, 10: 13, 11: 16, 12: 13, 13: 13 },
    questions: [
      { n: 27, points: 2, lesson: 20, title: "Scatter chart with a trendline", parts: [],
        unmarked: `A scatter (XY) chart with mileage on the horizontal axis (the predictor x) and price on the vertical axis (the response y), markers only, a linear trendline, a title and axis titles with units ("Mileage (000 miles)", "Price ($000)"). The trendline should read y = ${r3(b1)}x + ${r3(b0)}, sloping down.` },
      { n: 28, points: 3, lesson: 20, title: "Line of best fit and a prediction", parts: [
        part({ label: "y-intercept", cell: q28.b0, tone: "blue", answer: b0, formula: `=INTERCEPT(${Y},${X})`, explain: `INTERCEPT(Price, Mileage) = ${r4(b0)}: y first, then x.`,
          traps: [{ value: ox.b[0], why: "Swapped x and y: price (y) depends on mileage (x)." }] }),
        part({ label: "slope", cell: q28.b1, tone: "blue", answer: b1, tol: 0.0005, formula: `=SLOPE(${Y},${X})`, explain: `SLOPE(Price, Mileage) = ${r4(b1)} ($000 per 1,000 miles).`,
          traps: [{ value: ox.b[1], why: "Swapped x and y: SLOPE wants the price (y) column first." }] }),
        part({ label: "Predicted price ($000)", cell: q28.p, tone: "blue", answer: pred60, formula: `=${q28.b0}+${q28.b1}*${X60}`,
          explain: `Mileage is in thousands, so x = ${X60}: ${r3(b0)} + (${r4(b1)}) × ${X60} = ${r3(pred60)}, about $${Math.round(pred60 * 1000).toLocaleString("en-US")}.`,
          traps: [{ value: b0 + b1 * X60 * 1000, why: "Used x = 60000: mileage is in thousands, so x = 60." }, { value: b1 * X60, why: "Forgot the y-intercept." }] }),
      ] },
      { n: 29, points: 2, lesson: 20, title: "Interpreting the slope and intercept", parts: [
        written("Interpret slope and intercept", q29,
          `Slope: each extra 1,000 miles lowers the predicted price by about ${r3(-b1)} thousand dollars, i.e. about $${Math.round(-b1 * 1000)}. Y-intercept: the model predicts a price of about ${r2(b0)} thousand dollars ($${Math.round(b0 * 1000).toLocaleString("en-US")}) for a car of this model with 0 miles; no car in the table has under ${Math.floor(Math.min(...mil))},000 miles, so this is an extrapolation, a rough 'nearly new' price.`,
          [
            `Slope ${r3(b1)}: each extra 1,000 miles lowers the predicted price by about $${Math.round(-b1 * 1000)} (units: $000 per 000 miles)`,
            `Intercept ${r2(b0)}: the predicted price of a car with 0 miles, about $${Math.round(b0 * 1000).toLocaleString("en-US")}`,
            `x = 0 is outside the data (smallest mileage ${Math.min(...mil)} thousand), so the intercept is an extrapolation to be used with care`,
          ],
          "His Lesson 20: y = β₀ + β₁x; read each coefficient in the units of the data."),
      ] },
      { n: 30, points: 2, lesson: 20, title: "Predictions and residuals", parts: [...preds, ...res] },
      { n: 31, points: 1, lesson: 22, title: "One car's residual", parts: [
        written("What the residual means", q31,
          `Car ${kTop + 1}'s residual is +${r3(o.resid[kTop])}: it is listed about $${Math.round(o.resid[kTop] * 1000).toLocaleString("en-US")} above the price the line predicts for a car with ${mil[kTop]},000 miles. It sits above the line, so it looks expensive for its mileage, unless something the model ignores (condition, age, extras) explains it.`,
          [
            `Residual = observed − predicted = +${r3(o.resid[kTop])}, i.e. about $${Math.round(o.resid[kTop] * 1000).toLocaleString("en-US")}`,
            `The car is priced above what the model predicts for ${mil[kTop]},000 miles (above the line): expensive for its mileage`,
            "The model only uses mileage; condition, age or extras could explain the gap",
          ],
          "His Lesson 22: \"The Babson residual is large and positive: Babson graduates are hugely outperforming the model.\""),
      ] },
      { n: 32, points: 3, lesson: 21, title: "SST, SSE, SSR, standard error and R²", parts: [
        part({ label: "SST", cell: q32.sst, tone: "blue", answer: o.sst, formula: `=DEVSQ(${Y})`, explain: `SST = Σ(yᵢ − ȳ)² = DEVSQ of the prices = ${r3(o.sst)} (the Toolpak's Total SS).`,
          traps: [{ value: o.ssr, why: "That is SSR (Regression SS)." }, { value: o.sse, why: "That is SSE (Residual SS)." }] }),
        part({ label: "SSE", cell: q32.sse, tone: "blue", answer: o.sse, formula: `=DEVSQ(${Y})*(1-RSQ(${Y},${X}))`, explain: `SSE = Σ(yᵢ − ŷᵢ)² = SUMSQ of the residual column = ${r3(o.sse)} (Residual SS).`,
          traps: [{ value: o.ssr, why: "That is SSR (Regression SS); SSE is the Residual row." }] }),
        part({ label: "SSR", cell: q32.ssr, tone: "blue", answer: o.ssr, formula: `=${q32.sst}-${q32.sse}`, explain: `SSR = SST − SSE = Σ(ŷᵢ − ȳ)² = ${r3(o.ssr)} (Regression SS).`,
          traps: [{ value: o.sse, why: "That is SSE (Residual SS)." }] }),
        part({ label: "Standard error", cell: q32.se, tone: "blue", answer: o.s, formula: `=SQRT(${q32.sse}/(COUNT(${X})-2))`, explain: `√(SSE/(n − 2)) = √(${r3(o.sse)}/${df}) = ${r4(o.s)} (=STEYX, the Toolpak's Standard Error).`,
          traps: [{ value: Math.sqrt(o.sse / (NC - 1)), why: "Divided by n − 1; it is n − 2." }, { value: seB1, why: "That is the slope's standard error (Mileage row), not the regression's." }] }),
        part({ label: "R-squared", cell: q32.r2, tone: "blue", format: "prob", answer: o.r2, formula: `=${q32.ssr}/${q32.sst}`, explain: `R² = SSR/SST = ${r4(o.r2)} (=RSQ).`,
          traps: [{ value: Math.sqrt(o.r2), why: "That is Multiple R." }, { value: o.sse / o.sst, why: "That is SSE/SST = 1 − R²." }] }),
      ] },
      { n: 33, points: 2, lesson: 21, title: "Interpreting R² and the standard error", parts: [
        written("Interpret R² and SE", q33,
          `R² = ${r3(o.r2)}: about ${Math.round(o.r2 * 100)}% of the variation in these cars' prices is explained by their mileage; the rest comes from other things (age, condition, options). The standard error ${r3(o.s)} means the line's predictions are typically about $${Math.round(o.s * 1000).toLocaleString("en-US")} away from the actual prices.`,
          [
            `R² = ${r3(o.r2)}: about ${Math.round(o.r2 * 100)}% of the variation in price is explained by mileage (a ${o.r2 > 0.7 ? "fairly good" : "moderate"} linear model)`,
            "The remaining variation is due to other factors (age, condition, options)",
            `Standard error ${r3(o.s)} ($000): predictions are on average about $${Math.round(o.s * 1000).toLocaleString("en-US")} away from the actual price`,
          ],
          "His Lesson 22: \"R² = 0.43: only 43% of total variation is explained by the model\"; \"on average, the model's prediction is $13k away\"."),
      ] },
      { n: 34, points: 4, lesson: 22, title: "Slope test with critical values", parts: [
        part({ label: "alpha", cell: q34.a, tone: "pink", answer: 0.01, tol: 0, formula: "=0.01", explain: "Given: α = 0.01." }),
        part({ label: "Degrees of freedom", cell: q34.df, tone: "pink", answer: df, tol: 0, formula: `=COUNT(${X})-2`, explain: `n − 2 = ${df}.`,
          traps: [{ value: NC - 1, why: "The slope test has n − 2 degrees of freedom." }] }),
        part({ label: "Std error of the slope", cell: q34.se, tone: "pink", answer: seB1, tol: 0.0005, formula: `=${slopeSE}`, explain: `The Standard Error in the Mileage row of the coefficients table: ${r4(seB1)} (= STEYX/√DEVSQ(x)).`,
          traps: [{ value: o.s, why: "That is the regression's standard error; use the Mileage row's Standard Error." }, { value: o.se[0], why: "That is the Intercept row." }] }),
        part({ label: "Test statistic", cell: q34.st, tone: "pink", answer: t, formula: `=SLOPE(${Y},${X})/${slopeSE}`, explain: `t = slope ÷ its standard error = ${r4(b1)}/${r4(seB1)} = ${r4(t)} (the t Stat in the Mileage row).`,
          traps: [{ value: o.t[0], why: "Used the Intercept row; the test is about the slope." }, { value: -t, why: "Lost the sign: the slope is negative, so t is negative." }] }),
        part({ label: "Lower critical value", cell: q34.lo, tone: "blue", answer: -tc, formula: `=T.INV(${q34.a}/2,${q34.df})`, explain: `Two tails (H0 : β₁ = 0): T.INV(α/2, ${df}) = ${r4(-tc)}.`,
          traps: [{ value: tinv(0.01, df), why: "Used α instead of α/2." }, { value: tinv(0.005, NC - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: -normInv(0.995), why: "Used NORM.S.INV: the slope test uses t with n − 2 df." }] }),
        part({ label: "Upper critical value", cell: q34.hi, tone: "blue", answer: tc, formula: `=T.INV(1-${q34.a}/2,${q34.df})`, explain: `T.INV(1 − α/2, ${df}) = ${r4(tc)}.`,
          traps: [{ value: tinv(0.99, df), why: "Used α instead of α/2." }] }),
        { label: "Decision", cell: q34.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `t = ${r4(t)} is ${rej ? "outside" : "inside"} ±${r4(tc)}: ${rej ? "reject H0; overwhelming evidence that price depends on mileage" : "do not reject H0"}.` },
      ] },
      { n: 35, points: 2, lesson: 22, title: "The LINE assumptions and their charts", parts: [
        written("LINE assumptions", q35,
          "Linearity: in the (mileage, residual) chart the residuals should average zero at every mileage, with no curve. Independence: the ordered residual chart (residuals in car order) should show no pattern. Normality: a histogram of the residuals should look like a bell curve centred at 0. Equal variances: in the (mileage, residual) chart the spread of the residuals should be the same for low and high mileage, with no funnel.",
          [
            "Linearity: (mileage, residual) chart, residuals centred on 0 with no curve",
            "Independence: ordered residual chart, no pattern or runs",
            "Normality: histogram of residuals, roughly a bell shape centred at 0",
            "Equal variances: (mileage, residual) chart, the same spread at low and high mileage (no funnel)",
          ],
          "The final announcement: know LINE and assess it with a residual histogram and a predictor-residual chart (plus his ordered residual chart)."),
      ] },
    ],
  };
})();

// =====================================================================================================
// 6. Multiple regression [10]  (Lesson 23: Toolpak coefficients, prediction, p-values, adjusted R²)
// =====================================================================================================
const s6: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { mil, age, price, s: red, f: o } = CARS;
  const [b0, b1, b2] = o.b;
  const first = 5, last = first + NC - 1;
  const Y = `K${first}:K${last}`, X1 = `L${first}:L${last}`;
  table(c, "J3", "Table 9");
  ["Car", "Price ($000)", "Mileage (000 mi)", "Age (years)"].forEach((h, j) => table(c, `${"JKLM"[j]}4`, h, "center"));
  col(c, "J", first, mil.map((_, i) => i + 1)); col(c, "K", first, price); col(c, "L", first, mil); col(c, "M", first, age);
  const pred = b0 + b1 * M45 + b2 * A4;
  const sig = (p: number) => p < 0.05;
  const which = sig(o.p[1]) && sig(o.p[2]) ? "Both" : sig(o.p[1]) ? "Mileage" : sig(o.p[2]) ? "Age" : "Neither";
  const better = o.adj > red.adj ? "Full" : "Reduced";
  const rr = correl(mil, age);

  w.say(
    `Table 9 repeats the ${NC} cars of Table 8 and adds each car's age in years. The dealer suspects that age,`,
    "not only mileage, lowers the price.",
  );
  w.skip();
  w.ask(36, 3,
    "Perform a multiple regression of price on mileage and age with the Data Analysis Toolpak and",
    "write the intercept and the two coefficients into the cells provided. Toolpak settings: Input Y",
    `Range = Price (K4:K${last}), Input X Range = Mileage and Age together (L4:M${last}), Labels ticked,`,
    "the default 95% confidence level (leave the Confidence Level box unticked) and Output Range =",
    "cell P3.",
  );
  const q36 = { b0: w.ans("Intercept"), b1: w.ans("Mileage coefficient"), b2: w.ans("Age coefficient") };
  w.skip();
  w.ask(37, 1, `What price does the model predict for a car with ${M45},000 miles that is ${A4} years old?`);
  const q37 = w.ans("Predicted price ($000)");
  w.skip();
  w.ask(38, 2,
    "Give the p-values of the mileage and age coefficients from your Toolpak output, and say which",
    "of the two variables are significant at α = 0.05.",
  );
  const q38 = { p1: w.ans("p-value of Mileage"), p2: w.ans("p-value of Age"), w: w.ans("Significant at 5%", "Write Both, Mileage, Age or Neither") };
  w.skip();
  w.ask(39, 2,
    "Call the model with mileage and age the full model, and the model with mileage only (Table 8)",
    "the reduced model. Give the Adjusted R Square of each, from the Toolpak outputs of Questions 36",
    "and 32 (if you used formulas in Question 32, run its Toolpak regression now). Which model has",
    "the higher adjusted R²?",
  );
  const q39 = { full: w.ans("Adj. R² (full model)"), red: w.ans("Adj. R² (reduced model)"), w: w.ans("Higher adjusted R²", "Write Full or Reduced") };
  w.skip();
  w.ask(40, 2,
    "Interpret the mileage coefficient in your multiple regression. Why is it different from the slope you",
    "found in Question 28?",
  );
  const q40 = w.box("Your answer");

  return {
    tab: "Multiple regression", title: "Multiple regression", items: w.items, cells: c,
    widths: { ...WIDTHS, 9: 7, 10: 13, 11: 16, 12: 12 },
    questions: [
      { n: 36, points: 3, lesson: 23, title: "Toolpak multiple regression: coefficients", parts: [
        part({ label: "Intercept", cell: q36.b0, tone: "pink", answer: b0, formula: num(b0), explain: `The Intercept row of the Coefficients column: ${r4(b0)}. Input Y Range = Price (K4:K${last}), Input X Range = Mileage and Age together (L4:M${last}), Labels ticked.` }),
        part({ label: "Mileage coefficient", cell: q36.b1, tone: "pink", answer: b1, tol: 0.0005, formula: num(b1), explain: `The Mileage row: ${r4(b1)} ($000 per 1,000 miles, holding age fixed).`,
          traps: [{ value: red.b[1], why: "That is the slope from mileage alone (Question 28); read the multiple regression's row." }] }),
        part({ label: "Age coefficient", cell: q36.b2, tone: "pink", answer: b2, tol: 0.0005, formula: num(b2), explain: `The Age row: ${r4(b2)} ($000 per year, holding mileage fixed).` }),
      ] },
      { n: 37, points: 1, lesson: 23, title: "Prediction from a multiple regression", parts: [
        part({ label: "Predicted price ($000)", cell: q37, tone: "blue", answer: pred, formula: `=${q36.b0}+${q36.b1}*${M45}+${q36.b2}*${A4}`,
          explain: `ŷ = β₀ + β₁ × ${M45} + β₂ × ${A4} = ${r3(pred)} (mileage in thousands, so ${M45}).`,
          traps: [{ value: b0 + b1 * M45, why: "Left out the age term." }, { value: b0 + b1 * M45 * 1000 + b2 * A4, why: `Used ${M45 * 1000}: mileage is in thousands, so ${M45}.` }, { value: red.b[0] + red.b[1] * M45, why: "Used the simple model; use the multiple regression's coefficients." }] }),
      ] },
      { n: 38, points: 2, lesson: 23, title: "p-values of the coefficients", parts: [
        part({ label: "p-value of Mileage", cell: q38.p1, tone: "pink", format: "prob", answer: o.p[1], formula: num(o.p[1]), explain: `The P-value in the Mileage row: ${o.p[1].toExponential(3)} (t on n − 3 = ${NC - 3} df).`,
          traps: [{ value: o.p[0], why: "That is the Intercept's p-value." }, { value: red.p[1], why: "That is the simple regression's p-value." }] }),
        part({ label: "p-value of Age", cell: q38.p2, tone: "pink", format: "prob", answer: o.p[2], formula: num(o.p[2]), explain: `The P-value in the Age row: ${o.p[2].toExponential(3)}.`,
          traps: [{ value: o.p[0], why: "That is the Intercept's p-value." }] }),
        { label: "Significant at 5%", cell: q38.w, tone: "pink", options: ["Both", "Mileage", "Age", "Neither"], answer: which, formula: `"${which}"`,
          explain: `Both p-values (${o.p[1].toExponential(2)} and ${o.p[2].toExponential(2)}) are below 0.05, so each variable adds explanatory power given the other.` },
      ] },
      { n: 39, points: 2, lesson: 23, title: "Adjusted R² and comparing models", parts: [
        part({ label: "Adj. R² (full model)", cell: q39.full, tone: "pink", format: "prob", answer: o.adj, formula: num(o.adj), explain: `Adjusted R Square = 1 − (1 − R²)(n − 1)/(n − k − 1) with k = 2: ${r4(o.adj)} (R Square ${r4(o.r2)}).`,
          traps: [{ value: o.r2, why: "That is R Square; the adjusted one is the next line." }] }),
        part({ label: "Adj. R² (reduced model)", cell: q39.red, tone: "pink", format: "prob", answer: red.adj, formula: `=1-(1-RSQ(${Y},${X1}))*(${NC}-1)/(${NC}-2)`,
          explain: `The simple regression's Adjusted R Square: 1 − (1 − ${r4(red.r2)}) × ${NC - 1}/${NC - 2} = ${r4(red.adj)}.`,
          traps: [{ value: red.r2, why: "That is R Square; the adjusted one is the next line." }] }),
        { label: "Higher adjusted R²", cell: q39.w, tone: "pink", options: ["Full", "Reduced"], answer: better, formula: `"${better}"`,
          explain: `${better}: adding age raises the adjusted R² from ${r4(red.adj)} to ${r4(o.adj)}, so age is worth including even after the penalty for an extra variable.` },
      ] },
      { n: 40, points: 2, lesson: 23, title: "The mileage coefficient, with and without age", parts: [
        written("Interpret the mileage coefficient", q40,
          `Holding age fixed, each extra 1,000 miles lowers the predicted price by about $${Math.round(-b1 * 1000)}. In Question 28 the slope was ${r3(red.b[1])}, about $${Math.round(-red.b[1] * 1000)} per 1,000 miles, because older cars also tend to have more miles (correlation ${r2(rr)}): the simple slope picks up the effect of age as well as mileage. Once age is in the model, the mileage coefficient only measures the effect of mileage among cars of the same age, so it is smaller.`,
          [
            `Holding age fixed, each extra 1,000 miles lowers the predicted price by about $${Math.round(-b1 * 1000)} (${r3(b1)} in $000)`,
            `The simple slope was ${r3(red.b[1])} (about $${Math.round(-red.b[1] * 1000)} per 1,000 miles): larger in size`,
            `Mileage and age are related (older cars have more miles, correlation ${r2(rr)}), so the simple slope also carries the effect of age`,
            "With age in the model, the coefficient is the effect of mileage alone (at the same age)",
          ],
          "Lesson 23: a coefficient is the change in predicted y per unit of its x, holding all the other x's fixed."),
      ] },
    ],
  };
})();

export const GEN_1123: DPaper = {
  id: "dx:gen1123",
  title: "Practice exam: Lessons 11–23",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 11–23 (AQM Prep)",
  file: "AQM-Practice-exam-L11-23",
  minutes: 120,
  inSheet: true,
  instructions: [
    "This exam is 2 hours long.",
    "You are permitted to bring a double-sided handwritten note-sheet on standard letter size paper.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "For hypothesis testing simply write R for reject and DR for don't reject.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [s1, s2, s3, s4, s5, s6],
};
