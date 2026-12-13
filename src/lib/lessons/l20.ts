// Lesson 20: Introduction to regression (Week 14, Mon 30 Nov). Built from "Lesson 20, notes completed"
// (sheets Two-samples, Regression, Squared sums, Quartet, LINE): predictor and response, the line
// y = β₀ + β₁x, predictions ŷᵢ, residuals, the penalty score SSE and the least squares line.
// The Quartet and LINE sheets are blank in this file; he worked them in Lesson 21, so they live there.
import { Sheet, int, pick, round, TOP, type BlockMaker, type Block } from "./kit.ts";
import type { Lesson } from "./types.ts";
import { ols, put, lit, simpleData, pickX0, devsq, meanOf, correl, SIMPLE, UNITS } from "./regkit.ts";

// ---------- Q: which variable is which, the line of best fit and a prediction ----------
const fit: BlockMaker = {
  key: "l20.fit",
  title: "Predictor and response, the line of best fit and a prediction",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = int(rng, 10, 16);
    const { x, y } = simpleData(rng, ctx, n, 2.5 + 6 * rng());
    const yFirst = rng() < 0.5;
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, yFirst ? ["Obs", ctx.y, ctx.x] : ["Obs", ctx.x, ctx.y], x.map((v, i) => (yFirst ? [i + 1, y[i], v] : [i + 1, v, y[i]])));
    const xr = T.cols[ctx.x].range, yr = T.cols[ctx.y].range;
    const o = ols([x], y);
    const [b0, b1] = o.b;
    const r = correl(x, y);
    const swapSlope = r * Math.sqrt(devsq(x) / devsq(y)); // SLOPE with the ranges swapped regresses X on Y
    const swapInt = meanOf(x) - swapSlope * meanOf(y);
    const x0 = pickX0(rng, x, ctx.xd);
    const L = "F", A = "I";
    S.header(`${L}${top}`, "Question").header(`${A}${top}`, "Your answer");
    const rY = top + 1, rX = top + 2, rB0 = top + 3, rB1 = top + 4, rDir = top + 5, rX0 = top + 7, rP = top + 8;
    put(S, `${L}${rY}`, {
      label: `The response (dependent variable y): ${ctx.xs} or ${ctx.ys}?`, cell: `${A}${rY}`, answer: ctx.ys, options: [ctx.xs, ctx.ys], formula: lit(ctx.ys),
      explain: `${ctx.ys} depends on ${ctx.xs.toLowerCase()}, not the other way round, so ${ctx.ys} is the response y (vertical axis).`,
    });
    put(S, `${L}${rX}`, {
      label: `The predictor (independent variable x): ${ctx.xs} or ${ctx.ys}?`, cell: `${A}${rX}`, answer: ctx.xs, options: [ctx.xs, ctx.ys], formula: lit(ctx.xs),
      explain: `${ctx.xs} is what we use to predict, so it is the predictor x (horizontal axis). The column order on the sheet means nothing.`,
    });
    put(S, `${L}${rB0}`, {
      label: "y-intercept β₀ of the line of best fit", cell: `${A}${rB0}`, answer: b0, formula: `=INTERCEPT(${yr},${xr})`,
      explain: "The trendline's equation gives it; so does INTERCEPT(known_y's, known_x's), with the y column first.",
      traps: [{ value: swapInt, why: "Put the x column first: INTERCEPT wants the y values first." }],
    });
    put(S, `${L}${rB1}`, {
      label: "slope β₁ of the line of best fit", cell: `${A}${rB1}`, answer: b1, formula: `=SLOPE(${yr},${xr})`,
      explain: "SLOPE(known_y's, known_x's): how much the predicted y changes for each extra unit of x.",
      traps: [{ value: swapSlope, why: "Put the x column first: SLOPE wants the y values first." }],
    });
    put(S, `${L}${rDir}`, {
      label: "Does y tend to go Up or Down as x goes up?", cell: `${A}${rDir}`, answer: b1 > 0 ? "Up" : "Down", options: ["Up", "Down"],
      formula: `=IF(${A}${rB1}>0,"Up","Down")`,
      explain: "A positive slope means y tends to go up with x; a negative slope means it tends to go down.",
    });
    S.label(`${L}${rX0}`, `${ctx.xs} to predict at`).given(`${A}${rX0}`, x0);
    put(S, `${L}${rP}`, {
      label: `Predicted ${ctx.ys.toLowerCase()} ŷ at that ${ctx.xs.toLowerCase()}`, cell: `${A}${rP}`, answer: b0 + b1 * x0, formula: `=${A}${rB0}+${A}${rB1}*${A}${rX0}`,
      explain: "ŷ = β₀ + β₁x, the way he predicted the goals for 50 shots: =L20+L21*50 (y-intercept + slope × x).",
      traps: [{ value: b1 * x0, why: "Forgot to add the y-intercept β₀." }, { value: swapInt + swapSlope * x0, why: "Used the line with x and y swapped." }],
    });
    return {
      tab: "Predictor and response", title: "Predictor, response and the line of best fit",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}. The data are in B${top}:D${T.last}.`,
        "First decide from the context which variable is the response y (it depends on the other) and which is the predictor x. The table does not always list x first.",
        "Then find the line of best fit and use it to make a prediction. Formulas that point at the data, no rounding.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        "Make a scatter chart with the predictor x on the horizontal axis and the response y on the vertical axis. Title both axes with their units (from the column headers). Add a linear trendline and tick 'Display Equation on chart'. Self-check: the equation's numbers match your β₀ and β₁.",
      ],
    };
  },
};

// ---------- Q: the penalty score SSE of a guessed line vs the least squares line ----------
const penalty: BlockMaker = {
  key: "l20.penalty",
  title: "Predictions, residuals and the penalty score SSE",
  make(rng): Block {
    const ctx = pick(rng, SIMPLE);
    const n = 10;
    const { x, y } = simpleData(rng, ctx, n, 3 + 5 * rng());
    const o = ols([x], y);
    const [b0, b1] = o.b;
    // A guess like the one he asked for ("guess y-intercept and slope"): the best line, nudged.
    const g1 = round(b1 * (rng() < 0.5 ? 0.75 + 0.15 * rng() : 1.1 + 0.15 * rng()), 3);
    const g0 = round(meanOf(y) - g1 * meanOf(x) + (rng() < 0.5 ? -1 : 1) * (0.2 + 0.4 * rng()) * o.s, ctx.yd === 0 ? 1 : 2);
    const gPred = x.map((v) => g0 + g1 * v);
    const gRes = y.map((v, i) => v - gPred[i]);
    const gSSE = gRes.reduce((s, e) => s + e * e, 0);
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", ctx.x, ctx.y, "prediction (ŷ)", "residual (ε)"], x.map((v, i) => [i + 1, v, y[i]]));
    const xr = T.cols[ctx.x].range, yr = T.cols[ctx.y].range;
    const P = T.cols["prediction (ŷ)"].c, E = T.cols["residual (ε)"].c, X = T.cols[ctx.x].c, Y = T.cols[ctx.y].c;
    const L = "H", A = "K";
    S.header(`${L}${top}`, "Question").header(`${A}${top}`, "Your answer");
    S.label(`${L}${top + 1}`, "Guessed line: y-intercept β₀").given(`${A}${top + 1}`, g0);
    S.label(`${L}${top + 2}`, "Guessed line: slope β₁").given(`${A}${top + 2}`, g1);
    for (let i = 0; i < n; i++) {
      const r = T.first + i;
      put(S, null, {
        label: `Prediction ŷ, observation ${i + 1}`, cell: `${P}${r}`, answer: gPred[i], formula: `=$${A}$${top + 1}+$${A}$${top + 2}*${X}${r}`,
        explain: "ŷᵢ = β₀ + β₁xᵢ with the guessed numbers. Lock them with $ so the formula fills down, as in his =$L$20+$L$21*E4.",
        traps: [{ value: g1 + g0 * x[i], why: "Swapped the y-intercept and the slope." }],
      });
      put(S, null, {
        label: `Residual ε, observation ${i + 1}`, cell: `${E}${r}`, answer: gRes[i], formula: `=${Y}${r}-${P}${r}`,
        explain: "The residual is the true value minus the predicted value: yᵢ − ŷᵢ (his =D4-F4).",
        traps: [{ value: -gRes[i], why: "Did predicted − true: the residual is true − predicted." }],
      });
    }
    const er = `${E}${T.first}:${E}${T.last}`;
    const rSSE = top + 4, rB0 = top + 6, rB1 = top + 7, rBest = top + 8, rDiff = top + 9, rX0 = top + 11, rP = top + 12;
    put(S, `${L}${rSSE}`, {
      label: "Penalty score of the guessed line: SSE", cell: `${A}${rSSE}`, answer: gSSE, formula: `=SUMPRODUCT(${er},${er})`,
      explain: "SSE = Σ(yᵢ − ŷᵢ)², the squared sum of the residuals. His way: SUMPRODUCT with the residual column highlighted twice (=SUMSQ of the column gives the same).",
      traps: [{ value: gRes.reduce((s, e) => s + e, 0), why: "That is the plain sum of the residuals; SSE squares each one first." }, { value: devsq(y), why: "That is SST, the total variation of y." }],
    });
    put(S, `${L}${rB0}`, {
      label: "Least squares line: y-intercept β₀", cell: `${A}${rB0}`, answer: b0, formula: `=INTERCEPT(${yr},${xr})`,
      explain: "The line of best fit (the trendline) has the smallest SSE of all lines. INTERCEPT(y range, x range) gives its y-intercept.",
    });
    put(S, `${L}${rB1}`, {
      label: "Least squares line: slope β₁", cell: `${A}${rB1}`, answer: b1, formula: `=SLOPE(${yr},${xr})`,
      explain: "SLOPE(y range, x range): the least squares line's slope.",
    });
    S.label(`${L}${rBest}`, "SSE of the least squares line (Toolpak: ANOVA Residual SS)").given(`${A}${rBest}`, o.sse);
    put(S, `${L}${rDiff}`, {
      label: "How much bigger is the guessed line's SSE than the least squares SSE?", cell: `${A}${rDiff}`, answer: gSSE - o.sse, formula: `=${A}${rSSE}-${A}${rBest}`,
      explain: "Always zero or more: the least squares line minimizes the penalty score SSE, so any other line scores worse.",
    });
    const x0 = pickX0(rng, x, ctx.xd);
    S.label(`${L}${rX0}`, `${ctx.xs} to predict at`).given(`${A}${rX0}`, x0);
    put(S, `${L}${rP}`, {
      label: `Predicted ${ctx.ys.toLowerCase()} from the least squares line`, cell: `${A}${rP}`, answer: b0 + b1 * x0, formula: `=${A}${rB0}+${A}${rB1}*${A}${rX0}`,
      explain: "ŷ = β₀ + β₁x with the line of best fit, as in his =L20+L21*50.",
      traps: [{ value: g0 + g1 * x0, why: "Used the guessed line, not the line of best fit." }],
    });
    return {
      tab: "Penalty score SSE", title: "The penalty score SSE",
      text: [
        `${ctx.who} ${n} ${UNITS[ctx.xs]}: ${ctx.x} (x) and ${ctx.y} (y), in B${top}:D${T.last}. Someone guessed a line: the y-intercept and slope in ${A}${top + 1}:${A}${top + 2}.`,
        `Complete the prediction and residual columns (${P}${T.first}:${E}${T.last}) for the guessed line, then its penalty score SSE.`,
        `Then find the least squares line and compare its SSE (given in ${A}${rBest}) with the guessed line's. Formulas only, no rounding.`,
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        "Change the guessed y-intercept and slope a few times and watch the SSE. Self-check: it never goes below the least squares SSE, and it equals it when you type in the trendline's numbers.",
      ],
    };
  },
};

