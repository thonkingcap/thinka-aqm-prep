// Lesson 22: A full regression analysis: the college data (Week 15, Mon 7 Dec). Built from "Lesson 22, notes
// completed" (US colleges: out-of-state tuition and median earnings ten years after graduation, tasks (a)–(g)):
// the Toolpak report, one college's residual, SST/SSE/SSR, R² and the standard error interpreted, a prediction and
// an inverse prediction, the slope test (H₀: true slope = 0) from the p-value, and residual analysis with three
// charts. The critical-value version of the slope test is last spring's final (Q41).
import { Sheet, int, pick, round, gauss, TOP, decide, DECISIONS, type BlockMaker, type Block, type Rng } from "./kit.ts";
import type { Lesson } from "./types.ts";
import {
  ols, writeReport, put, lit, simpleData, plausible, noise, devsq, meanOf, tinv, pTwo, pickX0, fmt, regSettings, withHeader, SIMPLE, UNITS, type SCtx,
} from "./regkit.ts";

const ALPHAS = [0.01, 0.05, 0.1];

/** |t| for a version that should be rejected (comfortably beyond the critical value) or not (comfortably inside). */
function targetT(rng: Rng, reject: boolean, alpha: number, df: number): number {
  const crit = tinv(1 - alpha / 2, df);
  return reject ? crit * 1.35 + 4 * rng() : 0.1 + 0.6 * crit * rng();
}
/** Two-tailed p-value formula in the class convention, the branch chosen by the sign of t. */
const pFormula = (tCell: string, dfCell: string, t: number) =>
  t < 0 ? `=2*T.DIST(${tCell},${dfCell},TRUE)` : `=2*(1-T.DIST(${tCell},${dfCell},TRUE))`;

// ---------- Q: the t test from the raw data ----------
const slopeTest: BlockMaker = {
  key: "l22.slopetest",
  title: "Testing for a linear relationship (t on n − 2 df)",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = int(rng, 12, 25);
    const alpha = pick(rng, ALPHAS);
    const want = rng() < 0.5;
    const { x, y } = simpleData(rng, ctx, n, targetT(rng, want, alpha, n - 2));
    const o = ols([x], y);
    const b1 = o.b[1], se1 = o.se[1], t = o.t[1], df = n - 2;
    const lower = tinv(alpha / 2, df), upper = tinv(1 - alpha / 2, df);
    const p = pTwo(t, df);
    const reject = t < lower || t > upper;
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y], x.map((v, i) => [i + 1, v, y[i]]));
    const xr = T.cols[ctx.x].range, yr = T.cols[ctx.y].range;
    const L = "F", A = "I";
    S.header(`${L}${top}`, "Question").header(`${A}${top}`, "Your answer");
    S.label(`${L}${top + 1}`, "alpha").given(`${A}${top + 1}`, alpha);
    const rB = top + 2, rSE = top + 3, rT = top + 4, rDf = top + 5, rLo = top + 6, rHi = top + 7, rP = top + 8, rD = top + 9;
    put(S, `${L}${rB}`, { label: "slope β₁", cell: `${A}${rB}`, answer: b1, formula: `=SLOPE(${yr},${xr})`, explain: "SLOPE(Y range, X range)." });
    put(S, `${L}${rSE}`, {
      label: "standard error of the slope", cell: `${A}${rSE}`, answer: se1, formula: `=STEYX(${yr},${xr})/SQRT(DEVSQ(${xr}))`,
      explain: "The slope's standard error = (standard error of the estimate) ÷ √Σ(x − x̄)², where STEYX(y, x) is the standard error of the estimate. It is the Standard Error next to the X coefficient in the Toolpak report.",
      traps: [{ value: o.s, why: "That is the standard error of the estimate S, not of the slope." }, { value: o.s / Math.sqrt(n), why: "Divided by √n: the slope's standard error divides by √DEVSQ(X)." }],
    });
    put(S, `${L}${rT}`, {
      label: "test statistic t", cell: `${A}${rT}`, answer: t, formula: `=${A}${rB}/${A}${rSE}`,
      explain: "t = (β₁ − 0) ÷ (its standard error): the null hypothesis says the true slope is 0. It is the Toolpak's t Stat for X.",
    });
    put(S, `${L}${rDf}`, {
      label: "degrees of freedom", cell: `${A}${rDf}`, answer: df, tol: 0, formula: `=COUNT(${xr})-2`,
      explain: "The slope's t statistic follows a t-distribution with n − 2 degrees of freedom (two estimated numbers: intercept and slope).",
      traps: [{ value: n - 1, why: "n − 1 is for a one-sample test of a mean; regression uses n − 2." }],
    });
    put(S, `${L}${rLo}`, {
      label: "lower critical value", cell: `${A}${rLo}`, answer: lower, formula: `=T.INV(${A}${top + 1}/2,${A}${rDf})`,
      explain: "Two tails: lower critical value = T.INV(α/2, n − 2).",
      traps: [{ value: tinv(alpha, df), why: "Used α instead of α/2: the test has two tails." }],
    });
    put(S, `${L}${rHi}`, {
      label: "upper critical value", cell: `${A}${rHi}`, answer: upper, formula: `=T.INV(1-${A}${top + 1}/2,${A}${rDf})`,
      explain: "Two tails: upper critical value = T.INV(1 − α/2, n − 2), as in the Spring 2026 Final solution.",
      traps: [{ value: tinv(1 - alpha, df), why: "Used 1 − α instead of 1 − α/2: the test has two tails." }, { value: tinv(1 - alpha / 2, n - 1), why: "Used n − 1 degrees of freedom." }],
    });
    put(S, `${L}${rP}`, {
      label: "p-value", cell: `${A}${rP}`, answer: p, format: "prob", formula: pFormula(`${A}${rT}`, `${A}${rDf}`, t),
      explain: t < 0 ? "t is negative, so p = 2 × T.DIST(t, n − 2, TRUE). It matches the Toolpak's P-value for X." : "t is positive, so p = 2 × (1 − T.DIST(t, n − 2, TRUE)), as in the Spring 2026 Final solution. It matches the Toolpak's P-value for X.",
      traps: [{ value: p / 2, why: "Forgot to double: the test is two-tailed." }, { value: 2 - p, why: "Used the wrong tail for the sign of t." }],
    });
    put(S, `${L}${rD}`, {
      label: "decision (R or DR)", cell: `${A}${rD}`, answer: decide(reject), options: DECISIONS,
      formula: `=IF(OR(${A}${rT}<${A}${rLo},${A}${rT}>${A}${rHi}),"R","DR")`,
      explain: reject
        ? "t lies in a rejection tail (and p < α): reject H₀. The data show a linear relationship between X and Y."
        : "t lies between the critical values (and p ≥ α): don't reject H₀. The data do not show a linear relationship.",
    });
    return {
      tab: "Slope test by hand", title: "Is there a linear relationship?",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (X) and ${ctx.y} (Y), in B${top}:D${T.last}.`,
        `Test the null hypothesis that there is no linear relationship between ${ctx.xs.toLowerCase()} and ${ctx.ys.toLowerCase()} (H₀: true slope = 0) at the significance in ${A}${top + 1}, by critical values and by the p-value.`,
        "Use formulas that point at the data; one-tail functions only (T.DIST, T.INV). Write R or DR.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        `Run the Toolpak: ${regSettings(withHeader("D", top, T.last), withHeader("C", top, T.last))}. Self-check: the X row's Standard Error, t Stat and P-value match your standard error, t and p-value.`,
      ],
    };
  },
};

