// The regression toolkit shared by Lessons 20–23 and the Unit 3 diagnostic: least squares (any number of X's),
// t and F tails, a Toolpak-style SUMMARY OUTPUT writer, and the simple-regression contexts the practice tabs use.
// It is independent of the site's Excel engine, so every answer is computed apart from its formula string.
// (Moved out of the first, pre-class Lesson 19; the numbers it produces are unchanged.)
import { Sheet, int, round, gauss, col, colNum, tolFor, type Part, type Rng } from "./kit.ts";


// =====================================================================================================
// Regression toolkit (independent of the site's Excel engine, so the answers are computed separately
// from the formula strings).
// =====================================================================================================

function lgamma(x: number): number {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  const z = x - 1;
  let a = c[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}
function betacf(a: number, b: number, x: number): number {
  const FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return h;
}
/** Regularised incomplete beta I_x(a, b). */
export function ibeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
/** Left-tail t probability, what T.DIST(t, df, TRUE) gives. */
export function tcdf(t: number, df: number): number {
  const tail = 0.5 * ibeta(df / 2, 0.5, df / (df + t * t));
  return t >= 0 ? 1 - tail : tail;
}
/** Inverse of tcdf, what T.INV(p, df) gives. */
export function tinv(p: number, df: number): number {
  let lo = -1000, hi = 1000;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (tcdf(mid, df) < p) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/** Two-tailed p-value in the class convention (2·T.DIST(t) if t < 0, 2·(1 − T.DIST(t)) if t > 0). */
export const pTwo = (t: number, df: number) => (t < 0 ? 2 * tcdf(t, df) : 2 * (1 - tcdf(t, df)));
/** Right tail of the F distribution (the Toolpak's Significance F). */
export const fsf = (F: number, d1: number, d2: number) => ibeta(d2 / 2, d1 / 2, d2 / (d2 + d1 * F));

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
export const meanOf = (a: number[]) => sum(a) / a.length;
export const devsq = (a: number[]) => { const m = meanOf(a); return sum(a.map((v) => (v - m) ** 2)); };
export function correl(x: number[], y: number[]): number {
  const mx = meanOf(x), my = meanOf(y);
  const sxy = sum(x.map((v, i) => (v - mx) * (y[i] - my)));
  return sxy / Math.sqrt(devsq(x) * devsq(y));
}

/** Invert a small square matrix (Gauss–Jordan with partial pivoting). */
function invert(A: number[][]): number[][] {
  const n = A.length;
  const M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c];
    if (Math.abs(d) < 1e-12) throw new Error("singular X'X");
    for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((r) => r.slice(n));
}

/** Everything the Toolpak's Regression report shows, by least squares (normal equations). */
export type Ols = {
  n: number; k: number;
  b: number[]; se: number[]; t: number[]; p: number[]; lo: number[]; hi: number[];
  r2: number; adj: number; multR: number; s: number;
  sst: number; ssr: number; sse: number; msr: number; mse: number; F: number; sigF: number;
  dfR: number; dfE: number; dfT: number;
  fitted: number[]; resid: number[]; inv: number[][];
};
/** Least squares of y on the columns xs (an intercept is added). */
export function ols(xs: number[][], y: number[]): Ols {
  const n = y.length, k = xs.length;
  const row = (i: number) => [1, ...xs.map((c) => c[i])];
  const XtX = Array.from({ length: k + 1 }, () => Array(k + 1).fill(0) as number[]);
  const Xty = Array(k + 1).fill(0) as number[];
  for (let i = 0; i < n; i++) {
    const r = row(i);
    for (let a = 0; a <= k; a++) { Xty[a] += r[a] * y[i]; for (let c = 0; c <= k; c++) XtX[a][c] += r[a] * r[c]; }
  }
  const inv = invert(XtX);
  const b = inv.map((r) => sum(r.map((v, j) => v * Xty[j])));
  const fitted = Array.from({ length: n }, (_, i) => sum(row(i).map((v, j) => v * b[j])));
  const resid = y.map((v, i) => v - fitted[i]);
  const sse = sum(resid.map((e) => e * e));
  const sst = devsq(y);
  const ssr = sst - sse;
  const dfR = k, dfE = n - k - 1, dfT = n - 1;
  const mse = sse / dfE, msr = ssr / dfR;
  const s = Math.sqrt(mse);
  const se = inv.map((r, j) => Math.sqrt(mse * r[j]));
  const t = b.map((v, j) => v / se[j]);
  const p = t.map((v) => pTwo(v, dfE));
  const tc = tinv(0.975, dfE);
  const r2 = ssr / sst;
  const F = msr / mse;
  return {
    n, k, b, se, t, p, lo: b.map((v, j) => v - tc * se[j]), hi: b.map((v, j) => v + tc * se[j]),
    r2, adj: 1 - ((1 - r2) * dfT) / dfE, multR: Math.sqrt(r2), s, sst, ssr, sse, msr, mse, F, sigF: fsf(F, dfR, dfE),
    dfR, dfE, dfT, fitted, resid, inv,
  };
}

/** Where each number of a written Toolpak report sits. */
export type Rep = {
  multR: string; r2: string; adj: string; se: string; obs: string;
  dfR: string; dfE: string; dfT: string; ssR: string; ssE: string; ssT: string; msR: string; msE: string; F: string; sigF: string;
  coef: string[]; seC: string[]; tC: string[]; pC: string[]; bottom: number;
};
/**
 * Writes a Toolpak-style "SUMMARY OUTPUT" (as given values) with its top-left label at (c, top), laid out like the
 * Toolpak's own output (and like the Spring 2026 Final solutions, Regression!K23:S40). `names` are the X headers.
 */
export function writeReport(S: Sheet, c: string, top: number, names: string[], o: Ols): Rep {
  const c0 = colNum(c);
  const C = (j: number) => col(c0 + j);
  const A = (j: number, r: number) => `${C(j)}${r}`;
  S.header(A(0, top), "SUMMARY OUTPUT");
  S.header(A(0, top + 2), "Regression Statistics");
  const stats: [string, number][] = [["Multiple R", o.multR], ["R Square", o.r2], ["Adjusted R Square", o.adj], ["Standard Error", o.s], ["Observations", o.n]];
  stats.forEach(([l, v], i) => { S.label(A(0, top + 3 + i), l).given(A(1, top + 3 + i), v); });
  S.header(A(0, top + 9), "ANOVA");
  ["df", "SS", "MS", "F", "Significance F"].forEach((h, j) => S.header(A(j + 1, top + 10), h));
  const ra = top + 11;
  S.label(A(0, ra), "Regression").given(A(1, ra), o.dfR).given(A(2, ra), o.ssr).given(A(3, ra), o.msr).given(A(4, ra), o.F).given(A(5, ra), o.sigF);
  S.label(A(0, ra + 1), "Residual").given(A(1, ra + 1), o.dfE).given(A(2, ra + 1), o.sse).given(A(3, ra + 1), o.mse);
  S.label(A(0, ra + 2), "Total").given(A(1, ra + 2), o.dfT).given(A(2, ra + 2), o.sst);
  const rc = top + 15;
  ["Coefficients", "Standard Error", "t Stat", "P-value", "Lower 95%", "Upper 95%"].forEach((h, j) => S.header(A(j + 1, rc), h));
  const rows = ["Intercept", ...names];
  rows.forEach((nm, i) => {
    const r = rc + 1 + i;
    S.label(A(0, r), nm).given(A(1, r), o.b[i]).given(A(2, r), o.se[i]).given(A(3, r), o.t[i]).given(A(4, r), o.p[i]).given(A(5, r), o.lo[i]).given(A(6, r), o.hi[i]);
  });
  const rr = (i: number) => rc + 1 + i;
  return {
    multR: A(1, top + 3), r2: A(1, top + 4), adj: A(1, top + 5), se: A(1, top + 6), obs: A(1, top + 7),
    dfR: A(1, ra), dfE: A(1, ra + 1), dfT: A(1, ra + 2), ssR: A(2, ra), ssE: A(2, ra + 1), ssT: A(2, ra + 2),
    msR: A(3, ra), msE: A(3, ra + 1), F: A(4, ra), sigF: A(5, ra),
    coef: rows.map((_, i) => A(1, rr(i))), seC: rows.map((_, i) => A(2, rr(i))), tC: rows.map((_, i) => A(3, rr(i))), pC: rows.map((_, i) => A(4, rr(i))),
    bottom: rr(rows.length - 1),
  };
}

/** Adds a part, dropping any trap that sits too close to the right answer (or is not a number). */
export function put(S: Sheet, labelAt: string | null, p: Part) {
  const tol = tolFor(p);
  const traps = (p.traps ?? []).filter((t) => Number.isFinite(t.value) && Math.abs(t.value - Number(p.answer)) > tol * 1.5 + 1e-12);
  const q: Part = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  if (labelAt) S.ask(labelAt, q); else S.parts.push(q);
}
/**
 * Every setting of the Toolpak's Regression dialog for a self-check run, spelled out: the ranges include their
 * headers (so Labels is ticked), the default 95% level (the report in the sheet prints Lower/Upper 95%), and the
 * output on a new sheet so it can't cover the answer cells. `extra` adds e.g. "tick Residuals".
 */
export const regSettings = (y: string, x: string, extra = "") =>
  `Data > Data Analysis > Regression: Input Y Range = ${y}, Input X Range = ${x} (both with their header cells), tick Labels, ` +
  `leave Confidence Level unticked (the default 95%)${extra ? `, ${extra}` : ""}, Output options = New Worksheet Ply`;
/** A column's range including its header cell, for a Toolpak input with Labels ticked: ("C", 9, 20) → "C9:C20". */
export const withHeader = (c: string, top: number, last: number) => `${c}${top}:${c}${last}`;
/** A formula's literal choice answer: "\"Yes\"". */
export const lit = (s: string) => `"${s}"`;
/** Short number for question text. */
export const fmt = (v: number) => String(Number(v.toPrecision(10)));

// ---------- simple-regression contexts and data ----------
export type SCtx = {
  who: string; x: string; y: string; xs: string; ys: string;
  gen: (rng: Rng, n: number) => number[]; xd: number; b0: number; sign: 1 | -1; sigma: number; yd: number; ymax?: number;
};
const U = (lo: number, hi: number, d: number) => (rng: Rng, n: number) => Array.from({ length: n }, () => round(lo + (hi - lo) * rng(), d));
const I = (lo: number, hi: number) => (rng: Rng, n: number) => Array.from({ length: n }, () => int(rng, lo, hi));
export const SIMPLE: SCtx[] = [
  { who: "A retailer records its advertising spend and its sales in each of", x: "Advertising ($000)", xs: "Advertising", y: "Sales ($000)", ys: "Sales", gen: U(5, 50, 1), xd: 1, b0: 150, sign: 1, sigma: 25, yd: 1 },
  { who: "A tutor records the hours studied and the exam score of each of", x: "Hours studied", xs: "Hours", y: "Exam score", ys: "Score", gen: U(0, 20, 1), xd: 1, b0: 40, sign: 1, sigma: 6, yd: 0, ymax: 100 },
  { who: "An estate agent records the bedrooms and the sale price of each of", x: "Bedrooms", xs: "Bedrooms", y: "Price ($)", ys: "Price", gen: I(1, 6), xd: 0, b0: 200000, sign: 1, sigma: 60000, yd: 0 },
  { who: "A café records the high temperature and the number of iced drinks sold on each of", x: "Temperature (F)", xs: "Temperature", y: "Iced drinks sold", ys: "Drinks", gen: I(55, 95), xd: 0, b0: 60, sign: 1, sigma: 15, yd: 0 },
  { who: "A courier records the distance and the delivery time of each of", x: "Distance (miles)", xs: "Distance", y: "Delivery time (min)", ys: "Time", gen: U(1, 15, 1), xd: 1, b0: 20, sign: 1, sigma: 5, yd: 0 },
  { who: "A car magazine records the engine size and the fuel economy of each of", x: "Engine size (litres)", xs: "Engine", y: "Fuel economy (mpg)", ys: "Economy", gen: U(1, 5, 1), xd: 1, b0: 45, sign: -1, sigma: 3, yd: 1 },
  { who: "A shop tries a different price for a snack in each of", x: "Price ($)", xs: "Price", y: "Units sold", ys: "Units", gen: U(2, 10, 2), xd: 2, b0: 400, sign: -1, sigma: 30, yd: 0 },
  { who: "A dealer records the age and the resale value of each of", x: "Age (years)", xs: "Age", y: "Resale value ($)", ys: "Value", gen: I(1, 12), xd: 0, b0: 30000, sign: -1, sigma: 2500, yd: 0 },
];
/** What the n items are called in the question text. */
export const UNITS: Record<string, string> = {
  Advertising: "months", Hours: "students", Bedrooms: "houses", Temperature: "days", Distance: "deliveries", Engine: "cars", Price: "weeks", Age: "cars",
};

/** Residualise e against the columns (an intercept is included) and scale so √(Σe²/(n − k − 1)) = sigma. */
export function noise(rng: Rng, cols: number[][], sigma: number): number[] {
  const n = cols[0].length;
  const e0 = Array.from({ length: n }, () => gauss(rng));
  const e = ols(cols, e0).resid;
  const s = Math.sqrt(sum(e.map((v) => v * v)) / (n - cols.length - 1));
  return e.map((v) => (v * sigma) / s);
}
/**
 * x and y for a context, built so the fitted slope's t statistic is (before rounding y) exactly tTarget in size,
 * with the context's sign. A small |t| gives a weak, not significant relationship; a large one a strong one.
 */
export function simpleData(rng: Rng, ctx: SCtx, n: number, tTarget: number): { x: number[]; y: number[] } {
  let out = { x: [] as number[], y: [] as number[] };
  for (let attempt = 0; attempt < 60; attempt++) {
    let x = ctx.gen(rng, n);
    for (let k = 0; k < 50 && new Set(x).size < 3; k++) x = ctx.gen(rng, n);
    // Vary the intercept and the scatter a little so versions of the same context don't share a "nice" intercept.
    const b0 = ctx.b0 * (0.85 + 0.3 * rng());
    const sigma = ctx.sigma * (0.8 + 0.45 * rng());
    const e = noise(rng, [x], sigma);
    const b1 = (ctx.sign * tTarget * sigma) / Math.sqrt(devsq(x));
    const y = x.map((v, i) => round(b0 + b1 * v + e[i], ctx.yd));
    out = { x, y };
    if (plausible(ctx, y)) break;
  }
  return out;
}
/** Y values that make sense in the context: positive, and not above the context's cap (100 for a score). */
export const plausible = (ctx: SCtx, y: number[]) => y.every((v) => v > 0 && (ctx.ymax === undefined || v <= ctx.ymax));
/** A value of X inside the data's range to predict at. */
export function pickX0(rng: Rng, x: number[], d: number): number {
  const lo = Math.min(...x), hi = Math.max(...x);
  return round(lo + (hi - lo) * (0.25 + 0.5 * rng()), d);
}

