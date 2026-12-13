// Lesson 23: Multiple linear regression, and straightening a curve with logarithms (Week 15, Wed 9 Dec).
// Built from "Lesson 23, notes" (sheets College, Residual analysis, Multilinear, Exercises). The notes file was
// shared before the class filled it in: the Multilinear sheet has only the pie sales data and the Exercises sheet
// only its tasks (a)–(f). So the multiple regression definitions follow the textbook in his simple-regression
// style (sources say "Anticipated"), checked against the Fall 2025 Final's wine question; the numbers for his
// pie sales and transistor data are computed here (numpy and the site's engine agree).
//
// The engine has no LINEST, so each multiple-regression tab computes the regression in TypeScript (regkit.ts)
// and puts a Toolpak-style SUMMARY OUTPUT in the sheet; students run the Toolpak themselves to confirm it.
import { Sheet, int, pick, round, gauss, TOP, decide, DECISIONS, type BlockMaker, type Block, type Rng } from "./kit.ts";
import type { Lesson } from "./types.ts";
import { ols, writeReport, put, lit, fmt, noise, meanOf, pTwo, tinv, regSettings, type Ols } from "./regkit.ts";

const ALPHAS = [0.01, 0.05, 0.1];
const pFormula = (tCell: string, dfCell: string, t: number) =>
  t < 0 ? `=2*T.DIST(${tCell},${dfCell},TRUE)` : `=2*(1-T.DIST(${tCell},${dfCell},TRUE))`;

type XV = { name: string; short: string; gen: (rng: Rng, n: number) => number[]; sign: 1 | -1 };
type MCtx = { who: string; unit: string; y: string; ys: string; ymean: number; sigma: number; yd: number; xs: XV[] };
const U = (lo: number, hi: number, d: number) => (rng: Rng, n: number) => Array.from({ length: n }, () => round(lo + (hi - lo) * rng(), d));
const I = (lo: number, hi: number) => (rng: Rng, n: number) => Array.from({ length: n }, () => int(rng, lo, hi));

const MULTI: MCtx[] = [
  {
    who: "An estate agent records the sale price of", unit: "houses", y: "Price ($000)", ys: "Price", ymean: 420, sigma: 30, yd: 1, xs: [
      { name: "Size (00 sq ft)", short: "Size", gen: U(10, 40, 1), sign: 1 },
      { name: "Age (years)", short: "Age", gen: I(0, 60), sign: -1 },
      { name: "Distance (miles)", short: "Distance", gen: U(1, 25, 1), sign: -1 },
    ],
  },
  {
    who: "A retailer records the weekly sales of", unit: "stores", y: "Sales ($000)", ys: "Sales", ymean: 120, sigma: 8, yd: 1, xs: [
      { name: "TV ads ($000)", short: "TV", gen: U(0, 20, 1), sign: 1 },
      { name: "Online ads ($000)", short: "Online", gen: U(0, 15, 1), sign: 1 },
      { name: "Price ($)", short: "Price", gen: U(8, 14, 2), sign: -1 },
    ],
  },
  {
    who: "An HR team records the salary of", unit: "employees", y: "Salary ($000)", ys: "Salary", ymean: 75, sigma: 6, yd: 1, xs: [
      { name: "Experience (years)", short: "Experience", gen: I(0, 25), sign: 1 },
      { name: "Education (years)", short: "Education", gen: I(12, 20), sign: 1 },
      { name: "Hours per week", short: "Hours", gen: I(30, 60), sign: 1 },
    ],
  },
  {
    who: "A tutor records the exam score of", unit: "students", y: "Score", ys: "Score", ymean: 68, sigma: 5, yd: 0, xs: [
      { name: "Hours studied", short: "Studied", gen: U(0, 20, 1), sign: 1 },
      { name: "Hours slept", short: "Slept", gen: U(4, 9, 1), sign: 1 },
      { name: "Hours worked", short: "Worked", gen: U(0, 20, 1), sign: -1 },
    ],
  },
  {
    who: "A courier records the delivery time of", unit: "deliveries", y: "Time (min)", ys: "Time", ymean: 45, sigma: 3, yd: 1, xs: [
      { name: "Distance (miles)", short: "Distance", gen: U(1, 15, 1), sign: 1 },
      { name: "Items", short: "Items", gen: I(1, 12), sign: 1 },
      { name: "Traffic index", short: "Traffic", gen: U(1, 10, 1), sign: 1 },
    ],
  },
];

/**
 * Data whose fitted coefficients have (before y is rounded) exactly the t statistics asked for: |t| between 4 and 8
 * for a significant variable, between 0.05 and 1.45 (p > 0.15 for the sizes used) for one that is not.
 */