// ---------- Q: the Spring 2026 Final Q41 layout, from a Toolpak report ----------
const reportTest: BlockMaker = {
  key: "l22.reporttest",
  title: "The slope test from a Toolpak report (Spring 2026 Final Q41)",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = int(rng, 15, 30);
    const alpha = pick(rng, ALPHAS);
    const want = rng() < 0.5;
    const { x, y } = simpleData(rng, ctx, n, targetT(rng, want, alpha, n - 2));
    const o = ols([x], y);
    const t = o.t[1], df = n - 2;
    const lower = tinv(alpha / 2, df), upper = tinv(1 - alpha / 2, df);
    const reject = t < lower || t > upper;
    const p = pTwo(t, df);
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y], x.map((v, i) => [i + 1, v, y[i]]));
    const xr = T.cols[ctx.x].range, yr = T.cols[ctx.y].range;
    const R = writeReport(S, "F", top, [ctx.x], o);
    const q = Math.max(T.last, R.bottom) + 2;
    const A = "H";
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    S.label(`B${q + 1}`, "alpha").given(`${A}${q + 1}`, alpha);
    const rDf = q + 2, rT = q + 3, rLo = q + 4, rHi = q + 5, rD = q + 6, rP = q + 7, rSE = q + 8;
    put(S, `B${rDf}`, {
      label: "degrees of freedom", cell: `${A}${rDf}`, answer: df, tol: 0, formula: `=${R.obs}-2`,
      explain: "n − 2 (Observations − 2); it is also the Residual df in the ANOVA table.",
      traps: [{ value: n - 1, why: "n − 1 is the Total df; the slope test uses n − 2." }],
    });
    put(S, `B${rT}`, {
      label: "test statistic", cell: `${A}${rT}`, answer: t, formula: `=${R.coef[1]}/${R.seC[1]}`,
      explain: "Coefficient of X ÷ its Standard Error, exactly as the Spring 2026 Final solution (=L40/M40). It equals the report's t Stat.",
      traps: [{ value: o.t[0], why: "Used the Intercept row; the test is about the slope (the X row)." }],
    });
    put(S, `B${rLo}`, {
      label: "lower critical value", cell: `${A}${rLo}`, answer: lower, formula: `=T.INV(${A}${q + 1}/2,${A}${rDf})`,
      explain: "T.INV(α/2, n − 2).", traps: [{ value: tinv(alpha, df), why: "Used α instead of α/2." }],
    });
    put(S, `B${rHi}`, {
      label: "upper critical value", cell: `${A}${rHi}`, answer: upper, formula: `=T.INV(1-${A}${q + 1}/2,${A}${rDf})`,
      explain: "T.INV(1 − α/2, n − 2), as in the Spring 2026 Final solution (=T.INV(1-D32/2,D33)).",
      traps: [{ value: tinv(1 - alpha, df), why: "Used 1 − α instead of 1 − α/2." }],
    });
    put(S, `B${rD}`, {
      label: "decision (R or DR)", cell: `${A}${rD}`, answer: decide(reject), options: DECISIONS,
      formula: `=IF(OR(${A}${rT}<${A}${rLo},${A}${rT}>${A}${rHi}),"R","DR")`,
      explain: reject ? "The test statistic is in a rejection tail: R. The data are linearly related." : "The test statistic is between the critical values: DR. No evidence of a linear relationship.",
    });
    put(S, `B${rP}`, {
      label: "p-value (check against the report)", cell: `${A}${rP}`, answer: p, format: "prob", formula: pFormula(`${A}${rT}`, `${A}${rDf}`, t),
      explain: `${t < 0 ? "Negative t: 2 × T.DIST(t, df, TRUE)." : "Positive t: 2 × (1 − T.DIST(t, df, TRUE))."} It matches the P-value in the X row, and in simple regression also Significance F.`,
      traps: [{ value: p / 2, why: "Forgot to double: two tails." }],
    });
    put(S, `B${rSE}`, {
      label: "standard error of the slope from the raw data (check)", cell: `${A}${rSE}`, answer: o.se[1], formula: `=STEYX(${yr},${xr})/SQRT(DEVSQ(${xr}))`,
      explain: "STEYX ÷ √DEVSQ(x): the same number as the report's Standard Error for X.",
    });
    return {
      tab: "Critical value slope test", title: "Slope test from the Regression report",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (X) and ${ctx.y} (Y), in B${top}:D${T.last}. The Toolpak's Regression report is in F${top}:L${R.bottom}.`,
        `We test a null hypothesis which claims there is no linear relationship between ${ctx.xs.toLowerCase()} and ${ctx.ys.toLowerCase()}. For the significance in ${A}${q + 1}, decide whether to reject (R) or not reject (DR) by performing a critical value test.`,
        "Use the report's cells (coefficient and standard error) and one-tail T functions.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [`Produce the report yourself: ${regSettings(withHeader("D", top, T.last), withHeader("C", top, T.last))}. Self-check: it matches the one in the sheet.`],
    };
  },
};

