// Practice exam on Lessons 1–5 (60 minutes, 45 points), in the in-worksheet format of the pilot (gen1618.ts).
// There was no Lesson 5, so it covers Lessons 1–4, laid out like his Exam 1 (S26: "Quick questions", "Charts",
// "Excel skills"; F25 Part 1 percentage change and shares; F26 Table 4 of descriptive measures).
//   Quick questions [6]         1 types of the survey's variables (L1)  2 is a member ID numeric? (L1, written)
//                               3 statistic or parameter (L4, multiple choice)  4 percentage between two
//                               percentiles (L4)  5 must the median of whole numbers be whole? (L4, written)
//   Excel skills [15]           6 Profit column, filled down (L2)  7 COUNTIF / COUNTIFS (L2)  8 SUMIF, AVERAGEIF,
//                               AVERAGEIFS (L2)  9 Price band column with VLOOKUP, approximate match (L2)
//                               10 COUNTIF on the band column (L2)  11 why $ on the lookup table (L2, written)
//                               12 Z-score of the dearest listing, IF outlier, what it means (L4 + L2, written part)
//   Charts [10]                 13 shares of revenue (L3)  14 is a pie appropriate? (L3, written)
//                               15 percentage change since week 1, mixed references (L3)  16 the line chart (L3,
//                               not marked by the site)  17 what a percentage change means (L3, written)
//                               18 which chart (L3, multiple choice)  19 pie for a non-exhaustive list (L3, written)
//   Descriptive statistics [14] 20 mean, median, STDEV.S (L4)  21 skew from mean vs median (L4, written)
//                               22 quartiles, IQR and whiskers with his capped rule (L4)  23 points past the
//                               whisker (L4, written)  24 90th percentile (L4)  25 a proportion with COUNTIF (L4)
//                               26 a change of units: fee = 3 × events + 20 (L4)  27 why the fee leaves S alone
//                               (L4, written)
// About 31 points of Excel work, 12 of written explanation (27%) and 2 of multiple choice; Question 16 (2 points)
// is a chart the site can't mark. Settings: sneaker resale listings, a student-club membership survey, concert
// ticket sales. Every number fixed by a mulberry32 seed (202601050 onwards), every answer computed here.
// His conventions: STDEV.S / VAR.S for samples, QUARTILE.INC and PERCENTILE.INC in the key (.EXC accepted through
// `alts`), whiskers capped by the data (upper = MIN(max, Q3 + 1.5·IQR), lower = MAX(min, Q1 − 1.5·IQR)), outliers
// at |z| > 2 and extreme outliers at |z| > 3, VLOOKUP(…, TRUE) on a table of lower limits sorted ascending.
import { qn, table, label, text, hint, col, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor, type Rng } from "../lessons/kit.ts";

// ---------- local helpers (as in final60.ts / gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1); };
const sdS = (xs: number[]) => Math.sqrt(varS(xs));
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
/** PERCENTILE.EXC / QUARTILE.EXC: rank p(n + 1). */
function pctExc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length + 1) - 1; const lo = Math.floor(h); return s[lo] + (h - lo) * (s[lo + 1] - s[lo]); }
/** PERCENTILE.INC / QUARTILE.INC: rank 1 + p(n − 1). */
function pctInc(xs: number[], p: number) { const s = sorted(xs); const h = p * (s.length - 1); const lo = Math.floor(h); return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo]; }
const median = (xs: number[]) => pctInc(xs, 0.5);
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
const r4 = (x: number) => round(x, 4);
const r2 = (x: number) => round(x, 2);
const pct = (p: number) => `${round(100 * p, 1)}%`;
const ABCD = ["A", "B", "C", "D"];
const SUBS = ["Nominal", "Ordinal", "Discrete", "Continuous"];
const money = (x: number) => `$${x.toLocaleString("en-US")}`;
function weighted<T>(rng: Rng, xs: [T, number][]): T {
  const tot = xs.reduce((s, x) => s + x[1], 0);
  let u = rng() * tot;
  for (const [v, w] of xs) { u -= w; if (u < 0) return v; }
  return xs[xs.length - 1][0];
}
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I (98) fit a ~100-character line,
 * so lines on rows that have a table beside them (column J on) are kept to ≤ 96 characters. */
const WIDTHS = { 2: 24, 3: 14, 4: 12, 5: 12, 6: 12, 7: 12, 8: 12, 9: 9, 10: 12, 11: 11, 12: 11, 13: 11, 14: 11, 15: 11, 16: 12 };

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
    /** A hint line in C (e.g. where to paste a chart). */
    note(t: string) { hint(c, `C${r++}`, t); },
  };
}

// =====================================================================================================
// Data
// =====================================================================================================
// Table 1: sneaker resale listings. 36 listings; the dearest pair well above the rest (z between 2.3 and 2.9, an
// outlier but not an extreme one); some listings sold below retail; every count and band non-empty.
type Listing = { brand: string; cond: "New" | "Used"; plat: string; retail: number; resale: number };
const NS = 36;
const BANDS: [number, string][] = [[0, "Budget"], [150, "Standard"], [250, "Premium"], [350, "Grail"]];
const band = (x: number) => { let b = BANDS[0][1]; for (const [lo, nm] of BANDS) if (x >= lo) b = nm; return b; };
const RETAIL: Record<string, number[]> = {
  Nike: [110, 120, 140, 160, 180, 200, 220], Adidas: [100, 120, 150, 180, 230], "New Balance": [100, 130, 150, 180], Asics: [110, 130, 150, 170],
};
const SNEAKERS = (() => {
  const rng = mulberry32(202601050);
  for (let k = 0; k < 50000; k++) {
    const xs: Listing[] = Array.from({ length: NS }, () => {
      const brand = weighted(rng, [["Nike", 0.36], ["Adidas", 0.24], ["New Balance", 0.22], ["Asics", 0.18]]);
      const cond = rng() < 0.6 ? "New" as const : "Used" as const;
      const plat = weighted(rng, [["StockX", 0.4], ["GOAT", 0.3], ["eBay", 0.3]]);
      const rs = RETAIL[brand], retail = rs[Math.floor(rng() * rs.length)];
      const resale = Math.round(retail * Math.exp(0.22 + 0.42 * gauss(rng)) * (cond === "Used" ? 0.8 : 1));
      return { brand, cond, plat, retail, resale };
    });
    const r = xs.map((x) => x.resale), m = mean(r), s = sdS(r), z = (Math.max(...r) - m) / s;
    if (z < 2.3 || z > 2.9) continue;
    if (r.filter((v) => v === Math.max(...r)).length > 1) continue;
    if (r.some((v) => BANDS.some(([lo]) => lo > 0 && Math.abs(v - lo) < 0.5)) || r.some((v) => v === 300)) continue;
    const loss = xs.filter((x) => x.resale < x.retail).length;
    if (loss < 3 || loss > 8) continue;
    const cnt = (f: (x: Listing) => boolean) => xs.filter(f).length;
    if (cnt((x) => x.plat === "StockX") < 9 || cnt((x) => x.plat === "eBay") < 7 || cnt((x) => x.brand === "Adidas") < 5) continue;
    if (cnt((x) => x.brand === "Nike" && x.cond === "New") < 4 || cnt((x) => x.cond === "New" && x.plat === "StockX") < 4) continue;
    const hi = cnt((x) => x.resale > 300); if (hi < 4 || hi > 10) continue;
    const bc = BANDS.map(([, nm]) => cnt((x) => band(x.resale) === nm));
    if (bc[0] < 3 || bc[1] < 8 || bc[2] < 5 || bc[2] > 12 || bc[3] < 2) continue;
    return xs;
  }
  throw new Error("gen0105: no sneaker data");
})();

// Table 3: tickets by seating tier for one arena show (all the tiers, so exhaustive).
const TIERS: { tier: string; price: number; lo: number; hi: number }[] = [
  { tier: "Floor (standing)", price: 125, lo: 3600, hi: 4400 },
  { tier: "Lower bowl", price: 98, lo: 5200, hi: 6200 },
  { tier: "Upper bowl", price: 59, lo: 6300, hi: 7400 },
  { tier: "VIP package", price: 395, lo: 280, hi: 420 },
];
const SHOW = (() => {
  const rng = mulberry32(202601052);
  return TIERS.map((t) => { const tickets = t.lo + Math.round((t.hi - t.lo) * rng()); return { tier: t.tier, tickets, revenue: tickets * t.price }; });
})();

