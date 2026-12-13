// A snapshot of the student's own sheet around a missed answer: shown in review mode as a grid, and drawn
// to a PNG so Dr Phil sees exactly what the student typed (sent like a pasted screenshot).
import type { ReadWorkbook, CellVal } from "./xlsxRead.ts";
import { splitAddr } from "./gradeCheck.ts";
import type { Shot } from "./screenshot.ts";

export type Snap = { tab: string; rows: number[]; cols: number[]; cell: (r: number, c: number) => string; formula: (r: number, c: number) => string | undefined; focus: { r: number; c: number }; also?: { r: number; c: number } };

export const colName = (n: number) => { let s = ""; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };

function show(v: CellVal | undefined): string {
  if (v === undefined || v === "") return "";
  if (v === null) return "(no result)";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(8)));
  return v.length > 40 ? `${v.slice(0, 38)}…` : v;
}

/** The region around `cell` (rows above for the question's labels), or null when the cell isn't on a sheet. */
export function snapAround(wb: ReadWorkbook | undefined, tab: string | undefined, cell: string, also?: string): Snap | null {
  if (!wb || !tab || !wb.sheets[tab]) return null;
  const at = splitAddr(cell);
  if (!at) return null;
  const al = also ? splitAddr(also) : null;
  const cells = wb.sheets[tab];
  const f = wb.formulas?.[tab] ?? {};
  const top = Math.max(1, Math.min(at.r, al?.r ?? at.r) - 7);
  const bottom = Math.max(at.r, al?.r ?? at.r) + 3;
  // Columns: from the leftmost filled column near these rows to two past the answer, at most 9 wide.
  let left = at.c;
  for (const a of Object.keys(cells)) {
    const p = splitAddr(a);
    if (p && p.r >= top && p.r <= bottom && p.c < left && cells[a] !== "") left = p.c;
  }
  const right = Math.max(at.c, al?.c ?? at.c) + 2;
  left = Math.max(left, right - 8, 1);
  const rows = Array.from({ length: bottom - top + 1 }, (_, i) => top + i);
  const cols = Array.from({ length: right - left + 1 }, (_, i) => left + i);
  return {
    tab, rows, cols, focus: at, ...(al ? { also: al } : {}),
    cell: (r, c) => show(cells[`${colName(c)}${r}`]),
    formula: (r, c) => f[`${colName(c)}${r}`],
  };
}

/** The snapshot drawn like a spreadsheet, as a PNG the tutor can read. */
export function snapPng(s: Snap): Shot | null {
  if (typeof document === "undefined") return null;
  const cw = 118, hw = 40, rh = 26;
  const W = hw + s.cols.length * cw, H = rh * (s.rows.length + 2);
  const scale = Math.min(2, 1560 / W); // long edge within what Claude reads at full detail
  const canvas = document.createElement("canvas");
  canvas.width = W * scale; canvas.height = H * scale;
  const x = canvas.getContext("2d");
  if (!x) return null;
  x.scale(scale, scale);
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, H);
  x.font = "12px Geist, Inter, system-ui, sans-serif";
  x.textBaseline = "middle";
  x.fillStyle = "#f1f1f1"; x.fillRect(0, 0, W, rh); x.fillRect(0, 0, hw, rh * (s.rows.length + 1));
  x.strokeStyle = "#dddddd"; x.lineWidth = 1;
  s.cols.forEach((c, i) => { x.fillStyle = "#555"; x.fillText(colName(c), hw + i * cw + cw / 2 - 4, rh / 2); });
  s.rows.forEach((r, j) => {
    const y = rh * (j + 1);
    x.fillStyle = "#555"; x.fillText(String(r), 6, y + rh / 2);
    s.cols.forEach((c, i) => {
      const cx = hw + i * cw;
      const isF = r === s.focus.r && c === s.focus.c, isA = s.also && r === s.also.r && c === s.also.c;
      if (isF || isA) { x.fillStyle = isF ? "#fff1f0" : "#eaf7ee"; x.fillRect(cx, y, cw, rh); }
      x.strokeRect(cx + 0.5, y + 0.5, cw, rh);
      const t = s.cell(r, c);
      if (t) { x.fillStyle = "#111"; x.save(); x.beginPath(); x.rect(cx, y, cw - 4, rh); x.clip(); x.fillText(t, cx + 5, y + rh / 2); x.restore(); }
      if (isF || isA) { x.strokeStyle = isF ? "#c4242a" : "#2e7d32"; x.lineWidth = 2; x.strokeRect(cx + 1, y + 1, cw - 2, rh - 2); x.strokeStyle = "#dddddd"; x.lineWidth = 1; }
    });
  });
  const ff = s.formula(s.focus.r, s.focus.c);
  x.fillStyle = "#333";
  x.fillText(`Tab "${s.tab}" · ${colName(s.focus.c)}${s.focus.r}: ${ff ?? "(no formula: typed value or blank)"}`.slice(0, 140), 6, rh * (s.rows.length + 1) + rh / 2);
  const url = canvas.toDataURL("image/png");
  return { mediaType: "image/png", data: url.slice(url.indexOf(",") + 1), url, w: canvas.width, h: canvas.height };
}