// ---------- Q: does the model fit? LINE checks with residual charts ----------
type Scenario = "good" | "curved" | "funnel";
function diagnose(x: number[], y: number[]) {
  const o = ols([x], y);
  const mx = meanOf(x);
  const tq = ols([x, x.map((v) => (v - mx) ** 2)], y).t[2];
  const idx = x.map((_, i) => i).sort((a, b) => x[a] - x[b]);
  const third = Math.floor(x.length / 3);
  const rms = (ids: number[]) => Math.sqrt(ids.reduce((s, i) => s + o.resid[i] ** 2, 0) / ids.length);
  const ratio = rms(idx.slice(-third)) / rms(idx.slice(0, third));
  return { o, tq, ratio };
}
function lineData(rng: Rng, ctx: SCtx, n: number, sc: Scenario): { x: number[]; y: number[] } {
  for (let k = 0; k < 400; k++) {
    let x: number[], y: number[];
    if (sc === "good") ({ x, y } = simpleData(rng, ctx, n, 6 + 4 * rng()));
    else {
      x = ctx.gen(rng, n);
      if (new Set(x).size < 4) continue;
      const sigma = ctx.sigma * (0.8 + 0.45 * rng());
      const b0 = ctx.b0 * (0.85 + 0.3 * rng());
      const b1 = (ctx.sign * 6 * sigma) / Math.sqrt(devsq(x));
      const mx = meanOf(x), half = (Math.max(...x) - Math.min(...x)) / 2;
      if (sc === "curved") {
        const c = ((rng() < 0.5 ? -1 : 1) * (3.5 + 2 * rng()) * sigma) / (half * half);
        const e = noise(rng, [x], sigma);
        y = x.map((v, i) => round(b0 + b1 * v + c * (v - mx) ** 2 + e[i], ctx.yd));
      } else {
        const lo = Math.min(...x);
        const w = x.map((v) => 0.15 + (1.85 * (v - lo)) / (2 * half));
        y = x.map((v, i) => round(b0 + b1 * v + 1.6 * sigma * w[i] * gauss(rng), ctx.yd));
      }
    }
    if (!plausible(ctx, y)) continue;
    const d = diagnose(x, y);
    const aq = Math.abs(d.tq);
    if (sc === "good" && aq < 1 && d.ratio > 0.75 && d.ratio < 1.33) return { x, y };
    if (sc === "curved" && aq > 6 && d.ratio > 0.5 && d.ratio < 2) return { x, y };
    if (sc === "funnel" && aq < 2 && d.ratio > 3) return { x, y };
  }
  throw new Error(`lineData: could not make a clear ${sc} data set`);
}
const PATTERNS = ["None", "Linearity", "Equal variances"];
const lineCheck: BlockMaker = {
  key: "l22.linecheck",
  title: "Checking the LINE assumptions with residual charts",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = 30;
    const sc = pick(rng, ["good", "curved", "funnel"] as const);
    const { x, y } = lineData(rng, ctx, n, sc);
    const o = ols([x], y);
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y], x.map((v, i) => [i + 1, v, y[i]]));
    const xr = T.cols[ctx.x].range, yr = T.cols[ctx.y].range;
    const L = "F", A = "J";
    S.header(`${L}${top}`, "Question").header(`${A}${top}`, "Your answer");
    const rB0 = top + 1, rB1 = top + 2, rR2 = top + 3, rE1 = top + 4, rPat = top + 6, rOk = top + 7;
    put(S, `${L}${rB0}`, { label: "y-intercept", cell: `${A}${rB0}`, answer: o.b[0], formula: `=INTERCEPT(${yr},${xr})`, explain: "INTERCEPT(Y range, X range)." });
    put(S, `${L}${rB1}`, { label: "slope", cell: `${A}${rB1}`, answer: o.b[1], formula: `=SLOPE(${yr},${xr})`, explain: "SLOPE(Y range, X range)." });
    put(S, `${L}${rR2}`, { label: "R²", cell: `${A}${rR2}`, answer: o.r2, format: "prob", formula: `=RSQ(${yr},${xr})`, explain: "RSQ(Y range, X range). A high R² does not by itself mean the linear model is appropriate: look at the residuals." });
    put(S, `${L}${rE1}`, {
      label: "residual of observation 1", cell: `${A}${rE1}`, answer: o.resid[0], formula: `=D${T.first}-(${A}${rB0}+${A}${rB1}*C${T.first})`,
      explain: "Residual = observed − predicted = y − (β₀ + β₁x).", traps: [{ value: -o.resid[0], why: "Did predicted − observed." }],
    });
    const pat = sc === "good" ? "None" : sc === "curved" ? "Linearity" : "Equal variances";
    put(S, `${L}${rPat}`, {
      label: `Which assumption does the predictor-residual chart most clearly call into question? (${PATTERNS.join(" / ")})`, cell: `${A}${rPat}`,
      answer: pat, options: PATTERNS, formula: lit(pat),
      explain: sc === "good"
        ? "The residuals scatter randomly around 0 with about the same spread for every X: no curve and no funnel, so the chart supports linearity and equal variances."
        : sc === "curved"
          ? "The residuals follow a curve (one sign at both ends, the other in the middle): the relationship is not a straight line, so linearity fails."
          : "The spread of the residuals grows as X grows (a funnel shape): the residuals do not all have the same variance, so equal variances fails.",
    });
    put(S, `${L}${rOk}`, {
      label: "Is a simple linear regression model appropriate for these data? (Yes / No)", cell: `${A}${rOk}`, answer: sc === "good" ? "Yes" : "No", options: ["Yes", "No"],
      formula: lit(sc === "good" ? "Yes" : "No"),
      explain: sc === "good"
        ? "Yes: the scatter shows a straight-line pattern and the residuals look like random noise with constant spread."
        : `No: ${sc === "curved" ? "the points bend away from the line, so a straight line misdescribes the relationship" : "the scatter fans out, so predictions are much less reliable for large X than for small X"}, whatever R² says.`,
    });
    return {
      tab: "LINE assumptions", title: "Does the linear model fit?",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (X) and ${ctx.y} (Y), in B${top}:D${T.last}.`,
        `Fit the line of best fit, then make a Prediction and a Residual column in L${top}:M${T.last} (to the right of the answers) and draw the predictor-residual chart (X horizontal, residual vertical).`,
        "Use the charts to judge the LINE assumptions and whether a simple linear model is appropriate.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        "Scatter chart of Y against X with a linear trendline, both axes titled with their units. Self-check: for a curved data set the points bend away from the line at the ends or in the middle.",
        "Predictor-residual chart (scatter of residuals against X). Self-check: random scatter about 0 supports equal variances; a funnel (spread growing with X) does not; a curve means linearity fails.",
        "Histogram of the residuals with the Toolpak: type a column of bins from the MIN to the MAX residual, then Data > Data Analysis > Histogram with Input Range = the residual column, Bin Range = your bins, Labels unticked, Chart Output ticked, Output options = New Worksheet Ply. Self-check: roughly bell-shaped and centred at 0 supports normality.",
        "Ordered-residuals chart: the residuals plotted in observation order (Obs on the horizontal axis). Self-check: no runs or trend over the order supports independence.",
        "Write one or two sentences for each chart saying whether it supports the assumption and why, as the Fall 2025 Final asked.",
      ],
    };
  },
};


// ---------- Q: his college-data analysis, on a new data set ----------
const PERF = ["Above the model", "Below the model"];
const caseStudy: BlockMaker = {
  key: "l22.case",
  title: "A full analysis from the Toolpak report (the college data)",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = int(rng, 20, 30);
    const alpha = pick(rng, [0.01, 0.05]);
    const want = rng() < 0.6;
    const { x, y } = simpleData(rng, ctx, n, targetT(rng, want, alpha, n - 2));
    const o = ols([x], y);
    const [b0, b1] = o.b;
    const reject = o.p[1] < alpha;
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y], x.map((v, i) => [i + 1, v, y[i]]));
    const R = writeReport(S, "F", top, [ctx.x], o);
    const q = Math.max(T.last, R.bottom) + 2;
    const A = "H";
    const k = int(rng, 1, n);
    const x0 = pickX0(rng, x, ctx.xd);
    const yLo = Math.min(...o.fitted), yHi = Math.max(...o.fitted);
    const y0 = round(yLo + (yHi - yLo) * (0.25 + 0.5 * rng()), ctx.yd);
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    S.label(`B${q + 1}`, "alpha").given(`${A}${q + 1}`, alpha);
    S.label(`B${q + 2}`, "Observation to look at").given(`${A}${q + 2}`, k);
    S.label(`B${q + 3}`, `${ctx.xs} to predict at`).given(`${A}${q + 3}`, x0);
    S.label(`B${q + 4}`, `A ${ctx.ys.toLowerCase()} to work back from`).given(`${A}${q + 4}`, y0);
    const xk = `C${T.first + k - 1}`, yk = `D${T.first + k - 1}`;
    const rRes = q + 6, rPerf = q + 7, rR2 = q + 8, rSE = q + 9, rP = q + 10, rInv = q + 11, rPv = q + 12, rD = q + 13;
    const res = o.resid[k - 1];
    put(S, `B${rRes}`, {
      label: `Residual of observation ${k}`, cell: `${A}${rRes}`, answer: res, formula: `=${yk}-(${R.coef[0]}+${R.coef[1]}*${xk})`,
      explain: "True value minus the model's prediction, using the Toolpak's Intercept (β₀) and x coefficient (β₁), like Babson's residual in his notes.",
      traps: [{ value: -res, why: "Did prediction − true value." }],
    });
    put(S, `B${rPerf}`, {
      label: `Is observation ${k} above or below what the model predicts?`, cell: `${A}${rPerf}`, answer: PERF[res > 0 ? 0 : 1], options: PERF,
      formula: `=IF(${A}${rRes}>0,"${PERF[0]}","${PERF[1]}")`,
      explain: res > 0 ? "A positive residual: the actual value is above what the model predicts (like Babson's large positive residual for earnings)." : "A negative residual: the actual value is below what the model predicts.",
    });
    put(S, `B${rR2}`, {
      label: "R² = SSR/SST (from the ANOVA table)", cell: `${A}${rR2}`, answer: o.r2, format: "prob", formula: `=${R.ssR}/${R.ssT}`,
      explain: `The fraction of total variation explained by the model: here ${Math.round(o.r2 * 100)}%${o.r2 < 0.5 ? ", only a small part (he called 43% BAD for the colleges)" : ""}.`,
      traps: [{ value: o.sse / o.sst, why: "SSE/SST is the unexplained fraction." }, { value: o.multR, why: "Multiple R is not R²." }],
    });
    put(S, `B${rSE}`, {
      label: "Standard error √(SSE/(n − 2))", cell: `${A}${rSE}`, answer: o.s, formula: `=SQRT(${R.ssE}/(${R.obs}-2))`,
      explain: `On average, the model's prediction is about ${fmt(round(o.s, 2))} away from the actual ${ctx.ys.toLowerCase()} (his: 'on average the model's prediction is $13k away from the actual earnings').`,
      traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1, not n − 2." }],
    });
    put(S, `B${rP}`, {
      label: `Predicted ${ctx.ys.toLowerCase()} at the ${ctx.xs.toLowerCase()} given`, cell: `${A}${rP}`, answer: b0 + b1 * x0, formula: `=${R.coef[0]}+${R.coef[1]}*${A}${q + 3}`,
      explain: "ŷ = β₀ + β₁x (his (d): =L41+L40*80000).",
    });
    put(S, `B${rInv}`, {
      label: `The ${ctx.xs.toLowerCase()} the model gives for the ${ctx.ys.toLowerCase()} given`, cell: `${A}${rInv}`, answer: (y0 - b0) / b1, formula: `=(${A}${q + 4}-${R.coef[0]})/${R.coef[1]}`,
      explain: "Solve y = β₀ + β₁x for x: x = (y − β₀)/β₁ (his (e): =(75000-L41)/L40).",
      traps: [{ value: b0 + b1 * y0, why: "Plugged y in as if it were x." }, { value: (y0 + b0) / b1, why: "Added β₀ instead of subtracting it." }],
    });
    put(S, `B${rPv}`, {
      label: "p-value of the slope test (H₀: true slope = 0)", cell: `${A}${rPv}`, answer: o.p[1], format: "prob", formula: `=${R.pC[1]}`,
      explain: "The Toolpak's P-value in the x row tests exactly H₀: true slope = 0.",
      traps: [{ value: o.p[0], why: "That is the Intercept row; the test is about the slope." }],
    });
    put(S, `B${rD}`, {
      label: "Decision (R or DR)", cell: `${A}${rD}`, answer: decide(reject), options: DECISIONS, formula: `=IF(${A}${rPv}<${A}${q + 1},"R","DR")`,
      explain: reject
        ? `p < α: reject. There is statistical evidence that ${ctx.ys.toLowerCase()} depends, in some way, on ${ctx.xs.toLowerCase()}.`
        : `p ≥ α: don't reject. ${ctx.xs} may have no explanatory power for ${ctx.ys.toLowerCase()}: knowing x tells you nothing about y.`,
    });
    return {
      tab: "Full analysis", title: "A full regression analysis",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (x) and ${ctx.y} (y), in B${top}:D${T.last}. The Toolpak's Regression report is in F${top}:L${R.bottom}.`,
        "Work through it like his college data: one observation's residual, R² and the standard error, a prediction and a prediction worked backwards, and the test of H₀: true slope = 0.",
        "Use the report's cells. Formulas only, no rounding; write R or DR.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        `Make the scatter chart with a line of best fit (both axes titled with units) and produce the report yourself: ${regSettings(withHeader("D", top, T.last), withHeader("C", top, T.last), "tick Residuals")}. Self-check: it matches the report in the sheet.`,
        "Write one sentence each interpreting R² and the standard error in the context, as he did.",
      ],
    };
  },
};