function multiData(rng: Rng, xs: number[][], ymean: number, sigma0: number, yd: number, signif: boolean[], signs: (1 | -1)[]): number[] {
  const n = xs[0].length;
  const sigma = sigma0 * (0.8 + 0.45 * rng());
  const e = noise(rng, xs, sigma);
  const inv = ols(xs, e).inv;
  const beta = xs.map((_, j) => {
    const t = signif[j] ? 4 + 4 * rng() : 0.05 + 1.4 * rng();
    const s = signif[j] ? signs[j] : rng() < 0.5 ? -1 : 1;
    return s * t * sigma * Math.sqrt(inv[j + 1][j + 1]);
  });
  const b0 = ymean - beta.reduce((s, b, j) => s + b * meanOf(xs[j]), 0);
  return Array.from({ length: n }, (_, i) => round(b0 + beta.reduce((s, b, j) => s + b * xs[j][i], 0) + e[i], yd));
}
/** Which of k variables are significant: always at least one of each kind. */
function roles(rng: Rng, k: number): boolean[] {
  const nIns = k > 2 && rng() < 0.3 ? 2 : 1;
  const out = Array(k).fill(true) as boolean[];
  const ids = Array.from({ length: k }, (_, i) => ({ i, r: rng() })).sort((a, b) => a.r - b.r);
  for (let j = 0; j < nIns; j++) out[ids[j].i] = false;
  return out;
}
function multiSet(rng: Rng, ctx: MCtx, n: number) {
  const X = ctx.xs.map((v) => v.gen(rng, n));
  const sig = roles(rng, X.length);
  const y = multiData(rng, X, ctx.ymean, ctx.sigma, ctx.yd, sig, ctx.xs.map((v) => v.sign));
  return { X, y, o: ols(X, y) };
}
/** The most decimal places among a column's values (so a new case looks like the data). */
const decs = (c: number[]) => Math.max(...c.map((v) => String(v).split(".")[1]?.length ?? 0));
/** Data columns Obs | Y | X1 | X2 | X3 from (B, top), X columns side by side as the Toolpak needs. */
function dataTable(S: Sheet, top: number, ctx: MCtx, X: number[][], y: number[]) {
  const T = S.table("B", top, ["Obs", ctx.y, ...ctx.xs.map((v) => v.name)], y.map((v, i) => [i + 1, v, ...X.map((c) => c[i])]));
  const yc = T.cols[ctx.y].c, x1 = T.cols[ctx.xs[0].name].c, xk = T.cols[ctx.xs[ctx.xs.length - 1].name].c;
  // yH / xH: the Toolpak's input ranges with their header row (Labels ticked).
  return { T, yr: T.cols[ctx.y].range, xr: `${x1}${T.first}:${xk}${T.last}`, yH: `${yc}${top}:${yc}${T.last}`, xH: `${x1}${top}:${xk}${T.last}` };
}

// ---------- Q: predictions, interpretation, R², adjusted R², F ----------
const predict: BlockMaker = {
  key: "l23.predict",
  title: "Multiple regression report: predictions, adjusted R² and the F test",
  make(rng): Block {
    const ctx = pick(rng, MULTI);
    const n = int(rng, 20, 30);
    const { X, y, o } = multiSet(rng, ctx, n);
    const k = X.length;
    const S = new Sheet();
    const top = TOP + 1;
    const { T, yH, xH } = dataTable(S, top, ctx, X, y);
    const R = writeReport(S, "H", top, ctx.xs.map((v) => v.name), o);
    const q = Math.max(T.last, R.bottom) + 2;
    const A = "J";
    const alpha = pick(rng, ALPHAS);
    const v = X.map((c) => round(Math.min(...c) + (Math.max(...c) - Math.min(...c)) * (0.25 + 0.5 * rng()), decs(c)));
    const jx = int(rng, 0, k - 1);
    const delta = pick(rng, [2, 3, 5, 10]);
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    ctx.xs.forEach((xv, j) => S.label(`B${q + 1 + j}`, `New case: ${xv.name}`).given(`${A}${q + 1 + j}`, v[j]));
    const rD = q + 1 + k, rAl = rD + 1;
    S.label(`B${rD}`, `Increase in ${ctx.xs[jx].name} (others unchanged)`).given(`${A}${rD}`, delta);
    S.label(`B${rAl}`, "alpha").given(`${A}${rAl}`, alpha);
    const rP = rAl + 1, rC = rAl + 2, rQ = rAl + 3, rAdj = rAl + 4, rF = rAl + 5, rDec = rAl + 6;
    const pred = o.b[0] + o.b.slice(1).reduce((s, b, j) => s + b * v[j], 0);
    put(S, `B${rP}`, {
      label: `Predicted ${ctx.ys.toLowerCase()} for the new case`, cell: `${A}${rP}`, answer: pred,
      formula: `=${R.coef[0]}+${ctx.xs.map((_, j) => `${R.coef[j + 1]}*${A}${q + 1 + j}`).join("+")}`,
      explain: "ŷ = β₀ + β₁x₁ + β₂x₂ + β₃x₃: plug every X of the new case into the fitted equation, as the Fall 2025 Final asked for the wine.",
      traps: [{ value: pred - o.b[0], why: "Forgot the intercept." }, ...ctx.xs.map((_, j) => ({ value: pred - o.b[j + 1] * v[j], why: `Left out the ${ctx.xs[j].short} term.` }))],
    });
    put(S, `B${rC}`, {
      label: `Change in predicted ${ctx.ys.toLowerCase()} for that increase in ${ctx.xs[jx].short}`, cell: `${A}${rC}`, answer: delta * o.b[jx + 1],
      formula: `=${A}${rD}*${R.coef[jx + 1]}`,
      explain: `The coefficient of ${ctx.xs[jx].short} is the change in predicted Y for one more unit of it, holding the other X variables fixed; for ${delta} units multiply by ${delta}.`,
      traps: [{ value: delta * o.t[jx + 1], why: "Used the t Stat, not the coefficient." }],
    });
    put(S, `B${rQ}`, {
      label: "R² from the ANOVA table", cell: `${A}${rQ}`, answer: o.r2, format: "prob", formula: `=${R.ssR}/${R.ssT}`,
      explain: "R² = Regression SS ÷ Total SS: the share of the variation in Y explained by all the X variables together.",
      traps: [{ value: o.multR, why: "Multiple R is √R², not R²." }],
    });
    put(S, `B${rAdj}`, {
      label: "Adjusted R² from R² (check against the report)", cell: `${A}${rAdj}`, answer: o.adj, format: "prob",
      formula: `=1-(1-${R.r2})*(${R.obs}-1)/(${R.obs}-${k}-1)`,
      explain: `Adjusted R² = 1 − (1 − R²)(n − 1)/(n − k − 1) with k = ${k} X variables. It penalises extra variables, so it is a little below R².`,
      traps: [{ value: 1 - ((1 - o.r2) * (n - 1)) / (n - 2), why: "Used n − 2 (simple regression); with k X variables it is n − k − 1." }],
    });
    put(S, `B${rF}`, {
      label: "F statistic = Regression MS ÷ Residual MS", cell: `${A}${rF}`, answer: o.F, formula: `=${R.msR}/${R.msE}`,
      explain: "MS = SS ÷ df; F = MS Regression ÷ MS Residual, with k and n − k − 1 degrees of freedom.",
      traps: [{ value: o.ssr / o.sse, why: "Divided the SS, not the MS (each SS must be divided by its df)." }],
    });
    const rej = o.sigF < alpha;
    put(S, `B${rDec}`, {
      label: "Overall F test: H₀ all slopes are 0 (R or DR)", cell: `${A}${rDec}`, answer: decide(rej), options: DECISIONS,
      formula: `=IF(${R.sigF}<${A}${rAl},"R","DR")`,
      explain: rej
        ? "Significance F is the p-value of the overall test; it is below α, so reject: at least one X variable helps predict Y."
        : "Significance F is not below α: don't reject; the X variables together do not significantly predict Y.",
    });
    return {
      tab: "Multiple regression report", title: "Reading a multiple regression report",
      text: [
        `${ctx.who} ${n} ${ctx.unit} with ${k} possible explanatory variables, in B${top}:${T.cols[ctx.xs[k - 1].name].c}${T.last}.`,
        `The Toolpak's Regression report (Input Y Range = ${yH}, Input X Range = ${xH}, both with their headers and Labels ticked) is in H${top}:N${R.bottom}.`,
        "Answer with formulas that point at the report's cells. Do not round.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        `Run it yourself: ${regSettings(yH, xH)}. The Input X Range takes all ${k} X columns at once, so they must sit side by side. Self-check: your output matches the report in the sheet.`,
      ],
    };
  },
};

