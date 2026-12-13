// Claude's second look: the site must verify every finding before a score moves (no network: findings are faked).
import type { ReadWorkbook, CellVal } from "./xlsxRead.ts";
import { gradeDiag } from "./diag/mark.ts";
import { diagById } from "./diag/index.ts";
import { applyCheck, checkId, checkPrompt, parseCheck, nearbyCells, splitAddr } from "./gradeCheck.ts";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };

const P = diagById("dx:final60")!;
ok(!!P, "dx:final60 exists");
// A perfect sheet: every non-live, non-written answer in its cell, given as a formula result.
const sheets: Record<string, Record<string, CellVal>> = {};
const formulas: Record<string, Record<string, string>> = {};
type Spot = { tab: string; cell: string; answer: number | string; choice: boolean; options?: string[] };
const spots: Spot[] = [];
for (const s of P.sections) {
  sheets[s.tab] = {}; formulas[s.tab] = {};
  for (const [a, c] of Object.entries(s.cells)) if (c.v !== undefined && c.v !== null) sheets[s.tab][a] = c.v as CellVal;
  for (const [a, c] of Object.entries(s.example ?? {})) if (c.v !== undefined && c.v !== null) sheets[s.tab][a] = c.v as CellVal;
  for (const q of s.questions) for (const p of q.parts) {
    if (p.written || p.live) continue;
    sheets[s.tab][p.cell] = p.answer as CellVal;
    formulas[s.tab][p.cell] = p.formula || "=1";
    spots.push({ tab: s.tab, cell: p.cell, answer: p.answer as number | string, choice: !!p.options, options: p.options });
  }
}
const wb: ReadWorkbook = { sheets, sheetOrder: Object.keys(sheets), thinkaId: P.id, formulas };
const base = gradeDiag(wb, P);

// Find a number spot whose next row down is empty, and a choice spot.
const num = spots.find((x) => !x.choice && typeof x.answer === "number" && (() => { const at = splitAddr(x.cell)!; return sheets[x.tab][x.cell.replace(/\d+$/, String(at.r + 1))] === undefined; })())!;
const choice = spots.find((x) => x.choice && x.options && x.options.length >= 2)!;
ok(!!num && !!choice, "found a number spot and a choice spot");
const below = num.cell.replace(/\d+$/, String(splitAddr(num.cell)!.r + 1));

// The student: number answer typed one row down; a choice answer in words the site's matcher doesn't take.
sheets[num.tab][below] = sheets[num.tab][num.cell];
delete sheets[num.tab][num.cell];
sheets[choice.tab][choice.cell] = "zzz-unrecognised";
const g = gradeDiag(wb, P);
const find = (tab: string, cell: string) => {
  for (const q of g.questions) for (const p of q.parts) if (p.tab === tab && p.cell === cell) return { q, p };
  return null;
};
const n = find(num.tab, num.cell)!, c = find(choice.tab, choice.cell)!;
ok(!!n && !n.p.ok && n.p.status === "blank", "moved answer is marked blank by the site");
ok(!!c && !c.p.ok, "unrecognised choice is marked wrong");
ok(Math.abs(base.got - g.got - n.p.points - c.p.points) < 1e-9, "two parts lost");

// The prompt carries the moved value next to the answer cell.
const prompt = checkPrompt(g, wb);
ok(prompt.includes(`${below}=`), "prompt shows the cell the answer moved to");
ok(prompt.includes(checkId(n.q, n.p)), "prompt lists the part id");
ok(nearbyCells(wb, num.tab, [num.cell]).length > 0, "nearby cells");

// A right part with a formula, for the "hardcoded" check.
const right = g.questions.flatMap((q) => q.parts.map((p) => ({ q, p }))).find((x) => x.p.ok && x.p.tab)!;

const ids = g.questions.flatMap((q) => q.parts.map((p) => checkId(q, p)));
const res = parseCheck({
  summary: "Two answers sit outside their cells.",
  findings: [
    { id: checkId(n.q, n.p), kind: "moved", cell: below, note: "Your answer is one row down." },
    { id: checkId(c.q, c.p), kind: "equivalent", note: "Same meaning." },
    { id: checkId(right.q, right.p), kind: "hardcoded", note: "Typed by hand." }, // has a formula: dropped
    { id: checkId(right.q, right.p), kind: "moved", cell: "A1", note: "nonsense" }, // already right: ignored
    { id: "q999:z", kind: "moved", cell: "B2", note: "unknown id" }, // dropped by parseCheck
    { id: checkId(n.q, n.p), kind: "banana", note: "bad kind" }, // dropped by parseCheck
  ],
}, ids);
ok(res.findings.length === 4, `parseCheck keeps valid findings (got ${res.findings.length})`);
const a = applyCheck(g, wb, res);
ok(a.credited === 1, `only the verified moved answer is credited (got ${a.credited})`);
ok(Math.abs(a.g.got - (base.got - c.p.points)) < 1e-9, `score: perfect minus the choice part (${a.g.got} vs ${base.got - c.p.points})`);
ok(g.got < a.g.got, "input grade not changed in place");
ok(a.flags === 1, `"equivalent" is a flag, and a hardcoded flag on a cell with a formula is dropped (flags ${a.flags})`);
ok(!a.g.questions.flatMap((q) => q.parts).find((x) => x.cell === c.p.cell && x.tab === c.p.tab)?.ok, "an equivalent choice is never credited");

// A false "moved" claim (the cell doesn't hold the answer) earns nothing.
const lie = applyCheck(g, wb, { summary: "", findings: [{ id: checkId(n.q, n.p), kind: "moved", cell: "B1", note: "x" }] });
ok(lie.credited === 0 && lie.g.got === g.got, "a false moved claim is rejected");
// "Equivalent" never applies to numbers.
const numEq = applyCheck(g, wb, { summary: "", findings: [{ id: checkId(n.q, n.p), kind: "equivalent", note: "x" }] });
ok(numEq.credited === 0, "equivalent is refused for a number part");
// Hardcoded stands when there is no formula.
delete formulas[right.p.tab!][right.p.cell];
const hc = applyCheck(g, wb, { summary: "", findings: [{ id: checkId(right.q, right.p), kind: "hardcoded", note: "Typed by hand." }] });
ok(hc.flags === 1 && hc.g.got === g.got, "hardcoded flag kept, score unchanged");

console.log(fails ? `${fails} FAILED` : "PASS gradeCheck");
process.exit(fails ? 1 : 0);
