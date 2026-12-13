// Final practice test 2: the balance of THIS final (Wed 16 Dec 2026, 2 hours, 90 points). The professor's
// announcement says roughly one third Exam 1 material, one third Exam 2 material and one third regression, so
// unlike dx:final (a copy of last spring's final, ~62 points of Exam 1 material) the points are split 30/30/30:
//   Exam 1 third  [30]  1 Descriptive statistics [12]  2 Linear models [5]  3 Probability [13]
//   Exam 2 third  [30]  4 Confidence intervals [12]  5 Hypothesis testing [14]  6 Two-sample tests [4]
//   Regression    [30]  7 Regression [21] (Lessons 20–22)  8 Multiple regression [9] (Lesson 23)
// Same kit and layout as the other papers (question numbers in column B, "Table k" headers, blue = formula,
// pink = just the answer). New scenarios and numbers, every one fixed by a mulberry32 seed, and every answer
// computed here from the data (least squares by regkit.ts; t tails by regkit's incomplete beta).
// The professor's conventions: one-tail functions only (NORM.S.DIST, T.DIST(…,TRUE), CHISQ.DIST, .INV), a
// two-tailed p-value chosen by the sign of the statistic (2·DIST if negative, 2·(1 − DIST) if positive), never
// T.DIST.2T or ABS; SSE = Residual SS, SSR = Regression SS, SST = Total SS, R² = SSR/SST,
// standard error = √(SSE/(n − 2)); the slope test uses t on n − 2 degrees of freedom.
import { qn, table, label, hint, data, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, int, round, tolFor } from "../lessons/kit.ts";
import { ols, tinv, tcdf, meanOf } from "../lessons/regkit.ts";
import { normCdf, normInv, chisqCdf, chisqInv } from "../stats.ts";

// ---------- local helpers ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
/** PERCENTILE.EXC / QUARTILE.EXC: rank p(n + 1). */
function pctExc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length + 1) - 1; const lo = Math.floor(h); return s[lo] + (h - lo) * (s[lo + 1] - s[lo]); }
/** PERCENTILE.INC / QUARTILE.INC: rank 1 + p(n − 1). */
function pctInc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length - 1); const lo = Math.floor(h); return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; }
const nd = (x: number, m: number, s: number) => normCdf((x - m) / s);
const ninv = (p: number, m: number, s: number) => m + s * normInv(p);
/** A part, dropping any trap that sits too close to the answer (checkPaper rejects those). */
function part(p: DPart): DPart {
  if (!p.traps) return p;
  const tol = tolFor(p);
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && Math.abs(t.value - Number(p.answer)) > tol * 1.5 + 1e-12);
  const q = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
/** A typed number as a key formula, at full precision. */
const num = (v: number) => `=${String(v)}`;
const r4 = (x: number) => round(x, 4);
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const ID = ["I", "D"];
const ASSUME = ["Linearity", "Independence", "Normality", "Equal variances", "None"];
const ERRS = ["None", "I", "II", "Depends on alpha"];

// =====================================================================================================
// 1. Descriptive statistics [12]  (Lessons 2–4: COUNTIF/SUMIF, a chart, VAR.S, PERCENTILE.EXC, QUARTILE.EXC, IF)
// =====================================================================================================
const SHIP = ["Standard", "Express", "Next day"];
const N1 = 60, O0 = 5, O1 = O0 + N1 - 1; // Table 1 rows 5..64
const FREE = 75, FEE = 4.99;
const ORDERS = (() => {
  const rng = mulberry32(20261601);
  for (let k = 0; k < 1000; k++) {
    const opt = Array.from({ length: N1 }, () => { const u = rng(); return u < 0.55 ? SHIP[0] : u < 0.85 ? SHIP[1] : SHIP[2]; });
    const val = Array.from({ length: N1 }, () => Math.min(259.99, Math.max(6.99, round(Math.exp(Math.log(52) + 0.55 * gauss(rng)), 2))));
    if (val.some((v) => Math.abs(v - FREE) < 0.005)) continue;
    if (SHIP.some((o) => opt.filter((x) => x === o).length < 6)) continue;
    if (new Set(val).size < N1) continue;
    return { opt, val };
  }
  throw new Error("final2: no order data");
})();

const desc: DSection = (() => {
  const { opt, val } = ORDERS;
  const c: Record<string, Cell> = {};
  const K = `$K$${O0}:$K$${O1}`, L = `$L$${O0}:$L$${O1}`, Lr = `L${O0}:L${O1}`;
  // Table 1 (the data) on the right, as on his sheets.
  table(c, "J3", "Table 1");
  table(c, "J4", "Order"); table(c, "K4", "Shipping option"); table(c, "L4", "Order value ($)"); table(c, "M4", "Shipping fee ($)");
  col(c, "J", O0, opt.map((_, i) => i + 1)); col(c, "K", O0, opt, "left"); col(c, "L", O0, val);
  // Q1: Table 2
  qn(c, 1, 3); table(c, "D3", "Table 2");
  table(c, "D4", "Shipping option"); table(c, "E4", "Number of orders", "center"); table(c, "F4", "Total value ($)", "center");
  SHIP.forEach((s, i) => data(c, `D${5 + i}`, s, "left"));
  const t2: DPart[] = [];
  SHIP.forEach((s, i) => {
    const r = 5 + i;
    const n = opt.filter((x) => x === s).length, tot = sum(val.filter((_, j) => opt[j] === s));
    t2.push(part({ label: `${s}: number of orders`, cell: `E${r}`, tone: "blue", answer: n, tol: 0, formula: `=COUNTIF(${K},D${r})`,
      explain: `COUNTIF on the Shipping option column: ${n} of the 60 orders went ${s}.` }));
    t2.push(part({ label: `${s}: total value`, cell: `F${r}`, tone: "blue", answer: tot, tol: 0.005, formula: `=SUMIF(${K},D${r},${L})`,
      explain: `SUMIF: add the order values whose shipping option is ${s} (${round(tot, 2)}).`,
      traps: [{ value: sum(val), why: "Summed every order: SUMIF only adds the rows whose option matches." }] }));
  });
  // Q2: chart
  qn(c, 2, 10); hint(c, "D10", "Insert the chart for Question 2 here.");
  // Q3: descriptive measures
  qn(c, 3, 26);
  const MEAS = ["Mean", "Variance", "90th percentile", "Interquartile range"];
  MEAS.forEach((m, i) => label(c, `D${26 + i}`, m));
  const m = mean(val), v = varS(val);
  const p90 = pctExc(val, 0.9), p90i = pctInc(val, 0.9);
  const iqr = pctExc(val, 0.75) - pctExc(val, 0.25), iqrI = pctInc(val, 0.75) - pctInc(val, 0.25);
  const vP = v * (N1 - 1) / N1;
  // Q4: IF column
  qn(c, 4, 31); hint(c, "D31", "Fill in the Shipping fee column of Table 1 (column M).");
  const fees: DPart[] = val.map((x, i) => part({
    label: `Shipping fee, order ${i + 1}`, cell: `M${O0 + i}`, tone: "blue", answer: x >= FREE ? 0 : FEE, tol: 0,
    formula: `=IF(L${O0 + i}>=${FREE},0,${FEE})`,
    explain: i === 0 ? `=IF(L5>=75,0,4.99), filled down: free shipping from $75, otherwise $4.99.` : `Order value ${x} is ${x >= FREE ? "at least $75, so free" : "under $75, so $4.99"}.`,
  }));
  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: "Table 1 shows 60 orders placed with an online bookshop: the shipping option the customer chose (Standard, Express or Next day) and the value of the order in dollars." },
      { kind: "q", n: 1, text: "Complete Table 2, showing the number of orders and the total value of the orders for each shipping option.", points: 3 },
      { kind: "q", n: 2, text: "Insert an appropriate chart in the space provided which shows the share of all orders that each shipping option accounts for.", points: 3 },
      { kind: "q", n: 3, text: "Find the mean, the variance, the 90th percentile and the interquartile range of the order values.", points: 4 },
      { kind: "q", n: 4, text: `Orders worth $${FREE} or more ship free; every other order pays a shipping fee of $${FEE}. Complete the Shipping fee column of Table 1.`, points: 2 },
    ],
    cells: c, widths: { 3: 20, 4: 16, 5: 15, 10: 15, 11: 14, 12: 15 },
    questions: [
      { n: 1, points: 3, lesson: 2, title: "Counts and totals with COUNTIF and SUMIF", parts: t2 },
      { n: 2, points: 3, lesson: 3, title: "Chart of each option's share", parts: [],
        unmarked: `A pie chart of the three counts in Table 2 (Standard ${opt.filter((x) => x === SHIP[0]).length}, Express ${opt.filter((x) => x === SHIP[1]).length}, Next day ${opt.filter((x) => x === SHIP[2]).length}), with a title and data labels or a legend naming the options (percentages shown is best). A share of a whole is what a pie chart is for; a column chart of the counts is acceptable but shows the share less directly. Not a line chart (the options have no order).` },
      { n: 3, points: 4, lesson: 4, title: "Mean, variance, percentile and IQR", parts: [
        part({ label: "Mean", cell: "E26", tone: "blue", answer: m, formula: `=AVERAGE(${Lr})`, explain: `AVERAGE of the 60 order values: ${round(m, 4)}.` }),
        part({ label: "Variance", cell: "E27", tone: "blue", answer: v, formula: `=VAR.S(${Lr})`, explain: "VAR.S: the sample variance, dividing by n − 1 (the 60 orders are a sample).",
          traps: [{ value: vP, why: "VAR.P divides by n; a sample uses VAR.S (n − 1)." }, { value: Math.sqrt(v), why: "That is the standard deviation; the variance is its square." }] }),
        part({ label: "90th percentile", cell: "E28", tone: "blue", answer: p90, alts: [p90i], formula: `=PERCENTILE.EXC(${Lr},0.9)`,
          explain: `PERCENTILE.EXC(…, 0.9) = ${round(p90, 4)} (PERCENTILE.INC gives ${round(p90i, 4)} and is accepted too).` }),
        part({ label: "Interquartile range", cell: "E29", tone: "blue", answer: iqr, alts: [iqrI], formula: `=QUARTILE.EXC(${Lr},3)-QUARTILE.EXC(${Lr},1)`,
          explain: `IQR = Q3 − Q1 with QUARTILE.EXC (${round(iqr, 4)}); the .INC quartiles give ${round(iqrI, 4)}, also accepted.`,
          traps: [{ value: pctExc(val, 0.75), why: "That is Q3 alone; the IQR is Q3 − Q1." }] }),
      ] },
      { n: 4, points: 2, lesson: 2, title: "A fee column with IF", parts: fees },
    ],
  };
})();

