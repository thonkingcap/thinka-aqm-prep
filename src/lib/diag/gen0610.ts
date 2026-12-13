// Practice exam on Lessons 6–10 (60 minutes, 45 points), in the in-worksheet format of the pilot (gen1618.ts):
// no Word paper, every question is written in the workbook itself (question number in column B, its text in
// column C, the answer cells right under it with a label to their left, data tables on the right headed "Table k").
//   Descriptive statistics [12]  1 mean, median, S, Q1, Q3 of ride-share fares (L6)  2 the IQR rule and |Z| > 3 (L6)
//                                3 why the two outlier rules disagree (L6, written)  4 Toolpak bin counts (L6)
//                                5 the histogram's shape (L7, multiple choice)  6 mean vs median and skew (L7, written)
//   Linear models [12]           7 V and F from two points (L8)  8 revenue and total cost table (L7)
//                                9 profit, least number, breakeven price (L8)  10 slope and intercept (L7, written)
//                                11 supply and demand equilibrium (L8)  12 shortage or surplus (L8, written)
//   Probability [12]             13 E[X], the (x − E[X])² column, Var[X], SD (L9)  14 what E[X] means (L9, written)
//                                15 not/or/given, independence from a probability table (L9)
//                                16 mutually exclusive vs independent (L9, written)  17 empirical probability, COUNTIFS (L8)
//   Normal distribution [9]      18 NORM.DIST tails, between, three independent customers (L10)
//                                19 a Z-score and NORM.INV (L10)  20 the empirical rule (L10, multiple choice)
//                                21 Pr(X = μ) for a continuous X (L10, written)  22 empirical vs model (L10, written)
// About 31 points of Excel work, 12 of written explanation and 2 multiple choice. Settings: ride-share fares,
// a farmers-market honey stall, a pharmacy's prescription wait times. New scenarios; every number fixed by a
// mulberry32 seed (202606100 onwards) and every answer computed here from the data.
// The professor's conventions: one-tail NORM.DIST(x, μ, σ, TRUE) with right tail = 1 − DIST, QUARTILE.INC with
// .EXC accepted, STDEV.S, the Toolpak's bin rule (≤ the limit, > the previous one), ROUNDUP for the least number.
import { qn, table, label, text, hint, data, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor, pick, int } from "../lessons/kit.ts";
import { normCdf, normInv } from "../stats.ts";

// ---------- local helpers (as in final2.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
/** PERCENTILE.INC / QUARTILE.INC: rank 1 + p(n − 1). */
function pctInc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length - 1); const lo = Math.floor(h); return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; }
/** PERCENTILE.EXC / QUARTILE.EXC: rank p(n + 1). */
function pctExc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length + 1) - 1; const lo = Math.floor(h); return s[lo] + (h - lo) * (s[lo + 1] - s[lo]); }
const nd = (x: number, m: number, s: number) => normCdf((x - m) / s);
/** A part, dropping any trap that sits too close to the answer or an accepted alternative (checkPaper rejects those). */
function part(p: DPart): DPart {
  if (!p.traps) return p;
  const tol = tolFor(p);
  const keep = [Number(p.answer), ...(p.alts ?? []).map(Number)];
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && keep.every((a) => Math.abs(t.value - a) > tol * 1.5 + 1e-12));
  const q = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
