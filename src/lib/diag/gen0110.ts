// Practice exam on Lessons 1–10 (120 minutes, 91 points), in the in-worksheet format of gen1618.ts: no Word
// paper, every question is written in the workbook (question number in column B, its text in column C, the
// answer cells right under it with a label to their left, data tables on the right headed "Table k").
// There was no Lesson 5. One tab per topic area, three business settings:
//   Data and spreadsheets [18]  theme park visitors: 1 data types (L1)  2 is an ID number numeric? (L1, written)
//                               3 COUNTIF/SUMIF/AVERAGEIF table (L2)  4 COUNTIFS, AVERAGEIFS (L2)  5 IF column (L2)
//                               6 which chart (L3, multiple choice)  7 scatter chart (L3, not marked by the site)
//                               8 axes and what the chart shows (L3, written)
//   Descriptive statistics [19] roller-coaster waits: 9 measures (L4)  10 capped whiskers, percentile (L4)
//                               11 IQR-rule and Z-score outliers (L6)  12 Toolpak bin counts (L6)
//                               13 shape, and mean vs median (L7, written)  14 is the breakdown an outlier? (L6, written)
//                               15 adding 5 minutes to every wait (L4)
//   Linear models [20]          bike shop: 16 V and F from two months (L8)  17 profit or loss (L8)
//                               18 least number to sell, and why round up (L8, written)  19 TR/TC/profit table (L7)
//                               20 least price (L8)  21 slope and intercept in context (L7, written)
//                               22 supply, demand, equilibrium (L8)  23 surplus or shortage (L8)
//                               24 negative supply: the model's range (L8, written)
//   Probability [15]            music festival tickets: 25 counts table (L8)  26 empirical probabilities (L8)
//                               27 independent? (L10, written)  28 "or", mutually exclusive (L9, written)
//                               29 kind of probability (L8, multiple choice)
//   Random variables [19]       festival vendors: 30 E[X], Var[X] (L9)  31 expected revenue (L9)
//                               32 simulation mean vs E[X] (L10, written)  33 uniform wait (L10, part written)
//                               34 normal spend (L10)  35 three independent festival-goers (L10)
//                               36 the empirical rule (L10, written)
// About 23 points of written explanation, 2 of multiple choice and 3 of chart (not marked by the site).
// New scenarios; every number fixed by a mulberry32 seed (202601100 onwards) and every answer computed here.
// The professor's conventions: STDEV.S/VAR.S, QUARTILE.INC (.EXC accepted through `alts`), whiskers capped by
// the data (upper = MIN(max, Q3 + 1.5·IQR), lower = MAX(min, Q1 − 1.5·IQR)), NORM.DIST(…, TRUE), right tail = 1 − DIST.
import { qn, table, label, text, hint, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, int, pick, round, tolFor, type Rng } from "../lessons/kit.ts";
import { normCdf, normInv } from "../stats.ts";

// ---------- local helpers ----------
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
function corr(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y);
  const sxy = sum(x.map((v, i) => (v - mx) * (y[i] - my))), sxx = sum(x.map((v) => (v - mx) ** 2)), syy = sum(y.map((v) => (v - my) ** 2));
  return sxy / Math.sqrt(sxx * syy);
}
function counts(xs: number[]) { const m = new Map<number, number>(); for (const v of xs) m.set(v, (m.get(v) ?? 0) + 1); return m; }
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
const pct = (p: number) => `${round(100 * p, 1)}%`;
const ABCD = ["A", "B", "C", "D"];
function draw(rng: Rng, w: number[]) { let u = rng() * sum(w); for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return i; } return w.length - 1; }

/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (97.5) fit a ~100-character line. */
const BASE: Record<number, number> = { 2: 21, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 12.5, 9: 4 };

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
// Table 1: 48 theme park visitors. Spend rises with hours in the park (for the scatter question).
const TICKETS = ["Day pass", "Season pass", "VIP"];
const RATINGS = ["Poor", "Fair", "Good", "Excellent"];
const N1 = 48, A0 = 5, A9 = A0 + N1 - 1;
const VOUCH_AT = 120, VOUCH = 15;
type Visit = { t: number; party: number; hours: number; rating: number; spend: number };
const PARK: Visit[] = (() => {
  const rng = mulberry32(202601100);
  for (let k = 0; k < 20000; k++) {
    const rows: Visit[] = Array.from({ length: N1 }, () => {
      const t = draw(rng, [0.5, 0.3, 0.2]);
      const party = 1 + draw(rng, [0.12, 0.3, 0.2, 0.22, 0.1, 0.06]);
      const hours = Math.min(11.5, Math.max(2, round(6.4 + 1.9 * gauss(rng), 1)));
      const rating = draw(rng, [0.08, 0.17, 0.37, 0.38]);
      const spend = Math.max(9.5, round(13.5 * hours + [0, 6, 42][t] + 11 * gauss(rng), 2));
      return { t, party, hours, rating, spend };
    });
    if ([0, 1, 2].some((t) => rows.filter((r) => r.t === t).length < 8)) continue;
    if (rows.some((r) => Math.abs(r.spend - VOUCH_AT) < 0.01)) continue;
    const nv = rows.filter((r) => r.spend > VOUCH_AT).length;
    if (nv < 8 || nv > 22) continue;
    const s4 = rows.filter((r) => r.t === 1 && r.party >= 4).length, s5 = rows.filter((r) => r.t === 1 && r.party > 4).length;
    if (s4 < 4 || s4 === s5) continue;
    const ex8 = rows.filter((r) => r.rating === 3 && r.hours >= 8).length;
    if (ex8 < 3 || ex8 > 10) continue;
    if (new Set(rows.map((r) => r.spend)).size < N1) continue;
    if (corr(rows.map((r) => r.hours), rows.map((r) => r.spend)) < 0.75) continue;
    return rows;
  }
  throw new Error("gen0110: no park data");
})();

// Table 3: 50 roller-coaster waits (minutes), right-skewed, one breakdown wait. Exactly two IQR-rule outliers
// (by QUARTILE.INC and .EXC alike), only the breakdown is an extreme outlier, and the lower fence is below the min.
const N2 = 50, B0 = 5, B9 = B0 + N2 - 1;
const BINS = [10, 20, 30, 40, 50, 60];
const binCounts = (xs: number[]) => [
  ...BINS.map((b, i) => xs.filter((x) => (i === 0 || x > BINS[i - 1]) && x <= b).length),
  xs.filter((x) => x > BINS[BINS.length - 1]).length,
];
const WAITS = (() => {
  const rng = mulberry32(202601101);
  for (let k = 0; k < 100000; k++) {
    const xs = Array.from({ length: N2 }, () => Math.max(3, Math.round(Math.exp(Math.log(19) + 0.5 * gauss(rng)))));
    const bi = int(rng, 0, N2 - 1);
    xs[bi] = int(rng, 88, 97);
    if (Math.max(...xs.filter((_, i) => i !== bi)) > 60) continue;
    const m = mean(xs), s = sdS(xs);
    const fen = (q: (x: number[], p: number) => number) => { const q1 = q(xs, 0.25), q3 = q(xs, 0.75), iqr = q3 - q1; return { lo: q1 - 1.5 * iqr, hi: q3 + 1.5 * iqr }; };
    const fi = fen(pctInc), fe = fen(pctExc);
    const out = (f: { lo: number; hi: number }) => xs.filter((x) => x > f.hi || x < f.lo).length;
    if (out(fi) !== 2 || out(fe) !== 2) continue;
    if (xs.some((x) => Math.abs(x - fi.hi) < 0.01 || Math.abs(x - fe.hi) < 0.01)) continue;
    const mn = Math.min(...xs);
    if (!(fi.lo < mn && fe.lo < mn)) continue;
    if (xs.filter((x) => Math.abs((x - m) / s) > 3).length !== 1) continue;
    const cm = counts(xs), best = Math.max(...cm.values());
    if ([...cm.values()].filter((v) => v === best).length !== 1 || best < 4) continue;
    if (!(m > pctInc(xs, 0.5) + 2)) continue;
    const fr = binCounts(xs);
    if (fr.indexOf(Math.max(...fr)) !== 1 || fr[0] < 1 || fr[4] + fr[5] > 4) continue;
    return { xs, bi };
  }
  throw new Error("gen0110: no wait data");
})();

// Bike shop: price, two months of total cost, May sales below breakeven, a winter month.
const BIKE = (() => {
  const rng = mulberry32(202601102);
  for (let k = 0; k < 20000; k++) {
    const P = pick(rng, [459, 489, 520, 549]), V = pick(rng, [285, 305, 320, 340]), F = pick(rng, [8400, 9250, 9900, 10600, 11300]);
    const qbe = F / (P - V), fr = qbe - Math.floor(qbe);
    if (fr < 0.08 || fr > 0.45 || qbe < 40 || qbe > 110) continue;
    const Qa = pick(rng, [35, 40, 45]), Qb = Qa + pick(rng, [25, 30, 35]);
    const may = Math.floor(qbe * 0.8), winter = pick(rng, [25, 30, 35]);
    if (winter >= qbe - 5) continue;
    return { P, V, F, Qa, Qb, TCa: F + V * Qa, TCb: F + V * Qb, may, winter, qbe };
  }
  throw new Error("gen0110: no bike shop");
})();
// Refurbished bikes market: Supply = c + d·P, Demand = a + b·P, with c < 0.
const MKT = (() => {
  const rng = mulberry32(202601103);
  for (let k = 0; k < 20000; k++) {
    const d = pick(rng, [3, 4, 5, 6]), c = -pick(rng, [150, 180, 210, 240]), b = -pick(rng, [2, 3, 4]);
    const a = c + (d - b) * int(rng, 110, 200) + pick(rng, [0, 10, 15, 25]);
    const pe = (a - c) / (d - b), qe = c + d * pe;
    const P1 = Math.round((pe * (0.55 + 0.2 * rng())) / 10) * 10, P2 = P1 + pick(rng, [60, 80, 100]);
    const S1 = c + d * P1, S2 = c + d * P2, D1 = a + b * P1, D2 = a + b * P2;
    if (S1 <= 20 || D2 <= 20 || c + 20 * d >= 0) continue;
    const X = Math.round((pe * 1.25) / 5) * 5;
    if (X === P1 || X === P2 || X <= pe) continue;
    return { a, b, c, d, pe, qe, P1, P2, S1, S2, D1, D2, X };
  }
  throw new Error("gen0110: no market");
})();

// Table 8: 80 festival-goers. Under-21s can't buy at the Bar; VIPs start at the Bar far more often.
const TIX = ["General", "VIP"], VEND = ["Food truck", "Bar", "Merch"];
const N4 = 80, C0 = 5, C9 = C0 + N4 - 1;
type Goer = { t: number; age: number; v: number };
const FEST: Goer[] = (() => {
  const rng = mulberry32(202601104);
  for (let k = 0; k < 20000; k++) {
    const rows: Goer[] = Array.from({ length: N4 }, () => {
      const t = rng() < 0.3 ? 1 : 0;
      const age = rng() < 0.2 ? int(rng, 18, 20) : Math.min(64, 21 + Math.floor(-Math.log(1 - rng()) * 9));
      const v = age < 21 ? draw(rng, [0.55, 0, 0.45]) : t === 1 ? draw(rng, [0.25, 0.55, 0.2]) : draw(rng, [0.45, 0.3, 0.25]);
      return { t, age, v };
    });
    if ([0, 1].some((t) => [0, 1, 2].some((v) => rows.filter((r) => r.t === t && r.v === v).length < 3))) continue;
    const u21 = rows.filter((r) => r.age < 21).length, vip = rows.filter((r) => r.t === 1).length;
    if (u21 < 10 || vip < 18) continue;
    const pBar = rows.filter((r) => r.v === 1).length / N4, pBarV = rows.filter((r) => r.t === 1 && r.v === 1).length / vip;
    if (pBarV - pBar < 0.12) continue;
    return rows;
  }
  throw new Error("gen0110: no festival data");
})();