// =====================================================================================================
// 2. Linear models [5]  (Lesson 8: breakeven)
// =====================================================================================================
const BF = 5400, BV = 4.35, BP = 11.5, BQ = 22;
const linear: DSection = (() => {
  const c: Record<string, Cell> = {};
  label(c, "I3", "Fixed cost (per month)"); data(c, "J3", BF);
  label(c, "I4", "Cost to make a burrito"); data(c, "J4", BV);
  label(c, "I5", "Price of a burrito"); data(c, "J5", BP);
  qn(c, 5, 3); label(c, "C3", "Monthly profit");
  qn(c, 6, 5); label(c, "C5", "Least number a month");
  const prof = 30 * BQ * (BP - BV) - BF;
  const be = BF / (BP - BV);
  const least = Math.floor(be) + 1;
  return {
    tab: "Linear models", title: "Linear models",
    items: [
      { kind: "lead", text: `A food truck sells burritos for $${BP} each. Each burrito costs $${BV} to make and the truck has fixed costs of $${BF} a month. Assume there are 30 days in a month.` },
      { kind: "q", n: 5, text: `If the truck sells ${BQ} burritos every day, how much money does it make or lose each month? If the answer is a loss, make sure your answer is negative.`, points: 2 },
      { kind: "q", n: 6, text: "What is the least number of burritos the truck must sell in a month in order to make a profit?", points: 3 },
    ],
    cells: c, widths: { 2: 22, 8: 24 },
    questions: [
      { n: 5, points: 2, lesson: 8, title: "Monthly profit or loss", parts: [part({
        label: "Monthly profit", cell: "D3", tone: "blue", answer: prof, formula: `=30*${BQ}*(J5-J4)-J3`,
        explain: `Profit = q(P − V) − F with q = 30 × ${BQ} = ${30 * BQ} a month: ${30 * BQ} × ${round(BP - BV, 2)} − ${BF} = ${round(prof, 2)}, a loss, so negative.`,
        traps: [{ value: BQ * (BP - BV) - BF, why: `Used ${BQ} a month: ${BQ} is per day, so multiply by 30.` }, { value: 30 * BQ * BP - BF, why: "Left out the variable cost: profit = q(P − V) − F." }],
      })] },
      { n: 6, points: 3, lesson: 8, title: "Least number for a profit", parts: [part({
        label: "Least number a month", cell: "D5", tone: "blue", answer: least, tol: 0, formula: "=INT(J3/(J5-J4))+1",
        explain: `Breakeven q = F/(P − V) = ${BF}/${round(BP - BV, 2)} = ${round(be, 4)}, so the least whole number with a profit is ${least} (ROUNDUP(…, 0) gives it too).`,
        traps: [{ value: Math.floor(be), why: `Rounded the breakeven down: ${Math.floor(be)} burritos still make a loss.` }, { value: be, why: "Gave the exact breakeven; the answer is a whole number of burritos above it." }],
      })] },
    ],
  };
})();

