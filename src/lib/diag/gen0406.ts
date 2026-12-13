// Practice exam on Lessons 4–6 (30 minutes, 21 points) in the in-worksheet format of dx:gen1618: every question
// is written in the workbook itself (number in column B, text in C, answer cells under it with a label to their
// left, data tables on the right headed "Table k"). There was no Lesson 5.
//   Descriptive statistics [12]  1 mean, median, STDEV.S (L4)  2 mean or median for a "typical" delivery (L4, written)
//                                3 quartiles, IQR, capped whiskers (L4)  4 a percentile (L4)  5 Z-score of the slowest (L4)
//                                6 changing units: a price rise and a flat fee (L4)  7 why the fee leaves S alone (L4, written)
//   Histograms [9]               8 Toolpak bin frequencies with COUNTIF/COUNTIFS (L6)  9 the shape, and how you know
//                                (L6, choice + written)  10 outliers: IQR rule and |z| > 3 (L6)  11 remove them? (L6, written)
// About 15 points of Excel work and 6 of written explanation. New scenarios (parcel delivery times, a food truck's
// daily sales, gym visits); every number fixed by a mulberry32 seed and every answer computed here from the data.
// The professor's conventions: sample measures (STDEV.S, VAR.S), QUARTILE.INC/PERCENTILE.INC with the .EXC values
// accepted, whiskers capped by the data (upper = the smaller of MAX and Q3 + 1.5·IQR, lower = the greater of MIN
// and Q1 − 1.5·IQR), Toolpak bins count values > the previous limit and ≤ their own.
import { qn, table, label, text, hint, col, data, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor } from "../lessons/kit.ts";

