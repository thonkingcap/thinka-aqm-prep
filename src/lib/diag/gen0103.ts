// Practice exam on Lessons 1–3 (30 minutes, 21 points, 20 marked by the site), in the in-worksheet format of
// gen1618: every question is written in the workbook (question number in column B, its text in column C, the
// answer cells right under it with a label to their left, data tables on the right headed "Table k").
//   Types of data [3]   1 classify five survey variables (L1)  2 is Region ordinal? (L1, written)
//   Excel skills [11]   3 COUNTA, COUNTIF, COUNTIF ">40", COUNTIFS (L2)  4 SUMIF and AVERAGEIF (L2)
//                       5 why =SUMIF(amounts,"Apparel",categories) gives 0 (L2, written)
//                       6 an IF column with an absolute reference to the discount (L2)  7 why the $ (L2, written)
//                       8 loyalty tiers with VLOOKUP, approximate match (L2)
//   Charts [7]          9 percentage change since January, =K6/K$5-1 filled across and down (L3)
//                       10 what a percentage change means (L3, written)  11 line chart (L3, not marked)
//                       12 each store's share of June (L3)  13 which chart: scatter (L1/L3, multiple choice)
//                       14 a pie chart of a non-exhaustive list (L3, written)
// About 14 points of Excel work, 5 of written explanation, 1 multiple choice and 1 chart (self-checked).
// Settings: a streaming-service survey (L1, and Questions 13–14), a campus bookstore's orders (L2) and a
// coffee chain's loyalty-card data (Questions 8–12). Every number is fixed by a mulberry32 seed and every
// answer computed here from the data.
import { qn, table, label, text, hint, col, data, type DPaper, type DSection, type DPart, type Cell } from "./kit.ts";
import { mulberry32, gauss, round, tolFor, type Rng } from "../lessons/kit.ts";

// ---------- local helpers (as in gen1618.ts) ----------
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
/** A part, dropping any trap that sits too close to the answer (checkPaper rejects those). */
function part(p: DPart): DPart {
  if (!p.traps) return p;
  const tol = tolFor(p);
  const traps = p.traps.filter((t) => Number.isFinite(t.value) && Math.abs(t.value - Number(p.answer)) > tol * 1.5 + 1e-12);
  const q = { ...p };
  if (traps.length) q.traps = traps; else delete q.traps;
  return q;
}
const r2 = (x: number) => round(x, 2);
const r4 = (x: number) => round(x, 4);
const pct = (p: number) => `${round(100 * p, 1)}%`;
const money = (x: number) => `$${x.toFixed(2)}`;
const ABCD = ["A", "B", "C", "D"];
const TYPES = ["Categorical", "Numeric"];
const SUBS = ["Nominal", "Ordinal", "Discrete", "Continuous"];
/** Picks from weighted options. */
function wpick<T>(rng: Rng, xs: readonly T[], ws: readonly number[]): T {
  let u = rng() * sum([...ws]);
  for (let i = 0; i < xs.length; i++) { u -= ws[i]; if (u < 0) return xs[i]; }
  return xs[xs.length - 1];
}
/** Column widths (0-based index → Excel width): C holds labels, D the answers; C..I fit a ~96-character line,
 * so lines on rows that have a table beside them (column J on) never get cut off. */
const WIDTHS = { 2: 24, 3: 14, 4: 12.5, 5: 12.5, 6: 12.5, 7: 12.5, 8: 8 };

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
// Table 1: a streaming service's survey, 10 subscribers (only classified, so no answer depends on the numbers).
const REGIONS = ["Northeast", "South", "Midwest", "West"];
const MOODS = ["Very unhappy", "Unhappy", "Neutral", "Happy", "Very happy"];
const GENRES = ["Drama", "Comedy", "Crime", "Reality", "Documentary", "Sci-fi"];
const N1 = 10;
const T1 = (() => {
  const rng = mulberry32(202601030);
  return Array.from({ length: N1 }, (_, i) => ({
    id: `S-${String(101 + i * 7)}`,
    region: REGIONS[Math.floor(rng() * 4)],
    hours: round(Math.max(0.5, 11 + 6.5 * gauss(rng)), 1),
    profiles: wpick(rng, [1, 2, 3, 4, 5], [3, 4, 3, 2, 1]),
    mood: wpick(rng, MOODS, [1, 2, 3, 4, 3]),
    genre: wpick(rng, GENRES, [4, 3, 3, 2, 1, 1]),
  }));
})();