// ---------- Q: which variables matter? t Stat, P-value, dropping one ----------
const signif: BlockMaker = {
  key: "l23.signif",
  title: "Significance of each variable and dropping the weakest",
  make(rng): Block {
    const ctx = pick(rng, MULTI);
    const n = int(rng, 20, 30);
    const { X, y, o } = multiSet(rng, ctx, n);
    const k = X.length, df = n - k - 1;
    const alpha = pick(rng, ALPHAS);
    const S = new Sheet();
    const top = TOP + 1;
    const { T, yr, yH, xH } = dataTable(S, top, ctx, X, y);
    const R = writeReport(S, "H", top, ctx.xs.map((v) => v.name), o);
    // The variable to drop first: the largest P-value, when it is above alpha.
    let jd = 0;
    for (let j = 1; j < k; j++) if (o.p[j + 1] > o.p[jd + 1]) jd = j;
    const red: Ols = ols(X.filter((_, j) => j !== jd), y);
    const rr = R.bottom + 2;
    S.header(`H${rr}`, "Regression Statistics after dropping the variable with the largest P-value");
    S.label(`H${rr + 1}`, "R Square").given(`I${rr + 1}`, red.r2);
    S.label(`H${rr + 2}`, "Adjusted R Square").given(`I${rr + 2}`, red.adj);
    const q = Math.max(T.last, rr + 2) + 2;
    const A = "J";
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    S.label(`B${q + 1}`, "alpha").given(`${A}${q + 1}`, alpha);
    const rDf = q + 2;
    put(S, `B${rDf}`, {
      label: "degrees of freedom for the coefficient t tests", cell: `${A}${rDf}`, answer: df, tol: 0, formula: `=COUNT(${yr})-${k}-1`,
      explain: `n − k − 1 = ${n} − ${k} − 1: the Residual df in the ANOVA table.`,
      traps: [{ value: n - 2, why: "n − 2 is for simple regression (one X)." }, { value: n - 1, why: "n − 1 is the Total df." }],
    });
    let r = rDf + 1;
    ctx.xs.forEach((xv, j) => {
      const t = o.t[j + 1], p = o.p[j + 1];
      const rt = r++, rp = r++, rd = r++;
      put(S, `B${rt}`, {
        label: `t Stat for ${xv.name}`, cell: `${A}${rt}`, answer: t, formula: `=${R.coef[j + 1]}/${R.seC[j + 1]}`,
        explain: "t = coefficient ÷ its standard error (H₀: this variable's true coefficient is 0, holding the others fixed).",
      });
      put(S, `B${rp}`, {
        label: `P-value for ${xv.name}`, cell: `${A}${rp}`, answer: p, format: "prob", formula: pFormula(`${A}${rt}`, `${A}${rDf}`, t),
        explain: `${t < 0 ? "t < 0: 2 × T.DIST(t, n − k − 1, TRUE)." : "t > 0: 2 × (1 − T.DIST(t, n − k − 1, TRUE))."} It matches the report's P-value.`,
        traps: [{ value: pTwo(t, n - 2), why: "Used n − 2 degrees of freedom; with k X variables use n − k − 1." }, { value: p / 2, why: "Forgot to double: the test is two-tailed." }],
      });
      put(S, `B${rd}`, {
        label: `Is ${xv.short} significant? H₀: its coefficient is 0 (R or DR)`, cell: `${A}${rd}`, answer: decide(p < alpha), options: DECISIONS,
        formula: `=IF(${A}${rp}<${A}${q + 1},"R","DR")`,
        explain: p < alpha ? `p < α: R. ${xv.short} helps predict ${ctx.ys} even after allowing for the other variables.` : `p ≥ α: DR. Once the other variables are in the model, ${xv.short} adds nothing significant.`,
      });
    });
    const rDrop = r, rChg = r + 1, rWhich = r + 2;
    const shorts = ctx.xs.map((v) => v.short);
    put(S, `B${rDrop}`, {
      label: `Which variable would you drop first? (${shorts.join(" / ")})`, cell: `${A}${rDrop}`, answer: shorts[jd], options: shorts, formula: lit(shorts[jd]),
      explain: `Drop the variable with the largest P-value above α (here ${ctx.xs[jd].short}, p = ${fmt(round(o.p[jd + 1], 4))}), then re-run the regression without it and check again.`,
    });
    put(S, `B${rChg}`, {
      label: "Change in R² from dropping it (after − before)", cell: `${A}${rChg}`, answer: red.r2 - o.r2, formula: `=I${rr + 1}-${R.r2}`, tol: 1e-5,
      explain: "R² can only go down (or stay the same) when a variable is removed: fewer variables never explain more. That is why adjusted R² is used to compare models.",
    });
    const better = red.adj > o.adj ? "Reduced" : "Full";
    put(S, `B${rWhich}`, {
      label: "Which model has the higher adjusted R²? (Full / Reduced)", cell: `${A}${rWhich}`, answer: better, options: ["Full", "Reduced"],
      formula: `=IF(I${rr + 2}>${R.adj},"Reduced","Full")`,
      explain: better === "Reduced"
        ? "Adjusted R² went up after dropping the variable: it was not pulling its weight."
        : "Adjusted R² went down slightly (the dropped variable's |t| was above 1), even though it was not significant: the simpler model is still usually preferred.",
    });
    return {
      tab: "Which x variables matter", title: "Which variables matter?",
      text: [
        `${ctx.who} ${n} ${ctx.unit}, with ${k} possible explanatory variables, in B${top}:${T.cols[ctx.xs[k - 1].name].c}${T.last}. The Toolpak's Regression report is in H${top}:N${R.bottom}.`,
        `Test each coefficient at the significance in ${A}${q + 1} (one-tail T functions, the sign of t picks the formula), then decide which variable to drop first.`,
        "Write R or DR. Formulas that point at the report, no rounding.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        `Run the Toolpak: ${regSettings(yH, xH)} (the Input X Range is all the X columns at once). Self-check: it matches the report in the sheet.`,
        "In a copy of the sheet, delete the column of the variable you chose to drop and re-run the Regression with the same settings on the remaining X columns (still side by side). Self-check: R Square and Adjusted R Square match the second block in the sheet.",
      ],
    };
  },
};