// ---------- local helpers (as in final60.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const sdP = (xs: number[]) => Math.sqrt(varS(xs) * (xs.length - 1) / xs.length);
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
/** PERCENTILE.EXC / QUARTILE.EXC: rank p(n + 1). */
function pctExc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length + 1) - 1; const lo = Math.floor(h); return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; }
/** PERCENTILE.INC / QUARTILE.INC: rank 1 + p(n − 1). */
function pctInc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length - 1); const lo = Math.floor(h); return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; }
const exp1 = (rng: () => number) => -Math.log(1 - rng());
/** A part, dropping any trap that sits too close to the answer or an accepted alternative (checkPaper rejects those). */
function part(p: DPart): DPart {
  const q = { ...p };
  const tol = tolFor(p);
  if (q.alts) { q.alts = q.alts.filter((a) => Math.abs(a - Number(p.answer)) > tol); if (!q.alts.length) delete q.alts; }
  if (!q.traps) return q;
  const keep = [Number(p.answer), ...(q.alts ?? [])];
  const traps = q.traps.filter((t) => Number.isFinite(t.value) && keep.every((a) => Math.abs(t.value - a) > tol * 1.5 + 1e-12));
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
const r4 = (x: number) => round(x, 4);
const r2 = (x: number) => round(x, 2);
const EXC_OK = "QUARTILE.EXC also counts: he has used both.";
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (≈ 98) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J) are kept to ≤ 96 characters. */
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
// Table 1: same-day parcel delivery times (minutes), right-skewed. For QUARTILE.INC and .EXC alike the slowest
// parcels sit beyond Q3 + 1.5·IQR (so the upper whisker is the fence) and the quickest inside Q1 − 1.5·IQR (so the
// lower whisker is the min): both halves of his rule get used. The mean sits clearly above the median.
const N1 = 25;
const T1 = (() => {
  const rng = mulberry32(202604060);
  for (let k = 0; k < 50000; k++) {
    const x = Array.from({ length: N1 }, () => Math.round(Math.exp(Math.log(44) + 0.3 * gauss(rng))));
    if (x.some((v) => v < 20 || v > 150)) continue;
    const mx = Math.max(...x), mn = Math.min(...x);
    if (x.filter((v) => v === mx).length > 1) continue;
    const ok = [pctInc, pctExc].every((q) => {
      const q1 = q(x, 0.25), q3 = q(x, 0.75), iqr = q3 - q1;
      return mx > q3 + 1.5 * iqr + 3 && mn > q1 - 1.5 * iqr + 3;
    });
    if (!ok) continue;
    const m = mean(x), md = pctInc(x, 0.5), z = (mx - m) / sdS(x);
    if (m - md < 3 || m - md > 9 || z < 2.4 || z > 3.4) continue;
    return x;
  }
  throw new Error("gen0406: no delivery data");
})();
// Food truck: last month's daily sales (mean, standard deviation); next month prices rise 10% and an office park
// pays a flat fee per day, so each day's income is y = 1.1x + FEE.
const FT = (() => {
  const rng = mulberry32(202604061);
  const m = 700 + 10 * Math.floor(rng() * 41), s = 120 + 5 * Math.floor(rng() * 21), fee = [50, 60, 75, 80][Math.floor(rng() * 4)];
  return { m, s, fee, k: 1.1 };
})();
// Table 2: gym visits in September (30 days; a visit is a day the member swiped in) for 40 members, right-skewed,
// with one impossible value (a typo: 41 for 14). The IQR rule flags the typo and some genuine near-daily members;
// |z| > 3 flags only the typo, so the two definitions disagree (Questions 10 and 11).
const N2 = 40, TYPO = 41, BINS = [0, 4, 8, 12, 16, 20, 24, 28];
const toolpak = (x: number[], i: number) => x.filter((v) => (i === 0 ? true : v > BINS[i - 1]) && v <= BINS[i]).length;
const halfOpen = (x: number[], i: number) => x.filter((v) => (i === 0 ? true : v >= BINS[i - 1]) && v < BINS[i]).length;
const fences = (x: number[], q: (x: number[], p: number) => number) => { const q1 = q(x, 0.25), q3 = q(x, 0.75), iqr = q3 - q1; return { q1, q3, iqr, lo: q1 - 1.5 * iqr, hi: q3 + 1.5 * iqr }; };
const T2 = (() => {
  const rng = mulberry32(202604062);
  for (let k = 0; k < 200000; k++) {
    const x = Array.from({ length: N2 - 1 }, () => (rng() < 0.08 ? 0 : Math.min(30, Math.floor(4.6 * (exp1(rng) + exp1(rng))))));
    x.splice(Math.floor(rng() * N2), 0, TYPO);
    const fi = fences(x, pctInc), fe = fences(x, pctExc);
    const cI = x.filter((v) => v > fi.hi || v < fi.lo).length, cE = x.filter((v) => v > fe.hi || v < fe.lo).length;
    if (cI !== cE || cI < 3 || cI > 4) continue;
    if (x.some((v) => v !== TYPO && v > fi.hi && v < 22)) continue;
    if (x.some((v) => [fi.hi, fi.lo, fe.hi, fe.lo].some((f) => Math.abs(v - f) < 0.2))) continue;
    const m = mean(x), s = sdS(x);
    const zs = x.map((v) => Math.abs(v - m) / s);
    if (zs.filter((z) => z > 3).length !== 1 || zs.some((z) => Math.abs(z - 3) < 0.15)) continue;
    if (x.filter((v) => v === 0).length < 2) continue;
    const f = BINS.map((_, i) => toolpak(x, i));
    const peak = f.indexOf(Math.max(...f));
    if (peak < 1 || peak > 2 || f.filter((v) => v === Math.max(...f)).length > 1) continue;
    if (BINS.filter((_, i) => toolpak(x, i) !== halfOpen(x, i)).length < 3) continue;
    if (m - pctInc(x, 0.5) < 1.5) continue;
    return x;
  }
  throw new Error("gen0406: no gym data");
})();