// Table 10: drink tokens bought per bar visit, probabilities in twentieths; uniform food-truck wait; normal spend.
const TOK_X = [0, 1, 2, 3, 4, 5];
const TOK_P = (() => {
  const rng = mulberry32(202601105);
  for (let k = 0; k < 20000; k++) {
    const n = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 20; i++) n[draw(rng, [0.1, 0.22, 0.28, 0.2, 0.13, 0.07])]++;
    if (n.some((x) => x < 1)) continue;
    const p = n.map((x) => x / 20);
    if (Number.isInteger(round(sum(p.map((q, i) => q * TOK_X[i])), 6))) continue;
    return p;
  }
  throw new Error("gen0110: no token distribution");
})();
const NUMS = (() => {
  const rng = mulberry32(202601106);
  const ua = pick(rng, [3, 4, 5]), ub = ua + pick(rng, [12, 15, 16]), ucut = ua + pick(rng, [5, 6, 7]);
  const mu = pick(rng, [78, 84, 92]), sd = pick(rng, [18, 20, 24]);
  const r5 = (x: number) => 5 * Math.round(x / 5);
  return { ua, ub, ucut, mu, sd, xa: r5(mu - 1.1 * sd), xb: r5(mu + 1.8 * sd), xc1: r5(mu - 0.6 * sd), xc2: r5(mu + 0.6 * sd), xz: r5(mu - 1.5 * sd) + 2, simDelta: pick(rng, [0.031, 0.043, -0.038, -0.027]) };
})();
const TOKEN_PRICE = 7, VISITS = 9000;

