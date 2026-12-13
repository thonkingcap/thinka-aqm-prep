// Practice exam on Unit 1, Lessons 1–11 (60 minutes, 46 points), laid out like his Exam 1 (Fall 2026, Spring 2026,
// Fall 2025) in the in-worksheet format of gen1618.ts: no Word paper, every question written in the workbook
// (question number in column B, its text in column C, the answer cells under it with a label to their left,
// data tables on the right headed "Table k"). One tab per topic area, three business settings:
//   Linear models [10]          craft brewery: 1 monthly profit or loss (L7)  2 least number to sell (L8)
//                               3 a price cut: new least number, and why it rises (L8, part written)
//                               4 a rival's V and F from two profit figures (L8)  5 supply, demand, equilibrium (L8)
//   Descriptive statistics [18] ski resort lift tickets: 6 data types (L1)  7 COUNTIF/SUMIF/AVERAGEIF table (L2)
//                               8 which chart (L3, multiple choice)  9 measures and capped whiskers (L4)
//                               10 IQR-rule outliers, Z-score, the shared ticket (L6, part written)
//                               11 shape, mean vs median (L7, written)  12 two classes: mean, SD, Z-scores (L5)
//                               13 who did better relative to their class (L5, written)
//   Probability [8]             dental clinic appointments: 14 COUNTIFS table (L8)  15 not, and, given, or (L9)
//                               16 independent? (L10, written)  17 mutually exclusive vs independent (L9, written)
//   Random variables [10]       fillings per check-up: 18 E[X], Var[X], SD, expected revenue (L9)
//                               19 E[X] against a simulated average (L10, written)  20 normal cleaning times (L10)
//                               21 four independent cleanings: all, at least one (L11)
// About 12 points of written explanation and 1 multiple choice. New scenarios; every number fixed by a mulberry32
// seed (202691010 onwards) and every answer computed here from the data.
// The professor's conventions: STDEV.S/VAR.S, QUARTILE.INC (.EXC accepted through `alts`), whiskers capped by the
// data (upper = MIN(max, Q3 + 1.5·IQR), lower = MAX(min, Q1 − 1.5·IQR)), NORM.DIST(…, TRUE), right tail = 1 − DIST.
import { qn, table, label, text, hint, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, int, pick, round, tolFor, type Rng } from "../lessons/kit.ts";
import { normCdf, normInv } from "../stats.ts";

// ---------- local helpers (as in gen0110.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
/** PERCENTILE.INC / QUARTILE.INC: rank 1 + p(n − 1). */
function pctInc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length - 1); const lo = Math.floor(h); return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; }
/** PERCENTILE.EXC / QUARTILE.EXC: rank p(n + 1); NaN where Excel gives #NUM!. */
function pctExc(xs: number[], p: number) {
  const s = sorted(xs), n = s.length, h = p * (n + 1);
  if (h < 1 || h > n) return NaN;
  const lo = Math.floor(h);
  return lo >= n ? s[n - 1] : s[lo - 1] + (h - lo) * (s[lo] - s[lo - 1]);
}
const skew = (xs: number[]) => { const m = mean(xs), s = sdS(xs), n = xs.length; return (n / ((n - 1) * (n - 2))) * sum(xs.map((x) => ((x - m) / s) ** 3)); };
const defTol = (a: number) => Math.max(0.01, 0.002 * Math.abs(a));
/** The .EXC value as an accepted alternative when it differs from the .INC key. */
const altsFor = (inc: number, exc: number) => (Number.isFinite(exc) && Math.abs(exc - inc) > defTol(inc) ? [exc] : []);
/** A part, dropping any trap that sits too close to the answer or to an accepted alternative. */
function part(p: DPart): DPart {
  const q = { ...p };
  if (q.alts && !q.alts.length) delete q.alts;
  if (!p.traps) return q;
  const tol = tolFor(p);
  const keep = [Number(p.answer), ...(p.alts ?? [])];
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && keep.every((a) => Math.abs(t.value - a) > tol * 1.5 + 1e-12));
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
const nd = (x: number, m: number, s: number) => normCdf((x - m) / s);
const ninv = (p: number, m: number, s: number) => m + s * normInv(p);
const r4 = (x: number) => round(x, 4);
const r2 = (x: number) => round(x, 2);
const money = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 2 });
const ABCD = ["A", "B", "C", "D"];
function draw(rng: Rng, w: number[]) { let u = rng() * sum(w); for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return i; } return w.length - 1; }
/** "D12" → "$D$12". */
const abs = (a: string) => { const m = /^([A-Z]+)(\d+)$/.exec(a)!; return `$${m[1]}$${m[2]}`; };

/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J on) are kept to ≤ 96 characters. */
const BASE: Record<number, number> = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5 };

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
const written = (lab: string, b: { cell: string; box: string }, answer: string, points: string[], explain: string): DPart =>
  ({ label: lab, cell: b.cell, box: b.box, tone: "pink", formula: "", answer, written: points, explain });

// =====================================================================================================
// Data
// =====================================================================================================
// Copperline Brewing: price, unit cost, fixed costs; a price cut; the rival Hopfield's two profit figures.
const BREW = (() => {
  const rng = mulberry32(202691010);
  for (let k = 0; k < 20000; k++) {
    const P = pick(rng, [10.5, 11, 11.5, 12]), V = pick(rng, [5.25, 5.75, 6.25, 6.5]), F = pick(rng, [13800, 14400, 15600, 16200]);
    const qbe = F / (P - V), fr = qbe - Math.floor(qbe);
    if (fr < 0.15 || fr > 0.85) continue;
    const q1 = Math.floor((qbe / 30) * pick(rng, [0.7, 0.75, 0.8]));
    const P2 = P - pick(rng, [1, 1.5]);
    const qbe2 = F / (P2 - V), fr2 = qbe2 - Math.floor(qbe2);
    if (fr2 < 0.1 || fr2 > 0.9) continue;
    const Pr = pick(rng, [12.5, 13, 14]), Vr = pick(rng, [6.5, 7, 7.5, 8]), Fr = pick(rng, [12000, 13500, 15000]);
    if (Vr === V) continue;
    const qa = pick(rng, [8, 10, 12]), qb = pick(rng, [90, 100, 120]);
    const pa = 30 * qa * (Pr - Vr) - Fr, pb = 30 * qb * (Pr - Vr) - Fr;
    if (pa >= -2000 || pb <= 2000) continue;
    return { P, V, F, q1, qbe, P2, qbe2, Pr, Vr, Fr, qa, qb, pa, pb };
  }
  throw new Error("genu1: no brewery");
})();
// Kegs of craft beer in the city: Supply = c + d·P, Demand = a + b·P, from two prices.
const KEGS = (() => {
  const rng = mulberry32(202691012);
  for (let k = 0; k < 20000; k++) {
    const d = pick(rng, [4, 5, 6]), c = -pick(rng, [120, 150, 180]), b = -pick(rng, [3, 4, 5]);
    const a = c + (d - b) * int(rng, 130, 170) + pick(rng, [0, 3, 4, 6]);
    const pe = (a - c) / (d - b), qe = c + d * pe;
    const P1 = Math.round((pe * 0.8) / 10) * 10, P2 = P1 + pick(rng, [40, 50, 60]);
    if (!(P1 < pe && pe < P2)) continue;
    const S1 = c + d * P1, S2 = c + d * P2, D1 = a + b * P1, D2 = a + b * P2;
    if (S1 <= 50 || D2 <= 50) continue;
    return { a, b, c, d, pe, qe, P1, P2, S1, S2, D1, D2 };
  }
  throw new Error("genu1: no keg market");
})();

