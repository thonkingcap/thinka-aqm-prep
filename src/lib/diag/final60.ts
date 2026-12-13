// Final diagnostic, 60 minutes: half the length of the 2-hour practice final (dx:final2), at the same pace
// (45 points in 60 minutes, as 90 in 120), with the same announced balance: one third each.
//   Exam 1 third  [15]  1 Descriptive statistics [6]  2 Linear models [3]  3 Probability [6]
//   Exam 2 third  [15]  4 Confidence intervals [5]  5 Hypothesis testing [10]
//   Regression    [15]  6 Regression [12] (Lessons 20–22)  7 Multiple regression [3] (Lesson 23)
// One question per big idea, so the report says where to go back. New scenarios and numbers (none shared with
// dx:final or dx:final2), every one fixed by a mulberry32 seed, and every answer computed here from the data.
// The professor's conventions as in final2.ts: one-tail functions only, a two-tailed p-value chosen by the sign
// of the statistic, QUARTILE.EXC or .INC both accepted, whiskers capped by the data (upper = the smaller of MAX
// and Q3 + 1.5·IQR, lower = the greater of MIN and Q1 − 1.5·IQR).
import { qn, table, label, hint, data, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, int, round, tolFor } from "../lessons/kit.ts";
import { ols, tinv, tcdf } from "../lessons/regkit.ts";
import { normCdf, normInv, chisqCdf, chisqInv } from "../stats.ts";

// ---------- local helpers (as in final2.ts) ----------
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
const num = (v: number) => `=${String(v)}`;
const r4 = (x: number) => round(x, 4);
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const ERRS = ["None", "I", "II", "Depends on alpha"];

// =====================================================================================================
// 1. Descriptive statistics [6]  (Lessons 2–4: AVERAGE, STDEV.S, COUNTIF, quartiles, IQR, whiskers)
// =====================================================================================================
const N1 = 40, G0 = 5, G1 = G0 + N1 - 1; // Table 1 rows 5..44
const LONG = 60;
const GYM = (() => {
  const rng = mulberry32(20261660);
  for (let k = 0; k < 5000; k++) {
    // Gym session lengths (minutes): right-skewed, with a few very long sessions beyond the upper fence.
    const x = Array.from({ length: N1 }, () => round(Math.exp(Math.log(46) + 0.32 * gauss(rng)), 0));
    if (x.some((v) => v === LONG || v < 15)) continue;
    const ok = [pctExc, pctInc].every((q) => {
      const q1 = q(x, 0.25), q3 = q(x, 0.75), iqr = q3 - q1;
      const mx = Math.max(...x), mn = Math.min(...x);
      // The max sits beyond Q3 + 1.5·IQR (so the upper whisker is the fence), and the min sits inside
      // Q1 − 1.5·IQR (so the lower whisker is the min): both halves of the rule get used.
      return mx > q3 + 1.5 * iqr + 3 && mn > q1 - 1.5 * iqr + 3;
    });
    if (!ok) continue;
    const over = x.filter((v) => v > LONG).length;
    if (over < 4 || over > 12) continue;
    return x;
  }
  throw new Error("final60: no gym data");
})();