// =====================================================================================================
// 1. Data and spreadsheets [18]  (Lessons 1–3)
// =====================================================================================================
const s1: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const rows = PARK;

  table(c, "K3", "Table 1");
  table(c, "K4", "Visitor"); table(c, "L4", "Ticket"); table(c, "M4", "Party size", "center"); table(c, "N4", "Hours in park", "center");
  table(c, "O4", "Rating"); table(c, "P4", "Spend ($)", "center"); table(c, "Q4", "Voucher ($)", "center");
  col(c, "K", A0, rows.map((_, i) => i + 1)); col(c, "L", A0, rows.map((r) => TICKETS[r.t]), "left"); col(c, "M", A0, rows.map((r) => r.party));
  col(c, "N", A0, rows.map((r) => r.hours)); col(c, "O", A0, rows.map((r) => RATINGS[r.rating]), "left"); col(c, "P", A0, rows.map((r) => r.spend));
  // Columns shift one to the right of J (J is a narrow gap): Visitor K, Ticket L, Party M, Hours N, Rating O, Spend P, Voucher Q.
  const TK = `$L$${A0}:$L$${A9}`, PS = `$M$${A0}:$M$${A9}`, HR = `$N$${A0}:$N$${A9}`, RT = `$O$${A0}:$O$${A9}`, SP = `$P$${A0}:$P$${A9}`;

  w.say(
    "Table 1 shows a random sample of 48 visitors to the Lakeside Thrills theme park on one Saturday:",
    "the ticket they bought, the size of their party, how many hours they stayed, how they rated",
    "their visit (Poor, Fair, Good or Excellent) and how much they spent in the park, in dollars.",
  );
  w.skip();
  // Q1
  const VARS = [
    { name: "Ticket", sub: "Nominal", why: "names with no order: a Day pass is not \"more\" than a VIP ticket" },
    { name: "Party size", sub: "Discrete", why: "a count of people: you can't have 2.5 people, so there are gaps" },
    { name: "Hours in park", sub: "Continuous", why: "a measurement of time, which can be subdivided again and again" },
    { name: "Rating", sub: "Ordinal", why: "words with an implicit order: Poor < Fair < Good < Excellent" },
  ];
  w.ask(1, "What type of data is each of the variables below? [2]");
  const q1 = VARS.map((v) => w.ans(v.name, "Write Nominal, Ordinal, Discrete or Continuous"));
  w.skip();
  // Q2
  w.ask(2,
    "The Visitor column of Table 1 is made of numbers. Is it numeric data? What would",
    `=AVERAGE(K${A0}:K${A9}) tell the park? Explain your answer. [2]`,
  );
  const q2 = w.box("Your answer");
  w.skip();
  // Q3
  w.ask(3, "Complete Table 2 with the number of visitors, their total spend and their average spend", "for each type of ticket. [4]");
  const h3 = w.row;
  table(c, `C${h3}`, "Table 2");
  table(c, `C${h3 + 1}`, "Ticket"); table(c, `D${h3 + 1}`, "Visitors", "center"); table(c, `E${h3 + 1}`, "Total ($)", "center"); table(c, `F${h3 + 1}`, "Average ($)", "center");
  TICKETS.forEach((t, i) => label(c, `C${h3 + 2 + i}`, t));
  w.skip(5);
  w.skip();
  // Q4
  w.ask(4,
    "(a) How many visitors with a Season pass came in a party of 4 or more people?",
    "(b) What is the average spend of the visitors who rated their visit Excellent and stayed in the",
    "     park for 8 hours or more? [2]",
  );
  const q4a = w.ans("(a) Visitors"), q4b = w.ans("(b) Average spend ($)");
  w.skip();
  // Q5
  w.ask(5,
    `Every visitor who spends more than $${VOUCH_AT} in the park gets a $${VOUCH} food voucher for next time.`,
    "Complete the Voucher column of Table 1 (column Q) with one formula filled down. Then find the",
    "total value of the vouchers the park gave out to these 48 visitors. [2]",
  );
  const q5 = w.ans("Total vouchers ($)");
  w.skip();
  // Q6
  w.ask(6,
    "Which chart is the most appropriate to show how the total spend in Table 2 is shared between",
    "the three types of ticket? [1]",
    "A.   A line chart",
    "B.   A pie chart",
    "C.   A scatter chart",
    "D.   A histogram",
  );
  const q6 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  // Q7
  w.ask(7, "In the space below, produce an appropriate chart showing how the amount a visitor spends", "depends on the number of hours they stay in the park. [3]");
  hint(c, `D${w.row}`, "Insert your chart for Question 7 here.");
  w.skip(18);
  // Q8
  w.ask(8, "Which variable did you put on the horizontal axis of your chart in Question 7, and why?", "What does the chart tell the park about the two variables? [2]");
  const q8 = w.box("Your answer");

  // ---- answers ----
  const hours = rows.map((r) => r.hours), spend = rows.map((r) => r.spend);
  const t3: DPart[] = [];
  TICKETS.forEach((t, i) => {
    const r = h3 + 2 + i;
    const sp = rows.filter((x) => x.t === i).map((x) => x.spend);
    t3.push(part({ label: `${t}: visitors`, cell: `D${r}`, tone: "blue", answer: sp.length, tol: 0, formula: `=COUNTIF(${TK},C${r})`,
      explain: `COUNTIF on the Ticket column: ${sp.length} of the 48 visitors had a ${t}.`, traps: [{ value: N1, why: "Counted every visitor: COUNTIF only counts the rows whose ticket matches." }] }));
    t3.push(part({ label: `${t}: total spend`, cell: `E${r}`, tone: "blue", answer: sum(sp), tol: 0.005, formula: `=SUMIF(${TK},C${r},${SP})`,
      explain: `SUMIF(ticket range, "${t}", spend range) adds only the ${t} visitors' spend: ${r2(sum(sp))}.`,
      traps: [{ value: sum(spend), why: "Summed every visitor's spend: SUMIF only adds the matching rows." }] }));
    t3.push(part({ label: `${t}: average spend`, cell: `F${r}`, tone: "blue", answer: mean(sp), formula: `=AVERAGEIF(${TK},C${r},${SP})`,
      explain: `AVERAGEIF (or total ÷ visitors, =E${r}/D${r}): ${r4(mean(sp))}.`,
      traps: [{ value: mean(spend), why: "That is the average of all 48 visitors; average only this ticket type." }] }));
  });
  const n4a = rows.filter((r) => r.t === 1 && r.party >= 4).length;
  const ex8 = rows.filter((r) => r.rating === 3 && r.hours >= 8).map((r) => r.spend);
  const exAll = rows.filter((r) => r.rating === 3).map((r) => r.spend);
  const ex8s = rows.filter((r) => r.rating === 3 && r.hours > 8).map((r) => r.spend);
  const vouch = rows.map((r) => (r.spend > VOUCH_AT ? VOUCH : 0));
  const vParts: DPart[] = rows.map((r, i) => part({
    label: `Voucher, visitor ${i + 1}`, cell: `Q${A0 + i}`, tone: "blue", answer: vouch[i], tol: 0, formula: `=IF(P${A0 + i}>${VOUCH_AT},${VOUCH},0)`,
    explain: i === 0 ? `=IF(P${A0}>${VOUCH_AT},${VOUCH},0), filled down: $${VOUCH} if the visitor spent more than $${VOUCH_AT}, otherwise 0.` : `Spend ${r.spend} is ${r.spend > VOUCH_AT ? "more than" : "not more than"} $${VOUCH_AT}: ${vouch[i]}.`,
  }));
  const r8 = corr(hours, spend);

  return {
    tab: "Data and spreadsheets", title: "Data and spreadsheets",
    items: [
      { kind: "lead", text: "Table 1 shows a random sample of 48 visitors to the Lakeside Thrills theme park on one Saturday: the ticket they bought, the size of their party, how many hours they stayed in the park, how they rated their visit (Poor, Fair, Good or Excellent) and how much they spent in the park, in dollars." },
      { kind: "q", n: 1, text: "What type of data is each of the variables Ticket, Party size, Hours in park and Rating? (Nominal, Ordinal, Discrete or Continuous.)", points: 2 },
      { kind: "q", n: 2, text: "The Visitor column of Table 1 is made of numbers. Is it numeric data? What would the AVERAGE of the column tell the park? Explain your answer.", points: 2 },
      { kind: "q", n: 3, text: "Complete Table 2 with the number of visitors, their total spend and their average spend for each type of ticket.", points: 4 },
      { kind: "q", n: 4, text: "(a) How many visitors with a Season pass came in a party of 4 or more people? (b) What is the average spend of the visitors who rated their visit Excellent and stayed in the park for 8 hours or more?", points: 2 },
      { kind: "q", n: 5, text: `Every visitor who spends more than $${VOUCH_AT} in the park gets a $${VOUCH} food voucher. Complete the Voucher column of Table 1 with one formula filled down, then find the total value of the vouchers given out.`, points: 2 },
      { kind: "q", n: 6, text: "Which chart is the most appropriate to show how the total spend in Table 2 is shared between the three types of ticket? A. A line chart. B. A pie chart. C. A scatter chart. D. A histogram.", points: 1 },
      { kind: "q", n: 7, text: "Produce an appropriate chart showing how the amount a visitor spends depends on the number of hours they stay in the park.", points: 3 },
      { kind: "q", n: 8, text: "Which variable did you put on the horizontal axis of your chart in Question 7, and why? What does the chart tell the park about the two variables?", points: 2 },
    ],
    cells: c, widths: { ...BASE, 10: 8, 11: 12, 12: 10, 13: 13, 14: 10, 15: 10, 16: 11.5 },
    questions: [
      { n: 1, points: 2, lesson: 1, title: "Types of data", parts: VARS.map((v, i) => ({
        label: `${v.name}: type of data`, cell: q1[i], tone: "pink" as const, options: ["Nominal", "Ordinal", "Discrete", "Continuous"], answer: v.sub, formula: `"${v.sub}"`,
        explain: `${v.sub}: ${v.why}.` })) },
      { n: 2, points: 2, lesson: 1, title: "Is an ID number numeric data?", parts: [
        written("Is the Visitor column numeric", q2,
          `No. The visitor number is just a label that names each visitor (visitor 7, visitor 8, …), so it is categorical (nominal) data even though it is written with digits. Arithmetic on it means nothing: =AVERAGE(K${A0}:K${A9}) gives ${(N1 + 1) / 2}, which only reflects how the rows were numbered and says nothing about the visitors.`,
          [
            "No: it is categorical (nominal) data, a label or ID that only names each visitor",
            "Numbers used as names have no meaningful arithmetic or size",
            `The AVERAGE would be ${(N1 + 1) / 2} (the middle of 1 to ${N1}): it depends only on how the rows were numbered and tells the park nothing`,
          ],
          "Lesson 1: numeric data is a quantity you can do arithmetic with; categorical data is names or labels, even when written as numbers."),
      ] },
      { n: 3, points: 4, lesson: 2, title: "COUNTIF, SUMIF and AVERAGEIF table", parts: t3 },
      { n: 4, points: 2, lesson: 2, title: "COUNTIFS and AVERAGEIFS", parts: [
        part({ label: "(a) Season pass, party of 4 or more", cell: q4a, tone: "blue", answer: n4a, tol: 0, formula: `=COUNTIFS(${TK},"Season pass",${PS},">=4")`,
          explain: `COUNTIFS with two conditions: ticket = "Season pass" and party size ">=4": ${n4a}.`,
          traps: [{ value: rows.filter((r) => r.t === 1 && r.party > 4).length, why: "Used \">4\": \"4 or more\" includes 4, so \">=4\"." }, { value: rows.filter((r) => r.t === 1).length, why: "Counted every Season pass: add the party-size condition." }, { value: rows.filter((r) => r.party >= 4).length, why: "Counted every party of 4 or more: add the Season pass condition." }] }),
        part({ label: "(b) Excellent, 8 hours or more", cell: q4b, tone: "blue", answer: mean(ex8), formula: `=AVERAGEIFS(${SP},${RT},"Excellent",${HR},">=8")`,
          explain: `AVERAGEIFS puts the range to average first, then the conditions: ${ex8.length} visitors match, average ${r4(mean(ex8))}.`,
          traps: [{ value: mean(exAll), why: "Averaged every Excellent rating: add the 8-hours condition." }, { value: ex8s.length ? mean(ex8s) : NaN, why: "Used \">8\": \"8 hours or more\" includes 8." }, { value: sum(ex8), why: "That is the total (SUMIFS); the question asks for the average." }] }),
      ] },
      { n: 5, points: 2, lesson: 2, title: "An IF column filled down", parts: [
        ...vParts,
        part({ label: "Total value of vouchers", cell: q5, tone: "blue", answer: sum(vouch), tol: 0, formula: `=SUM(Q${A0}:Q${A9})`,
          explain: `SUM of the Voucher column: ${sum(vouch) / VOUCH} vouchers × $${VOUCH} = $${sum(vouch)}.`,
          traps: [{ value: sum(vouch) / VOUCH, why: "That is the number of vouchers; the question asks for their value in dollars." }] }),
      ] },
      { n: 6, points: 1, lesson: 3, title: "Which chart for shares of a total", parts: [
        { label: "Which chart", cell: q6, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "The three ticket types are all the visitors (an exhaustive list) and the question is about each one's share of the total: a pie chart. A line chart needs an ordered x-axis such as time, a scatter needs two numeric variables, and a histogram shows how one numeric variable is distributed." },
      ] },
      { n: 7, points: 3, lesson: 3, title: "Scatter chart of spend against hours", parts: [],
        unmarked: `A scatter (XY) chart with Hours in park on the horizontal axis (the independent variable) and Spend on the vertical axis (the dependent variable), markers only, with a title and axis titles with units ("Hours in park (hours)", "Spend ($)"). The points should rise from left to right (correlation about ${round(r8, 2)}). Not a line chart: the rows are visitors, not points in time.` },
      { n: 8, points: 2, lesson: 3, title: "Which axis, and what the chart shows", parts: [
        written("Horizontal axis and what it shows", q8,
          `Hours in park goes on the horizontal axis because it is the independent variable: the question asks how spend depends on hours, so spend is the dependent variable and goes on the vertical axis. The points rise from left to right, so visitors who stay longer tend to spend more; the relationship is positive and roughly linear (correlation about ${round(r8, 2)}), with some scatter between visitors.`,
          [
            "Hours in park on the horizontal axis: it is the independent variable (spend depends on hours)",
            "Spend on the vertical axis: it is the dependent variable",
            `The points rise from left to right: longer stays go with higher spend, a positive, roughly linear relationship (r ≈ ${round(r8, 2)})`,
          ],
          "Lesson 3: the independent variable goes on the horizontal axis, the dependent variable on the vertical axis."),
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Descriptive statistics [19]  (Lessons 4, 6, 7)
// =====================================================================================================
const s2: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { xs, bi } = WAITS;
  const R = `K${B0}:K${B9}`, RA = `$K$${B0}:$K$${B9}`;
  table(c, "J3", "Table 3"); table(c, "J4", "Rider"); table(c, "K4", "Wait (min)", "center");
  col(c, "J", B0, xs.map((_, i) => i + 1)); col(c, "K", B0, xs);

  // ---- numbers ----
  const m = mean(xs), md = pctInc(xs, 0.5), v = varS(xs), s = Math.sqrt(v), mx = Math.max(...xs), mn = Math.min(...xs);
  const cm = counts(xs), best = Math.max(...cm.values()), mode = xs.find((x) => cm.get(x) === best)!;
  const q1 = pctInc(xs, 0.25), q3 = pctInc(xs, 0.75), iqr = q3 - q1;
  const q1e = pctExc(xs, 0.25), q3e = pctExc(xs, 0.75), iqre = q3e - q1e;
  const up = Math.min(mx, q3 + 1.5 * iqr), lo = Math.max(mn, q1 - 1.5 * iqr);
  const upE = Math.min(mx, q3e + 1.5 * iqre), loE = Math.max(mn, q1e - 1.5 * iqre);
  const p90 = pctInc(xs, 0.9), p90e = pctExc(xs, 0.9);
  const hiF = q3 + 1.5 * iqr, loF = q1 - 1.5 * iqr;
  const nOut = xs.filter((x) => x > hiF || x < loF).length;
  const zMax = (mx - m) / s;
  const nExt = xs.filter((x) => Math.abs((x - m) / s) > 3).length, nZ2 = xs.filter((x) => Math.abs((x - m) / s) > 2).length;
  const brk = xs[bi];
  const other = xs.filter((x, i) => i !== bi && x > hiF)[0];
  const freq = binCounts(xs);

  w.say(
    "The park's newest roller coaster, the Cyclone, has had long queues. Table 3 shows the time, in",
    "minutes, that 50 riders chosen at random during one week waited in line.",
  );
  w.skip();
  // Q9
  w.ask(9, "Find the following numerical descriptive measures of the wait times in Table 3. [4]");
  const a9 = { mean: w.ans("Mean"), med: w.ans("Median"), mode: w.ans("Mode"), v: w.ans("Variance"), s: w.ans("Standard deviation"), rg: w.ans("Range"), q1: w.ans("Q1"), q3: w.ans("Q3"), iqr: w.ans("IQR") };
  w.skip();
  // Q10
  w.ask(10,
    "Find where the whiskers of a boxplot of the wait times end. As in class, the upper whisker",
    "ends at the smaller of the maximum and Q3 + 1.5·IQR, and the lower whisker at the larger of",
    "the minimum and Q1 − 1.5·IQR. Then find the wait time that 90% of riders waited less than. [3]",
  );
  const a10 = { up: w.ans("Upper whisker"), lo: w.ans("Lower whisker"), p90: w.ans("90% waited less than") };
  w.skip();
  // Q11
  w.ask(11,
    "An outlier is a wait below Q1 − 1.5·IQR or above Q3 + 1.5·IQR (the IQR rule); an extreme",
    "outlier has a Z-score greater than 3 or less than −3. How many outliers are there by the IQR",
    "rule? What is the Z-score of the longest wait? How many extreme outliers are there? [3]",
  );
  const a11 = { n: w.ans("Outliers (IQR rule)"), z: w.ans("Z, longest wait"), e: w.ans("Extreme outliers") };
  w.skip();
  // Q12
  const h12 = w.row + 4;
  w.ask(12,
    "Complete Table 4 with the frequency of each bin. A bin counts the waits above the previous bin,",
    "up to and including its own value (this is how the Data Analysis Toolpak's Histogram tool counts).",
    `Use COUNTIF/COUNTIFS, or the Histogram tool with Input Range K${B0}:K${B9}, Bin Range C${h12 + 2}:C${h12 + 1 + BINS.length},`,
    "Labels not ticked and Output Range M4, then type its frequencies into Table 4. [2]",
  );
  if (w.row !== h12) throw new Error("gen0110: Table 4 row");
  table(c, `C${h12}`, "Table 4");
  table(c, `C${h12 + 1}`, "Bin (min)"); table(c, `D${h12 + 1}`, "Frequency", "center");
  BINS.forEach((b, i) => { c[`C${h12 + 2 + i}`] = { v: b, role: "data" }; });
  label(c, `C${h12 + 2 + BINS.length}`, "More");
  w.skip(BINS.length + 3);
  w.skip();
  // Q13
  w.ask(13,
    "(a) Describe the shape of the histogram of the wait times.",
    "(b) Explain how your mean and median in Question 9 support your answer to (a). [3]",
  );
  const a13 = w.ans("(a) Shape", "Write Symmetric, Skewed right, Skewed left or Bimodal");
  const b13 = w.box("(b) Your answer", 3);
  w.skip();
  // Q14
  w.ask(14,
    `The ${brk}-minute wait happened while the Cyclone was stopped for repairs. Is it an outlier by both`,
    "definitions in Question 11? Should the park include it when it advertises its typical wait time?",
    "Explain your answer. [2]",
  );
  const b14 = w.box("Your answer");
  w.skip();
  // Q15
  w.ask(15,
    "A new bag check at the entrance to the queue adds exactly 5 minutes to every wait. What would the",
    "mean and the standard deviation of the 50 wait times become? [2]",
  );
  const a15 = { m: w.ans("New mean (min)"), s: w.ans("New std deviation") };

  const binParts: DPart[] = [...BINS, "More"].map((b, i) => {
    const r = h12 + 2 + i;
    const f = i === 0 ? `=COUNTIF(${RA},"<="&C${r})` : b === "More" ? `=COUNTIF(${RA},">"&C${r - 1})` : `=COUNTIFS(${RA},">"&C${r - 1},${RA},"<="&C${r})`;
    const lab = b === "More" ? "More than 60" : i === 0 ? `Up to ${b}` : `${BINS[i - 1]} to ${b}`;
    const cum = b === "More" ? NaN : xs.filter((x) => x <= (b as number)).length;
    return part({ label: `Frequency: ${lab}`, cell: `D${r}`, tone: "blue", answer: freq[i], tol: 0, formula: f,
      explain: b === "More" ? `Waits above 60 minutes: ${freq[i]}.` : i === 0 ? `Waits of at most 10 minutes: ${freq[i]}.` : `Waits above ${BINS[i - 1]} and at most ${b}: ${freq[i]}.`,
      traps: i > 0 && b !== "More" ? [{ value: cum, why: "Counted everything up to the bin; each bin only counts the waits above the previous bin." }] : undefined });
  });

  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: "The park's newest roller coaster, the Cyclone, has had long queues. Table 3 shows the time, in minutes, that 50 riders chosen at random during one week waited in line." },
      { kind: "q", n: 9, text: "Find the mean, median, mode, variance, standard deviation, range, Q1, Q3 and IQR of the wait times.", points: 4 },
      { kind: "q", n: 10, text: "Find where the whiskers of a boxplot of the wait times end (upper: the smaller of the maximum and Q3 + 1.5·IQR; lower: the larger of the minimum and Q1 − 1.5·IQR). Then find the wait time that 90% of riders waited less than.", points: 3 },
      { kind: "q", n: 11, text: "An outlier is a wait below Q1 − 1.5·IQR or above Q3 + 1.5·IQR (the IQR rule); an extreme outlier has a Z-score greater than 3 or less than −3. How many outliers are there by the IQR rule? What is the Z-score of the longest wait? How many extreme outliers are there?", points: 3 },
      { kind: "q", n: 12, text: `Complete Table 4 with the frequency of each bin (10, 20, …, 60 and More). A bin counts the waits above the previous bin, up to and including its own value. Use COUNTIF/COUNTIFS, or the Toolpak's Histogram tool with Input Range K${B0}:K${B9}, Bin Range C${h12 + 2}:C${h12 + 1 + BINS.length}, Labels not ticked and Output Range M4, then type its frequencies into Table 4.`, points: 2 },
      { kind: "q", n: 13, text: "(a) Describe the shape of the histogram of the wait times. (b) Explain how your mean and median in Question 9 support your answer.", points: 3 },
      { kind: "q", n: 14, text: `The ${brk}-minute wait happened while the Cyclone was stopped for repairs. Is it an outlier by both definitions in Question 11? Should the park include it when it advertises its typical wait time? Explain your answer.`, points: 2 },
      { kind: "q", n: 15, text: "A new bag check adds exactly 5 minutes to every wait. What would the mean and the standard deviation of the 50 wait times become?", points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 8, 10: 12 },
    questions: [
      { n: 9, points: 4, lesson: 4, title: "Numerical descriptive measures", parts: [
        part({ label: "Mean", cell: a9.mean, tone: "blue", answer: m, formula: `=AVERAGE(${R})`, explain: `AVERAGE of the 50 waits: ${r4(m)}.` }),
        part({ label: "Median", cell: a9.med, tone: "blue", answer: md, formula: `=MEDIAN(${R})`, explain: `MEDIAN: the middle of the sorted waits (average of the 25th and 26th): ${md}.`,
          traps: [{ value: m, why: "That is the mean; the median is the middle value." }] }),
        part({ label: "Mode", cell: a9.mode, tone: "blue", answer: mode, formula: `=MODE.SNGL(${R})`, explain: `MODE.SNGL: ${mode} minutes appears ${best} times, more than any other wait.` }),
        part({ label: "Variance", cell: a9.v, tone: "blue", answer: v, formula: `=VAR.S(${R})`, explain: `VAR.S: the sample variance (divides by n − 1) = ${r4(v)}.`,
          traps: [{ value: v * (N2 - 1) / N2, why: "VAR.P divides by n; the riders are a sample, so VAR.S." }, { value: s, why: "That is the standard deviation; the variance is its square." }] }),
        part({ label: "Standard deviation", cell: a9.s, tone: "blue", answer: s, formula: `=STDEV.S(${R})`, explain: `STDEV.S (divides by n − 1) = ${r4(s)}.`,
          traps: [{ value: s * Math.sqrt((N2 - 1) / N2), why: "STDEV.P divides by n; use STDEV.S for a sample." }, { value: v, why: "That is the variance; take its square root." }] }),
        part({ label: "Range", cell: a9.rg, tone: "blue", answer: mx - mn, formula: `=MAX(${R})-MIN(${R})`, explain: `Range = max − min = ${mx} − ${mn} = ${mx - mn}.` }),
        part({ label: "Q1", cell: a9.q1, tone: "blue", answer: q1, alts: altsFor(q1, q1e), formula: `=QUARTILE.INC(${R},1)`, explain: `QUARTILE.INC(data, 1) = ${r4(q1)} (QUARTILE.EXC gives ${r4(q1e)}, also accepted).` }),
        part({ label: "Q3", cell: a9.q3, tone: "blue", answer: q3, alts: altsFor(q3, q3e), formula: `=QUARTILE.INC(${R},3)`, explain: `QUARTILE.INC(data, 3) = ${r4(q3)} (QUARTILE.EXC gives ${r4(q3e)}, also accepted).` }),
        part({ label: "IQR", cell: a9.iqr, tone: "blue", answer: iqr, alts: altsFor(iqr, iqre), formula: `=${a9.q3}-${a9.q1}`, explain: `IQR = Q3 − Q1 = ${r4(iqr)} (${r4(iqre)} with .EXC quartiles, also accepted).`,
          traps: [{ value: mx - mn, why: "That is the range (max − min), not Q3 − Q1." }] }),
      ] },
      { n: 10, points: 3, lesson: 4, title: "Boxplot whiskers and a percentile", parts: [
        part({ label: "Upper whisker", cell: a10.up, tone: "blue", answer: up, alts: altsFor(up, upE), formula: `=MIN(MAX(${R}),${a9.q3}+1.5*${a9.iqr})`,
          explain: `=MIN(max, Q3 + 1.5·IQR): Q3 + 1.5·IQR = ${r4(hiF)} is below the max ${mx}, so the whisker stops at ${r4(up)} and the longest waits are drawn as points beyond it.`,
          traps: [{ value: mx, why: "The max is beyond Q3 + 1.5·IQR, so the whisker stops at Q3 + 1.5·IQR." }, { value: q3 + iqr, why: "Forgot the 1.5." }] }),
        part({ label: "Lower whisker", cell: a10.lo, tone: "blue", answer: lo, alts: altsFor(lo, loE), formula: `=MAX(MIN(${R}),${a9.q1}-1.5*${a9.iqr})`,
          explain: `=MAX(min, Q1 − 1.5·IQR): Q1 − 1.5·IQR = ${r4(loF)} is below the shortest wait ${mn}, so the whisker stops at the min, ${mn}.`,
          traps: [{ value: loF, why: "Uncapped: Q1 − 1.5·IQR is below every wait, and a whisker never goes beyond the data, so it is the min." }] }),
        part({ label: "90% waited less than", cell: a10.p90, tone: "blue", answer: p90, alts: altsFor(p90, p90e), formula: `=PERCENTILE.INC(${R},0.9)`,
          explain: `90% of the waits lie below the 90th percentile: PERCENTILE.INC(data, 0.9) = ${r4(p90)} (PERCENTILE.EXC gives ${r4(p90e)}, also accepted).`,
          traps: [{ value: pctInc(xs, 0.1), why: "Used 0.1: that is the wait 90% of riders waited MORE than." }] }),
      ] },
      { n: 11, points: 3, lesson: 6, title: "Outliers: the IQR rule and Z-scores", parts: [
        part({ label: "Outliers by the IQR rule", cell: a11.n, tone: "blue", answer: nOut, tol: 0, formula: `=COUNTIF(${R},">"&(${a9.q3}+1.5*${a9.iqr}))+COUNTIF(${R},"<"&(${a9.q1}-1.5*${a9.iqr}))`,
          explain: `Waits above Q3 + 1.5·IQR = ${r4(hiF)} plus waits below Q1 − 1.5·IQR = ${r4(loF)}: ${nOut} (${other} and ${brk} minutes). The .EXC quartiles give the same count.`,
          traps: [{ value: nExt, why: "That counts |Z| > 3; the IQR rule uses Q1 − 1.5·IQR and Q3 + 1.5·IQR." }, { value: xs.filter((x) => x > q3 + iqr || x < q1 - iqr).length, why: "Forgot the 1.5." }] }),
        part({ label: "Z-score of the longest wait", cell: a11.z, tone: "blue", answer: zMax, formula: `=(MAX(${R})-${a9.mean})/${a9.s}`,
          explain: `Z = (x − x̄)/S = (${mx} − ${r4(m)})/${r4(s)} = ${r4(zMax)}.`,
          traps: [{ value: (mx - m) / v, why: "Divided by the variance; divide by the standard deviation." }, { value: (mx - m) / (s * Math.sqrt((N2 - 1) / N2)), why: "Used STDEV.P; use STDEV.S." }] }),
        part({ label: "Extreme outliers (|Z| > 3)", cell: a11.e, tone: "blue", answer: nExt, tol: 0, formula: `=COUNTIF(${R},">"&(${a9.mean}+3*${a9.s}))+COUNTIF(${R},"<"&(${a9.mean}-3*${a9.s}))`,
          explain: `Only the ${brk}-minute wait is more than 3 standard deviations from the mean (above ${r4(m + 3 * s)}); nothing is below ${r4(m - 3 * s)}.`,
          traps: [{ value: nZ2, why: "That counts |Z| > 2; extreme outliers need |Z| > 3." }] }),
      ] },
      { n: 12, points: 2, lesson: 6, title: "Toolpak histogram bin counts", parts: binParts },
      { n: 13, points: 3, lesson: 7, title: "Shape, and the mean against the median", parts: [
        { label: "(a) Shape", cell: a13, tone: "pink", options: ["Symmetric", "Skewed right", "Skewed left", "Bimodal"], answer: "Skewed right", formula: "\"Skewed right\"",
          explain: `The tallest bin is ${BINS[0]}–${BINS[1]} minutes (${freq[1]} waits) and there is a long tail to the right up to ${brk}: the peak is pushed to the left, so it is right skewed.` },
        written("(b) Mean against median", b13,
          `The mean (${r2(m)} minutes) is greater than the median (${md} minutes). The few long waits in the right tail, especially the ${brk}-minute one, pull the mean up but barely move the median, which is what happens when the data are skewed to the right.`,
          [
            `Mean ${r2(m)} > median ${md}`,
            `The long right tail (the ${brk}-minute and other long waits) pulls the mean up but not the median`,
            "Mean above the median is the sign of right (positive) skew; for symmetric data they would be about equal",
          ],
          "Lesson 7: in skewed data the tail drags the mean toward it (the mortality example: mean < median < mode for left skew)."),
      ] },
      { n: 14, points: 2, lesson: 6, title: "Outliers are subjective", parts: [
        written("Outlier by both definitions, and keep it?", b14,
          `Yes: ${brk} is above Q3 + 1.5·IQR = ${r2(hiF)} and its Z-score is ${r2(zMax)} > 3, so it is an outlier and an extreme outlier. No, the park should not include it in its advertised typical wait. It is a real wait, not a typing error, but it was caused by a breakdown, so it does not describe a typical ride. The park should leave it out (or quote the median, ${md} minutes, which it barely affects) and report breakdowns separately. Outliers are subjective: the rules only flag values, and judgement decides.`,
          [
            `It is an outlier by both rules: above Q3 + 1.5·IQR = ${r2(hiF)}, and Z = ${r2(zMax)} > 3`,
            `The other IQR-rule outlier (${other} minutes) is not an extreme outlier: the definitions need not agree`,
            "No, leave it out of the advertised typical wait (or quote the median): it is real data, not an error, but it was caused by a breakdown, so it is not a typical wait",
            "Outliers are subjective: the rules are guides and judgement decides what to remove",
          ],
          "Lesson 6 notes: \"Outliers are subjective. There are some common definitions.\""),
      ] },
      { n: 15, points: 2, lesson: 4, title: "Adding a constant to every value", parts: [
        part({ label: "New mean", cell: a15.m, tone: "pink", answer: m + 5, formula: `=${a9.mean}+5`, explain: `Every wait goes up by 5, so the mean goes up by 5: ${r4(m)} + 5 = ${r4(m + 5)}.`,
          traps: [{ value: m, why: "Every wait is 5 minutes longer, so the average is too." }] }),
        part({ label: "New standard deviation", cell: a15.s, tone: "pink", answer: s, formula: `=${a9.s}`, explain: `Adding 5 to every value shifts the data but doesn't change how spread out it is: the standard deviation stays ${r4(s)}.`,
          traps: [{ value: s + 5, why: "A shift doesn't change the spread: every distance from the mean is unchanged." }, { value: v, why: "That is the variance." }] }),
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Linear models [20]  (Lessons 7–8: TR, TC, breakeven, least price, supply and demand)
// =====================================================================================================
const s3: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { P, V, F, Qa, Qb, TCa, TCb, may, winter, qbe } = BIKE;
  table(c, "J3", "Table 5"); table(c, "J4", "Given"); table(c, "K4", "Value", "center");
  const G: [string, number][] = [["Price per bike ($)", P], ["Bikes sold in March", Qa], ["Total cost in March ($)", TCa], ["Bikes sold in April", Qb], ["Total cost in April ($)", TCb], ["Bikes sold in May", may], ["Bikes in a winter month", winter]];
  G.forEach(([l, v], i) => { label(c, `J${5 + i}`, l); c[`K${5 + i}`] = { v, role: "data" }; });

  w.say(
    "Spokes & Co. is a bike shop that assembles and sells one commuter bike model. Table 5 shows its",
    "price and, for two months, the number of bikes sold and the shop's total cost. Assume the shop's",
    "total cost is linear in the number of bikes sold: TC = V·Q + F, where Q is the number of bikes",
    "sold in a month, V is the variable cost of each bike and F is the shop's fixed cost per month.",
  );
  w.skip();
  w.ask(16, "Find the variable cost V of each bike and the shop's fixed cost F per month. [2]");
  const a16 = { v: w.ans("Variable cost V ($)"), f: w.ans("Fixed cost F ($)") };
  w.skip();
  w.ask(17, "How much money did the shop make or lose in May? If it is a loss, make your answer negative. [2]");
  const a17 = w.ans("Profit in May ($)");
  w.skip();
  w.ask(18,
    "(a) What is the least number of bikes the shop must sell in a month to make a profit?",
    "(b) Explain why your answer to (a) is found by rounding up, and not by rounding to the nearest",
    "     whole number. [3]",
  );
  const a18 = w.ans("(a) Least number");
  const b18 = w.box("(b) Your answer", 3);
  w.skip();
  w.ask(19, "Complete Table 6 with the total revenue, total cost and profit for each number of bikes. [2]");
  const h19 = w.row;
  const QS = [0, 30, 60, 90, 120];
  table(c, `C${h19}`, "Table 6");
  table(c, `C${h19 + 1}`, "Bikes sold"); table(c, `D${h19 + 1}`, "Revenue ($)", "center"); table(c, `E${h19 + 1}`, "Cost ($)", "center"); table(c, `F${h19 + 1}`, "Profit ($)", "center");
  QS.forEach((q, i) => { c[`C${h19 + 2 + i}`] = { v: q, role: "data" }; });
  w.skip(QS.length + 2);
  w.skip();
  w.ask(20, `In a winter month the shop expects to sell only ${winter} bikes. What is the least price per bike it should`, `charge to make sure it does not make a loss selling ${winter} bikes? [2]`);
  const a20 = w.ans("Least price ($)");
  w.skip();
  w.ask(21, "Explain what the slope and the intercept of the total cost line mean for the bike shop. [2]");
  const b21 = w.box("Your answer");
  w.skip();
  // Supply and demand: Table 7 beside Q22
  const { a, b, c: cc, d, pe, qe, P1, P2, S1, S2, D1, D2, X } = MKT;
  const t7 = w.row;
  table(c, `J${t7}`, "Table 7"); table(c, `J${t7 + 1}`, "Price ($)"); table(c, `K${t7 + 1}`, "Supply", "center"); table(c, `L${t7 + 1}`, "Demand", "center");
  c[`J${t7 + 2}`] = { v: P1, role: "data" }; c[`K${t7 + 2}`] = { v: S1, role: "data" }; c[`L${t7 + 2}`] = { v: D1, role: "data" };
  c[`J${t7 + 3}`] = { v: P2, role: "data" }; c[`K${t7 + 3}`] = { v: S2, role: "data" }; c[`L${t7 + 3}`] = { v: D2, role: "data" };
  const [p1, p2, sA, sB, dA, dB] = [`J${t7 + 2}`, `J${t7 + 3}`, `K${t7 + 2}`, `K${t7 + 3}`, `L${t7 + 2}`, `L${t7 + 3}`];
  w.say(
    "Spokes & Co. also sells refurbished bikes. Table 7 shows the monthly supply of refurbished bikes",
    "in the city and the demand for them at two prices. Assume Supply = c + d·P and Demand = a + b·P,",
    "where P is the price in dollars and Supply and Demand are numbers of bikes per month.",
  );
  w.skip();
  w.ask(22, "Find the slope and intercept of the supply and demand lines, then the equilibrium price and", "the number of refurbished bikes sold at that price. [3]");
  const a22 = { d: w.ans("Supply slope d"), c: w.ans("Supply intercept c"), b: w.ans("Demand slope b"), a: w.ans("Demand intercept a"), pe: w.ans("Equilibrium price ($)"), qe: w.ans("Equilibrium quantity") };
  w.skip();
  w.ask(23, `If refurbished bikes sell for $${X}, is there a surplus or a shortage, and of how many bikes? [2]`);
  const a23 = { k: w.ans("Surplus or shortage", "Write Surplus or Shortage"), n: w.ans("How many bikes") };
  w.skip();
  w.ask(24, "Your supply line has a negative intercept. What does it predict at a price of $20, and what does", "that tell you about using the line far from the prices in Table 7? [2]");
  const b24 = w.box("Your answer");

  const least = Math.ceil(qbe), near = Math.round(qbe);
  const prof = (q: number) => q * (P - V) - F;
  const t6: DPart[] = [];
  QS.forEach((q, i) => {
    const r = h19 + 2 + i;
    t6.push(part({ label: `Revenue at ${q} bikes`, cell: `D${r}`, tone: "blue", answer: P * q, tol: 0.005, formula: `=C${r}*$K$5`, explain: `TR = P·Q = ${P} × ${q} = ${P * q}.` }));
    t6.push(part({ label: `Total cost at ${q} bikes`, cell: `E${r}`, tone: "blue", answer: F + V * q, tol: 0.005, formula: `=$${a16.f.replace(/(\d+)/, "$$$1")}+C${r}*$${a16.v.replace(/(\d+)/, "$$$1")}`,
      explain: `TC = F + V·Q = ${F} + ${V} × ${q} = ${F + V * q}.`, traps: [{ value: V * q, why: "Left out the fixed cost F." }] }));
    t6.push(part({ label: `Profit at ${q} bikes`, cell: `F${r}`, tone: "blue", answer: prof(q), tol: 0.005, formula: `=D${r}-E${r}`, explain: `Profit = TR − TC = ${prof(q)}${prof(q) < 0 ? " (a loss)" : ""}.` }));
  });
  const sur = cc + d * X - (a + b * X);

  return {
    tab: "Linear models", title: "Linear models",
    items: [
      { kind: "lead", text: `Spokes & Co. is a bike shop that assembles and sells one commuter bike model for $${P}. In March it sold ${Qa} bikes and its total cost was $${TCa}; in April it sold ${Qb} bikes and its total cost was $${TCb}. Assume total cost is linear in the number of bikes sold: TC = V·Q + F, where Q is the number of bikes sold in a month, V is the variable cost of each bike and F is the shop's fixed cost per month.` },
      { kind: "q", n: 16, text: "Find the variable cost V of each bike and the shop's fixed cost F per month.", points: 2 },
      { kind: "q", n: 17, text: `In May the shop sold ${may} bikes. How much money did it make or lose? If it is a loss, make your answer negative.`, points: 2 },
      { kind: "q", n: 18, text: "(a) What is the least number of bikes the shop must sell in a month to make a profit? (b) Explain why this is found by rounding up, and not by rounding to the nearest whole number.", points: 3 },
      { kind: "q", n: 19, text: "Complete Table 6 with the total revenue, total cost and profit for 0, 30, 60, 90 and 120 bikes.", points: 2 },
      { kind: "q", n: 20, text: `In a winter month the shop expects to sell only ${winter} bikes. What is the least price per bike it should charge to make sure it does not make a loss selling ${winter} bikes?`, points: 2 },
      { kind: "q", n: 21, text: "Explain what the slope and the intercept of the total cost line mean for the bike shop.", points: 2 },
      { kind: "lead", text: `Spokes & Co. also sells refurbished bikes. At a price of $${P1} the monthly supply of refurbished bikes in the city is ${S1} and the demand ${D1}; at $${P2} the supply is ${S2} and the demand ${D2}. Assume Supply = c + d·P and Demand = a + b·P, where P is the price in dollars.` },
      { kind: "q", n: 22, text: "Find the slope and intercept of the supply and demand lines, then the equilibrium price and the number of refurbished bikes sold at that price.", points: 3 },
      { kind: "q", n: 23, text: `If refurbished bikes sell for $${X}, is there a surplus or a shortage, and of how many bikes?`, points: 2 },
      { kind: "q", n: 24, text: "Your supply line has a negative intercept. What does it predict at a price of $20, and what does that tell you about using the line far from the prices given?", points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 24, 10: 11, 11: 11 },
    questions: [
      { n: 16, points: 2, lesson: 8, title: "A cost line from two points", parts: [
        part({ label: "Variable cost V", cell: a16.v, tone: "blue", answer: V, formula: "=(K9-K7)/(K8-K6)", explain: `V is the slope: (${TCb} − ${TCa})/(${Qb} − ${Qa}) = ${V}.`,
          traps: [{ value: TCa / Qa, why: "Divided one month's total cost by its bikes: that mixes in the fixed cost. Use the change between the two months." }, { value: (Qb - Qa) / (TCb - TCa), why: "Slope upside down: change in cost ÷ change in bikes." }] }),
        part({ label: "Fixed cost F", cell: a16.f, tone: "blue", answer: F, formula: `=K7-K6*${a16.v}`, explain: `F is the intercept: TC − V·Q = ${TCa} − ${V} × ${Qa} = ${F}.`,
          traps: [{ value: TCa, why: "That is March's total cost; take off the variable cost of the bikes." }] }),
      ] },
      { n: 17, points: 2, lesson: 8, title: "Profit or loss", parts: [
        part({ label: "Profit in May", cell: a17, tone: "blue", answer: prof(may), formula: `=K10*K5-(${a16.f}+${a16.v}*K10)`,
          explain: `Profit = TR − TC = ${may} × ${P} − (${F} + ${V} × ${may}) = ${prof(may)}: a loss, so negative.`,
          traps: [{ value: -prof(may), why: "Sign flipped: profit is TR − TC, and a loss must be negative." }, { value: may * P - F, why: "Forgot the variable cost of each bike." }, { value: may * (P - V), why: "Forgot the fixed cost." }] }),
      ] },
      { n: 18, points: 3, lesson: 8, title: "Least number to make a profit", parts: [
        part({ label: "(a) Least number", cell: a18, tone: "blue", answer: least, tol: 0, formula: `=ROUNDUP(${a16.f}/(K5-${a16.v}),0)`,
          explain: `Q_BE = F/(P − V) = ${F}/${P - V} = ${r4(qbe)}; a profit needs strictly more, so round up: ${least}.`,
          traps: [{ value: Math.floor(qbe), why: "Rounded down: that many bikes is still a loss." }, { value: Math.ceil(F / P), why: "Divided F by the price instead of the margin P − V." }] }),
        written("(b) Why round up", b18,
          `The breakeven quantity is F/(P − V) = ${r2(qbe)} bikes. Rounding to the nearest whole number gives ${near}, but ${near} bikes is below breakeven and loses $${r2(-prof(near))}. A profit needs strictly more than ${r2(qbe)} bikes, and bikes come in whole numbers, so the least is ${least} (profit $${r2(prof(least))}).`,
          [
            `Breakeven is at ${r2(qbe)} bikes: at breakeven profit is zero, so a profit needs more than that`,
            `Rounding to the nearest gives ${near}, which is below breakeven: a loss of $${r2(-prof(near))}`,
            `Bikes are whole numbers, so round up to ${least}, the first quantity with a profit ($${r2(prof(least))})`,
          ],
          "Lesson 8 notes: \"Answer: 17. Not the answer: 16.7.\" A profit needs strictly more than Q_BE."),
      ] },
      { n: 19, points: 2, lesson: 7, title: "Revenue, cost and profit table", parts: t6 },
      { n: 20, points: 2, lesson: 8, title: "Least price for a given quantity", parts: [
        part({ label: "Least price", cell: a20, tone: "blue", answer: V + F / winter, formula: `=(K11*${a16.v}+${a16.f})/K11`,
          explain: `Break even at Q = ${winter}: P·${winter} = ${V} × ${winter} + ${F}, so P = V + F/${winter} = ${r4(V + F / winter)} (his Spring 2026 Exam 1: =(50*80+15000)/50).`,
          traps: [{ value: F / winter, why: "Forgot the variable cost: the price must cover V for each bike plus its share of F." }, { value: V + F, why: "Spread F over the bikes: divide it by the number sold." }] }),
      ] },
      { n: 21, points: 2, lesson: 7, title: "Slope and intercept in context", parts: [
        written("Slope and intercept of TC", b21,
          `The slope is the variable cost V = $${V}: each extra bike the shop sells adds $${V} to its total cost (parts and assembly). The intercept is the fixed cost F = $${F}: the cost the shop pays each month even if it sells no bikes, such as rent and wages.`,
          [
            `Slope = variable cost V = $${V}: each additional bike adds $${V} to total cost`,
            `Intercept = fixed cost F = $${F}: the monthly cost at Q = 0, paid whatever the sales (e.g. rent, salaries)`,
          ],
          "Lesson 7–8: on TC = V·Q + F the slope is V and the intercept is F."),
      ] },
      { n: 22, points: 3, lesson: 8, title: "Supply, demand and equilibrium", parts: [
        part({ label: "Supply slope d", cell: a22.d, tone: "blue", answer: d, formula: `=(${sB}-${sA})/(${p2}-${p1})`, explain: `(${S2} − ${S1})/(${P2} − ${P1}) = ${d}: supply rises with price.`,
          traps: [{ value: 1 / d, why: "Slope upside down: change in quantity ÷ change in price." }] }),
        part({ label: "Supply intercept c", cell: a22.c, tone: "blue", answer: cc, formula: `=${sA}-${a22.d}*${p1}`, explain: `c = S₁ − d·P₁ = ${S1} − ${d} × ${P1} = ${cc}.`,
          traps: [{ value: S1, why: "That is the supply at the first price, not at P = 0." }] }),
        part({ label: "Demand slope b", cell: a22.b, tone: "blue", answer: b, formula: `=(${dB}-${dA})/(${p2}-${p1})`, explain: `(${D2} − ${D1})/(${P2} − ${P1}) = ${b}: demand falls as price rises.`,
          traps: [{ value: -b, why: "Lost the minus sign: demand slopes down." }] }),
        part({ label: "Demand intercept a", cell: a22.a, tone: "blue", answer: a, formula: `=${dA}-${a22.b}*${p1}`, explain: `a = D₁ − b·P₁ = ${D1} − (${b}) × ${P1} = ${a}.`,
          traps: [{ value: D1 + b * P1, why: "Sign slip: a = D₁ − b·P₁, and b is negative." }] }),
        part({ label: "Equilibrium price", cell: a22.pe, tone: "blue", answer: pe, formula: `=(${a22.a}-${a22.c})/(${a22.d}-${a22.b})`,
          explain: `Supply = demand: c + d·P = a + b·P, so P_E = (a − c)/(d − b) = ${r4(pe)}.`,
          traps: [{ value: (a - cc) / (d + b), why: "Sign slip: it is d − b, and b is negative." }, { value: (a + cc) / (d - b), why: "It is a − c on top." }] }),
        part({ label: "Equilibrium quantity", cell: a22.qe, tone: "blue", answer: qe, formula: `=${a22.c}+${a22.d}*${a22.pe}`, explain: `Put P_E into either line: ${cc} + ${d} × ${r4(pe)} = ${r4(qe)} bikes.`,
          traps: [{ value: a, why: "That is the demand at P = 0; use P_E." }] }),
      ] },
      { n: 23, points: 2, lesson: 8, title: "Surplus or shortage", parts: [
        { label: "Surplus or shortage", cell: a23.k, tone: "pink", options: ["Surplus", "Shortage"], answer: sur > 0 ? "Surplus" : "Shortage", formula: sur > 0 ? "\"Surplus\"" : "\"Shortage\"",
          explain: `$${X} is above the equilibrium price $${r2(pe)}: supply ${cc + d * X} is greater than demand ${a + b * X}, a surplus.` },
        part({ label: "How many bikes", cell: a23.n, tone: "blue", answer: sur, formula: `=(${a22.c}+${a22.d}*${X})-(${a22.a}+${a22.b}*${X})`,
          explain: `Supply − demand at $${X} = ${cc + d * X} − ${a + b * X} = ${sur} bikes.`,
          traps: [{ value: -sur, why: "Subtracted the wrong way: a surplus is supply minus demand." }, { value: cc + d * X, why: "That is the supply alone; subtract the demand." }] }),
      ] },
      { n: 24, points: 2, lesson: 8, title: "Where a linear model makes sense", parts: [
        written("Negative supply at $20", b24,
          `At $20 the supply line gives ${cc} + ${d} × 20 = ${cc + 20 * d} bikes, a negative number, which is impossible. In reality nobody supplies refurbished bikes at such a low price (supply would be 0 below about $${r2(-cc / d)}). The straight line only fits near the prices in Table 7 ($${P1} to $${P2}); using it far outside that range gives nonsense.`,
          [
            `The line predicts ${cc} + ${d} × 20 = ${cc + 20 * d}: a negative supply, which is impossible`,
            `Supply would really be 0 at low prices (the line hits 0 at about $${r2(-cc / d)})`,
            `A linear model is only reliable near the data it was built from ($${P1} to $${P2}); don't extrapolate far outside it`,
          ],
          "Linear models describe the data near where they were measured; the intercept here is outside the range of sensible prices."),
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Probability [15]  (Lessons 8–10: empirical probability, and / or / given, independence)
// =====================================================================================================
const s4: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const rows = FEST;
  const K = `$K$${C0}:$K$${C9}`, L = `$L$${C0}:$L$${C9}`, M = `$M$${C0}:$M$${C9}`;
  table(c, "J3", "Table 8"); table(c, "J4", "Festival-goer"); table(c, "K4", "Ticket"); table(c, "L4", "Age", "center"); table(c, "M4", "First purchase");
  col(c, "J", C0, rows.map((_, i) => i + 1)); col(c, "K", C0, rows.map((r) => TIX[r.t]), "left"); col(c, "L", C0, rows.map((r) => r.age)); col(c, "M", C0, rows.map((r) => VEND[r.v]), "left");

  const cnt = (f: (r: Goer) => boolean) => rows.filter(f).length;
  const nV = cnt((r) => r.t === 1), nB = cnt((r) => r.v === 1), nVB = cnt((r) => r.t === 1 && r.v === 1);
  const nU = cnt((r) => r.age < 21), nUM = cnt((r) => r.age < 21 && r.v === 2);
  const nO = N4 - nU, nOFM = cnt((r) => r.age >= 21 && r.v !== 1);
  const nM = cnt((r) => r.v === 2);

  w.say(
    "Table 8 shows a sample of 80 festival-goers at the Riverside Sound music festival: their ticket",
    "(General or VIP), their age, and the vendor where they made their first purchase (a Food truck,",
    "the Bar or the Merch stand). Festival-goers under 21 cannot buy from the Bar.",
  );
  w.skip();
  w.ask(25, "Complete Table 9 with the number of festival-goers of each ticket type whose first purchase", "was at each vendor. [3]");
  const h25 = w.row;
  table(c, `C${h25}`, "Table 9");
  table(c, `C${h25 + 1}`, "Ticket"); VEND.forEach((v, j) => table(c, `${"DEF"[j]}${h25 + 1}`, v, "center"));
  TIX.forEach((t, i) => label(c, `C${h25 + 2 + i}`, t));
  w.skip(4);
  w.skip();
  w.ask(26,
    "In Questions 26 to 28 use the empirical probabilities implied by the sample. Below, VIP means",
    "\"has a VIP ticket\", and Food truck, Bar and Merch mean \"made their first purchase there\".",
    "What is the probability that a festival-goer…",
    "(a) has a VIP ticket?",
    "(b) made their first purchase at the Bar?",
    "(c) has a VIP ticket and made their first purchase at the Bar?",
    "(d) made their first purchase at the Bar, given that they have a VIP ticket?",
    "(e) made their first purchase at the Merch stand, given that they are under 21?",
    "(f) made their first purchase at a Food truck or the Merch stand, given that they are 21 or",
    "     over? [6]",
  );
  const a26 = ["a", "b", "c", "d", "e", "f"].map((k) => w.ans(`(${k}) Probability`));
  w.skip();
  w.ask(27, "Are the events \"has a VIP ticket\" and \"first purchase at the Bar\" independent? Use your answers", "to Question 26 to justify your answer. [2]");
  const b27 = w.box("Your answer");
  w.skip();
  w.ask(28,
    "(a) What is the probability that a festival-goer has a VIP ticket or made their first purchase",
    "     at the Bar (or both)?",
    "(b) Explain why Pr(Bar or Merch) = Pr(Bar) + Pr(Merch) for these festival-goers, but",
    "     Pr(VIP or Bar) is not equal to Pr(VIP) + Pr(Bar). [3]",
  );
  const a28 = w.ans("(a) Pr(VIP or Bar)");
  const b28 = w.box("(b) Your answer", 3);
  w.skip();
  w.ask(29,
    "The probabilities in Question 26 are examples of which kind of probability? [1]",
    "A.   A priori: found by a logical argument, without an experiment",
    "B.   Empirical: found by counting how often it happens in a sample",
    "C.   Subjective: an expert's judgement",
    "D.   None of these",
  );
  const a29 = w.ans("Answer", "Write A, B, C or D");

  const t9: DPart[] = [];
  TIX.forEach((t, i) => VEND.forEach((v, j) => {
    const r = h25 + 2 + i, L2 = "DEF"[j];
    const n = cnt((x) => x.t === i && x.v === j);
    t9.push(part({ label: `${t}, ${v}`, cell: `${L2}${r}`, tone: "blue", answer: n, tol: 0, formula: `=COUNTIFS(${K},$C${r},${M},${L2}$${h25 + 1})`,
      explain: i === 0 && j === 0 ? `=COUNTIFS(ticket range,$C${r},vendor range,D$${h25 + 1}) filled across and down: ${n}.` : `${n} festival-goers with a ${t} ticket started at the ${v}.` }));
  }));
  const P = (x: number) => x;
  const pV = nV / N4, pB = nB / N4, pVB = nVB / N4, pBgV = nVB / nV;

  return {
    tab: "Probability", title: "Probability",
    items: [
      { kind: "lead", text: "Table 8 shows a sample of 80 festival-goers at the Riverside Sound music festival: their ticket (General or VIP), their age, and the vendor where they made their first purchase (a Food truck, the Bar or the Merch stand). Festival-goers under 21 cannot buy from the Bar." },
      { kind: "q", n: 25, text: "Complete Table 9 with the number of festival-goers of each ticket type whose first purchase was at each vendor.", points: 3 },
      { kind: "q", n: 26, text: "In Questions 26 to 28, VIP means \"has a VIP ticket\", and Food truck, Bar and Merch mean \"made their first purchase there\". Using the empirical probabilities implied by the sample, what is the probability that a festival-goer (a) has a VIP ticket; (b) made their first purchase at the Bar; (c) has a VIP ticket and made their first purchase at the Bar; (d) made their first purchase at the Bar, given that they have a VIP ticket; (e) made their first purchase at the Merch stand, given that they are under 21; (f) made their first purchase at a Food truck or the Merch stand, given that they are 21 or over?", points: 6 },
      { kind: "q", n: 27, text: "Are the events \"has a VIP ticket\" and \"first purchase at the Bar\" independent? Use your answers to Question 26 to justify your answer.", points: 2 },
      { kind: "q", n: 28, text: "(a) What is the probability that a festival-goer has a VIP ticket or made their first purchase at the Bar? (b) Explain why Pr(Bar or Merch) = Pr(Bar) + Pr(Merch), but Pr(VIP or Bar) is not Pr(VIP) + Pr(Bar).", points: 3 },
      { kind: "q", n: 29, text: "The probabilities in Question 26 are examples of which kind of probability? A. A priori. B. Empirical. C. Subjective. D. None of these.", points: 1 },
    ],
    cells: c, widths: { ...BASE, 9: 13, 10: 10, 11: 7, 12: 15 },
    questions: [
      { n: 25, points: 3, lesson: 8, title: "A table of counts with COUNTIFS", parts: t9 },
      { n: 26, points: 6, lesson: 8, title: "Empirical probabilities: and, given, or", parts: [
        part({ label: "(a) Pr(VIP)", cell: a26[0], tone: "blue", format: "prob", answer: P(pV), formula: `=COUNTIF(${K},"VIP")/COUNTA(${K})`, explain: `${nV} VIP tickets out of ${N4}: ${r4(pV)}.` }),
        part({ label: "(b) Pr(Bar)", cell: a26[1], tone: "blue", format: "prob", answer: pB, formula: `=COUNTIF(${M},"Bar")/COUNTA(${M})`, explain: `${nB} of the ${N4} started at the Bar: ${r4(pB)}.` }),
        part({ label: "(c) Pr(VIP and Bar)", cell: a26[2], tone: "blue", format: "prob", answer: pVB, formula: `=COUNTIFS(${K},"VIP",${M},"Bar")/COUNTA(${K})`,
          explain: `"And" means both at once: ${nVB} of the ${N4}: ${r4(pVB)}.`,
          traps: [{ value: pBgV, why: "That is Pr(Bar given VIP); \"and\" divides by the whole sample." }, { value: pV * pB, why: "Pr(VIP)·Pr(Bar) is only Pr(VIP and Bar) for independent events: count the overlap." }] }),
        part({ label: "(d) Pr(Bar given VIP)", cell: a26[3], tone: "blue", format: "prob", answer: pBgV, formula: `=COUNTIFS(${K},"VIP",${M},"Bar")/COUNTIF(${K},"VIP")`,
          explain: `Given VIP: the universe is the ${nV} VIPs, of whom ${nVB} started at the Bar: ${r4(pBgV)}.`,
          traps: [{ value: pVB, why: "Divided by everyone: that is Pr(VIP and Bar)." }, { value: nVB / nB, why: "That is Pr(VIP given Bar): divide by the number of VIPs." }] }),
        part({ label: "(e) Pr(Merch given under 21)", cell: a26[4], tone: "blue", format: "prob", answer: nUM / nU, formula: `=COUNTIFS(${M},"Merch",${L},"<21")/COUNTIF(${L},"<21")`,
          explain: `${nU} festival-goers are under 21 and ${nUM} of them started at the Merch stand: ${r4(nUM / nU)}.`,
          traps: [{ value: nUM / N4, why: "Divided by everyone; divide by the number under 21." }, { value: cnt((r) => r.age <= 21 && r.v === 2) / cnt((r) => r.age <= 21), why: "Used ≤ 21: under 21 is < 21." }] }),
        part({ label: "(f) Pr(Food truck or Merch given 21 or over)", cell: a26[5], tone: "blue", format: "prob", answer: nOFM / nO,
          formula: `=(COUNTIFS(${M},"Food truck",${L},">=21")+COUNTIFS(${M},"Merch",${L},">=21"))/COUNTIF(${L},">=21")`,
          explain: `Universe: the ${nO} aged 21 or over; ${nOFM} of them started at a Food truck or the Merch stand (no one is both): ${r4(nOFM / nO)}.`,
          traps: [{ value: nOFM / N4, why: "Divided by everyone; the question is given 21 or over." }, { value: cnt((r) => r.v !== 1) / N4, why: "Ignored the age condition." }] }),
      ] },
      { n: 27, points: 2, lesson: 10, title: "Independent events", parts: [
        written("Independent?", b27,
          `No. If they were independent, knowing a festival-goer has a VIP ticket would not change the chance they start at the Bar: Pr(Bar given VIP) would equal Pr(Bar). Here Pr(Bar given VIP) = ${r2(pBgV)} but Pr(Bar) = ${r2(pB)}, so VIPs are much more likely to start at the Bar. Equivalently Pr(VIP and Bar) = ${r4(pVB)} is not Pr(VIP)·Pr(Bar) = ${r4(pV * pB)}.`,
          [
            "Independent means Pr(Bar given VIP) = Pr(Bar) (or Pr(VIP and Bar) = Pr(VIP)·Pr(Bar))",
            `Pr(Bar given VIP) = ${r2(pBgV)} ≠ Pr(Bar) = ${r2(pB)} (or ${r4(pVB)} ≠ ${r4(pV * pB)})`,
            "So they are not independent: having a VIP ticket makes a first purchase at the Bar more likely",
          ],
          "Lesson 10: A and B are independent if Pr(A given B) = Pr(A); equivalently Pr(A and B) = Pr(A)Pr(B)."),
      ] },
      { n: 28, points: 3, lesson: 9, title: "\"Or\", and mutually exclusive events", parts: [
        part({ label: "(a) Pr(VIP or Bar)", cell: a28, tone: "blue", format: "prob", answer: (nV + nB - nVB) / N4, formula: `=${a26[0]}+${a26[1]}-${a26[2]}`,
          explain: `Pr(VIP) + Pr(Bar) − Pr(VIP and Bar) = (${nV} + ${nB} − ${nVB})/${N4} = ${r4((nV + nB - nVB) / N4)}.`,
          traps: [{ value: (nV + nB) / N4, why: "Counted the VIPs who started at the Bar twice: subtract Pr(VIP and Bar)." }] }),
        written("(b) Why add in one case and not the other", b28,
          `Each festival-goer has only one first purchase, so no one is in both Bar and Merch: they are mutually exclusive, Pr(Bar and Merch) = 0, and the probabilities add (${r4(pB)} + ${r4(nM / N4)}). But ${nVB} festival-goers are both VIP and Bar, so adding Pr(VIP) + Pr(Bar) counts them twice; you must subtract Pr(VIP and Bar) = ${r4(pVB)}.`,
          [
            "Bar and Merch are mutually exclusive (one first purchase each): Pr(Bar and Merch) = 0, so the probabilities add",
            `VIP and Bar overlap: ${nVB} festival-goers are both, so adding counts them twice`,
            "In general Pr(A or B) = Pr(A) + Pr(B) − Pr(A and B)",
          ],
          "Lesson 9: \"or\" counts each outcome once: add, then subtract the overlap; mutually exclusive events have no overlap."),
      ] },
      { n: 29, points: 1, lesson: 8, title: "Kinds of probability", parts: [
        { label: "Which kind of probability", cell: a29, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: "They come from counting how often something happens in a sample: empirical probability. A priori uses a logical argument (a die lands on 6 with probability 1/6); subjective is an expert's judgement." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 5. Random variables [19]  (Lessons 9–10: discrete E[X], Var[X]; uniform; normal)
// =====================================================================================================
const s5: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const p = TOK_P, x = TOK_X, k = x.length;
  const T0 = 5, T9 = T0 + k - 1;
  table(c, "J3", "Table 10"); table(c, "J4", "Tokens x", "center"); table(c, "K4", "Pr(X = x)", "center"); table(c, "L4", "(x − E[X])²", "center");
  x.forEach((v, i) => { c[`J${T0 + i}`] = { v, role: "data" }; if (i < k - 1) c[`K${T0 + i}`] = { v: p[i], role: "data" }; });
  const E = sum(x.map((v, i) => v * p[i])), Var = sum(x.map((v, i) => (v - E) ** 2 * p[i])), SD = Math.sqrt(Var);
  const { ua, ub, ucut, mu, sd, xa, xb, xc1, xc2, xz, simDelta } = NUMS;
  const sim = round(E + simDelta, 3);

  w.say(
    "At the festival's Bar, drinks are paid for with tokens. The number of tokens X that a festival-goer",
    "buys in one visit to the Bar is a random variable with the probability distribution in Table 10.",
    "One probability is missing.",
  );
  w.skip();
  w.ask(30, "Complete Table 10 (the missing probability and the (x − E[X])² column), and find the", "expectation, variance and standard deviation of X. [4]");
  const a30 = { e: w.ans("E[X]"), v: w.ans("Var[X]"), s: w.ans("Standard deviation") };
  w.skip();
  w.ask(31,
    `Each token costs $${TOKEN_PRICE}. (a) What is the expected amount a festival-goer spends on tokens per visit?`,
    `(b) The Bar expects ${VISITS.toLocaleString("en-US")} visits over the weekend. What token revenue should it expect? [2]`,
  );
  const a31 = { a: w.ans("(a) Per visit ($)"), b: w.ans("(b) Weekend ($)") };
  w.skip();
  w.ask(32,
    "The Bar's manager uses the Data Analysis Toolpak's Random Number Generation tool to simulate",
    `1,000 visits from Table 10 and gets an average of ${sim} tokens. Must this equal your E[X]?`,
    "Explain your answer. [2]",
  );
  const b32 = w.box("Your answer");
  w.skip();
  // Table 11 beside Q33
  const t11 = w.row;
  table(c, `J${t11}`, "Table 11"); table(c, `J${t11 + 1}`, "Given"); table(c, `K${t11 + 1}`, "Value", "center");
  label(c, `J${t11 + 2}`, "Lowest wait a (min)"); c[`K${t11 + 2}`] = { v: ua, role: "data" };
  label(c, `J${t11 + 3}`, "Highest wait b (min)"); c[`K${t11 + 3}`] = { v: ub, role: "data" };
  const UA = `K${t11 + 2}`, UB = `K${t11 + 3}`;
  w.ask(33,
    `The time W, in minutes, that a festival-goer waits at a food truck is uniformly distributed between`,
    `a = ${ua} and b = ${ub} minutes (Table 11).`,
    "(a) What is the height of the density p(x) of W between a and b?",
    `(b) What is the probability that a festival-goer waits more than ${ucut} minutes?`,
    `(c) What is the probability that a festival-goer waits exactly ${ucut} minutes? Explain. [3]`,
  );
  const a33 = { h: w.ans("(a) Height of p(x)"), p: w.ans(`(b) Pr(W > ${ucut})`) };
  const b33 = w.box("(c) Your answer", 3);
  w.skip();
  // Table 12 beside Q34
  const t12 = w.row;
  table(c, `J${t12}`, "Table 12"); table(c, `J${t12 + 1}`, "Given"); table(c, `K${t12 + 1}`, "Value", "center");
  label(c, `J${t12 + 2}`, "Mean μ ($)"); c[`K${t12 + 2}`] = { v: mu, role: "data" };
  label(c, `J${t12 + 3}`, "Std deviation σ ($)"); c[`K${t12 + 3}`] = { v: sd, role: "data" };
  const MU = `$K$${t12 + 2}`, SG = `$K$${t12 + 3}`;
  w.say(
    "The total Y, in dollars, that a festival-goer spends at the vendors over the weekend is normally",
    `distributed with mean μ = $${mu} and standard deviation σ = $${sd} (Table 12).`,
  );
  w.skip();
  w.ask(34,
    `(a) What is the probability that a festival-goer spends less than $${xa}?`,
    `(b) What is the probability that a festival-goer spends more than $${xb}?`,
    `(c) What is the probability that a festival-goer spends between $${xc1} and $${xc2}?`,
    "(d) How much must a festival-goer spend to be in the top 10% of spenders?",
    `(e) What is the Z-score of a festival-goer who spends $${xz}? [5]`,
  );
  const a34 = { a: w.ans(`(a) Pr(Y < ${xa})`), b: w.ans(`(b) Pr(Y > ${xb})`), c: w.ans(`(c) Pr(${xc1} < Y < ${xc2})`), d: w.ans("(d) Top 10% from ($)"), e: w.ans("(e) Z-score") };
  w.skip();
  w.ask(35, `Three festival-goers are chosen at random, independently. What is the probability that all three`, `spend at least $${xa}? [1]`);
  const a35 = w.ans("Probability");
  w.skip();
  w.ask(36,
    `A sponsor says: "About 95% of festival-goers spend between $${mu - 2 * sd} and $${mu + 2 * sd} at the vendors."`,
    "Is the sponsor right? Explain using the normal distribution. [2]",
  );
  const b36 = w.box("Your answer");

  const Fa = nd(xa, mu, sd), Fb = nd(xb, mu, sd), Fc = nd(xc2, mu, sd) - nd(xc1, mu, sd), top = ninv(0.9, mu, sd), z = (xz - mu) / sd;
  const within2 = nd(mu + 2 * sd, mu, sd) - nd(mu - 2 * sd, mu, sd);
  const h = 1 / (ub - ua);
  const tParts: DPart[] = [
    part({ label: "Pr(X = 5) (missing)", cell: `K${T9}`, tone: "blue", format: "prob", answer: 1 - sum(p.slice(0, k - 1)), tol: 1e-6, formula: `=1-SUM(K${T0}:K${T9 - 1})`,
      explain: `All probabilities must add to 1: 1 − ${r4(sum(p.slice(0, k - 1)))} = ${r4(p[k - 1])}.`,
      traps: [{ value: sum(p.slice(0, k - 1)), why: "That is the sum of the others; subtract it from 1." }] }),
    ...x.map((v, i) => part({ label: `(x − E[X])² for x = ${v}`, cell: `L${T0 + i}`, tone: "blue", answer: (v - E) ** 2, tol: 1e-4, formula: `=(J${T0 + i}-$${a30.e.replace(/(\d+)/, "$$$1")})^2`,
      explain: i === 0 ? `=(J${T0}-$D$${a30.e.slice(1)})^2 filled down: the $ keeps E[X] fixed. For x = 0: ${r4((v - E) ** 2)}.` : `(${v} − ${r4(E)})² = ${r4((v - E) ** 2)}.` })),
  ];

  return {
    tab: "Random variables", title: "Random variables",
    items: [
      { kind: "lead", text: "At the festival's Bar, drinks are paid for with tokens. The number of tokens X that a festival-goer buys in one visit to the Bar is a random variable with the probability distribution in Table 10. One probability is missing." },
      { kind: "q", n: 30, text: "Complete Table 10 (the missing probability and the (x − E[X])² column), and find the expectation, variance and standard deviation of X.", points: 4 },
      { kind: "q", n: 31, text: `Each token costs $${TOKEN_PRICE}. (a) What is the expected amount a festival-goer spends on tokens per visit? (b) The Bar expects ${VISITS.toLocaleString("en-US")} visits over the weekend. What token revenue should it expect?`, points: 2 },
      { kind: "q", n: 32, text: `The Bar's manager uses the Data Analysis Toolpak's Random Number Generation tool to simulate 1,000 visits from Table 10 and gets an average of ${sim} tokens. Must this equal your E[X]? Explain.`, points: 2 },
      { kind: "q", n: 33, text: `The time W, in minutes, that a festival-goer waits at a food truck is uniformly distributed between a = ${ua} and b = ${ub} minutes. (a) What is the height of the density p(x) of W between a and b? (b) What is the probability of waiting more than ${ucut} minutes? (c) What is the probability of waiting exactly ${ucut} minutes? Explain.`, points: 3 },
      { kind: "lead", text: `The total Y, in dollars, that a festival-goer spends at the vendors over the weekend is normally distributed with mean μ = $${mu} and standard deviation σ = $${sd}.` },
      { kind: "q", n: 34, text: `(a) What is the probability that a festival-goer spends less than $${xa}? (b) More than $${xb}? (c) Between $${xc1} and $${xc2}? (d) How much must a festival-goer spend to be in the top 10%? (e) What is the Z-score of a festival-goer who spends $${xz}?`, points: 5 },
      { kind: "q", n: 35, text: `Three festival-goers are chosen at random, independently. What is the probability that all three spend at least $${xa}?`, points: 1 },
      { kind: "q", n: 36, text: `A sponsor says: "About 95% of festival-goers spend between $${mu - 2 * sd} and $${mu + 2 * sd} at the vendors." Is the sponsor right? Explain using the normal distribution.`, points: 2 },
    ],
    cells: c, widths: { ...BASE, 9: 20, 10: 11, 11: 13 },
    questions: [
      { n: 30, points: 4, lesson: 9, title: "Expectation and variance of a discrete random variable", parts: [
        ...tParts,
        part({ label: "E[X]", cell: a30.e, tone: "blue", answer: E, tol: 1e-4, formula: `=SUMPRODUCT(J${T0}:J${T9},K${T0}:K${T9})`, explain: `E[X] = Σ x·Pr(X = x) = SUMPRODUCT(values, probabilities) = ${r4(E)}.`,
          traps: [{ value: mean(x), why: "AVERAGE of the values ignores the probabilities." }] }),
        part({ label: "Var[X]", cell: a30.v, tone: "blue", answer: Var, tol: 1e-4, formula: `=SUMPRODUCT(K${T0}:K${T9},L${T0}:L${T9})`, explain: `Var[X] = Σ (x − E[X])²·Pr(X = x) = ${r4(Var)}.`,
          traps: [{ value: varS(x), why: "VAR.S of the x column treats the values as a sample; weight by the probabilities." }, { value: sum(x.map((v) => (v - E) ** 2)), why: "Forgot to multiply by the probabilities." }] }),
        part({ label: "Standard deviation", cell: a30.s, tone: "blue", answer: SD, tol: 1e-4, formula: `=SQRT(${a30.v})`, explain: `√Var[X] = ${r4(SD)}.`,
          traps: [{ value: Var, why: "That is the variance; take the square root." }] }),
      ] },
      { n: 31, points: 2, lesson: 9, title: "Expected revenue", parts: [
        part({ label: "(a) Expected spend per visit", cell: a31.a, tone: "blue", answer: TOKEN_PRICE * E, formula: `=${TOKEN_PRICE}*${a30.e}`, explain: `$${TOKEN_PRICE} × E[X] = ${r4(TOKEN_PRICE * E)}.` }),
        part({ label: "(b) Expected weekend revenue", cell: a31.b, tone: "blue", answer: VISITS * TOKEN_PRICE * E, formula: `=${VISITS}*${a31.a}`, explain: `${VISITS} visits × $${r4(TOKEN_PRICE * E)} = ${r2(VISITS * TOKEN_PRICE * E)}.`,
          traps: [{ value: VISITS * E, why: "That is the expected number of tokens; multiply by the $" + TOKEN_PRICE + " price." }] }),
      ] },
      { n: 32, points: 2, lesson: 10, title: "A simulation's sample mean against E[X]", parts: [
        written("Must the simulated mean equal E[X]?", b32,
          `No. E[X] = ${r4(E)} is the long-run average number of tokens, worked out from the probabilities. The simulation's ${sim} is a sample mean from 1,000 random visits, so it varies from one simulation to the next; it is close to E[X] but need not equal it, and with more simulated visits it would tend to get closer.`,
          [
            `No: E[X] = ${r4(E)} is fixed by the probabilities (the long-run average)`,
            `${sim} is a sample mean of 1,000 random draws: it changes each time you simulate`,
            "It should be close to E[X], and closer for larger simulations, but not exactly equal",
          ],
          "Lesson 10: his 1000 dice rolls gave a sample mean of 3.535 against E[X] = 3.5: close but not equal."),
      ] },
      { n: 33, points: 3, lesson: 10, title: "A uniform continuous random variable", parts: [
        part({ label: "(a) Height of p(x)", cell: a33.h, tone: "blue", answer: h, tol: 1e-6, formula: `=1/(${UB}-${UA})`, explain: `Total area 1: a rectangle of width ${ub} − ${ua} = ${ub - ua} has height 1/${ub - ua} = ${r4(h)}.`,
          traps: [{ value: 1 / ub, why: "The width of the rectangle is b − a, not b." }] }),
        part({ label: `(b) Pr(W > ${ucut})`, cell: a33.p, tone: "blue", format: "prob", answer: (ub - ucut) * h, formula: `=(${UB}-${ucut})*${a33.h}`,
          explain: `Area of the rectangle from ${ucut} to ${ub}: (${ub} − ${ucut}) × ${r4(h)} = ${r4((ub - ucut) * h)}.`,
          traps: [{ value: (ucut - ua) * h, why: "That is Pr(W < " + ucut + "); \"more than\" is the area to the right." }] }),
        written(`(c) Pr(W = ${ucut})`, b33,
          `Zero. W is continuous, so probabilities are areas under p(x); the area above a single point is a line with width 0, so Pr(W = ${ucut}) = 0, even though a wait of ${ucut} minutes is possible. Only intervals, like more than ${ucut} minutes, have positive probability.`,
          [
            `Pr(W = ${ucut}) = 0`,
            "For a continuous random variable a probability is an area under the density; a single value has width 0, so area 0",
            "It is still possible, it just has probability 0; only intervals have positive probability",
          ],
          "Lesson 10: the arrow on the 100 cm stick: Pr(X = 50cm) = 0 but still technically possible."),
      ] },
      { n: 34, points: 5, lesson: 10, title: "Normal probabilities and values", parts: [
        part({ label: `(a) Pr(Y < ${xa})`, cell: a34.a, tone: "blue", format: "prob", answer: Fa, formula: `=NORM.DIST(${xa},${MU},${SG},TRUE)`, explain: `NORM.DIST(${xa}, ${mu}, ${sd}, TRUE) = ${r4(Fa)}.`,
          traps: [{ value: 1 - Fa, why: "That is Pr(Y > " + xa + "); \"less than\" is NORM.DIST itself." }] }),
        part({ label: `(b) Pr(Y > ${xb})`, cell: a34.b, tone: "blue", format: "prob", answer: 1 - Fb, formula: `=1-NORM.DIST(${xb},${MU},${SG},TRUE)`, explain: `Right tail: 1 − NORM.DIST(${xb}, ${mu}, ${sd}, TRUE) = ${r4(1 - Fb)}.`,
          traps: [{ value: Fb, why: "Forgot the 1 −: NORM.DIST alone is Pr(Y < " + xb + ")." }] }),
        part({ label: `(c) Pr(${xc1} < Y < ${xc2})`, cell: a34.c, tone: "blue", format: "prob", answer: Fc, formula: `=NORM.DIST(${xc2},${MU},${SG},TRUE)-NORM.DIST(${xc1},${MU},${SG},TRUE)`,
          explain: `Area below ${xc2} minus area below ${xc1}: ${r4(Fc)}.`,
          traps: [{ value: nd(xc2, mu, sd), why: "Only found Pr(Y < " + xc2 + "); subtract Pr(Y < " + xc1 + ")." }] }),
        part({ label: "(d) Top 10% starts at", cell: a34.d, tone: "blue", answer: top, formula: `=NORM.INV(0.9,${MU},${SG})`, explain: `The top 10% starts where 90% are below: NORM.INV(0.9, ${mu}, ${sd}) = ${r4(top)}.`,
          traps: [{ value: ninv(0.1, mu, sd), why: "NORM.INV(0.1, …) is the bottom 10%; the top 10% needs 0.9." }] }),
        part({ label: `(e) Z-score of ${xz}`, cell: a34.e, tone: "blue", answer: z, tol: 1e-6, formula: `=(${xz}-${MU})/${SG}`, explain: `Z = (y − μ)/σ = (${xz} − ${mu})/${sd} = ${r4(z)}: ${r4(Math.abs(z))} standard deviations below the mean.`,
          traps: [{ value: -z, why: "Subtracted the wrong way round: Z = (y − μ)/σ." }, { value: (xz - mu) / (sd * sd), why: "Divided by the variance; divide by σ." }] }),
      ] },
      { n: 35, points: 1, lesson: 10, title: "Independent events: multiply", parts: [
        part({ label: "Pr(all three at least)", cell: a35, tone: "blue", format: "prob", answer: (1 - Fa) ** 3, formula: `=(1-${a34.a})^3`,
          explain: `Each spends at least $${xa} with probability 1 − ${r4(Fa)} = ${r4(1 - Fa)}; independent, so multiply: ${r4(1 - Fa)}³ = ${r4((1 - Fa) ** 3)}.`,
          traps: [{ value: Fa ** 3, why: "That is the chance all three spend LESS than $" + xa + "." }, { value: 1 - Fa ** 3, why: "That is the chance not all three spend less: cube Pr(Y ≥ " + xa + ") instead." }, { value: 3 * (1 - Fa), why: "Independent events multiply, they don't add." }] }),
      ] },
      { n: 36, points: 2, lesson: 10, title: "The empirical rule", parts: [
        written("Is the sponsor right?", b36,
          `Yes. $${mu - 2 * sd} and $${mu + 2 * sd} are the mean ${mu} minus and plus 2 standard deviations (2 × ${sd} = ${2 * sd}). For a normal distribution about 95% of values lie within 2 standard deviations of the mean (the empirical rule); exactly, NORM.DIST(${mu + 2 * sd},${mu},${sd},TRUE) − NORM.DIST(${mu - 2 * sd},${mu},${sd},TRUE) = ${pct(within2)}.`,
          [
            `$${mu - 2 * sd} to $${mu + 2 * sd} is μ ± 2σ = ${mu} ± 2 × ${sd}`,
            "Empirical rule: about 95% of a normal distribution lies within 2 standard deviations of the mean",
            `Exact check with NORM.DIST: ${pct(within2)}, so the sponsor is right`,
          ],
          "The empirical rule: about 68%, 95% and 99.7% within 1, 2 and 3 standard deviations."),
      ] },
    ],
  };
})();

export const GEN_0110: DPaper = {
  id: "dx:gen0110",
  title: "Practice exam: Lessons 1–10",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 1–10 (AQM Prep)",
  file: "AQM-Practice-exam-L01-10",
  minutes: 120,
  inSheet: true,
  instructions: [
    "This exam is 120 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Charts should have a title and axis titles with units.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [s1, s2, s3, s4, s5],
};
