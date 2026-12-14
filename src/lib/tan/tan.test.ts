// Tan-task workbooks: every download carries its id and blank answer cells, the key's answers score full marks,
// blanks score nothing, and short answers match the professor's wording variants.
import { readFileSync } from "node:fs";
import { readXlsx, type ReadWorkbook } from "../xlsxRead.ts";
import { gradeWorkbook, setTanGrader } from "../grade.ts";
import { gradeTan, sameShort } from "./grade.ts";
import { TAN_ANSWERS } from "./answers.ts";
import { TAN_GROUPS } from "./meta.ts";
import { TAN_CODES, isSiteRoute } from "../siteRoutes.ts";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };
setTanGrader(gradeTan);

ok(TAN_GROUPS.length === 12 && TAN_CODES.length === 12, "12 groups");
for (const g of TAN_GROUPS) {
  ok(TAN_CODES.includes(`tan${g.code}`) && isSiteRoute(`#/generate/tan${g.code}`), `route tan${g.code}`);
  const A = TAN_ANSWERS[g.code];
  ok(!!A && A.questions.length === g.tabs.length, `${g.code} answers`);
  const wb = readXlsx(new Uint8Array(readFileSync(new URL(`../../../public/tan/tan${g.code}.xlsx`, import.meta.url))));
  ok(wb.thinkaId === `tan:${g.code}`, `${g.code} id ${wb.thinkaId}`);
  readXlsx(new Uint8Array(readFileSync(new URL(`../../../public/tan/tan${g.code}-key.xlsx`, import.meta.url))));
  const cellsOf = (p: (typeof A.questions)[0]["parts"][0]) => p.cells ?? [p.cell!];
  for (const q of A.questions) {
    ok(!!wb.sheets[q.tab], `${g.code} tab ${q.tab}`);
    for (const p of q.parts) for (const c of cellsOf(p)) { const v = wb.sheets[q.tab]?.[c]; ok(v === undefined || v === "" || (typeof v === "string" && v.includes("?")), `${g.code} ${q.tab}!${c} not blank in the download: ${v}`); }
  }
  // Blank upload: nothing earned.
  const blank = gradeWorkbook(wb);
  ok(blank.kind === "tan" && blank.got === 0 && blank.total === g.parts, `${g.code} blank ${blank.got}/${blank.total}`);
  // Filled with the key's values: full marks except the written answers (Dr Phil marks those).
  const filled: ReadWorkbook = { ...wb, sheets: Object.fromEntries(Object.entries(wb.sheets).map(([k, v]) => [k, { ...v }])) };
  let written = 0;
  for (const q of A.questions) for (const p of q.parts) {
    if (p.kind === "column") p.cells!.forEach((c, i) => { filled.sheets[q.tab][c] = p.answers![i]; });
    else filled.sheets[q.tab][p.cell!] = p.answer!;
    if (p.kind === "written") written++;
  }
  const full = gradeWorkbook(filled);
  ok(full.got === full.total - written, `${g.code} key values score ${full.got}/${full.total} (written ${written})`);
  ok(full.questions.every((q) => q.parts.every((p) => p.ok || p.status === "written")), `${g.code} every non-written part right`);
}

// A hand-typed 2-decimal number that isn't exact is "rounded", like class.
{
  const g = TAN_GROUPS[2], A = TAN_ANSWERS[g.code];
  const wb = readXlsx(new Uint8Array(readFileSync(new URL(`../../../public/tan/tan${g.code}.xlsx`, import.meta.url))));
  const q = A.questions[0], p = q.parts.find((x) => x.kind === "number" && Math.abs(Number(x.answer) * 100 % 1) > 0.01)!;
  wb.sheets[q.tab][p.cell!] = Math.round(Number(p.answer) * 100) / 100;
  const r = gradeWorkbook(wb).questions[0].parts.find((x) => x.cell === p.cell)!;
  ok(!r.ok && r.roundedTo === 2, `rounded ${p.cell} → ${r.status} ${r.roundedTo}`);
}
ok(sameShort("Reject H0", "Reject H₀") && sameShort("fail to reject h0.", "Do not reject H₀") && !sameShort("Reject H₀", "Do not reject H₀"), "short answer variants");

console.log(fails ? `${fails} tan check(s) failed` : `tan: ${TAN_GROUPS.length} sets, downloads blank, keys score full, blanks score 0`);
process.exit(fails ? 1 : 0);
