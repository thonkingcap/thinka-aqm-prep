// Practice exam on Lessons 20–23 (30 minutes, 20 points), in the in-worksheet format of the pilot (gen1618.ts):
// no Word paper, every question written in the workbook itself (number in column B, text in column C, the answer
// cells right under it with a label to their left, data tables on the right from column J headed "Table k").
//   Regression [13]           1 scatter chart with a trendline (L20, not marked by the site)  2 y-intercept, slope,
//                             a prediction and a residual (L20)  3 what the slope means (L20, written)
//                             4 SST, SSR, SSE, standard error, R² (L21)  5 what R² and the standard error mean (L21, written)
//                             6 critical value test of H₀: true slope = 0 at α = 0.01 (L22)  7 95% interval for the slope (L22)
//                             8 does the interval agree with the test? (L22, written)
//   Multiple regression [4]   9 the dummy variable column (L23)  10 Toolpak coefficients, a prediction and which
//                             variables are significant (L23)  11 what the dummy's coefficient means (L23, written)
//   Logarithms [3]            12 the LOG column (L23)  13 line of best fit on the logarithm and a prediction undone
//                             with 10^ (L23)  14 why logarithms, and is a far-off prediction trustworthy? (L23, written)
// About 14 points of Excel work, 5 of written explanation and 1 chart. New scenarios (advertising vs weekly sales,
// experience and a graduate degree vs salary, home size vs energy use); every number fixed by a mulberry32 seed
// and every answer computed here from the data.
// The professor's conventions: SLOPE/INTERCEPT with the y range first, ŷ = β₀ + β₁x, SST = SSE + SSR, standard error
// √(SSE/(n − 2)), t = coefficient ÷ its standard error on n − 2 df, critical values ±T.INV(1 − α/2, n − 2), a
// two-tailed p-value chosen by the sign of t, decisions R/DR; a dummy with =IF; =LOG undone with 10^.
import { qn, table, label, text, hint, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, int, tolFor } from "../lessons/kit.ts";
import { tinv, tcdf, ols, devsq, meanOf } from "../lessons/regkit.ts";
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
const usd = (thousands: number) => `$${Math.round(thousands * 1000).toLocaleString("en-US")}`;
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const RDR = "Write R for reject and DR for do not reject";
const pTwo = (t: number, df: number) => (t < 0 ? 2 * tcdf(t, df) : 2 * (1 - tcdf(t, df)));
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J on) are kept to ≤ 96 characters. */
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
// Table 1: 12 weeks of a retailer's weekly sales ($000, y) and advertising spend ($000, x). The slope is significant
// at 5% but not at 1% (p between 0.015 and 0.04), so the α = 0.01 test does not reject while the 95% interval for
// the slope leaves out 0 (the point of Question 8), and R² is modest.
const N1 = 12, X0 = 8, WK = 5;
const T1 = (() => {
  const rng = mulberry32(202620230);
  for (let k = 0; k < 50000; k++) {
    const x = Array.from({ length: N1 }, () => round(2 + 10 * rng(), 1));
    if (new Set(x).size < N1 || Math.min(...x) > 4 || Math.max(...x) < 10.5) continue;
    const y = x.map((v) => round(38 + 2.6 * v + 6 * gauss(rng), 1));
    if (y.some((v) => v < 20)) continue;
    const o = ols([x], y);
    if (o.b[1] < 1.5 || o.b[0] < 20 || o.p[1] < 0.015 || o.p[1] > 0.04) continue;
    if (Math.abs(o.resid[WK - 1]) < 0.6 * o.s) continue;
    return { x, y, o };
  }
  throw new Error("gen2023: no advertising data");
})();
// Table 2: 15 analysts' salary ($000, y), years of experience (x₁) and graduate degree (Yes/No → dummy x₂).
// Experience clearly matters; the degree's coefficient is positive but not significant at 5% (p 0.06–0.15).
const N2 = 15, EXP0 = 6;
const T2 = (() => {
  const rng = mulberry32(202620231);
  for (let k = 0; k < 50000; k++) {
    const exp = Array.from({ length: N2 }, () => int(rng, 1, 18));
    const deg: number[] = Array.from({ length: N2 }, () => (rng() < 0.45 ? 1 : 0));
    const yes = deg.reduce((s, d) => s + d, 0);
    if (yes < 5 || yes > 10 || new Set(exp).size < 9) continue;
    const y = exp.map((e, i) => round(48 + 2.3 * e + 5 * deg[i] + 5 * gauss(rng), 1));
    const o = ols([exp, deg], y);
    if (o.p[1] > 0.0005 || o.b[2] < 2.5 || o.p[2] < 0.06 || o.p[2] > 0.15 || o.b[0] < 35) continue;
    return { exp, deg, y, o };
  }
  throw new Error("gen2023: no salary data");
})();
// Table 3: 10 homes' size (ft², x) and monthly electricity use (kWh), growing by a roughly constant percentage per
// extra square foot, so LOG(energy use) is close to linear in size.
const N3 = 10, S0 = 2800, SFAR = 7000;
const T3 = (() => {
  const rng = mulberry32(202620232);
  for (let k = 0; k < 50000; k++) {
    const size = Array.from({ length: N3 }, () => Math.round((1000 + 2700 * rng()) / 10) * 10);
    if (new Set(size).size < N3 || Math.min(...size) > 1300 || Math.max(...size) < 3400) continue;
    const energy = size.map((s) => Math.round(10 ** (2.3 + 0.0003 * s + 0.03 * gauss(rng))));
    const lg = energy.map((e) => Math.log10(e));
    const oL = ols([size], lg), oR = ols([size], energy);
    if (oL.r2 < 0.96 || oL.r2 - oR.r2 < 0.01) continue;
    return { size, energy, lg, oL, oR };
  }
  throw new Error("gen2023: no energy data");
})();