// Table 2: a campus bookstore's orders in the first week of term.
const CUST = ["Student", "Faculty", "Staff"] as const;
const CATS = ["Textbook", "Stationery", "Apparel", "Snacks"] as const;
const PAYS = ["Credit card", "Campus card", "Cash"] as const;
const N2 = 30, B0 = 5, B9 = B0 + N2 - 1, THR = 40, DISC = 0.15;
type Ord = { id: string; cust: string; cat: string; pay: string; amt: number };
const T2: Ord[] = (() => {
  const rng = mulberry32(202601031);
  const price: Record<string, [number, number]> = { Textbook: [38, 165], Stationery: [2.5, 24], Apparel: [16, 58], Snacks: [1.8, 11] };
  for (let k = 0; k < 20000; k++) {
    const os: Ord[] = Array.from({ length: N2 }, (_, i) => {
      const cat = wpick(rng, CATS, [0.35, 0.25, 0.2, 0.2]);
      const [lo, hi] = price[cat];
      return { id: `B-${2041 + i}`, cust: wpick(rng, CUST, [0.6, 0.2, 0.2]), cat, pay: wpick(rng, PAYS, [0.45, 0.35, 0.2]), amt: round(lo + (hi - lo) * rng(), 2) };
    });
    const n = (f: (o: Ord) => boolean) => os.filter(f).length;
    const tb = n((o) => o.cat === "Textbook"), tbc = n((o) => o.cat === "Textbook" && o.pay === "Campus card");
    if (tb < 7 || tbc < 2 || tbc > tb - 3) continue;
    if (n((o) => o.cat === "Apparel") < 4 || n((o) => o.cat === "Stationery") < 4 || n((o) => o.cat === "Snacks") < 3) continue;
    if (n((o) => o.cust === "Student") < 14 || n((o) => o.cust !== "Student") < 7) continue;
    if (os.some((o) => Math.abs(o.amt - THR) < 0.005)) continue;
    if (!os.some((o) => o.cat === "Apparel" && o.amt > THR)) continue;
    if (os[0].cust !== "Student" || os[1].cust === "Student") continue; // the first rows show both cases of the IF
    return os;
  }
  throw new Error("gen0103: no bookstore data");
})();

// Table 3: a coffee chain's loyalty-card members; Table 4: the tiers (lower limits, sorted ascending).
const TIERS: [number, string][] = [[0, "Bronze"], [300, "Silver"], [800, "Gold"], [1500, "Platinum"]];
const TIER_NAMES = TIERS.map((t) => t[1]);
const tierOf = (p: number) => TIERS.filter((t) => t[0] <= p).slice(-1)[0][1];
const MEMBERS = ["Ana", "Ben", "Chen", "Dara", "Eli", "Femi", "Gia", "Hugo", "Ivy", "Jon", "Kemi", "Luca"];
const T3 = (() => {
  const rng = mulberry32(202601032);
  for (let k = 0; k < 20000; k++) {
    const pts = MEMBERS.map(() => Math.round(2100 * rng() ** 1.3));
    pts[4] = 800; pts[9] = 300; // exactly on a lower limit: approximate match puts them in the higher tier
    if (TIER_NAMES.some((t) => pts.filter((p) => tierOf(p) === t).length < 2)) continue;
    if (pts.some((p, i) => i !== 4 && i !== 9 && TIERS.some((t) => Math.abs(p - t[0]) < 15))) continue;
    return pts;
  }
  throw new Error("gen0103: no member data");
})();

// Table 5: loyalty-card drinks at the chain's four stores, January–June. The Campus store loses its students
// in May and June; Riverside grows fastest.
const STORES = ["Harbor", "Campus", "Station", "Riverside"];
const MONTHS = ["January", "February", "March", "April", "May", "June"];
const T5 = (() => {
  const rng = mulberry32(202601033);
  const base = [2400, 3100, 1900, 1500];
  const shape = [
    [1, 1.02, 1.05, 1.06, 1.09, 1.11],
    [1, 1.03, 1.05, 0.98, 0.8, 0.66],
    [1, 0.99, 1.02, 1.03, 1.04, 1.06],
    [1, 1.06, 1.12, 1.19, 1.26, 1.33],
  ];
  for (let k = 0; k < 20000; k++) {
    const t = base.map((b, s) => shape[s].map((f) => Math.round(b * f * (1 + 0.035 * gauss(rng)))));
    const ch = t.map((x) => x[5] / x[0] - 1);
    if (ch[1] > -0.2 || ch[1] < -0.4) continue;
    if (ch[0] < 0.03 || ch[2] < 0.01) continue;
    if (ch[3] < Math.max(ch[0], ch[2]) + 0.12) continue;
    return t; // t[store][month]
  }
  throw new Error("gen0103: no loyalty data");
})();