// =====================================================================================================

export const LESSON_20: Lesson = {
  n: 20,
  title: "Introduction to regression",
  unit: 3,
  week: "Week 14 · Mon 30 Nov · Introduction to regression",
  sources: ["Lesson 20, notes completed.xlsx (sheets Two-samples, Regression, Squared sums)"],
  summary: "A linear regression fits a straight line y = β₀ + β₁x through paired data so we can predict the response y from the predictor x. The line of best fit is the one with the smallest penalty score SSE, the squared sum of the residuals (true value minus predicted value).",
  defs: [
    { term: "Predictor and response", text: "Sometimes the independent variable x is referred to as a predictor and the dependent variable y as the response.", source: "Lesson 20, notes › Regression F5:F7" },
    { term: "Sample points", text: "Sample points are denoted xᵢ and yᵢ: the i-th observation's predictor and response.", source: "Lesson 20, notes › Squared sums J8" },
    { term: "A linear model: y-intercept β₀ and slope β₁", text: "A linear model is determined by the y-intercept β₀ and the slope β₁: y = β₀ + β₁x.", source: "Lesson 20, notes › Squared sums J9:K11" },
    { term: "Prediction ŷᵢ", text: "The model's prediction for y based on xᵢ is ŷᵢ (y-hat) = β₀ + β₁xᵢ. In Excel: =$L$20+$L$21*E4 with the y-intercept and slope cells locked, filled down.", source: "Lesson 20, notes › Squared sums J12:J13, F4" },
    { term: "Residual", text: "The residual is the difference between a true value and the predicted value at a given xᵢ: εᵢ = yᵢ − ŷᵢ (his =D4-F4). Positive: the point is above the line; negative: below it.", source: "Lesson 20, notes › Squared sums J15:J16, G4" },
    { term: "Penalty score SSE", text: "Big idea: create a penalty score for each line that measures how badly it fits the data. Our penalty score is the squared sum of residuals/errors (SSE): SSE = Σ(yᵢ − ŷᵢ)². His formula: =SUMPRODUCT(G4:G51,G4:G51), the residual column highlighted twice.", source: "Lesson 20, notes › Squared sums J5:J6, J23:J24, O20" },
    { term: "Line of best fit (least squares)", text: "We are looking for the line of best fit. This is the line which minimizes the penalty score SSE. This is called the least squares line of fit. Excel's linear trendline, SLOPE and INTERCEPT all give it.", source: "Lesson 20, notes › Squared sums J26:J28" },
    { term: "Predicting with the line", text: "Use the line of best fit to predict: plug x into y = β₀ + β₁x. With 50 shots: =L20+L21*50 = 5.89, about 6 goals.", source: "Lesson 20, notes › Squared sums J31:N34" },
    { term: "Paired and unpaired samples", text: "Two samples taken from different populations are UNPAIRED, and the data in each row is independent. When the results in each row are dependent (quiz 1 and quiz 2 scores of the same class), the data are PAIRED: form the pairwise differences and treat them as a single sample.", source: "Lesson 20, notes › Two-samples G4:G26 (a recap of Lesson 18)" },
  ],
  examples: [
    {
      title: "World Cup goals and shots",
      setup: "His Squared sums sheet lists 48 national teams with goals_scored (y) and shots (x). Make a scatter chart, fit the line of best fit, find the residuals and the penalty score, and predict the goals for a team with 50 shots.",
      table: { head: ["common_name", "goals_scored (y)", "shots (x)"], rows: [["Switzerland", 10, 74], ["Austria", 6, 32], ["Spain", 14, 140], ["Portugal", 8, 62], ["…", "…", "…"], ["Congo DR", 5, 41]] },
      steps: [
        { say: "Goals depend on shots, so goals_scored is the response y and shots is the predictor x. Scatter chart: shots across, goals up, with a linear trendline showing its equation." },
        { say: "y-intercept β₀ (he typed it from the trendline into L20)", formula: "=INTERCEPT(D4:D51,E4:E51)", result: "−1.2412" },
        { say: "slope β₁ (L21)", formula: "=SLOPE(D4:D51,E4:E51)", result: "0.1427" },
        { say: "prediction ŷ in F4, filled down", formula: "=$L$20+$L$21*E4", result: "9.3186 for Switzerland" },
        { say: "residual in G4, filled down: true − predicted", formula: "=D4-F4", result: "0.6814 for Switzerland (scored a little more than predicted)" },
        { say: "penalty score SSE", formula: "=SUMPRODUCT(G4:G51,G4:G51)", result: "327.4886" },
        { say: "goals predicted for 50 shots", formula: "=L20+L21*50", result: "5.8938 (6 goals rounded)" },
      ],
      takeaway: "The line of best fit is the one with the smallest SSE; predictions come from y = β₀ + β₁x.",
      source: "Lesson 20, notes › Squared sums C3:O34",
    },
    {
      title: "House prices and square feet",
      setup: "His Regression sheet gives 10 houses: House Price in $1000s (y) and Square Feet (x). Make a chart, find the line and predict the price of a 2,000 square foot house.",
      table: { head: ["House Price in $1000s (y)", "Square Feet (x)"], rows: [[245, 1400], [312, 1600], [279, 1700], [308, 1875], [199, 1100], [219, 1550], [405, 2350], [324, 2450], [319, 1425], [255, 1700]] },
      steps: [
        { say: "Price is the response y, square feet the predictor x. Axis titles with units: \"Square feet\" across, \"House price ($1000s)\" up." },
        { say: "y-intercept β₀", formula: "=INTERCEPT(C5:C14,D5:D14)", result: "98.2483" },
        { say: "slope β₁: each extra square foot adds about $110 to the predicted price", formula: "=SLOPE(C5:C14,D5:D14)", result: "0.109768" },
        { say: "prediction for 2,000 square feet", formula: "=INTERCEPT(C5:C14,D5:D14)+SLOPE(C5:C14,D5:D14)*2000", result: "317.78, about $317,800" },
      ],
      takeaway: "Price is in $1000s, so a prediction of 317.78 means $317,780.",
      source: "Lesson 20, notes › Regression C4:D14 (his task was the chart; the numbers are ours)",
    },
  ],
  quiz: [
    { q: "In his notes, what is another name for the independent variable x?", options: ["The predictor", "The response", "The residual", "The penalty"], answer: 0, why: "x is the predictor and y is the response." },
    { q: "A linear model is determined by…", options: ["the y-intercept β₀ and the slope β₁", "the mean and the standard deviation", "SSE and SST", "the first and last data points"], answer: 0, why: "y = β₀ + β₁x: two numbers fix the line." },
    { q: "Spain had 140 shots and 14 goals; the model predicts 18.74 goals. What is Spain's residual?", options: ["−4.74", "4.74", "18.74", "126"], answer: 0, why: "Residual = true − predicted = 14 − 18.74." },
    { q: "What is the penalty score SSE?", options: ["The squared sum of the residuals", "The sum of the residuals", "The sum of the squared y values", "The slope squared"], answer: 0, why: "SSE = Σ(yᵢ − ŷᵢ)², how badly a line fits the data." },
    { q: "Which formula did he use for the SSE with the residuals in G4:G51?", options: ["=SUMPRODUCT(G4:G51,G4:G51)", "=SUM(G4:G51)", "=SUMPRODUCT(G4:G51)", "=COUNT(G4:G51)^2"], answer: 0, why: "SUMPRODUCT with the residual column highlighted twice multiplies each residual by itself and adds them up. =SUM gives about 0." },
    { q: "The least squares line of fit is the line that…", options: ["minimizes the penalty score SSE", "goes through the first and last points", "has a slope of 1", "makes every residual zero"], answer: 0, why: "His definition: the line of best fit minimizes SSE." },
    { q: "With β₀ in L20 and β₁ in L21, which formula predicts the goals for 50 shots?", options: ["=L20+L21*50", "=L21+L20*50", "=L20*L21*50", "=50/L21-L20"], answer: 0, why: "ŷ = β₀ + β₁x." },
    { q: "Quiz 1 and quiz 2 scores of the same students are in two columns. How should they be treated?", options: ["As paired data: take the differences and treat them as one sample", "As two independent samples", "As a regression of quiz 1 on quiz 2", "As one sample of all the scores together"], answer: 0, why: "His Two-samples sheet: the rows are dependent, so form the pairwise differences." },
  ],
  excel: [
    { fn: "Scatter chart + trendline", use: "Select the two columns, Insert > Scatter, the predictor x across. Add axis titles with units, then right-click a point > Add Trendline > Linear, tick Display Equation on chart." },
    { fn: "SLOPE / INTERCEPT", use: "=SLOPE(y range, x range) and =INTERCEPT(y range, x range): the line of best fit. The y range always goes first." },
    { fn: "Prediction column", use: "=$L$20+$L$21*E4: y-intercept + slope × x, with the two parameter cells locked by $, filled down." },
    { fn: "Residual column", use: "=D4-F4: true value − prediction, filled down." },
    { fn: "SUMPRODUCT", use: "=SUMPRODUCT(G4:G51,G4:G51): the residual column highlighted twice gives the SSE (=SUMSQ(G4:G51) is the same number)." },
  ],
  watch: [
    "Last spring's final (Q39–Q40) asked for a scatter chart with a trendline, the y-intercept and slope, and a prediction. The table listed the response (Value) before the predictor (Bedrooms): decide from the context, not the column order.",
    "Common slips: putting x first in SLOPE/INTERCEPT; x on the vertical axis; axis titles without units; residual as predicted − true; forgetting the $ locks so the prediction column breaks when filled down; typing rounded β values (use the cells: he marks the exact value).",
  ],
  makers: [fit, penalty],
};
