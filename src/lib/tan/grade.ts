// Marks an uploaded tan-task workbook (id "tan:NN"): every yellow cell against the answer worked out when the
// set was built. Numbers follow the site's rule (the underlying value counts; a hand-typed 2-decimal number is
// "rounded"); short answers ("Reject H₀", "Yes", "Restock 4") must match; a column filled down counts as one
// part, right when every row is; longer written answers go to Dr Phil or self-marking with the model answer.
import type { ReadWorkbook, CellVal } from "../xlsxRead.ts";
import { gradeCell, type PartGrade, type QuestionGrade, type WorkbookGrade } from "../grade.ts";
import type { Part, Question } from "../practice.ts";
import { TAN_ANSWERS, type TanPart } from "./answers.ts";

export const isTanId = (id: string | null | undefined) => /^tan:\d\d$/.test((id ?? "").trim());

const tolFor = (x: number) => Math.max(1e-9, 1e-6 * Math.abs(x));

/** "Reject H₀" = "reject h0" = "Reject H0."; "fail to reject" = "do not reject". */
export function sameShort(a: string, b: string): boolean {
  const n = (s: string) => s.toLowerCase().replace(/₀/g, "0").replace(/₁/g, "1").replace(/fail(ed)? to reject/g, "do not reject")
    .replace(/don't/g, "do not").replace(/[\s.,'"’()!:;]/g, "");
  return n(a) === n(b);
}

function badCell(v: CellVal | undefined): Omit<PartGrade, "part" | "cell" | "points" | "got"> | null {
  if (v === undefined || v === "") return { ok: false, status: "blank", mine: "Blank", answer: "" };
  if (v === null) return { ok: false, status: "nocache", mine: "A formula with no saved result", answer: "" };
  if (typeof v === "string" && v.startsWith("#")) return { ok: false, status: "error", mine: `Excel error ${v}`, answer: "" };
  return null;
}

function markPart(p: TanPart, id: string, cells: Record<string, CellVal> | undefined): PartGrade {
  const explain = p.excel ? "The answer key's formula is above; the KEY tab of the answer workbook shows it in place." : "";
  if (p.kind === "column") {
    const list = p.cells!, ans = p.answers!;
    const part: Part = { id, label: p.label, kind: "number", answer: ans[0], tol: tolFor(ans[0]), excel: p.excel, explain: `Fill the formula down all ${list.length} rows (${list[0]}:${list[list.length - 1]}).` };
    let right = 0, blank = 0;
    let first: { c: string; mine: string; answer: string } | null = null;
    list.forEach((c, i) => {
      const r = gradeCell(cells?.[c], { ...part, answer: ans[i], tol: tolFor(ans[i]) });
      if (r.ok) right++;
      else { if (r.status === "blank") blank++; first ??= { c, mine: r.mine, answer: r.answer }; }
    });
    const ok = right === list.length;
    const range = `${list[0]}:${list[list.length - 1]}`;
    return {
      part, cell: range, tab: undefined, points: 1, got: ok ? 1 : 0, ok,
      status: ok ? "right" : blank === list.length ? "blank" : "wrong",
      mine: ok ? `All ${list.length} rows right` : blank === list.length ? "Blank" : `${right} of ${list.length} rows right · ${first!.c}: ${first!.mine}`,
      answer: ok ? `${list.length} rows` : `${first!.c}: ${first!.answer}`,
    };
  }
  const v = cells?.[p.cell!];
  if (p.kind === "number") {
    const ans = Number(p.answer);
    const part: Part = { id, label: p.label, kind: "number", answer: ans, tol: tolFor(ans), excel: p.excel, explain };
    const r = gradeCell(v, part);
    return { ...r, part, cell: p.cell!, points: 1, got: r.ok ? 1 : 0 };
  }
  if (p.kind === "short") {
    const answer = String(p.answer);
    const part: Part = { id, label: p.label, kind: "choice", answer, excel: p.excel || `Type: ${answer}`, explain };
    const bad = badCell(v);
    if (bad) return { ...bad, answer, part, cell: p.cell!, points: 1, got: 0 };
    const mine = typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : String(v);
    const ok = sameShort(mine, answer) || (typeof v === "number" && !Number.isNaN(Number(answer)) && Math.abs(v - Number(answer)) <= tolFor(Number(answer)));
    return { ok, status: ok ? "right" : "wrong", mine, answer, part, cell: p.cell!, points: 1, got: ok ? 1 : 0 };
  }
  // written: Dr Phil (or the student) marks it against the model answer
  const part: Part = { id, label: p.label, kind: "text", answer: String(p.answer), excel: "", explain: "" };
  const r = gradeCell(v, part);
  return { ...r, part, cell: p.cell!, points: 1, got: 0 };
}

export function gradeTan(wb: ReadWorkbook): WorkbookGrade {
  const code = (wb.thinkaId ?? "").trim().slice(4);
  const A = TAN_ANSWERS[code];
  if (!A) throw new Error("This tan-task workbook isn't one the site knows. Download it again from Practice → Tan tasks.");
  const notes: string[] = [];
  const questions: QuestionGrade[] = A.questions.map((q, qi) => {
    const cells = wb.sheets[q.tab];
    if (!cells) notes.push(`The tab "${q.tab}" is missing, so its answers count as blank. Don't rename the tabs.`);
    const parts = q.parts.map((p, pi) => ({ ...markPart(p, String(pi + 1), cells), tab: q.tab }));
    const question: Question = {
      id: `tan:${code}:${qi + 1}`, seed: 0, kind: "concept", topic: `lesson:${A.lesson}:${A.title}` as Question["topic"],
      title: q.tab.replace(/^T\d\d /, ""), prompt: "", parts: parts.map((p) => p.part),
    };
    const got = parts.reduce((s, x) => s + x.got, 0);
    return { q: question, index: qi, sheetFound: !!cells, parts, got, total: parts.length };
  });
  const got = questions.reduce((s, q) => s + q.got, 0);
  const total = questions.reduce((s, q) => s + q.total, 0);
  return { kind: "tan", n: Number(code), id: `tan:${code}`, title: `Tan tasks: ${A.title}`, questions, got, total, notes };
}