// ---------- Q: a dummy variable (Fall 2025 Final, Regression sheet) ----------
type DCtx = { who: string; unit: string; cats: [string, string]; y: string; ys: string; x: string; xs: string; gen: (rng: Rng, n: number) => number[]; xd: number; sign: 1 | -1; ymean: number; sigma: number; yd: number };
const DUMMY: DCtx[] = [
  { who: "A wine shop rates the quality of", unit: "wines", cats: ["White", "Red"], y: "Quality (Y)", ys: "quality", x: "Alcohol % (X1)", xs: "alcohol %", gen: U(8.5, 14, 1), xd: 1, sign: 1, ymean: 5.8, sigma: 0.7, yd: 0 },
  { who: "A store records the spend of", unit: "customers", cats: ["Online", "In-store"], y: "Spend ($) (Y)", ys: "spend", x: "Browsing (min) (X1)", xs: "browsing time", gen: U(2, 40, 1), xd: 0, sign: 1, ymean: 60, sigma: 7, yd: 2 },
  { who: "A dealer records the price of", unit: "used cars", cats: ["Automatic", "Manual"], y: "Price ($) (Y)", ys: "price", x: "Mileage (000) (X1)", xs: "mileage", gen: U(10, 120, 1), xd: 0, sign: -1, ymean: 15000, sigma: 1300, yd: 0 },
  { who: "A letting agent records the monthly rent of", unit: "flats", cats: ["Urban", "Rural"], y: "Rent ($) (Y)", ys: "rent", x: "Size (sq ft) (X1)", xs: "size", gen: I(400, 1500), xd: 0, sign: 1, ymean: 1500, sigma: 110, yd: 0 },
];
const dummy: BlockMaker = {
  key: "l23.dummy",
  title: "A dummy variable for a category (Fall 2025 Final)",
  make(rng): Block {
    const ctx = pick(rng, DUMMY);
    const n = int(rng, 16, 22);
    const [cA, cB] = ctx.cats;
    let types: string[] = [];
    do types = Array.from({ length: n }, () => (rng() < 0.5 ? cA : cB)); while (types.filter((t) => t === cA).length < 5 || types.filter((t) => t === cB).length < 5);
    const d = types.map((t) => (t === cA ? 1 : 0));
    const x1 = ctx.gen(rng, n);
    const dSig = rng() < 0.5;
    const y = multiData(rng, [x1, d], ctx.ymean, ctx.sigma, ctx.yd, [true, dSig], [ctx.sign, rng() < 0.5 ? -1 : 1]);
    const o = ols([x1, d], y);
    const alpha = pick(rng, ALPHAS);
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, ["Obs", "Type", ctx.y, ctx.x, "Dummy (X2)"], types.map((t, i) => [i + 1, t, y[i], x1[i]]));
    const R = writeReport(S, "H", top, [ctx.x, "Dummy (X2)"], o);
    for (let i = 0; i < n; i++) {
      const r = T.first + i;
      put(S, null, {
        label: `Dummy, observation ${i + 1}`, cell: `F${r}`, answer: d[i], tol: 0, formula: `=IF(C${r}="${cA}",1,0)`,
        explain: `The dummy records the category as a number: 1 for ${cA}, 0 for ${cB}.`,
        traps: [{ value: 1 - d[i], why: `Coded it the other way round: the question says 1 for ${cA}.` }],
      });
    }
    const q = Math.max(T.last, R.bottom) + 2;
    const A = "J";
    const x0 = round(Math.min(...x1) + (Math.max(...x1) - Math.min(...x1)) * (0.25 + 0.5 * rng()), ctx.xd);
    S.header(`B${q}`, "Question").header(`${A}${q}`, "Your answer");
    S.label(`B${q + 1}`, `${ctx.x.replace(" (X1)", "")} to predict at`).given(`${A}${q + 1}`, x0);
    S.label(`B${q + 2}`, "alpha").given(`${A}${q + 2}`, alpha);
    const [b0, b1, b2] = o.b;
    const rA = q + 3, rB = q + 4, rDiff = q + 5, rDec = q + 6;
    put(S, `B${rA}`, {
      label: `Predicted ${ctx.ys} for ${/^[AEIOU]/.test(cA) ? "an" : "a"} ${cA} case at that ${ctx.xs}`, cell: `${A}${rA}`, answer: b0 + b1 * x0 + b2,
      formula: `=${R.coef[0]}+${R.coef[1]}*${A}${q + 1}+${R.coef[2]}*1`,
      explain: `${cA} means dummy = 1, so ŷ = β₀ + β₁x₁ + β₂ × 1 (the Fall 2025 Final asked this for a white wine with 7% alcohol).`,
      traps: [{ value: b0 + b1 * x0, why: "Left out the dummy term: for this category the dummy is 1." }],
    });
    put(S, `B${rB}`, {
      label: `Predicted ${ctx.ys} for ${/^[AEIOU]/.test(cB) ? "an" : "a"} ${cB} case at that ${ctx.xs}`, cell: `${A}${rB}`, answer: b0 + b1 * x0,
      formula: `=${R.coef[0]}+${R.coef[1]}*${A}${q + 1}`,
      explain: `${cB} means dummy = 0, so the dummy term drops out: ŷ = β₀ + β₁x₁.`,
      traps: [{ value: b0 + b1 * x0 + b2, why: "Added the dummy coefficient: for this category the dummy is 0." }],
    });
    put(S, `B${rDiff}`, {
      label: `Difference ${cA} − ${cB} at the same ${ctx.xs}`, cell: `${A}${rDiff}`, answer: b2, formula: `=${A}${rA}-${A}${rB}`,
      explain: `The difference is always the dummy's coefficient β₂, whatever the ${ctx.xs}: the two categories get parallel lines.`,
    });
    const rej = o.p[2] < alpha;
    put(S, `B${rDec}`, {
      label: "Is the type significant? H₀: the dummy's coefficient is 0 (R or DR)", cell: `${A}${rDec}`, answer: decide(rej), options: DECISIONS,
      formula: `=IF(${R.pC[2]}<${A}${q + 2},"R","DR")`,
      explain: rej
        ? `The dummy's P-value is below α: R. ${cA} and ${cB} cases with the same ${ctx.xs} differ significantly in ${ctx.ys}.`
        : `The dummy's P-value is not below α: DR. Once ${ctx.xs} is allowed for, the type makes no significant difference (like the wine type in the Fall 2025 data).`,
    });
    return {
      tab: "A dummy variable", title: "Including a dummy variable",
      text: [
        `${ctx.who} ${n} ${ctx.unit} (B${top}:E${T.last}), each of type ${cA} or ${cB}. We include a dummy variable to record the type.`,
        `Complete the Dummy (X2) column F${T.first}:F${T.last}: 1 for ${cA}, 0 for ${cB}. Use =IF(...) and fill down.`,
        `The Toolpak's Regression report of ${ctx.y.replace(" (Y)", "")} on X1 and the dummy is in H${top}:N${R.bottom}. Answer the questions below it with formulas.`,
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        `Run the Toolpak: ${regSettings(`D${top}:D${T.last}`, `E${top}:F${T.last}`)} (the Input X Range is X1 and the dummy side by side). Self-check: it matches the report in the sheet.`,
        "Recode the dummy the other way round (1 for the second type) and re-run. Self-check: the dummy's coefficient changes sign, the intercept changes, but both predictions stay the same.",
      ],
    };
  },
};