// =====================================================================================================
// 1. Types of data [3]  (Lesson 1)
// =====================================================================================================
const types: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  table(c, "J3", "Table 1");
  ["Subscriber", "Region", "Hours watched", "Profiles", "Satisfaction", "Favourite genre"].forEach((h, i) => table(c, `${"JKLMNO"[i]}4`, h));
  col(c, "J", 5, T1.map((s) => s.id), "left"); col(c, "K", 5, T1.map((s) => s.region), "left"); col(c, "L", 5, T1.map((s) => s.hours));
  col(c, "M", 5, T1.map((s) => s.profiles)); col(c, "N", 5, T1.map((s) => s.mood), "left"); col(c, "O", 5, T1.map((s) => s.genre), "left");

  w.say(
    "A streaming service surveyed its subscribers. Table 1 shows the answers of 10 of them:",
    "their region, the hours they watched last week, the number of profiles on their account,",
    "how satisfied they are with the service and their favourite genre.",
  );
  w.skip();
  w.ask(1, "For each variable below type Categorical or Numeric in column D, then type Nominal, Ordinal,", "Discrete or Continuous in column E. [2]");
  table(c, `C${w.row}`, "Variable"); table(c, `D${w.row}`, "Type"); table(c, `E${w.row}`, "Finer type");
  w.skip();
  const VARS: { name: string; t: string; s: string; why: string }[] = [
    { name: "Region", t: "Categorical", s: "Nominal", why: "a region is just a name, with no order (like his US State example)" },
    { name: "Hours watched", t: "Numeric", s: "Continuous", why: "a measurement of time, which can in theory be subdivided again and again (like his average screen time example)" },
    { name: "Profiles", t: "Numeric", s: "Discrete", why: "a count of profiles (2 or 3, never 2.5), so there are gaps (like his number of pets example)" },
    { name: "Satisfaction", t: "Categorical", s: "Ordinal", why: "words with an implicit ranking, Very unhappy < Unhappy < Neutral < Happy < Very happy (like his survey responses example)" },
    { name: "Favourite genre", t: "Categorical", s: "Nominal", why: "a genre is just a name, with no order (like his favorite sport example)" },
  ];
  const q1: DPart[] = [];
  for (const v of VARS) {
    const r = w.row;
    label(c, `C${r}`, v.name);
    q1.push({ label: `${v.name}: categorical or numeric`, cell: `D${r}`, tone: "pink", options: TYPES, answer: v.t, formula: `"${v.t}"`,
      explain: v.t === "Numeric" ? `${v.name} is a number, so it is numeric (quantitative).` : `${v.name} is words or names, so it is categorical.` });
    q1.push({ label: `${v.name}: nominal, ordinal, discrete or continuous`, cell: `E${r}`, tone: "pink", options: SUBS, answer: v.s, formula: `"${v.s}"`,
      explain: `${v.s}: ${v.why}.` });
    w.skip();
  }
  w.skip();
  w.ask(2,
    "A colleague says Region is ordinal, because Excel can sort the regions from A to Z.",
    "Is she right? Explain. [1]",
  );
  const q2 = w.box("Your answer");

  return {
    tab: "Types of data", title: "Types of data",
    items: [
      { kind: "lead", text: "A streaming service surveyed its subscribers. Table 1 shows the answers of 10 of them: their region, the hours they watched last week, the number of profiles on their account, how satisfied they are with the service and their favourite genre." },
      { kind: "q", n: 1, text: "For each variable (Region, Hours watched, Profiles, Satisfaction, Favourite genre) type Categorical or Numeric, then Nominal, Ordinal, Discrete or Continuous.", points: 2 },
      { kind: "q", n: 2, text: "A colleague says Region is ordinal, because Excel can sort the regions from A to Z. Is she right? Explain.", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 10, 10: 11, 11: 13, 12: 9, 13: 13, 14: 15 },
    questions: [
      { n: 1, points: 2, lesson: 1, title: "Classify the survey's variables", parts: q1 },
      { n: 2, points: 1, lesson: 1, title: "Nominal or ordinal?", parts: [
        { label: "Is Region ordinal", cell: q2.cell, box: q2.box, tone: "pink", formula: "",
          answer: "No. Region is nominal: the regions are just names with no natural order, so no region is higher or better than another. Sorting them alphabetically is only an order of the spelling, not a ranking of the categories, unlike Satisfaction, where Very unhappy < Unhappy < … < Very happy.",
          written: [
            "No: Region is nominal",
            "The regions have no natural order or ranking; alphabetical sorting is just spelling, not a ranking of the categories",
            "Ordinal needs categories with a natural ranking, like Satisfaction (Very unhappy < … < Very happy)",
          ],
          explain: "His Lesson 1: nominal categories are names with no order (US State, favourite sport); ordinal ones have an implicit ranking (survey responses). Being sortable A to Z doesn't make a variable ordinal." },
      ] },
    ],
  };
})();

