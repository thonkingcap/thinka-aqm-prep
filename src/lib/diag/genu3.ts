// Practice exam on Unit 3, Lessons 20–23 (60 minutes, 47 points of which 45 are marked by the site), in the
// in-worksheet format of the pilot (gen1618.ts): no Word paper, every question written in the workbook itself
// (number in column B, text in column C, the answer cells right under it with a label to their left, data tables
// on the right from column J headed "Table k").
//   Regression [19]           1 scatter chart with a trendline (L20, not marked by the site)  2 y-intercept, slope, a
//                             prediction and a residual (L20)  3 what β₁ and β₀ mean (L20, written)  4 a prediction
//                             worked backwards (L22)  5 SST, SSR, SSE, STEYX, R² (L21)  6 what R² and the standard error
//                             mean (L21, written)  7 slope test by critical values and p-value, α = 0.01 (L22)
//                             8 99% interval for the slope (L22)  9 does the interval support a claim? (L22, written)
//   Residual analysis [9]     10 line and R² (L20)  11 prediction and residual columns (L20)  12 residual charts (L22,
//                             not marked)  13 which LINE assumption (L22)  14 why a high R² isn't enough (L21, written)
//   Multiple regression [11]  15 dummy column (L23)  16 Toolpak coefficients (L23)  17 a prediction (L23)
//                             18 significance of each variable (L23)  19 R², adjusted R², full vs reduced (L23)
//                             20 what the distance coefficient means (L23, written)  21 does breakfast add value? (L23, written)
//   Logarithms [8]            22 the LOG column (L23)  23 line on the logarithm and R² (L23)  24 growth rate and a
//                             prediction with 10^ (L23)  25 a prediction worked backwards on the log scale (L23)
//                             26 what the growth rate means; trust a far-off prediction? (L23, written)
// About 32 points of Excel work, 13 of written explanation and 2 of charts. New scenarios (a gym chain's members vs
// local population, a coffee roaster's sales vs temperature, a hotel's room rate vs distance, stars and breakfast,
// a SaaS company's revenue by month); every number fixed by a mulberry32 seed and every answer computed here.
// The professor's conventions: SLOPE/INTERCEPT with the y range first, ŷ = β₀ + β₁x, SST = SSE + SSR, standard error
// √(SSE/(n − 2)) = STEYX, R² = SSR/SST, t = coefficient ÷ its standard error on n − 2 df, critical values
// T.INV(α/2, n − 2) and T.INV(1 − α/2, n − 2), a two-tailed p-value chosen by the sign of t, decisions R/DR; a dummy
// with =IF; =LOG undone with 10^. The engine has no LINEST, so values read off a multiple regression Toolpak report
// are pink and their key formulas are the numbers computed here (regkit's ols).
import { qn, table, label, text, hint, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, int, tolFor } from "../lessons/kit.ts";
import { tinv, ols, devsq, meanOf, pTwo } from "../lessons/regkit.ts";
import { normInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts) ----------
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
const r1 = (x: number) => round(x, 1);
const usd = (x: number) => `$${r2(x).toFixed(2)}`;
const k1 = (x: number) => Math.round(x).toLocaleString("en-US");
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const RDR = "Write R for reject and DR for do not reject";
const num = (v: number) => `=${v}`;
/** An absolute reference: "D8" → "$D$8". */
const abs = (a: string) => a.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2");
/** A tight tolerance for small numbers (log-scale slopes, growth rates): 0.2% of the answer. */
const rel = (v: number) => Math.max(1e-6, Math.abs(v) * 0.002);
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J on) are kept to ≤ 96 characters and never get cut off. */
const WIDTHS = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 9 };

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
// Table 1: 16 gyms of a chain, members (y, listed first as on the Spring 2026 final) and the local population in
// thousands (x). A clear positive slope (R² 0.62–0.82), a y-intercept far from any real town, a target of 2,200
// members reached inside the data, and a 99% interval for the slope that lies wholly below the finance director's 20.
const N1 = 16, POP0 = 85, GOAL = 2200, G1 = 9, CLAIM = 20, A1 = 0.01;
const T1 = (() => {
  const rng = mulberry32(202691030);
  for (let k = 0; k < 200000; k++) {
    const x = Array.from({ length: N1 }, () => round(22 + 130 * rng(), 1));
    if (new Set(x).size < N1 || Math.min(...x) > 30 || Math.max(...x) < 140) continue;
    const y = x.map((v) => Math.round(380 + 14 * v + 300 * gauss(rng)));
    const o = ols([x], y);
    const t99 = tinv(1 - A1 / 2, N1 - 2), hi = o.b[1] + t99 * o.se[1], lo = o.b[1] - t99 * o.se[1];
    const xg = (GOAL - o.b[0]) / o.b[1];
    if (o.r2 < 0.62 || o.r2 > 0.82 || o.b[0] < 150 || o.b[0] > 800 || hi > 19 || hi < 16 || lo < 4) continue;
    if (xg < Math.min(...x) + 40 || xg > Math.max(...x) - 5 || Math.abs(o.resid[G1 - 1]) < 0.9 * o.s) continue;
    return { x, y, o };
  }
  throw new Error("genu3: no gym data");
})();
// Table 2: 20 weeks (chosen at random, so in no time order) of a coffee roaster's bags of hot coffee sold (y) and the
// week's average temperature in °F (x). Sales fall with temperature but level off in warm weather, so the residuals
// are positive in the coldest and warmest weeks and negative between: linearity fails although R² is high. In
// observation order the residuals show no pattern (Durbin–Watson 1.7–2.4), so independence is not in question.
const N2 = 20;
const T2 = (() => {
  const rng = mulberry32(202691031);
  for (let k = 0; k < 200000; k++) {
    const x = Array.from({ length: N2 }, () => int(rng, 24, 92));
    if (new Set(x).size < N2 - 2 || Math.min(...x) > 28 || Math.max(...x) < 88) continue;
    const y = x.map((v) => Math.round(1450 - 23 * v + 0.125 * v * v + 28 * gauss(rng)));
    const o = ols([x], y), m = meanOf(x);
    const tq = ols([x, x.map((v) => (v - m) ** 2)], y).t[2];
    const idx = x.map((_, i) => i).sort((a, b) => x[a] - x[b]);
    // In temperature order the residuals must run + + … − − … + + (three clean runs of 4 or more), with no tie in
    // temperature across a run boundary, so the U shape can be described exactly.
    const runs = /^(\+{4,})(-{4,})(\+{4,})$/.exec(idx.map((i) => (o.resid[i] > 0 ? "+" : "-")).join(""));
    let dw = 0; for (let i = 1; i < N2; i++) dw += (o.resid[i] - o.resid[i - 1]) ** 2; dw /= o.sse;
    if (tq < 6 || !runs || dw < 1.7 || dw > 2.4 || o.r2 < 0.88) continue;
    const c1 = runs[1].length, c2 = c1 + runs[2].length;
    if (x[idx[c1 - 1]] === x[idx[c1]] || x[idx[c2 - 1]] === x[idx[c2]]) continue;
    // About the same spread in the coldest and the warmest third, so equal variances is not the issue.
    const rms = (ids: number[]) => Math.sqrt(ids.reduce((s, i) => s + o.resid[i] ** 2, 0) / ids.length);
    const ratio = rms(idx.slice(N2 - 7)) / rms(idx.slice(0, 7));
    if (ratio < 0.6 || ratio > 1.6) continue;
    const cold = idx.slice(0, c1), mid = idx.slice(c1, c2), warm = idx.slice(c2);
    return { x, y, o, cold, mid, warm, dw, tq };
  }
  throw new Error("genu3: no coffee data");
})();
// Table 3: 24 hotels: room rate ($ a night, y), distance from downtown (miles, x₁), star rating (x₂) and breakfast
// included (Yes/No → dummy x₃). Distance and stars are clearly significant; breakfast's coefficient is positive but
// far from significant (p 0.3–0.8, |t| < 1), so dropping it raises the adjusted R².
const N3 = 24, D0 = 3.5, S0 = 4;
const T3 = (() => {
  const rng = mulberry32(202691032);
  for (let k = 0; k < 200000; k++) {
    const dist = Array.from({ length: N3 }, () => round(0.3 + 11.7 * rng(), 1));
    const stars = Array.from({ length: N3 }, () => int(rng, 2, 5));
    const bf: number[] = Array.from({ length: N3 }, () => (rng() < 0.5 ? 1 : 0));
    const yes = bf.reduce((a, v) => a + v, 0);
    if (yes < 9 || yes > 15 || new Set(stars).size < 4) continue;
    const y = dist.map((v, i) => Math.round(95 - 7.5 * v + 42 * stars[i] + 6 * bf[i] + 18 * gauss(rng)));
    const o = ols([dist, stars, bf], y), red = ols([dist, stars], y);
    if (o.p[1] > 0.001 || o.p[2] > 0.0001 || o.p[3] < 0.3 || o.p[3] > 0.8 || o.b[3] < 3 || !(red.adj > o.adj + 0.002)) continue;
    return { dist, stars, bf, y, o, red };
  }
  throw new Error("genu3: no hotel data");
})();
// Table 4: a SaaS company's monthly revenue ($000) in months 1–18, growing by a roughly constant percentage a month,
// so LOG(revenue) is close to linear in the month; $500,000 a month is reached a few months after the data end.
const N4 = 18, M0 = 20, TARGET = 500, MFAR = 48;
const T4 = (() => {
  const rng = mulberry32(202691033);
  for (let k = 0; k < 200000; k++) {
    const m = Array.from({ length: N4 }, (_, i) => i + 1);
    const y = m.map((v) => round(10 ** (1.92 + 0.034 * v + 0.012 * gauss(rng)), 1));
    const lg = y.map((v) => Math.log10(v));
    const oL = ols([m], lg), oR = ols([m], y);
    const mg = (Math.log10(TARGET) - oL.b[0]) / oL.b[1];
    if (oL.r2 < 0.985 || oL.r2 - oR.r2 < 0.012 || mg < 21 || mg > 26) continue;
    return { m, y, lg, oL, oR };
  }
  throw new Error("genu3: no revenue data");
})();