// =====================================================================================================


// ---------- Q: a confidence interval for the slope (final syllabus point 5) ----------
const LEVELS = [0.9, 0.99, 0.8];
const slopeCI: BlockMaker = {
  key: "l22.slopeci",
  title: "A confidence interval for the slope",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = int(rng, 15, 30), df = n - 2;
    const level = pick(rng, LEVELS);
    const tc = tinv(1 - (1 - level) / 2, df);
    // Keep the interval clearly on one side of 0, or clearly across it, so "does it contain 0?" is never a coin toss.
    let x: number[] = [], y: number[] = [], o = ols([[0, 1, 2]], [0, 1, 3]);
    const across = rng() < 0.4;
    for (let tries = 0; tries < 200; tries++) {
      const d = simpleData(rng, ctx, n, across ? 0.15 + 0.5 * tc * rng() : tc * 1.4 + 3 * rng());
      if (!plausible(ctx, d.y)) continue;
      x = d.x; y = d.y; o = ols([x], y);
      if (Math.abs(Math.abs(o.t[1]) - tc) > 0.3) break;
    }
    const b1 = o.b[1], se1 = o.se[1];
    const lo = b1 - tc * se1, hi = b1 + tc * se1;
    const has0 = lo <= 0 && 0 <= hi;
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y], x.map((v, i) => [i + 1, v, y[i]]));
    const R = writeReport(S, "F", top, [ctx.x], o);
    // The report's Lower 95% / Upper 95% for X sit four and five columns right of its coefficient.
    const rowX = Number(R.coef[1].replace(/^[A-Z]+/, ""));
    const lo95 = `K${rowX}`, hi95 = `L${rowX}`;
    const q = Math.max(T.last, R.bottom) + 2;
    const A = "H";
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    S.label(`B${q + 1}`, "confidence level").given(`${A}${q + 1}`, level, true);
    const r95l = q + 2, r95h = q + 3, rDf = q + 4, rT = q + 5, rLo = q + 6, rHi = q + 7, rIn = q + 8, rDec = q + 9;
    const pct = Math.round(level * 100), alpha = round(1 - level, 2);
    put(S, `B${r95l}`, { label: "Lower 95% limit for the slope (from the report)", cell: `${A}${r95l}`, answer: o.lo[1], formula: `=${lo95}`,
      explain: "The X row's Lower 95%: the Toolpak always prints the 95% interval for each coefficient.",
      traps: [{ value: o.lo[0], why: "That's the Intercept row; the slope is the X row." }] });
    put(S, `B${r95h}`, { label: "Upper 95% limit for the slope (from the report)", cell: `${A}${r95h}`, answer: o.hi[1], formula: `=${hi95}`,
      explain: "The X row's Upper 95%.", traps: [{ value: o.hi[0], why: "That's the Intercept row; the slope is the X row." }] });
    put(S, `B${rDf}`, { label: "degrees of freedom", cell: `${A}${rDf}`, answer: df, tol: 0, formula: `=${R.obs}-2`,
      explain: "n − 2, the Residual df.", traps: [{ value: n - 1, why: "n − 1 is the Total df; a simple regression's slope has n − 2." }] });
    put(S, `B${rT}`, { label: `t value for a ${pct}% interval`, cell: `${A}${rT}`, answer: tc, formula: `=T.INV(1-(1-${A}${q + 1})/2,${A}${rDf})`,
      explain: `T.INV(1 − α/2, n − 2) with α = 1 − ${level} = ${alpha}: like T_α/2 in a confidence interval for a mean.`,
      traps: [{ value: tinv(level, df), why: `Used T.INV(${level}, df): a two-sided interval puts α/2 in each tail.` }, { value: tinv(0.975, df), why: "That's the 95% value; this interval is " + pct + "%." }] });
    put(S, `B${rLo}`, { label: `Lower ${pct}% limit for the slope`, cell: `${A}${rLo}`, answer: lo, formula: `=${R.coef[1]}-${A}${rT}*${R.seC[1]}`,
      explain: `slope − t × standard error of the slope. Or re-run the Toolpak with Confidence Level ${pct}%: it prints Lower ${pct}.0%.`,
      traps: [{ value: o.lo[1], why: "That's the 95% limit; the question asks for " + pct + "%." }] });
    put(S, `B${rHi}`, { label: `Upper ${pct}% limit for the slope`, cell: `${A}${rHi}`, answer: hi, formula: `=${R.coef[1]}+${A}${rT}*${R.seC[1]}`,
      explain: "slope + t × standard error of the slope.", traps: [{ value: o.hi[1], why: "That's the 95% limit; the question asks for " + pct + "%." }] });
    put(S, `B${rIn}`, { label: `Is 0 inside the ${pct}% interval? (Yes / No)`, cell: `${A}${rIn}`, answer: has0 ? "Yes" : "No", options: ["Yes", "No"],
      formula: `=IF(AND(${A}${rLo}<=0,${A}${rHi}>=0),"Yes","No")`,
      explain: has0 ? "The interval runs from below 0 to above 0, so a slope of 0 is plausible." : `The whole interval is ${lo > 0 ? "above" : "below"} 0.` });
    put(S, `B${rDec}`, { label: `So, the slope test at α = ${alpha} (R or DR)`, cell: `${A}${rDec}`, answer: decide(!has0), options: DECISIONS,
      formula: `=IF(${A}${rIn}="No","R","DR")`,
      explain: has0 ? `0 is inside the ${pct}% interval, so H₀: slope = 0 is not rejected at α = ${alpha} (the report's p-value is ${round(o.p[1], 4)} > ${alpha}).`
        : `0 is outside the ${pct}% interval, so H₀: slope = 0 is rejected at α = ${alpha} (the report's p-value is ${round(o.p[1], 4)} < ${alpha}).` });
    return {
      tab: "Slope interval", title: "A confidence interval for the slope",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (X) and ${ctx.y} (Y), in B${top}:D${T.last}. The Toolpak's Regression report is in F${top}:L${R.bottom}.`,
        `Read the 95% confidence interval for the slope from the report, then construct a ${pct}% confidence interval for the slope.`,
        "Finally, use the interval to decide the slope test (H₀: true slope = 0) at the matching significance.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [`In Excel the Toolpak gives any level directly: Data > Data Analysis > Regression with Input Y Range = ${withHeader("D", top, T.last)}, Input X Range = ${withHeader("C", top, T.last)} (both with their header cells), tick Labels, tick Confidence Level and type ${pct}, Output options = New Worksheet Ply. Self-check: its Lower ${pct}.0% and Upper ${pct}.0% columns match yours, and its Lower 95% and Upper 95% match the report in the sheet.`],
    };
  },
};

