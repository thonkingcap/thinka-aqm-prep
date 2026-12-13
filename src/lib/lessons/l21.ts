// Lesson 21: Squared sums, the standard error and R², and when a linear model is appropriate (Week 14, Wed 2 Dec).
// Built from "Lesson 21, notes completed" (sheets Squared sums, Quartet, LINE, MOORE): SST, SSE and SSR with his
// equations, SST = SSE + SSR, the standard error √(SSE/(n − 2)), R² = SSR/SST, Anscombe's quartet, and the Toolpak's
// residual output for the LINE assumptions (judged in Lesson 22).
import { Sheet, int, pick, round, shuffle, gauss, TOP, type BlockMaker, type Block, type Rng } from "./kit.ts";
import type { Lesson } from "./types.ts";
import { ols, writeReport, put, simpleData, pickX0, meanOf, correl, noise, regSettings, withHeader, SIMPLE, UNITS } from "./regkit.ts";

/** Data with R² inside [lo, hi). */
function dataWithR2(rng: Rng, ctx: (typeof SIMPLE)[number], n: number, lo: number, hi: number) {
  let x: number[] = [], y: number[] = [], r2 = 0;
  for (let k = 0; k < 60; k++) {
    const target = lo + 0.03 + (hi - lo - 0.06) * rng();
    ({ x, y } = simpleData(rng, ctx, n, Math.sqrt((target * (n - 2)) / (1 - target))));
    r2 = correl(x, y) ** 2;
    if (r2 > lo + 0.02 && r2 < hi - 0.02) break;
  }
  return { x, y, r2 };
}

