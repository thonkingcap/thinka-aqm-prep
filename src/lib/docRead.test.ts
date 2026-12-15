// Files attached in Dr Phil's chat are read into text: the professor's blank workbook and the exam paper template.
import { readFileSync } from "node:fs";
import { readDoc, docBlock, MAX_DOC_CHARS } from "./docRead.ts";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error("FAIL:", m); } };

const wb = readDoc("exam3-blank.xlsx", new Uint8Array(readFileSync(new URL("../../public/exam3-blank.xlsx", import.meta.url))));
ok(wb.kind === "excel", "xlsx is excel");
ok(wb.text.includes('## Sheet "Confidence intervals"'), "sheet heading");
ok(/D3: "alpha"/.test(wb.text), "label cell read");
ok(/D12: 61\.4/.test(wb.text), "number cell read");

const doc = readDoc("paper.docx", new Uint8Array(readFileSync(new URL("../../public/exam-paper-template.docx", import.meta.url))));
ok(doc.kind === "word" && doc.text.length > 0, "docx read");
ok(!/<w:/.test(doc.text), "no XML left in Word text");

const csv = readDoc("data.csv", new TextEncoder().encode("\uFEFFx,y\n1,2\n"));
ok(csv.kind === "text" && csv.text === "x,y\n1,2", "csv read, BOM dropped");
const long = readDoc("big.txt", new TextEncoder().encode("a".repeat(MAX_DOC_CHARS + 10)));
ok(long.truncated && docBlock(long).includes("only the first part"), "long file cut with a note");

for (const [name, bytes] of [["old.xls", new Uint8Array(8)], ["old.doc", new Uint8Array(8)], ["x.pdf", new Uint8Array(8)], ["bad.docx", new Uint8Array(8)]] as const) {
  let msg = "";
  try { readDoc(name, bytes); } catch (e) { msg = (e as Error).message; }
  ok(msg.length > 0 && !/undefined/.test(msg), `${name} refused with a plain message`);
}

console.log(fails ? `FAIL: ${fails}` : "PASS: attached files, 0 failures");
if (fails) process.exit(1);