// =====================================================================================================
// 1. Descriptive statistics [12]  (Lesson 4)
// =====================================================================================================
const desc: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R = `K5:K${4 + N1}`;
  table(c, "J3", "Table 1"); table(c, "J4", "Parcel"); table(c, "K4", "Time (min)");
  col(c, "J", 5, T1.map((_, i) => i + 1)); col(c, "K", 5, T1);

  const m = mean(T1), md = pctInc(T1, 0.5), s = sdS(T1), mx = Math.max(...T1), mn = Math.min(...T1);
  const qI = [pctInc(T1, 0.25), pctInc(T1, 0.75)], qE = [pctExc(T1, 0.25), pctExc(T1, 0.75)];
  const iqrI = qI[1] - qI[0], iqrE = qE[1] - qE[0];
  const upI = Math.min(mx, qI[1] + 1.5 * iqrI), upE = Math.min(mx, qE[1] + 1.5 * iqrE);
  const loI = Math.max(mn, qI[0] - 1.5 * iqrI), loE = Math.max(mn, qE[0] - 1.5 * iqrE);
  const p90 = pctInc(T1, 0.9), p90e = pctExc(T1, 0.9);
  const z = (mx - m) / s;
  const nSlow = T1.filter((v) => v > upI).length;
  const { m: FM, s: FS, fee: FEE } = FT;
  const nm = 1.1 * FM + FEE, ns = 1.1 * FS, nv = ns * ns;

  // ---- Q1 ----
  w.say(
    "A courier offers same-day parcel delivery across the city. Table 1 shows the delivery times,",
    `in minutes from pick-up to doorstep, of a random sample of ${N1} parcels delivered last week.`,
  );
  w.skip();
  w.ask(1, "What are the mean, the median and the standard deviation of the delivery times? [2]");
  const q1 = { m: w.ans("Mean"), md: w.ans("Median"), s: w.ans("Std. deviation") };
  w.skip();
  // ---- Q2 ----
  w.ask(2,
    "The courier's website quotes one number as a \"typical\" delivery time. Should it quote the mean",
    "or the median from Question 1? Explain your answer using your numbers. [2]",
  );
  const q2 = w.box("Your answer");
  w.skip();
  // ---- Q3 ----
  w.ask(3, "Using QUARTILE.INC, find the first and third quartiles, the interquartile range, and the upper", "and lower whiskers of a boxplot of the delivery times. [3]");
  const q3 = { q1: w.ans("Q1 (first quartile)"), q3: w.ans("Q3 (third quartile)"), iqr: w.ans("IQR"), up: w.ans("Upper whisker"), lo: w.ans("Lower whisker") };
  w.skip();
  // ---- Q4 ----
  w.ask(4, "Using PERCENTILE.INC, find the 90th percentile of the delivery times: the time that 90% of", "the parcels in the sample were quicker than. [1]");
  const q4 = w.ans("Delivery time (min)");
  w.skip();
  // ---- Q5 ----
  w.ask(5, "Using your answers to Question 1, what is the Z-score of the slowest delivery in Table 1? [1]");
  const q5 = w.ans("Z-score");
  w.skip();
  // ---- Q6 ----
  w.say(
    `Last month a food truck's daily sales had a mean of $${FM} and a standard deviation of $${FS}.`,
    `Next month the owner raises every price by 10%, and an office park pays the truck a flat $${FEE} a day`,
    "to park outside its offices. Assume that every day the truck sells exactly what it sold last month.",
  );
  w.skip();
  w.ask(6, "What will be the mean, the standard deviation and the variance of the truck's daily income next month? [2]");
  const q6 = { m: w.ans("New mean ($)"), s: w.ans("New std. dev. ($)"), v: w.ans("New variance ($²)") };
  w.skip();
  // ---- Q7 ----
  w.ask(7, `Explain why the $${FEE} a day changes the mean daily income but not its standard deviation, while the`, "10% price rise changes both. [1]");
  const q7 = w.box("Your answer", 3);

  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: `A courier offers same-day parcel delivery across the city. Table 1 shows the delivery times, in minutes from pick-up to doorstep, of a random sample of ${N1} parcels delivered last week.` },
      { kind: "q", n: 1, text: "What are the mean, the median and the standard deviation of the delivery times?", points: 2 },
      { kind: "q", n: 2, text: "The courier's website quotes one number as a \"typical\" delivery time. Should it quote the mean or the median from Question 1? Explain your answer using your numbers.", points: 2 },
      { kind: "q", n: 3, text: "Using QUARTILE.INC, find the first and third quartiles, the interquartile range, and the upper and lower whiskers of a boxplot of the delivery times.", points: 3 },
      { kind: "q", n: 4, text: "Using PERCENTILE.INC, find the 90th percentile of the delivery times: the time that 90% of the parcels in the sample were quicker than.", points: 1 },
      { kind: "q", n: 5, text: "Using your answers to Question 1, what is the Z-score of the slowest delivery in Table 1?", points: 1 },
      { kind: "lead", text: `Last month a food truck's daily sales had a mean of $${FM} and a standard deviation of $${FS}. Next month the owner raises every price by 10%, and an office park pays the truck a flat $${FEE} a day to park outside its offices. Assume that every day the truck sells exactly what it sold last month.` },
      { kind: "q", n: 6, text: "What will be the mean, the standard deviation and the variance of the truck's daily income next month?", points: 2 },
      { kind: "q", n: 7, text: `Explain why the $${FEE} a day changes the mean daily income but not its standard deviation, while the 10% price rise changes both.`, points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 2, lesson: 4, title: "Mean, median and standard deviation", parts: [
        part({ label: "Mean", cell: q1.m, tone: "blue", answer: m, formula: `=AVERAGE(${R})`, explain: `AVERAGE of the ${N1} delivery times: x̄ = ${r4(m)} minutes.`,
          traps: [{ value: md, why: "That is the median; the mean is AVERAGE." }] }),
        part({ label: "Median", cell: q1.md, tone: "blue", answer: md, formula: `=MEDIAN(${R})`, explain: `MEDIAN: half the parcels took less than ${md} minutes and half took more.`,
          traps: [{ value: m, why: "That is the mean; the median is MEDIAN." }] }),
        part({ label: "Std. deviation", cell: q1.s, tone: "blue", answer: s, formula: `=STDEV.S(${R})`, explain: `A sample of parcels, so the sample standard deviation STDEV.S (divides by n − 1): S = ${r4(s)}.`,
          traps: [{ value: sdP(T1), why: "STDEV.P divides by n and is for a whole population; this is a sample, so STDEV.S." }, { value: s * s, why: "That is the variance (VAR.S); the standard deviation is its square root." }] }),
      ] },
      { n: 2, points: 2, lesson: 4, title: "Mean or median for a typical delivery", parts: [
        { label: "Mean or median", cell: q2.cell, box: q2.box, tone: "pink", formula: "",
          answer: `The median, ${md} minutes. The mean (${r2(m)} minutes) is pulled up by a few very slow deliveries, up to ${mx} minutes, so the times are right-skewed and the mean is higher than what most customers experience. The median is not affected by those few slow parcels: half of all deliveries arrive within ${md} minutes.`,
          written: [
            `The median (${md} min) is the better "typical" time`,
            `The mean (${r2(m)} min) is above the median because a few very slow deliveries (up to ${mx} min) pull it up: the data are right-skewed`,
            `The median ignores how extreme those slow parcels are: half of the deliveries take less than ${md} minutes`,
          ],
          explain: "His Midterm 1 syllabus: \"be able to verbalize the meaning of these numbers with respect to a given data set\". The mean is the centre of mass, so a long tail drags it; the median only depends on the middle." },
      ] },
      { n: 3, points: 3, lesson: 4, title: "Quartiles, IQR and the boxplot whiskers", parts: [
        part({ label: "Q1 (first quartile)", cell: q3.q1, tone: "blue", answer: qI[0], alts: [qE[0]], formula: `=QUARTILE.INC(${R},1)`, explain: `QUARTILE.INC(data, 1) = ${r4(qI[0])}. ${EXC_OK} (${r4(qE[0])})` }),
        part({ label: "Q3 (third quartile)", cell: q3.q3, tone: "blue", answer: qI[1], alts: [qE[1]], formula: `=QUARTILE.INC(${R},3)`, explain: `QUARTILE.INC(data, 3) = ${r4(qI[1])}. ${EXC_OK} (${r4(qE[1])})` }),
        part({ label: "IQR", cell: q3.iqr, tone: "blue", answer: iqrI, alts: [iqrE], formula: `=${q3.q3}-${q3.q1}`, explain: `IQR = Q3 − Q1 = ${r4(qI[1])} − ${r4(qI[0])} = ${r4(iqrI)} (the .EXC quartiles give ${r4(iqrE)}, also accepted).`,
          traps: [{ value: mx - mn, why: "That is the range (max − min), not the IQR (Q3 − Q1)." }] }),
        part({ label: "Upper whisker", cell: q3.up, tone: "blue", answer: upI, alts: [upE], formula: `=MIN(MAX(${R}),${q3.q3}+1.5*${q3.iqr})`,
          explain: `The upper whisker is the smaller of MAX and Q3 + 1.5·IQR. Here Q3 + 1.5·IQR = ${r4(qI[1] + 1.5 * iqrI)} is below the max ${mx}, so the whisker stops at ${r4(upI)} and the ${nSlow} slowest parcel${nSlow === 1 ? " is" : "s are"} drawn beyond it (.EXC quartiles: ${r4(upE)}, also accepted).`,
          traps: [{ value: mx, why: `The max (${mx}) is beyond Q3 + 1.5·IQR, so the whisker stops at Q3 + 1.5·IQR: it is the smaller of the two.` }, { value: Math.min(mx, qI[1] + iqrI), why: "Forgot the 1.5: Q3 + 1.5·IQR." }] }),
        part({ label: "Lower whisker", cell: q3.lo, tone: "blue", answer: loI, alts: [loE], formula: `=MAX(MIN(${R}),${q3.q1}-1.5*${q3.iqr})`,
          explain: `The lower whisker is the greater of MIN and Q1 − 1.5·IQR. Here Q1 − 1.5·IQR = ${r4(qI[0] - 1.5 * iqrI)} is below the quickest delivery (${mn}), so the whisker is the min, ${mn}.`,
          traps: [{ value: qI[0] - 1.5 * iqrI, why: `Q1 − 1.5·IQR is below the quickest delivery (${mn}); a whisker never reaches past the data, so it is the greater of the two: the min.` }, { value: qE[0] - 1.5 * iqrE, why: "Q1 − 1.5·IQR is below the min; the whisker is the greater of the two: the min." }] }),
      ] },
      { n: 4, points: 1, lesson: 4, title: "A percentile", parts: [
        part({ label: "Delivery time (min)", cell: q4, tone: "blue", answer: p90, alts: [p90e], formula: `=PERCENTILE.INC(${R},0.9)`,
          explain: `90% of the times lie below the 90th percentile: PERCENTILE.INC(data, 0.9) = ${r4(p90)} (PERCENTILE.EXC gives ${r4(p90e)}, also accepted).`,
          traps: [{ value: pctInc(T1, 0.1), why: "Used k = 0.1: \"90% are quicker than\" means 90% of the data lie below the value, so k = 0.9." }] }),
      ] },
      { n: 5, points: 1, lesson: 4, title: "Z-score of the slowest delivery", parts: [
        part({ label: "Z-score", cell: q5, tone: "blue", answer: z, formula: `=(MAX(${R})-${q1.m})/${q1.s}`,
          explain: `Z = (Xᵢ − x̄)/S = (${mx} − ${r4(m)})/${r4(s)} = ${r4(z)}: the slowest parcel is ${r2(z)} standard deviations above the mean.`,
          traps: [{ value: (mx - m) / sdP(T1), why: "Divided by the population standard deviation (STDEV.P)." }, { value: (m - mx) / s, why: "Sign flipped: it is (value − mean)/S." }, { value: (mx - md) / s, why: "Used the median; the Z-score measures distance from the mean." }, { value: (mx - m) / (s * s), why: "Divided by the variance; divide by the standard deviation." }] }),
      ] },
      { n: 6, points: 2, lesson: 4, title: "Changing units: a price rise and a flat fee", parts: [
        part({ label: "New mean ($)", cell: q6.m, tone: "pink", answer: nm, formula: `=1.1*${FM}+${FEE}`,
          explain: `Every day's income is y = 1.1x + ${FEE}, so the mean is 1.1 × ${FM} + ${FEE} = ${r2(nm)}.`,
          traps: [{ value: 1.1 * FM, why: `Forgot the flat $${FEE} a day.` }, { value: FM + FEE, why: "Forgot the 10% rise." }, { value: 1.1 * (FM + FEE), why: "Applied the 10% to the flat fee too: only the sales rise by 10%." }] }),
        part({ label: "New std. dev. ($)", cell: q6.s, tone: "pink", answer: ns, formula: `=1.1*${FS}`,
          explain: `Multiplying by 1.1 stretches every distance from the mean by 1.1; adding $${FEE} moves every day by the same amount and does not change the spread: 1.1 × ${FS} = ${r2(ns)}.`,
          traps: [{ value: 1.1 * FS + FEE, why: `Adding $${FEE} to every day does not change the spread.` }, { value: FS, why: "The 10% rise stretches the spread by 1.1." }, { value: 1.21 * FS, why: "The standard deviation scales by 1.1; it is the variance that scales by 1.1² = 1.21." }] }),
        part({ label: "New variance ($²)", cell: q6.v, tone: "pink", answer: nv, formula: `=(1.1*${FS})^2`,
          explain: `The variance is the square of the standard deviation: (1.1 × ${FS})² = 1.21 × ${FS}² = ${r2(nv)} (in $²).`,
          traps: [{ value: 1.1 * FS * FS, why: "The variance scales by 1.1², not 1.1." }, { value: nv + FEE, why: `Adding $${FEE} does not change the variance.` }, { value: FS * FS, why: "That is last month's variance; the 10% rise multiplies it by 1.21." }] }),
      ] },
      { n: 7, points: 1, lesson: 4, title: "Why a flat fee doesn't change the spread", parts: [
        { label: "Why the fee leaves the std. dev. alone", cell: q7.cell, box: q7.box, tone: "pink", formula: "",
          answer: `The $${FEE} is added to every day, so every day's income and the mean move up by the same $${FEE}: each day's distance from the mean is unchanged, so the standard deviation is unchanged. The 10% rise multiplies every day's sales by 1.1, which stretches each distance from the mean by 1.1, so the standard deviation grows by 10% (to $${r2(ns)}) as well as the mean.`,
          written: [
            `Adding $${FEE} to every day shifts all the values and the mean by the same amount`,
            "The distances from the mean (the spread) don't change, so the standard deviation and variance stay the same",
            `Multiplying by 1.1 stretches every distance from the mean by 1.1: S becomes 1.1 × ${FS} = ${r2(ns)} and the variance is multiplied by 1.21`,
          ],
          explain: "Like his Spring 2026 Exam 1 Celsius → Fahrenheit questions: y = ax + b gives mean a·x̄ + b, standard deviation a·S, variance a²·S²." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Histograms [9]  (Lesson 6: Toolpak bins, shape, outliers by the IQR rule and |z| > 3)
// =====================================================================================================
const hist: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const R = `K5:K${4 + N2}`;
  table(c, "J3", "Table 2"); table(c, "J4", "Member"); table(c, "K4", "Visits");
  col(c, "J", 5, T2.map((_, i) => i + 1)); col(c, "K", 5, T2);
  const B0 = 5, NB = BINS.length;
  table(c, "M3", "Table 3"); table(c, "M4", "Bin", "center"); table(c, "N4", "Frequency", "center");
  col(c, "M", B0, BINS); data(c, `M${B0 + NB}`, "More");

  const m = mean(T2), s = sdS(T2), md = pctInc(T2, 0.5);
  const fI = fences(T2, pctInc), fE = fences(T2, pctExc);
  const flagged = sorted(T2.filter((v) => v > fI.hi || v < fI.lo));
  const genuine = flagged.filter((v) => v !== TYPO);
  const nIqr = flagged.length, nExt = T2.filter((v) => Math.abs(v - m) / s > 3).length;
  const nZ2 = T2.filter((v) => Math.abs(v - m) / s > 2).length;
  const nExtP = T2.filter((v) => Math.abs(v - m) / sdP(T2) > 3).length;
  const freq = BINS.map((_, i) => toolpak(T2, i)), more = T2.filter((v) => v > BINS[NB - 1]).length;
  const peak = freq.indexOf(Math.max(...freq));
  const zTypo = (TYPO - m) / s, zTop = (genuine[genuine.length - 1] - m) / s;
  const list = (xs: number[]) => xs.length === 1 ? `${xs[0]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

  w.say(
    `A gym recorded how many times each of ${N2} randomly chosen members visited in September,`,
    "which has 30 days. A visit is a day on which the member swiped their card at the door.",
    "The numbers are in Table 2.",
  );
  w.skip();
  // ---- Q8 ----
  w.ask(8,
    "Complete the Frequency column of Table 3 with formulas that give exactly the counts the Data",
    "Analysis Toolpak's Histogram tool gives for these bins (each bin counts the values above the",
    "previous bin and up to and including its own; More counts the values above the last bin). [2]",
  );
  w.skip();
  // ---- Q9 ----
  w.ask(9, "Describe the shape of a histogram of the visits (the frequencies in Table 3), and explain", "how you know. [2]");
  const q9a = w.ans("Shape", "Symmetric, Skewed right, Skewed left or Bimodal");
  w.skip();
  const q9b = w.box("How you know", 3);
  w.skip();
  // ---- Q10 ----
  w.ask(10,
    "Using QUARTILE.INC, find the lower and upper limits of the IQR rule (Q1 − 1.5·IQR and",
    "Q3 + 1.5·IQR) and the number of outliers by this rule. Then find the number of extreme",
    "outliers: members whose Z-score (using the mean and STDEV.S of Table 2) is greater than 3",
    "or less than −3. [3]",
  );
  const q10 = { lo: w.ans("Lower limit"), hi: w.ans("Upper limit"), n: w.ans("Outliers (IQR rule)"), x: w.ans("Extreme outliers") };
  w.skip();
  // ---- Q11 ----
  w.ask(11,
    "Do the two outlier definitions in Question 10 flag the same members? The manager wants to",
    "delete every outlier before working out the average number of visits. Should she delete all",
    "of them? Explain, and say which value, if any, she should remove. [2]",
  );
  const q11 = w.box("Your answer", 4);

  const fParts: DPart[] = BINS.map((b, i) => part({
    label: `Frequency, bin ${b}`, cell: `N${B0 + i}`, tone: "blue", answer: freq[i], tol: 0,
    formula: i === 0 ? `=COUNTIF(${R},"<="&M${B0})` : `=COUNTIFS(${R},">"&M${B0 + i - 1},${R},"<="&M${B0 + i})`,
    explain: i === 0
      ? `The Toolpak's first bin counts every value ≤ 0: the ${freq[0]} members who never came. =COUNTIF(visits,"<="&M${B0}).`
      : `Bin ${b} counts the values > ${BINS[i - 1]} and ≤ ${b} (a member with exactly ${b} visits belongs here): ${freq[i]}.`,
    traps: [{ value: halfOpen(T2, i), why: `Put values equal to a bin limit in the next bin. The Toolpak counts a value equal to ${b} in bin ${b}.` }],
  }));
  fParts.push(part({
    label: "Frequency, More", cell: `N${B0 + NB}`, tone: "blue", answer: more, tol: 0, formula: `=COUNTIF(${R},">"&M${B0 + NB - 1})`,
    explain: `More counts the values above the last bin, ${BINS[NB - 1]}: ${more}.`,
    traps: [{ value: T2.filter((v) => v >= BINS[NB - 1]).length, why: `A value equal to ${BINS[NB - 1]} belongs in bin ${BINS[NB - 1]}, not in More.` }],
  }));

  return {
    tab: "Histograms", title: "Histograms",
    items: [
      { kind: "lead", text: `A gym recorded how many times each of ${N2} randomly chosen members visited in September, which has 30 days. A visit is a day on which the member swiped their card at the door. The numbers are in Table 2.` },
      { kind: "q", n: 8, text: "Complete the Frequency column of Table 3 with formulas that give exactly the counts the Data Analysis Toolpak's Histogram tool gives for these bins (each bin counts the values above the previous bin and up to and including its own; More counts the values above the last bin).", points: 2 },
      { kind: "q", n: 9, text: "Describe the shape of a histogram of the visits (the frequencies in Table 3), and explain how you know.", points: 2 },
      { kind: "q", n: 10, text: "Using QUARTILE.INC, find the lower and upper limits of the IQR rule (Q1 − 1.5·IQR and Q3 + 1.5·IQR) and the number of outliers by this rule. Then find the number of extreme outliers: members whose Z-score (using the mean and STDEV.S of Table 2) is greater than 3 or less than −3.", points: 3 },
      { kind: "q", n: 11, text: "Do the two outlier definitions in Question 10 flag the same members? The manager wants to delete every outlier before working out the average number of visits. Should she delete all of them? Explain, and say which value, if any, she should remove.", points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 9, 10: 9, 11: 3, 12: 9, 13: 11 },
    questions: [
      { n: 8, points: 2, lesson: 6, title: "Toolpak histogram frequencies", parts: fParts },
      { n: 9, points: 2, lesson: 6, title: "The shape of the histogram", parts: [
        { label: "Shape", cell: q9a, tone: "pink", options: ["Symmetric", "Skewed right", "Skewed left", "Bimodal"], answer: "Skewed right", formula: "\"Skewed right\"",
          explain: `The tallest bar is bin ${BINS[peak]} (${freq[peak]} members), near the left, with a long tail to the right: right skewed ("if pushed to the left it is right skewed").` },
        { label: "How you know", cell: q9b.cell, box: q9b.box, tone: "pink", formula: "",
          answer: `Most members visit only a few times: the tallest bar is the bin up to ${BINS[peak]} visits (${freq[peak]} members), with ${freq[0]} who never came. A few members come almost every day, which makes a long tail to the right. So the peak is pushed to the left and the histogram is right skewed; the mean (${r2(m)}) is above the median (${md}).`,
          written: [
            `The peak is at the low end (bin ${BINS[peak]}, ${freq[peak]} members): most members visit only a few times`,
            "A long tail to the right: a few members visit almost every day",
            `Peak pushed left, tail right = right (positive) skew; the mean ${r2(m)} > the median ${md}`,
          ],
          explain: "Lesson 6: \"If a histogram has a peak which is pushed to a side it is skew. If pushed to the right/left it is left/right skewed.\" The tail's side names the skew." },
      ] },
      { n: 10, points: 3, lesson: 6, title: "Outliers: the IQR rule and |z| > 3", parts: [
        part({ label: "Lower limit", cell: q10.lo, tone: "blue", answer: fI.lo, alts: [fE.lo], formula: `=QUARTILE.INC(${R},1)-1.5*(QUARTILE.INC(${R},3)-QUARTILE.INC(${R},1))`,
          explain: `Q1 − 1.5·IQR = ${r4(fI.q1)} − 1.5 × ${r4(fI.iqr)} = ${r4(fI.lo)} (.EXC: ${r4(fE.lo)}, also accepted). It is below 0, so no member can be a low outlier.`,
          traps: [{ value: fI.q1 - fI.iqr, why: "Forgot the 1.5." }, { value: Math.max(Math.min(...T2), fI.lo), why: "That is the lower whisker (capped at the min); the IQR rule's limit is Q1 − 1.5·IQR itself." }] }),
        part({ label: "Upper limit", cell: q10.hi, tone: "blue", answer: fI.hi, alts: [fE.hi], formula: `=QUARTILE.INC(${R},3)+1.5*(QUARTILE.INC(${R},3)-QUARTILE.INC(${R},1))`,
          explain: `Q3 + 1.5·IQR = ${r4(fI.q3)} + 1.5 × ${r4(fI.iqr)} = ${r4(fI.hi)} (.EXC: ${r4(fE.hi)}, also accepted).`,
          traps: [{ value: fI.q3 + fI.iqr, why: "Forgot the 1.5." }, { value: Math.max(...T2), why: "That is the max; the limit is Q3 + 1.5·IQR." }] }),
        part({ label: "Outliers (IQR rule)", cell: q10.n, tone: "blue", answer: nIqr, tol: 0, formula: `=COUNTIF(${R},">"&${q10.hi})+COUNTIF(${R},"<"&${q10.lo})`,
          explain: `Values above ${r4(fI.hi)} or below ${r4(fI.lo)}: ${list(flagged)}, so ${nIqr} outliers (the .EXC limits flag the same members).` }),
        part({ label: "Extreme outliers", cell: q10.x, tone: "blue", answer: nExt, tol: 0,
          formula: `=COUNTIF(${R},">"&(AVERAGE(${R})+3*STDEV.S(${R})))+COUNTIF(${R},"<"&(AVERAGE(${R})-3*STDEV.S(${R})))`,
          explain: `|z| > 3 means above x̄ + 3S = ${r4(m + 3 * s)} or below x̄ − 3S. Only the ${TYPO} (z = ${r2(zTypo)}) qualifies; the next largest, ${genuine[genuine.length - 1]}, has z = ${r2(zTop)}. (With a Z-score column: =COUNTIF(z,">3")+COUNTIF(z,"<-3").)`,
          traps: [{ value: nZ2, why: "That counts |z| > 2. Extreme outliers need |z| > 3." }, { value: nExtP, why: "Used STDEV.P; the sample standard deviation is STDEV.S." }, { value: nIqr, why: "That is the IQR-rule count; extreme outliers use Z-scores." }] }),
      ] },
      { n: 11, points: 2, lesson: 6, title: "Should the outliers be deleted?", parts: [
        { label: "Should she delete all the outliers", cell: q11.cell, box: q11.box, tone: "pink", formula: "",
          answer: `The definitions don't agree: the IQR rule flags ${nIqr} members (${list(flagged)} visits) but only the ${TYPO} has |z| > 3. Outliers are subjective, so no, she should not delete all of them. She should remove only the ${TYPO}: it is impossible (September has only 30 days), so it is a data error and should be removed or corrected. The members with ${list(genuine)} visits are possible: they are real members who come almost every day, so they should be kept; deleting them would make the average number of visits too low.`,
          written: [
            `The definitions disagree: the IQR rule flags ${nIqr} (${list(flagged)}), |z| > 3 flags only ${TYPO}; outliers are subjective`,
            `No, not all of them: ${TYPO} visits is impossible in a 30-day month, a data error, so remove (or correct) only that one`,
            `${list(genuine)} visits are possible (near-daily members): keep them, or the average would be understated`,
          ],
          explain: "Lesson 6 (\"How old is Dr Phil?\"): \"Outliers are subjective. There are some common definitions.\" The rules are guides; judgement decides what to remove, and only impossible values are clear errors." },
      ] },
    ],
  };
})();

export const GEN_0406: DPaper = {
  id: "dx:gen0406",
  title: "Practice exam: Lessons 4–6",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 4–6 (AQM Prep)",
  file: "AQM-Practice-exam-L04-06",
  minutes: 30,
  inSheet: true,
  instructions: [
    "This exam is 30 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Treat every data set as a sample.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [desc, hist],
};