// ---------- Q: his Squared sums task: four columns, SST = SSE + SSR, standard error, R² ----------
const sums: BlockMaker = {
  key: "l21.sums",
  title: "SST, SSE and SSR from the four columns",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = 8;
    const band = rng() < 0.5;
    const { x, y } = dataWithR2(rng, ctx, n, band ? 0.6 : 0.15, band ? 0.95 : 0.5);
    const o = ols([x], y);
    const [b0, b1] = o.b;
    const ybar = meanOf(y);
    const S = new Sheet();
    const top = TOP + 1;
    const H = ["Obs", ctx.x, ctx.y, "prediction (ŷ)", "residual (ε)", "total variation", "explainable variation"];
    const T = S.table("B", top, H, x.map((v, i) => [i + 1, v, y[i]]));
    const xr = T.cols[ctx.x].range, yr = T.cols[ctx.y].range;
    const X = T.cols[ctx.x].c, Y = T.cols[ctx.y].c, P = T.cols[H[3]].c, E = T.cols[H[4]].c, V = T.cols[H[5]].c, W = T.cols[H[6]].c;
    const L = "J", A = "M";
    S.header(`${L}${top}`, "Question").header(`${A}${top}`, "Your answer");
    const rB0 = top + 1, rB1 = top + 2, rM = top + 3;
    put(S, `${L}${rB0}`, { label: "y-intercept β₀", cell: `${A}${rB0}`, answer: b0, formula: `=INTERCEPT(${yr},${xr})`, explain: "INTERCEPT(y range, x range), the least squares line." });
    put(S, `${L}${rB1}`, { label: "slope β₁", cell: `${A}${rB1}`, answer: b1, formula: `=SLOPE(${yr},${xr})`, explain: "SLOPE(y range, x range)." });
    put(S, `${L}${rM}`, { label: "sample mean ȳ", cell: `${A}${rM}`, answer: ybar, formula: `=AVERAGE(${yr})`, explain: "ȳ, his =AVERAGE(D7:D54)." });
    for (let i = 0; i < n; i++) {
      const r = T.first + i;
      put(S, null, {
        label: `Prediction ŷ, observation ${i + 1}`, cell: `${P}${r}`, answer: o.fitted[i], formula: `=$${A}$${rB0}+$${A}$${rB1}*${X}${r}`,
        explain: "ŷᵢ = β₀ + β₁xᵢ, parameters locked with $.",
      });
      put(S, null, {
        label: `Residual, observation ${i + 1}`, cell: `${E}${r}`, answer: o.resid[i], formula: `=${Y}${r}-${P}${r}`,
        explain: "Residual (error) = yᵢ − ŷᵢ.", traps: [{ value: -o.resid[i], why: "Did ŷ − y." }],
      });
      put(S, null, {
        label: `Total variation, observation ${i + 1}`, cell: `${V}${r}`, answer: y[i] - ybar, formula: `=${Y}${r}-$${A}$${rM}`,
        explain: "Total variation = yᵢ − ȳ: how far the point is from the mean (his =D7-$L$21).", traps: [{ value: ybar - y[i], why: "Did ȳ − y." }],
      });
      put(S, null, {
        label: `Explainable variation, observation ${i + 1}`, cell: `${W}${r}`, answer: o.fitted[i] - ybar, formula: `=${P}${r}-$${A}$${rM}`,
        explain: "Explainable variation = ŷᵢ − ȳ: how far the line's prediction is from the mean (his =F7-$L$21).", traps: [{ value: y[i] - ybar, why: "Used y, not the prediction ŷ." }],
      });
    }
    const rg = (c: string) => `${c}${T.first}:${c}${T.last}`;
    const rSST = top + 5, rSSE = top + 6, rSSR = top + 7, rSum = top + 8, rSE = top + 9, rR2 = top + 10;
    put(S, `${L}${rSST}`, {
      label: "SST (squared sum of total variation)", cell: `${A}${rSST}`, answer: o.sst, formula: `=SUMSQ(${rg(V)})`,
      explain: "SST = Σ(yᵢ − ȳ)²: his =SUMSQ(H7:H54) of the total-variation column. (=DEVSQ of the y column is the same number.)",
      traps: [{ value: o.sst / (n - 1), why: "That is the variance (divided by n − 1), not the squared sum." }],
    });
    put(S, `${L}${rSSE}`, {
      label: "SSE (squared sum of errors / residuals)", cell: `${A}${rSSE}`, answer: o.sse, formula: `=SUMSQ(${rg(E)})`,
      explain: "SSE = Σ(yᵢ − ŷᵢ)², the penalty score: his =SUMSQ(G7:G54) (in Lesson 20, =SUMPRODUCT(G4:G51,G4:G51), the same).",
      traps: [{ value: o.ssr, why: "That is SSR, the explainable part." }],
    });
    put(S, `${L}${rSSR}`, {
      label: "SSR (squared sum of explainable variation)", cell: `${A}${rSSR}`, answer: o.ssr, formula: `=SUMSQ(${rg(W)})`,
      explain: "SSR = Σ(ŷᵢ − ȳ)²: his =SUMSQ(I7:I54).", traps: [{ value: o.sse, why: "That is SSE, the errors." }],
    });
    put(S, `${L}${rSum}`, {
      label: "SSE + SSR (check it equals SST)", cell: `${A}${rSum}`, answer: o.sse + o.ssr, formula: `=${A}${rSSE}+${A}${rSSR}`,
      explain: "For the least squares line SST = SSE + SSR exactly. (In his sheet it came out 1253.75 against 1253.67 only because he typed β₀ and β₁ rounded.)",
    });
    put(S, `${L}${rSE}`, {
      label: "Standard error (of the estimate)", cell: `${A}${rSE}`, answer: o.s, formula: `=SQRT(${A}${rSSE}/(COUNT(${xr})-2))`,
      explain: "Standard error = √(SSE/(n − 2)), his =SQRT(O20/(COUNT(E7:E54)-2)): how far away on average you expect a data point to be from the trend line.",
      traps: [{ value: Math.sqrt(o.sse / n), why: "Divided by n instead of n − 2." }, { value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1 instead of n − 2." }],
    });
    put(S, `${L}${rR2}`, {
      label: "R² (coefficient of determination)", cell: `${A}${rR2}`, answer: o.r2, format: "prob", formula: `=${A}${rSSR}/${A}${rSST}`,
      explain: "R² = SSR/SST, his =O19/O18: the fraction of variation explained by the linear model.",
      traps: [{ value: o.sse / o.sst, why: "SSE/SST is the unexplained fraction (1 − R²)." }],
    });
    return {
      tab: "Squared sums", title: "SST = SSE + SSR",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (x) and ${ctx.y} (y), in B${top}:D${T.last}.`,
        `Find the least squares line and ȳ, then complete the prediction, residual, total variation and explainable variation columns (${P}${T.first}:${W}${T.last}), as in his Squared sums sheet.`,
        "Use them to find SST, SSE and SSR, verify SST = SSE + SSR, then the standard error and R². Formulas only, no rounding.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [`${regSettings(withHeader(Y, top, T.last), withHeader(X, top, T.last))}. Self-check: the ANOVA SS column shows Regression = SSR, Residual = SSE, Total = SST; Standard Error and R Square match yours.`],
    };
  },
};

// ---------- Q: the same numbers read off a Toolpak report, with his interpretations ----------
const QUALITY = ["Good (close to 1)", "Bad (far from 1)"];
const report: BlockMaker = {
  key: "l21.report",
  title: "SST, SSE, SSR, the standard error and R² from the Toolpak",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = int(rng, 12, 20);
    const good = rng() < 0.5;
    const { x, y } = dataWithR2(rng, ctx, n, good ? 0.72 : 0.12, good ? 0.97 : 0.48);
    const o = ols([x], y);
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y], x.map((v, i) => [i + 1, v, y[i]]));
    const R = writeReport(S, "F", top, [ctx.x], o);
    const q = Math.max(T.last, R.bottom) + 2;
    const A = "H";
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    const rT = q + 1, rE = q + 2, rR = q + 3, rQ = q + 4, rSE = q + 5, rG = q + 6, rX0 = q + 7, rP = q + 8;
    put(S, `B${rT}`, { label: "SST (total variation)", cell: `${A}${rT}`, answer: o.sst, formula: `=${R.ssT}`, explain: "The ANOVA table's Total SS is SST (his Lesson 22: SST = K59).", traps: [{ value: o.sse, why: "That is the Residual row: SSE." }] });
    put(S, `B${rE}`, { label: "SSE (variation from errors away from the trend line)", cell: `${A}${rE}`, answer: o.sse, formula: `=${R.ssE}`, explain: "The Residual SS is SSE, the squared sum of the residuals.", traps: [{ value: o.ssr, why: "That is the Regression row: SSR." }] });
    put(S, `B${rR}`, { label: "SSR (explainable variation, from the regression model)", cell: `${A}${rR}`, answer: o.ssr, formula: `=${R.ssR}`, explain: "The Regression SS is SSR.", traps: [{ value: o.sse, why: "That is the Residual row: SSE." }] });
    put(S, `B${rQ}`, {
      label: "R² = SSR/SST", cell: `${A}${rQ}`, answer: o.r2, format: "prob", formula: `=${A}${rR}/${A}${rT}`,
      explain: "SSR ÷ SST, the same number the report prints as R Square.", traps: [{ value: o.multR, why: "Multiple R is not R² (it is its square root)." }, { value: o.sse / o.sst, why: "SSE/SST is the unexplained fraction." }],
    });
    put(S, `B${rSE}`, {
      label: "Standard error = √(SSE/(n − 2))", cell: `${A}${rSE}`, answer: o.s, formula: `=SQRT(${A}${rE}/(${R.obs}-2))`,
      explain: "√(SSE/(n − 2)) with n = Observations: the report's Standard Error. On average, a data point is about this far from the trend line, in y's units.",
      traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1 instead of n − 2." }, { value: o.se[1], why: "That is the slope's standard error from the coefficients table." }],
    });
    put(S, `B${rG}`, {
      label: `Is this a good linear model? (${QUALITY.join(" / ")})`, cell: `${A}${rG}`, answer: QUALITY[good ? 0 : 1], options: QUALITY, formula: `=IF(${A}${rQ}>0.7,"${QUALITY[0]}","${QUALITY[1]}")`,
      explain: good
        ? "R² is close to 1: most of the variation in y is explained by the linear model."
        : `Only about ${Math.round(o.r2 * 100)}% of total variation is explained by the model (BAD), as he wrote for the college data.`,
    });
    const x0 = pickX0(rng, x, ctx.xd);
    S.label(`B${rX0}`, `${ctx.xs} to predict at`).given(`${A}${rX0}`, x0);
    put(S, `B${rP}`, {
      label: `Predicted ${ctx.ys.toLowerCase()} (use the Coefficients column)`, cell: `${A}${rP}`, answer: o.b[0] + o.b[1] * x0, formula: `=${R.coef[0]}+${R.coef[1]}*${A}${rX0}`,
      explain: "The Intercept and x coefficients are β₀ and β₁: ŷ = β₀ + β₁x.", traps: [{ value: o.b[1] + o.b[0] * x0, why: "Swapped the intercept and slope." }],
    });
    return {
      tab: "Toolpak squared sums", title: "Squared sums from the Toolpak report",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (x) and ${ctx.y} (y), in B${top}:D${T.last}.`,
        `The Toolpak's Regression report for these data is in F${top}:L${R.bottom}. Answer using cells of the report.`,
        "Formulas only, no rounding.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [`Produce the report yourself: ${regSettings(withHeader(T.cols[ctx.y].c, top, T.last), withHeader(T.cols[ctx.x].c, top, T.last))}. Self-check: it matches the report in the sheet.`],
    };
  },
};

// ---------- Q: his Quartet task: same-looking statistics, four very different data sets ----------
type Kind = "conventional" | "curve" | "outlier" | "leverage";
const KIND_TEXT: Record<Kind, string> = {
  conventional: "Conventional: a linear model fits",
  curve: "Linear model is not appropriate: a curve suggests a non-linear model",
  outlier: "Influential outlier changing the trendline",
  leverage: "Loaded on a single independent value (highly leveraged point)",
};
function quartetSet(rng: Rng, kind: Kind, b0: number, b1: number): { x: number[]; y: number[] } {
  const xs = shuffle(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  if (kind === "conventional") {
    const e = noise(rng, [xs], 1.2);
    return { x: xs, y: xs.map((v, i) => round(b0 + b1 * v + e[i], 2)) };
  }
  if (kind === "curve") {
    const c = -(0.11 + 0.05 * rng());
    return { x: xs, y: xs.map((v) => round(b0 + b1 * v + c * (v - 9) ** 2 + 1.1 + 0.05 * gauss(rng), 2)) };
  }
  if (kind === "outlier") {
    const k = xs.indexOf(13);
    return { x: xs, y: xs.map((v, i) => round(b0 * 0.9 + b1 * 0.8 * v + (i === k ? 4 + 1.5 * rng() : 0.04 * gauss(rng)), 2)) };
  }
  const x = xs.map(() => 8);
  const k = int(rng, 0, 10);
  x[k] = 19;
  return { x, y: x.map((v, i) => round(i === k ? b0 + b1 * 19 + 0.3 * gauss(rng) : b0 + b1 * 8 + 1.2 * gauss(rng), 2)) };
}
const quartet: BlockMaker = {
  key: "l21.quartet",
  title: "Four data sets, one trendline (his Quartet)",
  make(rng): Block {
    const b0 = round(2 + 2 * rng(), 1), b1 = round(0.4 + 0.3 * rng(), 2);
    const kinds = shuffle(rng, ["conventional", "curve", "outlier", "leverage"] as Kind[]);
    const sets = kinds.map((k) => quartetSet(rng, k, b0, b1));
    const S = new Sheet();
    const top = TOP + 1;
    const head = sets.flatMap((_, j) => [`X${j + 1}`, `Y${j + 1}`]);
    const T = S.table("B", top, head, Array.from({ length: 11 }, (_, i) => sets.flatMap((s) => [s.x[i], s.y[i]])));
    const r0 = T.last + 2;
    S.header(`B${r0}`, "Data set").header(`C${r0}`, "y-intercept β₀").header(`D${r0}`, "slope β₁").header(`E${r0}`, "R²");
    sets.forEach((s, j) => {
      const r = r0 + 1 + j;
      const xr = T.cols[`X${j + 1}`].range, yr = T.cols[`Y${j + 1}`].range;
      const o = ols([s.x], s.y);
      S.label(`B${r}`, `Set ${j + 1}`);
      put(S, null, { label: `Set ${j + 1}: y-intercept`, cell: `C${r}`, answer: o.b[0], formula: `=INTERCEPT(${yr},${xr})`, explain: "INTERCEPT(y range, x range)." });
      put(S, null, { label: `Set ${j + 1}: slope`, cell: `D${r}`, answer: o.b[1], formula: `=SLOPE(${yr},${xr})`, explain: "SLOPE(y range, x range)." });
      put(S, null, { label: `Set ${j + 1}: R²`, cell: `E${r}`, answer: o.r2, format: "prob", formula: `=RSQ(${yr},${xr})`, explain: "RSQ(y range, x range), the R² the trendline displays." });
    });
    const OPTS = sets.map((_, j) => `Set ${j + 1}`);
    const q0 = r0 + 6;
    S.header(`B${q0}`, "Question").header(`H${q0}`, "Your answer");
    (["curve", "outlier", "leverage"] as Kind[]).forEach((k, i) => {
      const j = kinds.indexOf(k);
      put(S, `B${q0 + 1 + i}`, {
        label: `Which set shows this? ${KIND_TEXT[k]} (${OPTS.join(" / ")})`, cell: `H${q0 + 1 + i}`, answer: OPTS[j], options: OPTS, formula: `"${OPTS[j]}"`,
        explain: k === "curve" ? "The points bend: a straight line is the wrong shape however good R² looks."
          : k === "outlier" ? "All points but one lie on a near-perfect line; the one far-off point drags the trendline (and R²) away from it."
            : "Every x is the same except one: that single point alone decides the slope.",
      });
    });
    return {
      tab: "Quartet", title: "Four data sets: is a linear model appropriate?",
      text: [
        `Four samples (X1,Y1) … (X4,Y4) are in B${top}:I${T.last}.`,
        `For each, find the equation of the line of least squares and the coefficient of determination R² (cells C${r0 + 1}:E${r0 + 4}).`,
        "Then make a scatter chart with a trendline for each and say which set is which. Lines with similar numbers can describe very different data.",
      ],
      cells: S.cells, parts: S.parts,
      manual: ["Make the four scatter charts, each with a linear trendline showing its equation and R². Self-check: the trendline numbers match your cells, and you can see the curve, the outlier and the single leveraged point."],
    };
  },
};

// =====================================================================================================

export const LESSON_21: Lesson = {
  n: 21,
  title: "Squared sums, standard error and R²",
  unit: 3,
  week: "Week 14 · Wed 2 Dec · Residual analysis",
  sources: ["Lesson 21, notes completed.xlsx (sheets Squared sums, Quartet, LINE, MOORE)"],
  summary: "The total variation of y (SST) splits into the part the line explains (SSR) and the errors left over (SSE): SST = SSE + SSR. From these come the standard error √(SSE/(n − 2)), how far a point typically sits from the trend line, and R² = SSR/SST, the fraction of variation the model explains; the quartet shows why you still look at the chart.",
  defs: [
    { term: "SST, SSE and SSR", text: "The squared sum of total variation SST = Σ(Yᵢ − Ȳ)²; the squared sum of errors (residuals) SSE = Σ(Yᵢ − Ŷᵢ)²; and the squared sum of explainable variation SSR = Σ(Ŷᵢ − Ȳ)².", source: "Lesson 21, notes › Squared sums J24:J25 and the equations beside them" },
    { term: "Total and explainable variation columns", text: "Total variation is yᵢ − ȳ (his =D7-$L$21); explainable variation is ŷᵢ − ȳ (=F7-$L$21). Then SST =SUMSQ(total variation column), SSR =SUMSQ(explainable column), SSE =SUMSQ(residual column).", source: "Lesson 21, notes › Squared sums H6:I7, O18:O20" },
    { term: "SST = SSE + SSR", text: "The total variation splits into the errors and the explained part: SST = SSE + SSR. It holds exactly for the least squares line (his sheet gave 1253.75 against 1253.67 because β₀ and β₁ were typed rounded).", source: "Lesson 21, notes › Squared sums C3, Q18:S18" },
    { term: "SSE: the penalty score", text: "SSE is the penalty score measuring how bad the model is.", source: "Lesson 21, notes › Squared sums P20" },
    { term: "Standard error (of the estimate)", text: "Standard error = √(SSE/(n − 2)). His formula: =SQRT(O20/(COUNT(E7:E54)-2)).", source: "Lesson 21, notes › Squared sums K36 and its equation, O21" },
    { term: "Interpreting the standard error", text: "How far away on average you expect a data point to be from the trend line. For good linear models want this to be small.", source: "Lesson 21, notes › Squared sums K43:K44" },
    { term: "Coefficient of determination R²", text: "The coefficient of determination (also called R²) is R² = SSR/SST (his =O19/O18).", source: "Lesson 21, notes › Squared sums K47 and its equation, O22" },
    { term: "Interpreting R²", text: "The fraction of variation explained by the linear model. A good linear model will have an R² close to 1. Goals and shots: R² = 0.74, 74% of the variation explained by the model.", source: "Lesson 21, notes › Squared sums K52:K53, P22" },
    { term: "The quartet: look at the chart", text: "Four data sets with nearly the same trendline (y = 3 + 0.5x) and R² (0.67) can be: conventional; a curve, where a linear model is not appropriate and a non-linear model is suggested; an influential outlier changing the trendline; or loaded on a single independent value (a highly leveraged point).", source: "Lesson 21, notes › Quartet C3:E36" },
    { term: "Toolpak residuals for the LINE assumptions", text: "Task: use the Toolpak to create a column of residuals for each y (tick Residuals in Data Analysis > Regression) and comment on the LINE assumptions: Linearity, Independence, Normality, Equal variances.", source: "Lesson 21, notes › LINE C2 and the four SUMMARY OUTPUTs; LINE from last spring's final announcement" },
  ],
  examples: [
    {
      title: "Goals and shots: the squared sums",
      setup: "Using the World Cup data (48 teams) with his line β₀ = −1.2414, β₁ = 0.1427, complete the prediction, residual, total variation and explainable variation columns and verify SST = SSE + SSR.",
      steps: [
        { say: "ȳ, the mean number of goals (L21)", formula: "=AVERAGE(D7:D54)", result: "6.4167" },
        { say: "total variation in H7, filled down", formula: "=D7-$L$21", result: "3.5833 for Switzerland" },
        { say: "explainable variation in I7, filled down", formula: "=F7-$L$21", result: "2.9017" },
        { say: "SST", formula: "=SUMSQ(H7:H54)", result: "1253.67" },
        { say: "SSR", formula: "=SUMSQ(I7:I54)", result: "926.26" },
        { say: "SSE", formula: "=SUMSQ(G7:G54)", result: "327.49" },
        { say: "SSE + SSR", formula: "=O20+O19", result: "1253.75 (≈ SST; exact with the unrounded line)" },
        { say: "standard error", formula: "=SQRT(O20/(COUNT(E7:E54)-2))", result: "2.668: a team's goals are typically about 2.7 away from the trend line" },
        { say: "R²", formula: "=O19/O18", result: "0.7388: 74% of the variation explained by the model" },
      ],
      takeaway: "SST = SSE + SSR; R² = SSR/SST; standard error = √(SSE/(n − 2)).",
      source: "Lesson 21, notes › Squared sums D6:P22",
    },
    {
      title: "The quartet",
      setup: "For each of the four (X, Y) samples make a regression chart and find the least squares line and R².",
      table: { head: ["Set", "β₀", "β₁", "R²", "What the chart shows"], rows: [["1", 3.0001, 0.5001, 0.6665, "Conventional"], ["2", 3.0009, 0.5000, 0.6662, "A curve: not linear"], ["3", 3.0025, 0.4997, 0.6663, "An influential outlier"], ["4", 3.0017, 0.4999, 0.6667, "One leveraged point"]] },
      steps: [
        { say: "Each set: =INTERCEPT(Y,X), =SLOPE(Y,X), =RSQ(Y,X). All four give about y = 3 + 0.5x with R² ≈ 0.67." },
        { say: "Only the charts tell them apart: just the first is a conventional linear relationship." },
      ],
      takeaway: "Same line, same R², different stories: always chart the data.",
      source: "Lesson 21, notes › Quartet C6:J17, C33:E36 (numbers computed from his data)",
    },
  ],
  quiz: [
    { q: "Which squared sum measures the errors (residuals)?", options: ["SSE", "SSR", "SST", "R²"], answer: 0, why: "SSE = Σ(yᵢ − ŷᵢ)², the squared sum of errors." },
    { q: "SSR is the squared sum of…", options: ["explainable variation, Σ(ŷᵢ − ȳ)²", "residuals, Σ(yᵢ − ŷᵢ)²", "total variation, Σ(yᵢ − ȳ)²", "the x values"], answer: 0, why: "SSR is the variation the regression model explains." },
    { q: "Which identity holds for the least squares line?", options: ["SST = SSE + SSR", "SSE = SST + SSR", "SSR = SST × SSE", "SST = SSE − SSR"], answer: 0, why: "Total variation = errors + explained." },
    { q: "SSE = 327.49 with n = 48. What is the standard error?", options: ["√(327.49/46) = 2.668", "√(327.49/48) = 2.612", "327.49/46 = 7.12", "√(327.49/47) = 2.640"], answer: 0, why: "Standard error = √(SSE/(n − 2))." },
    { q: "What does a standard error of 2.67 goals mean?", options: ["On average a data point is about 2.67 goals away from the trend line", "The slope is 2.67", "2.67% of the variation is unexplained", "The model is wrong by 2.67 goals for every team"], answer: 0, why: "His interpretation: how far away on average you expect a point to be from the trend line." },
    { q: "SSR = 926.26 and SST = 1253.67. What is R²?", options: ["0.739", "0.261", "1.354", "0.354"], answer: 0, why: "R² = SSR/SST." },
    { q: "A good linear model has R²…", options: ["close to 1", "close to 0", "negative", "equal to the slope"], answer: 0, why: "R² is the fraction of variation explained: a good model explains most of it." },
    { q: "In the quartet, all four sets have nearly the same line and R². What does the second set (a smooth curve) show?", options: ["A linear model is not appropriate", "A perfect linear fit", "An influential outlier", "A highly leveraged point"], answer: 0, why: "His note: the curve suggests a non-linear model." },
    { q: "Which Excel formula gives SST from the y column directly?", options: ["=DEVSQ(y range)", "=SUMSQ(y range)", "=VAR.S(y range)", "=SUM(y range)^2"], answer: 0, why: "DEVSQ squares each distance from the mean and adds them: Σ(y − ȳ)². SUMSQ of the raw y values forgets to subtract ȳ." },
  ],
  excel: [
    { fn: "AVERAGE", use: "=AVERAGE(D7:D54) for ȳ, locked as $L$21 in the variation columns." },
    { fn: "Variation columns", use: "Total variation =D7-$L$21, explainable variation =F7-$L$21, filled down." },
    { fn: "SUMSQ", use: "=SUMSQ(column) squares and adds: SST from the total variation column, SSR from the explainable column, SSE from the residual column. =SUMPRODUCT(G,G) gives the same SSE." },
    { fn: "Standard error", use: "=SQRT(SSE/(COUNT(x range)-2)). The Toolpak prints the same as Standard Error; =STEYX(y range, x range) too." },
    { fn: "R²", use: "=SSR/SST; the same as RSQ(y range, x range), the trendline's R² and the Toolpak's R Square." },
    { fn: "Toolpak Regression with Residuals", use: "Data > Data Analysis > Regression, tick Residuals: a RESIDUAL OUTPUT of predictions and residuals for each observation. The ANOVA table: Regression SS = SSR, Residual SS = SSE, Total SS = SST." },
  ],
  watch: [
    "Last spring's announcement asked for 'the squared sums' from the Toolpak report and an interpretation of R². In class he names them SST (Total), SSE (Residual, errors) and SSR (Regression, explainable).",
    "Common slips: mixing up SSE and SSR (E for errors, R for regression); dividing by n or n − 1 instead of n − 2 for the standard error; reading Multiple R as R²; trusting a high R² without looking at the chart (the quartet).",
  ],
  makers: [sums, report, quartet],
};
