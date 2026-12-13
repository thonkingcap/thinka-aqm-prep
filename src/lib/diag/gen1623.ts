// Practice exam on Lessons 16–23 (60 minutes, 46 points: 45 marked by the site and a 1-point chart), in the
// in-worksheet format of the pilot (gen1618.ts): every question is written in the workbook itself (question number
// in column B, its text in column C, the answer cells right under it with a label to their left, data tables on the
// right headed "Table k"). About half hypothesis testing and half regression. No Lesson 19.
//   Hypothesis testing [12]   1 Z test, σ known, right tail (L16)  2 which error could have been made (L16, written)
//                             3 T test, σ not trusted, right tail (L17)  4 why 1 and 3 differ (L17, written)
//                             5 χ² test for a variance, right tail (L18)  6 which test to rely on (L18, written)
//   Two-sample tests [10]     7 Toolpak z test, variances known (L18)  8 pooled T test (L18)
//                             9 the D column (L18)  10 paired T test with partial credit (L18)  11 why paired (L18, written)
//   Regression [15]           12 scatter chart (L20, not marked)  13 line of best fit and a prediction (L20)
//                             14 slope and intercept interpreted (L20, written)  15 SST/SSR/SSE, STEYX, R² (L21)
//                             16 R² and the standard error interpreted (L21, written)  17 slope test by critical values
//                             (L22)  18 what the decision means (L22, written)
//   Multiple regression [9]   19 Toolpak coefficients (L23)  20 prediction (L23)  21 which are significant (L23)
//                             22 a coefficient interpreted (L23, written)  23 the LOG column (L23)
//                             24 regression on the logarithm and a prediction (L23)  25 why the logarithm (L23, written)
// Settings: tyre tread wear, an email-marketing A/B test, restaurant tips, a car dealership's sales and advertising.
// Every number is fixed by a mulberry32 seed (202616230 onwards) and every answer is computed here from the data.
// The professor's conventions: one-tail functions only (NORM.S.DIST, T.DIST(…,TRUE), CHISQ.DIST, .INV), a two-tailed
// p-value chosen by the sign of the statistic, right tail = 1 − DIST, never T.DIST.2T/.RT, CHISQ.DIST.RT or ABS.
import { qn, table, label, text, hint, col, DECISIONS, decide, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, int, round, tolFor } from "../lessons/kit.ts";
import { ols, tinv, tcdf } from "../lessons/regkit.ts";
import { normCdf, normInv, chisqCdf, chisqInv } from "../stats.ts";

// ---------- local helpers (as in gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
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
const num = (v: number) => `=${String(v)}`;
const r4 = (x: number) => round(x, 4);
const r3 = (x: number) => round(x, 3);
const r2 = (x: number) => round(x, 2);
const pct = (p: number) => `${round(100 * p, 1)}%`;
const DEC = (reject: boolean) => (reject ? "\"R\"" : "\"DR\"");
const RDR = "Write R for reject and DR for do not reject";
/** Column widths (0-based index → Excel width), as in the pilot: C..I fit a ~100-character line, so lines on rows
 * with a table beside them (column J on) are kept to ≤ 96 characters. */
const WIDTHS = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 8, 10: 13, 11: 13, 12: 20 };

/** Writes a tab top to bottom: question text in C, labels in C, answer cells in D, written boxes over D:I. */
function writer(c: Record<string, Cell>) {
  let r = 2;
  return {
    get row() { return r; },
    skip(k = 1) { r += k; },
    say(...lines: string[]) { for (const t of lines) text(c, `C${r++}`, t); },
    ask(n: number, ...lines: string[]) { qn(c, n, r); for (const t of lines) text(c, `C${r++}`, t); },
    ans(lab: string, note?: string) { label(c, `C${r}`, lab); if (note) hint(c, `E${r}`, note); return `D${r++}`; },
    box(lab: string, rows = 4) { label(c, `C${r}`, lab); const cell = `D${r}`, box = `D${r}:I${r + rows - 1}`; r += rows; return { cell, box }; },
  };
}

// =====================================================================================================
// Data
// =====================================================================================================
// Table 1: tread lost (mm) by 18 delivery-van tyres in their first 20,000 miles. The maker claims μ = 3.2 with
// σ = 0.4. Trusting σ the right-tailed Z test rejects; with the sample's own (larger) S the T test does not; and the
// χ² test finds σ > 0.4, which is why Question 6 asks which test to rely on.
const MU1 = 3.2, SIG1 = 0.4, V1 = round(SIG1 * SIG1, 4), N1 = 18;
const T1 = (() => {
  const rng = mulberry32(202616230);
  for (let k = 0; k < 50000; k++) {
    const xs = Array.from({ length: N1 }, () => round(3.4 + 0.62 * gauss(rng), 2));
    if (xs.some((x) => x < 1.9 || x > 5)) continue;
    const m = mean(xs), s = sdS(xs);
    const z = (m - MU1) / (SIG1 / Math.sqrt(N1)), pz = 1 - normCdf(z);
    const t = (m - MU1) / (s / Math.sqrt(N1)), pt = 1 - tcdf(t, N1 - 1);
    const pc = 1 - chisqCdf((N1 - 1) * s * s / V1, N1 - 1);
    if (pz < 0.006 || pz > 0.03 || pt < 0.065 || pt > 0.2 || s < 0.55 || s > 0.8 || pc > 0.02) continue;
    return xs;
  }
  throw new Error("gen1623: no tyre data");
})();
// Table 2: revenue ($) from each day's 1,000 promotional emails: version A on 12 days, version B on 10.
// σ = 18 known for both (Toolpak z); then a pooled T test. Both reject equal means.
const SIG2 = 18, VAR2 = SIG2 * SIG2, NA = 12, NB = 10;
const T2 = (() => {
  const rng = mulberry32(202616231);
  for (let k = 0; k < 50000; k++) {
    const a = Array.from({ length: NA }, () => round(142 + 17 * gauss(rng), 1));
    const b = Array.from({ length: NB }, () => round(162 + 17 * gauss(rng), 1));
    const z = (mean(a) - mean(b)) / Math.sqrt(VAR2 / NA + VAR2 / NB), pz = z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z));
    const sp2 = ((NA - 1) * varS(a) + (NB - 1) * varS(b)) / (NA + NB - 2);
    const t = (mean(a) - mean(b)) / Math.sqrt(sp2 * (1 / NA + 1 / NB)), df = NA + NB - 2, pt = t < 0 ? 2 * tcdf(t, df) : 2 * (1 - tcdf(t, df));
    const ratio = varS(a) / varS(b);
    if (z > 0 || pz < 0.004 || pz > 0.03 || pt < 0.006 || pt > 0.04 || ratio < 0.6 || ratio > 1.6) continue;
    return { a, b };
  }
  throw new Error("gen1623: no email data");
})();
// Table 3: each of 10 servers' average tip (% of the bill) on evenings without and with "Thank you!" on the bill.
// The paired test rejects H₀ : μ ≤ 0; a pooled test on the same numbers would not (Question 11).
const N3 = 10, FB_MEAN = 1, FB_SD = 1.2;
const T3 = (() => {
  const rng = mulberry32(202616232);
  for (let k = 0; k < 50000; k++) {
    const without = Array.from({ length: N3 }, () => round(16.5 + 2.4 * gauss(rng), 1));
    const withMsg = without.map((w) => round(w + 1.1 + 1.1 * gauss(rng), 1));
    if ([...without, ...withMsg].some((x) => x < 10 || x > 24)) continue;
    const d = withMsg.map((v, i) => round(v - without[i], 1));
    const t = mean(d) / (sdS(d) / Math.sqrt(N3)), p = 1 - tcdf(t, N3 - 1);
    const sp2 = (varS(without) + varS(withMsg)) / 2, tp = (mean(withMsg) - mean(without)) / Math.sqrt(2 * sp2 / N3), pp = 1 - tcdf(tp, 2 * N3 - 2);
    if (p < 0.004 || p > 0.025 || pp < 0.15) continue;
    return { without, withMsg };
  }
  throw new Error("gen1623: no tips data");
})();
// Tables 4 and 5: a car dealership's 18 months: cars sold, advertising ($000) and salespeople on the floor.
// Simple regression on advertising (strong, rejects at 1%); multiple regression with both (both significant).
const N4 = 18, X0 = 20, PX1 = 22, PX2 = 9, ALPHA4 = 0.01;
const CARS = (() => {
  const rng = mulberry32(202616233);
  for (let k = 0; k < 50000; k++) {
    const adv = Array.from({ length: N4 }, () => round(7 + 23 * rng(), 1));
    const staff = Array.from({ length: N4 }, () => int(rng, 5, 12));
    if (new Set(adv).size < N4 || Math.min(...adv) < 7.5 || Math.max(...adv) > 29.5 || Math.max(...adv) - Math.min(...adv) < 16) continue;
    const y = adv.map((x, i) => Math.round(18 + 1.7 * x + 3.1 * staff[i] + 5.5 * gauss(rng)));
    const o = ols([adv], y), m = ols([adv, staff], y);
    if (o.t[1] < 4.2 || o.t[1] > 7.5 || o.r2 < 0.52 || o.r2 > 0.78 || o.b[0] < 15) continue;
    if (m.p[1] > 1e-4 || m.p[2] > 0.004 || m.p[2] < 1e-5 || m.b[2] < 2) continue;
    if (Math.min(...adv) > PX1 || Math.max(...adv) < PX1) continue;
    return { adv, staff, y, o, m };
  }
  throw new Error("gen1623: no dealership data");
})();
// Table 6: online enquiries in the dealership's first 12 months of online sales (growing about 25% a month).
const N6 = 12, M0 = 15;
const ENQ = (() => {
  const rng = mulberry32(202616234);
  for (let k = 0; k < 50000; k++) {
    const month = Array.from({ length: N6 }, (_, i) => i + 1);
    const count = month.map((m) => Math.round(10 ** (Math.log10(38) + Math.log10(1.25) * (m - 1) + 0.045 * gauss(rng))));
    const lg = count.map((v) => Math.log10(v));
    const o = ols([month], lg), raw = ols([month], count);
    if (o.r2 < 0.975 || raw.r2 > 0.93 || 10 ** o.b[1] < 1.22 || 10 ** o.b[1] > 1.28) continue;
    return { month, count, lg, o, raw };
  }
  throw new Error("gen1623: no enquiry data");
})();