// Table 4: tickets sold each week for the 10 weeks before the show, in two cities. Big on-sale week, a dip, then a
// late rush; Austin's week 10 is below its week 1 and Denver's above.
const NW = 10;
const WEEKLY = (() => {
  const rng = mulberry32(202601053);
  for (let k = 0; k < 20000; k++) {
    const mk = (a: number, b: number) => Array.from({ length: NW }, (_, i) => Math.round(a * 0.6 ** i + b * (i / (NW - 1)) ** 3 + 120 + 90 * gauss(rng)));
    const aus = mk(3900, 2000), den = mk(2600, 3000);
    if ([...aus, ...den].some((v) => v < 150)) continue;
    const ca = aus[NW - 1] / aus[0] - 1, cd = den[NW - 1] / den[0] - 1;
    if (ca > -0.3 || ca < -0.6 || cd < 0.1 || cd > 0.45) continue;
    return { aus, den };
  }
  throw new Error("gen0105: no weekly data");
})();

// Table 5: the club survey. 40 members; hours a week right-skewed (mean clearly above the median), a few heavy
// members past Q3 + 1.5·IQR under both .INC and .EXC quartiles (and the same ones), the min inside Q1 − 1.5·IQR.
const NC = 40;
const YEARS = ["First-year", "Sophomore", "Junior", "Senior"];
const MAJORS = ["Finance", "Marketing", "Accounting", "Entrepreneurship", "Economics", "Business Analytics"];
const FEE = 20, PER = 3, HOURS_CUT = 5;
const CLUB = (() => {
  const rng = mulberry32(202601051);
  for (let k = 0; k < 50000; k++) {
    const hours = Array.from({ length: NC }, () => round(Math.exp(Math.log(3.2) + 0.5 * gauss(rng)) * 2, 0) / 2);
    if (hours.some((h) => h < 0.5)) continue;
    const m = mean(hours), md = median(hours);
    if (m - md < 0.3) continue;
    const ok = [pctInc, pctExc].map((q) => {
      const q1 = q(hours, 0.25), q3 = q(hours, 0.75), iqr = q3 - q1;
      return { up: q3 + 1.5 * iqr, lo: q1 - 1.5 * iqr };
    });
    if (ok.some((f) => Math.max(...hours) < f.up + 1 || Math.min(...hours) < f.lo + 0.5)) continue;
    const past = ok.map((f) => hours.filter((h) => h > f.up).length);
    if (past[0] !== past[1] || past[0] < 2 || past[0] > 4) continue;
    if (hours.some((h) => Math.abs(h - ok[0].up) < 0.05 || Math.abs(h - ok[1].up) < 0.05)) continue;
    const over = hours.filter((h) => h > HOURS_CUT).length, atCut = hours.filter((h) => h === HOURS_CUT).length;
    if (over < 6 || over > 14 || atCut < 1) continue;
    const events = hours.map((h) => Math.max(0, Math.min(15, Math.round(1.2 * h + 1.5 + 1.8 * gauss(rng)))));
    const ids = new Set<number>(); while (ids.size < NC) ids.add(30000 + Math.floor(rng() * 9000));
    const year = hours.map(() => YEARS[Math.floor(rng() * 4)]);
    const major = hours.map(() => MAJORS[Math.floor(rng() * MAJORS.length)]);
    return { id: [...ids], year, major, hours, events };
  }
  throw new Error("gen0105: no club data");
})();