// ---------- Q: his Exercises sheet: exponential growth, straightened with =LOG ----------
type GCtx = { who: string; x: string; y: string; ys: string; start: [number, number]; gap: [number, number]; level: number; rate: [number, number]; unit: string };
const GROWTH: GCtx[] = [
  { who: "The number of transistors on a computer chip", x: "Year (x)", y: "Number of transistors", ys: "transistors", start: [1968, 1976], gap: [1, 4], level: 3.3, rate: [0.13, 0.17], unit: "year" },
  { who: "The number of users of a new app", x: "Month (x)", y: "Number of users", ys: "users", start: [1, 1], gap: [1, 2], level: 2.5, rate: [0.08, 0.14], unit: "month" },
  { who: "The storage capacity (bytes) of a hard drive", x: "Year (x)", y: "Capacity (bytes)", ys: "bytes", start: [1980, 1985], gap: [1, 3], level: 6.5, rate: [0.12, 0.18], unit: "year" },
];
/** Rounds to 2 significant figures, like his transistor counts (2300, 2500, 6000, 29000…). */
const sig2 = (v: number) => { const p = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
const log10 = (v: number) => Math.log10(v);
const TRUST = ["Yes", "No"];
const moore: BlockMaker = {
  key: "l23.moore",
  title: "Straightening exponential growth with =LOG",
  make(rng): Block {
    const ctx = pick(rng, GROWTH);
    const n = int(rng, 11, 14);
    const xs: number[] = [int(rng, ctx.start[0], ctx.start[1])];
    while (xs.length < n) xs.push(xs[xs.length - 1] + int(rng, ctx.gap[0], ctx.gap[1]));
    const rate = ctx.rate[0] + (ctx.rate[1] - ctx.rate[0]) * rng();
    const counts = xs.map((x) => sig2(10 ** (ctx.level + rate * (x - xs[0]) + 0.12 * gauss(rng))));
    const logs = counts.map(log10);
    const o = ols([xs], logs);
    const [b0, b1] = o.b;
    const df = n - 2, alpha = 0.01;
    const crit = tinv(1 - alpha / 2, df);
    const x0 = xs[n - 1] + int(rng, 15, 25) * (ctx.unit === "year" ? 1 : 2);
    const S = new Sheet();
    const top = TOP + 1;
    const T = S.table("B", top, [ctx.x, ctx.y, "Logarithm (y)"], xs.map((x, i) => [x, counts[i]]));
    const C = T.cols[ctx.y].c, Lg = T.cols["Logarithm (y)"].c;
    const xr = T.cols[ctx.x].range, lr = `${Lg}${T.first}:${Lg}${T.last}`;
    xs.forEach((_, i) => {
      const r = T.first + i;
      put(S, null, {
        label: `Logarithm, row ${i + 1}`, cell: `${Lg}${r}`, answer: logs[i], formula: `=LOG(${C}${r})`,
        explain: "=LOG gives the base-10 logarithm: 2300 becomes 3.36, 410,000,000 becomes 8.61. Growth that multiplies becomes growth that adds, so the points line up.",
        traps: [{ value: Math.log(counts[i]), why: "That is LN (natural log); his exercise uses =LOG (base 10)." }],
      });
    });
    const L = "G", A = "J";
    S.header(`${L}${top}`, "Question").header(`${A}${top}`, "Your answer");
    S.label(`${L}${top + 1}`, "alpha").given(`${A}${top + 1}`, alpha);
    S.label(`${L}${top + 2}`, `${ctx.x.replace(" (x)", "")} to predict`).given(`${A}${top + 2}`, x0);
    const rB0 = top + 4, rB1 = top + 5, rR2 = top + 6, rT = top + 7, rC = top + 8, rD = top + 9, rPL = top + 10, rPC = top + 11, rTr = top + 12;
    put(S, `${L}${rB0}`, { label: "y-intercept β₀ (logarithm on x)", cell: `${A}${rB0}`, answer: b0, formula: `=INTERCEPT(${lr},${xr})`, explain: "The regression is of the logarithm on x: INTERCEPT(log column, x column)." });
    put(S, `${L}${rB1}`, {
      label: "slope β₁", cell: `${A}${rB1}`, answer: b1, formula: `=SLOPE(${lr},${xr})`,
      explain: `Each extra ${ctx.unit} adds about ${fmt(round(b1, 4))} to the logarithm: the ${ctx.ys} multiply by 10^β₁ ≈ ${fmt(round(10 ** b1, 3))} each ${ctx.unit}.`,
    });
    put(S, `${L}${rR2}`, { label: "R²", cell: `${A}${rR2}`, answer: o.r2, format: "prob", formula: `=RSQ(${lr},${xr})`, explain: "On the log scale the fit is excellent: R² close to 1." });
    put(S, `${L}${rT}`, {
      label: "test statistic for H₀: true slope = 0", cell: `${A}${rT}`, answer: o.t[1], formula: `=${A}${rB1}/(STEYX(${lr},${xr})/SQRT(DEVSQ(${xr})))`,
      explain: "Slope ÷ its standard error (the Toolpak's t Stat in the x row); the slope's standard error is STEYX ÷ √DEVSQ(x).",
    });
    put(S, `${L}${rC}`, {
      label: "upper critical value (α in the sheet, two tails)", cell: `${A}${rC}`, answer: crit, formula: `=T.INV(1-${A}${top + 1}/2,COUNT(${xr})-2)`,
      explain: "T.INV(1 − α/2, n − 2).", traps: [{ value: tinv(1 - alpha, df), why: "Used α instead of α/2." }],
    });
    put(S, `${L}${rD}`, {
      label: "Decision (R or DR)", cell: `${A}${rD}`, answer: decide(Math.abs(o.t[1]) > crit), options: DECISIONS,
      formula: `=IF(OR(${A}${rT}>${A}${rC},${A}${rT}<-${A}${rC}),"R","DR")`,
      explain: "The test statistic is far beyond the critical value: reject. There is a relation between x and the logarithm.",
    });
    const pl = b0 + b1 * x0;
    put(S, `${L}${rPL}`, { label: "Predicted logarithm at that x", cell: `${A}${rPL}`, answer: pl, formula: `=${A}${rB0}+${A}${rB1}*${A}${top + 2}`, explain: "ŷ = β₀ + β₁x on the log scale." });
    put(S, `${L}${rPC}`, {
      label: `Predicted number of ${ctx.ys}`, cell: `${A}${rPC}`, answer: 10 ** pl, formula: `=10^${A}${rPL}`, tol: Math.max(1, 0.002 * 10 ** pl),
      explain: "Undo the logarithm: number = 10^(predicted logarithm).", traps: [{ value: pl, why: "That is still the logarithm: raise 10 to it." }],
    });
    put(S, `${L}${rTr}`, {
      label: "Should we trust this prediction? (Yes / No)", cell: `${A}${rTr}`, answer: "No", options: TRUST, formula: lit("No"),
      explain: `No: it is far beyond the data (the last ${ctx.unit} is ${xs[n - 1]}). The model only describes the range it was fitted on; growth like this does not go on for ever.`,
    });
    return {
      tab: "Logarithms", title: "Straightening a curve with =LOG",
      text: [
        `${ctx.who}, in B${top}:C${T.last}. A scatter chart of the raw numbers curves sharply upwards, so a linear model is not appropriate for them.`,
        `Take the logarithm of each number with =LOG in ${Lg}${T.first}:${Lg}${T.last} and perform a regression of the logarithm on x.`,
        "Test the null hypothesis that there is no relation between x and the logarithm, then predict and say whether to trust it. Formulas only.",
      ],
      cells: S.cells, parts: S.parts,
      manual: [
        "Scatter chart of the raw numbers (a curve) and of the logarithms (close to a straight line), axes titled with units.",
        "Prediction and residual columns for the log model, then the (x, residual) chart, the ordered residual chart and a histogram of residuals: discuss each LINE assumption, as in his task (e).",
      ],
    };
  },
};

// =====================================================================================================

export const LESSON_23: Lesson = {
  n: 23,
  title: "Multiple linear regression, and logarithms",
  unit: 3,
  week: "Week 15 · Wed 9 Dec · Multiple linear regression",
  sources: [
    "Lesson 23, notes.xlsx (sheets College, Residual analysis, Multilinear: pie sales, Exercises: transistors)",
    "F25_Final.xlsx (Regression sheet: dummy variable, Toolpak multiple regression, prediction)",
    "Textbook: Berenson, Levine, Szabat, Basic Business Statistics, introduction to multiple regression",
  ],
  summary: "Multiple linear regression predicts y from several x's at once, y = β₀ + β₁x₁ + β₂x₂ + …, as in his pie sales data (price and advertising); the Toolpak report says how much they explain together and which ones matter. When data curve, as transistor counts do, taking =LOG can straighten them so a linear model fits.",
  defs: [
    { term: "Multiple linear regression model", text: "y = β₀ + β₁x₁ + β₂x₂ + … + βₖxₖ: one response y predicted from k predictors at once, fitted by least squares (smallest SSE), just like simple regression. His pie sales: y = pie sales, x₁ = price ($), x₂ = advertising ($100s).", source: "Lesson 23, notes › Multilinear C3:F4 (data); model: anticipated · textbook" },
    { term: "Running it in the Toolpak", text: "Data Analysis > Regression with Input Y Range = the y column and Input X Range = all the x columns at once; the x columns must be next to each other. The report has the same three blocks as for simple regression, with one coefficient row per x.", source: "F25 Final › Regression Q2; Lesson 23, notes › Multilinear (x₁, x₂ side by side in E:F)" },
    { term: "Prediction", text: "Plug every x into the fitted equation: ŷ = β₀ + β₁x₁ + β₂x₂ + … . Pie sales at a price of $5.50 with $350 of advertising (x₂ = 3.5): about 160 pies. Be wary of values outside the data's range.", source: "Anticipated · textbook; numbers from Lesson 23, notes › Multilinear" },
    { term: "Interpreting a coefficient", text: "βⱼ is the change in predicted y for a one-unit increase in xⱼ, holding all the other x's fixed. Pie sales: each extra $1 on the price loses about 35 predicted pies at the same advertising; each extra $100 of advertising gains about 107 at the same price.", source: "Anticipated · textbook; numbers from his pie sales data" },
    { term: "Dummy variable", text: "A variable that is 1 for one category and 0 for the other (1 = White, 0 = Red), so a category can be used as an x: =IF(type=\"White\",1,0). Its coefficient is the difference in predicted y between the two categories at the same values of the other x's.", source: "F25 Final › Regression Q1 (Table 10, 'Dummy (X2)'); interpretation: anticipated · textbook" },
    { term: "R² and adjusted R²", text: "R² = SSR/SST: the fraction of variation in y explained by all the x's together. It never goes down when you add a variable, so adjusted R² = 1 − (1 − R²)(n − 1)/(n − k − 1) penalises extra variables; use it to compare models with different numbers of x's.", source: "Anticipated · textbook (R² as in Lesson 21)" },
    { term: "Overall F test (Significance F)", text: "H₀: all the slopes are 0 (none of the x's helps). The Toolpak's Significance F is its p-value: reject if it is below α.", source: "Anticipated · textbook" },
    { term: "Testing each coefficient", text: "H₀: βⱼ = 0 (xⱼ adds nothing, given the others): t = coefficient ÷ standard error on n − k − 1 degrees of freedom; read the P-value column. Same as his slope test, with n − k − 1 in place of n − 2.", source: "Anticipated · textbook; method as in Lesson 22" },
    { term: "Dropping insignificant variables", text: "If some P-values are above α, drop the variable with the largest P-value, re-run the regression and look again, one at a time.", source: "Anticipated · textbook" },
    { term: "Straightening exponential growth", text: "When a scatter chart curves sharply upwards (transistors doubling every two years), a linear model is not appropriate. Take the logarithm with =LOG and perform the regression on the logarithm; predict, then undo with 10^(prediction). Don't trust a prediction far beyond the data.", source: "Lesson 23, notes › Exercises J4:J9 (tasks (a)–(f))" },
    { term: "Residual analysis, again", text: "After any regression: the (x, residual) chart, the ordered residual chart and a histogram of residuals, with each LINE assumption discussed with reference to them.", source: "Lesson 23, notes › Residual analysis C2; Exercises J8 (e)" },
  ],
  examples: [
    {
      title: "Pie sales, price and advertising",
      setup: "His Multilinear sheet: 15 weeks of pie sales (y), price in $ (x₁) and advertising in $100s (x₂). Run a multiple regression with the Toolpak.",
      table: { head: ["", "Coefficients", "Standard Error", "t Stat", "P-value"], rows: [["Intercept", -21.21, 82.91, -0.256, 0.8024], ["Price ($)", -35.31, 7.860, -4.493, 0.00074], ["Advertising ($100s)", 107.34, 18.84, 5.697, 0.00010]] },
      steps: [
        { say: "Input Y Range D4:D19 (pie sales), Input X Range E4:F19 (price and advertising, side by side), Labels ticked." },
        { say: "R Square 0.8099, Adjusted R Square 0.7782, Significance F = 0.0000472: together, price and advertising explain about 81% of the variation in pie sales." },
        { say: "Both P-values are below 0.05: price and advertising each matter, holding the other fixed." },
        { say: "Predicted sales at $5.50 with $350 of advertising (x₂ = 3.5)", formula: "=-21.2085+(-35.3146)*5.5+107.3435*3.5", result: "160.26 pies" },
      ],
      takeaway: "One coefficient per x, each read holding the others fixed.",
      source: "Lesson 23, notes › Multilinear C3:F19 (his data; the regression is ours, checked with numpy)",
    },
    {
      title: "Moore's law: transistors per chip",
      setup: "His Exercises sheet: transistor counts from 1971 (2,300) to 2003 (410,000,000). Is a linear model appropriate? Take =LOG, regress, test and predict 2026.",
      steps: [
        { say: "(a) The scatter chart curves sharply upwards: a linear model is not appropriate for the raw counts." },
        { say: "(b) Logarithm column", formula: "=LOG(D5)", result: "3.3617 for 2,300" },
        { say: "Regression of the logarithm on the year: slope", formula: "=SLOPE(E5:E17,C5:C17)", result: "0.15309 (the count doubles about every 2 years)" },
        { say: "y-intercept", formula: "=INTERCEPT(E5:E17,C5:C17)", result: "−298.43" },
        { say: "R²", formula: "=RSQ(E5:E17,C5:C17)", result: "0.9863" },
        { say: "(d) Predicted logarithm for 2026, then the count", formula: "=10^(INTERCEPT(E5:E17,C5:C17)+SLOPE(E5:E17,C5:C17)*2026)", result: "about 5.3 × 10¹¹ transistors (typing the rounded −298.43 and 0.15309 gives 5.4 × 10¹¹: use the exact values)" },
        { say: "Trust it? No: 2026 is 23 years past the data, and the growth has slowed since." },
        { say: "(f) H₀: no relation between the year and the logarithm: t = 28.1 on 11 df, p ≈ 0.00000000001 < 1%", result: "R" },
      ],
      takeaway: "=LOG turns multiplying growth into a straight line; undo it with 10^.",
      source: "Lesson 23, notes › Exercises C4:J9 (his data and tasks; the numbers are ours)",
    },
    {
      title: "Wine quality and a dummy for type (Fall 2025 Final)",
      setup: "100 wines with a quality score (y), alcohol % (x₁) and a dummy for white or red (x₂). Run the regression and predict a white wine with 7% alcohol.",
      steps: [
        { say: "Dummy in G5, filled down (1 = White, 0 = Red)", formula: "=IF(D5=\"White\",1,0)" },
        { say: "Toolpak: Input Y Range E4:E104, Input X Range F4:G104. Coefficients: Intercept 0.6765, Alcohol 0.4652, Dummy 0.2577 (p = 0.223, not significant)." },
        { say: "Prediction for a white wine with 7% alcohol", formula: "=D125+D126*7+D127*1", result: "4.1905" },
      ],
      takeaway: "Plug in 1 or 0 for the dummy when you predict.",
      source: "F25 Final › Regression Q1–Q3 (no official solution: the numbers are ours)",
    },
  ],
  quiz: [
    { q: "In his pie sales regression, the Price coefficient is −35.3. What does it mean?", options: ["Each extra $1 on the price goes with about 35 fewer predicted pies, at the same advertising", "Price explains 35% of the variation", "Raising the price raises sales by 35", "35 pies are sold at a price of $0"], answer: 0, why: "A coefficient is the change in predicted y per unit of its x, holding the other x's fixed." },
    { q: "For the Toolpak's multiple regression, how must the x data be laid out?", options: ["All x columns next to each other, as one Input X Range", "Each x in a separate Regression run", "The y column between the x columns", "In any order anywhere in the sheet"], answer: 0, why: "The Input X Range is one block, so the x columns sit side by side." },
    { q: "Adding a useless x variable to a regression will…", options: ["raise R² slightly (or leave it), but can lower adjusted R²", "lower R²", "leave both unchanged", "make Significance F equal 1"], answer: 0, why: "R² never falls when you add a variable; adjusted R² penalises the extra one." },
    { q: "A regression has n = 15 and k = 2 x's. Degrees of freedom for each coefficient's t test?", options: ["12", "13", "14", "15"], answer: 0, why: "n − k − 1 = 15 − 2 − 1." },
    { q: "The dummy is 1 for White and 0 for Red with coefficient 0.26. A red and a white wine have the same alcohol. Which is predicted higher?", options: ["White, by 0.26", "Red, by 0.26", "White, by 0.26 × the alcohol %", "Neither"], answer: 0, why: "Only the dummy term differs." },
    { q: "Transistor counts curve sharply upwards over time. What did his exercise do first?", options: ["Take the logarithm with =LOG and regress that on the year", "Fit a straight line to the raw counts", "Remove the largest counts", "Use the year's logarithm instead"], answer: 0, why: "Exponential growth becomes a straight line on the log scale." },
    { q: "The model predicts a logarithm of 11.73 for 2026. How many transistors is that?", options: ["10^11.73, about 5.4 × 10¹¹", "11.73", "e^11.73", "11.73 × 10"], answer: 0, why: "Undo =LOG with 10^." },
    { q: "Why not trust the 2026 transistor prediction?", options: ["It is far beyond the range of the data", "R² is too low", "The slope test failed", "Logarithms can't be predicted"], answer: 0, why: "A model only describes the range it was fitted on; extrapolating decades ahead is unreliable." },
  ],
  excel: [
    { fn: "Toolpak > Regression (several x)", use: "Input Y Range = y column; Input X Range = all x columns at once (adjacent); tick Labels. One coefficient row per x." },
    { fn: "Prediction", use: "=β₀ cell + β₁ cell*x₁ + β₂ cell*x₂ + …, pointing at the report's Coefficients column." },
    { fn: "IF (dummy variable)", use: "=IF(D5=\"White\",1,0) filled down." },
    { fn: "LOG", use: "=LOG(D5): the base-10 logarithm. Undo it with =10^value." },
    { fn: "Adjusted R²", use: "=1-(1-R²)*(n-1)/(n-k-1), to check the report's Adjusted R Square." },
  ],
  watch: [
    "His Lesson 23 notes file was shared before the class filled it in, so the multiple regression definitions here follow the textbook (marked 'Anticipated'). The data and tasks are his.",
    "Fall 2025 Final, Regression sheet (7 points): a dummy variable column for white/red wine [1]; a multiple regression with the Data Toolpak output at a given cell [3]; the quality of a white wine with 7% alcohol [3].",
    "Common slips: x columns not adjacent for the Toolpak; y included in the x range; leaving out a term in a prediction; the wrong 0/1 for the dummy; n − 2 df instead of n − k − 1; LN instead of LOG; forgetting to undo the logarithm.",
  ],
  makers: [predict, signif, dummy, moore],
};