export const LESSON_22: Lesson = {
  n: 22,
  title: "A full regression analysis: the college data",
  unit: 3,
  week: "Week 15 · Mon 7 Dec · Regression analysis and residual analysis",
  sources: ["Lesson 22, notes completed.xlsx (Sheet1: college tuition and earnings, tasks (a)–(g))", "College_data.xlsx", "S26_Final, solutions.xlsx (Regression: the critical-value slope test)"],
  summary: "A full simple regression analysis, as he did it on 3,409 US colleges: choose x and y, run the Toolpak, read off and interpret SST, SSE, SSR, R² and the standard error, predict forwards and backwards, and test whether there is a relationship at all (H₀: true slope = 0). The test is only safe if the residuals pass the LINE checks on three charts.",
  defs: [
    { term: "Choosing x and y", text: "Tuition fee (out of state) is the independent variable x and median earnings ten years after graduation the dependent variable y: we use tuition to predict earnings. Plot a scatter chart with a line of best fit.", source: "Lesson 22, notes › Sheet1 J6 (a)" },
    { term: "A residual, interpreted", text: "Use the line of best fit to compute a prediction and residual column. Babson's residual is 61,038, which is large and positive: Babson graduates are hugely outperforming the model.", source: "Lesson 22, notes › Sheet1 I38:I44, L43" },
    { term: "SST, SSE and SSR in the Toolpak", text: "SST is the total variation (ANOVA Total SS); SSE the variation from errors away from the trendline (residuals; Residual SS); SSR the explainable variation from the regression model (Regression SS).", source: "Lesson 22, notes › Sheet1 J67:L69" },
    { term: "R² interpreted", text: "R² = 0.43 for the colleges: only 43% of total variation is explained by the model (BAD).", source: "Lesson 22, notes › Sheet1 J70:L70" },
    { term: "Standard error interpreted", text: "Standard error = 12,597: on average, the model's prediction is $13k away from the actual earnings.", source: "Lesson 22, notes › Sheet1 J71:L71" },
    { term: "Predicting forwards", text: "Prediction for earnings if tuition is x = 80,000: =L41+L40*80000 = 92,465 (y-intercept + slope × x).", source: "Lesson 22, notes › Sheet1 I73, M73" },
    { term: "Predicting backwards", text: "If the earnings are y = 75,000 then we can solve for x to find the predicted tuition: x = (y − β₀)/β₁, =(75000-L41)/L40 = 54,271.", source: "Lesson 22, notes › Sheet1 I75, P75" },
    { term: "The slope test's null hypothesis", text: "H₀: true slope = 0. This means changes in x do not result in changes in y: knowing x tells you nothing about y. Said differently, the null hypothesis claims the tuition has no explanatory power to explain the earnings.", source: "Lesson 22, notes › Sheet1 I77:I79" },
    { term: "Deciding from the Toolpak", text: "From the Toolpak the p-value (x row) is vanishingly small (indistinguishable from zero), so we REJECT the hypothesis. Interpretation: there is OVERWHELMING statistical evidence to suggest that earnings depend, in some way, on tuition.", source: "Lesson 22, notes › Sheet1 I79:I82, M63" },
    { term: "The test statistic by hand", text: "t = coefficient ÷ its standard error (x row), on n − 2 degrees of freedom; critical values ±T.INV(1 − α/2, n − 2). Last spring's final asked for it as a critical value test (=L40/M40, =T.INV(1-D32/2,D33)).", source: "S26 Final, solutions › Regression C32:D38" },
    { term: "Confidence interval for the slope", text: "The Toolpak prints a 95% confidence interval for each coefficient (Lower 95%, Upper 95%, the X row for the slope). For another level, tick Confidence Level in the Regression dialog, or compute slope ± T.INV(1 − α/2, n − 2) × the slope's standard error. If 0 is outside the interval, reject H₀: slope = 0 at α = 1 − level.", source: "Final exam syllabus point 5 (Toolpak confidence intervals for the slope); the Toolpak's own output" },
    { term: "Residual analysis", text: "In order to safely apply the hypothesis test we must analyze the residuals: a (x, residual) chart, an ordered residual chart and a histogram of residuals, with an interpretation for each.", source: "Lesson 22, notes › Sheet1 I84:I86" },
    { term: "Ordered residuals: independence", text: "No pattern at all in the ordered residuals strongly suggests the residuals are independent. This satisfies the independence assumption.", source: "Lesson 22, notes › Sheet1 I104:I105" },
    { term: "The (x, residual) chart: linearity and equal variances", text: "Residuals centred around zero support the linearity assumption that the residuals are zero on average. For each x, the spread of the residuals should be roughly the same; for the colleges it grows for large tuition values, which gives weak evidence for equal variances and a possibility that the assumption is violated.", source: "Lesson 22, notes › Sheet1 I121:I125" },
    { term: "Histogram of residuals: normality", text: "Bin the residuals (from MIN to MAX in even steps) and make a Toolpak histogram: a roughly bell shape centred at zero supports normality.", source: "Lesson 22, notes › Sheet1 S87:V130 (bins and frequencies)" },
  ],
  examples: [
    {
      title: "Tuition and earnings for 3,409 US colleges",
      setup: "The data show the out-of-state tuition fee and the median earnings ten years after graduation of thousands of US colleges. Run the regression and answer (b)–(f).",
      table: { head: ["", "Coefficients", "Standard Error", "t Stat", "P-value"], rows: [["Intercept", 38161.50, 365.86, 104.31, "0"], ["TUITIONFEE_OUT", 0.678773, 0.013263, 51.18, "0"]] },
      steps: [
        { say: "Toolpak: Input Y Range = MD_EARN_WNE_P10 (earnings), Input X Range = TUITIONFEE_OUT; R Square 0.4346, Standard Error 12,596.9, Observations 3,409." },
        { say: "prediction column F2, filled down", formula: "=$L$41+$L$40*E2" },
        { say: "Babson's residual (row 968)", formula: "=G968", result: "61,038: hugely outperforming the model" },
        { say: "SST, SSE, SSR from the ANOVA table", formula: "=K59, =K58, =K57", result: "9.562E+11, 5.406E+11, 4.156E+11" },
        { say: "R²: only 43% of the variation explained (BAD)", formula: "=J50", result: "0.4346" },
        { say: "earnings predicted for tuition of 80,000", formula: "=L41+L40*80000", result: "92,465" },
        { say: "tuition for predicted earnings of 75,000", formula: "=(75000-L41)/L40", result: "54,271" },
        { say: "H₀: true slope = 0; the p-value is vanishingly small, so reject at 1%", result: "R" },
        { say: "Residual charts: ordered residuals show no pattern (independence holds); residuals centred on zero (linearity) but more spread for tuition above about 60k (equal variances doubtful)." },
      ],
      takeaway: "Report, interpret, predict both ways, test the slope, then check the residuals before trusting the test.",
      source: "Lesson 22, notes › Sheet1 I38:L125",
    },
    {
      title: "Property prices: the critical value test (last spring's final, Q41)",
      setup: "Test the null hypothesis that there is no linear relationship between bedrooms and price (20 properties) at α = 0.01 by a critical value test. The report has the Bedrooms coefficient in L40 and its standard error in M40.",
      steps: [
        { say: "degrees of freedom = n − 2", result: "18" },
        { say: "test statistic", formula: "=L40/M40", result: "3.2253" },
        { say: "upper critical value (the lower is its negative)", formula: "=T.INV(1-D32/2,D33)", result: "2.8784" },
        { say: "3.2253 > 2.8784: in the rejection tail", result: "R" },
      ],
      takeaway: "t = coefficient ÷ standard error on n − 2 df; two tails, so α/2.",
      source: "S26 Final, solutions › Regression C32:D38",
    },
  ],
  quiz: [
    { q: "For the college data, which is the dependent variable y?", options: ["Median earnings ten years after graduation", "Out-of-state tuition fee", "The state", "The college's name"], answer: 0, why: "We use tuition (x) to predict earnings (y)." },
    { q: "Babson's residual is +61,038. What does that mean?", options: ["Babson graduates earn far more than the model predicts", "Babson's tuition is 61,038", "The model overestimates Babson", "Babson should be removed from the data"], answer: 0, why: "Residual = true − predicted: large and positive means hugely outperforming the model." },
    { q: "In the Toolpak's ANOVA table, which row is SSE?", options: ["Residual", "Regression", "Total", "Intercept"], answer: 0, why: "SSE: variation from errors away from the trendline (residuals)." },
    { q: "With β₀ in L41 and β₁ in L40, which formula gives the tuition for predicted earnings of 75,000?", options: ["=(75000-L41)/L40", "=L41+L40*75000", "=(75000+L41)/L40", "=75000/L40"], answer: 0, why: "Solve 75000 = β₀ + β₁x for x." },
    { q: "What does H₀: true slope = 0 claim?", options: ["Knowing x tells you nothing about y", "y is always 0", "The line goes through the origin", "The residuals add to 0"], answer: 0, why: "Changes in x do not result in changes in y: x has no explanatory power." },
    { q: "The Toolpak's p-value for the slope is 0.0000 and α = 1%. Decision and meaning?", options: ["R: overwhelming evidence that y depends on x", "DR: no relationship", "R: the slope is exactly 0", "DR: the p-value is too small to use"], answer: 0, why: "p < α, reject H₀: y depends, in some way, on x." },
    { q: "Why analyze the residuals before trusting the slope test?", options: ["The test is only safe if the LINE assumptions hold", "To make R² bigger", "To find the y-intercept", "Because the Toolpak can't compute p-values"], answer: 0, why: "His (g): in order to safely apply the hypothesis test we must analyze the residuals." },
    { q: "The ordered residual chart shows no pattern at all. Which assumption does that support?", options: ["Independence", "Normality", "Equal variances", "None of them"], answer: 0, why: "No pattern in the ordered residuals strongly suggests they are independent." },
    { q: "In the (x, residual) chart the residuals spread out more for large x. Which assumption is in doubt?", options: ["Equal variances", "Independence", "Linearity", "Normality"], answer: 0, why: "His colleges: more spread for large tuition values is weak evidence for equal variances." },
    { q: "The Toolpak's Lower 95% and Upper 95% for the slope are 0.12 and 0.85. What does that tell you?", options: ["Reject H₀: slope = 0 at α = 0.05", "Don't reject H₀: slope = 0 at α = 0.05", "The slope is 0.12", "R² is between 0.12 and 0.85"], answer: 0, why: "0 is outside the 95% interval, so a slope of 0 isn't plausible at the 5% level." },
    { q: "How do you get a 90% interval for the slope from the Toolpak?", options: ["Tick Confidence Level and type 90 in the Regression dialog", "Multiply the 95% limits by 0.9", "Use the Intercept row", "It can only give 95%"], answer: 0, why: "The Regression dialog's Confidence Level box adds Lower/Upper columns at that level. By hand: slope ± T.INV(0.95, n − 2) × standard error." },
    { q: "A simple regression has 20 observations. Degrees of freedom for the slope's t statistic?", options: ["18", "19", "20", "2"], answer: 0, why: "n − 2." },
  ],
  excel: [
    { fn: "Toolpak Regression", use: "Data > Data Analysis > Regression: Input Y Range = the response, Input X Range = the predictor, tick Labels and Residuals." },
    { fn: "Prediction and inverse prediction", use: "=L41+L40*80000 (y from x); =(75000-L41)/L40 (x from y)." },
    { fn: "Slope test", use: "From the report: the x row's P-value; R if it is below α. By hand: =L40/M40 against ±T.INV(1-α/2, n-2); p-value =2*(1-T.DIST(t,n-2,TRUE)) for t > 0." },
    { fn: "MAX / MIN for bins", use: "=MAX(G2:G3410) and =MIN(G2:G3410) of the residuals, then evenly spaced bins from below the minimum to above the maximum." },
    { fn: "Toolpak Histogram", use: "Data Analysis > Histogram with the residuals as input and your bins: the histogram of residuals for normality." },
    { fn: "Confidence Level (Toolpak Regression)", use: "Tick Confidence Level and type e.g. 90 to get Lower/Upper 90% for each coefficient beside the 95% ones. By hand: =slope-T.INV(1-α/2,n-2)*SE and =slope+T.INV(1-α/2,n-2)*SE." },
    { fn: "Residual charts", use: "(x, residual) scatter: x across, residual up. Ordered residual chart: observation number across, residual up." },
  ],
  watch: [
    "Last spring's final Q41 [4 points]: the no-linear-relationship test at α = 0.01 as a critical value test: alpha, df = n − 2, test statistic (=L40/M40), lower and upper critical values, R or DR.",
    "The Fall 2025 final asked for the ordered-residuals chart, the residual histogram and the predictor-residual chart, with a written judgement of each assumption 'in good English'.",
    "Common slips: testing the Intercept row instead of the x row; n − 1 instead of n − 2; α instead of α/2 for the critical values; plugging y in as x when predicting backwards; trusting the test without the residual charts.",
  ],
  makers: [caseStudy, slopeTest, reportTest, lineCheck, slopeCI],
};