// =====================================================================================================
// 2. Excel skills [11]  (Lesson 2: COUNTA/COUNTIF/COUNTIFS, SUMIF, AVERAGEIF, IF with $, VLOOKUP)
// =====================================================================================================
const excel: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const rg = (L: string) => `${L}${B0}:${L}${B9}`;
  table(c, "J3", "Table 2");
  ["Order", "Customer", "Category", "Payment", "Amount ($)", "Amount paid ($)"].forEach((h, i) => table(c, `${"JKLMNO"[i]}4`, h, i >= 4 ? "center" : "left"));
  col(c, "J", B0, T2.map((o) => o.id), "left"); col(c, "K", B0, T2.map((o) => o.cust), "left"); col(c, "L", B0, T2.map((o) => o.cat), "left");
  col(c, "M", B0, T2.map((o) => o.pay), "left"); col(c, "N", B0, T2.map((o) => o.amt));

  // ---- numbers ----
  const n = (f: (o: Ord) => boolean) => T2.filter(f).length;
  const amts = T2.map((o) => o.amt);
  const nTb = n((o) => o.cat === "Textbook"), nOver = n((o) => o.amt > THR), nTbc = n((o) => o.cat === "Textbook" && o.pay === "Campus card");
  const nCampus = n((o) => o.pay === "Campus card");
  const app = T2.filter((o) => o.cat === "Apparel").map((o) => o.amt), sta = T2.filter((o) => o.cat === "Stationery").map((o) => o.amt);
  const totApp = sum(app), avgSta = mean(sta);

  // ---- Q3, Q4 ----
  w.say(
    "A campus bookstore records every order. Table 2 shows 30 orders from the first week of term:",
    "who placed the order, what was bought, how it was paid for and the amount in dollars.",
    "Answer the questions below with Excel formulas that refer to Table 2.",
  );
  w.skip();
  w.ask(3,
    "How many orders are in Table 2, and how many of them were for textbooks? How many orders were",
    `for more than $${THR}, and how many textbook orders were paid with a campus card? [3]`,
  );
  const q3 = { n: w.ans("Number of orders"), tb: w.ans("Textbook orders"), over: w.ans(`Orders over $${THR}`), tbc: w.ans("Campus-card textbooks") };
  w.skip();
  w.ask(4, "What is the total amount of the apparel orders, and the average amount of a stationery", "order? [2]");
  const q4 = { tot: w.ans("Total apparel ($)"), avg: w.ans("Average stationery ($)") };
  w.skip();
  // ---- Q5 ----
  w.ask(5,
    `For the total in Question 4 a classmate typed =SUMIF(${rg("N")},"Apparel",${rg("L")}) and got 0.`,
    "Explain what went wrong and what the formula should be. [1]",
  );
  const q5 = w.box("Your answer", 3);
  w.skip();
  // ---- Q6 ----
  w.say("Students get a discount on every order; faculty and staff pay the amount shown.", "The discount rate is given in the cell below.");
  const dr = w.row;
  label(c, `C${dr}`, "Student discount"); data(c, `D${dr}`, DISC);
  w.skip(2);
  w.ask(6, "Complete the Amount paid column of Table 2 (column O) with one IF formula in O5,", "filled down. [2]");
  w.skip();
  // ---- Q7 ----
  w.ask(7,
    `Explain why your formula in Question 6 must refer to the discount as $D$${dr} rather than D${dr}`,
    `when it is filled down from O5 to O${B9}. [1]`,
  );
  const q7 = w.box("Your answer", 3);
  w.skip();
  // ---- Q8: Tables 3 and 4 beside it ----
  const t3 = Math.max(w.row, B9 + 3);
  while (w.row < t3) w.skip();
  table(c, `J${t3}`, "Table 3"); table(c, `J${t3 + 1}`, "Member"); table(c, `K${t3 + 1}`, "Points", "center"); table(c, `L${t3 + 1}`, "Tier", "center");
  const M0 = t3 + 2;
  col(c, "J", M0, MEMBERS, "left"); col(c, "K", M0, T3);
  table(c, `N${t3}`, "Table 4"); table(c, `N${t3 + 1}`, "Points from", "center"); table(c, `O${t3 + 1}`, "Tier");
  col(c, "N", M0, TIERS.map((t) => t[0])); col(c, "O", M0, TIER_NAMES, "left");
  const LT = `$N$${M0}:$O$${M0 + TIERS.length - 1}`;
  w.say(
    "A coffee chain's loyalty card puts each member in a tier based on the points on their card.",
    `Table 3 shows ${MEMBERS.length} members. Table 4 gives the lowest number of points for each tier:`,
    "a member is Silver with at least 300 points but fewer than 800, Gold with at least 800 but",
    "fewer than 1500, and so on.",
  );
  w.skip();
  w.ask(8, `Complete the Tier column of Table 3 with a VLOOKUP formula in L${M0}, filled down. [2]`);

  const q6: DPart[] = T2.map((o, i) => {
    const r = B0 + i, st = o.cust === "Student", paid = st ? o.amt * (1 - DISC) : o.amt;
    return part({ label: `Amount paid, order ${o.id}`, cell: `O${r}`, tone: "blue", answer: paid, tol: 0.005,
      formula: `=IF(K${r}="Student",N${r}*(1-$D$${dr}),N${r})`,
      explain: i === 0 ? `=IF(K5="Student",N5*(1-$D$${dr}),N5), filled down: a student pays ${money(o.amt)} × (1 − ${DISC}) = ${money(paid)}; the $ keeps the discount cell fixed.`
        : st ? `Student: ${o.amt} × ${1 - DISC} = ${r4(paid)}.` : `${o.cust}: no discount, pays ${o.amt}.`,
      traps: st ? [{ value: o.amt, why: `No discount: if the reference to D${dr} isn't absolute it slides down to an empty cell when filled.` }, { value: o.amt * DISC, why: "That is the discount itself; the amount paid is amount × (1 − discount)." }]
        : [{ value: o.amt * (1 - DISC), why: "Gave the discount to everyone: only students get it." }] });
  });
  const q8: DPart[] = T3.map((p, i) => ({
    label: `Tier, ${MEMBERS[i]}`, cell: `L${M0 + i}`, tone: "blue" as const, options: TIER_NAMES, answer: tierOf(p),
    formula: `=VLOOKUP(K${M0 + i},${LT},2,TRUE)`,
    explain: i === 0 ? `=VLOOKUP(K${M0},${LT},2,TRUE), filled down: TRUE (approximate match) finds the largest "Points from" that is ≤ ${p} and returns the tier beside it, ${tierOf(p)}. The $ signs keep Table 4 fixed.`
      : p === 800 || p === 300 ? `${p} points is exactly a lower limit: approximate match returns ${tierOf(p)} (at least ${p}).` : `${p} points: ${tierOf(p)}.`,
  }));

  return {
    tab: "Excel skills", title: "Excel skills",
    items: [
      { kind: "lead", text: "A campus bookstore records every order. Table 2 shows 30 orders from the first week of term: who placed the order, what was bought, how it was paid for and the amount in dollars. Answer the questions with Excel formulas that refer to Table 2." },
      { kind: "q", n: 3, text: `How many orders are in Table 2, and how many of them were for textbooks? How many orders were for more than $${THR}, and how many textbook orders were paid with a campus card?`, points: 3 },
      { kind: "q", n: 4, text: "What is the total amount of the apparel orders, and the average amount of a stationery order?", points: 2 },
      { kind: "q", n: 5, text: `For the total in Question 4 a classmate typed =SUMIF(${rg("N")},"Apparel",${rg("L")}) and got 0. Explain what went wrong and what the formula should be.`, points: 1 },
      { kind: "lead", text: `Students get a discount of ${100 * DISC}% on every order (given in cell D${dr}); faculty and staff pay the amount shown.` },
      { kind: "q", n: 6, text: "Complete the Amount paid column of Table 2 (column O) with one IF formula in O5, filled down.", points: 2 },
      { kind: "q", n: 7, text: `Explain why your formula in Question 6 must refer to the discount as $D$${dr} rather than D${dr} when it is filled down from O5 to O${B9}.`, points: 1 },
      { kind: "lead", text: `A coffee chain's loyalty card puts each member in a tier based on the points on their card. Table 3 shows ${MEMBERS.length} members. Table 4 gives the lowest number of points for each tier: a member is Silver with at least 300 points but fewer than 800, Gold with at least 800 but fewer than 1500, and so on.` },
      { kind: "q", n: 8, text: `Complete the Tier column of Table 3 with a VLOOKUP formula in L${M0}, filled down.`, points: 2 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 8, 10: 10, 11: 11, 12: 12, 13: 12, 14: 15 },
    questions: [
      { n: 3, points: 3, lesson: 2, title: "COUNTA, COUNTIF and COUNTIFS", parts: [
        part({ label: "Number of orders", cell: q3.n, tone: "blue", answer: N2, tol: 0, formula: `=COUNTA(${rg("J")})`,
          explain: `COUNTA counts the non-empty cells: ${N2} orders (COUNT of the Amount column works too; COUNT of the order numbers gives 0, as they are text).`,
          traps: [{ value: 0, why: "COUNT on the Order column: the order numbers are text, so COUNT ignores them. Use COUNTA." }, { value: N2 + 1, why: "Included the header cell in the range." }] }),
        part({ label: "Textbook orders", cell: q3.tb, tone: "blue", answer: nTb, tol: 0, formula: `=COUNTIF(${rg("L")},"Textbook")`,
          explain: `COUNTIF(range, criterion) with the text in quotes: ${nTb} textbook orders.` }),
        part({ label: `Orders over $${THR}`, cell: q3.over, tone: "blue", answer: nOver, tol: 0, formula: `=COUNTIF(${rg("N")},">${THR}")`,
          explain: `The criterion ">${THR}" goes in quotes because it contains an operator: ${nOver} orders.`,
          traps: [{ value: N2 - nOver, why: `Counted the orders of $${THR} or less ("<${THR}").` }] }),
        part({ label: "Campus-card textbooks", cell: q3.tbc, tone: "blue", answer: nTbc, tol: 0, formula: `=COUNTIFS(${rg("L")},"Textbook",${rg("M")},"Campus card")`,
          explain: `Two conditions, so COUNTIFS (range 1, criterion 1, range 2, criterion 2): ${nTbc} orders.`,
          traps: [{ value: nCampus, why: "Counted every campus-card order: both conditions must hold, so use COUNTIFS." }, { value: nTb, why: "Counted every textbook order: add the payment condition with COUNTIFS." }] }),
      ] },
      { n: 4, points: 2, lesson: 2, title: "SUMIF and AVERAGEIF", parts: [
        part({ label: "Total apparel ($)", cell: q4.tot, tone: "blue", answer: totApp, tol: 0.005, formula: `=SUMIF(${rg("L")},"Apparel",${rg("N")})`,
          explain: `SUMIF(criteria range, criterion, sum range): look for Apparel in the Category column and add the Amounts: ${r2(totApp)}.`,
          traps: [{ value: sum(amts), why: "Added every order: SUMIF only adds the rows whose category is Apparel." }, { value: app.length, why: "That is the number of apparel orders (COUNTIF), not their total." }, { value: mean(app), why: "That is the average apparel order; the question asks for the total." }] }),
        part({ label: "Average stationery ($)", cell: q4.avg, tone: "blue", answer: avgSta, formula: `=AVERAGEIF(${rg("L")},"Stationery",${rg("N")})`,
          explain: `AVERAGEIF works like SUMIF: the mean of the ${sta.length} stationery amounts, ${r4(avgSta)}.`,
          traps: [{ value: mean(amts), why: "Averaged every order: use AVERAGEIF on the Category column." }, { value: sum(sta), why: "That is the stationery total (SUMIF); divide by the number of stationery orders, or use AVERAGEIF." }] }),
      ] },
      { n: 5, points: 1, lesson: 2, title: "The order of SUMIF's arguments", parts: [
        { label: "What went wrong", cell: q5.cell, box: q5.box, tone: "pink", formula: "",
          answer: `SUMIF's arguments are (criteria range, criterion, sum range). The classmate swapped the ranges, so Excel looked for the word "Apparel" in the Amount column, which only holds numbers; nothing matched, so the sum is 0. It should be =SUMIF(${rg("L")},"Apparel",${rg("N")}), which gives ${r2(totApp)}.`,
          written: [
            "SUMIF is (criteria range, criterion, sum range): the column searched for \"Apparel\" comes first, the column added up last",
            `The ranges are swapped: Excel looked for "Apparel" in the Amount column (${rg("N")}), which only holds numbers, so nothing matched and the sum is 0`,
            `Correct formula: =SUMIF(${rg("L")},"Apparel",${rg("N")}) = ${r2(totApp)}`,
          ],
          explain: "His watch-list slip: SUMIF's sum range is LAST (SUMIFS and AVERAGEIFS put it first)." },
      ] },
      { n: 6, points: 2, lesson: 2, title: "An IF column with an absolute reference", parts: q6 },
      { n: 7, points: 1, lesson: 2, title: "Why the $ signs", parts: [
        { label: "Why $D$ in the formula", cell: q7.cell, box: q7.box, tone: "pink", formula: "",
          answer: `When a formula is filled down, a relative reference moves with it: D${dr} in O5 would become D${dr + 1} in O6, D${dr + 2} in O7 and so on, cells that are empty or hold other answers. The students in those rows would then get no discount, or a wrong one. $D$${dr} is an absolute reference: it stays on the discount cell in every row, while K5 and N5 move down a row each time as they should.`,
          written: [
            `Filling down moves a relative reference one row at a time: D${dr} would become D${dr + 1}, D${dr + 2}, … in the rows below`,
            "Those cells don't hold the discount (they are empty or hold other answers), so later students get no discount or a wrong amount",
            `The $ signs make $D$${dr} absolute, so every row uses the same discount cell; K5 and N5 stay relative so they move to each order's own row`,
          ],
          explain: "His Midterm 1 syllabus: absolute/relative reference cells and fill accordingly." },
      ] },
      { n: 8, points: 2, lesson: 2, title: "Loyalty tiers with VLOOKUP (approximate match)", parts: q8 },
    ],
  };
})();