// Table 4: 40 lift tickets sold at Pine Hollow on one Saturday. Lift rides are right-skewed; one ticket was scanned
// far too often for one skier (a shared ticket). Exactly one IQR-rule outlier by .INC and .EXC alike, lower fence
// below the min, Z of the shared ticket > 3, and every other ticket is physically possible (≥ 10 minutes a ride).
const TYPES = ["Full day", "Half day", "Night"], SKILLS = ["Beginner", "Intermediate", "Advanced", "Expert"];
const N4 = 40, T0 = 5, T9 = T0 + N4 - 1;
type Ticket = { t: number; skill: number; rides: number; hours: number; price: number };
const SKI = (() => {
  const rng = mulberry32(202691011);
  for (let k = 0; k < 200000; k++) {
    const rows: Ticket[] = Array.from({ length: N4 }, () => {
      const t = draw(rng, [0.55, 0.28, 0.17]);
      const skill = draw(rng, [0.22, 0.36, 0.28, 0.14]);
      const hours = t === 0 ? Math.min(7.5, Math.max(2.5, round(5 + 1.3 * gauss(rng), 1))) : t === 1 ? Math.min(4, Math.max(1.5, round(3 + 0.5 * gauss(rng), 1))) : Math.min(3.5, Math.max(1.5, round(2.6 + 0.5 * gauss(rng), 1)));
      const rate = [1.5, 2.1, 2.6, 3.1][skill];
      const rides = Math.max(2, Math.round(hours * rate * Math.exp(0.3 * gauss(rng))));
      const price = t === 0 ? Math.min(99, Math.max(65, Math.round(81 + 8 * gauss(rng)))) : t === 1 ? Math.min(69, Math.max(45, Math.round(57 + 5 * gauss(rng)))) : Math.min(48, Math.max(30, Math.round(39 + 4 * gauss(rng))));
      return { t, skill, rides, hours, price };
    });
    // The shared ticket: a full-day ticket scanned far too often.
    const si = int(rng, 6, N4 - 6);
    rows[si] = { ...rows[si], t: 0, hours: round(5.6 + 1.2 * rng(), 1), rides: int(rng, 56, 63) };
    if (rows.some((r, i) => i !== si && r.rides * 10 > r.hours * 60)) continue;
    if (!(rows[si].rides * 10 > rows[si].hours * 60 * 1.3)) continue;
    if ([0, 1, 2].some((t) => rows.filter((r) => r.t === t).length < 6)) continue;
    if (SKILLS.some((_, s) => rows.filter((r) => r.skill === s).length < 4)) continue;
    const xs = rows.map((r) => r.rides), m = mean(xs), s = sdS(xs);
    const fen = (q: (x: number[], p: number) => number) => { const q1 = q(xs, 0.25), q3 = q(xs, 0.75), iqr = q3 - q1; return { lo: q1 - 1.5 * iqr, hi: q3 + 1.5 * iqr }; };
    const fi = fen(pctInc), fe = fen(pctExc);
    const out = (f: { lo: number; hi: number }) => xs.filter((x) => x > f.hi || x < f.lo).length;
    if (out(fi) !== 1 || out(fe) !== 1) continue;
    if (xs.some((x) => Math.abs(x - fi.hi) < 0.6 || Math.abs(x - fe.hi) < 0.6)) continue;
    const mn = Math.min(...xs);
    if (!(fi.lo < mn - 0.5 && fe.lo < mn - 0.5)) continue;
    if ((rows[si].rides - m) / s < 3.4) continue;
    if (xs.filter((x) => Math.abs((x - m) / s) > 2).length !== 1) continue;
    const rest = xs.filter((_, i) => i !== si);
    if (!(mean(rest) > pctInc(rest, 0.5) + 0.4) || skew(rest) < 0.5) continue;
    if (!(m > pctInc(xs, 0.5) + 1.5)) continue;
    // A histogram with bins of width 5: one peak in the lower part, then (almost) steadily falling.
    const bins = Array.from({ length: 13 }, (_, j) => xs.filter((x) => x > 5 * j && x <= 5 * (j + 1)).length);
    const top = bins.indexOf(Math.max(...bins));
    if (top > 2 || bins.filter((v) => v === bins[top]).length > 1) continue;
    let falls = true;
    for (let j = top + 1; j < 6; j++) if (bins[j] > bins[j - 1]) falls = false;
    if (!falls) continue;
    if (new Set(rows.map((r) => r.price)).size < 25) continue;
    return { rows, si };
  }
  throw new Error("genu1: no ski data");
})();

// Table 6: ski-school safety quiz scores (out of 10), two classes. Both contain an 8; the morning class has the
// higher mean but the smaller spread, so the morning 8 is the better score relative to its class.
const QUIZ = (() => {
  const rng = mulberry32(202691014);
  for (let k = 0; k < 50000; k++) {
    const am = Array.from({ length: 16 }, () => Math.min(10, Math.max(1, Math.round(6.9 + 1.0 * gauss(rng)))));
    const pm = Array.from({ length: 14 }, () => Math.min(10, Math.max(1, Math.round(6.2 + 2.2 * gauss(rng)))));
    if (!am.includes(8) || !pm.includes(8)) continue;
    const zA = (8 - mean(am)) / sdS(am), zP = (8 - mean(pm)) / sdS(pm);
    if (!(mean(am) > mean(pm) + 0.4) || zA - zP < 0.3 || zP < 0.25) continue;
    if (sdS(pm) < 1.6 * sdS(am)) continue;
    return { am, pm };
  }
  throw new Error("genu1: no quiz data");
})();

// Table 7: 60 appointments at Brightwater Dental. New patients miss their appointments far more often.
const KINDS = ["Check-up", "Cleaning", "Filling"], PATIENT = ["New", "Returning"], STATUS = ["Attended", "No-show"];
const N7 = 60, A0 = 5, A9 = A0 + N7 - 1;
type Appt = { k: number; p: number; s: number };
const DENT = (() => {
  const rng = mulberry32(202691013);
  for (let it = 0; it < 50000; it++) {
    const rows: Appt[] = Array.from({ length: N7 }, () => {
      const k = draw(rng, [0.4, 0.35, 0.25]);
      const p = rng() < 0.3 ? 0 : 1;
      const s = rng() < (p === 0 ? 0.32 : 0.08) ? 1 : 0;
      return { k, p, s };
    });
    if ([0, 1, 2].some((k) => [0, 1].some((s) => rows.filter((r) => r.k === k && r.s === s).length < 2))) continue;
    const nN = rows.filter((r) => r.p === 0).length, nNS = rows.filter((r) => r.s === 1).length, nNNS = rows.filter((r) => r.p === 0 && r.s === 1).length;
    if (nN < 14 || nN > 22 || nNS < 7) continue;
    if (nNNS / nN - nNS / N7 < 0.13) continue;
    return rows;
  }
  throw new Error("genu1: no dental data");
})();

// Table 9: fillings needed at a check-up, probabilities in twentieths; normal cleaning times.
const FX = [0, 1, 2, 3, 4];
const FP = (() => {
  const rng = mulberry32(202691015);
  for (let k = 0; k < 20000; k++) {
    const n = [0, 0, 0, 0, 0];
    for (let i = 0; i < 20; i++) n[draw(rng, [0.36, 0.3, 0.19, 0.1, 0.05])]++;
    if (n.some((x) => x < 1)) continue;
    const p = n.map((x) => x / 20);
    const E = sum(p.map((q, i) => q * FX[i]));
    if (Number.isInteger(round(E, 6)) || E < 0.9 || E > 1.5) continue;
    return p;
  }
  throw new Error("genu1: no filling distribution");
})();
const CLEAN = (() => {
  const rng = mulberry32(202691016);
  const mu = pick(rng, [42, 45, 48]), sd = pick(rng, [6, 7, 8]);
  const slot = 5 * Math.round((mu + 1.6 * sd) / 5);
  return { mu, sd, x1: mu + Math.round(1.2 * sd), x2: mu - Math.round(0.8 * sd), x3: mu + Math.round(0.4 * sd), slot };
})();
const FILL_PRICE = 165, CHECKUPS = 280, SIM_N = 1000;

