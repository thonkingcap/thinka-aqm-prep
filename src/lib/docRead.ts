// Files for Dr Phil: an Excel workbook, Word document or CSV/text file chosen in the chat is read on
// this device and turned into plain text (every sheet's cells with their formulas; the document's
// paragraphs and tables), which goes to Claude inside the student's message. Nothing is uploaded
// anywhere else. Runs in the browser and in Node tests (no DOMParser).
import { unzipSync, strFromU8 } from "fflate";
import { readXlsx, type CellVal } from "./xlsxRead.ts";

export type DocFile = { name: string; kind: "excel" | "word" | "text"; text: string; truncated: boolean };

export const MAX_DOCS = 3;
/** Characters of text per file sent to Claude (about 15k tokens); the rest is cut with a note. */
export const MAX_DOC_CHARS = 60_000;
const MAX_BYTES = 20 * 1024 * 1024;

export const DOC_ACCEPT = ".xlsx,.xlsm,.docx,.csv,.txt,.tsv,.md";

export function isDocName(name: string): boolean {
  return /\.(xlsx|xlsm|xls|docx|doc|csv|txt|tsv|md|numbers|pages)$/i.test(name);
}

const ext = (name: string) => (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? "").toLowerCase();

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
function decode(s: string): string {
  if (!s.includes("&")) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(cp); } catch { return m; }
    }
    return ENTITIES[e] ?? m;
  });
}

// ---------- Excel ----------
function colNum(c: string): number { let n = 0; for (const ch of c) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
function split(addr: string): [number, number] {
  const m = /^([A-Z]+)(\d+)$/.exec(addr);
  return m ? [Number(m[2]), colNum(m[1])] : [0, 0];
}
function show(v: CellVal): string {
  if (v === null) return "";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(10)));
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return JSON.stringify(v);
}

/** Every sheet, row by row: `B7: 0.0312 ← =T.DIST(B6,B4,TRUE)`. Empty cells are left out. */
export function workbookText(bytes: Uint8Array): string {
  const wb = readXlsx(bytes);
  const out: string[] = [];
  for (const name of wb.sheetOrder) {
    const cells = wb.sheets[name] ?? {};
    const formulas = wb.formulas?.[name] ?? {};
    const addrs = [...new Set([...Object.keys(cells), ...Object.keys(formulas)])]
      .filter((a) => /^[A-Z]+\d+$/.test(a) && ((cells[a] !== null && cells[a] !== undefined && cells[a] !== "") || formulas[a]))
      .sort((a, b) => { const [ra, ca] = split(a), [rb, cb] = split(b); return ra - rb || ca - cb; });
    out.push(`## Sheet "${name}"${addrs.length ? "" : " (empty)"}`);
    let row = -1;
    let line: string[] = [];
    const flush = () => { if (line.length) out.push(line.join(" | ")); line = []; };
    for (const a of addrs) {
      const r = split(a)[0];
      if (r !== row) { flush(); row = r; }
      const f = formulas[a];
      line.push(`${a}: ${show(cells[a] ?? null)}${f ? ` ← ${f}` : ""}`);
    }
    flush();
    out.push("");
  }
  return out.join("\n").trim();
}

// ---------- Word ----------
/** Paragraphs and tables of word/document.xml (plus footnotes), tables as `cell | cell` rows. */
export function docxText(bytes: Uint8Array): string {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes, { filter: (f) => /^word\/(document|footnotes|endnotes)\.xml$/.test(f.name) }); } catch { throw new Error(NOT_DOCX); }
  const main = files["word/document.xml"];
  if (!main) throw new Error(NOT_DOCX);
  const parts = [strFromU8(main)];
  for (const extra of ["word/footnotes.xml", "word/endnotes.xml"]) if (files[extra]) parts.push(strFromU8(files[extra]));
  return parts.map(wordXmlText).filter(Boolean).join("\n\n— Notes —\n");
}

function wordXmlText(xml: string): string {
  const body = xml
    // Field codes, deleted text and phonetic guides aren't what the reader sees.
    .replace(/<w:instrText\b[^>]*>[\s\S]*?<\/w:instrText>/g, "")
    .replace(/<w:delText\b[^>]*>[\s\S]*?<\/w:delText>/g, "")
    .replace(/<w:del\b[^>]*>[\s\S]*?<\/w:del>/g, "")
    .replace(/<w:footnoteReference\b[^>]*\/>/g, "[note]")
    .replace(/<w:drawing\b[\s\S]*?<\/w:drawing>/g, "[picture]")
    .replace(/<w:pict\b[\s\S]*?<\/w:pict>/g, "[picture]")
    .replace(/<w:(tab|ptab)\b[^>]*\/>/g, "\t")
    .replace(/<w:(br|cr)\b[^>]*\/>/g, "\n")
    .replace(/<w:numPr\b[\s\S]*?<\/w:numPr>/g, "• ")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tc>/g, " | ")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<\/w:tbl>/g, "\n")
    // Equations: Word stores their text in m:t, which survives the strip below.
    .replace(/<[^>]+>/g, "");
  return decode(body)
    .split("\n")
    .map((l) => l.replace(/ \| $/, "").replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ---------- public ----------
const NOT_DOCX = "We couldn't read that Word file. In Word use File → Save As → Word Document (.docx), then attach that.";
const OLD_XLS = "That's an old-style Excel file (.xls). In Excel use File → Save As → Excel Workbook (.xlsx), then attach that.";
const OLD_DOC = "That's an old-style Word file (.doc). In Word use File → Save As → Word Document (.docx), then attach that.";
const MAC_APP = "Dr Phil reads Excel (.xlsx) and Word (.docx) files. Export it from Numbers or Pages as Excel or Word first.";

/** Reads one chosen file into text Claude can read. Throws a plain-English message when it can't. */
export function readDoc(name: string, bytes: Uint8Array): DocFile {
  if (bytes.length > MAX_BYTES) throw new Error(`${name} is over 20 MB. Attach a smaller file.`);
  const e = ext(name);
  let kind: DocFile["kind"];
  let text: string;
  if (e === "xls") throw new Error(OLD_XLS);
  if (e === "doc") throw new Error(OLD_DOC);
  if (e === "numbers" || e === "pages") throw new Error(MAC_APP);
  if (e === "xlsx" || e === "xlsm") { kind = "excel"; text = workbookText(bytes); }
  else if (e === "docx") { kind = "word"; text = docxText(bytes); }
  else if (e === "csv" || e === "tsv" || e === "txt" || e === "md") { kind = "text"; text = new TextDecoder().decode(bytes).replace(/^﻿/, "").trim(); }
  else throw new Error(`Dr Phil can read Excel (.xlsx), Word (.docx), CSV and text files, not .${e || "?"} files.`);
  if (!text) text = "(the file is empty)";
  const truncated = text.length > MAX_DOC_CHARS;
  return { name, kind, text: truncated ? text.slice(0, MAX_DOC_CHARS) : text, truncated };
}

/** The text block sent to Claude for one attached file. */
export function docBlock(d: DocFile): string {
  const what = d.kind === "excel"
    ? "Excel workbook. Each line is one row; cells read `address: value`, with `← =formula` when the cell holds a formula (the value is Excel's last calculated result)."
    : d.kind === "word" ? "Word document, as text. Tables are rows of `cell | cell`; [picture] marks an image that isn't included." : "Text file.";
  return `<attached_file name=${JSON.stringify(d.name)}>\n${what}\n\n${d.text}${d.truncated ? "\n\n[…the file is longer; only the first part was included]" : ""}\n</attached_file>`;
}