// =====================================================================================================
// 3. Charts [7]  (Lesson 3: percentage change, line chart, shares, which chart, pie needs exhaustive)
// =====================================================================================================
const charts: DSection = (() => {
  const c: Record<string, Cell> = {};
  const w = writer(c);
  const SC = ["K", "L", "M", "N"];
  table(c, "J3", "Table 5"); table(c, "J4", "Month");
  STORES.forEach((s, i) => table(c, `${SC[i]}4`, s, "center"));
  col(c, "J", 5, MONTHS, "left");
  STORES.forEach((_, s) => col(c, SC[s], 5, T5[s]));
  table(c, "J12", "Table 6"); table(c, "J13", "Month");
  STORES.forEach((s, i) => table(c, `${SC[i]}13`, s, "center"));
  col(c, "J", 14, MONTHS.slice(1), "left");

  // ---- numbers ----
  const ch = T5.map((x) => x.map((v) => v / x[0] - 1)); // ch[store][month]
  const jun = T5.map((x) => x[5]), junTot = sum(jun);
  const best = ch.map((x) => x[5]).indexOf(Math.max(...ch.map((x) => x[5])));
  const camp = ch[1][5];

  w.say(
    "The coffee chain has four stores. Table 5 shows the number of drinks bought with a loyalty",
    "card at each store in each month from January to June.",
  );
  w.skip();
  w.ask(9,
    "Complete Table 6 to show each store's percentage change since January, given by",
    "(current month/January) − 1, as a decimal (0.05 for a 5% rise). Use one formula in K14,",
    "filled down and across. [2]",
  );
  w.skip();
  w.ask(10,
    "Explain what the June entry for the Campus store in Table 6 means, and say which store's",
    "loyalty-card drinks grew the most, in percentage terms, between January and June. [1]",
  );
  const q10 = w.box("Your answer", 3);
  w.skip();
  w.ask(11, "In the space below produce a chart showing the percentage change of all four stores", "from February to June. [1]");
  hint(c, `D${w.row}`, "Insert your chart for Question 11 here.");
  w.skip(16);
  w.ask(12, "What share of the chain's June loyalty-card drinks was bought at each store? Give each", "share as a decimal (0.25 for a quarter). [1]");
  const q12 = STORES.map((s) => w.ans(`${s} share of June`));
  w.skip();
  w.ask(13,
    "The streaming service in Table 1 (Types of data tab) wants a chart showing how the hours a",
    "subscriber watches per week depend on the number of profiles on their account. Which chart",
    "is most appropriate? [1]",
    "A.   Pie",
    "B.   Bar",
    "C.   Line",
    "D.   Scatter",
  );
  const q13 = w.ans("Answer", "Write A, B, C or D");
  w.skip();
  w.ask(14,
    "The streaming service offers twelve genres. A manager wants a pie chart of the number of",
    "subscribers whose favourite genre is Drama, Comedy, Crime or Reality, the four most popular.",
    "Is a pie chart appropriate? Explain, and say which chart you would use instead. [1]",
  );
  const q14 = w.box("Your answer", 3);

  const q9: DPart[] = [];
  for (let m = 1; m < 6; m++) STORES.forEach((s, i) => {
    const L = SC[i], r = 13 + m, v = ch[i][m];
    q9.push(part({ label: `${s}, ${MONTHS[m]}`, cell: `${L}${r}`, tone: "blue", answer: v, tol: 0.0005, alts: [100 * v], formula: `=${L}${5 + m}/${L}$5-1`,
      explain: m === 1 && i === 0 ? `=K6/K$5-1, filled down and across: the $ keeps row 5 (January) fixed while the column moves to each store. Harbor in February: ${T5[0][1]}/${T5[0][0]} − 1 = ${r4(v)}.`
        : `${T5[i][m]}/${T5[i][0]} − 1 = ${r4(v)} (${pct(v)}).`,
      traps: [
        ...(m > 1 ? [{ value: T5[i][m] / T5[i][m - 1] - 1, why: "Change from the previous month: without the $ the January reference slides down. Keep row 5 fixed with K$5." }] : []),
        { value: T5[i][m] / T5[i][0], why: "Forgot the − 1: that is the ratio, not the change." },
        { value: T5[i][0] / T5[i][m] - 1, why: "Divided the wrong way round: current month over January." },
      ] }));
  });
  const q12p: DPart[] = STORES.map((s, i) => part({ label: `${s} share of June`, cell: q12[i], tone: "blue", answer: jun[i] / junTot, format: "prob",
    formula: `=${SC[i]}10/SUM($K$10:$N$10)`,
    explain: `${s}'s June drinks over the chain's June total: ${jun[i]}/${junTot} = ${r4(jun[i] / junTot)}. The four shares add up to 1.`,
    traps: [{ value: jun[i] / sum(T5[i]), why: "Divided by the store's own January–June total: a share of June is over all four stores in June." }, { value: jun[i] / sum(T5.map((x) => sum(x))), why: "Divided by every drink in the table: use the June row only." }] }));

  const sName = STORES[best];
  return {
    tab: "Charts", title: "Charts",
    items: [
      { kind: "lead", text: "The coffee chain has four stores. Table 5 shows the number of drinks bought with a loyalty card at each store in each month from January to June." },
      { kind: "q", n: 9, text: "Complete Table 6 to show each store's percentage change since January, given by (current month/January) − 1, as a decimal (0.05 for a 5% rise). Use one formula in K14, filled down and across.", points: 2 },
      { kind: "q", n: 10, text: "Explain what the June entry for the Campus store in Table 6 means, and say which store's loyalty-card drinks grew the most, in percentage terms, between January and June.", points: 1 },
      { kind: "q", n: 11, text: "In the space below produce a chart showing the percentage change of all four stores from February to June.", points: 1 },
      { kind: "q", n: 12, text: "What share of the chain's June loyalty-card drinks was bought at each store? Give each share as a decimal (0.25 for a quarter).", points: 1 },
      { kind: "q", n: 13, text: "The streaming service in Table 1 wants a chart showing how the hours a subscriber watches per week depend on the number of profiles on their account. Which chart is most appropriate? A. Pie. B. Bar. C. Line. D. Scatter.", points: 1 },
      { kind: "q", n: 14, text: "The streaming service offers twelve genres. A manager wants a pie chart of the number of subscribers whose favourite genre is Drama, Comedy, Crime or Reality, the four most popular. Is a pie chart appropriate? Explain, and say which chart you would use instead.", points: 1 },
    ],
    cells: c, widths: { ...WIDTHS, 9: 10, 10: 10, 11: 10, 12: 10, 13: 10 },
    questions: [
      { n: 9, points: 2, lesson: 3, title: "Percentage change since January", parts: q9 },
      { n: 10, points: 1, lesson: 3, title: "What a percentage change means", parts: [
        { label: "What the Campus June entry means", cell: q10.cell, box: q10.box, tone: "pink", formula: "",
          answer: `The Campus entry for June is ${r4(camp)}: the Campus store sold ${pct(-camp)} fewer loyalty-card drinks in June (${T5[1][5]}) than in January (${T5[1][0]}). It compares June with January, not with May. ${sName} grew the most: ${pct(ch[best][5])} more loyalty drinks in June than in January (${T5[best][0]} to ${T5[best][5]}).`,
          written: [
            `Campus June = ${r4(camp)}: about ${pct(-camp)} FEWER loyalty-card drinks in June (${T5[1][5]}) than in January (${T5[1][0]}), a fall (negative)`,
            "It is measured against January (the base month), not against the month before",
            `${sName} grew the most, by about ${pct(ch[best][5])} (${T5[best][0]} to ${T5[best][5]})`,
          ],
          explain: "A percentage change is (new/base) − 1: a negative value is a fall, and here the base is always January." },
      ] },
      { n: 11, points: 1, lesson: 3, title: "Line chart of the percentage changes", parts: [],
        unmarked: "A line chart of Table 6: the months February–June on the horizontal axis (time is numeric and continuous, so line), one line per store (4 lines) with a legend naming the stores, a concise title (e.g. \"Change in loyalty-card drinks since January\") and axis titles (\"Month\", \"Percentage change since January\"). Not a pie (not shares of a whole) and not a bar chart of the raw counts. Like his Fall 2025 Exam 1 Q1(b)." },
      { n: 12, points: 1, lesson: 3, title: "Each store's share of June", parts: q12p },
      { n: 13, points: 1, lesson: 3, title: "Which chart: scatter", parts: [
        { label: "Which chart", cell: q13, tone: "pink", options: ABCD, answer: "D", formula: "\"D\"",
          explain: "Hours watched depends on the number of profiles, so profiles is the independent variable X. It is numeric and discrete, and his table says: X numeric, discrete → scatter (like his Nobel prizes against population). Pie and bar need a categorical X; line is for a continuous X such as time." },
      ] },
      { n: 14, points: 1, lesson: 3, title: "A pie chart needs an exhaustive list", parts: [
        { label: "Is a pie chart appropriate", cell: q14.cell, box: q14.box, tone: "pink", formula: "",
          answer: "No. A pie chart needs X categorical and exhaustive, so that the slices make up the whole. Four of the twelve genres leave out the subscribers whose favourite is one of the other eight, so the slices would overstate each genre's share. Use a bar chart (X is categorical), with a title and a vertical axis titled \"Number of subscribers\".",
          written: [
            "No: a pie chart needs X to be categorical AND exhaustive (all the data included, so the slices make the whole)",
            "Four of twelve genres is not exhaustive: the subscribers who prefer the other eight genres are missing, so each slice's share would be overstated",
            "Use a bar chart (X = genre is categorical), with a title and an axis title such as \"Number of subscribers\"",
          ],
          explain: "His Bar sheet: \"This list is not exhaustive … therefore a pie chart is not appropriate\"." },
      ] },
    ],
  };
})();

export const GEN_0103: DPaper = {
  id: "dx:gen0103",
  title: "Practice exam: Lessons 1–3",
  header: "AQM1000, Fall 2026, Practice exam on Lessons 1–3 (AQM Prep)",
  file: "AQM-Practice-exam-L01-03",
  minutes: 30,
  inSheet: true,
  instructions: [
    "This exam is 30 minutes long.",
    "Your answers are to be inputted in the Excel file provided.",
    "Answers should be inputted into the designated cells.",
    "Do not move the location of an answer cell in the spreadsheet.",
    "Do not rename sheets.",
    "Do not round numerical answers, leave them as exact as possible.",
    "Failure to adhere to the above instructions will result in you losing points.",
  ],
  sections: [types, excel, charts],
};