// =====================================================================================================
// 1. Hypothesis testing [12]  (Lessons 16–18: Z right tail, T right tail, χ² right tail, errors, which to trust)
// =====================================================================================================
const ht: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R1 = `K5:K${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Tyre"); table(c, "K4", "Tread lost (mm)");
  col(c, "J", 5, T1.map((_, i) => i + 1)); col(c, "K", 5, T1);

  const m1 = mean(T1), s1 = sdS(T1), v1 = varS(T1), se1 = SIG1 / Math.sqrt(N1);
  const z = (m1 - MU1) / se1, zc = normInv(0.95), pz = 1 - normCdf(z), rz = pz < 0.05;
  const t = (m1 - MU1) / (s1 / Math.sqrt(N1)), tc = tinv(0.95, N1 - 1), pt = 1 - tcdf(t, N1 - 1), rt = pt < 0.05;
  const chi = (N1 - 1) * v1 / V1, cc = chisqInv(0.95, N1 - 1), pc = 1 - chisqCdf(chi, N1 - 1), rc = pc < 0.05;
  if (!rz || rt || !rc) throw new Error("gen1623: tyre decisions are not R, DR, R");

  w.say(
    `A tyre maker claims that its new van tyre loses a mean of ${MU1} mm of tread in its first`,
    `20,000 miles, with a known standard deviation of σ = ${SIG1} mm. A delivery company's fleet`,
    "manager suspects that the tyres wear faster on delivery routes. Table 1 shows the tread lost,",
    `in mm, by ${N1} tyres chosen at random from her vans after 20,000 miles.`,
  );
  w.skip();
  w.ask(1, `Trusting σ = ${SIG1}, test H₀ : μ ≤ ${MU1} with α = 0.05, where μ is the true mean tread lost (mm). [3]`);
  const q1 = { n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(2,
    "Your decision in Question 1 may be wrong. Which type of error (Type I or Type II) could the",
    "fleet manager have made, and what would it mean for the company? [1]",
  );
  const q2 = w.box("Your answer");
  w.skip();
  w.say(
    "The maker measured σ on a test track, so the fleet manager decides not to trust it.",
  );
  w.skip();
  w.ask(3, `Use the sample in Table 1 alone to test the null hypothesis H₀ : μ ≤ ${MU1} with α = 0.05. [3]`);
  const q3 = { n: w.ans("n"), a: w.ans("alpha"), s: w.ans("Sample std dev"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(4,
    `Questions 1 and 3 test the same null hypothesis on the same ${N1} tyres. Explain why the decisions`,
    "differ, referring to the test statistics and the critical values. [1]",
  );
  const q4 = w.box("Your answer");
  w.skip();
  w.say(
    "Delivery routes mix motorway and stop-start driving, so the fleet manager also suspects that the",
    "tread lost varies more than the maker claims. Assume the tread lost is normally distributed.",
  );
  w.skip();
  w.ask(5, `Use Table 1 to test the null hypothesis H₀ : σ² ≤ ${V1} (that is, σ ≤ ${SIG1}) with α = 0.05. [3]`);
  const q5 = { n: w.ans("n"), a: w.ans("alpha"), v: w.ans("Sample variance"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(6, "In the light of Question 5, should the fleet manager rely on Question 1 or on Question 3?", "Explain your answer. [1]");
  const q6 = w.box("Your answer");

  return {
    tab: "Hypothesis testing", title: "Hypothesis testing",
    items: [
      { kind: "lead", text: `A tyre maker claims that its new van tyre loses a mean of ${MU1} mm of tread in its first 20,000 miles, with a known standard deviation of σ = ${SIG1} mm. A delivery company's fleet manager suspects that the tyres wear faster on delivery routes. Table 1 shows the tread lost, in mm, by ${N1} tyres chosen at random from her vans after 20,000 miles.` },
      { kind: "q", n: 1, text: `Trusting the maker's σ = ${SIG1}, test the null hypothesis H_{0} : μ ≤ ${MU1} with α = 0.05, where μ is the true mean tread lost (mm).`, points: 3 },
      { kind: "q", n: 2, text: "Your decision in Question 1 may be wrong. Which type of error (Type I or Type II) could the fleet manager have made, and what would it mean for the company?", points: 1 },
      { kind: "lead", text: "The maker measured σ on a test track, so the fleet manager decides not to trust it." },
      { kind: "q", n: 3, text: `Use the sample in Table 1 alone to test the null hypothesis H_{0} : μ ≤ ${MU1} with α = 0.05.`, points: 3 },
      { kind: "q", n: 4, text: `Questions 1 and 3 test the same null hypothesis on the same ${N1} tyres. Explain why the decisions differ, referring to the test statistics and the critical values.`, points: 1 },
      { kind: "lead", text: "Delivery routes mix motorway and stop-start driving, so the fleet manager also suspects that the tread lost varies more than the maker claims. Assume the tread lost is normally distributed." },
      { kind: "q", n: 5, text: `Use Table 1 to test the null hypothesis H_{0} : σ^{2} ≤ ${V1} (that is, σ ≤ ${SIG1}) with α = 0.05.`, points: 3 },
      { kind: "q", n: 6, text: "In the light of Question 5, should the fleet manager rely on Question 1 or on Question 3? Explain your answer.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 3, lesson: 16, title: "Z test, σ known, right tail", parts: [
        part({ label: "n", cell: q1.n, tone: "pink", answer: N1, tol: 0, formula: `=COUNT(${R1})`, explain: `${N1} tyres in Table 1.` }),
        part({ label: "alpha", cell: q1.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q1.st, tone: "blue", answer: z, formula: `=(AVERAGE(${R1})-${MU1})/(${SIG1}/SQRT(${q1.n}))`,
          explain: `σ = ${SIG1} is trusted, so Z = (x̄ − ${MU1})/(σ/√n) = (${r4(m1)} − ${MU1})/(${SIG1}/√${N1}) = ${r4(z)}.`,
          traps: [{ value: (m1 - MU1) / SIG1, why: "Divided by σ instead of the standard error σ/√n." }, { value: t, why: `Used the sample's S: this question trusts σ = ${SIG1}.` }, { value: -z, why: "Subtracted the wrong way: Z = (x̄ − μ₀)/(σ/√n)." }] }),
        part({ label: "Critical value", cell: q1.cv, tone: "blue", answer: zc, formula: `=NORM.S.INV(1-${q1.a})`,
          explain: `H₀ : μ ≤ ${MU1} is rejected only by a large Z: right tail, NORM.S.INV(1 − α) = ${r4(zc)}.`,
          traps: [{ value: -zc, why: "Wrong tail: H₀ with ≤ is rejected in the right tail, so the critical value is positive." }, { value: normInv(0.975), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, N1 - 1), why: "Used T.INV: σ is known, so use NORM.S.INV." }] }),
        part({ label: "p-value", cell: q1.p, tone: "blue", format: "prob", answer: pz, formula: `=1-NORM.S.DIST(${q1.st},TRUE)`,
          explain: `Right tail: 1 − NORM.S.DIST(Z, TRUE) = ${r4(pz)}.`,
          traps: [{ value: 1 - pz, why: `Took the left tail: H₀ : μ ≤ ${MU1} is a right-tail test.` }, { value: 2 * pz, why: "Doubled it, but this test is one-tailed." }, { value: 1 - tcdf(z, N1 - 1), why: "Used T.DIST: σ is known, so use NORM.S.DIST." }] }),
        { label: "Decision", cell: q1.d, tone: "pink", options: DECISIONS, answer: decide(rz), formula: DEC(rz),
          explain: `p = ${r4(pz)} < 0.05 (Z = ${r4(z)} > ${r4(zc)}): reject H₀; with σ = ${SIG1} there is evidence the tyres lose more than ${MU1} mm on average.` },
      ] },
      { n: 2, points: 1, lesson: 16, title: "Which error could have been made", parts: [
        { label: "Which error, and what it means", cell: q2.cell, box: q2.box, tone: "pink", formula: "",
          answer: `A Type I error, because Question 1 rejected H₀ and a Type II error can only happen when H₀ is not rejected. It would mean concluding that the tyres lose more than ${MU1} mm of tread on average on delivery routes when really they don't, so the company might complain to the maker or switch tyres for nothing. Its probability, if H₀ is true, is α = 5%.`,
          written: [
            "Type I: Question 1 rejected H₀, and only a rejection can be a Type I error (a Type II error needs a DR)",
            `It would mean concluding the mean tread lost is above ${MU1} mm when really it is not (the tyres are fine)`,
            "A consequence for the company: e.g. complaining to the maker or switching tyres for nothing",
            "Its chance, when H₀ is true, is α = 0.05",
          ],
          explain: "A Type I error is rejecting a true null hypothesis; a Type II error is not rejecting a false one." },
      ] },
      { n: 3, points: 3, lesson: 17, title: "T test, σ unknown, right tail", parts: [
        part({ label: "n", cell: q3.n, tone: "pink", answer: N1, tol: 0, formula: `=COUNT(${R1})`, explain: `${N1} tyres in Table 1.` }),
        part({ label: "alpha", cell: q3.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Sample std dev", cell: q3.s, tone: "blue", answer: s1, formula: `=STDEV.S(${R1})`, explain: `S = STDEV.S (divides by n − 1) = ${r4(s1)}.`,
          traps: [{ value: s1 * Math.sqrt((N1 - 1) / N1), why: "STDEV.P divides by n; use STDEV.S." }, { value: v1, why: "That is the variance S²; the standard deviation is its square root." }] }),
        part({ label: "Test statistic", cell: q3.st, tone: "blue", answer: t, formula: `=(AVERAGE(${R1})-${MU1})/(${q3.s}/SQRT(${q3.n}))`,
          explain: `σ is not trusted, so T = (x̄ − ${MU1})/(S/√n) = (${r4(m1)} − ${MU1})/(${r4(s1)}/√${N1}) = ${r4(t)}.`,
          traps: [{ value: z, why: `Used σ = ${SIG1}: the manager no longer trusts it, so use the sample's S.` }, { value: (m1 - MU1) / s1, why: "Divided by S instead of S/√n." }] }),
        part({ label: "Critical value", cell: q3.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q3.a},${q3.n}-1)`,
          explain: `Right tail, σ unknown: T.INV(1 − α, n − 1) = T.INV(0.95, ${N1 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N1 - 1), why: "Used α/2, but this test is one-tailed." }, { value: zc, why: "Used NORM.S.INV: σ is unknown, so T.INV with n − 1 degrees of freedom." }, { value: tinv(0.95, N1), why: "Used n degrees of freedom; it is n − 1." }] }),
        part({ label: "p-value", cell: q3.p, tone: "blue", format: "prob", answer: pt, formula: `=1-T.DIST(${q3.st},${q3.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N1 - 1}, TRUE) = ${r4(pt)}.`,
          traps: [{ value: 1 - pt, why: `Took the left tail: H₀ : μ ≤ ${MU1} is a right-tail test.` }, { value: 2 * pt, why: "Doubled it, but this test is one-tailed." }, { value: 1 - normCdf(t), why: "Used NORM.S.DIST: σ is unknown, so T.DIST." }, { value: 1 - tcdf(t, N1), why: "Used n degrees of freedom; it is n − 1." }] }),
        { label: "Decision", cell: q3.d, tone: "pink", options: DECISIONS, answer: decide(rt), formula: DEC(rt),
          explain: `p = ${r4(pt)} > 0.05 (T = ${r4(t)} < ${r4(tc)}): do not reject H₀; with the sample's own S there is not enough evidence the tyres wear faster.` },
      ] },
      { n: 4, points: 1, lesson: 17, title: "Why the two decisions differ", parts: [
        { label: "Why the decisions differ", cell: q4.cell, box: q4.box, tone: "pink", formula: "",
          answer: `Question 1 divides by the maker's σ = ${SIG1} while Question 3 divides by the sample's S = ${r3(s1)}, which is larger, so its test statistic is smaller (T = ${r2(t)} against Z = ${r2(z)}). On top of that the T test's critical value T.INV(0.95, ${N1 - 1}) = ${r3(tc)} is further out than NORM.S.INV(0.95) = ${r3(zc)}, because the t-distribution has fatter tails. So Z lands in the rejection tail (R) but T does not (DR).`,
          written: [
            `Different standard deviation: Q1 uses σ = ${SIG1}, Q3 uses the larger S = ${r3(s1)}, so T = ${r2(t)} is smaller than Z = ${r2(z)}`,
            `Different distribution: the T critical value ${r3(tc)} (t with ${N1 - 1} df, fatter tails) is bigger than the Z critical value ${r3(zc)}`,
            `So Z = ${r2(z)} > ${r3(zc)} (R) but T = ${r2(t)} < ${r3(tc)} (DR); equivalently p = ${round(pz, 3)} < 0.05 but p = ${round(pt, 3)} > 0.05`,
          ],
          explain: "His Exam 3 asked the same kind of question (must a Z test and a T test give the same answer?): the same H₀ can be decided differently by a Z test and a T test." },
      ] },
      { n: 5, points: 3, lesson: 18, title: "Chi-squared test for a variance, right tail", parts: [
        part({ label: "n", cell: q5.n, tone: "pink", answer: N1, tol: 0, formula: `=COUNT(${R1})`, explain: `${N1} tyres in Table 1.` }),
        part({ label: "alpha", cell: q5.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Sample variance", cell: q5.v, tone: "blue", answer: v1, formula: `=VAR.S(${R1})`, explain: `VAR.S: the sample variance S² (divides by n − 1) = ${r4(v1)}.`,
          traps: [{ value: s1, why: "That is S; the test uses the variance S²." }, { value: v1 * (N1 - 1) / N1, why: "VAR.P divides by n; use VAR.S." }] }),
        part({ label: "Test statistic", cell: q5.st, tone: "blue", answer: chi, formula: `=(${q5.n}-1)*${q5.v}/${V1}`,
          explain: `χ² = (n − 1)S²/σ₀² = ${N1 - 1} × ${r4(v1)}/${V1} = ${r4(chi)}.`,
          traps: [{ value: N1 * v1 / V1, why: "Used n instead of n − 1." }, { value: (N1 - 1) * v1 / SIG1, why: `Divided by σ₀ = ${SIG1} instead of σ₀² = ${V1}.` }, { value: (N1 - 1) * s1 / SIG1, why: "Used S and σ; the statistic uses the variances S² and σ₀²." }] }),
        part({ label: "Critical value", cell: q5.cv, tone: "blue", answer: cc, formula: `=CHISQ.INV(1-${q5.a},${q5.n}-1)`,
          explain: `H₀ : σ² ≤ ${V1} is rejected only by a large statistic: right tail, CHISQ.INV(1 − α, n − 1) = CHISQ.INV(0.95, ${N1 - 1}) = ${r4(cc)}.`,
          traps: [{ value: chisqInv(0.05, N1 - 1), why: `Used the left tail: H₀ : σ² ≤ ${V1} is a right-tail test.` }, { value: chisqInv(0.95, N1), why: "Used n degrees of freedom; it is n − 1." }, { value: chisqInv(0.975, N1 - 1), why: "Used α/2, but this test is one-tailed." }] }),
        part({ label: "p-value", cell: q5.p, tone: "blue", format: "prob", answer: pc, formula: `=1-CHISQ.DIST(${q5.st},${q5.n}-1,TRUE)`,
          explain: `Right tail: 1 − CHISQ.DIST(χ², ${N1 - 1}, TRUE) = ${r4(pc)}.`,
          traps: [{ value: 1 - pc, why: `Took the left tail: H₀ : σ² ≤ ${V1} is a right-tail test.` }, { value: 1 - chisqCdf(chi, N1), why: "Used n degrees of freedom; it is n − 1." }, { value: 2 * pc, why: "Doubled it, but this test is one-tailed." }] }),
        { label: "Decision", cell: q5.d, tone: "pink", options: DECISIONS, answer: decide(rc), formula: DEC(rc),
          explain: `p = ${r4(pc)} < 0.05 (χ² = ${r4(chi)} > ${r4(cc)}): reject H₀; evidence that σ is bigger than the maker's ${SIG1} mm.` },
      ] },
      { n: 6, points: 1, lesson: 18, title: "Which test to rely on", parts: [
        { label: "Question 1 or Question 3", cell: q6.cell, box: q6.box, tone: "pink", formula: "",
          answer: `Question 3. Question 5 rejects σ ≤ ${SIG1}: there is evidence that the true standard deviation is bigger than the maker's figure (the sample has S = ${r3(s1)}). Question 1 assumed σ = ${SIG1}, so its standard error σ/√n was too small and its Z too big, which is why it rejected. The T test in Question 3 uses the sample's own S and does not reject, so there is not enough evidence that the tyres wear faster.`,
          written: [
            "Rely on Question 3 (the T test)",
            `Question 5 rejected H₀ : σ ≤ ${SIG1}: evidence σ is larger than the maker's ${SIG1} (S = ${r3(s1)})`,
            `Question 1's Z test assumed σ = ${SIG1}, so its standard error was too small and Z overstated, making a rejection too easy`,
            "Question 3 uses the sample's S, so its DR stands: not enough evidence of faster wear",
          ],
          explain: "A Z test is only right when σ really is known; if the claimed σ is doubtful, use the T test with the sample's S." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Two-sample tests [10]  (Lesson 18: Toolpak z with known variances, pooled T, paired T on D)
// =====================================================================================================
const two: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { a, b } = T2;
  const RA = `K5:K${4 + NA}`, RB = `L5:L${4 + NB}`;
  table(c, "J3", "Table 2"); table(c, "J4", "Day"); table(c, "K4", "Version A ($)", "center"); table(c, "L4", "Version B ($)", "center");
  col(c, "J", 5, a.map((_, i) => i + 1)); col(c, "K", 5, a); col(c, "L", 5, b);
  hint(c, "N3", "Toolpak output may go here: Question 7's from cell N4, Question 8's from cell R4.");

  // ---- numbers: email ----
  const mA = mean(a), mB = mean(b), vA = varS(a), vB = varS(b);
  const z = (mA - mB) / Math.sqrt(VAR2 / NA + VAR2 / NB), pz = z < 0 ? 2 * normCdf(z) : 2 * (1 - normCdf(z)), rz = pz < 0.05;
  const df = NA + NB - 2, sp2 = ((NA - 1) * vA + (NB - 1) * vB) / df;
  const tp = (mA - mB) / Math.sqrt(sp2 * (1 / NA + 1 / NB)), pp = tp < 0 ? 2 * tcdf(tp, df) : 2 * (1 - tcdf(tp, df)), rp = pp < 0.05;
  // ---- numbers: tips ----
  const { without, withMsg } = T3;
  const d = withMsg.map((v, i) => round(v - without[i], 1));
  const md = mean(d), sd = sdS(d), t = md / (sd / Math.sqrt(N3)), tc = tinv(0.95, N3 - 1), p = 1 - tcdf(t, N3 - 1), rej = p < 0.05;
  const tFb = FB_MEAN / (FB_SD / Math.sqrt(N3)), pFb = 1 - tcdf(tFb, N3 - 1);
  if ((pFb < 0.05) !== rej || !rej) throw new Error("gen1623: the paired test or its partial-credit values don't reject");
  const sp3 = (varS(without) + varS(withMsg)) / 2, tq = (mean(withMsg) - mean(without)) / Math.sqrt(2 * sp3 / N3), pq = 1 - tcdf(tq, 2 * N3 - 2);

  w.say(
    `An online car-parts retailer runs an A/B test of its promotional email. On each of ${NA + NB} days`,
    "it sent one version of the email to 1,000 customers chosen at random: the current email",
    `(version A) on ${NA} days and a version with a new subject line (version B) on ${NB} days.`,
    "Table 2 shows the revenue, in $, that each day's emails brought in. From last year's",
    `campaigns the standard deviation of this revenue is known to be $${SIG2} for either version,`,
    `so σ_A² = σ_B² = ${VAR2}. Let μ_A and μ_B be the true mean daily revenues of A and B.`,
  );
  w.skip();
  w.ask(7,
    "Test H₀ : μ_A = μ_B with α = 0.05 using the Toolpak's z-Test: Two Sample for Means, output to",
    `cell N4: Variable 1 Range ${RA.replace(/\d+:/, "4:")} (A), Variable 2 Range ${RB.replace(/\d+:/, "4:")} (B), Labels ticked. [2]`,
  );
  const q7 = {
    st: w.ans("Test statistic z", `Hypothesized Mean Difference 0; both Variances (known) ${VAR2}`),
    p: w.ans("p-value (two-tail)", "Alpha 0.05"),
    d: w.ans("Decision", RDR),
  };
  w.skip();
  w.say(
    "The marketing team doubts that last year's standard deviation still applies. Assume instead that",
    "the revenues of the two versions have the same, unknown, variance.",
  );
  w.skip();
  w.ask(8,
    "Test H₀ : μ_A = μ_B again, now with a two-sample T test assuming equal variances, α = 0.05.",
    "Use S_p² = ((n_A − 1)S_A² + (n_B − 1)S_B²)/(n_A + n_B − 2), with S_A² and S_B² from VAR.S,",
    "and T = (x̄_A − x̄_B)/√(S_p²(1/n_A + 1/n_B)), with n_A + n_B − 2 degrees of freedom. [3]",
  );
  const q8 = {
    vA: w.ans("Variance of A", "Optional check: the Toolpak's t-Test: Two-Sample Assuming Equal Variances,"),
    vB: w.ans("Variance of B", "with the same ranges and Labels as Question 7, Hypothesized Mean Difference 0,"),
    sp: w.ans("Pooled variance", "Alpha 0.05, output to cell R4."),
    df: w.ans("Degrees of freedom"), st: w.ans("Test statistic"), p: w.ans("p-value (two-tail)"), d: w.ans("Decision", RDR),
  };
  w.skip();
  // ---- Table 3 starts beside the tips context ----
  const t3 = w.row;
  const R0 = t3 + 2, R9 = R0 + N3 - 1, RD = `M${R0}:M${R9}`;
  table(c, `J${t3}`, "Table 3");
  table(c, `J${t3 + 1}`, "Server"); table(c, `K${t3 + 1}`, "Without (%)", "center"); table(c, `L${t3 + 1}`, "With (%)", "center"); table(c, `M${t3 + 1}`, "D = With − Without", "center");
  col(c, "J", R0, without.map((_, i) => i + 1)); col(c, "K", R0, without); col(c, "L", R0, withMsg);
  w.say(
    `A restaurant group asked ${N3} of its servers to write "Thank you!" on the bill on some evenings`,
    "and not on others. Table 3 shows each server's average tip, as a percentage of the bill, on the",
    "evenings without and with the message. Let D = With − Without, so D is positive if a server's",
    "tips went up.",
  );
  w.skip();
  w.ask(9, "Complete the D column of Table 3. [1]");
  w.skip();
  w.ask(10,
    "Test the null hypothesis H₀ : μ ≤ 0 with α = 0.05, where μ is the true mean of D. [3]",
    "Note: if you could not complete the D column you can obtain partial credit for this question",
    `by using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`,
  );
  const q10 = { m: w.ans("Sample mean of D"), s: w.ans("Sample std dev of D"), n: w.ans("n"), a: w.ans("alpha"), st: w.ans("Test statistic"), cv: w.ans("Critical value"), p: w.ans("p-value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(11, "Why is a paired test the right test for Table 3, and not the pooled test of Question 8? [1]");
  const q11 = w.box("Your answer");

  const dParts: DPart[] = d.map((x, i) => part({
    label: `D, server ${i + 1}`, cell: `M${R0 + i}`, tone: "blue", answer: x, tol: 0.005, formula: `=L${R0 + i}-K${R0 + i}`,
    explain: i === 0 ? `=L${R0}-K${R0}, filled down: With − Without for each server (server 1: ${x}).` : `${withMsg[i]} − ${without[i]} = ${x}.`,
    traps: [{ value: -x, why: "Took Without − With; D = With − Without." }],
  }));
  return {
    tab: "Two-sample tests", title: "Two-sample tests",
    items: [
      { kind: "lead", text: `An online car-parts retailer runs an A/B test of its promotional email. On each of ${NA + NB} days it sent one version of the email to 1,000 customers chosen at random: the current email (version A) on ${NA} days and a version with a new subject line (version B) on ${NB} days. Table 2 shows the revenue, in $, that each day's emails brought in. From last year's campaigns the standard deviation of this revenue is known to be $${SIG2} for either version, so σ_{A}^{2} = σ_{B}^{2} = ${VAR2}. Let μ_{A} and μ_{B} be the true mean daily revenues of versions A and B.` },
      { kind: "q", n: 7, text: `Test H_{0} : μ_{A} = μ_{B} (the mean revenue is the same for both versions) with α = 0.05, using the Toolpak's z-Test: Two Sample for Means with its output at cell N4. Settings: Variable 1 Range ${RA.replace(/\d+:/, "4:")} (version A), Variable 2 Range ${RB.replace(/\d+:/, "4:")} (version B), Labels ticked, Hypothesized Mean Difference 0, Variable 1 Variance (known) and Variable 2 Variance (known) both ${VAR2}, Alpha 0.05.`, points: 2 },
      { kind: "lead", text: "The marketing team doubts that last year's standard deviation still applies. Assume instead that the revenues of the two versions have the same, unknown, variance." },
      { kind: "q", n: 8, text: "Test H_{0} : μ_{A} = μ_{B} again, now with a two-sample T test assuming equal variances, α = 0.05. Use S_{p}^{2} = ((n_{A} − 1)S_{A}^{2} + (n_{B} − 1)S_{B}^{2})/(n_{A} + n_{B} − 2), where S_{A}^{2} and S_{B}^{2} are the sample variances (VAR.S), and T = (x̄_{A} − x̄_{B})/√(S_{p}^{2}(1/n_{A} + 1/n_{B})), with n_{A} + n_{B} − 2 degrees of freedom. Optional check: the Toolpak's t-Test: Two-Sample Assuming Equal Variances with the same ranges and Labels as Question 7, Hypothesized Mean Difference 0, Alpha 0.05, output to cell R4.", points: 3 },
      { kind: "lead", text: `A restaurant group asked ${N3} of its servers to write "Thank you!" on the bill on some evenings and not on others. Table 3 shows each server's average tip, as a percentage of the bill, on the evenings without and with the message. Let D = With − Without, so D is positive if a server's tips went up.` },
      { kind: "q", n: 9, text: "Complete the D column of Table 3.", points: 1 },
      { kind: "q", n: 10, text: `Test the null hypothesis H_{0} : μ ≤ 0 with α = 0.05, where μ is the true mean of D. Note: if you could not complete the D column you can obtain partial credit for this question by using x̄ = ${FB_MEAN} and S = ${FB_SD} for the differences.`, points: 3 },
      { kind: "q", n: 11, text: "Why is a paired test the right test for Table 3, and not the pooled test of Question 8?", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 7, 10: 12, 11: 12, 12: 19 },
    questions: [
      { n: 7, points: 2, lesson: 18, title: "Two-sample z test with the Toolpak", parts: [
        part({ label: "Test statistic z", cell: q7.st, tone: "blue", answer: z, formula: `=(AVERAGE(${RA})-AVERAGE(${RB}))/SQRT(${VAR2}/COUNT(${RA})+${VAR2}/COUNT(${RB}))`,
          explain: `The Toolpak's "z" (Variable 1 Variance (known) ${VAR2}, Variable 2 Variance (known) ${VAR2}, Hypothesized Mean Difference 0): z = (x̄_A − x̄_B)/√(σ_A²/n_A + σ_B²/n_B) = (${r2(mA)} − ${r2(mB)})/√(${VAR2}/${NA} + ${VAR2}/${NB}) = ${r4(z)}.`,
          traps: [{ value: -z, why: "Swapped the variables: version A is Variable 1." }, { value: (mA - mB) / Math.sqrt(SIG2 / NA + SIG2 / NB), why: `Entered σ = ${SIG2} where the Toolpak wants the variance σ² = ${VAR2}.` }, { value: tp, why: "That is the pooled T statistic (Question 8); here the variances are known." }] }),
        part({ label: "p-value (two-tail)", cell: q7.p, tone: "blue", format: "prob", answer: pz, formula: z < 0 ? `=2*NORM.S.DIST(${q7.st},TRUE)` : `=2*(1-NORM.S.DIST(${q7.st},TRUE))`,
          explain: `The Toolpak's "P(Z<=z) two-tail". Equal means is a two-tailed test and z is ${z < 0 ? "negative: 2·NORM.S.DIST(z, TRUE)" : "positive: 2·(1 − NORM.S.DIST(z, TRUE))"} = ${r4(pz)}.`,
          traps: [{ value: pz / 2, why: "That is the one-tail p-value; equal means is a two-tailed test." }, { value: 2 - pz, why: "Took the wrong side: double the tail beyond z." }] }),
        { label: "Decision", cell: q7.d, tone: "pink", options: DECISIONS, answer: decide(rz), formula: DEC(rz),
          explain: `p = ${r4(pz)} ${rz ? "<" : ">"} 0.05: ${rz ? "reject H₀; the mean revenue differs between the two versions (B is higher)" : "do not reject H₀"}.` },
      ] },
      { n: 8, points: 3, lesson: 18, title: "Pooled two-sample T test", parts: [
        part({ label: "Variance of A", cell: q8.vA, tone: "blue", answer: vA, formula: `=VAR.S(${RA})`, explain: `S_A² = VAR.S of version A = ${r4(vA)}.`,
          traps: [{ value: vA * (NA - 1) / NA, why: "VAR.P divides by n; use VAR.S." }, { value: Math.sqrt(vA), why: "That is S_A; the formula uses the variance S_A²." }] }),
        part({ label: "Variance of B", cell: q8.vB, tone: "blue", answer: vB, formula: `=VAR.S(${RB})`, explain: `S_B² = VAR.S of version B = ${r4(vB)}.`,
          traps: [{ value: vB * (NB - 1) / NB, why: "VAR.P divides by n; use VAR.S." }, { value: Math.sqrt(vB), why: "That is S_B; the formula uses the variance S_B²." }] }),
        part({ label: "Pooled variance", cell: q8.sp, tone: "blue", answer: sp2, formula: `=((COUNT(${RA})-1)*${q8.vA}+(COUNT(${RB})-1)*${q8.vB})/(COUNT(${RA})+COUNT(${RB})-2)`,
          explain: `S_p² = (${NA - 1} × ${r4(vA)} + ${NB - 1} × ${r4(vB)})/${df} = ${r4(sp2)} (the Toolpak's "Pooled Variance").`,
          traps: [{ value: (vA + vB) / 2, why: "Averaged the two variances: with unequal sizes weight each by n − 1." }, { value: Math.sqrt(sp2), why: "That is S_p; the pooled variance is S_p²." }] }),
        part({ label: "Degrees of freedom", cell: q8.df, tone: "pink", answer: df, tol: 0, formula: `=COUNT(${RA})+COUNT(${RB})-2`, explain: `n_A + n_B − 2 = ${NA} + ${NB} − 2 = ${df}.`,
          traps: [{ value: NA + NB - 1, why: "Subtracted 1; the pooled test loses one degree of freedom per sample." }, { value: NB - 1, why: "That is one sample's n − 1." }] }),
        part({ label: "Test statistic", cell: q8.st, tone: "blue", answer: tp, formula: `=(AVERAGE(${RA})-AVERAGE(${RB}))/SQRT(${q8.sp}*(1/COUNT(${RA})+1/COUNT(${RB})))`,
          explain: `T = (x̄_A − x̄_B)/√(S_p²(1/n_A + 1/n_B)) = (${r2(mA)} − ${r2(mB)})/√(${r4(sp2)} × (1/${NA} + 1/${NB})) = ${r4(tp)}.`,
          traps: [{ value: -tp, why: "Subtracted the wrong way: A minus B." }, { value: (mA - mB) / Math.sqrt(sp2), why: "Forgot the (1/n_A + 1/n_B) factor." }, { value: z, why: "That is the z statistic with the known variances (Question 7)." }] }),
        part({ label: "p-value (two-tail)", cell: q8.p, tone: "blue", format: "prob", answer: pp, formula: tp < 0 ? `=2*T.DIST(${q8.st},${q8.df},TRUE)` : `=2*(1-T.DIST(${q8.st},${q8.df},TRUE))`,
          explain: `Two tails and T is ${tp < 0 ? "negative: 2·T.DIST(T, " + df + ", TRUE)" : "positive: 2·(1 − T.DIST(T, " + df + ", TRUE))"} = ${r4(pp)} (the Toolpak's "P(T<=t) two-tail").`,
          traps: [{ value: pp / 2, why: "That is the one-tail p-value; equal means is a two-tailed test." }, { value: tp < 0 ? 2 * normCdf(tp) : 2 * (1 - normCdf(tp)), why: "Used NORM.S.DIST: the variances are estimated, so use T.DIST." }, { value: tp < 0 ? 2 * tcdf(tp, NB - 1) : 2 * (1 - tcdf(tp, NB - 1)), why: `Used ${NB - 1} degrees of freedom; the pooled test has n_A + n_B − 2 = ${df}.` }] }),
        { label: "Decision", cell: q8.d, tone: "pink", options: DECISIONS, answer: decide(rp), formula: DEC(rp),
          explain: `p = ${r4(pp)} ${rp ? "<" : ">"} 0.05: ${rp ? "reject H₀; again the evidence says the two versions bring in different mean revenue" : "do not reject H₀"}.` },
      ] },
      { n: 9, points: 1, lesson: 18, title: "The differences D", parts: dParts },
      { n: 10, points: 3, lesson: 18, title: "Paired test: T test on D, right tail", parts: [
        part({ label: "Sample mean of D", cell: q10.m, tone: "blue", answer: md, formula: `=AVERAGE(${RD})`, explain: `AVERAGE of the D column: x̄ = ${r4(md)} percentage points.`,
          traps: [{ value: -md, why: "Used Without − With." }] }),
        part({ label: "Sample std dev of D", cell: q10.s, tone: "blue", answer: sd, formula: `=STDEV.S(${RD})`, explain: `STDEV.S of the D column (divides by n − 1): S = ${r4(sd)}.`,
          traps: [{ value: sd * Math.sqrt((N3 - 1) / N3), why: "STDEV.P divides by n; use STDEV.S." }, { value: sd * sd, why: "That is the variance; the standard deviation is its square root." }] }),
        part({ label: "n", cell: q10.n, tone: "pink", answer: N3, tol: 0, formula: `=COUNT(${RD})`, explain: `${N3} servers, so ${N3} differences (not ${2 * N3} numbers).`,
          traps: [{ value: 2 * N3, why: "Counted both columns: a paired sample has one difference per server." }] }),
        part({ label: "alpha", cell: q10.a, tone: "pink", answer: 0.05, tol: 0, formula: "=0.05", explain: "Given: α = 0.05." }),
        part({ label: "Test statistic", cell: q10.st, tone: "blue", answer: t, alts: [tFb], formula: `=(${q10.m}-0)/(${q10.s}/SQRT(${q10.n}))`,
          explain: `T = (x̄ − 0)/(S/√n) = ${r4(md)}/(${r4(sd)}/√${N3}) = ${r4(t)} (with the partial-credit x̄ = ${FB_MEAN}, S = ${FB_SD}: ${r4(tFb)}, also accepted).`,
          traps: [{ value: md / sd, why: "Divided by S instead of S/√n." }, { value: tq, why: "Ran a pooled two-sample test: the samples are paired, so test the differences D." }] }),
        part({ label: "Critical value", cell: q10.cv, tone: "blue", answer: tc, formula: `=T.INV(1-${q10.a},${q10.n}-1)`,
          explain: `H₀ : μ ≤ 0 is a right-tail test: T.INV(1 − α, n − 1) = T.INV(0.95, ${N3 - 1}) = ${r4(tc)}.`,
          traps: [{ value: -tc, why: "Wrong sign: a right-tail critical value is positive." }, { value: tinv(0.975, N3 - 1), why: "Used α/2, but this test is one-tailed." }, { value: tinv(0.95, 2 * N3 - 2), why: `Used ${2 * N3 - 2} degrees of freedom (pooled); paired data has n − 1 = ${N3 - 1}.` }, { value: normInv(0.95), why: "Used NORM.S.INV: σ is unknown, so T.INV." }] }),
        part({ label: "p-value", cell: q10.p, tone: "blue", format: "prob", answer: p, alts: [pFb], formula: `=1-T.DIST(${q10.st},${q10.n}-1,TRUE)`,
          explain: `Right tail: 1 − T.DIST(T, ${N3 - 1}, TRUE) = ${r4(p)} (partial-credit values give ${r4(pFb)}, also accepted).`,
          traps: [{ value: 1 - p, why: "Took the left tail: H₀ : μ ≤ 0 is a right-tail test." }, { value: 2 * p, why: "Doubled it, but this test is one-tailed." }, { value: pq, why: "That is a pooled two-sample p-value: test the paired differences instead." }] }),
        { label: "Decision", cell: q10.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `p = ${r4(p)} < 0.05 (T = ${r4(t)} > ${r4(tc)}): reject H₀; evidence the message raises servers' average tips.` },
      ] },
      { n: 11, points: 1, lesson: 18, title: "Paired, not two independent samples", parts: [
        { label: "Why the paired test", cell: q11.cell, box: q11.box, tone: "pink", formula: "",
          answer: `The same ${N3} servers appear in both columns, so each Without is paired with that server's With and the two columns are not independent samples (unlike the email days, where each day got only one version). Some servers earn much bigger tips than others on every evening; taking D for each server removes these server-to-server differences and leaves the effect of the message. A pooled test would treat the spread between servers as noise and here would not reject (one-tailed p ≈ ${round(pq, 2)}).`,
          written: [
            `The same ${N3} servers are measured twice: each Without is paired with that server's With, so the samples are not independent`,
            "D removes the server-to-server differences (some always earn bigger tips), leaving only the change due to the message",
            `The email days in Q8 were independent (each day got one version, ${NA} and ${NB} days), so pooled suited them; here a pooled test would miss the effect (p ≈ ${round(pq, 2)} against ${round(p, 3)})`,
          ],
          explain: "His Midterm 3 syllabus: know the difference between an unpaired and a paired two-sample; for a paired sample test the differences between grouped pairs." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Regression [15]  (Lessons 20–22: chart, line, prediction, interpretation, SST/SSR/SSE, STEYX, R², slope test)
// =====================================================================================================
const reg: DSection = (() => {
  const { adv, y, o } = CARS;
  const [b0, b1] = o.b;
  const n = N4, df = n - 2;
  const first = 5, last = first + n - 1;
  const Y = `K${first}:K${last}`, X = `L${first}:L${last}`;
  const c: Record<string, Cell> = {};
  const w = writer(c);
  table(c, "J3", "Table 4"); table(c, "J4", "Month"); table(c, "K4", "Cars sold", "center"); table(c, "L4", "Advertising ($000)", "center");
  col(c, "J", first, adv.map((_, i) => i + 1)); col(c, "K", first, y); col(c, "L", first, adv);
  hint(c, "N3", "Chart here (Question 12).");
  hint(c, "N23", "Put the Toolpak Regression output at cell N24 (Question 15).");

  const pred = b0 + b1 * X0;
  const ox = ols([y], adv); // the swapped-axes regression (a classic SLOPE/INTERCEPT slip)
  const seB1 = o.se[1], tS = o.t[1];
  const tcU = tinv(1 - ALPHA4 / 2, df), rej = Math.abs(tS) > tcU;
  const minX = Math.min(...adv), maxX = Math.max(...adv);
  const slopeSE = `(STEYX(${Y},${X})/SQRT(DEVSQ(${X})))`;
  if (!rej) throw new Error("gen1623: the slope test should reject at 1%");

  w.say(
    `A car dealership records, for each of the last ${n} months, how much it spent on advertising`,
    "(in $000) and how many cars it sold. The data are in Table 4.",
  );
  w.skip();
  w.ask(12,
    "Produce an appropriate chart showing how the number of cars sold depends on advertising.",
    "Include a trendline. Put the chart beside Table 4, from cell N3. [1]",
  );
  w.skip();
  w.ask(13,
    "Find the y-intercept and the slope of the line of best fit and use them to predict the number",
    `of cars sold in a month with $${X0},000 of advertising. [3]`,
  );
  const q13 = { b0: w.ans("y-intercept β₀"), b1: w.ans("slope β₁"), p: w.ans("Predicted cars sold") };
  w.skip();
  w.ask(14,
    "(a) Interpret the slope in the context of the dealership.",
    "(b) What does the y-intercept predict, and should the dealership trust that prediction? [2]",
  );
  const q14a = w.box("(a) The slope", 3);
  w.skip();
  const q14b = w.box("(b) The y-intercept", 3);
  w.skip();
  w.ask(15,
    "Use the Toolpak's Regression, output to cell N24, to find SST, SSR and SSE, then give the standard",
    "error and the R-squared score. Keep the default 95% confidence level (Confidence Level unticked). [3]",
  );
  const q15 = { sst: w.ans("SST", `Input Y Range K4:K${last} (cars sold), Input X Range L4:L${last} (advertising), Labels ticked`), ssr: w.ans("SSR"), sse: w.ans("SSE"), se: w.ans("Standard error"), r2: w.ans("R-squared") };
  w.skip();
  w.ask(16, "Interpret (a) the R-squared score and (b) the standard error in the context of the dealership. [2]");
  const q16a = w.box("(a) R-squared", 3);
  w.skip();
  const q16b = w.box("(b) Standard error", 3);
  w.skip();
  w.say(
    "We will test the null hypothesis that there is no linear relationship between advertising",
    "and cars sold, H₀ : β₁ = 0.",
  );
  w.skip();
  w.ask(17,
    `For a significance of α = ${ALPHA4} decide whether to reject (R) or don't reject (DR) the null hypothesis`,
    "by performing a critical value test. [3]",
  );
  const q17 = { a: w.ans("alpha"), df: w.ans("Degrees of freedom"), st: w.ans("Test statistic", "You may refer to your Toolpak output"), lo: w.ans("Lower critical value"), hi: w.ans("Upper critical value"), d: w.ans("Decision", RDR) };
  w.skip();
  w.ask(18, "Explain what your decision in Question 17 means for the dealership. [1]");
  const q18 = w.box("Your answer", 3);

  return {
    tab: "Regression", title: "Regression",
    items: [
      { kind: "lead", text: `A car dealership records, for each of the last ${n} months, how much it spent on advertising (in $000) and how many cars it sold. The data are in Table 4.` },
      { kind: "q", n: 12, text: "Produce an appropriate chart showing how the number of cars sold depends on advertising. Include a trendline. Put the chart beside Table 4, from cell N3.", points: 1 },
      { kind: "q", n: 13, text: `Find the y-intercept and the slope of the line of best fit and use them to predict the number of cars sold in a month with $${X0},000 of advertising.`, points: 3 },
      { kind: "q", n: 14, text: "(a) Interpret the slope in the context of the dealership. (b) What does the y-intercept predict, and should the dealership trust that prediction?", points: 2 },
      { kind: "q", n: 15, text: `Use the Regression feature of the Data Analysis Toolpak (output it to cell N24) to find SST, SSR and SSE. Then give the standard error and the R-squared score. Settings: Input Y Range K4:K${last} (cars sold), Input X Range L4:L${last} (advertising), Labels ticked, and keep the default 95% confidence level (leave the Confidence Level box unticked).`, points: 3 },
      { kind: "q", n: 16, text: "Interpret (a) the R-squared score and (b) the standard error in the context of the dealership.", points: 2 },
      { kind: "lead", text: "We will test the null hypothesis that there is no linear relationship between advertising and cars sold, H_{0} : β_{1} = 0." },
      { kind: "q", n: 17, text: `For a significance of α = ${ALPHA4} decide whether to reject (R) or don't reject (DR) the null hypothesis by performing a critical value test.`, points: 3 },
      { kind: "q", n: 18, text: "Explain what your decision in Question 17 means for the dealership.", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 11: 18 },
    questions: [
      { n: 12, points: 1, lesson: 20, title: "Scatter chart with a trendline", parts: [],
        unmarked: `A scatter (XY) chart with advertising ($000) on the horizontal axis (the predictor) and cars sold on the vertical axis (the response), markers only, a linear trendline, a title and axis titles with units. The trendline should read y = ${r3(b1)}x + ${r3(b0)}, sloping upwards.` },
      { n: 13, points: 3, lesson: 20, title: "Line of best fit and a prediction", parts: [
        part({ label: "y-intercept β₀", cell: q13.b0, tone: "blue", answer: b0, formula: `=INTERCEPT(${Y},${X})`, explain: `=INTERCEPT(Y range, X range) with cars sold as Y: β₀ = ${r4(b0)}.`,
          traps: [{ value: ox.b[0], why: "Swapped X and Y: cars sold (Y) depends on advertising (X)." }, { value: b1, why: "That is the slope." }] }),
        part({ label: "slope β₁", cell: q13.b1, tone: "blue", answer: b1, formula: `=SLOPE(${Y},${X})`, explain: `=SLOPE(Y range, X range): β₁ = ${r4(b1)} extra cars a month per extra $1,000 of advertising.`,
          traps: [{ value: ox.b[1], why: "Swapped X and Y: SLOPE wants the cars sold (Y) column first." }] }),
        part({ label: "Predicted cars sold", cell: q13.p, tone: "blue", answer: pred, formula: `=${q13.b0}+${q13.b1}*${X0}`,
          explain: `ŷ = β₀ + β₁ × ${X0} = ${r4(b0)} + ${r4(b1)} × ${X0} = ${r2(pred)} (advertising is in $000, so x = ${X0}).`,
          traps: [{ value: b1 + X0 * b0, why: "Swapped the intercept and the slope." }, { value: X0 * b1, why: "Forgot the intercept." }, { value: b0 + b1 * X0 * 1000, why: `Used x = ${X0 * 1000}: advertising is in $000, so x = ${X0}.` }] }),
      ] },
      { n: 14, points: 2, lesson: 20, title: "The slope and the intercept in context", parts: [
        { label: "(a) The slope", cell: q14a.cell, box: q14a.box, tone: "pink", formula: "",
          answer: `For each extra $1,000 spent on advertising in a month, the model predicts about ${r2(b1)} more cars sold that month, on average.`,
          written: [
            `Each extra $1,000 of monthly advertising (one unit of x, as advertising is in $000) goes with about ${r2(b1)} more cars sold that month`,
            "The slope is positive: months with more advertising sell more cars",
            "It is the average change in the predicted sales, not a guarantee for every month",
          ],
          explain: "The slope β₁ is the change in the predicted y for a one-unit increase in x, in the units of the data." },
        { label: "(b) The y-intercept", cell: q14b.cell, box: q14b.box, tone: "pink", formula: "",
          answer: `It predicts about ${r2(b0)} cars sold in a month with no advertising at all. The dealership should not trust this much: every month in Table 4 spent between $${(minX * 1000).toLocaleString("en-US")} and $${(maxX * 1000).toLocaleString("en-US")}, so $0 is outside the range of the data and the prediction is an extrapolation.`,
          written: [
            `β₀ ≈ ${r2(b0)}: the predicted number of cars sold in a month with $0 of advertising`,
            `x = 0 is outside the data (advertising ranged from ${minX} to ${maxX} thousand dollars)`,
            "So it is an extrapolation and should not be trusted (the linear pattern may not hold there)",
          ],
          explain: "Predictions are only reliable inside the range of x the model was fitted on." },
      ] },
      { n: 15, points: 3, lesson: 21, title: "SST, SSR, SSE, standard error and R²", parts: [
        part({ label: "SST", cell: q15.sst, tone: "pink", answer: o.sst, formula: `=DEVSQ(${Y})`, explain: `The Toolpak's Total SS: SST = Σ(y − ȳ)² = ${r3(o.sst)} (=DEVSQ of the cars sold column).`,
          traps: [{ value: o.ssr, why: "That is SSR (Regression SS); SST is the Total row." }, { value: o.sse, why: "That is SSE (Residual SS); SST is the Total row." }] }),
        part({ label: "SSR", cell: q15.ssr, tone: "pink", answer: o.ssr, formula: `=DEVSQ(${Y})*RSQ(${Y},${X})`, explain: `The Toolpak's Regression SS: SSR = Σ(ŷ − ȳ)² = ${r3(o.ssr)}, the variation the line explains.`,
          traps: [{ value: o.sse, why: "That is SSE (Residual SS); SSR is the Regression row." }, { value: o.sst, why: "That is SST (the Total row)." }] }),
        part({ label: "SSE", cell: q15.sse, tone: "pink", answer: o.sse, formula: `=DEVSQ(${Y})*(1-RSQ(${Y},${X}))`, explain: `The Toolpak's Residual SS: SSE = Σ(y − ŷ)² = ${r3(o.sse)}. Check: SST = SSR + SSE.`,
          traps: [{ value: o.ssr, why: "That is SSR (Regression SS); SSE is the Residual row." }, { value: o.sst, why: "That is SST (the Total row)." }] }),
        part({ label: "Standard error", cell: q15.se, tone: "blue", answer: o.s, formula: `=STEYX(${Y},${X})`, explain: `=STEYX(Y range, X range), the Toolpak's Standard Error: √(SSE/(n − 2)) = √(${r3(o.sse)}/${df}) = ${r4(o.s)}.`,
          traps: [{ value: Math.sqrt(o.sse / (n - 1)), why: "Divided by n − 1; the standard error divides SSE by n − 2." }, { value: seB1, why: "That is the slope's standard error (the Advertising row); the regression's Standard Error is under Regression Statistics." }, { value: o.sse / df, why: "That is SSE/(n − 2), the variance: take its square root." }] }),
        part({ label: "R-squared", cell: q15.r2, tone: "blue", format: "prob", answer: o.r2, formula: `=RSQ(${Y},${X})`, explain: `=RSQ(Y range, X range) = SSR/SST = ${r4(o.r2)}.`,
          traps: [{ value: o.multR, why: "That is Multiple R, not R Square." }, { value: o.adj, why: "That is the Adjusted R Square; R Square is the line above." }] }),
      ] },
      { n: 16, points: 2, lesson: 21, title: "R² and the standard error in context", parts: [
        { label: "(a) R-squared", cell: q16a.cell, box: q16a.box, tone: "pink", formula: "",
          answer: `R² = ${r3(o.r2)}: about ${pct(o.r2)} of the variation in monthly cars sold is explained by the linear model in advertising. The other ${pct(1 - o.r2)} comes from other things (e.g. staffing, season), so advertising alone is a fairly good but far from complete model.`,
          written: [
            `About ${pct(o.r2)} of the variation in the number of cars sold is explained by advertising (the linear model)`,
            `The remaining ${pct(1 - o.r2)} is due to other factors`,
            "Closer to 1 is better: a reasonably good but not complete model",
          ],
          explain: "His notes: R² is the fraction of variation explained by the linear model; a good linear model has R² close to 1." },
        { label: "(b) Standard error", cell: q16b.cell, box: q16b.box, tone: "pink", formula: "",
          answer: `The standard error is ${r2(o.s)}: on average a month's actual sales are about ${r2(o.s)} cars away from what the line predicts, so a prediction like Question 13's is typically off by around ${Math.round(o.s)} cars.`,
          written: [
            `About ${r2(o.s)} cars`,
            "On average, how far a month's actual cars sold are from the line's prediction",
            "Smaller is better; it measures the typical prediction error",
          ],
          explain: "His notes: the standard error is how far away on average you expect a data point to be from the trend line." },
      ] },
      { n: 17, points: 3, lesson: 22, title: "Slope test by critical values", parts: [
        part({ label: "alpha", cell: q17.a, tone: "pink", answer: ALPHA4, tol: 0, formula: num(ALPHA4), explain: `Given: α = ${ALPHA4}.` }),
        part({ label: "Degrees of freedom", cell: q17.df, tone: "pink", answer: df, tol: 0, formula: `=COUNT(${Y})-2`, explain: `The slope's t statistic has n − 2 = ${n} − 2 = ${df} degrees of freedom.`,
          traps: [{ value: n - 1, why: "Used n − 1; a simple regression estimates two coefficients, so n − 2." }] }),
        part({ label: "Test statistic", cell: q17.st, tone: "blue", answer: tS, formula: `=SLOPE(${Y},${X})/${slopeSE}`,
          explain: `The t Stat in the Advertising row: coefficient ÷ its standard error = ${r4(b1)}/${r4(seB1)} = ${r4(tS)} (with the Toolpak output, = the coefficient cell / its standard error cell).`,
          traps: [{ value: o.t[0], why: "Used the Intercept row; the test is about the slope (the Advertising row)." }, { value: b1 / o.s, why: "Divided by the regression's Standard Error; divide by the slope's own standard error." }] }),
        part({ label: "Lower critical value", cell: q17.lo, tone: "blue", answer: -tcU, formula: `=T.INV(${q17.a}/2,${q17.df})`,
          explain: `Two tails (H₀ : β₁ = 0): T.INV(α/2, n − 2) = T.INV(${ALPHA4 / 2}, ${df}) = ${r4(-tcU)}.`,
          traps: [{ value: tinv(ALPHA4, df), why: "Used α instead of α/2: the slope test is two-tailed." }, { value: tinv(ALPHA4 / 2, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: normInv(ALPHA4 / 2), why: "Used NORM.S.INV: the slope test uses the t-distribution." }] }),
        part({ label: "Upper critical value", cell: q17.hi, tone: "blue", answer: tcU, formula: `=T.INV(1-${q17.a}/2,${q17.df})`,
          explain: `T.INV(1 − α/2, n − 2) = T.INV(${1 - ALPHA4 / 2}, ${df}) = ${r4(tcU)}.`,
          traps: [{ value: tinv(1 - ALPHA4, df), why: "Used α instead of α/2: the slope test is two-tailed." }, { value: tinv(1 - ALPHA4 / 2, n - 1), why: "Used n − 1 degrees of freedom; it is n − 2." }, { value: tinv(0.975, df), why: "Used α = 0.05; this test uses α = 0.01." }] }),
        { label: "Decision", cell: q17.d, tone: "pink", options: DECISIONS, answer: decide(rej), formula: DEC(rej),
          explain: `t = ${r4(tS)} is beyond the upper critical value ${r4(tcU)}, in the rejection tail: reject H₀ : β₁ = 0.` },
      ] },
      { n: 18, points: 1, lesson: 22, title: "What the slope test means", parts: [
        { label: "What the decision means", cell: q18.cell, box: q18.box, tone: "pink", formula: "",
          answer: `H₀ : β₁ = 0 says advertising has no linear relationship with cars sold: knowing the advertising spend tells you nothing about sales. We rejected it even at α = 1% (t = ${r2(tS)} > ${r3(tcU)}), so there is strong statistical evidence that months with more advertising sell more cars. This is evidence of a relationship, not proof that advertising causes the extra sales.`,
          written: [
            "H₀ says the true slope is 0: advertising has no linear relationship with (tells us nothing about) cars sold",
            `Rejected at α = 0.01 (t = ${r2(tS)} beyond ±${r3(tcU)}): strong evidence that advertising and sales are linearly related, with more advertising going with more cars sold`,
            "It shows a relationship, not that advertising causes the sales (and it relies on the LINE assumptions)",
          ],
          explain: "His Lesson 22 notes: the null hypothesis claims x has no explanatory power for y; rejecting it is statistical evidence of a linear relationship." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Multiple regression and logs [9]  (Lesson 23: Toolpak multiple regression, prediction, significance,
//    interpreting a coefficient; straightening growth with =LOG, predicting with 10^)
// =====================================================================================================
const SIG_OPTS = ["Advertising", "Salespeople", "Both", "Neither"];
const multi: DSection = (() => {
  const { adv, staff, y, m } = CARS;
  const [c0, c1, c2] = m.b;
  const { month, count, lg, o: lo, raw } = ENQ;
  const first = 5, last = first + N4 - 1;
  const c: Record<string, Cell> = {};
  const w = writer(c);
  table(c, "J3", "Table 5"); table(c, "J4", "Month"); table(c, "K4", "Cars sold (Y)", "center"); table(c, "L4", "Advertising ($000) (X1)", "center"); table(c, "M4", "Salespeople (X2)", "center");
  col(c, "J", first, adv.map((_, i) => i + 1)); col(c, "K", first, y); col(c, "L", first, adv); col(c, "M", first, staff);
  hint(c, "O2", "Put the Toolpak Regression output at cell O3 (Question 19).");

  const sig = m.p[1] < 0.05 && m.p[2] < 0.05 ? "Both" : m.p[1] < 0.05 ? "Advertising" : m.p[2] < 0.05 ? "Salespeople" : "Neither";
  const pred = c0 + c1 * PX1 + c2 * PX2;
  const simple = ols([adv], y);

  w.say(
    "The dealership also recorded how many salespeople were on the showroom floor each month. Table 5",
    "repeats the cars sold (Y) and advertising (X1) of Table 4 beside the number of salespeople (X2).",
  );
  w.skip();
  w.ask(19,
    "Perform a multiple regression of cars sold (Y) on advertising (X1) and salespeople (X2) with",
    `the Toolpak's Regression, output to cell O3: Input Y Range K4:K${last}, Input X Range L4:M${last} (X1 and`,
    "X2 together), Labels ticked. Give the y-intercept and the two coefficients. [2]",
  );
  const q19 = { b0: w.ans("y-intercept", "Keep the default 95% confidence level"), b1: w.ans("Advertising coefficient"), b2: w.ans("Salespeople coefficient") };
  w.skip();
  w.ask(20, `Predict the number of cars sold in a month with $${PX1},000 of advertising and ${PX2} salespeople. [1]`);
  const q20 = w.ans("Predicted cars sold");
  w.skip();
  w.ask(21, "Which of the two variables are significant at α = 0.05? [1]");
  const q21 = w.ans("Significant", "Write Advertising, Salespeople, Both or Neither");
  w.skip();
  w.ask(22, "Interpret the salespeople coefficient in the context of the dealership. [1]");
  const q22 = w.box("Your answer", 3);
  w.skip();
  // ---- Table 6 starts beside the logs context, below Table 5 ----
  while (w.row < first + N4 + 2) w.skip();
  const t6 = w.row, L0 = t6 + 2, L9 = L0 + N6 - 1;
  const RM = `J${L0}:J${L9}`, RL = `L${L0}:L${L9}`;
  table(c, `J${t6}`, "Table 6"); table(c, `J${t6 + 1}`, "Month"); table(c, `K${t6 + 1}`, "Enquiries", "center"); table(c, `L${t6 + 1}`, "LOG(Enquiries)", "center");
  col(c, "J", L0, month); col(c, "K", L0, count);
  w.say(
    "Table 6 shows the number of online enquiries the dealership received in each of the first",
    `${N6} months after it started selling cars online. A scatter chart of enquiries against month`,
    "curves upwards.",
  );
  w.skip();
  w.ask(23, "Complete the last column of Table 6 with the base-10 logarithm of each month's enquiries. [1]");
  w.skip();
  w.ask(24,
    "Fit a line of best fit with LOG(Enquiries) as y and the month as x: give its y-intercept and",
    `slope, and use them to predict the number of enquiries in month ${M0}. [2]`,
  );
  const q24 = { b0: w.ans("y-intercept"), b1: w.ans("slope"), p: w.ans(`Enquiries in month ${M0}`) };
  w.skip();
  w.ask(25, "Why does the dealership take the logarithm before fitting a line? What does 10^β₁ tell it,", "where β₁ is your slope from Question 24? [1]");
  const q25 = w.box("Your answer", 4);

  const pl = lo.b[0] + lo.b[1] * M0, predEnq = 10 ** pl, g = 10 ** lo.b[1];
  const logParts: DPart[] = lg.map((v, i) => part({
    label: `LOG, month ${i + 1}`, cell: `L${L0 + i}`, tone: "blue", answer: v, formula: `=LOG(K${L0 + i})`,
    explain: i === 0 ? `=LOG(K${L0}), filled down: the base-10 logarithm (month 1: LOG(${count[0]}) = ${r4(v)}).` : `LOG(${count[i]}) = ${r4(v)}.`,
    traps: [{ value: Math.log(count[i]), why: "That is LN (natural log); use =LOG (base 10)." }],
  }));
  return {
    tab: "Multiple regression and logs", title: "Multiple regression and logs",
    items: [
      { kind: "lead", text: "The dealership also recorded how many salespeople were on the showroom floor each month. Table 5 repeats the cars sold (Y) and advertising (X1) of Table 4 beside the number of salespeople (X2)." },
      { kind: "q", n: 19, text: `Perform a multiple regression analysis of cars sold (Y) on advertising (X1) and salespeople (X2) using the Data Analysis Toolpak, and output the results to cell O3. Settings: Input Y Range K4:K${last}, Input X Range L4:M${last} (X1 and X2 together), Labels ticked, keep the default 95% confidence level. Give the y-intercept and the two coefficients.`, points: 2 },
      { kind: "q", n: 20, text: `Predict the number of cars sold in a month with $${PX1},000 of advertising and ${PX2} salespeople.`, points: 1 },
      { kind: "q", n: 21, text: "Which of the two variables are significant at α = 0.05?", points: 1 },
      { kind: "q", n: 22, text: "Interpret the salespeople coefficient in the context of the dealership.", points: 1 },
      { kind: "lead", text: `Table 6 shows the number of online enquiries the dealership received in each of the first ${N6} months after it started selling cars online. A scatter chart of enquiries against month curves upwards.` },
      { kind: "q", n: 23, text: "Complete the last column of Table 6 with the base-10 logarithm of each month's enquiries.", points: 1 },
      { kind: "q", n: 24, text: `Fit a line of best fit with LOG(Enquiries) as y and the month as x: give its y-intercept and slope, and use them to predict the number of enquiries in month ${M0}.`, points: 2 },
      { kind: "q", n: 25, text: "Why does the dealership take the logarithm before fitting a line? What does 10^{β_{1}} tell it, where β_{1} is your slope from Question 24?", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 10: 12, 11: 21, 12: 16 },
    questions: [
      { n: 19, points: 2, lesson: 23, title: "Toolpak multiple regression: coefficients", parts: [
        part({ label: "y-intercept", cell: q19.b0, tone: "pink", answer: c0, formula: num(c0), explain: `The Intercept row of the Coefficients column: ${r4(c0)}. Input Y Range = Cars sold, Input X Range = both X columns together (L4:M${last} with Labels ticked).`,
          traps: [{ value: simple.b[0], why: "That is the intercept from advertising alone (Table 4); read the multiple regression's output." }] }),
        part({ label: "Advertising coefficient", cell: q19.b1, tone: "pink", answer: c1, formula: num(c1), explain: `The Advertising row: ${r4(c1)} more cars a month per extra $1,000 of advertising, holding the salespeople fixed.`,
          traps: [{ value: simple.b[1], why: "That is the slope from advertising alone (Question 13); read the multiple regression's row." }, { value: c2, why: "That is the Salespeople coefficient." }] }),
        part({ label: "Salespeople coefficient", cell: q19.b2, tone: "pink", answer: c2, formula: num(c2), explain: `The Salespeople row: ${r4(c2)} more cars a month per extra salesperson, holding advertising fixed.`,
          traps: [{ value: c1, why: "That is the Advertising coefficient." }, { value: ols([staff], y).b[1], why: "That is the slope from salespeople alone; read the multiple regression's row." }] }),
      ] },
      { n: 20, points: 1, lesson: 23, title: "Prediction from a multiple regression", parts: [
        part({ label: "Predicted cars sold", cell: q20, tone: "blue", answer: pred, formula: `=${q19.b0}+${q19.b1}*${PX1}+${q19.b2}*${PX2}`,
          explain: `ŷ = b₀ + b₁ × ${PX1} + b₂ × ${PX2} = ${r4(c0)} + ${r4(c1)} × ${PX1} + ${r4(c2)} × ${PX2} = ${r2(pred)} (advertising in $000, so x₁ = ${PX1}).`,
          traps: [{ value: c0 + c1 * PX1, why: "Left out the salespeople term." }, { value: simple.b[0] + simple.b[1] * PX1, why: "Used the simple regression on advertising alone." }, { value: c0 + c1 * PX2 + c2 * PX1, why: "Swapped the two x values." }, { value: c0 + c1 * PX1 * 1000 + c2 * PX2, why: `Used ${PX1 * 1000}: advertising is in $000, so x₁ = ${PX1}.` }] }),
      ] },
      { n: 21, points: 1, lesson: 23, title: "Which variables are significant", parts: [
        { label: "Significant at α = 0.05", cell: q21, tone: "pink", options: SIG_OPTS, answer: sig, formula: `"${sig}"`,
          explain: `The P-value column: advertising ${m.p[1].toExponential(2)} and salespeople ${m.p[2].toExponential(2)}, ${sig === "Both" ? "both below 0.05, so both are significant" : "compared with 0.05"} (t on n − k − 1 = ${m.dfE} df).` },
      ] },
      { n: 22, points: 1, lesson: 23, title: "A coefficient in context", parts: [
        { label: "The salespeople coefficient", cell: q22.cell, box: q22.box, tone: "pink", formula: "",
          answer: `For two months with the same advertising spend, each extra salesperson on the floor is associated with about ${r2(c2)} more cars sold that month, on average.`,
          written: [
            `Each extra salesperson is associated with about ${r2(c2)} more cars sold per month`,
            "Holding advertising fixed (at the same advertising spend)",
            `It is significant (p ≈ ${m.p[2].toExponential(1)}), so this effect is unlikely to be chance`,
          ],
          explain: "A multiple regression coefficient is the change in predicted y for a one-unit increase in that x, holding all the other x's fixed." },
      ] },
      { n: 23, points: 1, lesson: 23, title: "The logarithm column", parts: logParts },
      { n: 24, points: 2, lesson: 23, title: "Regression on the logarithm and a prediction", parts: [
        part({ label: "y-intercept", cell: q24.b0, tone: "blue", answer: lo.b[0], formula: `=INTERCEPT(${RL},${RM})`, explain: `=INTERCEPT(log column, month column) = ${r4(lo.b[0])}.`,
          traps: [{ value: raw.b[0], why: "Regressed the raw enquiries; use the LOG column as Y." }] }),
        part({ label: "slope", cell: q24.b1, tone: "blue", answer: lo.b[1], formula: `=SLOPE(${RL},${RM})`, explain: `=SLOPE(log column, month column) = ${r4(lo.b[1])} per month.`,
          traps: [{ value: raw.b[1], why: "Regressed the raw enquiries; use the LOG column as Y." }] }),
        part({ label: `Enquiries in month ${M0}`, cell: q24.p, tone: "blue", answer: predEnq, formula: `=10^(${q24.b0}+${q24.b1}*${M0})`,
          explain: `The predicted logarithm is ${r4(lo.b[0])} + ${r4(lo.b[1])} × ${M0} = ${r4(pl)}; undo the logarithm: 10^${r4(pl)} = ${r2(predEnq)} enquiries.`,
          traps: [{ value: pl, why: "That is still the logarithm: raise 10 to it." }, { value: Math.exp(pl), why: "Undid LOG with EXP: base 10 needs 10^." }, { value: raw.b[0] + raw.b[1] * M0, why: "Used a straight line on the raw enquiries." }] }),
      ] },
      { n: 25, points: 1, lesson: 23, title: "Why the logarithm", parts: [
        { label: "Why the logarithm", cell: q25.cell, box: q25.box, tone: "pink", formula: "",
          answer: `The enquiries grow by multiplying (about ${pct(g - 1)} more each month), so their scatter chart curves upwards and a straight line on the raw numbers is not appropriate. The logarithm turns multiplying into adding, so LOG(enquiries) against month is close to a straight line (R² = ${r3(lo.r2)}). 10^β₁ = ${r3(g)}: each month the model multiplies the predicted enquiries by about ${r3(g)}, a growth of about ${pct(g - 1)} a month.`,
          written: [
            "The raw enquiries curve upwards (they grow by multiplying), so a straight line does not fit (linearity fails)",
            `The logarithm turns multiplying growth into adding, so LOG(enquiries) is close to a straight line in month (R² = ${r3(lo.r2)})`,
            `10^β₁ = ${r3(g)}: predicted enquiries are multiplied by about ${r3(g)} each month, i.e. grow by about ${pct(g - 1)} a month`,
          ],
          explain: "His Lesson 23 exercise: when a scatter chart curves sharply upwards take =LOG, regress the logarithm, and undo with 10^." },
      ] },
    ],
  };
})();

export const GEN_1623: DPaper = {
  id: "dx:gen1623",
  title: "Practice exam: Lessons 16–23",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 16–23 (AQM Prep)",
  file: "AQM-Practice-exam-L16-23",
  minutes: 60,
  inSheet: true,
  instructions: [
    "This exam is 1 hour long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "For hypothesis testing simply write R for reject and DR for don't reject.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [ht, two, reg, multi],
};