// =====================================================================================================
// 3. Probability [13]  (Lessons 9–11: E[X]/Var/SD, RNG simulation, not/and/or/given, independence, normal)
// =====================================================================================================
const PX = [0, 1, 2, 3, 4], PP = [0.3, 0.35, 0.2, 0.1, 0.05];
const EX = sum(PX.map((x, i) => x * PP[i]));
const VX = sum(PX.map((x, i) => PP[i] * (x - EX) ** 2));
const M4 = sum(PX.map((x, i) => PP[i] * (x - EX) ** 4));
const P2 = PP[2] + PP[3] + PP[4];
const NS = 250, S0 = 4, S1 = S0 + NS - 1; // Table 4 rows 4..253
const SIMX = (() => {
  const rng = mulberry32(20261603);
  return Array.from({ length: NS }, () => { const u = rng(); let a = 0; for (let k = 0; k < PX.length; k++) { a += PP[k]; if (u < a) return PX[k]; } return PX[PX.length - 1]; });
})();
// Two-way table: rows Basic/Premium, columns TV/Phone/Laptop (Premium and TV exactly independent).
const TW = { Basic: [150, 90, 60], Premium: [100, 40, 60] };
const NMU = 48, NSD = 7.5;
const prob: DSection = (() => {
  const c: Record<string, Cell> = {};
  table(c, "D2", "Table 3"); table(c, "D3", "x", "center"); table(c, "E3", "Pr(X=x)", "center");
  col(c, "D", 4, PX); col(c, "E", 4, PP);
  qn(c, 7, 3); label(c, "G3", "E[X]"); label(c, "G4", "Var[X]"); label(c, "G5", "SD[X]");
  // Table 4: the simulation
  table(c, "M2", "Table 4"); table(c, "M3", "Day"); table(c, "N3", "Number sold");
  col(c, "M", S0, SIMX.map((_, i) => i + 1));
  const example: Record<string, Cell> = {};
  SIMX.forEach((x, i) => { c[`N${S0 + i}`] = { role: "answer", tone: "purple" }; example[`N${S0 + i}`] = { role: "answer", tone: "purple", v: x }; });
  qn(c, 8, 10);
  label(c, "D10", "Mean of your 250 simulated numbers"); label(c, "D11", "Variance of your 250 simulated numbers"); label(c, "D12", "Proportion of days with at least 2 sold");
  // Table 5: the two-way table of counts
  table(c, "D14", "Table 5");
  ["TV", "Phone", "Laptop", "Total"].forEach((h, j) => table(c, `${"EFGH"[j]}15`, h, "center"));
  label(c, "D16", "Basic"); label(c, "D17", "Premium"); label(c, "D18", "Total");
  const tot = TW.Basic.map((b, j) => b + TW.Premium[j]);
  [...TW.Basic, sum(TW.Basic)].forEach((v, j) => data(c, `${"EFGH"[j]}16`, v));
  [...TW.Premium, sum(TW.Premium)].forEach((v, j) => data(c, `${"EFGH"[j]}17`, v));
  [...tot, sum(tot)].forEach((v, j) => data(c, `${"EFGH"[j]}18`, v));
  const N = sum(tot), nP = sum(TW.Premium);
  qn(c, 9, 20); label(c, "D20", "Pr(not Premium)"); label(c, "D21", "Pr(Premium and Phone)"); label(c, "D22", "Pr(Premium or Laptop)");
  qn(c, 10, 24); label(c, "D24", "Pr(Laptop given Premium)");
  table(c, "D26", "Table 6"); table(c, "E26", "TV", "center"); table(c, "F26", "Phone", "center"); table(c, "D27", "Premium", "center");
  hint(c, "H27", "Write I or D in the pink cells");
  qn(c, 11, 30); label(c, "D30", "Pr(40 < Y < 55)"); label(c, "D31", "Pr(all 4 installations take under 60 minutes)");
  label(c, "G30", "mean"); data(c, "H30", NMU); label(c, "G31", "standard deviation"); data(c, "H31", NSD);
  // Live bands: 5 standard deviations of each statistic over 250 independent draws.
  const sdMean = Math.sqrt(VX / NS), sdVar = Math.sqrt((M4 - VX * VX * (NS - 3) / (NS - 1)) / NS), sdProp = Math.sqrt(P2 * (1 - P2) / NS);
  const band = (mu: number, s: number): [number, number] => [round(mu - 5 * s, 3), round(mu + 5 * s, 3)];
  const SR = `N${S0}:N${S1}`;
  const check = `=AND(COUNT(${SR})=${NS},COUNTIFS(${SR},">=0",${SR},"<=4")=${NS},STDEV.S(${SR})>0.3)`;
  const pAndM = TW.Premium[1] / N, pOrL = (nP + tot[2] - TW.Premium[2]) / N;
  const pIn = nd(55, NMU, NSD) - nd(40, NMU, NSD), p60 = nd(60, NMU, NSD);
  const indT = Math.abs(TW.Premium[0] / N - (nP / N) * (tot[0] / N)) < 1e-12;
  const indM = Math.abs(TW.Premium[1] / N - (nP / N) * (tot[1] / N)) < 1e-12;
  return {
    tab: "Probability", title: "Probability",
    items: [
      { kind: "lead", text: "The number of extended warranties X that a salesperson in an electronics store sells in a day is a random variable with the probability distribution in Table 3: Pr(X=0) = 0.3, Pr(X=1) = 0.35, Pr(X=2) = 0.2, Pr(X=3) = 0.1 and Pr(X=4) = 0.05." },
      { kind: "q", n: 7, text: "Find the expectation, the variance and the standard deviation of X.", points: 3 },
      { kind: "q", n: 8, text: "Use the random number generator (Data > Data Analysis > Random Number Generation: Number of Variables 1, Number of Random Numbers 250, Distribution Discrete, Value and Probability Input Range D4:E8 (Table 3 without its headers), Output Range N4) to simulate the number of warranties sold on 250 days. Your numbers go in the Number sold column of Table 4 (N4:N253). Give the mean and the sample variance of your 250 simulated numbers, and the proportion of your simulated days on which at least 2 warranties were sold.", points: 3 },
      { kind: "lead", text: "A streaming service surveyed 500 of its subscribers. Table 5 shows their plan (Basic or Premium) and the device they mostly watch on (TV, Phone or Laptop). A subscriber is chosen at random. Each event is named by its row or column of Table 5: Premium is the event that they have the Premium plan, and TV, Phone and Laptop are the events that they mostly watch on that device." },
      { kind: "q", n: 9, text: "Find Pr(not Premium), Pr(Premium and Phone) and Pr(Premium or Laptop). Keep your answers exact and do not round.", points: 3 },
      { kind: "q", n: 10, text: "Find Pr(Laptop given Premium), the probability that the subscriber mostly watches on a laptop given that they have the Premium plan. Table 6 pairs the event in its row (Premium) with the event in each column (TV, then Phone). In each pink cell write I if the two events are independent or D if they are dependent.", points: 2 },
      { kind: "lead", text: `The time Y, in minutes, that a technician takes to install a home internet connection is normally distributed with mean ${NMU} minutes and standard deviation ${NSD} minutes.` },
      { kind: "q", n: 11, text: "What is the probability that an installation takes between 40 and 55 minutes? The technician has 4 installations today, each independent of the others: what is the probability that all 4 take under 60 minutes?", points: 2 },
    ],
    cells: c, example, widths: { 3: 34, 6: 18, 12: 8, 13: 13 },
    questions: [
      { n: 7, points: 3, lesson: 9, title: "Expectation, variance and SD of X", parts: [
        part({ label: "E[X]", cell: "H3", tone: "blue", answer: EX, tol: 1e-9, formula: "=SUMPRODUCT(D4:D8,E4:E8)", explain: `E[X] = Σ x·Pr(X=x) = ${round(EX, 6)}.`, traps: [{ value: mean(PX), why: "The plain average of 0–4; weight each value by its probability." }] }),
        part({ label: "Var[X]", cell: "H4", tone: "blue", answer: VX, tol: 1e-9, formula: "=SUMPRODUCT(D4:D8,D4:D8,E4:E8)-H3^2", explain: `Var[X] = Σ Pr(X=x)(x − E[X])² = E[X²] − E[X]² = ${round(VX, 6)} (a helper column of (x − E[X])² works too).`, traps: [{ value: Math.sqrt(VX), why: "That is the SD; the variance is its square." }, { value: sum(PX.map((x, i) => x * x * PP[i])), why: "That is E[X²]; subtract E[X]²." }] }),
        part({ label: "SD[X]", cell: "H5", tone: "blue", answer: Math.sqrt(VX), tol: 1e-9, formula: "=SQRT(H4)", explain: `SD = √Var = ${round(Math.sqrt(VX), 6)}.` }),
      ] },
      { n: 8, points: 3, lesson: 11, title: "Simulate X with the random number generator", parts: [
        { label: "Mean of the simulated numbers", cell: "H10", tone: "blue", live: true, liveCheck: check, band: band(EX, sdMean), answer: mean(SIMX), formula: `=AVERAGE(${SR})`, explain: `AVERAGE of your 250 simulated numbers: close to E[X] = ${EX}.` },
        { label: "Variance of the simulated numbers", cell: "H11", tone: "blue", live: true, liveCheck: check, band: band(VX, sdVar), answer: varS(SIMX), formula: `=VAR.S(${SR})`, explain: `VAR.S of your simulated numbers (a sample, so n − 1): close to Var[X] = ${round(VX, 4)}.` },
        { label: "Proportion of days with at least 2 sold", cell: "H12", tone: "blue", live: true, liveCheck: check, band: band(P2, sdProp), answer: SIMX.filter((x) => x >= 2).length / NS, formula: `=COUNTIF(${SR},">=2")/${NS}`, explain: `COUNTIF(…, ">=2")/250: close to Pr(X ≥ 2) = 0.2 + 0.1 + 0.05 = ${P2}.` },
      ] },
      { n: 9, points: 3, lesson: 9, title: "Not, and, or from a table of counts", parts: [
        part({ label: "Pr(not Premium)", cell: "E20", tone: "blue", format: "prob", tol: 1e-9, answer: 1 - nP / N, formula: "=1-H17/H18", explain: `1 − Pr(Premium) = 1 − ${nP}/${N}.` }),
        part({ label: "Pr(Premium and Phone)", cell: "E21", tone: "blue", format: "prob", tol: 1e-9, answer: pAndM, formula: "=F17/H18", explain: `Premium subscribers who mostly watch on a phone: ${TW.Premium[1]}/${N}.`, traps: [{ value: TW.Premium[1] / nP, why: "That is Pr(Phone given Premium); 'and' divides by all 500." }] }),
        part({ label: "Pr(Premium or Laptop)", cell: "E22", tone: "blue", format: "prob", tol: 1e-9, answer: pOrL, formula: "=(H17+G18-G17)/H18", explain: `Pr(Premium) + Pr(Laptop) − Pr(Premium and Laptop) = (${nP} + ${tot[2]} − ${TW.Premium[2]})/${N}.`, traps: [{ value: (nP + tot[2]) / N, why: "Counted Premium laptop watchers twice: subtract Pr(Premium and Laptop)." }] }),
      ] },
      { n: 10, points: 2, lesson: 10, title: "Conditional probability and independence", parts: [
        part({ label: "Pr(Laptop given Premium)", cell: "E24", tone: "blue", format: "prob", tol: 1e-9, answer: TW.Premium[2] / nP, formula: "=G17/H17", explain: `Given Premium, only the ${nP} Premium subscribers count: ${TW.Premium[2]}/${nP}.`, traps: [{ value: TW.Premium[2] / tot[2], why: "That is Pr(Premium given Laptop): divide by the Premium total." }, { value: TW.Premium[2] / N, why: "That is Pr(Premium and Laptop)." }] }),
        { label: "Premium and TV", cell: "E27", tone: "pink", options: ID, answer: indT ? "I" : "D", formula: indT ? "\"I\"" : "\"D\"", explain: `Pr(Premium and TV) = ${TW.Premium[0]}/${N} = ${TW.Premium[0] / N} and Pr(Premium)Pr(TV) = ${nP / N} × ${tot[0] / N} = ${(nP / N) * (tot[0] / N)}: ${indT ? "equal, so independent (Pr(TV given Premium) = Pr(TV) = 0.5)" : "not equal, so dependent"}.` },
        { label: "Premium and Phone", cell: "F27", tone: "pink", options: ID, answer: indM ? "I" : "D", formula: indM ? "\"I\"" : "\"D\"", explain: `Pr(Premium and Phone) = ${TW.Premium[1] / N} but Pr(Premium)Pr(Phone) = ${nP / N} × ${tot[1] / N} = ${round((nP / N) * (tot[1] / N), 6)}: ${indM ? "equal, so independent" : "not equal, so dependent"}.` },
      ] },
      { n: 11, points: 2, lesson: 11, title: "Normal probabilities and independence", parts: [
        part({ label: "Pr(40 < Y < 55)", cell: "E30", tone: "blue", format: "prob", answer: pIn, formula: "=NORM.DIST(55,H30,H31,TRUE)-NORM.DIST(40,H30,H31,TRUE)", explain: "Pr(Y < 55) − Pr(Y < 40) with NORM.DIST(…, TRUE).", traps: [{ value: 1 - pIn, why: "That is outside the range; between is the difference of the two left tails." }] }),
        part({ label: "Pr(all 4 under 60)", cell: "E31", tone: "blue", format: "prob", answer: p60 ** 4, formula: "=NORM.DIST(60,H30,H31,TRUE)^4", explain: "Each installation is under 60 minutes with probability NORM.DIST(60, 48, 7.5, TRUE); independent, so multiply 4 times.", traps: [{ value: p60, why: "That is one installation; for all 4 independent installations raise it to the power 4." }, { value: 1 - (1 - p60) ** 4, why: "That is 'at least one'; 'all 4' is p^4." }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Confidence intervals [12]  (Lessons 11–15: NORM.DIST/NORM.INV, standard error and CLT, the three levels)
// =====================================================================================================
const BMU = 400, BSD = 6, BN = 9;
const T5 = (() => { const r = mulberry32(20261605); return Array.from({ length: 12 }, () => round(397.4 + BSD * gauss(r), 1)); })();
const T6 = (() => { const r = mulberry32(20261606); return Array.from({ length: 15 }, () => round(402.3 + 4.5 * gauss(r), 1)); })();
const ci: DSection = (() => {
  const c: Record<string, Cell> = {};
  label(c, "G3", "mean"); data(c, "H3", BMU); label(c, "G4", "standard deviation"); data(c, "H4", BSD);
  qn(c, 12, 3); label(c, "C3", "Pr(X < 392)"); label(c, "C4", "Fullest 2% of bottles: more than");
  qn(c, 13, 6); label(c, "C6", "Standard error"); label(c, "C7", "Pr(sample mean < 397)"); label(c, "C8", "90th percentile of the sample mean");
  qn(c, 14, 10); label(c, "C10", "lower limit"); label(c, "C11", "upper limit");
  qn(c, 15, 13); label(c, "C13", "lower limit"); label(c, "C14", "upper limit");
  table(c, "F13", "Table 7"); col(c, "F", 14, T5);
  qn(c, 16, 28); label(c, "C28", "sample standard deviation"); label(c, "C29", "lower limit"); label(c, "C30", "upper limit");
  table(c, "F28", "Table 8"); col(c, "F", 29, T6);
  const se = BSD / Math.sqrt(BN);
  const z99 = normInv(0.995), z95 = normInv(0.975);
  const m5 = mean(T5), m6 = mean(T6), s6 = sdS(T6), t90 = tinv(0.95, T6.length - 1);
  const r5 = "F14:F25", r6 = "F29:F43";
  return {
    tab: "Confidence intervals", title: "Sampling and confidence intervals",
    items: [
      { kind: "lead", text: `A machine fills bottles of shampoo. The amount X it puts in a bottle is normally distributed with mean μ = ${BMU} ml and standard deviation σ = ${BSD} ml.` },
      { kind: "q", n: 12, text: "What is the probability that a bottle contains less than 392 ml? The fullest 2% of bottles contain more than what amount?", points: 2 },
      { kind: "q", n: 13, text: `An inspector takes a random sample of ${BN} bottles and records their sample mean. Find the standard error of the sample mean, the probability that the sample mean is less than 397 ml, and the value below which the sample mean falls 90% of the time.`, points: 3 },
      { kind: "q", n: 14, text: `Construct an interval inside which there is a 99% chance that the inspector's sample mean of ${BN} bottles will belong.`, points: 2 },
      { kind: "lead", text: `A second machine fills the same bottles. Its standard deviation is known to be σ = ${BSD} ml, but its mean has drifted and is unknown. Table 7 shows a sample of 12 bottles from the second machine.` },
      { kind: "q", n: 15, text: "Construct an interval inside which there is a 95% chance the true mean of the second machine belongs.", points: 2 },
      { kind: "lead", text: "Table 8 shows a sample of 15 bottles from a new supplier. The amounts are independent and normally distributed, but we know neither the mean nor the standard deviation." },
      { kind: "q", n: 16, text: "Find the sample standard deviation, and construct a confidence interval inside which there is a 90% chance the true mean of the new supplier belongs.", points: 3 },
    ],
    cells: c, widths: { 2: 32, 5: 12, 6: 18 },
    questions: [
      { n: 12, points: 2, lesson: 11, title: "NORM.DIST and NORM.INV", parts: [
        part({ label: "Pr(X < 392)", cell: "D3", tone: "blue", format: "prob", answer: nd(392, BMU, BSD), formula: "=NORM.DIST(392,H3,H4,TRUE)", explain: "Left tail: NORM.DIST(392, 400, 6, TRUE).", traps: [{ value: 1 - nd(392, BMU, BSD), why: "Took the right tail; 'less than' is the left tail." }] }),
        part({ label: "Fullest 2%: more than", cell: "D4", tone: "blue", answer: ninv(0.98, BMU, BSD), formula: "=NORM.INV(0.98,H3,H4)", explain: "The fullest 2% are above the 98th percentile: NORM.INV(0.98, 400, 6).", traps: [{ value: ninv(0.02, BMU, BSD), why: "Used 0.02: the top 2% sit above NORM.INV(0.98, …)." }] }),
      ] },
      { n: 13, points: 3, lesson: 12, title: "Standard error and the sample mean", parts: [
        part({ label: "Standard error", cell: "D6", tone: "blue", answer: se, formula: `=H4/SQRT(${BN})`, explain: `σ/√n = ${BSD}/√${BN} = ${se}.`, traps: [{ value: BSD / BN, why: "Divided by n; the standard error is σ/√n." }] }),
        part({ label: "Pr(sample mean < 397)", cell: "D7", tone: "blue", format: "prob", answer: nd(397, BMU, se), formula: "=NORM.DIST(397,H3,D6,TRUE)", explain: "The sample mean is normal with mean 400 and standard deviation σ/√n = 2: NORM.DIST(397, 400, 2, TRUE).", traps: [{ value: nd(397, BMU, BSD), why: "Used σ = 6: the sample mean varies by σ/√n." }] }),
        part({ label: "90th percentile of the sample mean", cell: "D8", tone: "blue", answer: ninv(0.9, BMU, se), formula: "=NORM.INV(0.9,H3,D6)", explain: "NORM.INV(0.9, 400, σ/√n).", traps: [{ value: ninv(0.9, BMU, BSD), why: "Used σ instead of σ/√n." }] }),
      ] },
      { n: 14, points: 2, lesson: 13, title: "Where the sample mean will land (μ, σ known)", parts: [
        part({ label: "lower limit", cell: "D10", tone: "blue", answer: BMU - z99 * se, formula: `=H3-NORM.S.INV(0.995)*H4/SQRT(${BN})`, explain: "μ − NORM.S.INV(1 − α/2)·σ/√n with α = 0.01.", traps: [{ value: BMU - z99 * BSD, why: "Used σ instead of σ/√n." }, { value: BMU - normInv(0.99) * se, why: "Used α instead of α/2." }] }),
        part({ label: "upper limit", cell: "D11", tone: "blue", answer: BMU + z99 * se, formula: `=H3+NORM.S.INV(0.995)*H4/SQRT(${BN})`, explain: "μ + NORM.S.INV(0.995)·σ/√n." }),
      ] },
      { n: 15, points: 2, lesson: 14, title: "CI for the mean, σ known", parts: [
        part({ label: "lower limit", cell: "D13", tone: "blue", answer: m5 - z95 * BSD / Math.sqrt(12), formula: `=AVERAGE(${r5})-NORM.S.INV(0.975)*H4/SQRT(COUNT(${r5}))`, explain: `x̄ − NORM.S.INV(0.975)·σ/√n, centred on x̄ = ${r4(m5)} (μ is unknown).`, traps: [{ value: BMU - z95 * BSD / Math.sqrt(12), why: "Centred on 400; the second machine's mean is unknown, so centre on x̄." }, { value: m5 - tinv(0.975, 11) * BSD / Math.sqrt(12), why: "Used T.INV; σ is known, so use NORM.S.INV." }] }),
        part({ label: "upper limit", cell: "D14", tone: "blue", answer: m5 + z95 * BSD / Math.sqrt(12), formula: `=AVERAGE(${r5})+NORM.S.INV(0.975)*H4/SQRT(COUNT(${r5}))`, explain: "x̄ + NORM.S.INV(0.975)·σ/√n." }),
      ] },
      { n: 16, points: 3, lesson: 15, title: "CI for the mean, nothing known", parts: [
        part({ label: "sample standard deviation", cell: "D28", tone: "blue", answer: s6, formula: `=STDEV.S(${r6})`, explain: "STDEV.S (divides by n − 1).", traps: [{ value: s6 * Math.sqrt(14 / 15), why: "STDEV.P divides by n; use STDEV.S." }] }),
        part({ label: "lower limit", cell: "D29", tone: "blue", answer: m6 - t90 * s6 / Math.sqrt(15), formula: `=AVERAGE(${r6})-T.INV(0.95,COUNT(${r6})-1)*D28/SQRT(COUNT(${r6}))`, explain: "x̄ − T.INV(0.95, 14)·S/√n: σ unknown, so t with n − 1 = 14 degrees of freedom.", traps: [{ value: m6 - normInv(0.95) * s6 / Math.sqrt(15), why: "Used NORM.S.INV; with σ unknown use T.INV, ν = n − 1." }, { value: m6 - tinv(0.9, 14) * s6 / Math.sqrt(15), why: "Used α instead of α/2: 90% needs T.INV(0.95, 14)." }] }),
        part({ label: "upper limit", cell: "D30", tone: "blue", answer: m6 + t90 * s6 / Math.sqrt(15), formula: `=AVERAGE(${r6})+T.INV(0.95,COUNT(${r6})-1)*D28/SQRT(COUNT(${r6}))`, explain: "x̄ + T.INV(0.95, 14)·S/√n." }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 5. Hypothesis testing [14]  (Lessons 16–18: two-tailed Z, right-tailed T, chi-squared variance, Type I/II)
// =====================================================================================================
const CMU = 340, CSD = 5, CN = 20;
const T7 = (() => {
  const r = mulberry32(20261617);
  for (let k = 0; k < 4000; k++) {
    const xs = Array.from({ length: CN }, () => round(337.6 + CSD * gauss(r), 1));
    const z = (mean(xs) - CMU) / (CSD / Math.sqrt(CN));
    if (z > -2.15 || z < -2.75) continue;
    return xs;
  }
  throw new Error("final2: no coffee data");
})();
const DMU = 30, DS0 = 4, DN = 16;
const T8 = (() => {
  const r = mulberry32(20261618);
  for (let k = 0; k < 4000; k++) {
    const xs = Array.from({ length: DN }, () => round(32.2 + 4.6 * gauss(r), 1));
    const t = (mean(xs) - DMU) / (sdS(xs) / Math.sqrt(DN));
    const p = 1 - tcdf(t, DN - 1);
    const chi = (DN - 1) * varS(xs) / (DS0 * DS0), pc = 1 - chisqCdf(chi, DN - 1);
    if (p < 0.01 || p > 0.035 || pc < 0.12 || pc > 0.45) continue;
    return xs;
  }
  throw new Error("final2: no delivery data");
})();
const ht: DSection = (() => {
  const c: Record<string, Cell> = {};
  qn(c, 17, 2); table(c, "C3", "Table 9"); col(c, "C", 4, T7);
  ["alpha", "n", "test statistic", "lower critical value", "upper critical value", "p-value", "decision"].forEach((t, i) => label(c, `F${3 + i}`, t));
  hint(c, "H9", "Write R for reject and DR for don't reject");
  qn(c, 18, 26); table(c, "C27", "Table 10"); col(c, "C", 28, T8);
  ["alpha", "n", "test statistic", "critical value", "p-value", "decision"].forEach((t, i) => label(c, `F${27 + i}`, t));
  hint(c, "H32", "Write R for reject and DR for don't reject");
  qn(c, 19, 35);
  ["alpha", "degrees of freedom", "test statistic", "critical value", "p-value", "decision"].forEach((t, i) => label(c, `F${35 + i}`, t));
  hint(c, "H40", "Write R for reject and DR for don't reject");
  qn(c, 20, 46); hint(c, "F46", "Write None, I, II or Depends on alpha");
  ["(a)", "(b)", "(c)", "(d)"].forEach((t, i) => label(c, `C${47 + i}`, t));
  const r7 = "C4:C23", r8 = "C28:C43";
  // Q17: two-tailed Z, sigma known (statistic negative).
  const x7 = mean(T7), z = (x7 - CMU) / (CSD / Math.sqrt(CN)), zc = normInv(0.975);
  const pz = z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z));
  const t7 = (x7 - CMU) / (sdS(T7) / Math.sqrt(CN));
  // Q18: right-tailed T, sigma unknown.
  const x8 = mean(T8), s8 = sdS(T8), t = (x8 - DMU) / (s8 / Math.sqrt(DN)), tc = tinv(0.95, DN - 1), pt = 1 - tcdf(t, DN - 1);
  // Q19: right-tailed chi-squared for the variance.
  const chi = (DN - 1) * s8 * s8 / (DS0 * DS0), cc = chisqInv(0.95, DN - 1), pc = 1 - chisqCdf(chi, DN - 1);
  return {
    tab: "Hypothesis testing", title: "Hypothesis testing",
    items: [
      { kind: "lead", text: `A coffee roaster's bags are labelled ${CMU}g. The filling machine's standard deviation is known to be σ = ${CSD}g. Table 9 shows the weights of ${CN} bags taken from today's production.` },
      { kind: "q", n: 17, text: `Test the null hypothesis H_{0} : μ = ${CMU} with α = 0.05.`, points: 4 },
      { kind: "lead", text: `A delivery company promises that its mean delivery time is at most ${DMU} minutes. A customer suspects that deliveries take longer than this on average. Table 10 shows ${DN} of the customer's delivery times. Neither the mean nor the standard deviation of delivery times is known.` },
      { kind: "q", n: 18, text: `Test the null hypothesis H_{0} : μ ≤ ${DMU} with α = 0.05.`, points: 4 },
      { kind: "lead", text: `The company also claims that its delivery times are consistent, with a standard deviation of at most ${DS0} minutes.` },
      { kind: "q", n: 19, text: `Use the sample in Table 10 to test the null hypothesis H_{0} : σ^{2} ≤ ${DS0 * DS0} (that is, σ ≤ ${DS0}) with α = 0.05.`, points: 4 },
      { kind: "q", n: 20, text: "For each situation below write None if no error has been committed, I if a Type I error has been committed, II if a Type II error has been committed, or Depends on alpha if whether an error has been committed depends on alpha.", points: 2 },
      { kind: "lead", text: "(a) A null hypothesis claims that the mean weight of a bag is 340g. The null hypothesis is rejected, but in fact the true mean is 340g." },
      { kind: "lead", text: "(b) A null hypothesis claims that the mean delivery time is at most 30 minutes. The null hypothesis is not rejected, but in fact the true mean is 33 minutes." },
      { kind: "lead", text: "(c) A null hypothesis claims that σ^{2} ≤ 16. The null hypothesis is rejected and in fact σ^{2} = 25." },
      { kind: "lead", text: "(d) A null hypothesis claims that the mean of a random variable is 100, and in fact the true mean is 100. The test gives a p-value of 0.03." },
    ],
    cells: c, widths: { 2: 10, 5: 20, 6: 14 },
    questions: [
      { n: 17, points: 4, lesson: 16, title: "Two-tailed Z test, σ known", parts: [
        part({ label: "alpha", cell: "G3", tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "n", cell: "G4", tone: "pink", answer: CN, tol: 0, formula: `=COUNT(${r7})`, explain: `${CN} bags in Table 9.` }),
        part({ label: "test statistic", cell: "G5", tone: "blue", answer: z, formula: `=(AVERAGE(${r7})-${CMU})/(${CSD}/SQRT(G4))`, explain: `σ = ${CSD} is known, so Z = (x̄ − ${CMU})/(σ/√n) = ${r4(z)}.`, traps: [{ value: (x7 - CMU) / CSD, why: "Divided by σ instead of σ/√n." }, { value: t7, why: "Used S from the sample; σ is known, so divide by σ/√n." }] }),
        part({ label: "lower critical value", cell: "G6", tone: "blue", answer: -zc, formula: "=NORM.S.INV(G3/2)", explain: "Two tails (H₀ has =): NORM.S.INV(α/2).", traps: [{ value: normInv(0.05), why: "Used α instead of α/2 for a two-tailed test." }] }),
        part({ label: "upper critical value", cell: "G7", tone: "blue", answer: zc, formula: "=NORM.S.INV(1-G3/2)", explain: "NORM.S.INV(1 − α/2).", traps: [{ value: normInv(0.95), why: "Used α instead of α/2 for a two-tailed test." }] }),
        part({ label: "p-value", cell: "G8", tone: "blue", format: "prob", answer: pz, formula: z < 0 ? "=2*NORM.S.DIST(G5,TRUE)" : "=2*(1-NORM.S.DIST(G5,TRUE))", explain: `Two-tailed and Z is ${z < 0 ? "negative: 2·NORM.S.DIST(Z, TRUE)" : "positive: 2·(1 − NORM.S.DIST(Z, TRUE))"}.`, traps: [{ value: pz / 2, why: "Gave one tail; an equals-sign H₀ is two-tailed, so double it." }, { value: 2 - pz, why: "Took the wrong side: Z is negative, so 2·NORM.S.DIST(Z)." }] }),
        { label: "decision", cell: "G9", tone: "pink", options: DECISIONS, answer: decide(pz < 0.05), formula: DEC(pz < 0.05), explain: `p = ${r4(pz)} ${pz < 0.05 ? "<" : ">"} 0.05 (Z = ${r4(z)} is ${Math.abs(z) > zc ? "beyond" : "inside"} ±${r4(zc)}): ${pz < 0.05 ? "reject" : "don't reject"} H₀.` },
      ] },
      { n: 18, points: 4, lesson: 17, title: "Right-tailed T test, σ unknown", parts: [
        part({ label: "alpha", cell: "G27", tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "n", cell: "G28", tone: "pink", answer: DN, tol: 0, formula: `=COUNT(${r8})`, explain: `${DN} delivery times in Table 10.` }),
        part({ label: "test statistic", cell: "G29", tone: "blue", answer: t, formula: `=(AVERAGE(${r8})-${DMU})/(STDEV.S(${r8})/SQRT(G28))`, explain: `σ unknown, so T = (x̄ − ${DMU})/(S/√n) = ${r4(t)} with S = STDEV.S.`, traps: [{ value: (x8 - DMU) / s8, why: "Divided by S instead of S/√n." }] }),
        part({ label: "critical value", cell: "G30", tone: "blue", answer: tc, formula: "=T.INV(1-G27,G28-1)", explain: `H₀: μ ≤ ${DMU} is a right-tail test: T.INV(1 − α, n − 1) = T.INV(0.95, ${DN - 1}).`, traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, DN - 1), why: "Used α/2, but this test is one-tailed." }, { value: normInv(0.95), why: "Used NORM.S.INV; σ is unknown, so T.INV with n − 1 degrees of freedom." }] }),
        part({ label: "p-value", cell: "G31", tone: "blue", format: "prob", answer: pt, formula: "=1-T.DIST(G29,G28-1,TRUE)", explain: `Right tail: 1 − T.DIST(T, ${DN - 1}, TRUE) = ${r4(pt)}.`, traps: [{ value: 1 - pt, why: "Took the left tail; H₀: μ ≤ 30 is a right-tail test." }, { value: 2 * pt, why: "Doubled it, but this test is one-tailed." }, { value: 1 - normCdf(t), why: "Used NORM.S.DIST; σ is unknown, so T.DIST." }] }),
        { label: "decision", cell: "G32", tone: "pink", options: DECISIONS, answer: decide(pt < 0.05), formula: DEC(pt < 0.05), explain: `p = ${r4(pt)} ${pt < 0.05 ? "<" : ">"} 0.05 (T = ${r4(t)} ${t > tc ? ">" : "<"} ${r4(tc)}): ${pt < 0.05 ? "reject H₀; the deliveries take longer than 30 minutes on average" : "don't reject H₀"}.` },
      ] },
      { n: 19, points: 4, lesson: 18, title: "Chi-squared test for a variance", parts: [
        part({ label: "alpha", cell: "G35", tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "degrees of freedom", cell: "G36", tone: "pink", answer: DN - 1, tol: 0, formula: `=COUNT(${r8})-1`, explain: `n − 1 = ${DN - 1}.`, traps: [{ value: DN, why: "Used n; the chi-squared statistic has n − 1 degrees of freedom." }] }),
        part({ label: "test statistic", cell: "G37", tone: "blue", answer: chi, formula: `=G36*VAR.S(${r8})/${DS0 * DS0}`, explain: `χ² = (n − 1)S²/σ₀² = ${DN - 1} × ${r4(s8 * s8)}/${DS0 * DS0} = ${r4(chi)}.`, traps: [{ value: (DN - 1) * s8 / DS0, why: "Used S and σ; the statistic uses the variances S² and σ₀²." }, { value: DN * s8 * s8 / (DS0 * DS0), why: "Used n instead of n − 1." }] }),
        part({ label: "critical value", cell: "G38", tone: "blue", answer: cc, formula: "=CHISQ.INV(1-G35,G36)", explain: `Right tail (H₀: σ² ≤ 16): CHISQ.INV(1 − α, ${DN - 1}).`, traps: [{ value: chisqInv(0.05, DN - 1), why: "Used the left tail; H₀: σ² ≤ 16 is a right-tail test." }] }),
        part({ label: "p-value", cell: "G39", tone: "blue", format: "prob", answer: pc, formula: "=1-CHISQ.DIST(G37,G36,TRUE)", explain: `Right tail: 1 − CHISQ.DIST(χ², ${DN - 1}, TRUE) = ${r4(pc)}.`, traps: [{ value: 1 - pc, why: "Took the left tail; H₀: σ² ≤ 16 is a right-tail test." }] }),
        { label: "decision", cell: "G40", tone: "pink", options: DECISIONS, answer: decide(pc < 0.05), formula: DEC(pc < 0.05), explain: `p = ${r4(pc)} ${pc < 0.05 ? "<" : ">"} 0.05 (χ² = ${r4(chi)} ${chi > cc ? ">" : "<"} ${r4(cc)}): ${pc < 0.05 ? "reject" : "don't reject"} H₀; no evidence the standard deviation is above 4 minutes, even though the mean was too high.` },
      ] },
      { n: 20, points: 2, lesson: 16, title: "Type I and Type II errors", parts: [
        { label: "(a) rejected, but H₀ true", cell: "D47", tone: "pink", options: ERRS, answer: "I", formula: "\"I\"", explain: "Rejecting a true null hypothesis is a Type I error." },
        { label: "(b) not rejected, but H₀ false", cell: "D48", tone: "pink", options: ERRS, answer: "II", formula: "\"II\"", explain: "H₀: μ ≤ 30 is false (μ = 33) but was not rejected: a Type II error (as in his Fall 2025 Exam 2, question 9)." },
        { label: "(c) rejected and H₀ false", cell: "D49", tone: "pink", options: ERRS, answer: "None", formula: "\"None\"", explain: "σ² = 25 makes H₀: σ² ≤ 16 false, and it was rejected: the right decision, no error." },
        { label: "(d) H₀ true, p = 0.03", cell: "D50", tone: "pink", options: ERRS, answer: "Depends on alpha", formula: "\"Depends on alpha\"", explain: "H₀ is true, so rejecting it would be a Type I error. With p = 0.03 we reject if α > 0.03 (e.g. α = 0.05: a Type I error) but not if α < 0.03 (e.g. α = 0.01: no error). So whether an error has been committed depends on alpha." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 6. Two-sample tests [4]  (Lesson 18: Toolpak z-Test: Two Sample for Means, variances known)
// =====================================================================================================
const V1 = 2.25, V2 = 4, NA = 30, NB = 35;
const TWO = (() => {
  const r = mulberry32(20261626);
  for (let k = 0; k < 4000; k++) {
    const a = Array.from({ length: NA }, () => Math.max(0.5, round(5.1 + Math.sqrt(V1) * gauss(r), 1)));
    const b = Array.from({ length: NB }, () => Math.max(0.5, round(4.2 + Math.sqrt(V2) * gauss(r), 1)));
    const z = (mean(a) - mean(b)) / Math.sqrt(V1 / NA + V2 / NB);
    if (z < 2.15 || z > 2.8) continue;
    return { a, b, z };
  }
  throw new Error("final2: no checkout data");
})();
const two: DSection = (() => {
  const { a, b, z } = TWO;
  const c: Record<string, Cell> = {};
  qn(c, 21, 3); table(c, "C3", "Table 11"); table(c, "C4", "Self-checkout"); col(c, "C", 5, a);
  table(c, "E3", "Table 12"); table(c, "E4", "Staffed lane"); col(c, "E", 5, b);
  ["alpha", "test statistic", "critical value (two-tail)", "p-value (two-tail)", "decision"].forEach((t, i) => label(c, `G${5 + i}`, t));
  hint(c, "J9", "Write R for reject and DR for don't reject");
  hint(c, "G3", "Put the Toolpak output at cell L3 (Output Range); you may refer to its cells.");
  const ra = `C5:C${4 + NA}`, rb = `E5:E${4 + NB}`;
  const zc = normInv(0.975), p = z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z));
  return {
    tab: "Two-sample tests", title: "Two-sample tests",
    items: [
      { kind: "lead", text: `A supermarket times customers at the checkout. Table 11 shows the checkout times (minutes) of ${NA} customers using the self-checkout and Table 12 the times of ${NB} customers at a staffed lane. From years of records the variances are known: σ_{1}^{2} = ${V1} for the self-checkout and σ_{2}^{2} = ${V2} for the staffed lanes.` },
      { kind: "q", n: 21, text: `Test the null hypothesis that the mean checkout times are the same for the self-checkout and the staffed lanes, H_{0} : μ_{1} = μ_{2}, with α = 0.05 (1 = self-checkout, 2 = staffed lane). Use the Data Analysis Toolpak's z-Test: Two Sample for Means. Variable 1 Range: the self-checkout times (C4:C${4 + NA}, Table 11 with its header). Variable 2 Range: the staffed-lane times (E4:E${4 + NB}, Table 12 with its header). Hypothesized Mean Difference 0, Variable 1 Variance (known) ${V1}, Variable 2 Variance (known) ${V2}, tick Labels, Alpha 0.05, Output Range L3.`, points: 4 },
    ],
    cells: c, widths: { 2: 14, 4: 14, 6: 24 },
    questions: [
      { n: 21, points: 4, lesson: 18, title: "Two-sample z test with the Toolpak", parts: [
        part({ label: "alpha", cell: "H5", tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05 (the Toolpak's Alpha box)." }),
        part({ label: "test statistic", cell: "H6", tone: "blue", answer: z, formula: `=(AVERAGE(${ra})-AVERAGE(${rb}))/SQRT(${V1}/COUNT(${ra})+${V2}/COUNT(${rb}))`, explain: `The Toolpak's "z" (z-Test: Two Sample for Means, Variable 1 Variance (known) ${V1}, Variable 2 Variance (known) ${V2}): z = (x̄₁ − x̄₂)/√(σ₁²/n₁ + σ₂²/n₂) = ${r4(z)}.`, traps: [{ value: -z, why: "Swapped the variables: the self-checkout is Variable 1." }, { value: (mean(a) - mean(b)) / Math.sqrt(Math.sqrt(V1) / NA + Math.sqrt(V2) / NB), why: "Entered σ where the Toolpak wants the variance σ²." }] }),
        part({ label: "critical value (two-tail)", cell: "H7", tone: "blue", answer: zc, formula: "=NORM.S.INV(1-H5/2)", explain: `The Toolpak's "z Critical two-tail": NORM.S.INV(1 − α/2).`, traps: [{ value: normInv(0.95), why: "That is the one-tail critical value; equal means is a two-tailed test." }] }),
        part({ label: "p-value (two-tail)", cell: "H8", tone: "blue", format: "prob", answer: p, formula: z < 0 ? "=2*NORM.S.DIST(H6,TRUE)" : "=2*(1-NORM.S.DIST(H6,TRUE))", explain: `The Toolpak's "P(Z<=z) two-tail". z is ${z < 0 ? "negative: 2·NORM.S.DIST(z)" : "positive: 2·(1 − NORM.S.DIST(z))"}.`, traps: [{ value: p / 2, why: "That is the one-tail p-value; equal means is a two-tailed test." }] }),
        { label: "decision", cell: "H9", tone: "pink", options: DECISIONS, answer: decide(p < 0.05), formula: DEC(p < 0.05), explain: `p = ${r4(p)} ${p < 0.05 ? "<" : ">"} 0.05: ${p < 0.05 ? "reject H₀; the mean checkout times differ" : "don't reject H₀"}.` },
      ] },
    ],
  };
})();

// =====================================================================================================
// 7. Regression [21]  (Lessons 20–22: scatter, line, residuals, SST/SSR/SSE/SE/R², slope test, CI, LINE)
// =====================================================================================================
const N7 = 24, X0 = 9.5, ALPHA7 = 0.05;
const DINE = (() => {
  const rng = mulberry32(20261607);
  for (let k = 0; k < 20000; k++) {
    const x = Array.from({ length: N7 }, () => round(2 + 12 * rng(), 1));
    if (new Set(x).size < N7 - 2) continue;
    // Dining out grows with income, and so does its spread (a funnel): equal variances fails.
    const y = x.map((v) => Math.round(35 + 24 * v + 4.2 * v * gauss(rng)));
    if (y.some((v) => v < 20)) continue;
    const o = ols([x], y);
    if (o.t[1] < 5 || o.t[1] > 9) continue;
    const m = meanOf(x);
    const tq = ols([x, x.map((v) => (v - m) ** 2)], y).t[2];
    if (Math.abs(tq) > 1) continue; // no curve: linearity is fine
    const idx = x.map((_, i) => i).sort((a, b) => x[a] - x[b]);
    const rms = (ids: number[]) => Math.sqrt(ids.reduce((s, i) => s + o.resid[i] ** 2, 0) / ids.length);
    const ratio = rms(idx.slice(N7 - 8)) / rms(idx.slice(0, 8));
    if (ratio < 3.5) continue;
    let dwn = 0; for (let i = 1; i < N7; i++) dwn += (o.resid[i] - o.resid[i - 1]) ** 2;
    const dw = dwn / o.sse;
    if (dw < 1.7 || dw > 2.3) continue; // no pattern in observation order: independence is fine
    return { x, y, o, ratio, dw, tq };
  }
  throw new Error("final2: no dining data");
})();
const reg: DSection = (() => {
  const { x, y, o } = DINE;
  const [b0, b1] = o.b;
  const n = N7, df = n - 2;
  const first = 4, last = first + n - 1;
  const Y = `D${first}:D${last}`, X = `E${first}:E${last}`;
  const c: Record<string, Cell> = {};
  qn(c, 22, 2); table(c, "C2", "Table 13"); hint(c, "I2", "Chart here (Question 22). Put the Toolpak Regression output at cell T2.");
  ["Household", "Dining out ($ a month)", "Income ($000 a month)", "Prediction", "Residual"].forEach((h, j) => table(c, `${"CDEFG"[j]}3`, h, "center"));
  col(c, "C", first, x.map((_, i) => i + 1)); col(c, "D", first, y); col(c, "E", first, x);
  qn(c, 23, 30); label(c, "C30", "y intercept"); hint(c, "F30", "Correct to 3 d.p."); label(c, "C32", "slope"); hint(c, "F32", "Correct to 3 d.p."); label(c, "C34", "Predicted dining out");
  qn(c, 24, 36); hint(c, "C36", "Fill in the Prediction and Residual columns of Table 13.");
  qn(c, 25, 38); ["SST", "SSR", "SSE", "standard error", "R-squared"].forEach((t, i) => label(c, `C${38 + i}`, t));
  qn(c, 26, 44); ["test statistic", "p-value", "decision"].forEach((t, i) => label(c, `C${44 + i}`, t)); hint(c, "F46", "Write R for reject and DR for don't reject");
  qn(c, 27, 48); ["Lower 95%", "Upper 95%", "Lower 90%", "Upper 90%"].forEach((t, i) => label(c, `C${48 + i}`, t));
  qn(c, 28, 53); hint(c, "C53", "Insert the three residual charts in the space to the right (from K25 onwards).");
  qn(c, 29, 55); ["Ordered residual chart checks", "Histogram of residuals checks", "Assumption most clearly not satisfied"].forEach((t, i) => label(c, `C${55 + i}`, t));
  hint(c, "F55", "Write Linearity, Independence, Normality, Equal variances or None");
  const seB1 = o.se[1];
  const slopeSE = `(STEYX(${Y},${X})/SQRT(DEVSQ(${X})))`;
  const t = o.t[1], p = t < 0 ? 2 * tcdf(t, df) : 2 * (1 - tcdf(t, df));
  const t95 = tinv(0.975, df), t90 = tinv(0.95, df);
  const ox = ols([y], x); // the swapped-axes regression (a classic SLOPE/INTERCEPT slip)
  const preds: DPart[] = [], res: DPart[] = [];
  for (let i = 0; i < n; i++) {
    const r = first + i;
    preds.push(part({ label: `Prediction, household ${i + 1}`, cell: `F${r}`, tone: "blue", answer: o.fitted[i], formula: `=$D$30+$D$32*E${r}`,
      explain: "Prediction = y-intercept + slope × income, with $D$30 and $D$32 locked so the formula fills down.", traps: [{ value: b1 + b0 * x[i], why: "Swapped the intercept and the slope." }] }));
    res.push(part({ label: `Residual, household ${i + 1}`, cell: `G${r}`, tone: "blue", answer: o.resid[i], formula: `=D${r}-F${r}`,
      explain: "Residual = observed − predicted.", traps: [{ value: -o.resid[i], why: "Did predicted − observed: the residual is observed − predicted." }] }));
  }
  return {
    tab: "Regression", title: "Regression",
    items: [
      { kind: "lead", text: `Table 13 shows a sample of ${n} households: how much each spends on dining out in a month ($) and the household's monthly income ($000).` },
      { kind: "q", n: 22, text: "Produce an appropriate chart in the space provided showing how spending on dining out depends on income. Include a trendline.", points: 2 },
      { kind: "q", n: 23, text: `Find the y-intercept and slope of the line of best fit and use them to predict how much a household with a monthly income of $${X0 * 1000} spends on dining out a month.`, points: 3 },
      { kind: "q", n: 24, text: "Using your y-intercept and slope, complete the Prediction and Residual columns of Table 13.", points: 2 },
      { kind: "q", n: 25, text: `Use the Regression feature of the Data Analysis Toolpak to find SST, SSR and SSE, the standard error (under Regression Statistics) and the R-squared score. Settings: Input Y Range = Dining out (D3:D${last}, with its header), Input X Range = Income (E3:E${last}, with its header), tick Labels, tick Confidence Level and type 90 (the output then shows both the 95% and the 90% intervals, which you need in Question 27), Output Range T2.`, points: 4 },
      { kind: "lead", text: "We will test the null hypothesis that there is no linear relationship between income and spending on dining out, H_{0} : β_{1} = 0 (the slope is zero)." },
      { kind: "q", n: 26, text: `Using your regression output, give the test statistic and the p-value for the slope, and decide whether to reject (R) or don't reject (DR) the null hypothesis with α = ${ALPHA7}.`, points: 3 },
      { kind: "q", n: 27, text: "Give a 95% confidence interval and a 90% confidence interval for the slope. Both are in the Income row of your Question 25 output: Lower 95% and Upper 95%, then Lower 90.0% and Upper 90.0%.", points: 3 },
      { kind: "q", n: 28, text: `In the space provided (from cell K25 onwards) produce an (x, residual) chart with income as x, an ordered residual chart (residuals in household order) and, using the Data Analysis Toolpak, a histogram of the residuals (Histogram tool: Input Range = your Residual column G4:G${last}, Bin Range = a column of evenly spaced bin edges you type, tick Chart Output, output it from K25 onwards).`, points: 2 },
      { kind: "q", n: 29, text: "Which of the LINE assumptions does the ordered residual chart check? Which does the histogram of residuals check? Which assumption is most clearly not satisfied by this data (write None if they all hold)?", points: 2 },
    ],
    cells: c, widths: { 2: 34, 3: 14, 4: 14, 5: 12, 6: 12 },
    questions: [
      { n: 22, points: 2, lesson: 20, title: "Scatter chart with a trendline", parts: [],
        unmarked: `A scatter (XY) chart with income on the horizontal axis (the predictor) and dining out on the vertical axis (the response), markers only, a linear trendline, a title and axis titles. The trendline should read y = ${round(b1, 3)}x + ${round(b0, 3)}, sloping up, with the points fanning out as income grows.` },
      { n: 23, points: 3, lesson: 20, title: "Line of best fit and a prediction", parts: [
        part({ label: "y intercept", cell: "D30", tone: "pink", answer: b0, formula: `=INTERCEPT(${Y},${X})`, explain: "From the trendline, the Toolpak's Intercept coefficient, or =INTERCEPT(Y range, X range) with Dining out as Y.", traps: [{ value: ox.b[0], why: "Swapped X and Y: dining out (Y) depends on income (X)." }] }),
        part({ label: "slope", cell: "D32", tone: "pink", answer: b1, formula: `=SLOPE(${Y},${X})`, explain: `Extra dollars of dining out a month for each extra $1000 of monthly income: ${round(b1, 4)}.`, traps: [{ value: ox.b[1], why: "Swapped X and Y: SLOPE wants the Dining out (Y) column first." }] }),
        part({ label: "Predicted dining out", cell: "D34", tone: "blue", answer: b0 + X0 * b1, formula: `=D30+${X0}*D32`, explain: `Income is in $000, so x = ${X0}: intercept + ${X0} × slope.`, traps: [{ value: b0 + X0 * 1000 * b1, why: `Used x = ${X0 * 1000}; income is in thousands, so x = ${X0}.` }, { value: X0 * b1, why: "Forgot the y-intercept." }] }),
      ] },
      { n: 24, points: 2, lesson: 20, title: "Predictions and residuals", parts: [...preds, ...res] },
      { n: 25, points: 4, lesson: 21, title: "SST, SSR, SSE, standard error and R²", parts: [
        part({ label: "SST", cell: "D38", tone: "pink", answer: o.sst, formula: `=DEVSQ(${Y})`, explain: `The Toolpak's Total SS: Σ(y − ȳ)² = ${round(o.sst, 3)} (=DEVSQ of the Y column).`, traps: [{ value: o.ssr, why: "That is SSR (Regression SS); SST is the Total row." }] }),
        part({ label: "SSR", cell: "D39", tone: "pink", answer: o.ssr, formula: `=DEVSQ(${Y})*RSQ(${Y},${X})`, explain: `The Toolpak's Regression SS: Σ(ŷ − ȳ)² = ${round(o.ssr, 3)}, the variation the line explains.`, traps: [{ value: o.sse, why: "That is SSE (Residual SS); SSR is the Regression row." }] }),
        part({ label: "SSE", cell: "D40", tone: "pink", answer: o.sse, formula: `=DEVSQ(${Y})*(1-RSQ(${Y},${X}))`, explain: `The Toolpak's Residual SS: Σ(y − ŷ)² = ${round(o.sse, 3)} (= the sum of your squared residuals, SUMSQ(G4:G27)). SST = SSR + SSE.`, traps: [{ value: o.ssr, why: "That is SSR (Regression SS); SSE is the Residual row." }] }),
        part({ label: "standard error", cell: "D41", tone: "pink", answer: o.s, formula: `=STEYX(${Y},${X})`, explain: `Regression Statistics › Standard Error: √(SSE/(n − 2)) = √(${round(o.sse, 2)}/${df}) = ${round(o.s, 4)}.`, traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1; the standard error of the regression uses n − 2." }, { value: seB1, why: "That is the slope's standard error (the coefficient table); this is the one under Regression Statistics." }] }),
        part({ label: "R-squared", cell: "D42", tone: "pink", answer: o.r2, format: "prob", formula: `=RSQ(${Y},${X})`, explain: `R² = SSR/SST = ${round(o.r2, 4)}: the share of the variation in dining out that the line explains.`, traps: [{ value: Math.sqrt(o.r2), why: "That is Multiple R, not R Square." }, { value: o.sse / o.sst, why: "That is SSE/SST = 1 − R²." }] }),
      ] },
      { n: 26, points: 3, lesson: 22, title: "Slope test from the Toolpak", parts: [
        part({ label: "test statistic", cell: "D44", tone: "pink", answer: t, formula: `=SLOPE(${Y},${X})/${slopeSE}`, explain: `The t Stat in the Income row: coefficient ÷ its standard error = ${round(b1, 4)}/${round(seB1, 4)} = ${r4(t)}, on n − 2 = ${df} degrees of freedom.`, traps: [{ value: o.t[0], why: "Used the Intercept row; the test is about the slope." }] }),
        part({ label: "p-value", cell: "D45", tone: "pink", format: "prob", answer: p, formula: t < 0 ? `=2*T.DIST(D44,${df},TRUE)` : `=2*(1-T.DIST(D44,${df},TRUE))`, explain: `The P-value in the Income row (two-tailed, t on ${df} df): ${p.toExponential(3)}. By hand: t is ${t < 0 ? "negative, 2·T.DIST(t, n − 2, TRUE)" : "positive, 2·(1 − T.DIST(t, n − 2, TRUE))"}.` }),
        { label: "decision", cell: "D46", tone: "pink", options: DECISIONS, answer: decide(p < ALPHA7), formula: DEC(p < ALPHA7), explain: `p = ${p.toExponential(3)} ${p < ALPHA7 ? "<" : ">"} ${ALPHA7}: ${p < ALPHA7 ? "reject H₀: slope = 0; income and dining out are linearly related" : "don't reject H₀"}.` },
      ] },
      { n: 27, points: 3, lesson: 22, title: "Confidence intervals for the slope", parts: [
        part({ label: "Lower 95%", cell: "D48", tone: "pink", answer: b1 - t95 * seB1, formula: `=SLOPE(${Y},${X})-T.INV(0.975,${df})*${slopeSE}`, explain: `Lower 95% in the Income row: b₁ − T.INV(0.975, ${df})·SE(b₁).`, traps: [{ value: o.lo[0], why: "Read the Intercept row; the slope is the Income row." }, { value: b1 - normInv(0.975) * seB1, why: "Used a z value; the Toolpak uses t on n − 2 df." }] }),
        part({ label: "Upper 95%", cell: "D49", tone: "pink", answer: b1 + t95 * seB1, formula: `=SLOPE(${Y},${X})+T.INV(0.975,${df})*${slopeSE}`, explain: `Upper 95%: b₁ + T.INV(0.975, ${df})·SE(b₁).`, traps: [{ value: o.hi[0], why: "Read the Intercept row; the slope is the Income row." }] }),
        part({ label: "Lower 90%", cell: "D50", tone: "pink", answer: b1 - t90 * seB1, formula: `=SLOPE(${Y},${X})-T.INV(0.95,${df})*${slopeSE}`, explain: `Tick Confidence Level and type 90: Lower 90.0% = b₁ − T.INV(0.95, ${df})·SE(b₁).`, traps: [{ value: b1 - tinv(0.9, df) * seB1, why: "Used α instead of α/2: 90% needs T.INV(0.95, n − 2)." }, { value: b1 - t95 * seB1, why: "That is the 95% interval." }] }),
        part({ label: "Upper 90%", cell: "D51", tone: "pink", answer: b1 + t90 * seB1, formula: `=SLOPE(${Y},${X})+T.INV(0.95,${df})*${slopeSE}`, explain: `Upper 90.0% = b₁ + T.INV(0.95, ${df})·SE(b₁): narrower than the 95% interval.`, traps: [{ value: b1 + t95 * seB1, why: "That is the 95% interval." }] }),
      ] },
      { n: 28, points: 2, lesson: 22, title: "Residual charts", parts: [],
        unmarked: "(x, residual) chart: a scatter of the residuals (G column) against income; the points sit around 0 with no curve, but fan out as income grows (small residuals for low incomes, large for high). Ordered residual chart: the residuals against household number 1–24 (observation order); no runs or trend. Histogram of residuals: Data Analysis › Histogram on the Residual column with evenly spaced bins from just below the MIN to just above the MAX; centred near 0, roughly bell-shaped with long tails. Comment on each in a sentence, as on his finals." },
      { n: 29, points: 2, lesson: 22, title: "Which LINE assumption?", parts: [
        { label: "Ordered residual chart checks", cell: "D55", tone: "pink", options: ASSUME, answer: "Independence", formula: "\"Independence\"", explain: "No pattern in the residuals in observation order supports independence (his Lesson 22 notes)." },
        { label: "Histogram of residuals checks", cell: "D56", tone: "pink", options: ASSUME, answer: "Normality", formula: "\"Normality\"", explain: "A roughly bell shape centred at zero supports normality of the residuals." },
        { label: "Assumption most clearly not satisfied", cell: "D57", tone: "pink", options: ASSUME, answer: "Equal variances", formula: "\"Equal variances\"", explain: `Equal variances: the residuals' spread grows with income (the largest third of incomes has residuals about ${round(DINE.ratio, 1)} times as spread out as the smallest third), a funnel in the (x, residual) chart, like his colleges with high tuition. There is no curve (linearity is fine) and no pattern in order (independence is fine).` },
      ] },
    ],
  };
})();

// =====================================================================================================
// 8. Multiple regression [9]  (Lesson 23: Toolpak coefficients, prediction, p-values, adjusted R²)
// =====================================================================================================
const N8 = 30, ADV0 = 6.5, AGE0 = 41;
const STORES = (() => {
  const rng = mulberry32(20261608);
  for (let k = 0; k < 20000; k++) {
    const adv = Array.from({ length: N8 }, () => round(2 + 10 * rng(), 1));
    const age = Array.from({ length: N8 }, () => int(rng, 27, 63));
    const y = adv.map((a, i) => round(48 + 3.1 * a + 0.03 * age[i] + 4.5 * gauss(rng), 1));
    const o = ols([adv, age], y);
    if (o.p[1] > 1e-6) continue;                               // advertising clearly matters
    if (Math.abs(o.t[2]) > 0.8 || o.p[2] < 0.43) continue;     // the manager's age does not
    const red = ols([adv], y);
    if (!(red.adj > o.adj + 0.003)) continue;                  // so dropping it raises adjusted R²
    return { adv, age, y, o, red };
  }
  throw new Error("final2: no store data");
})();
const multi: DSection = (() => {
  const { adv, age, y, o, red } = STORES;
  const [b0, b1, b2] = o.b;
  const first = 5, last = first + N8 - 1;
  const c: Record<string, Cell> = {};
  table(c, "C3", "Table 14"); hint(c, "H3", "Regression output here: output it to cell H4");
  ["Store", "Weekly sales ($000) (Y)", "Advertising ($000) (X1)", "Manager's age (X2)"].forEach((h, j) => table(c, `${"CDEF"[j]}4`, h, "center"));
  col(c, "C", first, adv.map((_, i) => i + 1)); col(c, "D", first, y); col(c, "E", first, adv); col(c, "F", first, age);
  const r30 = last + 3; // 37
  qn(c, 30, r30);
  label(c, `C${r30}`, "Intercept"); label(c, `C${r30 + 1}`, "Advertising (X1)"); label(c, `C${r30 + 2}`, "Manager's age (X2)");
  const r31 = r30 + 4; qn(c, 31, r31); label(c, `C${r31}`, "Predicted weekly sales");
  const r32 = r31 + 2; qn(c, 32, r32); label(c, `C${r32}`, "p-value of Advertising"); label(c, `C${r32 + 1}`, "p-value of Manager's age");
  const r33 = r32 + 3; qn(c, 33, r33); label(c, `C${r33}`, "Adjusted R² (both variables)"); label(c, `C${r33 + 1}`, "Adjusted R² (Advertising only)"); label(c, `C${r33 + 2}`, "Higher adjusted R²");
  hint(c, `F${r33 + 2}`, "Write Full or Reduced");
  const r34 = r33 + 4; qn(c, 34, r34); label(c, `C${r34}`, "Answer"); hint(c, `F${r34}`, "Write A, B, C or D");
  hint(c, `F${r30}`, "Coefficients from your regression output (correct to 3 d.p.)");
  const D = (r: number) => `D${r}`;
  const Yr = `D${first}:D${last}`, X1r = `E${first}:E${last}`;
  const pred = b0 + b1 * ADV0 + b2 * AGE0;
  const better = red.adj > o.adj ? "Reduced" : "Full";
  return {
    tab: "Multiple regression", title: "Multiple regression",
    items: [
      { kind: "lead", text: `Table 14 shows, for ${N8} stores of a chain, the weekly sales ($000), the weekly advertising spend ($000) and the age of the store manager (years).` },
      { kind: "q", n: 30, text: `Perform a multiple regression analysis of weekly sales on advertising and the manager's age using the Data Analysis Toolpak. Input Y Range = Weekly sales (D4:D${last}, with its header), Input X Range = Advertising and Manager's age together (E4:F${last}, with their headers), tick Labels, keep the default 95% confidence level (leave Confidence Level unticked), Output Range H4. Write the intercept and the two coefficients into the cells provided.`, points: 3 },
      { kind: "q", n: 31, text: `What weekly sales does the model predict for a store that spends $${ADV0 * 1000} a week on advertising and has a ${AGE0}-year-old manager?`, points: 1 },
      { kind: "q", n: 32, text: "Give the p-value of the Advertising coefficient and the p-value of the Manager's age coefficient.", points: 2 },
      { kind: "q", n: 33, text: `Give the adjusted R² of this model. Now run the regression again with advertising as the only X variable (Input X Range = E4:E${last}, the same Y range, tick Labels, Output Range R4) and give its adjusted R². Which model has the higher adjusted R²? Write Full (both variables) or Reduced (advertising only).`, points: 2 },
      { kind: "q", n: 34, text: "Why do we compare models with the adjusted R² rather than R²? Write the letter of the best answer.", points: 1 },
      { kind: "lead", text: "A. The adjusted R² is always larger than R², so it is easier to read." },
      { kind: "lead", text: "B. R² never decreases when a variable is added, even a useless one, while the adjusted R² penalises each extra variable." },
      { kind: "lead", text: "C. The adjusted R² checks whether the residuals are normally distributed." },
      { kind: "lead", text: "D. The adjusted R² is the square of the correlation between the two X variables." },
    ],
    cells: c, widths: { 2: 30, 3: 20, 4: 20, 5: 18 },
    questions: [
      { n: 30, points: 3, lesson: 23, title: "Toolpak multiple regression: coefficients", parts: [
        part({ label: "Intercept", cell: D(r30), tone: "pink", answer: b0, formula: num(b0), explain: `The Intercept row of the Coefficients column. Input Y Range = Weekly sales (D4:D${last}), Input X Range = both X columns together (E4:F${last}), Labels ticked.` }),
        part({ label: "Advertising coefficient", cell: D(r30 + 1), tone: "pink", answer: b1, formula: num(b1), explain: "Extra weekly sales ($000) for each extra $1000 of advertising, holding the manager's age fixed.", traps: [{ value: red.b[1], why: "That is the slope from advertising alone; read the multiple regression's row." }] }),
        part({ label: "Manager's age coefficient", cell: D(r30 + 2), tone: "pink", answer: b2, formula: num(b2), explain: "Change in predicted weekly sales ($000) per extra year of the manager's age, holding advertising fixed (small, and not significant)." }),
      ] },
      { n: 31, points: 1, lesson: 23, title: "Prediction from a multiple regression", parts: [
        part({ label: "Predicted weekly sales", cell: D(r31), tone: "blue", answer: pred, formula: `=${D(r30)}+${D(r30 + 1)}*${ADV0}+${D(r30 + 2)}*${AGE0}`, explain: `ŷ = b₀ + b₁ × ${ADV0} + b₂ × ${AGE0} (advertising in $000, so ${ADV0}).`, traps: [{ value: b0 + b1 * ADV0, why: "Left out the manager's age term." }, { value: b0 + b1 * ADV0 * 1000 + b2 * AGE0, why: `Used ${ADV0 * 1000}; advertising is in $000, so ${ADV0}.` }] }),
      ] },
      { n: 32, points: 2, lesson: 23, title: "p-values of the slopes", parts: [
        part({ label: "p-value of Advertising", cell: D(r32), tone: "pink", format: "prob", answer: o.p[1], formula: num(o.p[1]), explain: `The P-value in the Advertising row: ${o.p[1].toExponential(3)}, far below 0.05: advertising is significant.` }),
        part({ label: "p-value of Manager's age", cell: D(r32 + 1), tone: "pink", format: "prob", answer: o.p[2], formula: num(o.p[2]), explain: `The P-value in the Manager's age row: ${r4(o.p[2])} > 0.05: the manager's age is not significant (t on n − 3 = ${N8 - 3} df).`, traps: [{ value: o.p[0], why: "That is the Intercept's p-value." }] }),
      ] },
      { n: 33, points: 2, lesson: 23, title: "Adjusted R² and comparing models", parts: [
        part({ label: "Adjusted R² (both)", cell: D(r33), tone: "pink", format: "prob", answer: o.adj, formula: num(o.adj), explain: `Adjusted R Square = 1 − (1 − R²)(n − 1)/(n − k − 1) with k = 2: ${r4(o.adj)} (R Square is ${r4(o.r2)}).`, traps: [{ value: o.r2, why: "That is R Square; the adjusted one is the next line." }] }),
        part({ label: "Adjusted R² (advertising only)", cell: D(r33 + 1), tone: "pink", format: "prob", answer: red.adj, formula: `=1-(1-RSQ(${Yr},${X1r}))*(${N8}-1)/(${N8}-2)`, explain: `Re-run with X = advertising only: Adjusted R Square = ${r4(red.adj)} (R Square ${r4(red.r2)}, a little lower than the full model's ${r4(o.r2)}).`, traps: [{ value: red.r2, why: "That is R Square; the adjusted one is the next line." }] }),
        { label: "Higher adjusted R²", cell: D(r33 + 2), tone: "pink", options: ["Full", "Reduced"], answer: better, formula: `"${better}"`, explain: `${better}: dropping the manager's age (|t| = ${round(Math.abs(o.t[2]), 3)} < 1) lowers R² slightly but raises the adjusted R² (${r4(o.adj)} → ${r4(red.adj)}), so the simpler model is preferred.` },
      ] },
      { n: 34, points: 1, lesson: 23, title: "Why adjusted R²?", parts: [
        { label: "Why adjusted R²", cell: D(r34), tone: "pink", options: ["A", "B", "C", "D"], answer: "B", formula: "\"B\"", explain: "R² can only go up (or stay the same) when a variable is added, so it always favours the bigger model; the adjusted R² = 1 − (1 − R²)(n − 1)/(n − k − 1) penalises extra variables, so it can compare models with different numbers of X's." },
      ] },
    ],
  };
})();

export const DIAG_FINAL2: DPaper = {
  id: "dx:final2",
  title: "Final practice test",
  header: "AQM1000, Fall 2026, Final practice test (AQM Prep)",
  file: "AQM-Final-practice-test-2",
  minutes: 120,
  instructions: [
    "This exam is 2 hours long.",
    "You are permitted to bring a double-sided handwritten note-sheet on standard letter size paper.",
    "No calculators. Scrap paper is provided.",
    "Your answers are to be inputted in the Excel file provided.",
    "No window other than the Excel file should be open on your screen for the duration of the exam.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Blue answer cells need to contain an Excel formula to receive credit. Pink cells just require the answer.",
    "For hypothesis testing simply write R for reject and DR for don't reject.",
    "Failure to adhere to the above instructions will result in you losing points.",
    "Any unauthorized use of phones or AI will result in your immediate dismissal from the exam.",
    "If you have any questions, please raise your hand. A proctor or I will address you.",
    "The Canvas submission deadline is strict. No consideration will be given to late submissions or blank files submitted in error.",
    "AQM Prep: this practice final follows the announced balance, about one third Exam 1 material, one third Exam 2 material and one third regression.",
  ],
  sections: [desc, linear, prob, ci, ht, two, reg, multi],
};