/** The .EXC value as an accepted alternative when it differs from the .INC key. */
const excAlt = (inc: number, exc: number) => (Math.abs(inc - exc) > 1e-9 ? [exc] : []);
const r2 = (x: number) => round(x, 2);
const r4 = (x: number) => round(x, 4);
const money = (x: number) => `$${x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (p: number) => `${round(100 * p, 1)}%`;
const ABCD = ["A", "B", "C", "D"];
const YN = ["Yes", "No"];
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J on) are kept to ≤ 96 characters. */
const WIDTHS: Record<number, number> = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 8, 10: 13, 11: 13, 12: 13 };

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
// Table 1: 40 ride-share fares ($), right-skewed, a few airport-length fares above Q3 + 1.5·IQR (the same ones by
// QUARTILE.INC and .EXC), and only the largest of them has |Z| > 3: the two outlier rules disagree (Question 3).
const N1 = 40;
const BINS = [10, 15, 20, 25, 30, 35, 40, 45];
const FARES = (() => {
  const rng = mulberry32(202606100);
  for (let k = 0; k < 50000; k++) {
    const base = Array.from({ length: N1 - 3 }, () => round(Math.exp(Math.log(17.5) + 0.27 * gauss(rng)), 2));
    const far = [round(44 + 9 * rng(), 2), round(50 + 8 * rng(), 2), round(62 + 10 * rng(), 2)];
    const x = [...base, ...far];
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
    if (x.some((v) => v < 7.5) || x.some((v) => BINS.includes(v))) continue;
    const m = mean(x), s = sdS(x), mx = Math.max(...x);
    const fen = (q: (xs: number[], p: number) => number) => { const q1 = q(x, 0.25), q3 = q(x, 0.75), iqr = q3 - q1; return { lo: q1 - 1.5 * iqr, hi: q3 + 1.5 * iqr }; };
    const fi = fen(pctInc), fe = fen(pctExc);
    const outI = x.filter((v) => v > fi.hi || v < fi.lo), outE = x.filter((v) => v > fe.hi || v < fe.lo);
    if (outI.length !== 3 || outE.length !== 3) continue;
    // No fare close to a fence, so the count is the same whichever quartile method is used.
    if (x.some((v) => Math.min(Math.abs(v - fi.hi), Math.abs(v - fe.hi)) < 1.5)) continue;
    const z = x.map((v) => (v - m) / s);
    if (z.filter((v) => Math.abs(v) > 3).length !== 1 || (mx - m) / s < 3.15) continue;
    if (sorted(z)[N1 - 2] > 2.85) continue;
    if (m - pctInc(x, 0.5) < 1.8) continue;
    // A clearly right-skewed histogram: the tallest bin is 15 or 20 and the bins fall away to the right.
    const f = BINS.map((b, i) => x.filter((v) => (i === 0 || v > BINS[i - 1]) && v <= b).length);
    const top = f.indexOf(Math.max(...f));
    if (top < 1 || top > 2 || f[0] > 3 || f[0] < 1 || f[3] >= f[2] || f[4] > f[3]) continue;
    return x;
  }
  throw new Error("gen0610: no fare data");
})();

// The honey stall: price, unit cost and fixed cost, two months on the cost line, and the market's supply and demand.
const STALL = (() => {
  const rng = mulberry32(202606101);
  for (let k = 0; k < 5000; k++) {
    const P = pick(rng, [7.5, 8, 8.5, 9]), V = pick(rng, [2.6, 2.8, 3.1, 3.4]), F = 10 * int(rng, 112, 168);
    const be = F / (P - V);
    if (Math.abs(be - Math.round(be)) < 0.05 || be < 180 || be > 420) continue;
    const q1 = 10 * int(rng, 26, 36), q2 = 10 * int(rng, 50, 64);
    const qP = 10 * int(rng, 42, 50), qLow = 10 * int(rng, 12, 16);
    if (qP <= be + 20) continue;
    // Market supply and demand (jars a Saturday, all honey stalls) at two prices.
    const p1 = pick(rng, [6, 6.5, 7]), p2 = p1 + pick(rng, [3, 4]);
    const d = pick(rng, [30, 35, 40, 45]), b = -pick(rng, [25, 30, 35, 40]);
    const s1 = 10 * int(rng, 12, 20), dm1 = s1 + 10 * int(rng, 10, 14);
    const pe = p1 + (dm1 - s1) / (d - b);
    if (pe <= p1 + 1 || pe >= p2 - 0.5 || Math.abs(pe * 4 - Math.round(pe * 4)) < 1e-9) continue;
    const pHigh = p2 + 1; // above P_E and not in the table; whole-number quantities there
    return { P, V, F, q1, q2, tc1: F + V * q1, tc2: F + V * q2, qP, qLow, p1, p2, d, b, s1, s2: s1 + d * (p2 - p1), dm1, dm2: dm1 + b * (p2 - p1), pHigh };
  }
  throw new Error("gen0610: no stall numbers");
})();

// Passengers per ride (Table 6) and the ride type × time of day probabilities (Table 7): XL and Night are exactly
// independent, Shared and Night are not (and not mutually exclusive either).
const PASS_X = [1, 2, 3, 4];
const PASS_P = [0.52, 0.28, 0.12, 0.08];
const TYPES = ["Standard", "XL", "Shared"];
const JOINT = [[0.33, 0.27], [0.15, 0.10], [0.12, 0.03]]; // [Day, Night]

// Table 8: 60 prescriptions at a pharmacy: type, payment, wait (min). Waits drawn from the normal model of the
// Normal distribution tab (μ = 16, σ = 5); the sample's share over 20 minutes is close to, but not, the model's.
const WMU = 16, WSD = 5, N8 = 60, WCUT = 20;
const RX = (() => {
  const rng = mulberry32(202606102);
  const model = 1 - nd(WCUT, WMU, WSD);
  for (let k = 0; k < 50000; k++) {
    const type = Array.from({ length: N8 }, () => (rng() < 0.4 ? "New" : "Refill"));
    const pay = type.map((t) => (rng() < (t === "New" ? 0.32 : 0.14) ? "Cash" : "Insurance"));
    const wait = Array.from({ length: N8 }, () => round(WMU + WSD * gauss(rng), 1));
    if (wait.some((w) => w < 3 || w === WCUT)) continue;
    const nNew = type.filter((t) => t === "New").length, nCN = type.filter((t, i) => t === "New" && pay[i] === "Cash").length;
    if (nNew < 20 || nNew > 28 || nCN < 5 || nCN > 9) continue;
    const emp = wait.filter((w) => w > WCUT).length / N8;
    if (Math.abs(emp - model) < 0.025 || Math.abs(emp - model) > 0.06) continue;
    return { type, pay, wait };
  }
  throw new Error("gen0610: no pharmacy data");
})();

// =====================================================================================================
// 1. Descriptive statistics [12]  (Lessons 6–7: measures, the IQR rule, |Z| > 3, Toolpak bins, shape)
// =====================================================================================================
const desc: DSection = (() => {
  const x = FARES;
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R = `$K$5:$K$${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Ride"); table(c, "K4", "Fare ($)", "center");
  col(c, "J", 5, x.map((_, i) => i + 1)); col(c, "K", 5, x);
  table(c, "M3", "Table 2"); table(c, "M4", "Bin ($)", "center"); table(c, "N4", "Frequency", "center");
  col(c, "M", 5, BINS); data(c, `M${5 + BINS.length}`, "More");

  // ---- numbers ----
  const m = mean(x), s = sdS(x), sP = s * Math.sqrt((N1 - 1) / N1), md = pctInc(x, 0.5);
  const q1 = pctInc(x, 0.25), q3 = pctInc(x, 0.75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  const q1e = pctExc(x, 0.25), q3e = pctExc(x, 0.75), iqre = q3e - q1e, loe = q1e - 1.5 * iqre, hie = q3e + 1.5 * iqre;
  const mx = Math.max(...x), zMax = (mx - m) / s;
  const out = sorted(x.filter((v) => v > hi || v < lo));
  const nOut = out.length, nExt = x.filter((v) => Math.abs((v - m) / s) > 3).length, nZ2 = x.filter((v) => Math.abs((v - m) / s) > 2).length;
  const freq = BINS.map((b, i) => x.filter((v) => (i === 0 || v > BINS[i - 1]) && v <= b).length);
  const half = BINS.map((b, i) => x.filter((v) => (i === 0 || v >= BINS[i - 1]) && v < b).length);
  const more = x.filter((v) => v > BINS[BINS.length - 1]).length;

  // ---- Q1 ----
  w.say(
    `A ride-share company took a random sample of ${N1} rides in one city last Friday evening.`,
    "Table 1 shows the fare of each ride, in dollars.",
  );
  w.skip();
  w.ask(1, "Find the mean, the median and the standard deviation of the fares, and their first and", "third quartiles. [3]");
  const a1 = { m: w.ans("Mean"), md: w.ans("Median"), s: w.ans("Standard deviation"), q1: w.ans("Q1"), q3: w.ans("Q3") };
  w.skip();
  // ---- Q2 ----
  w.ask(2,
    "Find the interquartile range and the limits Q1 − 1.5·IQR and Q3 + 1.5·IQR, and count the",
    "fares that are outliers by this rule. Then find the Z-score of the highest fare and count the",
    "fares that are extreme outliers (a Z-score greater than 3 or less than −3). [3]",
  );
  const a2 = { iqr: w.ans("IQR"), lo: w.ans("Lower limit"), hi: w.ans("Upper limit"), n: w.ans("Outliers (IQR rule)"), z: w.ans("Z of highest fare"), ext: w.ans("Extreme outliers") };
  w.skip();
  // ---- Q3 ----
  w.ask(3,
    "Your two counts in Question 2 are different. Which fares does each rule pick out, and why can",
    "the two rules disagree on the same data? [2]",
  );
  const a3 = w.box("Your answer");
  w.skip();
  // ---- Q4 ----
  w.ask(4,
    "Complete the Frequency column of Table 2 (N5:N13) with exactly the counts that the Data",
    "Analysis Toolpak's Histogram tool would give for these bins. Use COUNTIF or COUNTIFS. [2]",
  );
  w.skip();
  // ---- Q5 ----
  w.ask(5,
    "Picture the histogram of the frequencies in Table 2. Which describes it best? [1]",
    "A.   Symmetric and unimodal",
    "B.   Unimodal and right-skewed",
    "C.   Unimodal and left-skewed",
    "D.   Bimodal",
  );
  const a5 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  // ---- Q6 ----
  w.ask(6, "Compare the mean and the median of the fares. What do they tell you about the shape of the", "data, and why? [1]");
  const a6 = w.box("Your answer", 3);

  const freqParts: DPart[] = BINS.map((b, i) => part({
    label: `Frequency, bin ${b}`, cell: `N${5 + i}`, tone: "blue", answer: freq[i], tol: 0,
    formula: i === 0 ? `=COUNTIF(${R},"<="&M5)` : `=COUNTIFS(${R},">"&M${4 + i},${R},"<="&M${5 + i})`,
    explain: i === 0 ? `The first bin counts every fare ≤ $${b}: ${freq[i]}.` : `Fares > $${BINS[i - 1]} and ≤ $${b}: ${freq[i]} (the Toolpak counts a value equal to the limit in that bin).`,
    traps: [{ value: half[i], why: "Counted a bin as ≥ the previous limit and < its own; the Toolpak's bin counts values ≤ its limit and > the previous one." }],
  }));
  freqParts.push(part({
    label: "Frequency, More", cell: `N${5 + BINS.length}`, tone: "blue", answer: more, tol: 0, formula: `=COUNTIF(${R},">"&M${4 + BINS.length})`,
    explain: `More counts the fares above the last bin, $${BINS[BINS.length - 1]}: ${more}.`,
  }));

  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: `A ride-share company took a random sample of ${N1} rides in one city last Friday evening. Table 1 shows the fare of each ride, in dollars.` },
      { kind: "q", n: 1, text: "Find the mean, the median and the standard deviation of the fares, and their first and third quartiles.", points: 3 },
      { kind: "q", n: 2, text: "Find the interquartile range and the limits Q1 − 1.5·IQR and Q3 + 1.5·IQR, and count the fares that are outliers by this rule. Then find the Z-score of the highest fare and count the fares that are extreme outliers (a Z-score greater than 3 or less than −3).", points: 3 },
      { kind: "q", n: 3, text: "Your two counts in Question 2 are different. Which fares does each rule pick out, and why can the two rules disagree on the same data?", points: 2 },
      { kind: "q", n: 4, text: "Complete the Frequency column of Table 2 (N5:N13) with exactly the counts that the Data Analysis Toolpak's Histogram tool would give for these bins. Use COUNTIF or COUNTIFS.", points: 2 },
      { kind: "q", n: 5, text: "Which describes the histogram of the fares best? A. Symmetric and unimodal. B. Unimodal and right-skewed. C. Unimodal and left-skewed. D. Bimodal.", points: 1 },
      { kind: "q", n: 6, text: "Compare the mean and the median of the fares. What do they tell you about the shape of the data, and why?", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 7, 10: 11, 11: 3, 12: 10, 13: 12 },
    questions: [
      { n: 1, points: 3, lesson: 6, title: "Numerical descriptive measures", parts: [
        part({ label: "Mean", cell: a1.m, tone: "blue", answer: m, formula: `=AVERAGE(${R})`, explain: `AVERAGE of the ${N1} fares: ${r4(m)}.`, traps: [{ value: md, why: "That is the median; the mean is AVERAGE." }] }),
        part({ label: "Median", cell: a1.md, tone: "blue", answer: md, formula: `=MEDIAN(${R})`, explain: `MEDIAN: the middle of the sorted fares (the average of the 20th and 21st): ${r4(md)}.`, traps: [{ value: m, why: "That is the mean; the median is MEDIAN." }] }),
        part({ label: "Standard deviation", cell: a1.s, tone: "blue", answer: s, formula: `=STDEV.S(${R})`, explain: `STDEV.S: the rides are a sample, so divide by n − 1: ${r4(s)}.`,
          traps: [{ value: sP, why: "STDEV.P divides by n; a sample uses STDEV.S." }, { value: s * s, why: "That is the variance; the standard deviation is its square root." }] }),
        part({ label: "Q1", cell: a1.q1, tone: "blue", answer: q1, alts: excAlt(q1, q1e), formula: `=QUARTILE.INC(${R},1)`, explain: `QUARTILE.INC(fares, 1) = ${r4(q1)}; QUARTILE.EXC gives ${r4(q1e)}, also accepted.` }),
        part({ label: "Q3", cell: a1.q3, tone: "blue", answer: q3, alts: excAlt(q3, q3e), formula: `=QUARTILE.INC(${R},3)`, explain: `QUARTILE.INC(fares, 3) = ${r4(q3)}; QUARTILE.EXC gives ${r4(q3e)}, also accepted.` }),
      ] },
      { n: 2, points: 3, lesson: 6, title: "Outliers: the IQR rule and |Z| > 3", parts: [
        part({ label: "IQR", cell: a2.iqr, tone: "blue", answer: iqr, alts: excAlt(iqr, iqre), formula: `=${a1.q3}-${a1.q1}`, explain: `IQR = Q3 − Q1 = ${r4(q3)} − ${r4(q1)} = ${r4(iqr)} (${r4(iqre)} with .EXC quartiles, also accepted).`,
          traps: [{ value: mx - Math.min(...x), why: "That is the range (max − min), not Q3 − Q1." }] }),
        part({ label: "Lower limit", cell: a2.lo, tone: "blue", answer: lo, alts: excAlt(lo, loe), formula: `=${a1.q1}-1.5*${a2.iqr}`, explain: `Q1 − 1.5·IQR = ${r4(lo)}: no fare is below it.`,
          traps: [{ value: q1 - iqr, why: "Forgot the 1.5: Q1 − 1.5·IQR." }] }),
        part({ label: "Upper limit", cell: a2.hi, tone: "blue", answer: hi, alts: excAlt(hi, hie), formula: `=${a1.q3}+1.5*${a2.iqr}`, explain: `Q3 + 1.5·IQR = ${r4(hi)}: fares above it are outliers.`,
          traps: [{ value: q3 + iqr, why: "Forgot the 1.5: Q3 + 1.5·IQR." }] }),
        part({ label: "Outliers (IQR rule)", cell: a2.n, tone: "blue", answer: nOut, tol: 0, formula: `=COUNTIF(${R},">"&${a2.hi})+COUNTIF(${R},"<"&${a2.lo})`,
          explain: `Fares above ${r2(hi)} plus fares below ${r2(lo)}: ${nOut} (${out.map(money).join(", ")}), the same with .EXC quartiles.` }),
        part({ label: "Z of highest fare", cell: a2.z, tone: "blue", answer: zMax, formula: `=(MAX(${R})-${a1.m})/${a1.s}`,
          explain: `Z = (x − x̄)/S = (${mx} − ${r4(m)})/${r4(s)} = ${r4(zMax)}.`,
          traps: [{ value: (mx - m) / sP, why: "Used STDEV.P; the Z-score uses the sample S (STDEV.S)." }, { value: (mx - md) / s, why: "Subtracted the median; a Z-score is measured from the mean." }] }),
        part({ label: "Extreme outliers", cell: a2.ext, tone: "blue", answer: nExt, tol: 0, formula: `=COUNTIF(${R},">"&(${a1.m}+3*${a1.s}))+COUNTIF(${R},"<"&(${a1.m}-3*${a1.s}))`,
          explain: `|Z| > 3 means above x̄ + 3S = ${r2(m + 3 * s)} or below x̄ − 3S = ${r2(m - 3 * s)}: only ${money(mx)}, so ${nExt}.`,
          traps: [{ value: nZ2, why: "Counted |Z| > 2; an extreme outlier has |Z| > 3." }, { value: nOut, why: "That is the IQR-rule count; extreme outliers have |Z| > 3." }] }),
      ] },
      { n: 3, points: 2, lesson: 6, title: "Why the two outlier rules disagree", parts: [
        { label: "Why the rules disagree", cell: a3.cell, box: a3.box, tone: "pink", formula: "",
          answer: `The IQR rule flags the ${nOut} fares above ${money(hi)} (${out.map(money).join(", ")}), while |Z| > 3 flags only the highest, ${money(mx)} (Z = ${r2(zMax)}). The expensive rides themselves pull the mean up and make S larger, so their own Z-scores shrink; the quartiles hardly move when a few values are extreme, so the IQR rule still catches them. Outliers are subjective: different definitions give different answers.`,
          written: [
            `IQR rule: the ${nOut} fares above Q3 + 1.5·IQR = ${money(hi)} (${out.map(money).join(", ")}); none below the lower limit`,
            `|Z| > 3: only the highest fare, ${money(mx)} (Z ≈ ${r2(zMax)}); the others have Z below 3`,
            "The big fares inflate the mean and especially S, which shrinks their Z-scores; Q1 and Q3 barely change, so the IQR rule is less affected by the outliers",
            "Outliers are subjective: they are different definitions, so they can give different counts (the fares are real, not errors)",
          ],
          explain: "His Lesson 6 notes: outliers are subjective, with two common definitions (|Z| > 3, and outside Q1 − 1.5·IQR, Q3 + 1.5·IQR)." },
      ] },
      { n: 4, points: 2, lesson: 6, title: "Toolpak histogram bin counts", parts: freqParts },
      { n: 5, points: 1, lesson: 7, title: "The shape of the histogram", parts: [
        { label: "Which describes it best", cell: a5, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: `Frequencies ${[...freq, more].join(", ")}: one peak, pushed to the left (bins 15–20), with a long tail of expensive rides to the right. "If pushed to the left it is right skewed."` },
      ] },
      { n: 6, points: 1, lesson: 7, title: "Mean vs median and skew", parts: [
        { label: "Mean vs median", cell: a6.cell, box: a6.box, tone: "pink", formula: "",
          answer: `The mean (${money(m)}) is above the median (${money(md)}). A few long, expensive rides form a tail on the right that pulls the mean up but not the median, so the fares are right-skewed, as the histogram shows.`,
          written: [
            `Mean ≈ ${money(m)} is greater than the median ≈ ${money(md)}`,
            "The long right tail of expensive (airport-length) rides pulls the mean up; the median is not affected by them",
            "So the data are right-skewed (positively skewed), matching the histogram",
          ],
          explain: "Lesson 7: the long tail pulls the mean toward it, so mean > median suggests right skew." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Linear models [12]  (Lessons 7–8: R and TC lines, V and F from two points, breakeven, supply and demand)
// =====================================================================================================
const lin: DSection = (() => {
  const S = STALL;
  const c: Record<string, Cell> = {};
  const w = writer(c);
  table(c, "J3", "Table 3"); table(c, "J4", "Month"); table(c, "K4", "Jars sold", "center"); table(c, "L4", "Total cost ($)", "center");
  data(c, "J5", "June", "left"); data(c, "K5", S.q1); data(c, "L5", S.tc1);
  data(c, "J6", "August", "left"); data(c, "K6", S.q2); data(c, "L6", S.tc2);
  label(c, "J8", "Price ($)"); data(c, "K8", S.P);

  const V = (S.tc2 - S.tc1) / (S.q2 - S.q1), F = S.tc1 - V * S.q1;
  const prof = S.qP * (S.P - V) - F, be = F / (S.P - V), least = Math.ceil(be), bp = V + F / S.qLow;
  const QS = [0, 200, 400, 600, 800];
  const a = S.dm1 - S.b * S.p1, cc = S.s1 - S.d * S.p1, pe = (a - cc) / (S.d - S.b), qe = cc + S.d * pe;
  const sHigh = cc + S.d * S.pHigh, dHigh = a + S.b * S.pHigh;

  // ---- Q7 ----
  w.say(
    `A stall at a Saturday farmers market sells jars of local honey for $${S.P.toFixed(2)} a jar. Table 3`,
    "shows how many jars the stall sold, and its total cost, in two months of the summer.",
    "Assume the total cost is linear in the number of jars sold, TC = V·Q + F.",
  );
  w.skip();
  w.ask(7, "Find the variable cost V of each jar and the stall's fixed cost F per month. [2]");
  const a7 = { v: w.ans("Variable cost V"), f: w.ans("Fixed cost F") };
  w.skip();
  // ---- Q8 (Table 4 beside it) ----
  const t4 = w.row;
  table(c, `J${t4}`, "Table 4"); table(c, `J${t4 + 1}`, "Jars (Q)", "center"); table(c, `K${t4 + 1}`, "Revenue ($)", "center"); table(c, `L${t4 + 1}`, "Total cost ($)", "center");
  col(c, "J", t4 + 2, QS);
  w.ask(8, "Complete Table 4 with the stall's monthly revenue and total cost for each number of jars. [2]");
  w.skip();
  // ---- Q9 ----
  w.ask(9,
    `(a) How much profit does the stall make in a month in which it sells ${S.qP} jars? If it is a loss,`,
    "make your answer negative. (b) What is the least number of jars the stall must sell in a month",
    `to make a profit? (c) In a quiet month the stall sells only ${S.qLow} jars. What price per jar`,
    "would make it exactly break even that month? [3]",
  );
  const a9 = { p: w.ans(`(a) Profit, ${S.qP} jars`), q: w.ans("(b) Least number"), bp: w.ans("(c) Breakeven price") };
  w.skip();
  // ---- Q10 ----
  w.ask(10, "Explain what the slope and the intercept of the stall's total cost line mean for the stall. [2]");
  const a10 = w.box("Your answer");
  w.skip();
  // ---- Q11 (Table 5 beside it) ----
  const t5 = w.row;
  table(c, `J${t5}`, "Table 5"); table(c, `J${t5 + 1}`, "Price ($)", "center"); table(c, `K${t5 + 1}`, "Supply (jars)", "center"); table(c, `L${t5 + 1}`, "Demand (jars)", "center");
  data(c, `J${t5 + 2}`, S.p1); data(c, `K${t5 + 2}`, S.s1); data(c, `L${t5 + 2}`, S.dm1);
  data(c, `J${t5 + 3}`, S.p2); data(c, `K${t5 + 3}`, S.s2); data(c, `L${t5 + 3}`, S.dm2);
  const r1 = t5 + 2, r2_ = t5 + 3;
  w.say(
    "Table 5 shows, at two prices, how many jars of honey all the market's honey stalls together",
    "are willing to supply each Saturday, and how many jars buyers want. Assume both supply and",
    "demand are linear in the price.",
  );
  w.skip();
  w.ask(11, "Find the slopes of the supply and the demand lines (jars per $1 of price), the equilibrium", "price, and the number of jars sold at that price. [2]");
  const a11 = { d: w.ans("Supply slope"), b: w.ans("Demand slope"), pe: w.ans("Equilibrium price"), qe: w.ans("Equilibrium quantity") };
  w.skip();
  // ---- Q12 ----
  w.ask(12, `If every honey stall charged ${money(S.pHigh)} a jar, would there be a shortage or a surplus of honey?`, "Explain. [1]");
  const a12 = w.box("Your answer", 3);

  const rows: DPart[] = [];
  QS.forEach((q, i) => {
    const r = t4 + 2 + i;
    rows.push(part({ label: `Revenue, Q = ${q}`, cell: `K${r}`, tone: "blue", answer: S.P * q, formula: `=J${r}*$K$8`, explain: i === 0 ? `R = P·Q = ${S.P} × Q, filled down (Q = 0: ${r2(S.P * q)}).` : `${S.P} × ${q} = ${r2(S.P * q)}.` }));
    rows.push(part({ label: `Total cost, Q = ${q}`, cell: `L${r}`, tone: "blue", answer: V * q + F, formula: `=$${a7.v.replace(/(\d+)/, "$$$1")}*J${r}+$${a7.f.replace(/(\d+)/, "$$$1")}`,
      explain: i === 0 ? `TC = V·Q + F with your V and F (Q = 0: TC = F = ${r2(F)}).` : `${r2(V)} × ${q} + ${r2(F)} = ${r2(V * q + F)}.`,
      traps: q ? [{ value: V * q, why: "Left out the fixed cost F." }] : [{ value: 0, why: "At Q = 0 the stall still pays the fixed cost F." }] }));
  });

  return {
    tab: "Linear models", title: "Linear models",
    items: [
      { kind: "lead", text: `A stall at a Saturday farmers market sells jars of local honey for $${S.P.toFixed(2)} a jar. Table 3 shows how many jars the stall sold, and its total cost, in two months of the summer. Assume the total cost is linear in the number of jars sold, TC = V·Q + F.` },
      { kind: "q", n: 7, text: "Find the variable cost V of each jar and the stall's fixed cost F per month.", points: 2 },
      { kind: "q", n: 8, text: "Complete Table 4 with the stall's monthly revenue and total cost for each number of jars.", points: 2 },
      { kind: "q", n: 9, text: `(a) How much profit does the stall make in a month in which it sells ${S.qP} jars? If it is a loss, make your answer negative. (b) What is the least number of jars the stall must sell in a month to make a profit? (c) In a quiet month the stall sells only ${S.qLow} jars. What price per jar would make it exactly break even that month?`, points: 3 },
      { kind: "q", n: 10, text: "Explain what the slope and the intercept of the stall's total cost line mean for the stall.", points: 2 },
      { kind: "lead", text: "Table 5 shows, at two prices, how many jars of honey all the market's honey stalls together are willing to supply each Saturday, and how many jars buyers want. Assume both supply and demand are linear in the price." },
      { kind: "q", n: 11, text: "Find the slopes of the supply and the demand lines (jars per $1 of price), the equilibrium price, and the number of jars sold at that price.", points: 2 },
      { kind: "q", n: 12, text: `If every honey stall charged ${money(S.pHigh)} a jar, would there be a shortage or a surplus of honey? Explain.`, points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 10, 10: 13, 11: 15 },
    questions: [
      { n: 7, points: 2, lesson: 8, title: "V and F from two points", parts: [
        part({ label: "Variable cost V", cell: a7.v, tone: "blue", answer: V, formula: "=(L6-L5)/(K6-K5)", explain: `Slope = (TC₂ − TC₁)/(Q₂ − Q₁) = (${S.tc2} − ${S.tc1})/(${S.q2} − ${S.q1}) = ${r4(V)} dollars a jar.`,
          traps: [{ value: (S.q2 - S.q1) / (S.tc2 - S.tc1), why: "Divided the wrong way: slope = change in TC / change in Q." }, { value: S.tc1 / S.q1, why: "That is the average cost per jar in June, which includes the fixed cost." }] }),
        part({ label: "Fixed cost F", cell: a7.f, tone: "blue", answer: F, formula: `=L5-${a7.v}*K5`, explain: `Intercept = TC₁ − V·Q₁ = ${S.tc1} − ${r4(V)} × ${S.q1} = ${r2(F)}.`,
          traps: [{ value: S.tc1, why: "That is June's total cost; F is what is left after taking away V·Q." }] }),
      ] },
      { n: 8, points: 2, lesson: 7, title: "Revenue and total cost table", parts: rows },
      { n: 9, points: 3, lesson: 8, title: "Profit, least number, breakeven price", parts: [
        part({ label: `Profit, ${S.qP} jars`, cell: a9.p, tone: "blue", answer: prof, formula: `=${S.qP}*(K8-${a7.v})-${a7.f}`,
          explain: `Profit = Q(P − V) − F = ${S.qP} × ${r4(S.P - V)} − ${r2(F)} = ${r2(prof)}.`,
          traps: [{ value: S.qP * S.P - F, why: "Left out the cost of each jar: profit = Q(P − V) − F." }, { value: S.qP * (S.P - V), why: "Forgot to take away the fixed cost F." }] }),
        part({ label: "Least number", cell: a9.q, tone: "blue", answer: least, tol: 0, formula: `=ROUNDUP(${a7.f}/(K8-${a7.v}),0)`,
          explain: `Breakeven Q = F/(P − V) = ${r2(F)}/${r4(S.P - V)} = ${r4(be)}; a profit needs more than that, so round up: ${least}.`,
          traps: [{ value: Math.floor(be), why: `Rounded down: ${Math.floor(be)} jars still make a loss.` }, { value: be, why: "That is the exact breakeven; the answer is a whole number of jars above it." }] }),
        part({ label: "Breakeven price", cell: a9.bp, tone: "blue", answer: bp, formula: `=${a7.v}+${a7.f}/${S.qLow}`,
          explain: `Break even when ${S.qLow}·P = ${S.qLow}·V + F, so P = V + F/${S.qLow} = ${r4(V)} + ${r2(F)}/${S.qLow} = ${r4(bp)}.`,
          traps: [{ value: F / S.qLow, why: "Covered only the fixed cost; each jar also costs V to make." }, { value: S.P + F / S.qLow, why: "Added F/Q to the old price; the price must cover V + F/Q." }] }),
      ] },
      { n: 10, points: 2, lesson: 7, title: "Slope and intercept of the cost line", parts: [
        { label: "Slope and intercept", cell: a10.cell, box: a10.box, tone: "pink", formula: "",
          answer: `The slope is the variable cost V = ${money(V)}: each extra jar the stall sells adds ${money(V)} to its total cost (the honey, the jar, the label). The intercept is the fixed cost F = ${money(F)}: what the stall pays each month even if it sells no jars at all (its pitch fee, insurance and so on).`,
          written: [
            `Slope = V ≈ ${money(V)}: the extra cost of each additional jar (honey, jar, label)`,
            `Intercept = F ≈ ${money(F)}: the total cost when Q = 0, paid each month whatever the stall sells (pitch fee, insurance)`,
            `Each jar sold at ${money(S.P)} covers its own V and puts ${money(S.P - V)} toward F`,
          ],
          explain: "Lesson 7: TC = V·Q + F, a line with slope V (the cost of each unit) and intercept F (the fixed cost)." },
      ] },
      { n: 11, points: 2, lesson: 8, title: "Supply and demand equilibrium", parts: [
        part({ label: "Supply slope", cell: a11.d, tone: "blue", answer: S.d, formula: `=(K${r2_}-K${r1})/(J${r2_}-J${r1})`, explain: `(${S.s2} − ${S.s1})/(${S.p2} − ${S.p1}) = ${S.d} more jars supplied for each extra dollar.`,
          traps: [{ value: 1 / S.d, why: "Divided the wrong way: change in quantity / change in price." }] }),
        part({ label: "Demand slope", cell: a11.b, tone: "blue", answer: S.b, formula: `=(L${r2_}-L${r1})/(J${r2_}-J${r1})`, explain: `(${S.dm2} − ${S.dm1})/(${S.p2} − ${S.p1}) = ${S.b}: demand falls as the price rises.`,
          traps: [{ value: -S.b, why: "Lost the sign: demand falls as the price rises, so its slope is negative." }] }),
        part({ label: "Equilibrium price", cell: a11.pe, tone: "blue", answer: pe, formula: `=((L${r1}-${a11.b}*J${r1})-(K${r1}-${a11.d}*J${r1}))/(${a11.d}-${a11.b})`,
          explain: `Demand = a + bP with a = ${a}, supply = c + dP with c = ${cc}; supply = demand at P_E = (a − c)/(d − b) = ${r4(pe)}.`,
          traps: [{ value: (a - cc) / (S.d + S.b), why: "Used d + b: P_E = (a − c)/(d − b), and b is negative." }] }),
        part({ label: "Equilibrium quantity", cell: a11.qe, tone: "blue", answer: qe, formula: `=K${r1}+${a11.d}*(${a11.pe}-J${r1})`,
          explain: `Put P_E into either line: ${cc} + ${S.d} × ${r4(pe)} = ${r4(qe)} jars.` }),
      ] },
      { n: 12, points: 1, lesson: 8, title: "Shortage or surplus", parts: [
        { label: "Shortage or surplus", cell: a12.cell, box: a12.box, tone: "pink", formula: "",
          answer: `A surplus. ${money(S.pHigh)} is above the equilibrium price of ${money(pe)}: at ${money(S.pHigh)} sellers supply ${r2(sHigh)} jars but buyers want only ${r2(dHigh)}, so about ${r2(sHigh - dHigh)} jars go unsold and stalls would have to cut their prices toward ${money(pe)}.`,
          written: [
            `Surplus: ${money(S.pHigh)} is above the equilibrium price ≈ ${money(pe)}`,
            `At ${money(S.pHigh)} supply = ${r2(sHigh)} jars but demand = ${r2(dHigh)} jars, so about ${r2(sHigh - dHigh)} jars are left unsold`,
            "Sellers would lower their prices toward the equilibrium price",
          ],
          explain: "Above P_E supply rises and demand falls, so supply exceeds demand." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Probability [12]  (Lessons 8–9: E[X], Var[X], SD; not/or/given, independence; empirical with COUNTIFS)
// =====================================================================================================
const prob: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  // Table 6: X, Pr(X = x), (x − E[X])²
  table(c, "J3", "Table 6"); table(c, "J4", "x", "center"); table(c, "K4", "Pr(X=x)", "center"); table(c, "L4", "(x − E[X])²", "center");
  col(c, "J", 5, PASS_X); col(c, "K", 5, PASS_P);
  const EX = sum(PASS_X.map((x, i) => x * PASS_P[i]));
  const VX = sum(PASS_X.map((x, i) => PASS_P[i] * (x - EX) ** 2));
  const EX2 = sum(PASS_X.map((x, i) => PASS_P[i] * x * x));

  // ---- Q13 ----
  w.say(
    "The number of passengers X on a ride booked through the ride-share app is a random variable",
    "with the probability distribution in Table 6.",
  );
  w.skip();
  w.ask(13, "Find E[X]. Then complete the last column of Table 6 and use it to find Var[X] and the", "standard deviation of X. [3]");
  const a13 = { e: w.ans("E[X]"), v: w.ans("Var[X]"), s: w.ans("Std dev of X") };
  w.skip();
  // ---- Q14 ----
  w.ask(14, `No ride carries ${r2(EX)} passengers. So what does your E[X] tell the company? [1]`);
  const a14 = w.box("Your answer", 3);
  w.skip();
  // ---- Q15 (Table 7 beside it) ----
  const t7 = w.row;
  table(c, `J${t7}`, "Table 7"); table(c, `J${t7 + 1}`, "Type"); table(c, `K${t7 + 1}`, "Day", "center"); table(c, `L${t7 + 1}`, "Night", "center");
  TYPES.forEach((t, i) => { data(c, `J${t7 + 2 + i}`, t, "left"); data(c, `K${t7 + 2 + i}`, JOINT[i][0]); data(c, `L${t7 + 2 + i}`, JOINT[i][1]); });
  const rS = t7 + 2, rXL = t7 + 3, rSh = t7 + 4;
  w.say(
    "Table 7 gives the probability that a ride booked through the app is of each type and is taken",
    "by day or at night. For example, the probability that a ride is a Standard ride taken by day is",
    `${JOINT[0][0]}. Write Night for the event that a ride is taken at night, XL for the event that it`,
    "is an XL ride, and Shared for the event that it is a Shared ride.",
  );
  w.skip();
  w.ask(15, "Find Pr(Night), Pr(XL or Night) and Pr(Night given Shared). Are XL and Night independent? [3]");
  const a15 = { n: w.ans("Pr(Night)"), or: w.ans("Pr(XL or Night)"), g: w.ans("Pr(Night given Shared)"), ind: w.ans("Independent?", "Write Yes or No") };
  w.skip();
  // ---- Q16 ----
  w.ask(16,
    "A manager says: \"Shared rides at night are rare, so Shared and Night are mutually exclusive,",
    "and that is the same as being independent.\" Explain what is wrong with this. [2]",
  );
  const a16 = w.box("Your answer");
  w.skip();
  // ---- Q17 (Table 8 beside it) ----
  const t8 = w.row;
  table(c, `J${t8}`, "Table 8"); table(c, `J${t8 + 1}`, "Rx"); table(c, `K${t8 + 1}`, "Type"); table(c, `L${t8 + 1}`, "Payment"); table(c, `M${t8 + 1}`, "Wait (min)", "center");
  const f8 = t8 + 2, l8 = t8 + 1 + N8;
  col(c, "J", f8, RX.type.map((_, i) => i + 1)); col(c, "K", f8, RX.type, "left"); col(c, "L", f8, RX.pay, "left"); col(c, "M", f8, RX.wait);
  const RT = `$K$${f8}:$K$${l8}`, RP = `$L$${f8}:$L$${l8}`, RW = `$M$${f8}:$M$${l8}`;
  w.say(
    `A pharmacy recorded ${N8} prescriptions picked at random from last month. Table 8 shows whether`,
    "each was a new prescription or a refill, how the customer paid, and how many minutes the",
    "customer waited for it. Use the empirical probabilities implied by the sample.",
  );
  w.skip();
  w.ask(17,
    "Find the probability that a prescription is a refill, the probability that a customer pays cash",
    `given that the prescription is new, and the probability that a customer waits more than ${WCUT}`,
    "minutes. [3]",
  );
  const a17 = { r: w.ans("Pr(Refill)"), cn: w.ans("Pr(Cash given New)"), w: w.ans(`Pr(Wait > ${WCUT})`) };

  // ---- numbers ----
  const pN = JOINT[0][1] + JOINT[1][1] + JOINT[2][1], pXL = JOINT[1][0] + JOINT[1][1], pS = JOINT[2][0] + JOINT[2][1];
  const pXLorN = pXL + pN - JOINT[1][1], pNgS = JOINT[2][1] / pS;
  const indep = Math.abs(JOINT[1][1] - pXL * pN) < 1e-12;
  const nRef = RX.type.filter((t) => t === "Refill").length, nNew = N8 - nRef;
  const nCN = RX.type.filter((t, i) => t === "New" && RX.pay[i] === "Cash").length, nCash = RX.pay.filter((p) => p === "Cash").length;
  const nW = RX.wait.filter((x) => x > WCUT).length;
  const colParts: DPart[] = PASS_X.map((x, i) => part({
    label: `(x − E[X])², x = ${x}`, cell: `L${5 + i}`, tone: "blue", answer: (x - EX) ** 2, formula: `=(J${5 + i}-$D$${a13.e.slice(1)})^2`,
    explain: i === 0 ? `=(J5-$D$${a13.e.slice(1)})^2 filled down: (${x} − ${r4(EX)})² = ${r4((x - EX) ** 2)}.` : `(${x} − ${r4(EX)})² = ${r4((x - EX) ** 2)}.`,
    traps: [{ value: x - EX, why: "Forgot to square: (x − E[X])²." }],
  }));

  return {
    tab: "Probability", title: "Probability",
    items: [
      { kind: "lead", text: "The number of passengers X on a ride booked through the ride-share app is a random variable with the probability distribution in Table 6." },
      { kind: "q", n: 13, text: "Find E[X]. Then complete the last column of Table 6 and use it to find Var[X] and the standard deviation of X.", points: 3 },
      { kind: "q", n: 14, text: `No ride carries ${r2(EX)} passengers. So what does your E[X] tell the company?`, points: 1 },
      { kind: "lead", text: "Table 7 gives the probability that a ride booked through the app is of each type and is taken by day or at night. Write Night for the event that a ride is taken at night, XL for the event that it is an XL ride, and Shared for the event that it is a Shared ride." },
      { kind: "q", n: 15, text: "Find Pr(Night), Pr(XL or Night) and Pr(Night given Shared). Are the events XL and Night independent?", points: 3 },
      { kind: "q", n: 16, text: "A manager says: \"Shared rides at night are rare, so Shared and Night are mutually exclusive, and that is the same as being independent.\" Explain what is wrong with this.", points: 2 },
      { kind: "lead", text: `A pharmacy recorded ${N8} prescriptions picked at random from last month. Table 8 shows whether each was a new prescription or a refill, how the customer paid, and how many minutes the customer waited for it. Use the empirical probabilities implied by the sample.` },
      { kind: "q", n: 17, text: `Find the probability that a prescription is a refill, the probability that a customer pays cash given that the prescription is new, and the probability that a customer waits more than ${WCUT} minutes.`, points: 3 },
    ],
    cells: c, widths: { ...WIDTHS, 2: 23, 9: 9, 10: 11, 11: 12, 12: 11 },
    questions: [
      { n: 13, points: 3, lesson: 9, title: "E[X], Var[X] and the standard deviation", parts: [
        part({ label: "E[X]", cell: a13.e, tone: "blue", answer: EX, formula: "=SUMPRODUCT(J5:J8,K5:K8)", explain: `E[X] = Σ x·Pr(X=x) = SUMPRODUCT(values, probabilities) = ${r4(EX)}.`,
          traps: [{ value: mean(PASS_X), why: "The plain average of 1–4; weight each value by its probability." }] }),
        ...colParts,
        part({ label: "Var[X]", cell: a13.v, tone: "blue", answer: VX, formula: "=SUMPRODUCT(L5:L8,K5:K8)", explain: `Var[X] = Σ (x − E[X])²·Pr(X=x) = ${r4(VX)}.`,
          traps: [{ value: EX2, why: "That is E[X²]; Var[X] = Σ (x − E[X])²·Pr(X=x)." }, { value: sum(PASS_X.map((x) => (x - EX) ** 2)), why: "Added the (x − E[X])² column without weighting by the probabilities." }] }),
        part({ label: "Std dev of X", cell: a13.s, tone: "blue", answer: Math.sqrt(VX), formula: `=SQRT(${a13.v})`, explain: `Standard deviation = √Var[X] = ${r4(Math.sqrt(VX))}.`,
          traps: [{ value: VX, why: "That is the variance; the standard deviation is its square root." }] }),
      ] },
      { n: 14, points: 1, lesson: 9, title: "What E[X] means", parts: [
        { label: "What E[X] means", cell: a14.cell, box: a14.box, tone: "pink", formula: "",
          answer: `E[X] = ${r2(EX)} is the long-run average number of passengers per ride: no single ride has ${r2(EX)} passengers, but over many rides the average gets close to it, so 1,000 rides carry about ${Math.round(1000 * EX)} passengers.`,
          written: [
            `E[X] ≈ ${r2(EX)} is the long-run average number of passengers per ride, not a value X can take`,
            `Over many rides the average approaches it: e.g. 1,000 rides carry about ${Math.round(1000 * EX)} passengers`,
          ],
          explain: "Lesson 9: the simulated average of many trials gets close to E[X] (his 1000 dice rolls averaged 3.574 against 3.5)." },
      ] },
      { n: 15, points: 3, lesson: 9, title: "Not, or, given and independence", parts: [
        part({ label: "Pr(Night)", cell: a15.n, tone: "blue", answer: pN, formula: `=SUM(L${rS}:L${rSh})`, explain: `Add the Night column: ${JOINT.map((r) => r[1]).join(" + ")} = ${r4(pN)}.`,
          traps: [{ value: JOINT[0][1], why: "That is only Standard rides at night; add the whole Night column." }] }),
        part({ label: "Pr(XL or Night)", cell: a15.or, tone: "blue", answer: pXLorN, formula: `=K${rXL}+L${rXL}+${a15.n}-L${rXL}`, explain: `Pr(XL) + Pr(Night) − Pr(XL and Night) = ${r4(pXL)} + ${r4(pN)} − ${JOINT[1][1]} = ${r4(pXLorN)}.`,
          traps: [{ value: pXL + pN, why: "Counted XL rides at night twice: subtract Pr(XL and Night)." }, { value: JOINT[1][1], why: "That is Pr(XL and Night), not 'or'." }] }),
        part({ label: "Pr(Night given Shared)", cell: a15.g, tone: "blue", answer: pNgS, formula: `=L${rSh}/(K${rSh}+L${rSh})`, explain: `Pr(Shared and Night)/Pr(Shared) = ${JOINT[2][1]}/${r4(pS)} = ${r4(pNgS)}.`,
          traps: [{ value: JOINT[2][1], why: "That is Pr(Shared and Night); divide by Pr(Shared)." }, { value: JOINT[2][1] / pN, why: "That is Pr(Shared given Night): divide by Pr(Shared), the event you are given." }] }),
        { label: "Independent?", cell: a15.ind, tone: "pink", options: YN, answer: indep ? "Yes" : "No", formula: indep ? "\"Yes\"" : "\"No\"",
          explain: `Pr(XL and Night) = ${JOINT[1][1]} and Pr(XL)·Pr(Night) = ${r4(pXL)} × ${r4(pN)} = ${r4(pXL * pN)}: ${indep ? `equal, so independent (Pr(Night given XL) = ${r4(JOINT[1][1] / pXL)} = Pr(Night))` : "not equal, so not independent"}.` },
      ] },
      { n: 16, points: 2, lesson: 9, title: "Mutually exclusive vs independent", parts: [
        { label: "Mutually exclusive vs independent", cell: a16.cell, box: a16.box, tone: "pink", formula: "",
          answer: `Both claims are wrong. Mutually exclusive means Pr(Shared and Night) = 0, but Pr(Shared and Night) = ${JOINT[2][1]}: rare is not impossible. Independent means Pr(Night given Shared) = Pr(Night), but Pr(Night given Shared) = ${r2(pNgS)} while Pr(Night) = ${r2(pN)}, so Shared and Night are dependent: a shared ride is less likely to be at night. The two ideas are different (mutually exclusive events with positive probabilities are never independent).`,
          written: [
            `Not mutually exclusive: Pr(Shared and Night) = ${JOINT[2][1]} ≠ 0 (rare is not impossible)`,
            `Not independent: Pr(Night given Shared) = ${r2(pNgS)} ≠ Pr(Night) = ${r2(pN)} (or Pr(Shared)·Pr(Night) = ${r4(pS * pN)} ≠ ${JOINT[2][1]})`,
            "The two ideas are different: mutually exclusive is Pr(A and B) = 0, independent is Pr(A given B) = Pr(A)",
          ],
          explain: "Lesson 9: mutually exclusive if Pr(A and B) = 0; independent if Pr(A given B) = Pr(A)." },
      ] },
      { n: 17, points: 3, lesson: 8, title: "Empirical probability with COUNTIFS", parts: [
        part({ label: "Pr(Refill)", cell: a17.r, tone: "blue", answer: nRef / N8, format: "prob", tol: 1e-6, formula: `=COUNTIF(${RT},"Refill")/COUNTA(${RT})`,
          explain: `${nRef} refills out of ${N8}: ${r4(nRef / N8)}.`, traps: [{ value: nRef, why: "That is the count; the probability divides by the 60 prescriptions." }, { value: nNew / N8, why: "That is Pr(New)." }] }),
        part({ label: "Pr(Cash given New)", cell: a17.cn, tone: "blue", answer: nCN / nNew, format: "prob", tol: 1e-6, formula: `=COUNTIFS(${RT},"New",${RP},"Cash")/COUNTIF(${RT},"New")`,
          explain: `Only the ${nNew} new prescriptions count, and ${nCN} of them were paid in cash: ${nCN}/${nNew} = ${r4(nCN / nNew)}.`,
          traps: [{ value: nCN / N8, why: "That is Pr(Cash and New); given New, divide by the number of new prescriptions." }, { value: nCN / nCash, why: "That is Pr(New given Cash): divide by the new prescriptions." }, { value: nCash / N8, why: "That is Pr(Cash) for everyone; the question is given New." }] }),
        part({ label: `Pr(Wait > ${WCUT})`, cell: a17.w, tone: "blue", answer: nW / N8, format: "prob", tol: 1e-6, formula: `=COUNTIF(${RW},">${WCUT}")/COUNT(${RW})`,
          explain: `${nW} of the ${N8} waits are over ${WCUT} minutes: ${r4(nW / N8)}.`, traps: [{ value: 1 - nW / N8, why: `That is the share waiting ${WCUT} minutes or less.` }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Normal distribution [9]  (Lesson 10: NORM.DIST, NORM.INV, Z-scores, the empirical rule, continuous X)
// =====================================================================================================
const normal: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  label(c, "J3", "Mean (min)"); data(c, "K3", WMU);
  label(c, "J4", "Std dev (min)"); data(c, "K4", WSD);
  const LO = 10, ZW = 27, TOP5 = 0.95, K = 3;
  const pLo = nd(LO, WMU, WSD), pHi = 1 - nd(WCUT, WMU, WSD), pMid = nd(WCUT, WMU, WSD) - nd(LO, WMU, WSD), pAll = nd(WCUT, WMU, WSD) ** K;
  const z = (ZW - WMU) / WSD, cut = WMU + WSD * normInv(TOP5);
  const emp = RX.wait.filter((x) => x > WCUT).length / N8;

  // ---- Q18 ----
  w.say(
    "From a year of records, the pharmacy in Table 8 (Probability tab) knows that the time X, in",
    `minutes, that a customer waits for a prescription is normally distributed with mean ${WMU} minutes`,
    `and standard deviation ${WSD} minutes. The mean and standard deviation are in K3 and K4.`,
  );
  w.skip();
  w.ask(18,
    `What is the probability that a customer waits less than ${LO} minutes? More than ${WCUT} minutes?`,
    `Between ${LO} and ${WCUT} minutes? If ${K} customers' waits are independent, what is the probability`,
    `that all ${K} wait less than ${WCUT} minutes? [3]`,
  );
  const a18 = { lo: w.ans(`Pr(X < ${LO})`), hi: w.ans(`Pr(X > ${WCUT})`), mid: w.ans(`Pr(${LO} < X < ${WCUT})`), all: w.ans(`All ${K} under ${WCUT}`) };
  w.skip();
  // ---- Q19 ----
  w.ask(19,
    `A customer waited ${ZW} minutes. What is the Z-score of this wait? The pharmacy gives a voucher`,
    "to the 5% of customers who wait the longest. How long must a customer wait to get one? [2]",
  );
  const a19 = { z: w.ans(`Z-score of ${ZW} min`), cut: w.ans("Wait for a voucher") };
  w.skip();
  // ---- Q20 ----
  w.ask(20,
    `Without Excel: about what percentage of customers wait between ${WMU - 2 * WSD} and ${WMU + 2 * WSD} minutes? [1]`,
    "A.   About 50%",
    "B.   About 68%",
    "C.   About 95%",
    "D.   About 99.7%",
  );
  const a20 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  // ---- Q21 ----
  w.ask(21,
    `A customer says: "The most likely wait is the mean, so the probability of waiting exactly ${WMU}`,
    "minutes must be the biggest of all.\" What is that probability? Explain. [2]",
  );
  const a21 = w.box("Your answer");
  w.skip();
  // ---- Q22 ----
  w.ask(22,
    `In Question 17 you found the proportion of sampled customers who waited more than ${WCUT} minutes,`,
    "and in Question 18 the normal model's probability of the same thing. Must the two be the same?",
    "Explain. [1]",
  );
  const a22 = w.box("Your answer", 3);

  const pNear = nd(WMU + 0.5, WMU, WSD) - nd(WMU - 0.5, WMU, WSD);
  return {
    tab: "Normal distribution", title: "Normal distribution",
    items: [
      { kind: "lead", text: `From a year of records, the pharmacy in Table 8 knows that the time X, in minutes, that a customer waits for a prescription is normally distributed with mean ${WMU} minutes and standard deviation ${WSD} minutes.` },
      { kind: "q", n: 18, text: `What is the probability that a customer waits less than ${LO} minutes? More than ${WCUT} minutes? Between ${LO} and ${WCUT} minutes? If ${K} customers' waits are independent, what is the probability that all ${K} wait less than ${WCUT} minutes?`, points: 3 },
      { kind: "q", n: 19, text: `A customer waited ${ZW} minutes. What is the Z-score of this wait? The pharmacy gives a voucher to the 5% of customers who wait the longest. How long must a customer wait to get one?`, points: 2 },
      { kind: "q", n: 20, text: `Without Excel: about what percentage of customers wait between ${WMU - 2 * WSD} and ${WMU + 2 * WSD} minutes? A. About 50%. B. About 68%. C. About 95%. D. About 99.7%.`, points: 1 },
      { kind: "q", n: 21, text: `A customer says: "The most likely wait is the mean, so the probability of waiting exactly ${WMU} minutes must be the biggest of all." What is that probability? Explain.`, points: 2 },
      { kind: "q", n: 22, text: `In Question 17 you found the proportion of sampled customers who waited more than ${WCUT} minutes, and in Question 18 the normal model's probability of the same thing. Must the two be the same? Explain.`, points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 14, 10: 8 },
    questions: [
      { n: 18, points: 3, lesson: 10, title: "Normal probabilities with NORM.DIST", parts: [
        part({ label: `Pr(X < ${LO})`, cell: a18.lo, tone: "blue", format: "prob", answer: pLo, formula: `=NORM.DIST(${LO},K3,K4,TRUE)`, explain: `Left tail: NORM.DIST(${LO}, ${WMU}, ${WSD}, TRUE) = ${r4(pLo)}.`,
          traps: [{ value: 1 - pLo, why: "That is the right tail; 'less than' is NORM.DIST(…, TRUE) itself." }] }),
        part({ label: `Pr(X > ${WCUT})`, cell: a18.hi, tone: "blue", format: "prob", answer: pHi, formula: `=1-NORM.DIST(${WCUT},K3,K4,TRUE)`, explain: `Right tail: 1 − NORM.DIST(${WCUT}, ${WMU}, ${WSD}, TRUE) = ${r4(pHi)}.`,
          traps: [{ value: 1 - pHi, why: "That is the left tail; 'more than' is 1 − NORM.DIST(…, TRUE)." }] }),
        part({ label: `Pr(${LO} < X < ${WCUT})`, cell: a18.mid, tone: "blue", format: "prob", answer: pMid, formula: `=NORM.DIST(${WCUT},K3,K4,TRUE)-NORM.DIST(${LO},K3,K4,TRUE)`,
          explain: `NORM.DIST(${WCUT}, …) − NORM.DIST(${LO}, …) = ${r4(nd(WCUT, WMU, WSD))} − ${r4(pLo)} = ${r4(pMid)}.`,
          traps: [{ value: pLo + pHi, why: "That is the chance of being outside the range; between = 1 − both tails." }, { value: nd(WCUT, WMU, WSD), why: `That is Pr(X < ${WCUT}); take away Pr(X < ${LO}).` }] }),
        part({ label: `All ${K} under ${WCUT}`, cell: a18.all, tone: "blue", format: "prob", answer: pAll, formula: `=NORM.DIST(${WCUT},K3,K4,TRUE)^${K}`,
          explain: `Each wait is under ${WCUT} with probability ${r4(nd(WCUT, WMU, WSD))}; independent, so multiply: ${r4(nd(WCUT, WMU, WSD))}^${K} = ${r4(pAll)}.`,
          traps: [{ value: nd(WCUT, WMU, WSD), why: `That is one customer; for all ${K} independent customers raise it to the power ${K}.` }, { value: K * nd(WCUT, WMU, WSD), why: "Added instead of multiplying: independent events multiply." }] }),
      ] },
      { n: 19, points: 2, lesson: 10, title: "A Z-score and NORM.INV", parts: [
        part({ label: `Z-score of ${ZW} min`, cell: a19.z, tone: "blue", answer: z, formula: `=(${ZW}-K3)/K4`, explain: `Z = (x − μ)/σ = (${ZW} − ${WMU})/${WSD} = ${r4(z)}: ${r2(z)} standard deviations above the mean.`,
          traps: [{ value: (ZW - WMU) / (WSD * WSD), why: "Divided by the variance; divide by the standard deviation." }, { value: nd(ZW, WMU, WSD), why: "That is the probability below 27 minutes, not the Z-score." }] }),
        part({ label: "Wait for a voucher", cell: a19.cut, tone: "blue", answer: cut, formula: `=NORM.INV(${TOP5},K3,K4)`, explain: `The longest 5% are above the 95th percentile: NORM.INV(0.95, ${WMU}, ${WSD}) = ${r4(cut)} minutes.`,
          traps: [{ value: WMU + WSD * normInv(0.05), why: "NORM.INV(0.05, …) is the shortest 5%; the longest 5% start at NORM.INV(0.95, …)." }, { value: normInv(0.95), why: "That is the Z value; NORM.INV(0.95, mean, sd) gives the minutes." }] }),
      ] },
      { n: 20, points: 1, lesson: 10, title: "The empirical rule", parts: [
        { label: "About what percentage", cell: a20, tone: "pink", options: ABCD, answer: "C", formula: "\"C\"",
          explain: `${WMU - 2 * WSD} and ${WMU + 2 * WSD} are μ ± 2σ, and about 95% of a normal distribution lies within 2 standard deviations of the mean (exactly ${pct(nd(WMU + 2 * WSD, WMU, WSD) - nd(WMU - 2 * WSD, WMU, WSD))}).` },
      ] },
      { n: 21, points: 2, lesson: 10, title: "A single value has probability 0", parts: [
        { label: "Pr(X = mean)", cell: a21.cell, box: a21.box, tone: "pink", formula: "",
          answer: `It is 0. The wait is a continuous random variable, so probabilities are areas under the density curve, and a single value like exactly ${WMU} minutes (all decimal places) has no width and so no area. The curve is highest at ${WMU}, so waits near ${WMU} are the most likely: for example Pr(${WMU - 0.5} < X < ${WMU + 0.5}) = ${r4(pNear)}.`,
          written: [
            `Pr(X = ${WMU}) = 0`,
            "The wait is continuous: probabilities are areas under the density, and a single value has no width, so no area",
            `The density is highest at the mean, so waits close to ${WMU} are the most likely (e.g. Pr(${WMU - 0.5} < X < ${WMU + 0.5}) ≈ ${r2(pNear)})`,
          ],
          explain: "Lesson 10: for a continuous random variable Pr(a < X < b) is the area under p(x), and single values have probability 0 (the arrow on the 100 cm stick)." },
      ] },
      { n: 22, points: 1, lesson: 10, title: "Empirical vs model probability", parts: [
        { label: "Must they be the same", cell: a22.cell, box: a22.box, tone: "pink", formula: "",
          answer: `No. Question 17's ${r4(emp)} is an empirical probability from one sample of ${N8} prescriptions, and another sample would give a different proportion; Question 18's ${r4(pHi)} comes from the normal model. They are close, which suggests the model fits, but they need not be equal.`,
          written: [
            "No, they need not be the same",
            `Q17 is empirical, from one random sample of ${N8} (${r4(emp)}): a different sample gives a different proportion`,
            `Q18 is the normal model's probability (${r4(pHi)}); they are close, which suggests the model is reasonable`,
          ],
          explain: "Lesson 8: an empirical probability is found by counting in a sample, so it varies from sample to sample." },
      ] },
    ],
  };
})();

export const GEN_0610: DPaper = {
  id: "dx:gen0610",
  title: "Practice exam: Lessons 6–10",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 6–10 (AQM Prep)",
  file: "AQM-Practice-exam-L06-10",
  minutes: 60,
  inSheet: true,
  instructions: [
    "This exam is 60 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [desc, lin, prob, normal],
};