// =====================================================================================================
// 1. Linear models [10]  (Lessons 7–8: TR, TC, breakeven, least number, a rival's costs, supply and demand)
// =====================================================================================================
const s1: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { P, V, F, q1, qbe, P2, qbe2, Pr, Vr, Fr, qa, qb, pa, pb } = BREW;
  const { a, b, c: cc, d, pe, qe, P1, P2: Q2p, S1, S2, D1, D2 } = KEGS;

  table(c, "J3", "Table 1"); table(c, "J4", "Copperline Brewing"); table(c, "K4", "Value", "center");
  const G1: [string, number][] = [["Price of a four-pack ($)", P], ["Cost of brewing a four-pack ($)", V], ["Fixed costs per month ($)", F], ["Four-packs sold per day", q1], ["New price of a four-pack ($)", P2]];
  G1.forEach(([l, v], i) => { label(c, `J${5 + i}`, l); c[`K${5 + i}`] = { v, role: "data" }; });
  table(c, "J11", "Table 2"); label(c, "J12", "Hopfield's price ($)"); c.K12 = { v: Pr, role: "data" };
  table(c, "J13", "Four-packs a day", "center"); table(c, "K13", "Profit a month ($)", "center");
  c.J14 = { v: qa, role: "data" }; c.K14 = { v: pa, role: "data" }; c.J15 = { v: qb, role: "data" }; c.K15 = { v: pb, role: "data" };
  table(c, "J17", "Table 3"); table(c, "J18", "Price of a keg ($)", "center"); table(c, "K18", "Kegs supplied", "center"); table(c, "L18", "Kegs demanded", "center");
  c.J19 = { v: P1, role: "data" }; c.K19 = { v: S1, role: "data" }; c.L19 = { v: D1, role: "data" };
  c.J20 = { v: Q2p, role: "data" }; c.K20 = { v: S2, role: "data" }; c.L20 = { v: D2, role: "data" };

  w.say(
    "Copperline Brewing is a small craft brewery that sells its IPA to local shops in four-packs.",
    "Its price, the cost of brewing each four-pack and its fixed costs per month are in Table 1.",
    "For these questions assume there are 30 days in a month.",
  );
  w.skip();
  w.ask(1, `If Copperline sells ${q1} four-packs every day, how much money does it make or lose each month?`, "If the answer is a loss, make sure your answer is negative. [2]");
  const a1 = w.ans("Profit per month ($)");
  w.skip();
  w.ask(2, "What is the least number of four-packs Copperline must sell a month in order to make a profit? [2]");
  const a2 = w.ans("Least number a month");
  w.skip();
  w.ask(3,
    `Supermarket beers are getting cheaper, so the owner is thinking of cutting the price to $${P2.toFixed(2)}.`,
    "(a) At the new price, what is the least number of four-packs Copperline must sell a month",
    "     to make a profit?",
    "(b) Explain why the price cut changes your answer to Question 2 the way it does. [2]",
  );
  const a3 = w.ans("(a) Least number a month");
  const b3 = w.box("(b) Your answer", 3);
  w.skip();
  w.say(
    `A rival brewery, Hopfield, sells its four-packs for $${Pr.toFixed(2)}. Hopfield's owner says the brewery loses`,
    `$${money(-pa)} a month when it sells ${qa} four-packs a day, but makes a profit of $${money(pb)} a month when it`,
    `sells ${qb} a day (Table 2).`,
  );
  w.skip();
  w.ask(4, "What are Hopfield's variable cost of brewing each four-pack and its fixed costs per month? [2]");
  const a4 = { v: w.ans("Variable cost V ($)"), f: w.ans("Fixed costs F ($)") };
  w.skip();
  w.say(
    `In the city's market for kegs of craft beer, at a price of $${P1} a keg breweries are willing`,
    `to supply ${S1} kegs a week and bars want to buy ${D1}. At $${Q2p} a keg, ${S2} kegs are supplied`,
    `and ${D2} are demanded (Table 3). Assume that supply and demand are both linear in the price.`,
  );
  w.skip();
  w.ask(5,
    "Find the supply and demand lines, each written as Kegs = intercept + slope × Price. Then find the",
    "equilibrium price and the number of kegs sold a week at the equilibrium price. [2]",
  );
  const a5 = { d: w.ans("Supply: slope"), c: w.ans("Supply: intercept"), b: w.ans("Demand: slope"), a: w.ans("Demand: intercept"), pe: w.ans("Equilibrium price ($)"), qe: w.ans("Kegs a week at equilibrium") };

  const m1 = 30 * q1 * (P - V) - F, least = Math.ceil(qbe), least2 = Math.ceil(qbe2);
  const slopeR = (pb - pa) / (30 * (qb - qa));

  return {
    tab: "Linear models", title: "Linear models",
    items: [
      { kind: "lead", text: `Copperline Brewing is a small craft brewery that sells its IPA to local shops in four-packs at $${P.toFixed(2)} each. Brewing each four-pack costs $${V.toFixed(2)} and its fixed costs are $${money(F)} a month. Assume there are 30 days in a month.` },
      { kind: "q", n: 1, text: `If Copperline sells ${q1} four-packs every day, how much money does it make or lose each month? If the answer is a loss, make sure your answer is negative.`, points: 2 },
      { kind: "q", n: 2, text: "What is the least number of four-packs Copperline must sell a month in order to make a profit?", points: 2 },
      { kind: "q", n: 3, text: `The owner is thinking of cutting the price to $${P2.toFixed(2)}. (a) At the new price, what is the least number of four-packs Copperline must sell a month to make a profit? (b) Explain why the price cut changes your answer to Question 2 the way it does.`, points: 2 },
      { kind: "lead", text: `A rival brewery, Hopfield, sells its four-packs for $${Pr.toFixed(2)}. It loses $${money(-pa)} a month when it sells ${qa} four-packs a day, but makes a profit of $${money(pb)} a month when it sells ${qb} a day.` },
      { kind: "q", n: 4, text: "What are Hopfield's variable cost of brewing each four-pack and its fixed costs per month?", points: 2 },
      { kind: "lead", text: `In the city's market for kegs of craft beer, at $${P1} a keg ${S1} kegs a week are supplied and ${D1} demanded; at $${Q2p}, ${S2} are supplied and ${D2} demanded. Supply and demand are linear in the price.` },
      { kind: "q", n: 5, text: "Find the supply and demand lines, each written as Kegs = intercept + slope × Price. Then find the equilibrium price and the number of kegs sold a week at the equilibrium price.", points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 30, 10: 16, 11: 15 },
    questions: [
      { n: 1, points: 2, lesson: 7, title: "Monthly profit or loss", parts: [
        part({ label: "Profit per month", cell: a1, tone: "blue", answer: m1, formula: "=30*K8*(K5-K6)-K7",
          explain: `TR − TC = 30 × ${q1} × (${P} − ${V}) − ${F} = ${money(m1)}: a loss, so negative.`,
          traps: [{ value: -m1, why: "A loss must be entered as a negative number." }, { value: q1 * (P - V) - F, why: "Used one day's sales: multiply by 30 days." }, { value: 30 * q1 * (P - V), why: "Forgot to subtract the fixed costs." }, { value: 30 * q1 * P - F, why: "Forgot the cost of brewing each four-pack." }] }),
      ] },
      { n: 2, points: 2, lesson: 8, title: "Least number to make a profit", parts: [
        part({ label: "Least number a month", cell: a2, tone: "blue", answer: least, tol: 0, formula: "=ROUNDUP(K7/(K5-K6),0)",
          explain: `Breakeven Q = F/(P − V) = ${F}/${r2(P - V)} = ${r4(qbe)}. A profit needs strictly more, and four-packs are whole, so round up: ${least}.`,
          traps: [{ value: qbe, why: "That is the breakeven quantity; you can't sell part of a four-pack, so round up." }, { value: Math.floor(qbe), why: "Rounded down: at that number it still makes a loss." }, { value: F / P, why: "Divided F by the price: each four-pack only contributes P − V." }, { value: Math.ceil(qbe / 30), why: "That is per day; the question asks per month." }] }),
      ] },
      { n: 3, points: 2, lesson: 8, title: "A price cut and the breakeven", parts: [
        part({ label: "(a) Least number at the new price", cell: a3, tone: "blue", answer: least2, tol: 0, formula: "=ROUNDUP(K7/(K9-K6),0)",
          explain: `F/(P_new − V) = ${F}/${r2(P2 - V)} = ${r4(qbe2)}, rounded up: ${least2}.`,
          traps: [{ value: qbe2, why: "Round up to a whole number of four-packs." }, { value: least, why: "That is the answer at the old price." }] }),
        written("(b) Why the price cut changes it", b3,
          `It goes up, from ${least} to ${least2} four-packs a month. The fixed costs ($${money(F)}) stay the same, but each four-pack now contributes only P − V = ${P2} − ${V} = $${r2(P2 - V)} towards them instead of $${r2(P - V)}, so more four-packs are needed to cover F. The cut only pays off if sales rise by enough to make up for the smaller margin.`,
          [
            `The least number rises, from ${least} to ${least2} a month`,
            `Each four-pack covers less of the fixed costs: P − V falls from $${r2(P - V)} to $${r2(P2 - V)}, while F = $${money(F)} is unchanged`,
            "Breakeven Q = F/(P − V): a smaller denominator gives a bigger breakeven quantity",
          ],
          "Lesson 8: breakeven Q_BE = F/(P − V); a lower price shrinks the margin P − V."),
      ] },
      { n: 4, points: 2, lesson: 8, title: "A rival's costs from two profit figures", parts: [
        part({ label: "Variable cost V", cell: a4.v, tone: "blue", answer: Vr, formula: "=K12-(K15-K14)/(30*(J15-J14))",
          explain: `Profit rises by P − V for every extra four-pack: (${money(pb)} − (${money(pa)}))/(30 × (${qb} − ${qa})) = ${r4(slopeR)} = P − V, so V = ${Pr} − ${r4(slopeR)} = ${Vr}.`,
          traps: [{ value: slopeR, why: "That is P − V, the profit on each four-pack; subtract it from the price." }, { value: Pr - (pb - pa) / (qb - qa), why: "Forgot the 30 days: the profits are per month, the sales per day." }] }),
        part({ label: "Fixed costs F", cell: a4.f, tone: "blue", answer: Fr, formula: `=30*J14*(K12-${a4.v})-K14`,
          explain: `Profit = 30·q·(P − V) − F, so F = 30 × ${qa} × (${Pr} − ${Vr}) − (${money(pa)}) = ${money(Fr)}.`,
          traps: [{ value: -pa, why: "The loss at a low volume isn't F: some contribution P − V has already been earned." }, { value: qa * (Pr - Vr) - pa, why: "Forgot the 30 days." }] }),
      ] },
      { n: 5, points: 2, lesson: 8, title: "Supply, demand and equilibrium", parts: [
        part({ label: "Supply slope", cell: a5.d, tone: "blue", answer: d, formula: "=(K20-K19)/(J20-J19)", explain: `(${S2} − ${S1})/(${Q2p} − ${P1}) = ${d} more kegs supplied for each extra dollar.` }),
        part({ label: "Supply intercept", cell: a5.c, tone: "blue", answer: cc, formula: `=K19-${a5.d}*J19`, explain: `${S1} − ${d} × ${P1} = ${cc}.`,
          traps: [{ value: S1, why: "That is the supply at $" + P1 + "; the intercept is the value at P = 0." }] }),
        part({ label: "Demand slope", cell: a5.b, tone: "blue", answer: b, formula: "=(L20-L19)/(J20-J19)", explain: `(${D2} − ${D1})/(${Q2p} − ${P1}) = ${b}: demand falls as the price rises.`,
          traps: [{ value: -b, why: "Demand falls as the price rises, so the slope is negative." }] }),
        part({ label: "Demand intercept", cell: a5.a, tone: "blue", answer: a, formula: `=L19-${a5.b}*J19`, explain: `${D1} − (${b}) × ${P1} = ${a}.` }),
        part({ label: "Equilibrium price", cell: a5.pe, tone: "blue", answer: pe, formula: `=(${a5.a}-${a5.c})/(${a5.d}-${a5.b})`,
          explain: `Supply = demand: ${cc} + ${d}P = ${a} + (${b})P, so the equilibrium price is (${a} − (${cc}))/(${d} − (${b})) = ${r4(pe)}.`,
          traps: [{ value: (a - cc) / (d + b), why: "Sign slip: the equilibrium price is (demand intercept − supply intercept)/(supply slope − demand slope), and the demand slope is negative." }] }),
        part({ label: "Kegs at equilibrium", cell: a5.qe, tone: "blue", answer: qe, formula: `=${a5.c}+${a5.d}*${a5.pe}`,
          explain: `Put the equilibrium price into either line: ${cc} + ${d} × ${r4(pe)} = ${r4(qe)} kegs a week.`,
          traps: [{ value: pe, why: "That is the price; the question asks for the number of kegs." }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Descriptive statistics [18]  (Lessons 1–7: data types, COUNTIF/SUMIF/AVERAGEIF, charts, measures,
//    whiskers, outliers, shape; Lesson 5: comparing two groups by mean, SD and Z-scores)
// =====================================================================================================
const s2: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { rows, si } = SKI;
  table(c, "J3", "Table 4");
  table(c, "J4", "Ticket", "center"); table(c, "K4", "Type"); table(c, "L4", "Skill level"); table(c, "M4", "Lift rides", "center"); table(c, "N4", "Hours", "center"); table(c, "O4", "Price ($)", "center");
  col(c, "J", T0, rows.map((_, i) => 101 + i)); col(c, "K", T0, rows.map((r) => TYPES[r.t]), "left"); col(c, "L", T0, rows.map((r) => SKILLS[r.skill]), "left");
  col(c, "M", T0, rows.map((r) => r.rides)); col(c, "N", T0, rows.map((r) => r.hours)); col(c, "O", T0, rows.map((r) => r.price));
  const TY = `$K$${T0}:$K$${T9}`, RD = `$M$${T0}:$M$${T9}`, PR = `$O$${T0}:$O$${T9}`, R = `M${T0}:M${T9}`;

  // ---- numbers ----
  const xs = rows.map((r) => r.rides);
  const m = mean(xs), md = pctInc(xs, 0.5), v = varS(xs), s = Math.sqrt(v), mx = Math.max(...xs), mn = Math.min(...xs);
  const q1 = pctInc(xs, 0.25), q3 = pctInc(xs, 0.75), iqr = q3 - q1;
  const q1e = pctExc(xs, 0.25), q3e = pctExc(xs, 0.75), iqre = q3e - q1e;
  const hiF = q3 + 1.5 * iqr, loF = q1 - 1.5 * iqr, hiFe = q3e + 1.5 * iqre, loFe = q1e - 1.5 * iqre;
  const up = Math.min(mx, hiF), lo = Math.max(mn, loF), upE = Math.min(mx, hiFe), loE = Math.max(mn, loFe);
  const nOut = xs.filter((x) => x > hiF || x < loF).length;
  const zMax = (mx - m) / s;
  const sh = rows[si], shId = 101 + si, minPer = (sh.hours * 60) / sh.rides;
  const rest = xs.filter((_, i) => i !== si), mRest = mean(rest), mdRest = pctInc(rest, 0.5);

  w.say(
    "Pine Hollow is a ski resort. Table 4 shows a random sample of 40 of the lift tickets it sold",
    "at its ticket window on one Saturday: the type of ticket, the skier's skill level, the number",
    "of lift rides scanned on the ticket, the hours the skier spent on the mountain, and the price",
    "paid, in dollars.",
  );
  w.skip();
  // Q6
  const VARS = [
    { name: "Type", sub: "Nominal", why: "names with no order: a Night ticket isn't \"more\" than a Full day ticket" },
    { name: "Skill level", sub: "Ordinal", why: "words with an implicit order: Beginner < Intermediate < Advanced < Expert" },
    { name: "Lift rides", sub: "Discrete", why: "a count of rides: you can't ride a lift 12.5 times, so there are gaps" },
    { name: "Hours", sub: "Continuous", why: "a measurement of time, which can be subdivided again and again" },
  ];
  w.ask(6, "What type of data is each of the variables below? [2]");
  const a6 = VARS.map((x) => w.ans(x.name, "Write Nominal, Ordinal, Discrete or Continuous"));
  w.skip();
  // Q7
  w.ask(7, "Complete Table 5 with the number of tickets sold, the revenue, and the average number of lift", "rides for each type of ticket. [2]");
  const h7 = w.row;
  table(c, `C${h7}`, "Table 5");
  table(c, `C${h7 + 1}`, "Type"); table(c, `D${h7 + 1}`, "Tickets", "center"); table(c, `E${h7 + 1}`, "Revenue ($)", "center"); table(c, `F${h7 + 1}`, "Avg lift rides", "center");
  TYPES.forEach((t, i) => label(c, `C${h7 + 2 + i}`, t));
  w.skip(5);
  w.skip();
  // Q8
  w.ask(8,
    "The resort wants a chart that shows how the number of lift rides depends on the hours a skier",
    "spends on the mountain. Which chart is the most appropriate? [1]",
    "A.   A line chart",
    "B.   A pie chart",
    "C.   A scatter chart",
    "D.   A bar chart",
  );
  const a8 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  // Q9
  w.ask(9,
    "Find the following numerical descriptive measures of the Lift rides column. As in class, the",
    "upper whisker of a boxplot ends at the smaller of the maximum and Q3 + 1.5·IQR, and the lower",
    "whisker at the larger of the minimum and Q1 − 1.5·IQR. [4]",
  );
  const a9 = { mean: w.ans("Mean"), med: w.ans("Median"), s: w.ans("Standard deviation"), q1: w.ans("Q1"), q3: w.ans("Q3"), iqr: w.ans("IQR"), up: w.ans("Upper whisker"), lo: w.ans("Lower whisker") };
  w.skip();
  // Q10
  w.ask(10,
    "An outlier is a value below Q1 − 1.5·IQR or above Q3 + 1.5·IQR; an extreme outlier has a Z-score",
    "greater than 3 or less than −3.",
    "(a) How many tickets are outliers by the IQR rule?",
    "(b) What is the Z-score of the ticket with the most lift rides?",
    `(c) Ticket ${shId} was scanned ${sh.rides} times in ${sh.hours} hours. A lift ride and the run back down take`,
    "     at least 10 minutes. Should the resort leave this ticket out when it reports the average number",
    "     of lift rides per ticket? Explain your answer. [3]",
  );
  const a10 = { n: w.ans("(a) Outliers"), z: w.ans("(b) Z-score") };
  const b10 = w.box("(c) Your answer", 3);
  w.skip();
  // Q11
  w.ask(11,
    "Describe the shape of a histogram of the Lift rides column (you may draw one if you wish), and",
    "explain how your mean and median in Question 9 support your answer. [2]",
  );
  const b11 = w.box("Your answer", 3);
  w.skip();
  // Q12 (Table 6 beside it)
  const { am, pm } = QUIZ;
  const t6 = w.row;
  table(c, `J${t6}`, "Table 6"); table(c, `J${t6 + 1}`, "Morning", "center"); table(c, `K${t6 + 1}`, "Afternoon", "center");
  col(c, "J", t6 + 2, am); col(c, "K", t6 + 2, pm);
  const RA = `J${t6 + 2}:J${t6 + 1 + am.length}`, RP = `K${t6 + 2}:K${t6 + 1 + pm.length}`;
  w.say(
    "Every beginner in the resort's ski school takes a safety quiz, scored out of 10. Table 6 shows",
    `the scores of the ${am.length} skiers in the morning class and the ${pm.length} in the afternoon class. Mia, in the`,
    "morning class, and Leo, in the afternoon class, both scored 8.",
  );
  w.skip();
  w.ask(12, "Find the mean and the sample standard deviation (STDEV.S) of each class's scores, and Mia's", "and Leo's Z-scores within their own class. [2]");
  const a12 = { ma: w.ans("Morning: mean"), sa: w.ans("Morning: std deviation"), mp: w.ans("Afternoon: mean"), sp: w.ans("Afternoon: std deviation"), za: w.ans("Mia's Z-score"), zp: w.ans("Leo's Z-score") };
  w.skip();
  w.ask(13, "Relative to their own class, who did better on the quiz, Mia or Leo? Explain your answer. [2]");
  const b13 = w.box("Your answer", 3);

  // ---- answers ----
  const t5: DPart[] = [];
  TYPES.forEach((t, i) => {
    const r = h7 + 2 + i;
    const g = rows.filter((x) => x.t === i);
    t5.push(part({ label: `${t}: tickets`, cell: `D${r}`, tone: "blue", answer: g.length, tol: 0, formula: `=COUNTIF(${TY},C${r})`,
      explain: `COUNTIF on the Type column: ${g.length} ${t} tickets.`, traps: [{ value: N4, why: "Counted every ticket: COUNTIF only counts the matching rows." }] }));
    t5.push(part({ label: `${t}: revenue`, cell: `E${r}`, tone: "blue", answer: sum(g.map((x) => x.price)), tol: 0.005, formula: `=SUMIF(${TY},C${r},${PR})`,
      explain: `SUMIF(type range, "${t}", price range) adds only the ${t} prices: ${sum(g.map((x) => x.price))}.`,
      traps: [{ value: sum(rows.map((x) => x.price)), why: "Summed every ticket's price: SUMIF only adds the matching rows." }] }));
    t5.push(part({ label: `${t}: average lift rides`, cell: `F${r}`, tone: "blue", answer: mean(g.map((x) => x.rides)), formula: `=AVERAGEIF(${TY},C${r},${RD})`,
      explain: `AVERAGEIF(type range, "${t}", rides range): ${r4(mean(g.map((x) => x.rides)))}.`,
      traps: [{ value: m, why: "That is the average of all 40 tickets; average only this type." }, { value: mean(g.map((x) => x.price)), why: "Averaged the price column; the question asks for lift rides." }] }));
  });
  const am_ = mean(am), as_ = sdS(am), pm_ = mean(pm), ps_ = sdS(pm), za = (8 - am_) / as_, zp = (8 - pm_) / ps_;
  const better = za > zp ? "Mia" : "Leo";

  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: "Pine Hollow is a ski resort. Table 4 shows a random sample of 40 of the lift tickets it sold at its ticket window on one Saturday: the type of ticket, the skier's skill level, the number of lift rides scanned on the ticket, the hours the skier spent on the mountain, and the price paid, in dollars." },
      { kind: "q", n: 6, text: "What type of data is each of the variables Type, Skill level, Lift rides and Hours? (Nominal, Ordinal, Discrete or Continuous.)", points: 2 },
      { kind: "q", n: 7, text: "Complete Table 5 with the number of tickets sold, the revenue, and the average number of lift rides for each type of ticket.", points: 2 },
      { kind: "q", n: 8, text: "The resort wants a chart that shows how the number of lift rides depends on the hours a skier spends on the mountain. Which chart is the most appropriate? A. A line chart. B. A pie chart. C. A scatter chart. D. A bar chart.", points: 1 },
      { kind: "q", n: 9, text: "Find the mean, median, standard deviation, Q1, Q3, IQR and the upper and lower whiskers of a boxplot (upper: the smaller of the maximum and Q3 + 1.5·IQR; lower: the larger of the minimum and Q1 − 1.5·IQR) of the Lift rides column.", points: 4 },
      { kind: "q", n: 10, text: `(a) How many tickets are outliers by the IQR rule? (b) What is the Z-score of the ticket with the most lift rides? (c) Ticket ${shId} was scanned ${sh.rides} times in ${sh.hours} hours, and a lift ride and the run back down take at least 10 minutes. Should the resort leave this ticket out when it reports the average number of lift rides per ticket? Explain.`, points: 3 },
      { kind: "q", n: 11, text: "Describe the shape of a histogram of the Lift rides column, and explain how your mean and median in Question 9 support your answer.", points: 2 },
      { kind: "lead", text: `Every beginner in the resort's ski school takes a safety quiz, scored out of 10. Table 6 shows the scores of the ${am.length} skiers in the morning class and the ${pm.length} in the afternoon class. Mia, in the morning class, and Leo, in the afternoon class, both scored 8.` },
      { kind: "q", n: 12, text: "Find the mean and the sample standard deviation (STDEV.S) of each class's scores, and Mia's and Leo's Z-scores within their own class.", points: 2 },
      { kind: "q", n: 13, text: "Relative to their own class, who did better on the quiz, Mia or Leo? Explain your answer.", points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 10, 10: 11, 11: 13, 12: 10, 13: 8, 14: 10 },
    questions: [
      { n: 6, points: 2, lesson: 1, title: "Types of data", parts: VARS.map((x, i) => ({
        label: `${x.name}: type of data`, cell: a6[i], tone: "pink" as const, options: ["Nominal", "Ordinal", "Discrete", "Continuous"], answer: x.sub, formula: `"${x.sub}"`,
        explain: `${x.sub}: ${x.why}.` })) },
      { n: 7, points: 2, lesson: 2, title: "COUNTIF, SUMIF and AVERAGEIF table", parts: t5 },
      { n: 8, points: 1, lesson: 3, title: "Which chart", parts: [
        { label: "Which chart", cell: a8, tone: "pink", options: ABCD, answer: "C", formula: "\"C\"",
          explain: "Two numeric variables measured on each ticket, with lift rides depending on hours: a scatter chart, hours (independent) on the horizontal axis. A line chart needs an ordered axis such as time; pie and bar charts are for categories." },
      ] },
      { n: 9, points: 4, lesson: 4, title: "Numerical descriptive measures and whiskers", parts: [
        part({ label: "Mean", cell: a9.mean, tone: "blue", answer: m, formula: `=AVERAGE(${R})`, explain: `AVERAGE of the 40 lift-ride counts: ${r4(m)}.` }),
        part({ label: "Median", cell: a9.med, tone: "blue", answer: md, formula: `=MEDIAN(${R})`, explain: `MEDIAN: the average of the 20th and 21st sorted values: ${md}.`,
          traps: [{ value: m, why: "That is the mean; the median is the middle value." }] }),
        part({ label: "Standard deviation", cell: a9.s, tone: "blue", answer: s, formula: `=STDEV.S(${R})`, explain: `STDEV.S (divides by n − 1) = ${r4(s)}.`,
          traps: [{ value: s * Math.sqrt((N4 - 1) / N4), why: "STDEV.P divides by n; the tickets are a sample, so STDEV.S." }, { value: v, why: "That is the variance; take its square root." }] }),
        part({ label: "Q1", cell: a9.q1, tone: "blue", answer: q1, alts: altsFor(q1, q1e), formula: `=QUARTILE.INC(${R},1)`, explain: `QUARTILE.INC(data, 1) = ${r4(q1)} (QUARTILE.EXC gives ${r4(q1e)}, also accepted).` }),
        part({ label: "Q3", cell: a9.q3, tone: "blue", answer: q3, alts: altsFor(q3, q3e), formula: `=QUARTILE.INC(${R},3)`, explain: `QUARTILE.INC(data, 3) = ${r4(q3)} (QUARTILE.EXC gives ${r4(q3e)}, also accepted).` }),
        part({ label: "IQR", cell: a9.iqr, tone: "blue", answer: iqr, alts: altsFor(iqr, iqre), formula: `=${a9.q3}-${a9.q1}`, explain: `IQR = Q3 − Q1 = ${r4(iqr)} (${r4(iqre)} with .EXC quartiles, also accepted).`,
          traps: [{ value: mx - mn, why: "That is the range (max − min), not Q3 − Q1." }] }),
        part({ label: "Upper whisker", cell: a9.up, tone: "blue", answer: up, alts: altsFor(up, upE), formula: `=MIN(MAX(${R}),${a9.q3}+1.5*${a9.iqr})`,
          explain: `=MIN(max, Q3 + 1.5·IQR): Q3 + 1.5·IQR = ${r4(hiF)} is below the max ${mx}, so the whisker stops at ${r4(up)} (${r4(upE)} with .EXC quartiles).`,
          traps: [{ value: mx, why: "Uncapped: the max is beyond Q3 + 1.5·IQR, so the whisker stops at Q3 + 1.5·IQR." }, { value: q3 + iqr, why: "Forgot the 1.5." }] }),
        part({ label: "Lower whisker", cell: a9.lo, tone: "blue", answer: lo, alts: altsFor(lo, loE), formula: `=MAX(MIN(${R}),${a9.q1}-1.5*${a9.iqr})`,
          explain: `=MAX(min, Q1 − 1.5·IQR): Q1 − 1.5·IQR = ${r4(loF)} is below the smallest value ${mn}, so the whisker stops at the min, ${mn}.`,
          traps: [{ value: loF, why: "Uncapped: Q1 − 1.5·IQR is below every value, and a whisker never goes past the data, so it is the min." }, { value: loFe, why: "Uncapped (.EXC quartiles): the whisker stops at the min." }] }),
      ] },
      { n: 10, points: 3, lesson: 6, title: "Outliers: the IQR rule, Z-scores and judgement", parts: [
        part({ label: "(a) Outliers by the IQR rule", cell: a10.n, tone: "blue", answer: nOut, tol: 0, formula: `=COUNTIF(${R},">"&(${a9.q3}+1.5*${a9.iqr}))+COUNTIF(${R},"<"&(${a9.q1}-1.5*${a9.iqr}))`,
          explain: `Values above Q3 + 1.5·IQR = ${r4(hiF)} plus values below Q1 − 1.5·IQR = ${r4(loF)}: ${nOut} (ticket ${shId}). The .EXC quartiles give the same count.`,
          traps: [{ value: xs.filter((x) => x > q3 + iqr || x < q1 - iqr).length, why: "Forgot the 1.5." }] }),
        part({ label: "(b) Z-score of the most lift rides", cell: a10.z, tone: "blue", answer: zMax, formula: `=(MAX(${R})-${a9.mean})/${a9.s}`,
          explain: `Z = (x − x̄)/S = (${mx} − ${r4(m)})/${r4(s)} = ${r4(zMax)}: an extreme outlier.`,
          traps: [{ value: (mx - m) / v, why: "Divided by the variance; divide by the standard deviation." }, { value: (mx - m) / (s * Math.sqrt((N4 - 1) / N4)), why: "Used STDEV.P; use STDEV.S." }] }),
        written("(c) Leave the ticket out?", b10,
          `Yes. ${sh.rides} rides in ${sh.hours} hours is one ride every ${r2(minPer)} minutes, but a ride and run take at least 10 minutes, so one skier could not have done it: the ticket was almost certainly shared (or misscanned), so it doesn't measure one skier. It is also an outlier by the IQR rule (above ${r2(hiF)}) and an extreme outlier (Z = ${r2(zMax)} > 3). With it the mean is ${r2(m)}; without it the mean falls to ${r2(mRest)}, while the median hardly moves (${md} to ${mdRest}).`,
          [
            `Yes, leave it out: ${sh.rides} rides in ${sh.hours} hours is one every ${r2(minPer)} minutes, impossible for one skier (≥ 10 minutes a ride), so it is not a genuine value for one skier (shared ticket)`,
            `It is an outlier by both definitions: above Q3 + 1.5·IQR = ${r2(hiF)}, and Z = ${r2(zMax)} > 3`,
            `It pulls the mean up: ${r2(m)} with it, ${r2(mRest)} without it (the median barely changes)`,
          ],
          "Lessons 5–6: outliers are subjective; the rules flag values, but a value that cannot be real (like the age guess of 100000000000 in the Lesson 5 trivia sheet) should be removed."),
      ] },
      { n: 11, points: 2, lesson: 7, title: "Shape, and the mean against the median", parts: [
        written("Shape and mean vs median", b11,
          `Right (positive) skewed and unimodal: most tickets have between about ${Math.min(...xs)} and ${Math.round(q3)} rides, with a peak at the low end and a long tail to the right, out to the shared ticket's ${mx}. The mean (${r2(m)}) is greater than the median (${md}) because the few large values in the right tail pull the mean up but barely move the median.`,
          [
            "Right (positive) skew, unimodal: a peak at the low end and a long tail to the right",
            `Mean ${r2(m)} > median ${md}`,
            `The large values in the right tail (up to ${mx}) pull the mean up but not the median, which is the sign of right skew`,
          ],
          "Lesson 7: if the mode is pushed to the left the histogram is right skewed, and the tail drags the mean towards it."),
      ] },
      { n: 12, points: 2, lesson: 5, title: "Two groups: means, standard deviations and Z-scores", parts: [
        part({ label: "Morning: mean", cell: a12.ma, tone: "blue", answer: am_, formula: `=AVERAGE(${RA})`, explain: `AVERAGE of the ${am.length} morning scores: ${r4(am_)}.` }),
        part({ label: "Morning: std deviation", cell: a12.sa, tone: "blue", answer: as_, formula: `=STDEV.S(${RA})`, explain: `STDEV.S of the morning scores: ${r4(as_)}.`,
          traps: [{ value: as_ * Math.sqrt((am.length - 1) / am.length), why: "STDEV.P divides by n; use STDEV.S." }] }),
        part({ label: "Afternoon: mean", cell: a12.mp, tone: "blue", answer: pm_, formula: `=AVERAGE(${RP})`, explain: `AVERAGE of the ${pm.length} afternoon scores: ${r4(pm_)}.`,
          traps: [{ value: mean([...am, ...pm]), why: "Averaged both classes together; each class has its own mean." }] }),
        part({ label: "Afternoon: std deviation", cell: a12.sp, tone: "blue", answer: ps_, formula: `=STDEV.S(${RP})`, explain: `STDEV.S of the afternoon scores: ${r4(ps_)}.`,
          traps: [{ value: ps_ * Math.sqrt((pm.length - 1) / pm.length), why: "STDEV.P divides by n; use STDEV.S." }] }),
        part({ label: "Mia's Z-score", cell: a12.za, tone: "blue", answer: za, formula: `=(8-${a12.ma})/${a12.sa}`, explain: `(8 − ${r4(am_)})/${r4(as_)} = ${r4(za)} standard deviations above the morning mean.`,
          traps: [{ value: (8 - pm_) / ps_, why: "Used the afternoon class: Mia is in the morning class." }, { value: (8 - am_) / (as_ * as_), why: "Divided by the variance; divide by the standard deviation." }] }),
        part({ label: "Leo's Z-score", cell: a12.zp, tone: "blue", answer: zp, formula: `=(8-${a12.mp})/${a12.sp}`, explain: `(8 − ${r4(pm_)})/${r4(ps_)} = ${r4(zp)} standard deviations above the afternoon mean.`,
          traps: [{ value: (8 - am_) / as_, why: "Used the morning class: Leo is in the afternoon class." }] }),
      ] },
      { n: 13, points: 2, lesson: 5, title: "Comparing scores across groups", parts: [
        written("Who did better relative to their class", b13,
          `${better}. A Z-score is the number of standard deviations a score is away from its class's mean: Mia's 8 is ${r2(za)} standard deviations above the morning mean (${r2(am_)}), Leo's 8 is only ${r2(zp)} above the afternoon mean (${r2(pm_)}). The afternoon mean is lower, but its scores are much more spread out (SD ${r2(ps_)} against ${r2(as_)}), so an 8 is less unusual there.`,
          [
            `${better} did better: Z = ${r2(za)} for Mia against Z = ${r2(zp)} for Leo`,
            "A Z-score counts how many standard deviations the score is above its own class's mean, so it compares across classes",
            `Leo's class has the lower mean (${r2(pm_)} vs ${r2(am_)}) but a much bigger spread (SD ${r2(ps_)} vs ${r2(as_)}), so an 8 stands out less there`,
          ],
          "Lesson 5 (the trivia quiz): the Z-score for a data point is the number of standard deviations it is away from the mean."),
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Probability [8]  (Lessons 8–10: counts with COUNTIFS, not / and / given / or, independence, mutually exclusive)
// =====================================================================================================
const s3: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const rows = DENT;
  const K = `$K$${A0}:$K$${A9}`, L = `$L$${A0}:$L$${A9}`, M = `$M$${A0}:$M$${A9}`;
  table(c, "J3", "Table 7"); table(c, "J4", "Appointment", "center"); table(c, "K4", "Type"); table(c, "L4", "Patient"); table(c, "M4", "Status");
  col(c, "J", A0, rows.map((_, i) => i + 1)); col(c, "K", A0, rows.map((r) => KINDS[r.k]), "left"); col(c, "L", A0, rows.map((r) => PATIENT[r.p]), "left"); col(c, "M", A0, rows.map((r) => STATUS[r.s]), "left");

  const cnt = (f: (r: Appt) => boolean) => rows.filter(f).length;
  const nNS = cnt((r) => r.s === 1), nF = cnt((r) => r.k === 2), nFNS = cnt((r) => r.k === 2 && r.s === 1);
  const nN = cnt((r) => r.p === 0), nNNS = cnt((r) => r.p === 0 && r.s === 1);
  const nC = cnt((r) => r.k === 1), nCNS = cnt((r) => r.k === 1 && r.s === 1), nCh = cnt((r) => r.k === 0);
  const pNS = nNS / N7, pFNS = nFNS / N7, pNSgN = nNNS / nN, pCorNS = (nC + nNS - nCNS) / N7, pF = nF / N7;

  w.say(
    "Brightwater Dental keeps a record of every appointment. Table 7 shows a random sample of 60",
    "appointments: the type of appointment, whether the patient is new to the clinic or returning,",
    "and whether the patient attended or was a no-show.",
  );
  w.skip();
  w.ask(14, "Complete Table 8 with the number of appointments of each type that were attended and that", "were no-shows. [2]");
  const h14 = w.row;
  table(c, `C${h14}`, "Table 8");
  table(c, `C${h14 + 1}`, "Type"); STATUS.forEach((st, j) => table(c, `${"DE"[j]}${h14 + 1}`, st, "center"));
  KINDS.forEach((k, i) => label(c, `C${h14 + 2 + i}`, k));
  w.skip(5);
  w.skip();
  w.ask(15,
    "In the following questions use the empirical probabilities implied by the sample. What is the",
    "probability that an appointment…",
    "(a) is a no-show?",
    "(b) is a Filling and a no-show?",
    "(c) is a no-show, given that the patient is new?",
    "(d) is a Cleaning or a no-show (or both)? [2]",
  );
  const a15 = ["a", "b", "c", "d"].map((k) => w.ans(`(${k}) Probability`));
  w.skip();
  w.ask(16, "Are the events \"the patient is a no-show\" and \"the patient is new\" independent? Use your", "answers to Question 15 to justify your answer. [2]");
  const b16 = w.box("Your answer", 3);
  w.skip();
  w.ask(17, "Are the events \"the appointment is a Check-up\" and \"the appointment is a Filling\" mutually", "exclusive? Are they independent? Explain your answers. [2]");
  const b17 = w.box("Your answer", 3);

  const t8: DPart[] = [];
  KINDS.forEach((k, i) => STATUS.forEach((st, j) => {
    const r = h14 + 2 + i, L2 = "DE"[j];
    const n = cnt((x) => x.k === i && x.s === j);
    t8.push(part({ label: `${k}, ${st}`, cell: `${L2}${r}`, tone: "blue", answer: n, tol: 0, formula: `=COUNTIFS(${K},$C${r},${M},${L2}$${h14 + 1})`,
      explain: i === 0 && j === 0 ? `=COUNTIFS(type range,$C${r},status range,D$${h14 + 1}) filled across and down: ${n}.` : `${n} ${k} appointments were ${st === "No-show" ? "no-shows" : "attended"}.` }));
  }));

  return {
    tab: "Probability", title: "Probability",
    items: [
      { kind: "lead", text: "Brightwater Dental keeps a record of every appointment. Table 7 shows a random sample of 60 appointments: the type of appointment, whether the patient is new to the clinic or returning, and whether the patient attended or was a no-show." },
      { kind: "q", n: 14, text: "Complete Table 8 with the number of appointments of each type that were attended and that were no-shows.", points: 2 },
      { kind: "q", n: 15, text: "Using the empirical probabilities implied by the sample, what is the probability that an appointment (a) is a no-show; (b) is a Filling and a no-show; (c) is a no-show, given that the patient is new; (d) is a Cleaning or a no-show (or both)?", points: 2 },
      { kind: "q", n: 16, text: "Are the events \"the patient is a no-show\" and \"the patient is new\" independent? Use your answers to Question 15 to justify your answer.", points: 2 },
      { kind: "q", n: 17, text: "Are the events \"the appointment is a Check-up\" and \"the appointment is a Filling\" mutually exclusive? Are they independent? Explain your answers.", points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 13, 10: 11, 11: 11, 12: 10 },
    questions: [
      { n: 14, points: 2, lesson: 8, title: "A table of counts with COUNTIFS", parts: t8 },
      { n: 15, points: 2, lesson: 9, title: "Empirical probabilities: and, given, or", parts: [
        part({ label: "(a) Pr(no-show)", cell: a15[0], tone: "blue", format: "prob", answer: pNS, formula: `=COUNTIF(${M},"No-show")/COUNTA(${M})`, explain: `${nNS} no-shows out of ${N7}: ${r4(pNS)}.`,
          traps: [{ value: 1 - pNS, why: "That is Pr(attended)." }] }),
        part({ label: "(b) Pr(Filling and no-show)", cell: a15[1], tone: "blue", format: "prob", answer: pFNS, formula: `=COUNTIFS(${K},"Filling",${M},"No-show")/COUNTA(${M})`,
          explain: `"And" means both at once: ${nFNS} of the ${N7}: ${r4(pFNS)}.`,
          traps: [{ value: nFNS / nF, why: "That is Pr(no-show given Filling); \"and\" divides by the whole sample." }, { value: pF * pNS, why: "Pr(Filling)·Pr(no-show) is only right for independent events: count the overlap." }] }),
        part({ label: "(c) Pr(no-show given new)", cell: a15[2], tone: "blue", format: "prob", answer: pNSgN, formula: `=COUNTIFS(${L},"New",${M},"No-show")/COUNTIF(${L},"New")`,
          explain: `Given new: the universe is the ${nN} new patients, of whom ${nNNS} were no-shows: ${r4(pNSgN)}.`,
          traps: [{ value: nNNS / N7, why: "Divided by everyone: that is Pr(new and no-show)." }, { value: nNNS / nNS, why: "That is Pr(new given no-show): divide by the number of new patients." }] }),
        part({ label: "(d) Pr(Cleaning or no-show)", cell: a15[3], tone: "blue", format: "prob", answer: pCorNS, formula: `=(COUNTIF(${K},"Cleaning")+COUNTIF(${M},"No-show")-COUNTIFS(${K},"Cleaning",${M},"No-show"))/COUNTA(${K})`,
          explain: `Pr(Cleaning) + Pr(no-show) − Pr(both) = (${nC} + ${nNS} − ${nCNS})/${N7} = ${r4(pCorNS)}.`,
          traps: [{ value: (nC + nNS) / N7, why: "Counted the Cleaning no-shows twice: subtract Pr(Cleaning and no-show)." }, { value: nCNS / N7, why: "That is \"and\", not \"or\"." }] }),
      ] },
      { n: 16, points: 2, lesson: 10, title: "Independent events", parts: [
        written("Independent?", b16,
          `No. If they were independent, knowing that a patient is new would not change the chance of a no-show: Pr(no-show given new) would equal Pr(no-show). Here Pr(no-show given new) = ${r2(pNSgN)} but Pr(no-show) = ${r2(pNS)}, so new patients are much more likely to miss their appointment. Equivalently Pr(new and no-show) = ${r4(nNNS / N7)} is not Pr(new)·Pr(no-show) = ${r4((nN / N7) * pNS)}.`,
          [
            "Independent means Pr(no-show given new) = Pr(no-show) (or Pr(new and no-show) = Pr(new)·Pr(no-show))",
            `Pr(no-show given new) = ${r2(pNSgN)} ≠ Pr(no-show) = ${r2(pNS)} (or ${r4(nNNS / N7)} ≠ ${r4((nN / N7) * pNS)})`,
            "So they are not independent: new patients are more likely to be no-shows",
          ],
          "Lessons 9–10: A and B are independent if Pr(A given B) = Pr(A); equivalently Pr(A and B) = Pr(A)Pr(B)."),
      ] },
      { n: 17, points: 2, lesson: 9, title: "Mutually exclusive is not independent", parts: [
        written("Mutually exclusive? Independent?", b17,
          `They are mutually exclusive: each appointment has exactly one type, so no appointment is both a Check-up and a Filling and Pr(Check-up and Filling) = 0. They are therefore not independent: given that an appointment is a Check-up, the chance it is a Filling is 0, but Pr(Filling) = ${nF}/${N7} = ${r4(pF)}. Equivalently 0 ≠ Pr(Check-up)·Pr(Filling) = ${r4((nCh / N7) * pF)}.`,
          [
            "Mutually exclusive: one type per appointment, so Pr(Check-up and Filling) = 0",
            `Not independent: Pr(Filling given Check-up) = 0 but Pr(Filling) = ${r4(pF)}`,
            `Or: Pr(Check-up)·Pr(Filling) = ${r4((nCh / N7) * pF)} ≠ 0 = Pr(Check-up and Filling)`,
          ],
          "Lesson 9: mutually exclusive means Pr(A and B) = 0; with both probabilities above 0 that makes the events dependent."),
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Random variables [10]  (Lessons 9–11: E[X], Var[X], a simulation, normal probabilities, independent picks)
// =====================================================================================================
const s4: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const p = FP, x = FX, k = x.length;
  const F0 = 5, F9 = F0 + k - 1;
  table(c, "J3", "Table 9"); table(c, "J4", "Fillings x", "center"); table(c, "K4", "Pr(X = x)", "center"); table(c, "L4", "(x − E[X])²", "center");
  x.forEach((v, i) => { c[`J${F0 + i}`] = { v, role: "data" }; if (i < k - 1) c[`K${F0 + i}`] = { v: p[i], role: "data" }; });
  const E = sum(x.map((v, i) => v * p[i])), Var = sum(x.map((v, i) => (v - E) ** 2 * p[i])), SD = Math.sqrt(Var);
  const { mu, sd, x1, x2, x3, slot } = CLEAN;
  table(c, "J12", "Table 10"); table(c, "J13", "Cleaning time"); table(c, "K13", "Minutes", "center");
  label(c, "J14", "Mean μ"); c.K14 = { v: mu, role: "data" };
  label(c, "J15", "Std deviation σ"); c.K15 = { v: sd, role: "data" };
  label(c, "J16", "Slot length"); c.K16 = { v: slot, role: "data" };
  const MU = "$K$14", SG = "$K$15", SL = "$K$16";

  w.say(
    "At a check-up, Brightwater's dentists find X cavities that need a filling. X is a random variable",
    "with the probability distribution in Table 9. One probability is missing.",
  );
  w.skip();
  w.ask(18,
    "Complete Table 9 (the missing probability and the (x − E[X])² column), and find the",
    `expectation, variance and standard deviation of X. Each filling is billed at $${FILL_PRICE} and the clinic`,
    `does ${CHECKUPS} check-ups a month: how much revenue from fillings should it expect each month? [3]`,
  );
  const a18 = { e: w.ans("E[X]"), v: w.ans("Var[X]"), s: w.ans("Standard deviation"), rev: w.ans("Revenue a month ($)") };
  w.skip();
  w.ask(19,
    `A trainee uses the Random Number Generation tool to simulate ${SIM_N.toLocaleString("en-US")} check-ups from Table 9.`,
    "She says the average number of fillings in her simulation will be exactly E[X]. Is she right?",
    "Explain what E[X] means for the clinic. [2]",
  );
  const b19 = w.box("Your answer", 3);
  w.skip();
  w.say(
    `The time a cleaning takes is normally distributed with mean ${mu} minutes and standard deviation`,
    `${sd} minutes (Table 10).`,
  );
  w.skip();
  w.ask(20,
    `(a) What is the probability that a cleaning takes more than ${x1} minutes?`,
    `(b) What is the probability that a cleaning takes between ${x2} and ${x3} minutes?`,
    "(c) Only 10% of cleanings take longer than how many minutes? [3]",
  );
  const a20 = { a: w.ans(`(a) Pr(time > ${x1})`), b: w.ans("(b) Probability"), c: w.ans("(c) Minutes") };
  w.skip();
  w.ask(21,
    `Cleanings are booked in ${slot}-minute slots. One hygienist has 4 cleanings booked one morning; assume`,
    "their times are independent.",
    "(a) What is the probability that one cleaning finishes within its slot?",
    "(b) What is the probability that all 4 cleanings finish within their slots?",
    "(c) What is the probability that at least one of the 4 cleanings runs over its slot? [2]",
  );
  const a21 = { a: w.ans("(a) Probability"), b: w.ans("(b) Probability"), c: w.ans("(c) Probability") };

  const tParts: DPart[] = [
    part({ label: "Pr(X = 4) (missing)", cell: `K${F9}`, tone: "blue", format: "prob", answer: 1 - sum(p.slice(0, k - 1)), tol: 1e-6, formula: `=1-SUM(K${F0}:K${F9 - 1})`,
      explain: `All probabilities must add to 1: 1 − ${r4(sum(p.slice(0, k - 1)))} = ${r4(p[k - 1])}.`,
      traps: [{ value: sum(p.slice(0, k - 1)), why: "That is the sum of the others; subtract it from 1." }] }),
    ...x.map((v, i) => part({ label: `(x − E[X])² for x = ${v}`, cell: `L${F0 + i}`, tone: "blue", answer: (v - E) ** 2, tol: 1e-4, formula: `=(J${F0 + i}-${abs(a18.e)})^2`,
      explain: i === 0 ? `=(J${F0}-${abs(a18.e)})^2 filled down: the $ keeps E[X] fixed. For x = 0: ${r4((v - E) ** 2)}.` : `(${v} − ${r4(E)})² = ${r4((v - E) ** 2)}.` })),
  ];
  const F1 = 1 - nd(x1, mu, sd), F2 = nd(x3, mu, sd) - nd(x2, mu, sd), top = ninv(0.9, mu, sd);
  const pIn = nd(slot, mu, sd), all4 = pIn ** 4, any = 1 - all4;

  return {
    tab: "Random variables", title: "Random variables",
    items: [
      { kind: "lead", text: "At a check-up, Brightwater's dentists find X cavities that need a filling. X is a random variable with the probability distribution in Table 9. One probability is missing." },
      { kind: "q", n: 18, text: `Complete Table 9 (the missing probability and the (x − E[X])² column), and find the expectation, variance and standard deviation of X. Each filling is billed at $${FILL_PRICE} and the clinic does ${CHECKUPS} check-ups a month: how much revenue from fillings should it expect each month?`, points: 3 },
      { kind: "q", n: 19, text: `A trainee simulates ${SIM_N} check-ups from Table 9 and says the average number of fillings in her simulation will be exactly E[X]. Is she right? Explain what E[X] means for the clinic.`, points: 2 },
      { kind: "lead", text: `The time a cleaning takes is normally distributed with mean ${mu} minutes and standard deviation ${sd} minutes.` },
      { kind: "q", n: 20, text: `(a) What is the probability that a cleaning takes more than ${x1} minutes? (b) Between ${x2} and ${x3} minutes? (c) Only 10% of cleanings take longer than how many minutes?`, points: 3 },
      { kind: "q", n: 21, text: `Cleanings are booked in ${slot}-minute slots and a hygienist has 4 independent cleanings booked. (a) What is the probability that one cleaning finishes within its slot? (b) That all 4 do? (c) That at least one runs over?`, points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 16, 10: 11, 11: 13 },
    questions: [
      { n: 18, points: 3, lesson: 9, title: "Expectation and variance of a discrete random variable", parts: [
        ...tParts,
        part({ label: "E[X]", cell: a18.e, tone: "blue", answer: E, tol: 1e-4, formula: `=SUMPRODUCT(J${F0}:J${F9},K${F0}:K${F9})`, explain: `E[X] = Σ x·Pr(X = x) = SUMPRODUCT(values, probabilities) = ${r4(E)}.`,
          traps: [{ value: mean(x), why: "AVERAGE of the values ignores the probabilities." }] }),
        part({ label: "Var[X]", cell: a18.v, tone: "blue", answer: Var, tol: 1e-4, formula: `=SUMPRODUCT(K${F0}:K${F9},L${F0}:L${F9})`, explain: `Var[X] = Σ (x − E[X])²·Pr(X = x) = ${r4(Var)}.`,
          traps: [{ value: varS(x), why: "VAR.S of the x column treats the values as a sample; weight by the probabilities." }, { value: sum(x.map((v) => (v - E) ** 2)), why: "Forgot to multiply by the probabilities." }] }),
        part({ label: "Standard deviation", cell: a18.s, tone: "blue", answer: SD, tol: 1e-4, formula: `=SQRT(${a18.v})`, explain: `√Var[X] = ${r4(SD)}.`,
          traps: [{ value: Var, why: "That is the variance; take the square root." }] }),
        part({ label: "Expected revenue a month", cell: a18.rev, tone: "blue", answer: CHECKUPS * FILL_PRICE * E, formula: `=${CHECKUPS}*${FILL_PRICE}*${a18.e}`,
          explain: `${CHECKUPS} check-ups × ${r4(E)} fillings each × $${FILL_PRICE} = ${money(round(CHECKUPS * FILL_PRICE * E, 2))}.`,
          traps: [{ value: CHECKUPS * E, why: "That is the expected number of fillings; multiply by the price." }, { value: FILL_PRICE * E, why: "That is per check-up; multiply by the " + CHECKUPS + " check-ups." }] }),
      ] },
      { n: 19, points: 2, lesson: 10, title: "E[X] against a simulated average", parts: [
        written("Is the trainee right?", b19,
          `No. E[X] = ${r4(E)} is fixed by the probabilities: it is the long-run average number of fillings per check-up, so over many check-ups the clinic should expect about ${r4(E)} fillings each (about ${Math.round(CHECKUPS * E)} fillings in ${CHECKUPS} check-ups), even though no single patient needs ${r2(E)} fillings. A simulation of ${SIM_N} check-ups is a random sample, so its average changes every time you run it: it will be close to E[X] but almost never exactly equal, and it tends to get closer the more check-ups you simulate.`,
          [
            `No: E[X] = ${r4(E)} comes from the probabilities; the simulated average is a sample mean that changes from run to run`,
            "It should be close to E[X] (closer with more simulated check-ups) but not exactly equal",
            `E[X] is the long-run average fillings per check-up: about ${Math.round(CHECKUPS * E)} fillings in ${CHECKUPS} check-ups, though no patient needs ${r2(E)} fillings`,
          ],
          "Lessons 9–11: his 1000 simulated dice rolls averaged 3.535 against E[X] = 3.5: close but not equal."),
      ] },
      { n: 20, points: 3, lesson: 10, title: "Normal probabilities and values", parts: [
        part({ label: `(a) Pr(time > ${x1})`, cell: a20.a, tone: "blue", format: "prob", answer: F1, formula: `=1-NORM.DIST(${x1},${MU},${SG},TRUE)`, explain: `Right tail: 1 − NORM.DIST(${x1}, ${mu}, ${sd}, TRUE) = ${r4(F1)}.`,
          traps: [{ value: 1 - F1, why: `Forgot the 1 −: NORM.DIST alone is Pr(time < ${x1}).` }] }),
        part({ label: `(b) Pr(${x2} < time < ${x3})`, cell: a20.b, tone: "blue", format: "prob", answer: F2, formula: `=NORM.DIST(${x3},${MU},${SG},TRUE)-NORM.DIST(${x2},${MU},${SG},TRUE)`,
          explain: `Area below ${x3} minus area below ${x2}: ${r4(nd(x3, mu, sd))} − ${r4(nd(x2, mu, sd))} = ${r4(F2)}.`,
          traps: [{ value: nd(x3, mu, sd), why: `Only found Pr(time < ${x3}); subtract Pr(time < ${x2}).` }, { value: 1 - F2, why: "That is the probability of being outside the interval." }] }),
        part({ label: "(c) Longest 10% start at", cell: a20.c, tone: "blue", answer: top, formula: `=NORM.INV(0.9,${MU},${SG})`, explain: `10% take longer means 90% take less: NORM.INV(0.9, ${mu}, ${sd}) = ${r4(top)} minutes.`,
          traps: [{ value: ninv(0.1, mu, sd), why: "NORM.INV(0.1, …) is the time the shortest 10% are below; use 0.9." }] }),
      ] },
      { n: 21, points: 2, lesson: 11, title: "Independent cleanings: all, and at least one", parts: [
        part({ label: "(a) One finishes in its slot", cell: a21.a, tone: "blue", format: "prob", answer: pIn, formula: `=NORM.DIST(${SL},${MU},${SG},TRUE)`, explain: `Pr(time < ${slot}) = NORM.DIST(${slot}, ${mu}, ${sd}, TRUE) = ${r4(pIn)}.`,
          traps: [{ value: 1 - pIn, why: "That is the chance it runs over." }] }),
        part({ label: "(b) All 4 finish in their slots", cell: a21.b, tone: "blue", format: "prob", answer: all4, formula: `=${a21.a}^4`,
          explain: `Independent, so multiply: ${r4(pIn)}⁴ = ${r4(all4)}.`,
          traps: [{ value: 4 * pIn, why: "Independent events multiply, they don't add." }, { value: pIn, why: "That is for one cleaning; all 4 is the 4th power." }] }),
        part({ label: "(c) At least one runs over", cell: a21.c, tone: "blue", format: "prob", answer: any, formula: `=1-${a21.b}`,
          explain: `The opposite of "all 4 finish in time": 1 − ${r4(all4)} = ${r4(any)}.`,
          traps: [{ value: (1 - pIn) ** 4, why: "That is the chance all 4 run over." }, { value: 1 - pIn, why: "That is for one cleaning." }, { value: 4 * (1 - pIn), why: "Added the chances: use 1 − Pr(all 4 finish in time)." }] }),
      ] },
    ],
  };
})();

export const GEN_U1: DPaper = {
  id: "dx:genu1",
  title: "Practice exam: Unit 1",
  header: "AQM1000, Fall 2026, Practice exam on Unit 1, Lessons 1–11 (AQM Prep)",
  file: "AQM-Practice-exam-Unit-1",
  minutes: 60,
  inSheet: true,
  instructions: [
    "This exam is 60 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "You are encouraged to use blank space in the spreadsheet to make full use of Excel's functionality.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [s1, s2, s3, s4],
};