const desc: DSection = (() => {
  const x = GYM;
  const c: Record<string, Cell> = {};
  const R = `$J$${G0}:$J$${G1}`;
  table(c, "I3", "Table 1"); table(c, "I4", "Session"); table(c, "J4", "Length (minutes)");
  col(c, "I", G0, x.map((_, i) => i + 1)); col(c, "J", G0, x);
  qn(c, 1, 3); ["Mean", "Standard deviation", `Proportion of sessions longer than ${LONG} minutes`].forEach((t, i) => label(c, `C${3 + i}`, t));
  qn(c, 2, 7); ["Interquartile range", "Upper whisker", "Lower whisker"].forEach((t, i) => label(c, `C${7 + i}`, t));
  const m = mean(x), s = sdS(x), sP = s * Math.sqrt((N1 - 1) / N1);
  const over = x.filter((v) => v > LONG).length / N1;
  const mn = Math.min(...x), mx = Math.max(...x);
  const qE = [pctExc(x, 0.25), pctExc(x, 0.75)], qI = [pctInc(x, 0.25), pctInc(x, 0.75)];
  const iqrE = qE[1] - qE[0], iqrI = qI[1] - qI[0];
  const upE = Math.min(mx, qE[1] + 1.5 * iqrE), upI = Math.min(mx, qI[1] + 1.5 * iqrI);
  const loE = Math.max(mn, qE[0] - 1.5 * iqrE), loI = Math.max(mn, qI[0] - 1.5 * iqrI);
  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: `A gym recorded the length of ${N1} workout sessions, in minutes. They are in Table 1.` },
      { kind: "q", n: 1, text: `Find the mean and the standard deviation of the session lengths, and the proportion of sessions that lasted longer than ${LONG} minutes.`, points: 3 },
      { kind: "q", n: 2, text: "Find the interquartile range of the session lengths, and the upper and lower whiskers of their boxplot.", points: 3 },
    ],
    cells: c, widths: { 2: 44, 8: 10, 9: 17 },
    questions: [
      { n: 1, points: 3, lesson: 4, title: "Mean, standard deviation and a proportion", parts: [
        part({ label: "Mean", cell: "D3", tone: "blue", answer: m, formula: `=AVERAGE(${R})`, explain: `AVERAGE of the ${N1} session lengths: ${r4(m)}.`, traps: [{ value: pctInc(x, 0.5), why: "That is the median; the mean is AVERAGE." }] }),
        part({ label: "Standard deviation", cell: "D4", tone: "blue", answer: s, formula: `=STDEV.S(${R})`, explain: "STDEV.S: the sessions are a sample, so divide by n − 1.",
          traps: [{ value: sP, why: "STDEV.P divides by n; a sample uses STDEV.S (n − 1)." }, { value: s * s, why: "That is the variance; the standard deviation is its square root." }] }),
        part({ label: `Proportion longer than ${LONG}`, cell: "D5", tone: "blue", format: "prob", tol: 1e-9, answer: over, formula: `=COUNTIF(${R},">${LONG}")/COUNT(${R})`,
          explain: `COUNTIF(…, ">${LONG}") counts the long sessions (${Math.round(over * N1)}); divide by the ${N1} sessions.`,
          traps: [{ value: over * N1, why: "That is the number of long sessions; the proportion divides it by the 40 sessions." }, { value: 1 - over, why: "That is the proportion of sessions of 60 minutes or less." }] }),
      ] },
      { n: 2, points: 3, lesson: 4, title: "IQR and the boxplot whiskers", parts: [
        part({ label: "Interquartile range", cell: "D7", tone: "blue", answer: iqrE, alts: [iqrI], formula: `=QUARTILE.EXC(${R},3)-QUARTILE.EXC(${R},1)`,
          explain: `IQR = Q3 − Q1 = ${r4(qE[1])} − ${r4(qE[0])} = ${r4(iqrE)} with QUARTILE.EXC; the .INC quartiles give ${r4(iqrI)}, also accepted.`,
          traps: [{ value: mx - mn, why: "That is the range (max − min), not the IQR (Q3 − Q1)." }, { value: qE[1], why: "That is Q3 alone; the IQR is Q3 − Q1." }] }),
        part({ label: "Upper whisker", cell: "D8", tone: "blue", answer: upE, alts: [upI], formula: `=MIN(MAX(${R}),QUARTILE.EXC(${R},3)+1.5*D7)`,
          explain: `The upper whisker is the smaller of MAX and Q3 + 1.5·IQR. Here Q3 + 1.5·IQR = ${r4(qE[1] + 1.5 * iqrE)} is below the max ${mx}, so the whisker is ${r4(upE)} (the longest sessions are drawn as outliers beyond it). With .INC quartiles it is ${r4(upI)}, also accepted.`,
          traps: [{ value: mx, why: `The max (${mx}) is beyond Q3 + 1.5·IQR, so the whisker stops at Q3 + 1.5·IQR: it is the smaller of the two.` }, { value: qE[1] + iqrE, why: "Forgot the 1.5: Q3 + 1.5·IQR." }] }),
        part({ label: "Lower whisker", cell: "D9", tone: "blue", answer: loE, alts: [loI], formula: `=MAX(MIN(${R}),QUARTILE.EXC(${R},1)-1.5*D7)`,
          explain: `The lower whisker is the greater of MIN and Q1 − 1.5·IQR. Here Q1 − 1.5·IQR = ${r4(qE[0] - 1.5 * iqrE)} is below the min ${mn}, so the whisker is the min, ${mn}.`,
          traps: [{ value: qE[0] - 1.5 * iqrE, why: `Q1 − 1.5·IQR is below the shortest session (${mn}); a whisker never reaches past the data, so it is the greater of the two: the min.` }, { value: qI[0] - 1.5 * iqrI, why: `Q1 − 1.5·IQR is below the shortest session (${mn}); the whisker is the greater of the two: the min.` }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Linear models [3]  (Lesson 8: profit and breakeven)
// =====================================================================================================
const LF = 2800, LV = 1.15, LP = 4.25, LQ = 26;
const linear: DSection = (() => {
  const c: Record<string, Cell> = {};
  label(c, "H3", "Fixed cost (per month)"); data(c, "I3", LF);
  label(c, "H4", "Cost to bake a loaf"); data(c, "I4", LV);
  label(c, "H5", "Price of a loaf"); data(c, "I5", LP);
  qn(c, 3, 3); label(c, "C3", "Monthly profit");
  qn(c, 4, 5); label(c, "C5", "Least number a month");
  const prof = 30 * LQ * (LP - LV) - LF;
  const be = LF / (LP - LV), least = Math.floor(be) + 1;
  return {
    tab: "Linear models", title: "Linear models",
    items: [
      { kind: "lead", text: `A bakery sells sourdough loaves for $${LP} each. Each loaf costs $${LV} to bake and the bakery has fixed costs of $${LF} a month. Assume there are 30 days in a month.` },
      { kind: "q", n: 3, text: `If the bakery sells ${LQ} loaves every day, how much money does it make or lose each month? If the answer is a loss, make sure your answer is negative.`, points: 1 },
      { kind: "q", n: 4, text: "What is the least number of loaves the bakery must sell in a month in order to make a profit?", points: 2 },
    ],
    cells: c, widths: { 2: 22, 7: 22 },
    questions: [
      { n: 3, points: 1, lesson: 8, title: "Monthly profit or loss", parts: [part({
        label: "Monthly profit", cell: "D3", tone: "blue", answer: prof, formula: `=30*${LQ}*(I5-I4)-I3`,
        explain: `Profit = q(P − V) − F with q = 30 × ${LQ} = ${30 * LQ} a month: ${30 * LQ} × ${round(LP - LV, 2)} − ${LF} = ${round(prof, 2)}${prof < 0 ? ", a loss, so negative" : ""}.`,
        traps: [{ value: LQ * (LP - LV) - LF, why: `Used ${LQ} a month: ${LQ} is per day, so multiply by 30.` }, { value: 30 * LQ * LP - LF, why: "Left out the cost of baking: profit = q(P − V) − F." }],
      })] },
      { n: 4, points: 2, lesson: 8, title: "Least number for a profit", parts: [part({
        label: "Least number a month", cell: "D5", tone: "blue", answer: least, tol: 0, formula: "=INT(I3/(I5-I4))+1",
        explain: `Breakeven q = F/(P − V) = ${LF}/${round(LP - LV, 2)} = ${r4(be)}, so the least whole number with a profit is ${least}.`,
        traps: [{ value: Math.floor(be), why: `Rounded the breakeven down: ${Math.floor(be)} loaves still make a loss.` }, { value: be, why: "Gave the exact breakeven; the answer is a whole number of loaves above it." }],
      })] },
    ],
  };
})();

// =====================================================================================================
// 3. Probability [6]  (Lessons 9–11: E[X] and SD, a two-way table, normal probabilities and independence)
// =====================================================================================================
const PX = [0, 1, 2, 3], PP = [0.45, 0.3, 0.15, 0.1];
const EX = sum(PX.map((x, i) => x * PP[i]));
const VX = sum(PX.map((x, i) => PP[i] * (x - EX) ** 2));
// Two-way table: rows North/South, columns Card/Cash/App.
const TW = { North: [96, 30, 54], South: [120, 42, 58] };
const WMU = 2.4, WSD = 0.3, WCUT = 2.9;
const prob: DSection = (() => {
  const c: Record<string, Cell> = {};
  table(c, "C2", "Table 2"); table(c, "C3", "x", "center"); table(c, "D3", "Pr(X=x)", "center");
  col(c, "C", 4, PX); col(c, "D", 4, PP);
  qn(c, 5, 3); label(c, "F3", "E[X]"); label(c, "F4", "SD[X]");
  table(c, "C10", "Table 3");
  ["Card", "Cash", "App", "Total"].forEach((h, j) => table(c, `${"DEFG"[j]}11`, h, "center"));
  label(c, "C12", "North"); label(c, "C13", "South"); label(c, "C14", "Total");
  const tot = TW.North.map((v, j) => v + TW.South[j]);
  [...TW.North, sum(TW.North)].forEach((v, j) => data(c, `${"DEFG"[j]}12`, v));
  [...TW.South, sum(TW.South)].forEach((v, j) => data(c, `${"DEFG"[j]}13`, v));
  [...tot, sum(tot)].forEach((v, j) => data(c, `${"DEFG"[j]}14`, v));
  const N = sum(tot), nS = sum(TW.South);
  qn(c, 6, 16); label(c, "C16", "Pr(Card given South)"); label(c, "C17", "Pr(South or App)");
  qn(c, 7, 19); label(c, "C19", `Pr(X > ${WCUT})`); label(c, "C20", `Pr(all 3 parcels under ${WCUT} kg)`);
  label(c, "F19", "mean"); data(c, "G19", WMU); label(c, "F20", "standard deviation"); data(c, "G20", WSD);
  const pCS = TW.South[0] / nS, pSorA = (nS + tot[2] - TW.South[2]) / N;
  const pOver = 1 - nd(WCUT, WMU, WSD), pUnder = nd(WCUT, WMU, WSD);
  return {
    tab: "Probability", title: "Probability",
    items: [
      { kind: "lead", text: "The number of items X that a customer of an online store returns in a month has the probability distribution in Table 2: Pr(X=0) = 0.45, Pr(X=1) = 0.3, Pr(X=2) = 0.15 and Pr(X=3) = 0.1." },
      { kind: "q", n: 5, text: "Find the expectation and the standard deviation of X.", points: 2 },
      { kind: "lead", text: `A café chain surveyed ${N} customers. Table 3 shows the region of the café they visited (North or South) and how they paid (Card, Cash or App). A customer is chosen at random.` },
      { kind: "q", n: 6, text: "Find the probability that the customer paid by card given that they visited a South café, Pr(Card given South), and the probability that they visited a South café or paid with the app, Pr(South or App). Keep your answers exact and do not round.", points: 2 },
      { kind: "lead", text: `The weight of a parcel a courier delivers is normally distributed with mean ${WMU} kg and standard deviation ${WSD} kg.` },
      { kind: "q", n: 7, text: `What is the probability that a parcel weighs more than ${WCUT} kg? A driver picks up 3 parcels, each independent of the others: what is the probability that all 3 weigh under ${WCUT} kg?`, points: 2 },
    ],
    cells: c, widths: { 2: 34, 5: 18 },
    questions: [
      { n: 5, points: 2, lesson: 9, title: "Expectation and SD of X", parts: [
        part({ label: "E[X]", cell: "G3", tone: "blue", answer: EX, tol: 1e-9, formula: "=SUMPRODUCT(C4:C7,D4:D7)", explain: `E[X] = Σ x·Pr(X=x) = ${round(EX, 6)}.`, traps: [{ value: mean(PX), why: "The plain average of 0–3; weight each value by its probability." }] }),
        part({ label: "SD[X]", cell: "G4", tone: "blue", answer: Math.sqrt(VX), tol: 1e-9, formula: "=SQRT(SUMPRODUCT(C4:C7,C4:C7,D4:D7)-G3^2)", explain: `Var[X] = Σ Pr(X=x)(x − E[X])² = ${round(VX, 6)}, so SD = √Var = ${round(Math.sqrt(VX), 6)}.`, traps: [{ value: VX, why: "That is the variance; the SD is its square root." }] }),
      ] },
      { n: 6, points: 2, lesson: 10, title: "Conditional probability and 'or' from a table", parts: [
        part({ label: "Pr(Card given South)", cell: "D16", tone: "blue", format: "prob", tol: 1e-9, answer: pCS, formula: "=D13/G13", explain: `Given South, only the ${nS} South customers count: ${TW.South[0]}/${nS}.`, traps: [{ value: TW.South[0] / tot[0], why: "That is Pr(South given Card): divide by the South total." }, { value: TW.South[0] / N, why: "That is Pr(Card and South)." }] }),
        part({ label: "Pr(South or App)", cell: "D17", tone: "blue", format: "prob", tol: 1e-9, answer: pSorA, formula: "=(G13+F14-F13)/G14", explain: `Pr(South) + Pr(App) − Pr(South and App) = (${nS} + ${tot[2]} − ${TW.South[2]})/${N}.`, traps: [{ value: (nS + tot[2]) / N, why: "Counted South app payers twice: subtract Pr(South and App)." }] }),
      ] },
      { n: 7, points: 2, lesson: 11, title: "Normal probabilities and independence", parts: [
        part({ label: `Pr(X > ${WCUT})`, cell: "D19", tone: "blue", format: "prob", answer: pOver, formula: `=1-NORM.DIST(${WCUT},G19,G20,TRUE)`, explain: `Right tail: 1 − NORM.DIST(${WCUT}, ${WMU}, ${WSD}, TRUE).`, traps: [{ value: pUnder, why: "That is the left tail; 'more than' is 1 − NORM.DIST(…, TRUE)." }] }),
        part({ label: `Pr(all 3 under ${WCUT})`, cell: "D20", tone: "blue", format: "prob", answer: pUnder ** 3, formula: `=NORM.DIST(${WCUT},G19,G20,TRUE)^3`, explain: `Each parcel is under ${WCUT} kg with probability NORM.DIST(${WCUT}, ${WMU}, ${WSD}, TRUE); independent, so multiply 3 times.`, traps: [{ value: pUnder, why: "That is one parcel; for all 3 independent parcels raise it to the power 3." }, { value: 1 - pOver ** 3, why: "Used the wrong tail: all 3 under is Pr(X < 2.9)^3." }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Confidence intervals [5]  (Lessons 12–15: standard error, the sample mean, a t interval)
// =====================================================================================================
const CMU = 32, CSD = 8, CN = 16, CCUT = 35;
const CI_DATA = (() => { const r = mulberry32(20261664); return Array.from({ length: 12 }, () => round(14.2 + 2.6 * gauss(r), 1)); })();
const ci: DSection = (() => {
  const c: Record<string, Cell> = {};
  label(c, "G3", "mean"); data(c, "H3", CMU); label(c, "G4", "standard deviation"); data(c, "H4", CSD);
  qn(c, 8, 3); label(c, "C3", "Standard error"); label(c, "C4", `Pr(sample mean > ${CCUT})`);
  qn(c, 9, 7); label(c, "C7", "sample standard deviation"); label(c, "C8", "lower limit"); label(c, "C9", "upper limit");
  table(c, "F7", "Table 4"); col(c, "F", 8, CI_DATA);
  const se = CSD / Math.sqrt(CN);
  const m = mean(CI_DATA), s = sdS(CI_DATA), n = CI_DATA.length, t95 = tinv(0.975, n - 1);
  const R = "F8:F19";
  return {
    tab: "Confidence intervals", title: "Sampling and confidence intervals",
    items: [
      { kind: "lead", text: `Commute times in a city are normally distributed with mean μ = ${CMU} minutes and standard deviation σ = ${CSD} minutes.` },
      { kind: "q", n: 8, text: `A researcher asks a random sample of ${CN} commuters. Find the standard error of their sample mean commute time, and the probability that the sample mean is more than ${CCUT} minutes.`, points: 2 },
      { kind: "lead", text: "Table 4 shows how many hours 12 randomly chosen students spent studying last week. The hours are independent and normally distributed, but we know neither the mean nor the standard deviation." },
      { kind: "q", n: 9, text: "Find the sample standard deviation, and construct an interval inside which there is a 95% chance the true mean belongs.", points: 3 },
    ],
    cells: c, widths: { 2: 30, 5: 12, 6: 18 },
    questions: [
      { n: 8, points: 2, lesson: 12, title: "Standard error and the sample mean", parts: [
        part({ label: "Standard error", cell: "D3", tone: "blue", answer: se, formula: `=H4/SQRT(${CN})`, explain: `σ/√n = ${CSD}/√${CN} = ${se}.`, traps: [{ value: CSD / CN, why: "Divided by n; the standard error is σ/√n." }] }),
        part({ label: `Pr(sample mean > ${CCUT})`, cell: "D4", tone: "blue", format: "prob", answer: 1 - nd(CCUT, CMU, se), formula: `=1-NORM.DIST(${CCUT},H3,D3,TRUE)`, explain: `The sample mean is normal with mean ${CMU} and standard deviation σ/√n = ${se}: 1 − NORM.DIST(${CCUT}, ${CMU}, ${se}, TRUE).`, traps: [{ value: 1 - nd(CCUT, CMU, CSD), why: `Used σ = ${CSD}: the sample mean varies by σ/√n.` }, { value: nd(CCUT, CMU, se), why: "That is the left tail; 'more than' is 1 − NORM.DIST." }] }),
      ] },
      { n: 9, points: 3, lesson: 15, title: "CI for the mean, nothing known", parts: [
        part({ label: "sample standard deviation", cell: "D7", tone: "blue", answer: s, formula: `=STDEV.S(${R})`, explain: "STDEV.S (divides by n − 1).", traps: [{ value: s * Math.sqrt((n - 1) / n), why: "STDEV.P divides by n; use STDEV.S." }] }),
        part({ label: "lower limit", cell: "D8", tone: "blue", answer: m - t95 * s / Math.sqrt(n), formula: `=AVERAGE(${R})-T.INV(0.975,COUNT(${R})-1)*D7/SQRT(COUNT(${R}))`, explain: `x̄ − T.INV(0.975, ${n - 1})·S/√n: σ unknown, so t with n − 1 = ${n - 1} degrees of freedom.`, traps: [{ value: m - normInv(0.975) * s / Math.sqrt(n), why: "Used NORM.S.INV; with σ unknown use T.INV, ν = n − 1." }, { value: m - tinv(0.95, n - 1) * s / Math.sqrt(n), why: "Used α instead of α/2: 95% needs T.INV(0.975, n − 1)." }] }),
        part({ label: "upper limit", cell: "D9", tone: "blue", answer: m + t95 * s / Math.sqrt(n), formula: `=AVERAGE(${R})+T.INV(0.975,COUNT(${R})-1)*D7/SQRT(COUNT(${R}))`, explain: `x̄ + T.INV(0.975, ${n - 1})·S/√n.` }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 5. Hypothesis testing [10]  (Lessons 16–18: left-tailed T, chi-squared variance, Type I/II)
// =====================================================================================================
const HMU = 500, HS0 = 30, HN = 14;
const INK = (() => {
  const r = mulberry32(20261665);
  for (let k = 0; k < 5000; k++) {
    const xs = Array.from({ length: HN }, () => Math.round(478 + 38 * gauss(r)));
    const t = (mean(xs) - HMU) / (sdS(xs) / Math.sqrt(HN)), p = tcdf(t, HN - 1);
    const chi = (HN - 1) * varS(xs) / (HS0 * HS0), pc = 1 - chisqCdf(chi, HN - 1);
    if (p < 0.008 || p > 0.04) continue;   // reject the mean claim at 5%
    if (pc > 0.035 || pc < 0.004) continue; // and reject the consistency claim at 5% too
    return xs;
  }
  throw new Error("final60: no cartridge data");
})();
const ht: DSection = (() => {
  const c: Record<string, Cell> = {};
  table(c, "C3", "Table 5"); col(c, "C", 4, INK);
  qn(c, 10, 2); ["alpha", "n", "test statistic", "critical value", "p-value", "decision"].forEach((t, i) => label(c, `F${3 + i}`, t));
  hint(c, "H8", "Write R for reject and DR for don't reject");
  qn(c, 11, 11); ["degrees of freedom", "test statistic", "p-value", "decision"].forEach((t, i) => label(c, `F${12 + i}`, t));
  hint(c, "H15", "Write R for reject and DR for don't reject");
  qn(c, 12, 20); hint(c, "F20", "Write None, I, II or Depends on alpha");
  ["(a)", "(b)", "(c)"].forEach((t, i) => label(c, `C${21 + i}`, t));
  const R = `C4:C${3 + HN}`;
  const x = mean(INK), s = sdS(INK), t = (x - HMU) / (s / Math.sqrt(HN)), tc = tinv(0.05, HN - 1), pt = tcdf(t, HN - 1);
  const chi = (HN - 1) * s * s / (HS0 * HS0), pc = 1 - chisqCdf(chi, HN - 1);
  return {
    tab: "Hypothesis testing", title: "Hypothesis testing",
    items: [
      { kind: "lead", text: `A supplier claims its printer cartridges print at least ${HMU} pages on average. An office suspects they print fewer. Table 5 shows the number of pages printed by ${HN} of its cartridges. Neither the mean nor the standard deviation is known.` },
      { kind: "q", n: 10, text: `Test the null hypothesis H_{0} : μ ≥ ${HMU} with α = 0.05.`, points: 4 },
      { kind: "lead", text: `The supplier also claims its cartridges are consistent, with a standard deviation of at most ${HS0} pages.` },
      { kind: "q", n: 11, text: `Use the sample in Table 5 to test the null hypothesis H_{0} : σ^{2} ≤ ${HS0 * HS0} with α = 0.05.`, points: 3 },
      { kind: "q", n: 12, text: "For each situation below write None if no error has been committed, I if a Type I error has been committed, II if a Type II error has been committed, or Depends on alpha if whether an error has been committed depends on alpha.", points: 3 },
      { kind: "lead", text: `(a) A null hypothesis claims that the mean number of pages is at least ${HMU}. The null hypothesis is rejected, but in fact the true mean is 510.` },
      { kind: "lead", text: "(b) A null hypothesis claims that the mean commute time is 32 minutes. The null hypothesis is not rejected, and in fact the true mean is 32 minutes." },
      { kind: "lead", text: "(c) A null hypothesis claims that the mean weight of a parcel is 2.4 kg, but in fact the true mean is 2.6 kg. The test gives a p-value of 0.04." },
    ],
    cells: c, widths: { 2: 10, 5: 20, 6: 14 },
    questions: [
      { n: 10, points: 4, lesson: 17, title: "Left-tailed T test, σ unknown", parts: [
        part({ label: "alpha", cell: "G3", tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "n", cell: "G4", tone: "pink", answer: HN, tol: 0, formula: `=COUNT(${R})`, explain: `${HN} cartridges in Table 5.` }),
        part({ label: "test statistic", cell: "G5", tone: "blue", answer: t, formula: `=(AVERAGE(${R})-${HMU})/(STDEV.S(${R})/SQRT(G4))`, explain: `σ unknown, so T = (x̄ − ${HMU})/(S/√n) = ${r4(t)} with S = STDEV.S.`, traps: [{ value: (x - HMU) / s, why: "Divided by S instead of S/√n." }] }),
        part({ label: "critical value", cell: "G6", tone: "blue", answer: tc, formula: "=T.INV(G3,G4-1)", explain: `H₀: μ ≥ ${HMU} is a left-tail test: T.INV(α, n − 1) = T.INV(0.05, ${HN - 1}), a negative number.`, traps: [{ value: -tc, why: "Wrong sign: a left-tail critical value is negative." }, { value: tinv(0.025, HN - 1), why: "Used α/2, but this test is one-tailed." }] }),
        part({ label: "p-value", cell: "G7", tone: "blue", format: "prob", answer: pt, formula: "=T.DIST(G5,G4-1,TRUE)", explain: `Left tail: T.DIST(T, ${HN - 1}, TRUE) = ${r4(pt)}.`, traps: [{ value: 1 - pt, why: `Took the right tail; H₀: μ ≥ ${HMU} is a left-tail test.` }, { value: 2 * pt, why: "Doubled it, but this test is one-tailed." }] }),
        { label: "decision", cell: "G8", tone: "pink", options: DECISIONS, answer: decide(pt < 0.05), formula: DEC(pt < 0.05), explain: `p = ${r4(pt)} ${pt < 0.05 ? "<" : ">"} 0.05 (T = ${r4(t)} ${t < tc ? "<" : ">"} ${r4(tc)}): ${pt < 0.05 ? "reject H₀; the cartridges print fewer than 500 pages on average" : "don't reject H₀"}.` },
      ] },
      { n: 11, points: 3, lesson: 18, title: "Chi-squared test for a variance", parts: [
        part({ label: "degrees of freedom", cell: "G12", tone: "pink", answer: HN - 1, tol: 0, formula: `=COUNT(${R})-1`, explain: `n − 1 = ${HN - 1}.`, traps: [{ value: HN, why: "Used n; the chi-squared statistic has n − 1 degrees of freedom." }] }),
        part({ label: "test statistic", cell: "G13", tone: "blue", answer: chi, formula: `=G12*VAR.S(${R})/${HS0 * HS0}`, explain: `χ² = (n − 1)S²/σ₀² = ${HN - 1} × ${r4(s * s)}/${HS0 * HS0} = ${r4(chi)}.`, traps: [{ value: (HN - 1) * s / HS0, why: "Used S and σ; the statistic uses the variances S² and σ₀²." }, { value: HN * s * s / (HS0 * HS0), why: "Used n instead of n − 1." }] }),
        part({ label: "p-value", cell: "G14", tone: "blue", format: "prob", answer: pc, formula: "=1-CHISQ.DIST(G13,G12,TRUE)", explain: `Right tail (H₀: σ² ≤ ${HS0 * HS0}): 1 − CHISQ.DIST(χ², ${HN - 1}, TRUE) = ${r4(pc)}. The critical value would be CHISQ.INV(0.95, ${HN - 1}) = ${r4(chisqInv(0.95, HN - 1))}.`, traps: [{ value: 1 - pc, why: `Took the left tail; H₀: σ² ≤ ${HS0 * HS0} is a right-tail test.` }] }),
        { label: "decision", cell: "G15", tone: "pink", options: DECISIONS, answer: decide(pc < 0.05), formula: DEC(pc < 0.05), explain: `p = ${r4(pc)} ${pc < 0.05 ? "<" : ">"} 0.05: ${pc < 0.05 ? "reject H₀; the cartridges vary more than the supplier claims" : "don't reject H₀"}.` },
      ] },
      { n: 12, points: 3, lesson: 16, title: "Type I and Type II errors", parts: [
        { label: "(a) rejected, but H₀ true", cell: "D21", tone: "pink", options: ERRS, answer: "I", formula: "\"I\"", explain: "μ = 510 makes H₀: μ ≥ 500 true, and it was rejected: rejecting a true null hypothesis is a Type I error." },
        { label: "(b) not rejected, and H₀ true", cell: "D22", tone: "pink", options: ERRS, answer: "None", formula: "\"None\"", explain: "H₀ is true and was not rejected: the right decision, no error." },
        { label: "(c) H₀ false, p = 0.04", cell: "D23", tone: "pink", options: ERRS, answer: "Depends on alpha", formula: "\"Depends on alpha\"", explain: "H₀ is false (μ = 2.6), so not rejecting it would be a Type II error. With p = 0.04 we reject if α > 0.04 (e.g. α = 0.05: no error) but not if α < 0.04 (e.g. α = 0.01: a Type II error). So it depends on alpha." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 6. Regression [12]  (Lessons 20–22: scatter, line, prediction, SSE/SE/R², slope test, CI for the slope)
// =====================================================================================================
const N6 = 15, X6 = 70;
const FLATS = (() => {
  const rng = mulberry32(20261666);
  for (let k = 0; k < 20000; k++) {
    const x = Array.from({ length: N6 }, () => int(rng, 35, 110));
    if (new Set(x).size < N6 - 1) continue;
    const y = x.map((v) => Math.round((620 + 14.5 * v + 140 * gauss(rng)) / 5) * 5);
    const o = ols([x], y);
    if (o.t[1] < 4 || o.t[1] > 9 || o.r2 < 0.55 || o.r2 > 0.85) continue;
    return { x, y, o };
  }
  throw new Error("final60: no rent data");
})();
const reg: DSection = (() => {
  const { x, y, o } = FLATS;
  const [b0, b1] = o.b;
  const n = N6, df = n - 2;
  const first = 4, last = first + n - 1;
  const Y = `D${first}:D${last}`, X = `E${first}:E${last}`;
  const c: Record<string, Cell> = {};
  qn(c, 13, 2); table(c, "C2", "Table 6"); hint(c, "G2", "Chart here (Question 13). Put the Toolpak Regression output at cell R2.");
  ["Flat", "Monthly rent ($)", "Size (m²)"].forEach((h, j) => table(c, `${"CDE"[j]}3`, h, "center"));
  col(c, "C", first, x.map((_, i) => i + 1)); col(c, "D", first, y); col(c, "E", first, x);
  const q14 = last + 3; // 21
  qn(c, 14, q14); label(c, `C${q14}`, "y intercept"); label(c, `C${q14 + 1}`, "slope"); label(c, `C${q14 + 2}`, "Predicted rent");
  hint(c, `F${q14}`, "Correct to 3 d.p.");
  const q15 = q14 + 4; qn(c, 15, q15); ["SSE", "standard error", "R-squared"].forEach((t, i) => label(c, `C${q15 + i}`, t));
  const q16 = q15 + 4; qn(c, 16, q16); ["test statistic", "p-value", "decision"].forEach((t, i) => label(c, `C${q16 + i}`, t)); hint(c, `F${q16 + 2}`, "Write R for reject and DR for don't reject");
  const q17 = q16 + 4; qn(c, 17, q17); ["Lower 95%", "Upper 95%"].forEach((t, i) => label(c, `C${q17 + i}`, t));
  const slopeSE = `(STEYX(${Y},${X})/SQRT(DEVSQ(${X})))`;
  const t = o.t[1], p = t < 0 ? 2 * tcdf(t, df) : 2 * (1 - tcdf(t, df));
  const t95 = tinv(0.975, df), seB1 = o.se[1];
  const ox = ols([y], x);
  const D = (r: number) => `D${r}`;
  return {
    tab: "Regression", title: "Regression",
    items: [
      { kind: "lead", text: `Table 6 shows ${n} flats for rent in a city: the monthly rent ($) and the size of the flat (m²).` },
      { kind: "q", n: 13, text: "Produce an appropriate chart in the space provided showing how the rent depends on the size of the flat. Include a trendline.", points: 1 },
      { kind: "q", n: 14, text: `Find the y-intercept and slope of the line of best fit and use this to predict the monthly rent of a flat of ${X6} m².`, points: 3 },
      { kind: "q", n: 15, text: "Use the Regression feature of the Data Analysis Toolpak (output it to cell R2; keep the default 95% confidence level, so leave the Confidence Level box unticked) to find SSE, the standard error and the R-squared score.", points: 3 },
      { kind: "lead", text: "We will test the null hypothesis that there is no linear relationship between size and rent, i.e. that the slope is zero." },
      { kind: "q", n: 16, text: "Using your regression output, give the test statistic and the p-value for the slope, and decide whether to reject (R) or don't reject (DR) the null hypothesis with α = 0.05.", points: 3 },
      { kind: "q", n: 17, text: "Give a 95% confidence interval for the slope.", points: 2 },
    ],
    cells: c, widths: { 2: 26, 3: 16, 4: 12 },
    questions: [
      { n: 13, points: 1, lesson: 20, title: "Scatter chart with a trendline", parts: [],
        unmarked: `A scatter (XY) chart with size on the horizontal axis (the predictor) and rent on the vertical axis (the response), markers only, a linear trendline, a title and axis titles with units (m², $). The trendline should read y = ${round(b1, 3)}x + ${round(b0, 3)}.` },
      { n: 14, points: 3, lesson: 20, title: "Line of best fit and a prediction", parts: [
        part({ label: "y intercept", cell: D(q14), tone: "pink", answer: b0, formula: `=INTERCEPT(${Y},${X})`, explain: "From the trendline, the Toolpak's Intercept coefficient, or =INTERCEPT(Y range, X range) with rent as Y.", traps: [{ value: ox.b[0], why: "Swapped X and Y: rent (Y) depends on size (X)." }] }),
        part({ label: "slope", cell: D(q14 + 1), tone: "pink", answer: b1, formula: `=SLOPE(${Y},${X})`, explain: `Extra dollars of monthly rent for each extra m²: ${r4(b1)}.`, traps: [{ value: ox.b[1], why: "Swapped X and Y: SLOPE wants the rent (Y) column first." }] }),
        part({ label: "Predicted rent", cell: D(q14 + 2), tone: "blue", answer: b0 + X6 * b1, formula: `=${D(q14)}+${X6}*${D(q14 + 1)}`, explain: `ŷ = intercept + ${X6} × slope = ${round(b0 + X6 * b1, 2)}.`, traps: [{ value: b1 + X6 * b0, why: "Swapped the intercept and the slope." }, { value: X6 * b1, why: "Forgot the intercept." }] }),
      ] },
      { n: 15, points: 3, lesson: 21, title: "SSE, standard error and R²", parts: [
        part({ label: "SSE", cell: D(q15), tone: "pink", answer: o.sse, formula: `=DEVSQ(${Y})*(1-RSQ(${Y},${X}))`, explain: `The Toolpak's Residual SS: Σ(y − ŷ)² = ${round(o.sse, 3)}.`, traps: [{ value: o.ssr, why: "That is SSR (Regression SS); SSE is the Residual row." }, { value: o.sst, why: "That is SST (the Total row); SSE is the Residual row." }] }),
        part({ label: "standard error", cell: D(q15 + 1), tone: "pink", answer: o.s, formula: `=STEYX(${Y},${X})`, explain: `Regression Statistics › Standard Error: √(SSE/(n − 2)) = √(${round(o.sse, 2)}/${df}) = ${r4(o.s)}.`, traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1; the regression standard error divides SSE by n − 2." }, { value: seB1, why: "That is the slope's standard error (the Size row); the regression's Standard Error is in Regression Statistics." }] }),
        part({ label: "R-squared", cell: D(q15 + 2), tone: "pink", format: "prob", answer: o.r2, formula: `=RSQ(${Y},${X})`, explain: `R² = SSR/SST = ${r4(o.r2)}: the share of the variation in rent that size explains.`, traps: [{ value: Math.sqrt(o.r2), why: "That is Multiple R, not R Square." }, { value: o.adj, why: "That is the Adjusted R Square; R Square is the line above." }] }),
      ] },
      { n: 16, points: 3, lesson: 22, title: "Slope test from the Toolpak", parts: [
        part({ label: "test statistic", cell: D(q16), tone: "pink", answer: t, formula: `=SLOPE(${Y},${X})/${slopeSE}`, explain: `The t Stat in the Size row: coefficient ÷ its standard error = ${r4(b1)}/${r4(seB1)} = ${r4(t)}, on n − 2 = ${df} degrees of freedom.`, traps: [{ value: o.t[0], why: "Used the Intercept row; the slope test is the Size row." }] }),
        part({ label: "p-value", cell: D(q16 + 1), tone: "pink", format: "prob", answer: p, formula: t < 0 ? `=2*T.DIST(${D(q16)},${df},TRUE)` : `=2*(1-T.DIST(${D(q16)},${df},TRUE))`, explain: `The P-value in the Size row (two-tailed, t on ${df} df): ${p.toExponential(3)}. By hand: t is ${t < 0 ? "negative, 2·T.DIST(t, n − 2, TRUE)" : "positive, 2·(1 − T.DIST(t, n − 2, TRUE))"}.`, traps: [{ value: o.p[0], why: "That is the Intercept's p-value; the slope test is the Size row." }] }),
        { label: "decision", cell: D(q16 + 2), tone: "pink", options: DECISIONS, answer: decide(p < 0.05), formula: DEC(p < 0.05), explain: `p = ${p.toExponential(3)} ${p < 0.05 ? "<" : ">"} 0.05: ${p < 0.05 ? "reject H₀: slope = 0; size and rent are linearly related" : "don't reject H₀"}.` },
      ] },
      { n: 17, points: 2, lesson: 22, title: "Confidence interval for the slope", parts: [
        part({ label: "Lower 95%", cell: D(q17), tone: "pink", answer: b1 - t95 * seB1, formula: `=SLOPE(${Y},${X})-T.INV(0.975,${df})*${slopeSE}`, explain: `Lower 95% in the Size row: b₁ − T.INV(0.975, ${df})·SE(b₁).`, traps: [{ value: o.lo[0], why: "Read the Intercept row; the slope is the Size row." }, { value: b1 - tinv(0.95, df) * seB1, why: "Used α instead of α/2 (that is the 90% interval)." }] }),
        part({ label: "Upper 95%", cell: D(q17 + 1), tone: "pink", answer: b1 + t95 * seB1, formula: `=SLOPE(${Y},${X})+T.INV(0.975,${df})*${slopeSE}`, explain: `Upper 95%: b₁ + T.INV(0.975, ${df})·SE(b₁).`, traps: [{ value: o.hi[0], why: "Read the Intercept row; the slope is the Size row." }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 7. Multiple regression [3]  (Lesson 23: Toolpak coefficients, a prediction, which variable is significant)
// =====================================================================================================
const N7 = 20, FT0 = 3.2, SEATS0 = 40;
const CAFES = (() => {
  const rng = mulberry32(20261667);
  for (let k = 0; k < 20000; k++) {
    const ft = Array.from({ length: N7 }, () => round(1 + 4 * rng(), 1));
    const seats = Array.from({ length: N7 }, () => int(rng, 20, 70));
    const y = ft.map((f, i) => round(9 + 5.2 * f + 0.02 * seats[i] + 2.1 * gauss(rng), 1));
    const o = ols([ft, seats], y);
    if (o.p[1] > 1e-5) continue;                          // foot traffic clearly matters
    if (o.p[2] < 0.25) continue;                          // the number of seats does not
    return { ft, seats, y, o };
  }
  throw new Error("final60: no café data");
})();
const SIG = ["Foot traffic", "Seats", "Both", "Neither"];
const multi: DSection = (() => {
  const { ft, seats, y, o } = CAFES;
  const [b0, b1, b2] = o.b;
  const first = 5, last = first + N7 - 1;
  const c: Record<string, Cell> = {};
  table(c, "C3", "Table 7"); hint(c, "H3", "Regression output here: output it to cell H4");
  ["Café", "Weekly sales ($000) (Y)", "Foot traffic (000 people) (X1)", "Seats (X2)"].forEach((h, j) => table(c, `${"CDEF"[j]}4`, h, "center"));
  col(c, "C", first, ft.map((_, i) => i + 1)); col(c, "D", first, y); col(c, "E", first, ft); col(c, "F", first, seats);
  const r = last + 3; // 27
  qn(c, 18, r);
  label(c, `C${r}`, "Foot traffic coefficient"); label(c, `C${r + 1}`, "Predicted weekly sales"); label(c, `C${r + 2}`, "Significant at α = 0.05");
  hint(c, `F${r + 2}`, "Write Foot traffic, Seats, Both or Neither");
  const sig = o.p[1] < 0.05 && o.p[2] < 0.05 ? "Both" : o.p[1] < 0.05 ? "Foot traffic" : o.p[2] < 0.05 ? "Seats" : "Neither";
  const pred = b0 + b1 * FT0 + b2 * SEATS0;
  return {
    tab: "Multiple regression", title: "Multiple regression",
    items: [
      { kind: "lead", text: `Table 7 shows, for ${N7} cafés of a chain, the weekly sales ($000), the weekly foot traffic past the café (thousands of people) and the number of seats.` },
      { kind: "q", n: 18, text: `Perform a multiple regression analysis of weekly sales on foot traffic and seats using the Data Analysis Toolpak (keep the default 95% confidence level), and output the results in cell H4. Give the foot traffic coefficient, predict the weekly sales of a café with a foot traffic of ${FT0 * 1000} people and ${SEATS0} seats, and say which variables are significant at α = 0.05.`, points: 3 },
    ],
    cells: c, widths: { 2: 30, 3: 20, 4: 24, 5: 12 },
    questions: [
      { n: 18, points: 3, lesson: 23, title: "Toolpak multiple regression", parts: [
        part({ label: "Foot traffic coefficient", cell: `D${r}`, tone: "pink", answer: b1, formula: num(b1), explain: `The Foot traffic row of the Coefficients column: ${r4(b1)} ($000 of weekly sales per extra 1000 people, holding seats fixed). Input Y Range = Weekly sales, Input X Range = both X columns together (E4:F${last}), Labels ticked.`, traps: [{ value: ols([ft], y).b[1], why: "That is the slope from foot traffic alone; read the multiple regression's row." }, { value: b2, why: "That is the Seats coefficient." }] }),
        part({ label: "Predicted weekly sales", cell: `D${r + 1}`, tone: "blue", answer: pred, formula: `=${b0}+D${r}*${FT0}${b2 < 0 ? "-" : "+"}${Math.abs(b2)}*${SEATS0}`, explain: `ŷ = b₀ + b₁ × ${FT0} + b₂ × ${SEATS0} = ${round(b0, 4)} + ${round(b1, 4)} × ${FT0} + ${round(b2, 4)} × ${SEATS0} (foot traffic in thousands, so ${FT0}).`, traps: [{ value: b0 + b1 * FT0 * 1000 + b2 * SEATS0, why: `Used ${FT0 * 1000} people; foot traffic is in thousands, so x₁ = ${FT0}.` }, { value: b0 + b1 * FT0, why: "Left out the seats term." }] }),
        { label: "Significant at α = 0.05", cell: `D${r + 2}`, tone: "pink", options: SIG, answer: sig, formula: `"${sig}"`, explain: `The P-values: foot traffic ${o.p[1].toExponential(2)} (< 0.05, significant), seats ${r4(o.p[2])} (> 0.05, not significant).` },
      ] },
    ],
  };
})();

export const DIAG_FINAL60: DPaper = {
  id: "dx:final60",
  title: "Final diagnostic (1 hour)",
  header: "AQM1000, Fall 2026, Final diagnostic, 1 hour (AQM Prep)",
  file: "AQM-Final-diagnostic-1-hour",
  minutes: 60,
  instructions: [
    "This exam is 1 hour long.",
    "No calculators. Scrap paper is provided.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Blue answer cells need to contain an Excel formula to receive credit. Pink cells just require the answer.",
    "For hypothesis testing simply write R for reject and DR for don't reject.",
    "AQM Prep: a one-hour diagnostic for the final, half the length of the practice test, with the same balance: about one third Exam 1 material, one third Exam 2 material and one third regression. Your report lists the lessons to go back to.",
  ],
  sections: [desc, linear, prob, ci, ht, reg, multi],
};