// =====================================================================================================
// 1. Regression [13]  (Lessons 20–22: chart, line, prediction, residual, squared sums, SE, R², slope test and interval)
// =====================================================================================================
const reg: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { x, y, o } = T1;
  const [b0, b1] = o.b;
  const n = N1, df = n - 2;
  const f = 5, l = f + n - 1;
  const Y = `K${f}:K${l}`, X = `L${f}:L${l}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Week"); table(c, "K4", "Weekly sales ($000)", "center"); table(c, "L4", "Advertising ($000)", "center");
  col(c, "J", f, x.map((_, i) => i + 1)); col(c, "K", f, y); col(c, "L", f, x);
  hint(c, "N3", "Chart here (Question 1)");
  hint(c, "J19", `Toolpak Regression output here (Questions 4–8): Input Y Range K4:K${l}, Input X Range L4:L${l}, output to J20`);

  // ---- numbers ----
  const ox = ols([y], x); // x on y: the swapped-ranges slip
  const pred = b0 + b1 * X0, e5 = o.resid[WK - 1];
  const seB1 = o.se[1], t = o.t[1], p = pTwo(t, df);
  const tc = tinv(1 - 0.01 / 2, df), rej = p < 0.01;
  const t95 = tinv(0.975, df), lo = b1 - t95 * seB1, hi = b1 + t95 * seB1;
  const slopeSE = `(STEYX(${Y},${X})/SQRT(DEVSQ(${X})))`;
  if (rej || p > 0.05 || lo <= 0) throw new Error("gen2023: Table 1 doesn't give the intended story");

  w.say(
    "Table 1 shows a retailer's weekly sales (y) and its advertising spend (x), both in thousands of",
    `dollars, for ${n} weeks. The retailer wants to know how its weekly sales depend on advertising.`,
  );
  w.skip();
  w.ask(1, "Produce an appropriate chart in the space provided showing how weekly sales depend on", "advertising. Include a trendline. [1]");
  w.skip();
  w.ask(2,
    "Find the y-intercept and slope of the line of best fit and use them to predict the weekly sales",
    `in a week with $${X0},000 of advertising. Then find the residual for week ${WK}. [3]`,
  );
  const q2 = { b0: w.ans("y-intercept"), b1: w.ans("slope"), p: w.ans("Predicted sales ($000)"), e: w.ans(`Residual, week ${WK}`) };
  w.skip();
  w.ask(3, "Interpret your slope from Question 2 in the context of the retailer. [1]");
  const q3 = w.box("Your answer", 3);
  w.skip();
  w.ask(4,
    "Run the Data Analysis Toolpak's Regression (tick Labels, keep the default 95% confidence level,",
    "output at J20) to find the squared sums SST, SSR and SSE, the standard error and R-squared. [2]",
  );
  const q4 = { sst: w.ans("SST"), ssr: w.ans("SSR"), sse: w.ans("SSE"), se: w.ans("Standard error"), r2: w.ans("R-squared") };
  w.skip();
  w.ask(5, "Interpret your R-squared score and your standard error in the context of the retailer. [1]");
  const q5 = w.box("Your answer", 4);
  w.skip();
  w.say(
    "We will test the null hypothesis H₀: true slope = 0, which claims that there is no linear",
    "relationship between advertising and weekly sales.",
  );
  w.skip();
  w.ask(6,
    "For a significance of α = 0.01 decide whether to reject (R) or don't reject (DR) the null",
    "hypothesis by performing a critical value test. Give the p-value too. [3]",
  );
  const q6 = { a: w.ans("alpha"), df: w.ans("degrees of freedom"), st: w.ans("test statistic"), lo: w.ans("lower critical value"), hi: w.ans("upper critical value"), p: w.ans("p-value"), d: w.ans("decision", RDR) };
  w.skip();
  w.ask(7, "Give a 95% confidence interval for the true slope. [1]");
  const q7 = { lo: w.ans("Lower 95%"), hi: w.ans("Upper 95%") };
  w.skip();
  w.ask(8, "Does your interval in Question 7 contain 0? Is that consistent with your decision in", "Question 6? Explain your answer. [1]");
  const q8 = w.box("Your answer", 4);

  return {
    tab: "Regression", title: "Regression",
    items: [
      { kind: "lead", text: `Table 1 shows a retailer's weekly sales (y) and its advertising spend (x), both in thousands of dollars, for ${n} weeks. The retailer wants to know how its weekly sales depend on advertising.` },
      { kind: "q", n: 1, text: "Produce an appropriate chart in the space provided showing how weekly sales depend on advertising. Include a trendline.", points: 1 },
      { kind: "q", n: 2, text: `Find the y-intercept and slope of the line of best fit and use them to predict the weekly sales in a week with $${X0},000 of advertising. Then find the residual for week ${WK}.`, points: 3 },
      { kind: "q", n: 3, text: "Interpret your slope from Question 2 in the context of the retailer.", points: 1 },
      { kind: "q", n: 4, text: `Run the Regression tool of the Data Analysis Toolpak with Input Y Range K4:K${l} (weekly sales) and Input X Range L4:L${l} (advertising), tick Labels, keep the default 95% confidence level, and output it to cell J20. Use it to find the squared sums SST, SSR and SSE, the standard error and the R-squared score.`, points: 2 },
      { kind: "q", n: 5, text: "Interpret your R-squared score and your standard error in the context of the retailer.", points: 1 },
      { kind: "lead", text: "We will test the null hypothesis H_{0}: true slope = 0, which claims that there is no linear relationship between advertising and weekly sales." },
      { kind: "q", n: 6, text: "For a significance of α = 0.01 decide whether to reject (R) or don't reject (DR) the null hypothesis by performing a critical value test. Give the p-value too.", points: 3 },
      { kind: "q", n: 7, text: "Give a 95% confidence interval for the true slope.", points: 1 },
      { kind: "q", n: 8, text: "Does your interval in Question 7 contain 0? Is that consistent with your decision in Question 6? Explain your answer.", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 10: 19, 11: 18 },
    questions: [
      { n: 1, points: 1, lesson: 20, title: "Scatter chart with a trendline", parts: [],
        unmarked: `A scatter (XY) chart with advertising on the horizontal axis (the predictor x) and weekly sales on the vertical axis (the response y; Table 1 lists it first), markers only, a linear trendline, a title and axis titles with units ($000). The trendline should read y = ${round(b1, 4)}x + ${round(b0, 4)}.` },
      { n: 2, points: 3, lesson: 20, title: "Line of best fit, a prediction and a residual", parts: [
        part({ label: "y-intercept", cell: q2.b0, tone: "blue", answer: b0, formula: `=INTERCEPT(${Y},${X})`,
          explain: `INTERCEPT(known_y's, known_x's) with weekly sales (y) first: β₀ = ${r4(b0)}.`,
          traps: [{ value: ox.b[0], why: "Put advertising first: INTERCEPT wants the y values (weekly sales) first." }] }),
        part({ label: "slope", cell: q2.b1, tone: "blue", answer: b1, formula: `=SLOPE(${Y},${X})`,
          explain: `SLOPE(known_y's, known_x's): β₁ = ${r4(b1)} ($000 of predicted sales per $000 of advertising).`,
          traps: [{ value: ox.b[1], why: "Put advertising first: SLOPE wants the y values (weekly sales) first." }] }),
        part({ label: "Predicted sales ($000)", cell: q2.p, tone: "blue", answer: pred, formula: `=${q2.b0}+${q2.b1}*${X0}`,
          explain: `ŷ = β₀ + β₁x with x = ${X0} (advertising is in $000): ${r4(b0)} + ${r4(b1)} × ${X0} = ${r4(pred)}, about ${usd(pred)}.`,
          traps: [{ value: b0 + b1 * X0 * 1000, why: `Used x = ${X0 * 1000}: advertising is in thousands of dollars, so x = ${X0}.` }, { value: b1 * X0, why: "Forgot to add the y-intercept β₀." }, { value: b1 + b0 * X0, why: "Swapped the y-intercept and the slope." }] }),
        part({ label: `Residual, week ${WK}`, cell: q2.e, tone: "blue", answer: e5, formula: `=K${f + WK - 1}-(${q2.b0}+${q2.b1}*L${f + WK - 1})`,
          explain: `Residual = true − predicted: ${y[WK - 1]} − (${r4(b0)} + ${r4(b1)} × ${x[WK - 1]}) = ${r4(e5)}; week ${WK} sold ${e5 > 0 ? "more" : "less"} than the line predicts.`,
          traps: [{ value: -e5, why: "Did predicted − true: the residual is true − predicted." }] }),
      ] },
      { n: 3, points: 1, lesson: 20, title: "What the slope means", parts: [
        { label: "What the slope means", cell: q3.cell, box: q3.box, tone: "pink", formula: "",
          answer: `For each extra $1,000 the retailer spends on advertising in a week, the line predicts weekly sales about ${usd(b1)} higher (β₁ = ${r2(b1)}, both in $000). It is the average change along the line of best fit, not a guarantee for every week.`,
          written: [
            "One more unit of x: each extra $1,000 of advertising in a week",
            `Predicted weekly sales go up by about ${usd(b1)} (β₁ = ${r2(b1)} in $000 per $000)`,
            "It describes the trend (the predicted value), not the exact change in every week",
          ],
          explain: "The slope is how much the predicted y changes for each extra unit of x, in the units of the table." },
      ] },
      { n: 4, points: 2, lesson: 21, title: "Squared sums, standard error and R²", parts: [
        part({ label: "SST", cell: q4.sst, tone: "blue", answer: o.sst, formula: `=DEVSQ(${Y})`,
          explain: `SST = Σ(yᵢ − ȳ)², the Toolpak's Total SS (or =DEVSQ of the sales): ${r4(o.sst)}.`,
          traps: [{ value: y.reduce((s, v) => s + v * v, 0), why: "SUMSQ of the raw sales forgets to subtract ȳ: use DEVSQ (or the Total SS)." }, { value: devsq(x), why: "That is DEVSQ of advertising; SST is the variation of y (weekly sales)." }] }),
        part({ label: "SSR", cell: q4.ssr, tone: "blue", answer: o.ssr, formula: `=RSQ(${Y},${X})*${q4.sst}`,
          explain: `SSR = Σ(ŷᵢ − ȳ)², the explainable variation: the Toolpak's Regression SS = ${r4(o.ssr)}.`,
          traps: [{ value: o.sse, why: "That is SSE (the Residual row); SSR is the Regression row." }, { value: o.sst, why: "That is SST (the Total row)." }] }),
        part({ label: "SSE", cell: q4.sse, tone: "blue", answer: o.sse, formula: `=${q4.sst}-${q4.ssr}`,
          explain: `SSE = Σ(yᵢ − ŷᵢ)², the penalty score: the Toolpak's Residual SS = ${r4(o.sse)}; SST = SSE + SSR.`,
          traps: [{ value: o.ssr, why: "That is SSR (the Regression row); SSE is the Residual row." }, { value: o.sst, why: "That is SST (the Total row)." }] }),
        part({ label: "Standard error", cell: q4.se, tone: "blue", answer: o.s, formula: `=SQRT(${q4.sse}/(COUNT(${X})-2))`,
          explain: `√(SSE/(n − 2)) = √(${r2(o.sse)}/${df}) = ${r4(o.s)}: Regression Statistics › Standard Error, or =STEYX(y range, x range).`,
          traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1; the standard error divides SSE by n − 2." }, { value: Math.sqrt(o.sse / n), why: "Divided by n; it is n − 2." }, { value: seB1, why: "That is the slope's standard error (the Advertising row); the regression's Standard Error is in Regression Statistics." }, { value: o.sse / df, why: "Forgot the square root (that is the Residual MS)." }] }),
        part({ label: "R-squared", cell: q4.r2, tone: "blue", format: "prob", answer: o.r2, formula: `=${q4.ssr}/${q4.sst}`,
          explain: `R² = SSR/SST = ${r4(o.r2)} (=RSQ(y range, x range), the Toolpak's R Square).`,
          traps: [{ value: Math.sqrt(o.r2), why: "That is Multiple R; R Square is the line below it." }, { value: o.adj, why: "That is the Adjusted R Square; R Square is the line above." }, { value: o.sse / o.sst, why: "That is SSE/SST, the unexplained fraction: R² = SSR/SST." }] }),
      ] },
      { n: 5, points: 1, lesson: 21, title: "What R² and the standard error mean", parts: [
        { label: "What R² and the standard error mean", cell: q5.cell, box: q5.box, tone: "pink", formula: "",
          answer: `R² = ${r2(o.r2)}: only about ${Math.round(100 * o.r2)}% of the variation in weekly sales is explained by the linear model in advertising, so it is not a strong model; other things drive most of the week-to-week changes. The standard error of ${r2(o.s)} means that on average a week's actual sales are about ${usd(o.s)} away from the trend line's prediction.`,
          written: [
            `R² = ${r2(o.r2)}: about ${Math.round(100 * o.r2)}% of the variation in weekly sales is explained by advertising (the model)`,
            "That is far from 1, so it is a weak model: most of the variation comes from other things",
            `Standard error ≈ ${r2(o.s)} ($000): on average a week's sales are about ${usd(o.s)} away from the trend line`,
          ],
          explain: "His notes: R² is the fraction of variation explained by the linear model (good models are close to 1); the standard error is how far away on average a data point is from the trend line." },
      ] },
      { n: 6, points: 3, lesson: 22, title: "Critical value test of the slope", parts: [
        part({ label: "alpha", cell: q6.a, tone: "pink", answer: 0.01, tol: 0, formula: "=0.01", explain: "Given: α = 0.01." }),
        part({ label: "degrees of freedom", cell: q6.df, tone: "pink", answer: df, tol: 0, formula: `=COUNT(${X})-2`,
          explain: `Simple regression: n − 2 = ${n} − 2 = ${df}.`,
          traps: [{ value: n - 1, why: "Used n − 1; the slope's t statistic has n − 2 degrees of freedom." }, { value: n, why: "Used n; it is n − 2." }] }),
        part({ label: "test statistic", cell: q6.st, tone: "blue", answer: t, formula: `=SLOPE(${Y},${X})/${slopeSE}`,
          explain: `The t Stat in the Advertising row: coefficient ÷ its standard error = ${r4(b1)}/${r4(seB1)} = ${r4(t)} (=K37/L37 with the output at J20).`,
          traps: [{ value: o.t[0], why: "Used the Intercept row; the slope test is the Advertising row." }, { value: b1 / o.s, why: "Divided by the regression's standard error; use the slope's standard error (Advertising row)." }] }),
        part({ label: "lower critical value", cell: q6.lo, tone: "blue", answer: -tc, formula: `=T.INV(${q6.a}/2,${q6.df})`,
          explain: `Two tails (H₀ has an equals sign): T.INV(α/2, n − 2) = T.INV(0.005, ${df}) = ${r4(-tc)}.`,
          traps: [{ value: tinv(0.01, df), why: "Used α instead of α/2 for a two-tailed test." }, { value: -tinv(0.995, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: normInv(0.005), why: "Used NORM.S.INV: the statistic follows a t-distribution with n − 2 df." }] }),
        part({ label: "upper critical value", cell: q6.hi, tone: "blue", answer: tc, formula: `=T.INV(1-${q6.a}/2,${q6.df})`,
          explain: `T.INV(1 − α/2, n − 2) = T.INV(0.995, ${df}) = ${r4(tc)} (=T.INV(1-${q6.a}/2,${q6.df})).`,
          traps: [{ value: tinv(0.99, df), why: "Used α instead of α/2 for a two-tailed test." }, { value: tinv(0.995, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: tinv(0.975, df), why: "Used α = 0.05; this test is at α = 0.01." }, { value: -normInv(0.005), why: "Used NORM.S.INV: use T.INV with n − 2 df." }] }),
        part({ label: "p-value", cell: q6.p, tone: "blue", format: "prob", answer: p, formula: t < 0 ? `=2*T.DIST(${q6.st},${q6.df},TRUE)` : `=2*(1-T.DIST(${q6.st},${q6.df},TRUE))`,
          explain: `Two tails and t is ${t < 0 ? "negative: 2·T.DIST(t, n − 2, TRUE)" : "positive: 2·(1 − T.DIST(t, n − 2, TRUE))"} = ${r4(p)}, the P-value in the Advertising row.`,
          traps: [{ value: p / 2, why: "Gave one tail: the slope test is two-tailed, so double it." }, { value: 2 - p, why: "Took the wrong side: double the tail beyond t." }, { value: o.p[0], why: "That is the Intercept's p-value; use the Advertising row." }, { value: pTwo(t, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }] }),
        { label: "decision", cell: q6.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `t = ${r4(t)} lies between ±${r4(tc)} (p = ${r4(p)} > 0.01): don't reject H₀; at the 1% level there isn't enough evidence of a linear relationship.` },
      ] },
      { n: 7, points: 1, lesson: 22, title: "Confidence interval for the slope", parts: [
        part({ label: "Lower 95%", cell: q7.lo, tone: "blue", answer: lo, formula: `=${q2.b1}-T.INV(0.975,${q6.df})*${slopeSE}`,
          explain: `The Toolpak's Lower 95% in the Advertising row: β₁ − T.INV(0.975, ${df}) × SE(β₁) = ${r4(b1)} − ${r4(t95)} × ${r4(seB1)} = ${r4(lo)}.`,
          traps: [{ value: o.lo[0], why: "Read the Intercept row; the slope is the Advertising row." }, { value: b1 - tinv(0.995, df) * seB1, why: "That is the 99% interval; the question asks for 95%." }, { value: b1 - tinv(0.95, df) * seB1, why: "Used α instead of α/2 (that is the 90% interval)." }, { value: b1 - t95 * o.s, why: "Used the regression's standard error; use the slope's (Advertising row)." }] }),
        part({ label: "Upper 95%", cell: q7.hi, tone: "blue", answer: hi, formula: `=${q2.b1}+T.INV(0.975,${q6.df})*${slopeSE}`,
          explain: `Upper 95%: β₁ + T.INV(0.975, ${df}) × SE(β₁) = ${r4(hi)}.`,
          traps: [{ value: o.hi[0], why: "Read the Intercept row; the slope is the Advertising row." }, { value: b1 + tinv(0.995, df) * seB1, why: "That is the 99% interval; the question asks for 95%." }, { value: b1 + tinv(0.95, df) * seB1, why: "Used α instead of α/2 (that is the 90% interval)." }] }),
      ] },
      { n: 8, points: 1, lesson: 22, title: "Does the interval agree with the test?", parts: [
        { label: "Interval vs decision", cell: q8.cell, box: q8.box, tone: "pink", formula: "",
          answer: `The 95% interval (${r2(lo)}, ${r2(hi)}) does not contain 0, yet in Question 6 we did not reject H₀. Yes, this is consistent: a 95% interval matches a two-tailed test at α = 0.05, while Question 6 used α = 0.01. The p-value ${round(p, 3)} is below 0.05 but above 0.01, so we would reject at 5% but not at 1% (a 99% interval would contain 0).`,
          written: [
            `The 95% interval (${r2(lo)}, ${r2(hi)}) does not contain 0`,
            "That is consistent with DR: the 95% interval goes with a test at α = 0.05, but Question 6 used α = 0.01",
            `p = ${round(p, 3)} is between 0.01 and 0.05: reject at 5%, don't reject at 1% (a 99% interval would contain 0)`,
          ],
          explain: "If 0 is outside the interval, reject H₀: true slope = 0 at α = 1 − level; a different α can give a different decision." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Multiple regression [4]  (Lesson 23: a dummy variable, Toolpak coefficients, a prediction, significance)
// =====================================================================================================
const SIG = ["Experience", "Dummy", "Both", "Neither"];
const multi: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { exp, deg, y, o } = T2;
  const [b0, b1, b2] = o.b;
  const f = 5, l = f + N2 - 1;
  table(c, "J3", "Table 2");
  ["Analyst", "Degree", "Salary ($000) (Y)", "Experience (years) (X1)", "Dummy (X2)"].forEach((h, j) => table(c, `${"JKLMN"[j]}4`, h, "center"));
  col(c, "J", f, y.map((_, i) => i + 1)); col(c, "K", f, deg.map((d) => (d ? "Yes" : "No"))); col(c, "L", f, y); col(c, "M", f, exp);
  hint(c, `J${l + 2}`, `Toolpak Regression output here (Question 10): output it to cell J${l + 3}`);

  const simple = ols([exp], y);
  const meanYes = meanOf(y.filter((_, i) => deg[i])), meanNo = meanOf(y.filter((_, i) => !deg[i]));
  const pred = b0 + b1 * EXP0 + b2;
  const s1 = o.p[1] < 0.05, s2 = o.p[2] < 0.05;
  const sig = s1 && s2 ? "Both" : s1 ? "Experience" : s2 ? "Dummy" : "Neither";

  w.say(
    `Table 2 shows the annual salary ($000), the years of experience and whether each of ${N2} analysts`,
    "at a consulting firm has a graduate degree. We wish to include a dummy variable to record",
    "whether an analyst has a graduate degree.",
  );
  w.skip();
  w.ask(9, "Implement this variable by completing the Dummy (X2) column of Table 2: 1 for a graduate", "degree (Yes) and 0 for none (No). [1]");
  w.skip();
  w.ask(10,
    "Run a multiple regression of salary (Y) on experience (X1) and the dummy (X2) in the Data",
    `Analysis Toolpak: Input Y Range L4:L${l}, Input X Range M4:N${l}, tick Labels, keep the default`,
    `95% confidence level, output at J${l + 3}. Give the three coefficients and predict the salary of an`,
    `analyst with ${EXP0} years of experience and a graduate degree. Which are significant at α = 0.05? [2]`,
  );
  const q10 = { b0: w.ans("Intercept β₀"), b1: w.ans("Experience β₁"), b2: w.ans("Dummy β₂"), p: w.ans("Predicted salary ($000)"), s: w.ans("Significant at 0.05", "Write Experience, Dummy, Both or Neither") };
  w.skip();
  w.ask(11, "Interpret the dummy's coefficient β₂ in the context of the firm. [1]");
  const q11 = w.box("Your answer", 4);

  const dParts: DPart[] = deg.map((d, i) => part({
    label: `Dummy, analyst ${i + 1}`, cell: `N${f + i}`, tone: "blue", answer: d, tol: 0, formula: `=IF(K${f + i}="Yes",1,0)`,
    explain: i === 0 ? `=IF(K${f}="Yes",1,0), filled down: 1 for a graduate degree, 0 for none (analyst 1: ${d}).` : `${d ? "Yes" : "No"}: ${d}.`,
    traps: [{ value: 1 - d, why: "Reversed the coding: 1 is for a graduate degree (Yes)." }],
  }));
  return {
    tab: "Multiple regression", title: "Multiple regression",
    items: [
      { kind: "lead", text: `Table 2 shows the annual salary ($000), the years of experience and whether each of ${N2} analysts at a consulting firm has a graduate degree. We wish to include a dummy variable to record whether an analyst has a graduate degree.` },
      { kind: "q", n: 9, text: "Implement this variable by completing the Dummy (X2) column of Table 2: 1 for a graduate degree (Yes) and 0 for none (No).", points: 1 },
      { kind: "q", n: 10, text: `Run a multiple regression of salary (Y) on experience (X1) and the dummy (X2) in the Data Analysis Toolpak: Input Y Range L4:L${l}, Input X Range M4:N${l} (both X columns together), tick Labels, keep the default 95% confidence level, and output the results in cell J${l + 3}. Give the three coefficients, predict the salary ($000) of an analyst with ${EXP0} years of experience and a graduate degree, and say which variables are significant at α = 0.05 (Experience, Dummy, Both or Neither).`, points: 2 },
      { kind: "q", n: 11, text: "Interpret the dummy's coefficient β_{2} in the context of the firm.", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 2: 23, 10: 9, 11: 17, 12: 22, 13: 12 },
    questions: [
      { n: 9, points: 1, lesson: 23, title: "The dummy variable", parts: dParts },
      { n: 10, points: 2, lesson: 23, title: "Toolpak multiple regression", parts: [
        part({ label: "Intercept β₀", cell: q10.b0, tone: "pink", answer: b0, formula: `=${b0}`,
          explain: `The Intercept row of the Coefficients column: ${r4(b0)}. Input Y Range = L4:L${l}, Input X Range = M4:N${l} (both x columns together), Labels ticked.`,
          traps: [{ value: simple.b[0], why: "That is the intercept from experience alone; run the regression with both x columns." }] }),
        part({ label: "Experience β₁", cell: q10.b1, tone: "pink", answer: b1, formula: `=${b1}`,
          explain: `The Experience row: ${r4(b1)} ($000 more predicted salary per extra year, holding the degree fixed).`,
          traps: [{ value: simple.b[1], why: "That is the slope from experience alone; read the multiple regression's row." }, { value: b2, why: "That is the Dummy coefficient." }] }),
        part({ label: "Dummy β₂", cell: q10.b2, tone: "pink", answer: b2, formula: `=${b2}`,
          explain: `The Dummy row: ${r4(b2)} ($000).`,
          traps: [{ value: meanYes - meanNo, why: "That is the difference in mean salaries, ignoring experience; read the Dummy row of the regression." }, { value: b1, why: "That is the Experience coefficient." }] }),
        part({ label: "Predicted salary ($000)", cell: q10.p, tone: "blue", answer: pred, formula: `=${q10.b0}+${q10.b1}*${EXP0}+${q10.b2}*1`,
          explain: `ŷ = β₀ + β₁ × ${EXP0} + β₂ × 1 (dummy = 1 for a degree) = ${r4(pred)}, about ${usd(pred)}.`,
          traps: [{ value: b0 + b1 * EXP0, why: "Left out the dummy term: a graduate degree means x₂ = 1." }, { value: b0 + b1 + b2 * EXP0, why: "Swapped the two x's." }, { value: simple.b[0] + simple.b[1] * EXP0, why: "Used the simple regression on experience alone." }] }),
        { label: "Significant at 0.05", cell: q10.s, tone: "pink", options: SIG, answer: sig, formula: `"${sig}"`,
          explain: `The P-value column: Experience ${o.p[1].toExponential(2)} (${s1 ? "< 0.05, significant" : "> 0.05, not significant"}), Dummy ${r4(o.p[2])} (${s2 ? "< 0.05, significant" : "> 0.05, not significant"}).` },
      ] },
      { n: 11, points: 1, lesson: 23, title: "What the dummy's coefficient means", parts: [
        { label: "What β₂ means", cell: q11.cell, box: q11.box, tone: "pink", formula: "",
          answer: `Comparing two analysts with the same years of experience, the one with a graduate degree has a predicted salary about ${usd(b2)} higher (β₂ = ${r2(b2)} in $000). But its p-value ${round(o.p[2], 3)} is above 0.05, so the sample does not give significant evidence that the degree matters once experience is taken into account.`,
          written: [
            "β₂ is the difference in predicted salary between an analyst with a graduate degree (1) and one without (0)",
            "Holding experience fixed (same years of experience)",
            `About ${usd(b2)} higher with a degree (β₂ = ${r2(b2)}, salary in $000)`,
            `${s2 ? "Its p-value is below 0.05, so the difference is significant" : `Its p-value (${round(o.p[2], 3)}) is above 0.05, so the difference is not significant`}`,
          ],
          explain: "A dummy's coefficient is the difference in predicted y between the two categories at the same values of the other x's." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Logarithms [3]  (Lesson 23: =LOG, a line of best fit on the logarithm, undo with 10^, extrapolation)
// =====================================================================================================
const logs: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { size, energy, lg, oL, oR } = T3;
  const [a0, a1] = oL.b;
  const f = 5, l = f + N3 - 1;
  const LY = `M${f}:M${l}`, X = `K${f}:K${l}`;
  table(c, "J3", "Table 3");
  ["Home", "Size (ft²)", "Energy use (kWh)", "LOG(energy use)"].forEach((h, j) => table(c, `${"JKLM"[j]}4`, h, "center"));
  col(c, "J", f, size.map((_, i) => i + 1)); col(c, "K", f, size); col(c, "L", f, energy);

  const swap = ols([lg], size);
  const predLog = a0 + a1 * S0, pred = 10 ** predLog;
  const lo = Math.min(...size), hi = Math.max(...size);
  const farE = 10 ** (a0 + a1 * SFAR);

  w.say(
    `An energy company recorded the size (ft²) and the monthly electricity use (kWh) of ${N3} homes in`,
    "Table 3. A scatter chart of energy use against size curves upwards, so a straight line is not",
    "appropriate. Instead the analyst fits a line of best fit to the logarithm of energy use.",
  );
  w.skip();
  w.ask(12, "Complete the LOG(energy use) column of Table 3 with the base-10 logarithm. [1]");
  w.skip();
  w.ask(13,
    "Find the y-intercept and slope of the line of best fit with y = LOG(energy use) and x = size.",
    `Use them to predict the monthly energy use, in kWh, of a home of ${S0.toLocaleString("en-US")} ft². [1]`,
  );
  const q13 = { a0: w.ans("y-intercept"), a1: w.ans("slope"), p: w.ans("Predicted kWh") };
  w.skip();
  w.ask(14,
    "Why does taking logarithms help here? Would you trust the model's prediction of the energy",
    `use of a ${SFAR.toLocaleString("en-US")} ft² home? Explain your answer. [1]`,
  );
  const q14 = w.box("Your answer", 4);

  const lParts: DPart[] = energy.map((e, i) => part({
    label: `LOG, home ${i + 1}`, cell: `M${f + i}`, tone: "blue", answer: lg[i], formula: `=LOG(L${f + i})`,
    explain: i === 0 ? `=LOG(L${f}), filled down: the base-10 logarithm (home 1: ${r4(lg[i])}).` : `LOG(${e}) = ${r4(lg[i])}.`,
    traps: [{ value: Math.log(e), why: "Used LN (base e); his exercise uses =LOG, base 10." }],
  }));
  const relTol = (v: number) => Math.abs(v) * 0.002;
  return {
    tab: "Logarithms", title: "Logarithms",
    items: [
      { kind: "lead", text: `An energy company recorded the size (ft²) and the monthly electricity use (kWh) of ${N3} homes in Table 3. A scatter chart of energy use against size curves upwards, so a straight line is not appropriate. Instead the analyst fits a line of best fit to the logarithm of energy use.` },
      { kind: "q", n: 12, text: "Complete the LOG(energy use) column of Table 3 with the base-10 logarithm.", points: 1 },
      { kind: "q", n: 13, text: `Find the y-intercept and slope of the line of best fit with y = LOG(energy use) and x = size. Use them to predict the monthly energy use, in kWh, of a home of ${S0.toLocaleString("en-US")} ft².`, points: 1 },
      { kind: "q", n: 14, text: `Why does taking logarithms help here? Would you trust the model's prediction of the energy use of a ${SFAR.toLocaleString("en-US")} ft² home? Explain your answer.`, points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 10: 11, 11: 17, 12: 17 },
    questions: [
      { n: 12, points: 1, lesson: 23, title: "The LOG column", parts: lParts },
      { n: 13, points: 1, lesson: 23, title: "A line on the logarithm and a prediction", parts: [
        part({ label: "y-intercept", cell: q13.a0, tone: "blue", answer: a0, tol: relTol(a0), formula: `=INTERCEPT(${LY},${X})`,
          explain: `INTERCEPT(LOG column, size column): ${r4(a0)}.`,
          traps: [{ value: oR.b[0], why: "Fitted the raw energy use; the line is fitted to LOG(energy use)." }, { value: swap.b[0], why: "Put size first: INTERCEPT wants the y values (the LOG column) first." }] }),
        part({ label: "slope", cell: q13.a1, tone: "blue", answer: a1, tol: relTol(a1), formula: `=SLOPE(${LY},${X})`,
          explain: `SLOPE(LOG column, size column): ${a1.toPrecision(5)} per ft² (energy use is multiplied by about 10^${(100 * a1).toPrecision(3)} = ${round(10 ** (100 * a1), 3)} for each extra 100 ft²).`,
          traps: [{ value: oR.b[1], why: "Fitted the raw energy use; the line is fitted to LOG(energy use)." }, { value: swap.b[1], why: "Put size first: SLOPE wants the y values (the LOG column) first." }] }),
        part({ label: "Predicted kWh", cell: q13.p, tone: "blue", answer: pred, formula: `=10^(${q13.a0}+${q13.a1}*${S0})`,
          explain: `The line gives LOG(energy) = ${r4(a0)} + ${a1.toPrecision(5)} × ${S0} = ${r4(predLog)}; undo the logarithm: 10^${r4(predLog)} = ${round(pred, 1)} kWh.`,
          traps: [{ value: predLog, why: "That is the predicted logarithm: undo it with 10^." }, { value: Math.exp(predLog), why: "Undid it with EXP; =LOG is base 10, so use 10^." }, { value: oR.b[0] + oR.b[1] * S0, why: "That is the straight line through the raw energy use, which the curve rules out." }] }),
      ] },
      { n: 14, points: 1, lesson: 23, title: "Why logarithms, and a prediction far from the data", parts: [
        { label: `Why logs; trust ${SFAR.toLocaleString("en-US")} ft²?`, cell: q14.cell, box: q14.box, tone: "pink", formula: "",
          answer: `Energy use grows by roughly the same percentage for each extra square foot, so the points curve upwards and a straight line through the raw data doesn't fit; the logarithm turns that growth into a straight line (R² = ${round(oL.r2, 3)} for LOG(energy use) on size). I would not trust the prediction for ${SFAR.toLocaleString("en-US")} ft² (about ${Math.round(farE).toLocaleString("en-US")} kWh): the homes in Table 3 range only from ${lo.toLocaleString("en-US")} to ${hi.toLocaleString("en-US")} ft², so it is far beyond the data and the trend may not continue.`,
          written: [
            "The raw data curve upwards (energy grows by a roughly constant percentage per extra ft²), so a linear model is not appropriate",
            `Taking LOG straightens the curve, so a line of best fit works on LOG(energy use) (R² = ${round(oL.r2, 3)})`,
            `No: ${SFAR.toLocaleString("en-US")} ft² is far outside the sizes in the data (${lo.toLocaleString("en-US")}–${hi.toLocaleString("en-US")} ft²), so the prediction is an extrapolation`,
          ],
          explain: "His Moore's law exercise: take =LOG when growth curves sharply upwards; don't trust a prediction far beyond the data." },
      ] },
    ],
  };
})();

export const GEN_2023: DPaper = {
  id: "dx:gen2023",
  title: "Practice exam: Lessons 20–23",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 20–23 (AQM Prep)",
  file: "AQM-Practice-exam-L20-23",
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
  sections: [reg, multi, logs],
};