// =====================================================================================================
// 1. Regression [19]  (Lessons 20–22: chart, line, prediction, residual, β₀ and β₁, backwards, squared sums, STEYX,
//    R², the slope test by critical values and p-value, a 99% interval and a claim)
// =====================================================================================================
const reg: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { x, y, o } = T1;
  const [b0, b1] = o.b;
  const n = N1, df = n - 2;
  const f = 5, l = f + n - 1;
  const Y = `K${f}:K${l}`, X = `L${f}:L${l}`;
  const OUT = `J${l + 3}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Gym"); table(c, "K4", "Members", "center"); table(c, "L4", "Population (000)", "center");
  col(c, "J", f, x.map((_, i) => i + 1)); col(c, "K", f, y); col(c, "L", f, x);
  hint(c, "N3", "Chart here (Question 1)");
  hint(c, `J${l + 2}`, `Toolpak Regression output here (Questions 5–8): output it to cell ${OUT}, with Confidence Level ticked and set to 99`);

  // ---- numbers ----
  const ox = ols([y], x); // x on y: the swapped-ranges slip
  const pred = b0 + b1 * POP0, eG = o.resid[G1 - 1];
  const xGoal = (GOAL - b0) / b1;
  const seB1 = o.se[1], t = o.t[1], p = pTwo(t, df);
  const tc = tinv(1 - A1 / 2, df), rej = p < A1;
  const lo = b1 - tc * seB1, hi = b1 + tc * seB1;
  const slopeSE = `(STEYX(${Y},${X})/SQRT(DEVSQ(${X})))`;
  if (!rej || hi >= CLAIM || lo <= 0) throw new Error("genu3: Table 1 doesn't give the intended story");

  w.say(
    "A gym chain wants to know how the number of members at one of its gyms depends on the size of",
    "the local population. Table 1 shows the number of members and the local population, in",
    `thousands, for ${n} of its gyms.`,
  );
  w.skip();
  w.ask(1, "Produce an appropriate chart in the space provided showing how the number of members depends", "on the local population. Include a trendline. [1]");
  w.skip();
  w.ask(2,
    "Find the y-intercept and slope of the line of best fit and use them to predict the number of",
    `members of a gym in a town of ${POP0},000 people. Then find the residual for gym ${G1}. [3]`,
  );
  const q2 = { b0: w.ans("y-intercept"), b1: w.ans("slope"), p: w.ans("Predicted members"), e: w.ans(`Residual, gym ${G1}`) };
  w.skip();
  w.ask(3, "(a) Interpret your slope in the context of the gym chain. (b) Does your y-intercept have a", "sensible meaning in this context? Explain your answer. [2]");
  const q3a = w.box("(a) The slope", 3);
  w.skip();
  const q3b = w.box("(b) The y-intercept", 3);
  w.skip();
  w.ask(4,
    `The chain only opens a new gym where the line of best fit predicts at least ${GOAL.toLocaleString("en-US")} members.`,
    "What is the smallest local population, in thousands, for which this happens? [1]",
  );
  const q4 = w.ans("Population (000)");
  w.skip();
  w.ask(5,
    `Run the Toolpak's Regression with Input Y Range K4:K${l} (members), Input X Range L4:L${l}`,
    `(population), Labels ticked, Output Range ${OUT}. Give SST, SSR, SSE, the standard error, R². [3]`,
  );
  const q5 = { sst: w.ans("SST", "Also tick Confidence Level and type 99 (for Question 8)"), ssr: w.ans("SSR"), sse: w.ans("SSE"), se: w.ans("Standard error"), r2: w.ans("R-squared") };
  w.skip();
  w.ask(6, "Interpret your R-squared score and your standard error in the context of the gym chain. [2]");
  const q6 = w.box("Your answer", 4);
  w.skip();
  w.say(
    "We will test the null hypothesis H₀ : β₁ = 0, which claims that there is no linear relationship",
    "between the local population and the number of members.",
  );
  w.skip();
  w.ask(7,
    `For a significance of α = ${A1} decide whether to reject (R) or don't reject (DR) the null`,
    "hypothesis by performing a critical value test. Give the p-value too. [4]",
  );
  const q7 = { a: w.ans("alpha"), df: w.ans("degrees of freedom"), st: w.ans("test statistic"), lo: w.ans("lower critical value"), hi: w.ans("upper critical value"), p: w.ans("p-value"), d: w.ans("decision", RDR) };
  w.skip();
  w.ask(8, "Give a 99% confidence interval for the slope β₁. [1]");
  const q8 = { lo: w.ans("Lower 99%"), hi: w.ans("Upper 99%") };
  w.skip();
  w.ask(9,
    `The chain's finance director claims that each extra 1,000 residents brings at least ${CLAIM} more`,
    "members on average. Does your interval in Question 8 support this claim? Explain. [2]",
  );
  const q9 = w.box("Your answer", 4);

  return {
    tab: "Regression", title: "Regression",
    items: [
      { kind: "lead", text: `A gym chain wants to know how the number of members at one of its gyms depends on the size of the local population. Table 1 shows the number of members and the local population, in thousands, for ${n} of its gyms.` },
      { kind: "q", n: 1, text: "Produce an appropriate chart in the space provided showing how the number of members depends on the local population. Include a trendline.", points: 1 },
      { kind: "q", n: 2, text: `Find the y-intercept and slope of the line of best fit and use them to predict the number of members of a gym in a town of ${POP0},000 people. Then find the residual for gym ${G1}.`, points: 3 },
      { kind: "q", n: 3, text: "(a) Interpret your slope in the context of the gym chain. (b) Does your y-intercept have a sensible meaning in this context? Explain your answer.", points: 2 },
      { kind: "q", n: 4, text: `The chain only opens a new gym where the line of best fit predicts at least ${GOAL.toLocaleString("en-US")} members. What is the smallest local population, in thousands, for which this happens?`, points: 1 },
      { kind: "q", n: 5, text: `Use the Regression feature of the Data Analysis Toolpak (output it to cell ${OUT}) to find the squared sums SST, SSR and SSE, the standard error and the R-squared score. Settings: Input Y Range K4:K${l} (members), Input X Range L4:L${l} (population), Labels ticked, and tick Confidence Level and set it to 99 (you will need the 99% interval in Question 8).`, points: 3 },
      { kind: "q", n: 6, text: "Interpret your R-squared score and your standard error in the context of the gym chain.", points: 2 },
      { kind: "lead", text: "We will test the null hypothesis H_{0} : β_{1} = 0, which claims that there is no linear relationship between the local population and the number of members." },
      { kind: "q", n: 7, text: `For a significance of α = ${A1} decide whether to reject (R) or don't reject (DR) the null hypothesis by performing a critical value test. Give the p-value too.`, points: 4 },
      { kind: "q", n: 8, text: "Give a 99% confidence interval for the slope β_{1}.", points: 1 },
      { kind: "q", n: 9, text: `The chain's finance director claims that each extra 1,000 residents brings at least ${CLAIM} more members on average. Does your interval in Question 8 support this claim? Explain.`, points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 9, 10: 11, 11: 16 },
    questions: [
      { n: 1, points: 1, lesson: 20, title: "Scatter chart with a trendline", parts: [],
        unmarked: `A scatter (XY) chart with the population (000) on the horizontal axis (the predictor x, even though Table 1 lists it second) and members on the vertical axis (the response y), markers only, a linear trendline, a title and axis titles with units. The trendline should read y = ${round(b1, 4)}x + ${round(b0, 4)}.` },
      { n: 2, points: 3, lesson: 20, title: "Line of best fit, a prediction and a residual", parts: [
        part({ label: "y-intercept", cell: q2.b0, tone: "blue", answer: b0, formula: `=INTERCEPT(${Y},${X})`,
          explain: `INTERCEPT(known_y's, known_x's) with the members (y) first: β₀ = ${r4(b0)}.`,
          traps: [{ value: ox.b[0], why: "Put the population first: INTERCEPT wants the y values (members) first." }] }),
        part({ label: "slope", cell: q2.b1, tone: "blue", answer: b1, formula: `=SLOPE(${Y},${X})`,
          explain: `SLOPE(known_y's, known_x's): β₁ = ${r4(b1)} members per 1,000 residents.`,
          traps: [{ value: ox.b[1], why: "Put the population first: SLOPE wants the y values (members) first." }] }),
        part({ label: "Predicted members", cell: q2.p, tone: "blue", answer: pred, formula: `=${q2.b0}+${q2.b1}*${POP0}`,
          explain: `ŷ = β₀ + β₁x with x = ${POP0} (population is in thousands): ${r4(b0)} + ${r4(b1)} × ${POP0} = ${r4(pred)}, about ${k1(pred)} members.`,
          traps: [{ value: b0 + b1 * POP0 * 1000, why: `Used x = ${POP0 * 1000}: the population is in thousands, so x = ${POP0}.` }, { value: b1 * POP0, why: "Forgot to add the y-intercept β₀." }, { value: b1 + b0 * POP0, why: "Swapped the y-intercept and the slope." }] }),
        part({ label: `Residual, gym ${G1}`, cell: q2.e, tone: "blue", answer: eG, formula: `=K${f + G1 - 1}-(${q2.b0}+${q2.b1}*L${f + G1 - 1})`,
          explain: `Residual = true − predicted: ${y[G1 - 1]} − (${r4(b0)} + ${r4(b1)} × ${x[G1 - 1]}) = ${r4(eG)}; gym ${G1} has ${eG > 0 ? "more" : "fewer"} members than the line predicts.`,
          traps: [{ value: -eG, why: "Did predicted − true: the residual is true − predicted." }] }),
      ] },
      { n: 3, points: 2, lesson: 20, title: "What the slope and the y-intercept mean", parts: [
        { label: "(a) The slope", cell: q3a.cell, box: q3a.box, tone: "pink", formula: "",
          answer: `For each extra 1,000 people living in the local area, the line predicts about ${r2(b1)} more members at the gym. It is the average increase along the line of best fit, not an exact increase for every gym.`,
          written: [
            "One more unit of x: each extra 1,000 residents in the local population",
            `The predicted number of members goes up by about ${r2(b1)} (β₁ = ${r2(b1)})`,
            "It describes the trend line (the predicted value), not every gym exactly",
          ],
          explain: "The slope is how much the predicted y changes for each extra unit of x, in the units of the table." },
        { label: "(b) The y-intercept", cell: q3b.cell, box: q3b.box, tone: "pink", formula: "",
          answer: `No. β₀ = ${r1(b0)} is the predicted number of members in a town with a population of 0, which makes no sense: no gym is opened where nobody lives, and the smallest population in Table 1 is ${Math.min(...x)} thousand, so x = 0 is far outside the data. The y-intercept only fixes the height of the line.`,
          written: [
            `β₀ = ${r1(b0)} is the predicted number of members when the local population is 0`,
            "No: a town of 0 people is not a sensible situation for a gym",
            `x = 0 is far outside the data (populations ${Math.min(...x)}–${Math.max(...x)} thousand), so it would be an extrapolation`,
          ],
          explain: "β₀ is ŷ at x = 0; it has a practical meaning only if x = 0 is realistic and near the data." },
      ] },
      { n: 4, points: 1, lesson: 22, title: "A prediction worked backwards", parts: [
        part({ label: "Population (000)", cell: q4, tone: "blue", answer: xGoal, formula: `=(${GOAL}-${q2.b0})/${q2.b1}`,
          explain: `Solve ${GOAL} = β₀ + β₁x for x: x = (${GOAL} − β₀)/β₁ = (${GOAL} − ${r4(b0)})/${r4(b1)} = ${r4(xGoal)}, a town of about ${k1(xGoal * 1000)} people (in Excel: =(${GOAL}-${q2.b0})/${q2.b1}).`,
          traps: [{ value: b0 + b1 * GOAL, why: `Plugged ${GOAL} in as x: it is the y value, so solve for x.` }, { value: GOAL / b1, why: "Forgot to subtract the y-intercept first: x = (y − β₀)/β₁." }, { value: (GOAL + b0) / b1, why: "Added β₀ instead of subtracting it." }, { value: xGoal * 1000, why: "Gave the answer in people: the question asks for thousands." }] }),
      ] },
      { n: 5, points: 3, lesson: 21, title: "Squared sums, STEYX and R²", parts: [
        part({ label: "SST", cell: q5.sst, tone: "blue", answer: o.sst, formula: `=DEVSQ(${Y})`,
          explain: `SST = Σ(yᵢ − ȳ)², the Toolpak's Total SS, or =DEVSQ of the members: ${r4(o.sst)}.`,
          traps: [{ value: y.reduce((s, v) => s + v * v, 0), why: "SUMSQ of the raw members forgets to subtract ȳ: use DEVSQ (or the Total SS)." }, { value: devsq(x), why: "That is DEVSQ of the population; SST is the variation of y (members)." }] }),
        part({ label: "SSR", cell: q5.ssr, tone: "pink", answer: o.ssr, formula: `=RSQ(${Y},${X})*${q5.sst}`,
          explain: `SSR = Σ(ŷᵢ − ȳ)², the explainable variation: the Toolpak's Regression SS = ${r4(o.ssr)}.`,
          traps: [{ value: o.sse, why: "That is SSE (the Residual row); SSR is the Regression row." }, { value: o.sst, why: "That is SST (the Total row)." }] }),
        part({ label: "SSE", cell: q5.sse, tone: "pink", answer: o.sse, formula: `=${q5.sst}-${q5.ssr}`,
          explain: `SSE = Σ(yᵢ − ŷᵢ)², the penalty score: the Toolpak's Residual SS = ${r4(o.sse)}; SST = SSE + SSR.`,
          traps: [{ value: o.ssr, why: "That is SSR (the Regression row); SSE is the Residual row." }, { value: o.sst, why: "That is SST (the Total row)." }] }),
        part({ label: "Standard error", cell: q5.se, tone: "blue", answer: o.s, formula: `=STEYX(${Y},${X})`,
          explain: `=STEYX(y range, x range) = √(SSE/(n − 2)) = √(${r2(o.sse)}/${df}) = ${r4(o.s)}, the Toolpak's Standard Error under Regression Statistics.`,
          traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1; the standard error divides SSE by n − 2." }, { value: Math.sqrt(o.sse / n), why: "Divided by n; it is n − 2." }, { value: seB1, why: "That is the slope's standard error (the Population row); the regression's Standard Error is in Regression Statistics." }, { value: o.sse / df, why: "Forgot the square root (that is the Residual MS)." }, { value: Math.sqrt(o.sst / (n - 1)), why: "That is STDEV.S of the members, not the standard error of the line." }] }),
        part({ label: "R-squared", cell: q5.r2, tone: "blue", format: "prob", answer: o.r2, formula: `=RSQ(${Y},${X})`,
          explain: `R² = SSR/SST = ${r4(o.r2)} (=RSQ(y range, x range), the Toolpak's R Square).`,
          traps: [{ value: Math.sqrt(o.r2), why: "That is Multiple R; R Square is the line below it." }, { value: o.adj, why: "That is the Adjusted R Square; R Square is the line above." }, { value: o.sse / o.sst, why: "That is SSE/SST, the unexplained fraction: R² = SSR/SST." }] }),
      ] },
      { n: 6, points: 2, lesson: 21, title: "What R² and the standard error mean", parts: [
        { label: "What R² and the standard error mean", cell: q6.cell, box: q6.box, tone: "pink", formula: "",
          answer: `R² = ${r2(o.r2)}: about ${Math.round(100 * o.r2)}% of the variation in the number of members between gyms is explained by the linear model in the local population, so it is a fairly good model but other things (location, prices, competition) explain the remaining ${100 - Math.round(100 * o.r2)}%. The standard error of ${r1(o.s)} means that on average a gym's actual membership is about ${Math.round(o.s)} members away from the trend line's prediction.`,
          written: [
            `R² = ${r2(o.r2)}: about ${Math.round(100 * o.r2)}% of the variation in members is explained by the local population (the linear model)`,
            `The other ${100 - Math.round(100 * o.r2)}% comes from other things, so the model is useful but far from perfect`,
            `Standard error ≈ ${r1(o.s)}: on average a gym's membership is about ${Math.round(o.s)} members away from the trend line`,
          ],
          explain: "His notes: R² is the fraction of variation explained by the linear model (good models are close to 1); the standard error is how far away on average a data point is from the trend line." },
      ] },
      { n: 7, points: 4, lesson: 22, title: "Slope test by critical values and p-value", parts: [
        part({ label: "alpha", cell: q7.a, tone: "pink", answer: A1, tol: 0, formula: `=${A1}`, explain: `Given: α = ${A1}.` }),
        part({ label: "degrees of freedom", cell: q7.df, tone: "pink", answer: df, tol: 0, formula: `=COUNT(${X})-2`,
          explain: `Simple regression: n − 2 = ${n} − 2 = ${df} (the Residual df in the ANOVA table).`,
          traps: [{ value: n - 1, why: "Used n − 1; the slope's t statistic has n − 2 degrees of freedom." }, { value: n, why: "Used n; it is n − 2." }] }),
        part({ label: "test statistic", cell: q7.st, tone: "blue", answer: t, formula: `=SLOPE(${Y},${X})/${slopeSE}`,
          explain: `The t Stat in the Population row: coefficient ÷ its standard error = ${r4(b1)}/${r4(seB1)} = ${r4(t)} (on your Toolpak output: the Population row's Coefficient cell divided by its Standard Error cell).`,
          traps: [{ value: o.t[0], why: "Used the Intercept row; the slope test is the Population row." }, { value: b1 / o.s, why: "Divided by the regression's standard error; use the slope's standard error (Population row)." }] }),
        part({ label: "lower critical value", cell: q7.lo, tone: "blue", answer: -tc, formula: `=T.INV(${q7.a}/2,${q7.df})`,
          explain: `Two tails (H₀ has an equals sign): T.INV(α/2, n − 2) = T.INV(${A1 / 2}, ${df}) = ${r4(-tc)}.`,
          traps: [{ value: tinv(A1, df), why: "Used α instead of α/2 for a two-tailed test." }, { value: -tinv(1 - A1 / 2, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: normInv(A1 / 2), why: "Used NORM.S.INV: the statistic follows a t-distribution with n − 2 df." }, { value: -tinv(0.975, df), why: "Used α = 0.05; this test is at α = 0.01." }] }),
        part({ label: "upper critical value", cell: q7.hi, tone: "blue", answer: tc, formula: `=T.INV(1-${q7.a}/2,${q7.df})`,
          explain: `T.INV(1 − α/2, n − 2) = T.INV(${1 - A1 / 2}, ${df}) = ${r4(tc)} (=T.INV(1-${q7.a}/2,${q7.df})).`,
          traps: [{ value: tinv(1 - A1, df), why: "Used α instead of α/2 for a two-tailed test." }, { value: tinv(1 - A1 / 2, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: tinv(0.975, df), why: "Used α = 0.05; this test is at α = 0.01." }, { value: -normInv(A1 / 2), why: "Used NORM.S.INV: use T.INV with n − 2 df." }] }),
        part({ label: "p-value", cell: q7.p, tone: "blue", format: "prob", answer: p, formula: t < 0 ? `=2*T.DIST(${q7.st},${q7.df},TRUE)` : `=2*(1-T.DIST(${q7.st},${q7.df},TRUE))`,
          explain: `Two tails and t is ${t < 0 ? "negative: 2·T.DIST(t, n − 2, TRUE)" : "positive: 2·(1 − T.DIST(t, n − 2, TRUE))"} = ${p.toExponential(3)}, the P-value in the Population row.`,
          traps: [{ value: 2 - p, why: "Took the wrong side: double the tail beyond t." }, { value: o.p[0], why: "That is the Intercept's p-value; use the Population row." }] }),
        { label: "decision", cell: q7.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `t = ${r4(t)} > ${r4(tc)} (and p = ${p.toExponential(2)} < ${A1}): reject H₀; there is strong evidence that the number of members depends linearly on the local population.` },
      ] },
      { n: 8, points: 1, lesson: 22, title: "99% confidence interval for the slope", parts: [
        part({ label: "Lower 99%", cell: q8.lo, tone: "blue", answer: lo, formula: `=${q2.b1}-T.INV(0.995,${q7.df})*${slopeSE}`,
          explain: `β₁ − T.INV(0.995, ${df}) × SE(β₁) = ${r4(b1)} − ${r4(tc)} × ${r4(seB1)} = ${r4(lo)} (the Toolpak's Lower 99.0% with Confidence Level 99 ticked).`,
          traps: [{ value: o.lo[1], why: "That is the 95% interval (the Toolpak's default Lower 95%); the question asks for 99%." }, { value: b1 - tinv(0.99, df) * seB1, why: "Used α instead of α/2 (that is the 98% interval)." }, { value: b1 - tc * o.s, why: "Used the regression's standard error; use the slope's (Population row)." }, { value: o.lo[0], why: "Read the Intercept row; the slope is the Population row." }] }),
        part({ label: "Upper 99%", cell: q8.hi, tone: "blue", answer: hi, formula: `=${q2.b1}+T.INV(0.995,${q7.df})*${slopeSE}`,
          explain: `β₁ + T.INV(0.995, ${df}) × SE(β₁) = ${r4(hi)}.`,
          traps: [{ value: o.hi[1], why: "That is the 95% interval (the Toolpak's default Upper 95%); the question asks for 99%." }, { value: b1 + tinv(0.99, df) * seB1, why: "Used α instead of α/2 (that is the 98% interval)." }, { value: o.hi[0], why: "Read the Intercept row; the slope is the Population row." }] }),
      ] },
      { n: 9, points: 2, lesson: 22, title: "Does the interval support the claim?", parts: [
        { label: "Does the interval support the claim", cell: q9.cell, box: q9.box, tone: "pink", formula: "",
          answer: `No. The claim says the true slope β₁ is at least ${CLAIM} members per 1,000 residents. We are 99% confident that β₁ lies between ${r2(lo)} and ${r2(hi)}, and even the upper limit is below ${CLAIM}, so every plausible value of the slope is smaller than the director claims. The data contradict the claim.`,
          written: [
            `The claim is about the true slope: β₁ ≥ ${CLAIM} members per 1,000 residents`,
            `The 99% interval (${r2(lo)}, ${r2(hi)}) lies entirely below ${CLAIM}: even its upper limit ${r2(hi)} < ${CLAIM}`,
            "So no: with 99% confidence each extra 1,000 residents brings fewer members than claimed",
          ],
          explain: "A confidence interval gives the plausible values of the true slope; a claimed value outside it is not supported." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Residual analysis [9]  (Lessons 20–22: the line, prediction and residual columns, the residual charts, LINE)
// =====================================================================================================
const ASSUME = ["Linearity", "Independence", "Normality", "Equal variances", "None"];
const resid: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { x, y, o, cold, mid, warm } = T2;
  const [b0, b1] = o.b;
  const n = N2;
  const f = 5, l = f + n - 1;
  const Y = `K${f}:K${l}`, X = `L${f}:L${l}`;
  table(c, "J3", "Table 2");
  ["Week", "Bags sold", "Avg temp (°F)", "Prediction", "Residual"].forEach((h, j) => table(c, `${"JKLMN"[j]}4`, h, "center"));
  col(c, "J", f, x.map((_, i) => i + 1)); col(c, "K", f, y); col(c, "L", f, x);
  hint(c, "P3", "Charts here (Question 12). Histogram: Bin Range = evenly spaced bins from the MIN to the MAX of the residuals; Output Range = a free cell here");

  const ox = ols([y], x);
  const tCold = Math.max(...cold.map((i) => x[i])), tWarm = Math.min(...warm.map((i) => x[i]));
  const midLo = Math.min(...mid.map((i) => x[i])), midHi = Math.max(...mid.map((i) => x[i]));

  w.say(
    "A coffee roaster sells bags of hot coffee in its own shops. Table 2 shows the number of bags",
    `sold and the average temperature (°F) in ${n} weeks chosen at random from the last three years.`,
  );
  w.skip();
  w.ask(10, "Find the y-intercept, the slope and the R-squared score of the line of best fit of bags sold", "on temperature. [2]");
  const q10 = { b0: w.ans("y-intercept"), b1: w.ans("slope"), r2: w.ans("R-squared") };
  w.skip();
  w.ask(11, "Using your y-intercept and slope, complete the Prediction and Residual columns of Table 2. [2]");
  w.skip();
  w.ask(12,
    "From cell P3, produce an (x, residual) chart, an ordered residual chart and a histogram of the",
    `residuals with the Toolpak's Histogram (Input Range N4:N${l}, Labels ticked, Chart Output). [1]`,
  );
  w.skip();
  w.ask(13,
    "Which of the LINE assumptions does the ordered residual chart check? Which assumption is most",
    "clearly not satisfied by this data? Is a simple linear model appropriate here? [2]",
  );
  const lineNote = "Write Linearity, Independence, Normality, Equal variances or None";
  const q13 = { ord: w.ans("Ordered chart checks", lineNote), fail: w.ans("Not satisfied", lineNote), ok: w.ans("Linear appropriate?", "Write Yes or No") };
  w.skip();
  w.ask(14,
    `The roaster's analyst says that since R² = ${r2(o.r2)} is close to 1, the linear model must be a good`,
    "one. With reference to your (x, residual) chart, explain why the analyst is wrong. [2]",
  );
  const q14 = w.box("Your answer", 4);

  const preds: DPart[] = [], res: DPart[] = [];
  for (let i = 0; i < n; i++) {
    const r = f + i;
    preds.push(part({ label: `Prediction, week ${i + 1}`, cell: `M${r}`, tone: "blue", answer: o.fitted[i], formula: `=${abs(q10.b0)}+${abs(q10.b1)}*L${r}`,
      explain: i === 0 ? `=${abs(q10.b0)}+${abs(q10.b1)}*L${r}, filled down: y-intercept + slope × temperature with the two cells locked (week 1: ${r4(o.fitted[i])}).` : `${r4(b0)} + (${r4(b1)}) × ${x[i]} = ${r4(o.fitted[i])}.`,
      traps: [{ value: b1 + b0 * x[i], why: "Swapped the y-intercept and the slope." }] }));
    res.push(part({ label: `Residual, week ${i + 1}`, cell: `N${r}`, tone: "blue", answer: o.resid[i], formula: `=K${r}-M${r}`,
      explain: i === 0 ? `=K${r}-M${r}, filled down: true − predicted (week 1: ${r4(o.resid[i])}).` : `${y[i]} − ${r4(o.fitted[i])} = ${r4(o.resid[i])}.`,
      traps: [{ value: -o.resid[i], why: "Did predicted − true: the residual is true − predicted." }] }));
  }
  return {
    tab: "Residual analysis", title: "Residual analysis",
    items: [
      { kind: "lead", text: `A coffee roaster sells bags of hot coffee in its own shops. Table 2 shows the number of bags sold and the average temperature (°F) in ${n} weeks chosen at random from the last three years.` },
      { kind: "q", n: 10, text: "Find the y-intercept, the slope and the R-squared score of the line of best fit of bags sold on temperature.", points: 2 },
      { kind: "q", n: 11, text: "Using your y-intercept and slope, complete the Prediction and Residual columns of Table 2.", points: 2 },
      { kind: "q", n: 12, text: `In the space provided (from cell P3) produce an (x, residual) chart, an ordered residual chart and, using the Data Analysis Toolpak's Histogram, a histogram of the residuals: Input Range N4:N${l} (the Residual column) with Labels ticked, Bin Range = evenly spaced bins from the MIN to the MAX of the residuals, Output Range = a free cell from column P, and Chart Output ticked.`, points: 1 },
      { kind: "q", n: 13, text: "Which of the LINE assumptions does the ordered residual chart check? Which assumption is most clearly not satisfied by this data? Is a simple linear model appropriate here?", points: 2 },
      { kind: "q", n: 14, text: `The roaster's analyst says that since R² = ${r2(o.r2)} is close to 1, the linear model must be a good one. With reference to your (x, residual) chart, explain why the analyst is wrong.`, points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 7, 10: 10, 11: 13, 12: 12, 13: 12 },
    questions: [
      { n: 10, points: 2, lesson: 20, title: "Line of best fit and R²", parts: [
        part({ label: "y-intercept", cell: q10.b0, tone: "blue", answer: b0, formula: `=INTERCEPT(${Y},${X})`,
          explain: `INTERCEPT(bags sold, temperature): β₀ = ${r4(b0)}.`,
          traps: [{ value: ox.b[0], why: "Put temperature first: INTERCEPT wants the y values (bags sold) first." }] }),
        part({ label: "slope", cell: q10.b1, tone: "blue", answer: b1, formula: `=SLOPE(${Y},${X})`,
          explain: `SLOPE(bags sold, temperature): β₁ = ${r4(b1)}, about ${r1(-b1)} fewer bags for each extra °F.`,
          traps: [{ value: ox.b[1], why: "Put temperature first: SLOPE wants the y values (bags sold) first." }, { value: -b1, why: "Lost the minus sign: sales fall as the temperature rises." }] }),
        part({ label: "R-squared", cell: q10.r2, tone: "blue", format: "prob", answer: o.r2, formula: `=RSQ(${Y},${X})`,
          explain: `=RSQ(y range, x range) = ${r4(o.r2)}: high, yet (Questions 13–14) the line is the wrong shape.`,
          traps: [{ value: o.multR, why: "That is Multiple R (the size of the correlation); R² is its square." }] }),
      ] },
      { n: 11, points: 2, lesson: 20, title: "Prediction and residual columns", parts: [...preds, ...res] },
      { n: 12, points: 1, lesson: 22, title: "Residual charts", parts: [],
        unmarked: `(x, residual) chart: a scatter of the Residual column (vertical) against temperature (horizontal). It shows a U shape: the residuals are positive in the coldest weeks (up to ${tCold}°F), negative in the middle (${midLo}–${midHi}°F) and positive again in the warmest weeks (${tWarm}°F and up). Ordered residual chart: the residuals against week 1–${n}; no runs or trend. Histogram: Data Analysis › Histogram on the Residual column with evenly spaced bins from just below the MIN to just above the MAX.` },
      { n: 13, points: 2, lesson: 22, title: "Which LINE assumption?", parts: [
        { label: "Ordered residual chart checks", cell: q13.ord, tone: "pink", options: ASSUME, answer: "Independence", formula: "\"Independence\"",
          explain: "The ordered residual chart plots the residuals in observation order: no pattern there supports independence (his Lesson 22 notes)." },
        { label: "Assumption most clearly not satisfied", cell: q13.fail, tone: "pink", options: ASSUME, answer: "Linearity", formula: "\"Linearity\"",
          explain: `Linearity: the (x, residual) chart curves (positive residuals at both ends, negative in the middle), so the residuals do not average zero at each x. The spread is about the same everywhere and the weeks are in random order.` },
        { label: "Linear model appropriate?", cell: q13.ok, tone: "pink", options: ["Yes", "No"], answer: "No", formula: "\"No\"",
          explain: "No: sales fall steeply in cold weather and level off in warm weather, a curve that a straight line cannot follow, whatever R² says." },
      ] },
      { n: 14, points: 2, lesson: 21, title: "A high R² is not enough", parts: [
        { label: "Why the analyst is wrong", cell: q14.cell, box: q14.box, tone: "pink", formula: "",
          answer: `R² only says how much variation the line explains; it does not say a straight line is the right shape. The (x, residual) chart shows a U-shaped pattern: the residuals are all positive in the coldest weeks (up to ${tCold}°F), all negative between ${midLo} and ${midHi}°F, and all positive again in the warmest weeks (${tWarm}°F and up). Sales fall steeply when it is cold and then level off, so the relationship is curved and the linearity assumption fails: the line under-predicts sales at both ends and over-predicts in the middle. Like Anscombe's quartet, a high R² can hide a curve.`,
          written: [
            "A high R² does not show the model is appropriate: R² measures fit, not shape (Anscombe's quartet)",
            `The (x, residual) chart is U-shaped: positive residuals in the coldest weeks (≤ ${tCold}°F) and the warmest weeks (≥ ${tWarm}°F), negative ones in between (${midLo}–${midHi}°F)`,
            "So the residuals do not average zero at each temperature: the relationship is curved and linearity fails",
            "The line systematically under-predicts sales at the ends and over-predicts in the middle",
          ],
          explain: "His Residual analysis sheet: a curved (x, residual) chart means linearity fails; Anscombe's quartet: same R², different stories." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Multiple regression [11]  (Lesson 23: dummy, Toolpak coefficients, prediction, significance, adjusted R²)
// =====================================================================================================
const YN = ["Yes", "No"];
const multi: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { dist, stars, bf, y, o, red } = T3;
  const [b0, b1, b2, b3] = o.b;
  const n = N3, kx = 3;
  const f = 5, l = f + n - 1;
  const OUT1 = `J${l + 3}`, OUT2 = `J${l + 27}`;
  table(c, "J3", "Table 3");
  ["Hotel", "Breakfast", "Rate ($) (Y)", "Distance (miles) (X1)", "Stars (X2)", "Dummy (X3)"].forEach((h, j) => table(c, `${"JKLMNO"[j]}4`, h, "center"));
  col(c, "J", f, y.map((_, i) => i + 1)); col(c, "K", f, bf.map((d) => (d ? "Yes" : "No"))); col(c, "L", f, y); col(c, "M", f, dist); col(c, "N", f, stars);
  hint(c, `J${l + 2}`, `Toolpak Regression output here (Questions 16–19): Input Y Range L4:L${l}, Input X Range M4:O${l}, Labels ticked, output it to cell ${OUT1}`);
  hint(c, `J${l + 26}`, `Second Toolpak output, without the dummy (Question 19): Input X Range M4:N${l}, Labels ticked, output it to cell ${OUT2}`);

  const pred = b0 + b1 * D0 + b2 * S0 + b3;
  const meanYes = meanOf(y.filter((_, i) => bf[i])), meanNo = meanOf(y.filter((_, i) => !bf[i]));
  const simple = ols([dist], y);
  const sig = o.p.slice(1).map((v) => v < 0.05);
  const better = red.adj > o.adj ? "Reduced" : "Full";
  if (!sig[0] || !sig[1] || sig[2] || better !== "Reduced") throw new Error("genu3: Table 3 doesn't give the intended story");

  w.say(
    "Table 3 shows the room rate ($ a night), the distance from downtown (miles), the star rating and",
    `whether breakfast is included for ${n} hotels in one city. We wish to include a dummy variable to`,
    "record whether breakfast is included.",
  );
  w.skip();
  w.ask(15, "Implement this variable by completing the Dummy (X3) column of Table 3: 1 if breakfast is", "included (Yes) and 0 if not (No). [1]");
  w.skip();
  w.ask(16,
    "Perform a multiple regression of the room rate (Y) on distance, stars and the dummy (X1–X3) with",
    `the Toolpak's Regression, output to cell ${OUT1}. Give the four coefficients. [2]`,
  );
  const q16 = { b0: w.ans("Intercept β₀", `Input Y Range L4:L${l}, Input X Range M4:O${l}, Labels ticked`), b1: w.ans("Distance β₁", "Keep the default 95% confidence level"), b2: w.ans("Stars β₂"), b3: w.ans("Dummy β₃") };
  w.skip();
  w.ask(17, `What room rate does the model predict for a ${S0}-star hotel ${D0} miles from downtown that`, "includes breakfast? [1]");
  const q17 = w.ans("Predicted rate ($)");
  w.skip();
  w.ask(18,
    "Using your regression output, give the p-value of the dummy and say whether each variable is",
    "significant at α = 0.05. [2]",
  );
  const q18 = { p: w.ans("p-value of Dummy"), s1: w.ans("Distance significant?", "Write Yes or No"), s2: w.ans("Stars significant?", "Write Yes or No"), s3: w.ans("Dummy significant?", "Write Yes or No") };
  w.skip();
  w.ask(19,
    "Give the R-squared score of this model and its adjusted R-squared score, as a formula from your",
    `R-squared cell. Then rerun the Regression without the dummy (Input X Range M4:N${l}, Labels`,
    `ticked, Output Range ${OUT2}). Give its adjusted R-squared score and say which model's is higher. [2]`,
  );
  const q19 = { r2: w.ans("R-squared"), adj: w.ans("Adjusted R-squared"), adjR: w.ans("Adj. R² without dummy"), which: w.ans("Higher adjusted R²", "Write Full (with the dummy) or Reduced (without)") };
  w.skip();
  w.ask(20, "Interpret the coefficient of distance β₁ in the context of the hotels. [1]");
  const q20 = w.box("Your answer", 3);
  w.skip();
  w.ask(21,
    `A hotel manager says the regression shows that including breakfast adds about $${r2(b3)} a night`,
    "to the room rate. Is this supported by your answers to Questions 18 and 19? Explain. [2]",
  );
  const q21 = w.box("Your answer", 4);

  const dParts: DPart[] = bf.map((d, i) => part({
    label: `Dummy, hotel ${i + 1}`, cell: `O${f + i}`, tone: "blue", answer: d, tol: 0, formula: `=IF(K${f + i}="Yes",1,0)`,
    explain: i === 0 ? `=IF(K${f}="Yes",1,0), filled down: 1 if breakfast is included, 0 if not (hotel 1: ${d}).` : `${d ? "Yes" : "No"}: ${d}.`,
    traps: [{ value: 1 - d, why: "Reversed the coding: 1 is for breakfast included (Yes)." }],
  }));
  return {
    tab: "Multiple regression", title: "Multiple regression",
    items: [
      { kind: "lead", text: `Table 3 shows the room rate ($ a night), the distance from downtown (miles), the star rating and whether breakfast is included for ${n} hotels in one city. We wish to include a dummy variable to record whether breakfast is included.` },
      { kind: "q", n: 15, text: "Implement this variable by completing the Dummy (X3) column of Table 3: 1 if breakfast is included (Yes) and 0 if not (No).", points: 1 },
      { kind: "q", n: 16, text: `Perform a multiple regression analysis of the room rate (Y) on distance, stars and the dummy (X1–X3) using the Data Analysis Toolpak and output the results in cell ${OUT1}. Settings: Input Y Range L4:L${l}, Input X Range M4:O${l} (the three X columns together), Labels ticked, keep the default 95% confidence level. Give the four coefficients.`, points: 2 },
      { kind: "q", n: 17, text: `What room rate does the model predict for a ${S0}-star hotel ${D0} miles from downtown that includes breakfast?`, points: 1 },
      { kind: "q", n: 18, text: "Using your regression output, give the p-value of the dummy and say whether each variable is significant at α = 0.05.", points: 2 },
      { kind: "q", n: 19, text: `Give the R-squared score of this model and its adjusted R-squared score, as a formula from your R-squared cell. Then run the regression again without the dummy (Input Y Range L4:L${l}, Input X Range M4:N${l}, Labels ticked, output it to cell ${OUT2}), give its adjusted R-squared score and say which model has the higher one.`, points: 2 },
      { kind: "q", n: 20, text: "Interpret the coefficient of distance β_{1} in the context of the hotels.", points: 1 },
      { kind: "q", n: 21, text: `A hotel manager says the regression shows that including breakfast adds about $${r2(b3)} a night to the room rate. Is this supported by your answers to Questions 18 and 19? Explain.`, points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 9, 10: 10, 11: 11, 12: 19, 13: 10, 14: 11 },
    questions: [
      { n: 15, points: 1, lesson: 23, title: "The dummy variable", parts: dParts },
      { n: 16, points: 2, lesson: 23, title: "Toolpak multiple regression: coefficients", parts: [
        part({ label: "Intercept β₀", cell: q16.b0, tone: "pink", answer: b0, formula: num(b0),
          explain: `The Intercept row of the Coefficients column: ${r4(b0)}. Input Y Range = L4:L${l}, Input X Range = M4:O${l} (the three x columns together), Labels ticked.` }),
        part({ label: "Distance β₁", cell: q16.b1, tone: "pink", answer: b1, formula: num(b1),
          explain: `The Distance row: ${r4(b1)} ($ a night per extra mile, holding stars and breakfast fixed).`,
          traps: [{ value: simple.b[1], why: "That is the slope from distance alone; run the regression with all three x columns." }] }),
        part({ label: "Stars β₂", cell: q16.b2, tone: "pink", answer: b2, formula: num(b2),
          explain: `The Stars row: ${r4(b2)} ($ a night per extra star, holding distance and breakfast fixed).` }),
        part({ label: "Dummy β₃", cell: q16.b3, tone: "pink", answer: b3, formula: num(b3),
          explain: `The Dummy row: ${r4(b3)} ($ a night).`,
          traps: [{ value: meanYes - meanNo, why: "That is the difference in mean rates, ignoring distance and stars; read the Dummy row of the regression." }] }),
      ] },
      { n: 17, points: 1, lesson: 23, title: "Prediction from a multiple regression", parts: [
        part({ label: "Predicted rate ($)", cell: q17, tone: "blue", answer: pred, formula: `=${q16.b0}+${q16.b1}*${D0}+${q16.b2}*${S0}+${q16.b3}*1`,
          explain: `ŷ = β₀ + β₁ × ${D0} + β₂ × ${S0} + β₃ × 1 (dummy = 1 with breakfast) = ${r4(pred)}, about ${usd(pred)} a night.`,
          traps: [{ value: b0 + b1 * D0 + b2 * S0, why: "Left out the dummy term: breakfast included means x₃ = 1." }, { value: b0 + b1 * S0 + b2 * D0 + b3, why: "Swapped distance and stars." }, { value: b0 - b1 * D0 + b2 * S0 + b3, why: "Lost the minus sign of the distance coefficient." }] }),
      ] },
      { n: 18, points: 2, lesson: 23, title: "Significance of each variable", parts: [
        part({ label: "p-value of Dummy", cell: q18.p, tone: "pink", format: "prob", answer: o.p[3], formula: num(o.p[3]),
          explain: `The P-value in the Dummy row: ${r4(o.p[3])} (t = ${r4(o.t[3])} on n − k − 1 = ${n - kx - 1} df).`,
          traps: [{ value: o.p[3] / 2, why: "Halved it: the Toolpak's P-value is already two-tailed." }, { value: o.p[0], why: "That is the Intercept's p-value." }] }),
        { label: "Distance significant?", cell: q18.s1, tone: "pink", options: YN, answer: "Yes", formula: "\"Yes\"",
          explain: `Distance's P-value is ${o.p[1].toExponential(2)} < 0.05: significant.` },
        { label: "Stars significant?", cell: q18.s2, tone: "pink", options: YN, answer: "Yes", formula: "\"Yes\"",
          explain: `Stars' P-value is ${o.p[2].toExponential(2)} < 0.05: significant.` },
        { label: "Dummy significant?", cell: q18.s3, tone: "pink", options: YN, answer: "No", formula: "\"No\"",
          explain: `The dummy's P-value is ${r4(o.p[3])} > 0.05: not significant; we cannot reject H₀ : β₃ = 0.` },
      ] },
      { n: 19, points: 2, lesson: 23, title: "R², adjusted R² and comparing models", parts: [
        part({ label: "R-squared", cell: q19.r2, tone: "pink", format: "prob", answer: o.r2, formula: num(o.r2),
          explain: `The Toolpak's R Square: ${r4(o.r2)}.`,
          traps: [{ value: o.adj, why: "That is the Adjusted R Square; R Square is the line above." }, { value: o.multR, why: "That is Multiple R; R Square is the line below it." }] }),
        part({ label: "Adjusted R-squared", cell: q19.adj, tone: "blue", format: "prob", answer: o.adj, formula: `=1-(1-${q19.r2})*(${n}-1)/(${n}-${kx}-1)`,
          explain: `1 − (1 − R²)(n − 1)/(n − k − 1) with n = ${n}, k = ${kx}: 1 − (1 − ${r4(o.r2)}) × ${n - 1}/${n - kx - 1} = ${r4(o.adj)}, the report's Adjusted R Square.`,
          traps: [{ value: 1 - (1 - o.r2) * (n - 1) / (n - 2), why: "Used n − 2: with k = 3 x variables it is n − k − 1." }, { value: 1 - (1 - o.r2) * (n - 1) / (n - kx), why: "Used n − k; it is n − k − 1." }] }),
        part({ label: "Adjusted R² without dummy", cell: q19.adjR, tone: "pink", format: "prob", answer: red.adj, formula: num(red.adj),
          explain: `Re-run with Input X Range M4:N${l} (distance and stars): Adjusted R Square = ${r4(red.adj)} (R Square ${r4(red.r2)}, a little lower than the full model's ${r4(o.r2)}).`,
          traps: [{ value: red.r2, why: "That is R Square; the adjusted one is the next line." }] }),
        { label: "Higher adjusted R²", cell: q19.which, tone: "pink", options: ["Full", "Reduced"], answer: better, formula: `"${better}"`,
          explain: `Reduced: dropping the dummy (|t| = ${r2(Math.abs(o.t[3]))} < 1) lowers R² slightly (${r4(o.r2)} → ${r4(red.r2)}) but raises the adjusted R² (${r4(o.adj)} → ${r4(red.adj)}).` },
      ] },
      { n: 20, points: 1, lesson: 23, title: "What the distance coefficient means", parts: [
        { label: "What β₁ means", cell: q20.cell, box: q20.box, tone: "pink", formula: "",
          answer: `Comparing two hotels with the same star rating and the same breakfast policy, the one a mile further from downtown has a predicted room rate about ${usd(-b1)} a night lower (β₁ = ${r2(b1)}).`,
          written: [
            "Each extra mile from downtown",
            `The predicted room rate falls by about ${usd(-b1)} a night (β₁ = ${r2(b1)}, negative)`,
            "Holding the star rating and breakfast fixed (comparing otherwise similar hotels)",
          ],
          explain: "A multiple regression coefficient is the change in predicted y per unit of its x, holding the other x's fixed." },
      ] },
      { n: 21, points: 2, lesson: 23, title: "Does breakfast add value?", parts: [
        { label: "Is the manager's conclusion supported", cell: q21.cell, box: q21.box, tone: "pink", formula: "",
          answer: `No. The dummy's coefficient is ${r2(b3)}, but its p-value is ${round(o.p[3], 3)}, far above 0.05, so we cannot reject H₀ : β₃ = 0: the sample gives no significant evidence that breakfast changes the rate once distance and stars are taken into account, and the true effect could well be 0 or even negative. Dropping the dummy also raises the adjusted R² (${round(o.adj, 4)} → ${round(red.adj, 4)}), so the model is better without it.`,
          written: [
            "No, the conclusion is not supported",
            `The dummy's p-value ${round(o.p[3], 3)} > 0.05: not significant, so we cannot reject β₃ = 0 (the ${usd(b3)} could be chance)`,
            `The adjusted R² is higher without the dummy (${round(red.adj, 4)} vs ${round(o.adj, 4)}): breakfast does not earn its place in the model`,
          ],
          explain: "A coefficient that is not significant is not evidence of an effect; the adjusted R² penalises variables that don't pull their weight." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Logarithms [8]  (Lesson 23: =LOG, a line on the logarithm, growth rate, 10^, a prediction worked backwards)
// =====================================================================================================
const logs: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { m, y, lg, oL, oR } = T4;
  const [a0, a1] = oL.b;
  const f = 5, l = f + N4 - 1;
  const LY = `L${f}:L${l}`, X = `J${f}:J${l}`;
  table(c, "J3", "Table 4");
  ["Month", "Revenue ($000)", "LOG(revenue)"].forEach((h, j) => table(c, `${"JKL"[j]}4`, h, "center"));
  col(c, "J", f, m); col(c, "K", f, y);

  const swap = ols([lg], m);
  const g = 10 ** a1 - 1;
  const predLog = a0 + a1 * M0, pred = 10 ** predLog;
  const mT = (Math.log10(TARGET) - a0) / a1;
  const farE = 10 ** (a0 + a1 * MFAR);

  w.say(
    "Table 4 shows the monthly revenue, in thousands of dollars, of a software (SaaS) company in its",
    `first ${N4} months. A scatter chart of revenue against month curves upwards, so the analyst fits`,
    "a line of best fit to the logarithm of the revenue instead.",
  );
  w.skip();
  w.ask(22, "Complete the LOG(revenue) column of Table 4 with the base-10 logarithm. [1]");
  w.skip();
  w.ask(23, "Find the y-intercept, the slope and the R-squared score of the line of best fit of", "LOG(revenue) on month. [2]");
  const q23 = { a0: w.ans("y-intercept"), a1: w.ans("slope"), r2: w.ans("R-squared") };
  w.skip();
  w.ask(24,
    "Use your line to find the model's monthly growth rate of revenue (as a decimal, so 0.05 means",
    `5% a month) and to predict the revenue, in thousands of dollars, in month ${M0}. [2]`,
  );
  const q24 = { g: w.ans("Monthly growth rate"), p: w.ans(`Revenue, month ${M0}`) };
  w.skip();
  w.ask(25,
    `In which month does the model predict a monthly revenue of $${TARGET.toLocaleString("en-US")},000? Give your answer as a`,
    "decimal (for example 25.3). [1]",
  );
  const q25 = w.ans("Month");
  w.skip();
  w.ask(26,
    "(a) Explain what your growth rate in Question 24 means for the company. (b) Would you trust the",
    `model's prediction of the revenue in month ${MFAR}? Explain your answer. [2]`,
  );
  const q26a = w.box("(a) The growth rate", 3);
  w.skip();
  const q26b = w.box(`(b) Month ${MFAR}`, 3);

  const lParts: DPart[] = y.map((v, i) => part({
    label: `LOG, month ${i + 1}`, cell: `L${f + i}`, tone: "blue", answer: lg[i], tol: 0.0005, formula: `=LOG(K${f + i})`,
    explain: i === 0 ? `=LOG(K${f}), filled down: the base-10 logarithm (month 1: ${r4(lg[i])}).` : `LOG(${v}) = ${r4(lg[i])}.`,
    traps: [{ value: Math.log(v), why: "Used LN (base e); his exercise uses =LOG, base 10." }, { value: Math.log10(v * 1000), why: "Took the logarithm of the revenue in dollars; use the table's $000 values." }],
  }));
  return {
    tab: "Logarithms", title: "Logarithms",
    items: [
      { kind: "lead", text: `Table 4 shows the monthly revenue, in thousands of dollars, of a software (SaaS) company in its first ${N4} months. A scatter chart of revenue against month curves upwards, so the analyst fits a line of best fit to the logarithm of the revenue instead.` },
      { kind: "q", n: 22, text: "Complete the LOG(revenue) column of Table 4 with the base-10 logarithm.", points: 1 },
      { kind: "q", n: 23, text: "Find the y-intercept, the slope and the R-squared score of the line of best fit of LOG(revenue) on month.", points: 2 },
      { kind: "q", n: 24, text: `Use your line to find the model's monthly growth rate of revenue (as a decimal, so 0.05 means 5% a month) and to predict the revenue, in thousands of dollars, in month ${M0}.`, points: 2 },
      { kind: "q", n: 25, text: `In which month does the model predict a monthly revenue of $${TARGET.toLocaleString("en-US")},000? Give your answer as a decimal (for example 25.3).`, points: 1 },
      { kind: "q", n: 26, text: `(a) Explain what your growth rate in Question 24 means for the company. (b) Would you trust the model's prediction of the revenue in month ${MFAR}? Explain your answer.`, points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 8, 10: 15, 11: 14 },
    questions: [
      { n: 22, points: 1, lesson: 23, title: "The LOG column", parts: lParts },
      { n: 23, points: 2, lesson: 23, title: "A line on the logarithm", parts: [
        part({ label: "y-intercept", cell: q23.a0, tone: "blue", answer: a0, tol: rel(a0), formula: `=INTERCEPT(${LY},${X})`,
          explain: `INTERCEPT(LOG column, month column): ${r4(a0)}.`,
          traps: [{ value: oR.b[0], why: "Fitted the raw revenue; the line is fitted to LOG(revenue)." }, { value: swap.b[0], why: "Put the month first: INTERCEPT wants the y values (the LOG column) first." }] }),
        part({ label: "slope", cell: q23.a1, tone: "blue", answer: a1, tol: rel(a1), formula: `=SLOPE(${LY},${X})`,
          explain: `SLOPE(LOG column, month column): ${a1.toPrecision(5)} per month.`,
          traps: [{ value: oR.b[1], why: "Fitted the raw revenue; the line is fitted to LOG(revenue)." }, { value: swap.b[1], why: "Put the month first: SLOPE wants the y values (the LOG column) first." }] }),
        part({ label: "R-squared", cell: q23.r2, tone: "blue", format: "prob", answer: oL.r2, formula: `=RSQ(${LY},${X})`,
          explain: `=RSQ(LOG column, month column) = ${r4(oL.r2)}; the straight line through the raw revenue only has R² = ${r4(oR.r2)}.`,
          traps: [{ value: oR.r2, why: "That is R² for the raw revenue; use the LOG column." }] }),
      ] },
      { n: 24, points: 2, lesson: 23, title: "Growth rate and a prediction with 10^", parts: [
        part({ label: "Monthly growth rate", cell: q24.g, tone: "blue", answer: g, tol: 0.0002, formula: `=10^${q23.a1}-1`,
          explain: `Each month adds β₁ = ${a1.toPrecision(5)} to LOG(revenue), so revenue is multiplied by 10^β₁ = ${round(10 ** a1, 4)}: a growth rate of 10^β₁ − 1 = ${r4(g)}, about ${round(100 * g, 1)}% a month.`,
          traps: [{ value: a1, why: "That is the slope of the LOG line, not the growth rate: revenue is multiplied by 10^β₁ each month." }, { value: 10 ** a1, why: "That is the monthly multiplier; the growth rate is 10^β₁ − 1." }, { value: Math.exp(a1) - 1, why: "Used EXP: =LOG is base 10, so use 10^β₁." }] }),
        part({ label: `Revenue, month ${M0}`, cell: q24.p, tone: "blue", answer: pred, formula: `=10^(${q23.a0}+${q23.a1}*${M0})`,
          explain: `LOG(revenue) = ${r4(a0)} + ${a1.toPrecision(5)} × ${M0} = ${r4(predLog)}; undo the logarithm: 10^${r4(predLog)} = ${round(pred, 2)} ($000), about $${k1(pred * 1000)} a month.`,
          traps: [{ value: predLog, why: "That is the predicted logarithm: undo it with 10^." }, { value: Math.exp(predLog), why: "Undid it with EXP; =LOG is base 10, so use 10^." }, { value: oR.b[0] + oR.b[1] * M0, why: "That is the straight line through the raw revenue, which the curve rules out." }] }),
      ] },
      { n: 25, points: 1, lesson: 23, title: "A prediction worked backwards on the log scale", parts: [
        part({ label: "Month", cell: q25, tone: "blue", answer: mT, formula: `=(LOG(${TARGET})-${q23.a0})/${q23.a1}`,
          explain: `Revenue is in $000, so solve LOG(${TARGET}) = β₀ + β₁x: x = (LOG(${TARGET}) − β₀)/β₁ = (${r4(Math.log10(TARGET))} − ${r4(a0)})/${a1.toPrecision(5)} = ${r4(mT)}, during month ${Math.ceil(mT)}.`,
          traps: [{ value: (Math.log10(TARGET * 1000) - a0) / a1, why: `Used ${(TARGET * 1000).toLocaleString("en-US")}: revenue is in $000, so use LOG(${TARGET}).` }, { value: (TARGET - a0) / a1, why: "Forgot to take the logarithm of the target: the line is on the log scale." }, { value: (Math.log(TARGET) - a0) / a1, why: "Used LN: the line is on the base-10 logarithm." }, { value: a0 + a1 * Math.log10(TARGET), why: "Plugged the target in as x: solve for the month instead." }] }),
      ] },
      { n: 26, points: 2, lesson: 23, title: "What the growth rate means; a prediction far ahead", parts: [
        { label: "(a) The growth rate", cell: q26a.cell, box: q26a.box, tone: "pink", formula: "",
          answer: `The model says revenue grows by about ${round(100 * g, 1)}% every month: each month's predicted revenue is ${round(10 ** a1, 3)} times the month before. It is a constant percentage, not a constant dollar amount, so the increase in dollars gets bigger every month.`,
          written: [
            `Revenue grows by about ${round(100 * g, 1)}% a month (multiplied by 10^β₁ ≈ ${round(10 ** a1, 3)} each month)`,
            "The growth is a constant percentage, so the dollar increase gets larger each month (exponential growth)",
          ],
          explain: "A straight line on the LOG scale with slope β₁ means y is multiplied by 10^β₁ for each extra unit of x." },
        { label: `(b) Month ${MFAR}`, cell: q26b.cell, box: q26b.box, tone: "pink", formula: "",
          answer: `No. Month ${MFAR} is ${MFAR - N4} months past the last month in the data (months 1–${N4}), so the prediction (about $${k1(farE)},000 a month) is a long extrapolation. The model only describes the range it was fitted on, and growth of ${round(100 * g, 1)}% a month cannot go on for ever: it will slow as the market fills up.`,
          written: [
            `No: month ${MFAR} is far outside the data (months 1–${N4}), an extrapolation`,
            `It assumes ${round(100 * g, 1)}% monthly growth continues for ${MFAR - N4} more months (to about $${k1(farE)},000 a month), which is unrealistic: growth slows`,
          ],
          explain: "His Moore's law exercise (d): don't trust a prediction far beyond the data." },
      ] },
    ],
  };
})();

export const GEN_U3: DPaper = {
  id: "dx:genu3",
  title: "Practice exam: Unit 3",
  header: "AQM1000, Fall 2026, Practice exam on Unit 3, Lessons 20–23 (AQM Prep)",
  file: "AQM-Practice-exam-Unit-3",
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
  sections: [reg, resid, multi, logs],
};