// =====================================================================================================
// 1. Quick questions [6]  (Lesson 1: types of data; Lesson 4: statistic vs parameter, percentiles, the median)
// =====================================================================================================
const quick: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  w.say(
    `A student business club surveyed its members. Table 5, on the "Descriptive statistics" tab,`,
    `shows the answers of ${NC} members. Each column is a variable; each row holds one member's data.`,
  );
  w.skip();
  // ---- Q1 ----
  w.ask(1,
    "For each variable below, write whether its data are Nominal, Ordinal, Discrete or Continuous. [2]",
  );
  const VARS: { name: string; ex: string; sub: string; why: string }[] = [
    { name: "Class year", ex: "Sophomore", sub: "Ordinal", why: "words with an implicit order (first-year, sophomore, junior, senior): ordinal categorical" },
    { name: "Major", ex: "Marketing", sub: "Nominal", why: "just a name, with no order: nominal categorical" },
    { name: "Events attended", ex: "7", sub: "Discrete", why: "a count of events: there are gaps (no 6.5 events), so discrete numeric" },
    { name: "Hours a week", ex: "3.5", sub: "Continuous", why: "a measurement of time, which can in theory be subdivided again and again: continuous numeric" },
  ];
  const q1 = VARS.map((v) => w.ans(v.name, `values such as ${v.ex}`));
  w.skip();
  // ---- Q2 ----
  w.ask(2,
    `The first column of Table 5 is each member's Member ID, a number such as ${CLUB.id[0]}. The club's`,
    "treasurer says the mean member ID is useful because IDs are numbers. Do you agree? Explain. [1]",
  );
  const q2 = w.box("Your answer", 3);
  w.skip();
  // ---- Q3 ----
  w.ask(3,
    `The club has 212 members, and the ${NC} members in Table 5 answered the survey. The average number`,
    `of hours a week spent on club activities by these ${NC} members is… [1]`,
    "A.   a parameter, written μ",
    "B.   a statistic, written x̄",
    "C.   a parameter, written x̄",
    "D.   a statistic, written μ",
  );
  const q3 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  // ---- Q4 ----
  w.ask(4, "Approximately what percentage of the data in a sample lies between the 5th percentile and the",
    "third quartile? [1]");
  const q4 = w.ans("Answer", "As a decimal, e.g. 0.25 for 25%");
  w.skip();
  // ---- Q5 ----
  w.ask(5,
    "The numbers of events attended in Table 5 are all whole numbers. Must their median be a whole",
    "number? Explain your answer. [1]",
  );
  const q5 = w.box("Your answer", 3);

  return {
    tab: "Quick questions", title: "Quick questions",
    items: [
      { kind: "lead", text: `A student business club surveyed its members. Table 5, on the "Descriptive statistics" tab, shows the answers of ${NC} members. Each column is a variable; each row holds one member's data.` },
      { kind: "q", n: 1, text: "For each of the variables Class year, Major, Events attended and Hours a week, write whether its data are Nominal, Ordinal, Discrete or Continuous.", points: 2 },
      { kind: "q", n: 2, text: `The first column of Table 5 is each member's Member ID, a number such as ${CLUB.id[0]}. The club's treasurer says that because member IDs are numbers, their mean is a useful summary of the survey. Do you agree? Explain.`, points: 1 },
      { kind: "q", n: 3, text: `The club has 212 members, and the ${NC} members in Table 5 answered the survey. The average number of hours a week spent on club activities by these ${NC} members is… A. a parameter, written μ. B. a statistic, written x̄. C. a parameter, written x̄. D. a statistic, written μ.`, points: 1 },
      { kind: "q", n: 4, text: "Approximately what percentage of the data in a sample lies between the 5th percentile and the third quartile?", points: 1 },
      { kind: "q", n: 5, text: "The numbers of events attended in Table 5 are all whole numbers. Must their median be a whole number? Explain your answer.", points: 1 },
    ],
    cells: c, widths: WIDTHS,
    questions: [
      { n: 1, points: 2, lesson: 1, title: "Types of data", parts: VARS.map((v, i) => ({
        label: `${v.name}: type of data`, cell: q1[i], tone: "pink" as const, options: SUBS, answer: v.sub, formula: `"${v.sub}"`,
        explain: `${v.name} (e.g. ${v.ex}) is ${v.why}.`,
      })) },
      { n: 2, points: 1, lesson: 1, title: "Is a member ID numeric data?", parts: [
        { label: "Is the mean member ID useful", cell: q2.cell, box: q2.box, tone: "pink", formula: "",
          answer: "No. A member ID is a number used as a name: it labels a member but measures nothing, so the data are categorical (nominal), not numeric. Its mean would be some meaningless number; for categorical data you count instead (COUNTA, COUNTIF).",
          written: [
            "No: the mean member ID is meaningless",
            "An ID is a label (a name written with digits), so the data are categorical, nominal, even though they look like numbers",
            "The mean is only defined for numeric data; IDs can be counted (COUNTA), not averaged",
          ],
          explain: "His Lesson 1 rule: numeric data is a number that measures something; categorical data is simply words or names. A number used as a name is categorical." },
      ] },
      { n: 3, points: 1, lesson: 4, title: "Statistic or parameter", parts: [
        { label: "Which description is right", cell: q3, tone: "pink", options: ABCD, answer: "B", formula: "\"B\"",
          explain: `The ${NC} members are a sample of the 212, and a number computed from a sample is a statistic. The sample mean is written x̄; μ is the population (\"true\") mean, a parameter.` },
      ] },
      { n: 4, points: 1, lesson: 4, title: "Data between two percentiles", parts: [
        part({ label: "Percentage between P5 and Q3", cell: q4, tone: "pink", answer: 0.7, alts: [70], tol: 0.001, formula: "=0.75-0.05",
          explain: "The third quartile is the 75th percentile, so about 75% − 5% = 70% of the data lie between the 5th percentile and Q3.",
          traps: [{ value: 0.75, why: "That is the share below Q3; subtract the 5% below the 5th percentile." }, { value: 0.65, why: "Q3 is the 75th percentile, not the 70th." }] }),
      ] },
      { n: 5, points: 1, lesson: 4, title: "Must the median of whole numbers be whole?", parts: [
        { label: "Must the median be whole", cell: q5.cell, box: q5.box, tone: "pink", formula: "",
          answer: `No. With an even number of values (here ${NC}) the median is the average of the middle two, so if the 20th and 21st sorted values were, say, 5 and 6, the median would be 5.5. With an odd number of whole numbers the median is the middle value, which is whole.`,
          written: [
            "No, it need not be a whole number",
            `With an even number of values (${NC} here) the median is the average of the two middle values`,
            "An example: middle values 5 and 6 give a median of 5.5 (or 1, 2 gives 1.5)",
          ],
          explain: "Fall 2025 Exam 1 Part 3(g): \"If the data is a list of whole numbers then the median is always a whole number\" is False." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Excel skills [15]  (Lesson 2: filling, COUNTIF(S), SUMIF, AVERAGEIF(S), VLOOKUP, $; Lesson 4: a Z-score; IF)
// =====================================================================================================
const excel: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const xs = SNEAKERS;
  const F = 5, L = F + NS - 1;
  const RNG = (cl: string) => `${cl}${F}:${cl}${L}`;
  const [BR, CO, PL, RS, PR, BD] = ["K", "L", "M", "O", "P", "Q"].map(RNG);
  table(c, "J3", "Table 1");
  [["J", "Listing"], ["K", "Brand"], ["L", "Condition"], ["M", "Platform"], ["N", "Retail ($)"], ["O", "Resale ($)"], ["P", "Profit ($)"], ["Q", "Price band"]]
    .forEach(([cl, h]) => table(c, `${cl}4`, h, cl === "J" || cl === "K" || cl === "L" || cl === "M" ? "left" : "center"));
  col(c, "J", F, xs.map((_, i) => i + 1)); col(c, "K", F, xs.map((x) => x.brand), "left"); col(c, "L", F, xs.map((x) => x.cond), "left");
  col(c, "M", F, xs.map((x) => x.plat), "left"); col(c, "N", F, xs.map((x) => x.retail)); col(c, "O", F, xs.map((x) => x.resale));
  table(c, "S3", "Table 2"); table(c, "S4", "From ($)"); table(c, "T4", "Band");
  col(c, "S", 5, BANDS.map((b) => b[0])); col(c, "T", 5, BANDS.map((b) => b[1]), "left");
  const LOOK = "$S$5:$T$8";

  // ---- numbers ----
  const profit = xs.map((x) => x.resale - x.retail);
  const resale = xs.map((x) => x.resale);
  const cnt = (f: (x: Listing, i: number) => boolean) => xs.filter(f).length;
  const nStock = cnt((x) => x.plat === "StockX");
  const nNikeNew = cnt((x) => x.brand === "Nike" && x.cond === "New");
  const nOver = cnt((x) => x.resale > 300), nOverEq = cnt((x) => x.resale >= 300);
  const totEbay = sum(profit.filter((_, i) => xs[i].plat === "eBay"));
  const totEbayResale = sum(xs.filter((x) => x.plat === "eBay").map((x) => x.resale));
  const avgAdi = mean(xs.filter((x) => x.brand === "Adidas").map((x) => x.resale));
  const avgAdiProfit = mean(profit.filter((_, i) => xs[i].brand === "Adidas"));
  const nsIdx = xs.map((x, i) => (x.cond === "New" && x.plat === "StockX" ? i : -1)).filter((i) => i >= 0);
  const avgNS = mean(nsIdx.map((i) => profit[i]));
  const avgNewOnly = mean(profit.filter((_, i) => xs[i].cond === "New")), avgStockOnly = mean(profit.filter((_, i) => xs[i].plat === "StockX"));
  const bands = resale.map(band);
  const nPrem = bands.filter((b) => b === "Premium").length;
  const m = mean(resale), s = sdS(resale), mx = Math.max(...resale), z = (mx - m) / s, sP = s * Math.sqrt((NS - 1) / NS);
  const iMax = resale.indexOf(mx);
  const isOut = z > 2;

  // ---- context ----
  w.say(
    `A sneaker reseller keeps a record of the last ${NS} pairs it sold, in Table 1: the brand, the`,
    "condition (New or Used), the platform it was sold on, the retail price it paid and the resale",
    "price it got.",
  );
  w.skip();
  // ---- Q6 ----
  w.ask(6, "Complete the Profit column of Table 1, where Profit = Resale price − Retail price. [2]");
  w.skip();
  // ---- Q7 ----
  w.ask(7, "Use Excel formulas on Table 1 to count the listings described by each label below. [2]");
  const q7 = { a: w.ans("Listings on StockX"), b: w.ans("New Nike listings"), c: w.ans("Resale price above $300") };
  w.skip();
  // ---- Q8 ----
  w.ask(8,
    "Find the total profit on listings sold on eBay, the average resale price of Adidas listings,",
    "and the average profit of New listings sold on StockX. [3]",
  );
  const q8 = { a: w.ans("Total profit, eBay"), b: w.ans("Avg resale, Adidas"), c: w.ans("Avg profit, New StockX") };
  w.skip();
  // ---- Q9 ----
  w.say(
    "The reseller puts each listing in a price band by its resale price: under $150 is Budget;",
    "$150 up to (not including) $250 is Standard; $250 up to (not including) $350 is Premium; and",
    "$350 or more is Grail. Table 2 lists the lowest resale price of each band.",
  );
  w.skip();
  w.ask(9, "Use VLOOKUP and Table 2 to complete the Price band column of Table 1. [2]");
  w.skip();
  // ---- Q10 ----
  w.ask(10, "How many listings are in the Premium band? [1]");
  const q10 = w.ans("Premium listings");
  w.skip();
  // ---- Q11 ----
  w.ask(11,
    "You filled your Profit formula and your VLOOKUP formula down their columns. Explain why the",
    `lookup table in the VLOOKUP formula must be written with $ signs (${LOOK}) but the cells`,
    "in the Profit formula must not. [2]",
  );
  const q11 = w.box("Your answer", 4);
  w.skip();
  // ---- Q12 ----
  w.say(
    "A Z-score whose absolute value is greater than 2 is considered an outlier, and one whose",
    "absolute value is greater than 3 is considered an extreme outlier.",
  );
  w.skip();
  w.ask(12,
    "(a) Find the Z-score of the highest resale price in Table 1, from the mean and the standard",
    `deviation of the resale prices (treat the ${NS} listings as a sample). (b) In the cell below it,`,
    "write an IF formula that shows Outlier if the Z-score is greater than 2 and Not an outlier",
    "otherwise. (c) In a sentence, what does the Z-score say about this listing? [3]",
  );
  const q12 = { z: w.ans("(a) Z-score"), f: w.ans("(b) IF formula", "Outlier or Not an outlier") };
  const q12c = w.box("(c) What it means", 3);

  const profParts: DPart[] = profit.map((p, i) => part({
    label: `Profit, listing ${i + 1}`, cell: `P${F + i}`, tone: "blue", answer: p, tol: 0.001, formula: `=O${F + i}-N${F + i}`,
    explain: i === 0 ? `=O${F}-N${F}, filled down: resale − retail for each listing (listing 1: ${xs[0].resale} − ${xs[0].retail} = ${p}).` : `${xs[i].resale} − ${xs[i].retail} = ${p}${p < 0 ? " (sold below retail: a loss)" : ""}.`,
    traps: [{ value: -p, why: "Took Retail − Resale; Profit = Resale − Retail." }],
  }));
  const bandParts: DPart[] = bands.map((b, i) => ({
    label: `Price band, listing ${i + 1}`, cell: `Q${F + i}`, tone: "blue" as const, options: BANDS.map((x) => x[1]), answer: b, formula: `=VLOOKUP(O${F + i},${LOOK},2,TRUE)`,
    explain: i === 0 ? `=VLOOKUP(O${F},${LOOK},2,TRUE), filled down: approximate match finds the largest lower limit not above the resale price ($${xs[0].resale} → ${b}).` : `$${xs[i].resale} → ${b}.`,
  }));

  return {
    tab: "Excel skills", title: "Excel skills",
    items: [
      { kind: "lead", text: `A sneaker reseller keeps a record of the last ${NS} pairs it sold, in Table 1: the brand, the condition (New or Used), the platform it was sold on, the retail price it paid and the resale price it got.` },
      { kind: "q", n: 6, text: "Complete the Profit column of Table 1, where Profit = Resale price − Retail price.", points: 2 },
      { kind: "q", n: 7, text: "Use Excel formulas that refer to Table 1 to find the number of listings sold on StockX, the number of New Nike listings, and the number of listings with a resale price above $300.", points: 2 },
      { kind: "q", n: 8, text: "Find the total profit on listings sold on eBay, the average resale price of Adidas listings, and the average profit of New listings sold on StockX.", points: 3 },
      { kind: "lead", text: "The reseller puts each listing in a price band by its resale price: under $150 is Budget; $150 up to (not including) $250 is Standard; $250 up to (not including) $350 is Premium; and $350 or more is Grail. Table 2 lists the lowest resale price of each band." },
      { kind: "q", n: 9, text: "Use VLOOKUP and Table 2 to complete the Price band column of Table 1.", points: 2 },
      { kind: "q", n: 10, text: "How many listings are in the Premium band?", points: 1 },
      { kind: "q", n: 11, text: `You filled your Profit formula and your VLOOKUP formula down their columns. Explain why the lookup table in the VLOOKUP formula must be written with $ signs (${LOOK}) but the cells in the Profit formula must not.`, points: 2 },
      { kind: "lead", text: "A Z-score whose absolute value is greater than 2 is considered an outlier, and one whose absolute value is greater than 3 is considered an extreme outlier." },
      { kind: "q", n: 12, text: `(a) Find the Z-score of the highest resale price in Table 1, from the mean and the standard deviation of the resale prices (treat the ${NS} listings as a sample). (b) In the cell below it, write an IF formula that shows Outlier if the Z-score is greater than 2 and Not an outlier otherwise. (c) In a sentence, what does the Z-score say about this listing?`, points: 3 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 8, 10: 12, 11: 10, 12: 10, 13: 10, 14: 10, 15: 10, 16: 11, 17: 3, 18: 10, 19: 10 },
    questions: [
      { n: 6, points: 2, lesson: 2, title: "The Profit column, filled down", parts: profParts },
      { n: 7, points: 2, lesson: 2, title: "Counting with COUNTIF and COUNTIFS", parts: [
        part({ label: "Listings on StockX", cell: q7.a, tone: "blue", answer: nStock, tol: 0, formula: `=COUNTIF(${PL},"StockX")`,
          explain: `COUNTIF(range, criterion) with the text in quotes: ${nStock} listings were sold on StockX.` }),
        part({ label: "New Nike listings", cell: q7.b, tone: "blue", answer: nNikeNew, tol: 0, formula: `=COUNTIFS(${BR},"Nike",${CO},"New")`,
          explain: `Two conditions, so COUNTIFS with a (range, criterion) pair for each: ${nNikeNew}.`,
          traps: [{ value: cnt((x) => x.brand === "Nike"), why: "Counted every Nike listing: add the condition New with COUNTIFS." }, { value: cnt((x) => x.cond === "New"), why: "Counted every New listing: add the brand Nike with COUNTIFS." }] }),
        part({ label: "Resale price above $300", cell: q7.c, tone: "blue", answer: nOver, tol: 0, formula: `=COUNTIF(${RS},">300")`,
          explain: `An operator goes inside the quotes: COUNTIF(…, ">300") = ${nOver}.`,
          traps: [{ value: nOverEq, why: "Used \">=300\": that also counts a resale of exactly $300." }, { value: NS - nOver, why: "Counted the listings at $300 or less." }] }),
      ] },
      { n: 8, points: 3, lesson: 2, title: "SUMIF, AVERAGEIF and AVERAGEIFS", parts: [
        part({ label: "Total profit on eBay", cell: q8.a, tone: "blue", answer: totEbay, tol: 0.001, formula: `=SUMIF(${PL},"eBay",${PR})`,
          explain: `SUMIF(criteria range, criterion, sum range): look in the Platform column, add up Profit: ${money(totEbay)}.`,
          traps: [{ value: totEbayResale, why: "Added the resale prices: the question asks for total profit (the Profit column)." }] }),
        part({ label: "Average resale, Adidas", cell: q8.b, tone: "blue", answer: avgAdi, formula: `=AVERAGEIF(${BR},"Adidas",${RS})`,
          explain: `AVERAGEIF(criteria range, criterion, average range): ${r4(avgAdi)}.`,
          traps: [{ value: avgAdiProfit, why: "Averaged the profit; the question asks for the resale price." }, { value: m, why: "That is the average resale price of every listing: add the criterion Adidas." }] }),
        part({ label: "Average profit, New on StockX", cell: q8.c, tone: "blue", answer: avgNS, formula: `=AVERAGEIFS(${PR},${CO},"New",${PL},"StockX")`,
          explain: `Two conditions: AVERAGEIFS puts the range to average FIRST, then the (range, criterion) pairs: ${r4(avgNS)} over ${nsIdx.length} listings.`,
          traps: [{ value: avgNewOnly, why: "Only used the condition New: add the platform StockX." }, { value: avgStockOnly, why: "Only used the platform StockX: add the condition New." }] }),
      ] },
      { n: 9, points: 2, lesson: 2, title: "Price bands with VLOOKUP (approximate match)", parts: bandParts },
      { n: 10, points: 1, lesson: 2, title: "Counting a band", parts: [
        part({ label: "Premium listings", cell: q10, tone: "blue", answer: nPrem, tol: 0, formula: `=COUNTIF(${BD},"Premium")`,
          explain: `COUNTIF on the Price band column: ${nPrem} listings sold for $250 up to $350.`,
          traps: [{ value: cnt((x) => x.resale >= 250), why: "Counted Premium and Grail together: Premium stops below $350." }] }),
      ] },
      { n: 11, points: 2, lesson: 2, title: "Relative and absolute references", parts: [
        { label: "Why $ on the lookup table only", cell: q11.cell, box: q11.box, tone: "pink", formula: "",
          answer: `When a formula is filled down, plain (relative) references move one row each row. That is what the Profit formula needs: =O5-N5 becomes =O6-N6 in row 6, the profit of listing 2. The lookup table must stay the same for every listing; without $ it would slide down too (S6:T9 in row 6, S7:T10 in row 7, …), lose the Budget and later bands and give wrong bands or #N/A. The $ makes ${LOOK} absolute, so it never moves.`,
          written: [
            "Filling down moves relative references one row at a time",
            `Profit should move: =O5-N5 becomes =O6-N6, each listing's own prices`,
            `The lookup table is the same for every listing: without $ it would slide down to S6:T9, S7:T10, …, dropping the first bands and giving wrong bands or #N/A`,
            `$ makes ${LOOK} absolute, so it stays fixed as the formula is filled`,
          ],
          explain: "His Midterm 1 syllabus: \"be able to absolute/relative reference cells and fill accordingly\" (as in his S26 key, =VLOOKUP(O5,$D$41:$E$44,2,TRUE))." },
      ] },
      { n: 12, points: 3, lesson: 4, title: "Z-score of the highest price, and an IF", parts: [
        part({ label: "(a) Z-score of the highest resale", cell: q12.z, tone: "blue", answer: z, formula: `=(MAX(${RS})-AVERAGE(${RS}))/STDEV.S(${RS})`,
          explain: `Z = (x − x̄)/S = (${mx} − ${r4(m)})/${r4(s)} = ${r4(z)}, with S from STDEV.S (the listings are a sample).`,
          traps: [{ value: (mx - m) / sP, why: "Used STDEV.P; a sample uses STDEV.S (n − 1)." }, { value: mx - m, why: "Forgot to divide by the standard deviation." }, { value: (mx - m) / (s * s), why: "Divided by the variance; the Z-score divides by the standard deviation." }, { value: (mx - median(resale)) / s, why: "Used the median; a Z-score is measured from the mean." }] }),
        { label: "(b) IF: Outlier or Not an outlier", cell: q12.f, tone: "blue", options: ["Outlier", "Not an outlier"], answer: isOut ? "Outlier" : "Not an outlier", formula: `=IF(${q12.z}>2,"Outlier","Not an outlier")`,
          explain: `=IF(${q12.z}>2,"Outlier","Not an outlier"): Z = ${r4(z)} is ${isOut ? "greater" : "not greater"} than 2, so ${isOut ? "Outlier" : "Not an outlier"}.` },
        { label: "(c) What the Z-score says", cell: q12c.cell, box: q12c.box, tone: "pink", formula: "",
          answer: `The highest resale price, $${mx} (listing ${iMax + 1}), is ${r2(z)} standard deviations above the mean resale price of $${r2(m)}. That is more than 2 but less than 3, so it is an outlier but not an extreme outlier: an unusually expensive sale for this reseller.`,
          written: [
            `$${mx} is ${r2(z)} standard deviations above the mean resale price ($${r2(m)})`,
            "More than 2 (an outlier) but less than 3 (not an extreme outlier)",
            "An unusually high price compared with the reseller's other sales",
          ],
          explain: "A Z-score is the distance from the mean measured in standard deviations, so interpret it in standard deviations, with the direction (above)." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 3. Charts [10]  (Lesson 3: shares, which chart, percentage change with E$8-style references)
// =====================================================================================================
const charts: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const T3 = 5, T3e = T3 + SHOW.length - 1;
  table(c, "J3", "Table 3");
  table(c, "J4", "Tier"); table(c, "K4", "Tickets sold", "center"); table(c, "L4", "Revenue ($)", "center"); table(c, "M4", "Share of revenue", "center");
  col(c, "J", T3, SHOW.map((x) => x.tier), "left"); col(c, "K", T3, SHOW.map((x) => x.tickets)); col(c, "L", T3, SHOW.map((x) => x.revenue));
  const T4 = 13, T4e = T4 + NW - 1;
  table(c, `J${T4 - 2}`, "Table 4");
  table(c, `K${T4 - 2}`, "Tickets sold", "center"); table(c, `M${T4 - 2}`, "Change since week 1", "center");
  table(c, `J${T4 - 1}`, "Week"); table(c, `K${T4 - 1}`, "Austin", "center"); table(c, `L${T4 - 1}`, "Denver", "center"); table(c, `M${T4 - 1}`, "Austin", "center"); table(c, `N${T4 - 1}`, "Denver", "center");
  col(c, "J", T4, Array.from({ length: NW }, (_, i) => i + 1)); col(c, "K", T4, WEEKLY.aus); col(c, "L", T4, WEEKLY.den);

  // ---- numbers ----
  const totRev = sum(SHOW.map((x) => x.revenue)), totTk = sum(SHOW.map((x) => x.tickets));
  const share = SHOW.map((x) => x.revenue / totRev);
  const chA = WEEKLY.aus.map((v) => v / WEEKLY.aus[0] - 1), chD = WEEKLY.den.map((v) => v / WEEKLY.den[0] - 1);
  const a10 = chA[NW - 1];

  // ---- Q13 ----
  w.say(
    "A pop singer is on an 18-show arena tour. Table 3 shows the tickets sold and the revenue,",
    "in dollars, for each seating tier of the opening show. Every ticket sold for the show is in",
    "one of these four tiers.",
  );
  w.skip();
  w.ask(13, "Complete the Share of revenue column of Table 3: each tier's revenue as a share of the", "total revenue. Format the cells as a percentage. [2]");
  w.skip();
  // ---- Q14 ----
  w.ask(14, "Would a pie chart be an appropriate chart for the revenue by tier in Table 3? Explain. [1]");
  const q14 = w.box("Your answer", 3);
  w.skip();
  // ---- Q15 ----
  w.say(
    `Table 4 shows the tickets sold each week, in the ${NW} weeks before the show, in Austin and`,
    "in Denver.",
  );
  w.skip();
  w.ask(15,
    "Complete the two Change since week 1 columns of Table 4, where the change is given by",
    "(tickets sold that week / tickets sold in week 1) − 1. Format the cells as a percentage. [2]",
  );
  hint(c, `E${w.row}`, "Tip: one formula, filled down and across, does it.");
  w.skip(2);
  // ---- Q16 ----
  w.ask(16,
    "In the space below produce a chart showing the change since week 1 of ticket sales in both",
    "cities. [2]",
  );
  w.note("Paste your chart here.");
  w.skip(15);
  // ---- Q17 ----
  w.ask(17, `Explain what the number in cell M${T4e} (Austin, week ${NW}) means. [1]`);
  const q17 = w.box("Your answer", 3);
  w.skip();
  // ---- Q18 ----
  w.ask(18,
    "For each of the 18 shows, the promoter has the venue's capacity (number of seats) and the",
    "tickets sold. Which chart best shows how the tickets sold depend on the venue's capacity? [1]",
    "A.   Pie chart",
    "B.   Bar chart",
    "C.   Line chart",
    "D.   Scatter chart",
  );
  const q18 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  // ---- Q19 ----
  w.ask(19,
    "A colleague drew a pie chart of the ticket revenue of the tour's 5 best-selling shows. Why is",
    "a pie chart not appropriate here, and which chart should they have used? [1]",
  );
  const q19 = w.box("Your answer", 3);

  const shareParts: DPart[] = share.map((p, i) => part({
    label: `Share of revenue, ${SHOW[i].tier}`, cell: `M${T3 + i}`, tone: "blue", format: "prob", answer: p, formula: `=L${T3 + i}/SUM(L$${T3}:L$${T3e})`,
    explain: i === 0 ? `=L${T3}/SUM(L$${T3}:L$${T3e}), filled down (the $ keeps the total fixed): ${money(SHOW[0].revenue)} / ${money(totRev)} = ${pct(p)}.` : `${money(SHOW[i].revenue)} / ${money(totRev)} = ${pct(p)}.`,
    traps: [{ value: SHOW[i].tickets / totTk, why: "That is the share of tickets: the question asks for the share of revenue." }, { value: 100 * p, why: "Multiplied by 100: keep the fraction and format the cell as a percentage." }],
  }));
  const chParts: DPart[] = [...chA.map((v, i) => ({ v, i, cl: "M", src: "K", city: "Austin", xs: WEEKLY.aus })), ...chD.map((v, i) => ({ v, i, cl: "N", src: "L", city: "Denver", xs: WEEKLY.den }))].map(({ v, i, cl, src, city, xs }) => part({
    label: `${city} change, week ${i + 1}`, cell: `${cl}${T4 + i}`, tone: "blue", format: "prob", tol: 0.0005, answer: v, formula: `=${src}${T4 + i}/${src}$${T4}-1`,
    explain: i === 0 && cl === "M" ? `=K${T4}/K$${T4}-1, filled down and across: the $ keeps week 1's row, while the column moves from K (Austin) to L (Denver). Week 1 compared with itself: 0%.` : `${xs[i]} / ${xs[0]} − 1 = ${pct(v)}.`,
    traps: [{ value: 100 * v, why: "Multiplied by 100: keep the fraction and format the cell as a percentage." }, { value: i > 0 ? xs[i] / xs[i - 1] - 1 : NaN, why: "Compared with the previous week: the change is measured from week 1." }, { value: xs[0] / xs[i] - 1, why: "Divided the wrong way round: (this week / week 1) − 1." }],
  }));

  return {
    tab: "Charts", title: "Charts",
    items: [
      { kind: "lead", text: "A pop singer is on an 18-show arena tour. Table 3 shows the tickets sold and the revenue, in dollars, for each seating tier of the opening show. Every ticket sold for the show is in one of these four tiers." },
      { kind: "q", n: 13, text: "Complete the Share of revenue column of Table 3: each tier's revenue as a share of the total revenue. Format the cells as a percentage.", points: 2 },
      { kind: "q", n: 14, text: "Would a pie chart be an appropriate chart for the revenue by tier in Table 3? Explain.", points: 1 },
      { kind: "lead", text: `Table 4 shows the tickets sold each week, in the ${NW} weeks before the show, in Austin and in Denver.` },
      { kind: "q", n: 15, text: "Complete the two Change since week 1 columns of Table 4, where the change is given by (tickets sold that week / tickets sold in week 1) − 1. Format the cells as a percentage.", points: 2 },
      { kind: "q", n: 16, text: "In the space provided produce a chart showing the change since week 1 of ticket sales in both cities.", points: 2 },
      { kind: "q", n: 17, text: `Explain what the number in cell M${T4e} (Austin, week ${NW}) means.`, points: 1 },
      { kind: "q", n: 18, text: "For each of the 18 shows, the promoter has the venue's capacity (number of seats) and the number of tickets sold. Which chart best shows how the number of tickets sold depends on the venue's capacity? A. Pie chart. B. Bar chart. C. Line chart. D. Scatter chart.", points: 1 },
      { kind: "q", n: 19, text: "A colleague drew a pie chart of the ticket revenue of the tour's 5 best-selling shows. Why is a pie chart not appropriate here, and which chart should they have used?", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 16, 10: 12, 11: 12, 12: 12, 13: 12 },
    merges: [`K${T4 - 2}:L${T4 - 2}`, `M${T4 - 2}:N${T4 - 2}`],
    questions: [
      { n: 13, points: 2, lesson: 3, title: "Shares of revenue", parts: shareParts },
      { n: 14, points: 1, lesson: 3, title: "Is a pie chart appropriate?", parts: [
        { label: "Is a pie chart appropriate", cell: q14.cell, box: q14.box, tone: "pink", formula: "",
          answer: `Yes. The tier is categorical and the four tiers are exhaustive: every ticket for the show is in one of them, so the slices make up the whole ${money(totRev)} and the shares in Question 13 add up to 100%. A bar chart would also work.`,
          written: [
            "Yes, a pie chart is appropriate",
            "The independent variable (tier) is categorical",
            "The four tiers are exhaustive (every ticket is in one), so the shares add up to 100% of the show's revenue",
          ],
          explain: "His Lesson 3 table: pie when X is categorical and also exhaustive, meaning that all data is included." },
      ] },
      { n: 15, points: 2, lesson: 3, title: "Percentage change since week 1", parts: chParts },
      { n: 16, points: 2, lesson: 3, title: "A line chart of the two changes", parts: [],
        unmarked: `A line chart (the week is time, numeric and continuous) with two lines, Austin and Denver, and a legend naming them (not "Series1"); week 1 to ${NW} on the horizontal axis; a concise title such as "Change in weekly ticket sales since week 1"; axis titles with units, "Week" and "Change since week 1 (%)"; the vertical axis formatted as a percentage. Austin's line ends at ${pct(chA[NW - 1])} and Denver's at ${pct(chD[NW - 1])}.` },
      { n: 17, points: 1, lesson: 3, title: "What a percentage change means", parts: [
        { label: "What the change means", cell: q17.cell, box: q17.box, tone: "pink", formula: "",
          answer: `It is ${pct(a10)}: in week ${NW}, the last week before the show, Austin sold ${pct(-a10)} fewer tickets than in week 1, the on-sale week (${WEEKLY.aus[NW - 1]} against ${WEEKLY.aus[0]}). It compares that week with week 1 only, not with the week before.`,
          written: [
            `The value is ${pct(a10)}, a fall`,
            `Austin sold ${pct(-a10)} fewer tickets in week ${NW} than in week 1 (${WEEKLY.aus[NW - 1]} against ${WEEKLY.aus[0]})`,
            "It is measured from week 1, not from the previous week",
          ],
          explain: "A percentage change of −x% means the new value is x% below the starting value." },
      ] },
      { n: 18, points: 1, lesson: 3, title: "Which chart?", parts: [
        { label: "Which chart", cell: q18, tone: "pink", options: ABCD, answer: "D", formula: "\"D\"",
          explain: "The tickets sold depend on capacity (the independent variable, horizontal). Capacity is numeric, discrete (a number of seats), with one point per show: a scatter chart, as in his medals-against-population and Nobel-prizes-against-population examples." },
      ] },
      { n: 19, points: 1, lesson: 3, title: "A pie chart for a list that isn't exhaustive", parts: [
        { label: "Why not a pie, and which chart", cell: q19.cell, box: q19.box, tone: "pink", formula: "",
          answer: "The 5 best-selling shows are only part of the 18 shows, so the list is not exhaustive: the pie would show each show's share of a total that leaves out 13 shows, which is misleading. The shows are categorical, so a bar chart should be used.",
          written: [
            "The list is not exhaustive: 5 of the 18 shows, so the slices are not shares of the whole tour",
            "A pie needs a categorical X that includes all the data",
            "Use a bar chart (the shows are categorical)",
          ],
          explain: "His Lesson 3 notes: \"This list is not exhaustive … Therefore a pie chart is not appropriate\" (aircraft carriers), so a bar chart." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 4. Descriptive statistics [14]  (Lesson 4: mean, median, STDEV.S, quartiles, IQR, whiskers, percentiles,
//    a proportion, a change of units)
// =====================================================================================================
const desc: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const { id, year, major, hours, events } = CLUB;
  const F = 5, L = F + NC - 1;
  const H = `$M$${F}:$M$${L}`, E = `$N$${F}:$N$${L}`;
  table(c, "J3", "Table 5");
  table(c, "J4", "Member ID"); table(c, "K4", "Class year"); table(c, "L4", "Major"); table(c, "M4", "Hours a week", "center"); table(c, "N4", "Events attended", "center");
  col(c, "J", F, id); col(c, "K", F, year, "left"); col(c, "L", F, major, "left"); col(c, "M", F, hours); col(c, "N", F, events);

  // ---- numbers ----
  const m = mean(hours), md = median(hours), s = sdS(hours), sP = s * Math.sqrt((NC - 1) / NC);
  const mn = Math.min(...hours), mx = Math.max(...hours);
  const qI = [pctInc(hours, 0.25), pctInc(hours, 0.75)], qE = [pctExc(hours, 0.25), pctExc(hours, 0.75)];
  const iqrI = qI[1] - qI[0], iqrE = qE[1] - qE[0];
  const upI = Math.min(mx, qI[1] + 1.5 * iqrI), upE = Math.min(mx, qE[1] + 1.5 * iqrE);
  const loI = Math.max(mn, qI[0] - 1.5 * iqrI), loE = Math.max(mn, qE[0] - 1.5 * iqrE);
  const past = hours.filter((h) => h > upI).sort((a, b) => a - b);
  const p90I = pctInc(hours, 0.9), p90E = pctExc(hours, 0.9);
  const over = hours.filter((h) => h > HOURS_CUT).length, overEq = hours.filter((h) => h >= HOURS_CUT).length;
  const em = mean(events), es = sdS(events), esP = es * Math.sqrt((NC - 1) / NC);
  const pm = PER * em + FEE, ps = PER * es, pv = PER * PER * es * es;

  // ---- Q20 ----
  w.say(
    `Table 5 shows the survey answers of ${NC} members (a sample) of the student business club: how many`,
    "hours a week each spends on club activities, and how many events each attended this semester.",
  );
  w.skip();
  w.ask(20, "Find the mean, the median and the standard deviation of the hours a week. [2]");
  const q20 = { m: w.ans("Mean"), md: w.ans("Median"), s: w.ans("Standard deviation") };
  w.skip();
  // ---- Q21 ----
  w.ask(21,
    "Is the distribution of hours a week skewed? Use your answers to Question 20 to explain, and",
    "say whether the mean or the median better describes the hours of a typical member. [2]",
  );
  const q21 = w.box("Your answer", 4);
  w.skip();
  // ---- Q22 ----
  w.ask(22,
    "For the hours a week, find the first and third quartiles, the interquartile range, and the",
    "upper and lower whiskers of a boxplot. [3]",
  );
  const q22 = { q1: w.ans("First quartile (Q1)"), q3: w.ans("Third quartile (Q3)"), iqr: w.ans("Interquartile range"), up: w.ans("Upper whisker"), lo: w.ans("Lower whisker") };
  w.skip();
  // ---- Q23 ----
  w.ask(23,
    "Your upper whisker is smaller than the largest value in the Hours a week column. What does",
    "this tell you about the members above the whisker? [1]",
  );
  const q23 = w.box("Your answer", 3);
  w.skip();
  // ---- Q24 ----
  w.ask(24, "How many hours a week must a member spend on the club to be in the top 10% of members? [1]");
  const q24 = w.ans("Hours a week");
  w.skip();
  // ---- Q25 ----
  w.ask(25, `What proportion of the members spend more than ${HOURS_CUT} hours a week on club activities? [1]`);
  const q25 = w.ans("Proportion", "As a decimal, e.g. 0.25 for 25%");
  w.skip();
  // ---- Q26 ----
  w.say(
    `Each member pays a membership fee of $${FEE} plus $${PER} for every event attended, so a member`,
    `who attended x events paid ${PER}x + ${FEE} dollars.`,
  );
  w.skip();
  w.ask(26,
    "Find the mean and the standard deviation of the events attended. Then, using these two",
    "answers (not a new column), find the mean, the standard deviation and the variance of the",
    "amount the members paid. [3]",
  );
  const q26 = { em: w.ans("Mean events"), es: w.ans("Std. deviation, events"), pm: w.ans("Mean paid ($)"), ps: w.ans("Std. deviation paid ($)"), pv: w.ans("Variance paid") };
  w.skip();
  // ---- Q27 ----
  w.ask(27, `Explain why the $${FEE} fee changes the mean amount paid but not its standard deviation. [1]`);
  const q27 = w.box("Your answer", 3);

  return {
    tab: "Descriptive statistics", title: "Descriptive statistics",
    items: [
      { kind: "lead", text: `Table 5 shows the survey answers of ${NC} members of the student business club: how many hours a week each spends on club activities, and how many club events each attended this semester. Treat the ${NC} members as a sample of the club.` },
      { kind: "q", n: 20, text: "Find the mean, the median and the standard deviation of the hours a week.", points: 2 },
      { kind: "q", n: 21, text: "Is the distribution of hours a week skewed? Use your answers to Question 20 to explain, and say whether the mean or the median better describes the hours of a typical member.", points: 2 },
      { kind: "q", n: 22, text: "For the hours a week, find the first and third quartiles, the interquartile range, and the upper and lower whiskers of a boxplot.", points: 3 },
      { kind: "q", n: 23, text: "Your upper whisker is smaller than the largest value in the Hours a week column. What does this tell you about the members above the whisker?", points: 1 },
      { kind: "q", n: 24, text: "How many hours a week must a member spend on the club to be in the top 10% of members?", points: 1 },
      { kind: "q", n: 25, text: `What proportion of the members spend more than ${HOURS_CUT} hours a week on club activities?`, points: 1 },
      { kind: "lead", text: `Each member pays a membership fee of $${FEE} plus $${PER} for every event attended, so a member who attended x events paid ${PER}x + ${FEE} dollars.` },
      { kind: "q", n: 26, text: "Find the mean and the standard deviation of the events attended. Then, using these two answers (not a new column), find the mean, the standard deviation and the variance of the amount the members paid.", points: 3 },
      { kind: "q", n: 27, text: `Explain why the $${FEE} fee changes the mean amount paid but not its standard deviation.`, points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 11, 10: 12, 11: 18, 12: 13, 13: 15 },
    questions: [
      { n: 20, points: 2, lesson: 4, title: "Mean, median and standard deviation", parts: [
        part({ label: "Mean", cell: q20.m, tone: "blue", answer: m, formula: `=AVERAGE(${H})`, explain: `AVERAGE of the ${NC} hours: x̄ = ${r4(m)}.`,
          traps: [{ value: md, why: "That is the median; the mean is AVERAGE." }] }),
        part({ label: "Median", cell: q20.md, tone: "blue", answer: md, formula: `=MEDIAN(${H})`, explain: `MEDIAN: with ${NC} values it is the average of the 20th and 21st sorted values, ${md}.`,
          traps: [{ value: m, why: "That is the mean; the median is MEDIAN." }] }),
        part({ label: "Standard deviation", cell: q20.s, tone: "blue", answer: s, formula: `=STDEV.S(${H})`, explain: `STDEV.S: the members are a sample, so divide by n − 1: S = ${r4(s)}.`,
          traps: [{ value: sP, why: "STDEV.P divides by n; a sample uses STDEV.S (n − 1)." }, { value: s * s, why: "That is the variance; the standard deviation is its square root." }] }),
      ] },
      { n: 21, points: 2, lesson: 4, title: "Skew from the mean and the median", parts: [
        { label: "Skewed? Mean or median?", cell: q21.cell, box: q21.box, tone: "pink", formula: "",
          answer: `Yes, it is right (positively) skewed. The mean, ${r2(m)} hours, is above the median, ${md} hours, because a few members spend many hours (up to ${mx}) and pull the mean up, while the median is not affected by how large those values are. The median, ${md} hours, better describes a typical member.`,
          written: [
            "Right (positive) skew",
            `The mean (${r2(m)}) is greater than the median (${md})`,
            `A few members with many hours (up to ${mx}) pull the mean up; the median is not affected by them`,
            `The median (${md} hours) better describes a typical member`,
          ],
          explain: "Mean above median: a long tail to the right (positive skew). The median resists the few very large values." },
      ] },
      { n: 22, points: 3, lesson: 4, title: "Quartiles, IQR and the boxplot whiskers", parts: [
        part({ label: "First quartile (Q1)", cell: q22.q1, tone: "blue", answer: qI[0], alts: [qE[0]], formula: `=QUARTILE.INC(${H},1)`,
          explain: `QUARTILE.INC(…, 1) = ${r4(qI[0])} (QUARTILE.EXC gives ${r4(qE[0])}, also accepted).`,
          traps: [{ value: pctInc(hours, 0.75), why: "That is Q3; Q1 uses quart 1." }] }),
        part({ label: "Third quartile (Q3)", cell: q22.q3, tone: "blue", answer: qI[1], alts: [qE[1]], formula: `=QUARTILE.INC(${H},3)`,
          explain: `QUARTILE.INC(…, 3) = ${r4(qI[1])} (QUARTILE.EXC gives ${r4(qE[1])}, also accepted).`,
          traps: [{ value: md, why: "That is Q2, the median; Q3 uses quart 3." }] }),
        part({ label: "Interquartile range", cell: q22.iqr, tone: "blue", answer: iqrI, alts: [iqrE], formula: `=${q22.q3}-${q22.q1}`,
          explain: `IQR = Q3 − Q1 = ${r4(qI[1])} − ${r4(qI[0])} = ${r4(iqrI)} (with the .EXC quartiles ${r4(iqrE)}, also accepted).`,
          traps: [{ value: mx - mn, why: "That is the range (max − min), not the IQR (Q3 − Q1)." }] }),
        part({ label: "Upper whisker", cell: q22.up, tone: "blue", answer: upI, alts: [upE], formula: `=MIN(MAX(${H}),${q22.q3}+1.5*${q22.iqr})`,
          explain: `The upper whisker is the smaller of MAX and Q3 + 1.5·IQR. Q3 + 1.5·IQR = ${r4(qI[1] + 1.5 * iqrI)} is below the max ${mx}, so the whisker is ${r4(upI)} (${r4(upE)} with .EXC, also accepted).`,
          traps: [{ value: mx, why: `The max (${mx}) is beyond Q3 + 1.5·IQR, so the whisker stops at Q3 + 1.5·IQR: it is the smaller of the two.` }, { value: qI[1] + iqrI, why: "Forgot the 1.5: Q3 + 1.5·IQR." }] }),
        part({ label: "Lower whisker", cell: q22.lo, tone: "blue", answer: loI, alts: [loE], formula: `=MAX(MIN(${H}),${q22.q1}-1.5*${q22.iqr})`,
          explain: `The lower whisker is the greater of MIN and Q1 − 1.5·IQR. Q1 − 1.5·IQR = ${r4(qI[0] - 1.5 * iqrI)} is below the min ${mn}, so the whisker is the min, ${mn}.`,
          traps: [{ value: qI[0] - 1.5 * iqrI, why: `Q1 − 1.5·IQR is below the smallest value (${mn}); a whisker never reaches past the data, so it is the greater of the two: the min.` }, { value: qE[0] - 1.5 * iqrE, why: `Q1 − 1.5·IQR is below the smallest value (${mn}); the whisker is the greater of the two: the min.` }] }),
      ] },
      { n: 23, points: 1, lesson: 4, title: "Points beyond the upper whisker", parts: [
        { label: "Members above the whisker", cell: q23.cell, box: q23.box, tone: "pink", formula: "",
          answer: `The whisker stops at Q3 + 1.5·IQR = ${r2(upI)} because the largest values are further out. The ${past.length} members above it (${past.join(", ")} hours) spend unusually many hours on the club compared with the rest: they are outliers, drawn as separate points beyond the whisker.`,
          written: [
            `The whisker stops at Q3 + 1.5·IQR (${r2(upI)}), not at the max (${mx})`,
            `The ${past.length} members above it (${past.join(", ")} hours) are outliers, drawn as separate points`,
            "They spend unusually many hours compared with the other members (the long right tail)",
          ],
          explain: "His rule: the upper whisker is the smaller of MAX and Q3 + 1.5·IQR, so if it is below the max, some values lie past Q3 + 1.5·IQR." },
      ] },
      { n: 24, points: 1, lesson: 4, title: "The 90th percentile", parts: [
        part({ label: "Hours for the top 10%", cell: q24, tone: "blue", answer: p90I, alts: [p90E], formula: `=PERCENTILE.INC(${H},0.9)`,
          explain: `The top 10% are above the 90th percentile: PERCENTILE.INC(…, 0.9) = ${r4(p90I)} (PERCENTILE.EXC gives ${r4(p90E)}, also accepted).`,
          traps: [{ value: pctInc(hours, 0.1), why: "That is the 10th percentile: the top 10% lie above the 90th percentile (k = 0.9)." }] }),
      ] },
      { n: 25, points: 1, lesson: 4, title: "A proportion with COUNTIF", parts: [
        part({ label: `Proportion over ${HOURS_CUT} hours`, cell: q25, tone: "blue", format: "prob", tol: 1e-6, answer: over / NC, formula: `=COUNTIF(${H},">${HOURS_CUT}")/COUNT(${H})`,
          explain: `COUNTIF(…, ">${HOURS_CUT}") counts ${over} members; divide by the ${NC} members: ${over / NC}.`,
          traps: [{ value: over, why: `That is the number of members; the proportion divides it by ${NC}.` }, { value: overEq / NC, why: `Used ">=${HOURS_CUT}": that also counts members with exactly ${HOURS_CUT} hours.` }, { value: 1 - over / NC, why: `That is the proportion with ${HOURS_CUT} hours or fewer.` }] }),
      ] },
      { n: 26, points: 3, lesson: 4, title: "A change of units: the amount paid", parts: [
        part({ label: "Mean events", cell: q26.em, tone: "blue", answer: em, formula: `=AVERAGE(${E})`, explain: `AVERAGE of the events attended: ${r4(em)}.` }),
        part({ label: "Std. deviation of events", cell: q26.es, tone: "blue", answer: es, formula: `=STDEV.S(${E})`, explain: `STDEV.S of the events attended: ${r4(es)}.`,
          traps: [{ value: esP, why: "STDEV.P divides by n; use STDEV.S." }, { value: es * es, why: "That is the variance." }] }),
        part({ label: "Mean paid ($)", cell: q26.pm, tone: "blue", answer: pm, formula: `=${PER}*${q26.em}+${FEE}`,
          explain: `Every amount is ${PER}x + ${FEE}, so the mean is ${PER}·x̄ + ${FEE} = ${PER} × ${r4(em)} + ${FEE} = ${r4(pm)}.`,
          traps: [{ value: PER * em, why: `Forgot the $${FEE} fee: the mean is ${PER}·x̄ + ${FEE}.` }, { value: em + FEE, why: `Forgot to multiply by $${PER} per event.` }] }),
        part({ label: "Std. deviation paid ($)", cell: q26.ps, tone: "blue", answer: ps, formula: `=${PER}*${q26.es}`,
          explain: `Adding $${FEE} shifts every amount and doesn't change the spread; multiplying by ${PER} multiplies the standard deviation by ${PER}: ${r4(ps)}.`,
          traps: [{ value: ps + FEE, why: `Adding $${FEE} does not change the standard deviation.` }, { value: PER * PER * es, why: `The standard deviation scales by ${PER}; it is the variance that scales by ${PER}².` }] }),
        part({ label: "Variance paid", cell: q26.pv, tone: "blue", answer: pv, formula: `=(${PER}*${q26.es})^2`,
          explain: `The variance is the square of the standard deviation: (${PER}·S)² = ${PER * PER}·S² = ${r4(pv)}.`,
          traps: [{ value: PER * es * es, why: `The variance scales by ${PER}² = ${PER * PER}, not ${PER}.` }, { value: pv + FEE, why: `Adding $${FEE} does not change the variance.` }, { value: ps, why: "That is the standard deviation; the variance is its square." }] }),
      ] },
      { n: 27, points: 1, lesson: 4, title: "Why a fixed fee leaves the spread alone", parts: [
        { label: "Why the fee leaves S unchanged", cell: q27.cell, box: q27.box, tone: "pink", formula: "",
          answer: `The $${FEE} fee is added to every member's amount, so every value and the mean move up by the same $${FEE}. The distances from the mean (x − x̄) don't change, so neither does the standard deviation, which measures spread; only the $${PER} per event (multiplying) changes it, by a factor of ${PER}.`,
          written: [
            `Every member pays the same $${FEE}: all the values and the mean shift up by $${FEE}`,
            "The distances from the mean are unchanged, so the spread (standard deviation, variance) is unchanged",
            `Only multiplying by $${PER} per event changes the standard deviation (× ${PER}; the variance × ${PER * PER})`,
          ],
          explain: "As in his Spring 2026 °C to °F quick questions: the + 32 changes the mean but not the spread." },
      ] },
    ],
  };
})();

export const GEN_0105: DPaper = {
  id: "dx:gen0105",
  title: "Practice exam: Lessons 1–5",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 1–5 (AQM Prep)",
  file: "AQM-Practice-exam-L01-05",
  minutes: 60,
  inSheet: true,
  instructions: [
    "This exam is 60 minutes long.",
    "Lesson 5 (the trivia quiz) has no lesson page here; its topics (means, SDs, frequency tables, Z-scores) are in this exam under Lesson 4.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [quick, excel, charts, desc],
};
