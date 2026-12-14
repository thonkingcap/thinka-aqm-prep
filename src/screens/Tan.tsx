// "His tan tasks": the cells the professor fills tan in his notes are tasks you're expected to be able to do.
// Each set mirrors a group of them with new numbers (Set A / Set B), marked on upload (lib/tan/grade.ts).
import { useState } from "react";
import { FileSpreadsheet, KeyRound } from "lucide-react";
import { TAN_GROUPS, type TanGroup } from "../lib/tan/meta.ts";
import { BASE } from "../lib/base.ts";
import { downloadXlsx } from "../lib/xlsx.ts";
import { UploadBox, GradeReport, readScores } from "../components/UploadGrade.tsx";
import type { WorkbookGrade } from "../lib/grade.ts";

export const tanCode = (g: TanGroup) => `tan${g.code}`;
const lessonsText = (ns: number[]) => (ns.length === 1 ? `Lesson ${ns[0]}` : `Lessons ${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}`);

async function fetchBook(file: string, name: string) {
  const res = await fetch(`${BASE}tan/${file}`);
  if (!res.ok) throw new Error("Couldn't download the workbook. Check your connection and try again.");
  downloadXlsx(new Uint8Array(await res.arrayBuffer()), name);
}

export function TanCards() {
  const scores = readScores();
  return (
    <section className="hub-sec" aria-labelledby="gg-tan">
      <div className="hub-sec-head"><h2 id="gg-tan">His tan tasks</h2><span className="hint">The cells he fills tan in his notes are tasks you should be able to do. Each set redoes them with new numbers.</span></div>
      <div className="unit-cards gen-cards">
        {TAN_GROUPS.map((g) => {
          const s = scores[`tan:${g.code}`];
          return (
            <a key={g.code} className="unit-card gen-card" href={`#/generate/${tanCode(g)}`}>
              <b>{g.title}</b>
              <span className="unit-card-blurb">{lessonsText(g.lessons)} · {g.tasks.length} tan task{g.tasks.length === 1 ? "" : "s"}</span>
              <span className="unit-card-foot">
                <span className="hint num">{g.tabs.length} tabs · {g.parts} marked answers</span>
                {s ? <span className="pill pill-neutral num">Best {Math.round((100 * s.best) / s.total)}%</span> : <span className="pill pill-pos">Ready</span>}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export function TanSet({ code }: { code: string }) {
  const g = TAN_GROUPS.find((x) => tanCode(x) === code);
  const [graded, setGraded] = useState<WorkbookGrade | null>(null);
  const [scores, setScores] = useState(readScores);
  const [keyShown, setKeyShown] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!g) return <p className="notice">That set doesn't exist. <a href="#/generate">See them all</a></p>;
  const s = scores[`tan:${g.code}`];
  const get = (key: boolean) => {
    setErr(null);
    fetchBook(key ? `tan${g.code}-key.xlsx` : `tan${g.code}.xlsx`, `AQM-tan-tasks-${g.code}${key ? "-KEY" : ""}.xlsx`)
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)));
  };
  return (
    <>
      <section className="panel" aria-labelledby="tan-h">
        <h2 id="tan-h">His tan tasks</h2>
        <p className="hint">From his notes, word for word. Each one is redone in the workbook with new numbers.</p>
        <ul className="tan-tasks">
          {g.tasks.map((t, i) => (
            <li key={i}><span className="tan-task">{t.text}</span><span className="hint">{t.source}{t.cell ? `, ${t.cell}` : ""}</span></li>
          ))}
        </ul>
        <p className="hint">Learn it first: {g.lessons.map((n) => <a key={n} href={`#/lesson/${n}`} className="gen-lesson">Lesson {n}</a>)}</p>
      </section>
      <section className="panel" aria-labelledby="tan-how">
        <h2 id="tan-how">How it works</h2>
        <ol className="final-steps">
          <li><span>Download the workbook. Each tab has the task in tan, the data, and yellow cells for your answers (Set A and Set B use different numbers, and usually end differently).</span></li>
          <li><span>Use Excel formulas in the yellow cells, his way: one-tail functions, the p-value chosen by the sign of the statistic. Charts aren't marked, but make them: the exam asks for them.</span></li>
          <li><span>Save and upload it here. Numbers and short answers are marked straight away; a column you fill down counts as one answer. Dr Phil marks the written ones.</span></li>
        </ol>
      </section>
      <section className="panel diag" aria-labelledby="tan-wb">
        <div className="diag-head">
          <div>
            <h2 id="tan-wb">{g.title}</h2>
            <p className="hint num">{g.tabs.length} tabs · {g.parts} marked answers · {lessonsText(g.lessons)}</p>
          </div>
          {s && <span className="pill pill-neutral num">Best {Math.round(s.best * 10) / 10}/{s.total}</span>}
        </div>
        <div className="row diag-actions">
          <button className="btn btn-small btn-primary" onClick={() => get(false)}><FileSpreadsheet size={13} aria-hidden="true" />Workbook (Excel)</button>
          {keyShown
            ? <button className="btn btn-ghost btn-small" onClick={() => get(true)}><KeyRound size={13} aria-hidden="true" />Answer key (live formulas + charts)</button>
            : <button className="linkish" onClick={() => setKeyShown(true)}>Done? Get the key</button>}
        </div>
        {err && <p className="hint error-text" role="alert">{err}</p>}
        <div className="hub-upload"><UploadBox onGraded={(x) => { setGraded(x); setScores(readScores()); }} /></div>
        {graded && <div className="hub-report"><GradeReport g={graded} onClose={() => setGraded(null)} /></div>}
      </section>
    </>
  );
}
