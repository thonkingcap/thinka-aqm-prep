// Practice Generation: ready-made practice exams over a run of lessons, in his exam format (the questions are
// written in the workbook itself), marked on upload, with written answers marked by Dr Phil.
import { useState } from "react";
import { Sparkles, Timer, Trash2, Wand2 } from "lucide-react";
import { useSession } from "../session.tsx";
import { writeExamQuestions } from "../lib/ai.ts";
import { LENGTHS, buildMyPaper, deleteMine, lessonsLabel, loadMine, myPaper, newMyId, pickMakers, saveMine, writtenBrief, type MySpec } from "../lib/diag/custom.ts";
import Diagnostic from "../components/Diagnostic.tsx";
import { LESSONS } from "../lib/lessons/index.ts";
import { diagById } from "../lib/diag/index.ts";
import { paperPoints } from "../lib/diag/kit.ts";
import "./screens.css";
import "./hub.css";

type Range = { a: number; b: number; label: string; code?: string };
const pad = (n: number) => String(n).padStart(2, "0");
const codeOf = (r: Range) => r.code ?? `${pad(r.a)}${pad(r.b)}`;
export const genId = (r: Range) => `dx:gen${codeOf(r)}`;
const R = (a: number, b: number, label = `Lessons ${a}–${b}`): Range => ({ a, b, label });

/** The pre-made exams. There was no Lesson 19, and regression runs to Lesson 23, so the last range of each size ends there. Lesson 5 (the trivia quiz) has no lesson page here; its topics sit in Lessons 4 and 6. */
export const GROUPS: { title: string; blurb: string; minutes: number; ranges: Range[] }[] = [
  { title: "By unit", blurb: "About an hour each, laid out like that unit's midterm.", minutes: 60,
    ranges: [{ a: 1, b: 11, label: "Unit 1 · Lessons 1–11", code: "u1" }, { a: 12, b: 18, label: "Unit 2 · Lessons 12–18", code: "u2" }, { a: 20, b: 23, label: "Unit 3 · Lessons 20–23 (regression)", code: "u3" }] },
  { title: "Three lessons", blurb: "About 30 minutes. One small chunk at a time.", minutes: 30,
    ranges: [R(1, 3), R(4, 6), R(7, 9), R(10, 12), R(13, 15), R(16, 18), R(20, 23)] },
  { title: "Five lessons", blurb: "About an hour, the length of a midterm.", minutes: 60,
    ranges: [R(1, 5), R(6, 10), R(11, 15), R(16, 23)] },
  { title: "Ten lessons", blurb: "About two hours, the length of the final.", minutes: 120,
    ranges: [R(1, 10), R(11, 23)] },
];
const ALL_RANGES = GROUPS.flatMap((g) => g.ranges);
const lessonsIn = (r: Range) => LESSONS.filter((L) => L.n >= r.a && L.n <= r.b);

function RangeCard({ r, minutes }: { r: Range; minutes: number }) {
  const P = diagById(genId(r));
  const Ls = lessonsIn(r);
  const body = (
    <>
      <b>{r.label}</b>
      <span className="unit-card-blurb">{Ls.map((L) => L.title).join(" · ")}</span>
      <span className="unit-card-foot">
        <span className="hint num"><Timer size={12} aria-hidden="true" /> {P ? `${P.minutes} min · ${paperPoints(P)} points` : `About ${minutes} min`}</span>
        {P ? <span className="pill pill-pos">Ready</span> : <span className="pill pill-neutral">Being written</span>}
      </span>
    </>
  );
  return P
    ? <a className="unit-card gen-card" href={`#/generate/${codeOf(r)}`}>{body}</a>
    : <div className="unit-card gen-card gen-soon" aria-disabled="true">{body}</div>;
}

function MyExam({ code }: { code: string }) {
  const P = myPaper(`dx:${code}`);
  if (!P) return <p className="notice">That exam was made in another browser (made exams are kept in the browser that made them). <a href="#/generate">Make a new one</a></p>;
  const s = loadMine().find((x) => x.id === P.id);
  return (
    <>
      <section className="panel" aria-labelledby="gx-h">
        <h2 id="gx-h">How it works</h2>
        <ol className="final-steps">
          <li><span>Download the workbook. Each Excel question has its own tab, with its data and labelled answer cells; the written questions are on the last tab.</span></li>
          <li><span>Time yourself ({P.minutes} minutes), no notes. Then save and upload it here: formulas and numbers are marked straight away, and Dr Phil marks the written answers against a model answer.</span></li>
        </ol>
        {s && (() => {
          const hit = [...new Set(P.sections.flatMap((x) => x.questions.map((q) => q.lesson)))].sort((a, b) => a - b);
          const missed = s.lessons.filter((n) => !hit.includes(n));
          return (
            <>
              <p className="hint">Covers {hit.map((n) => <a key={n} href={`#/lesson/${n}`} className="gen-lesson">Lesson {n}</a>)}{s.written.length ? "" : " · no written questions (made without Claude)"}</p>
              {missed.length > 0 && <p className="hint">{lessonsLabel(missed)} didn't fit in {P.minutes} minutes: make another exam for {missed.length > 1 ? "them" : "it"}, or pick a longer length.</p>}
            </>
          );
        })()}
      </section>
      <Diagnostic id={P.id} like={s?.written.length ? "made for you: Excel numbers from the site, written questions by Claude" : "made for you: Excel questions from the site"} />
    </>
  );
}

function Exam({ code }: { code: string }) {
  if (code.startsWith("my")) return <MyExam code={code} />;
  const r = ALL_RANGES.find((x) => codeOf(x) === code);
  if (!r) return <p className="notice">That practice exam doesn't exist. <a href="#/generate">See them all</a></p>;
  const Ls = lessonsIn(r);
  return (
    <>
      <section className="panel" aria-labelledby="gx-h">
        <h2 id="gx-h">How it works</h2>
        <ol className="final-steps">
          <li><span>Download the workbook. The questions are on each tab, like his lesson workbooks, so there's no separate question paper.</span></li>
          <li><span>Blue cells need an Excel formula. Pink cells just need the answer. Big pink boxes are for written answers: type a few sentences, as you would on the exam.</span></li>
          <li><span>Time yourself, no notes, then save and upload it here. Formulas and numbers are marked straight away; Dr Phil marks the written answers against a model answer.</span></li>
        </ol>
        <p className="hint">Covers {Ls.map((L) => <a key={L.n} href={`#/lesson/${L.n}`} className="gen-lesson">Lesson {L.n}</a>)}</p>
      </section>
      <Diagnostic id={genId(r)} like={`${r.label}, written in his exam style`} />
    </>
  );
}

const ALL_LESSONS = LESSONS.map((L) => L.n);
const QUICK: { label: string; ns: number[] }[] = [
  { label: "Unit 1", ns: ALL_LESSONS.filter((n) => n <= 11) },
  { label: "Unit 2", ns: ALL_LESSONS.filter((n) => n >= 12 && n <= 18) },
  { label: "Unit 3 (regression)", ns: ALL_LESSONS.filter((n) => n >= 20) },
  { label: "Hypothesis tests", ns: [16, 17, 18] },
  { label: "Everything", ns: ALL_LESSONS },
];

/** Pick lessons and a length; the site picks fresh Excel questions and Claude writes the written ones on your key. */
function MakeOwn() {
  const { apiKey, fp } = useSession();
  const [picked, setPicked] = useState<number[]>([]);
  const [minutes, setMinutes] = useState<number>(60);
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mine, setMine] = useState<MySpec[]>(loadMine);
  const toggle = (n: number) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n].sort((a, b) => a - b)));

  async function make(withClaude: boolean) {
    if (!picked.length) { setErr("Pick at least one lesson."); return; }
    setErr(null); setBusy(true);
    try {
      const id = newMyId();
      const makers = pickMakers(id, picked, minutes);
      const len = LENGTHS.find((l) => l.minutes === minutes) ?? LENGTHS[1];
      const written = withClaude && apiKey ? await writeExamQuestions(apiKey, fp ?? "", writtenBrief(picked, makers, id), picked, len.written, focus) : [];
      const spec: MySpec = { id, lessons: picked, minutes, makers, written, made: Date.now(), ...(focus.trim() ? { focus: focus.trim().slice(0, 400) } : {}) };
      buildMyPaper(spec); // throws here, not on the next page, if anything is off
      saveMine(spec);
      setMine(loadMine());
      location.hash = `#/generate/${id.slice(3)}`;
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally { setBusy(false); }
  }

  return (
    <section className="hub-sec" aria-labelledby="gg-own">
      <div className="hub-sec-head"><h2 id="gg-own"><Sparkles size={16} aria-hidden="true" /> Make your own</h2><span className="hint">Fresh numbers every time · written questions need an API key</span></div>
      <div className="panel gen-own">
        <p className="hint">Pick the lessons and a length. The site writes new Excel questions from those lessons (every answer is worked out and checked by the site), and Claude writes the written questions in his style. Upload it when you're done to have it marked.</p>
        <div className="gen-quick" role="group" aria-label="Quick picks">
          {QUICK.map((q) => <button key={q.label} type="button" className="btn btn-ghost btn-small" onClick={() => setPicked(q.ns)}>{q.label}</button>)}
          {picked.length > 0 && <button type="button" className="linkish" onClick={() => setPicked([])}>Clear</button>}
        </div>
        <div className="gen-lessons" role="group" aria-label="Lessons">
          {LESSONS.map((L) => (
            <button key={L.n} type="button" className="gen-chip" aria-pressed={picked.includes(L.n)} title={L.title} onClick={() => toggle(L.n)}>{L.n}</button>
          ))}
        </div>
        <p className="hint">{picked.length ? `${lessonsLabel(picked)}.` : "No lessons picked yet."} There was no Lesson 19. Lesson 5 (the trivia quiz: means, SDs, frequency tables, Z-scores) is covered under Lessons 4 and 6.</p>
        <div className="seg" role="group" aria-label="Length">
          {LENGTHS.map((l) => <button key={l.minutes} type="button" aria-pressed={minutes === l.minutes} onClick={() => setMinutes(l.minutes)}>{l.label}</button>)}
        </div>
        <label className="gen-focus">
          <span className="hint">Anything to focus on? (optional)</span>
          <input className="input" value={focus} maxLength={300} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. interpreting p-values, or when to use T instead of Z" />
        </label>
        <div className="row">
          <button className="btn btn-primary" disabled={busy || !picked.length || !apiKey} onClick={() => make(true)}>
            <Wand2 size={14} aria-hidden="true" />{busy ? "Claude is writing your questions…" : "Write my exam"}
          </button>
          <button className="btn btn-ghost btn-small" disabled={busy || !picked.length} onClick={() => make(false)}>Excel questions only (no key needed)</button>
        </div>
        {!apiKey && <p className="hint">Claude's written questions need an API key: <a href="#/key">add yours</a>. The Excel-only version works without one.</p>}
        {err && <p className="hint error-text" role="alert">{err}</p>}
      </div>
      {mine.length > 0 && (
        <div className="gen-mine">
          <h3>My exams <span className="hint">(kept in this browser)</span></h3>
          <ul>
            {mine.map((s) => (
              <li key={s.id}>
                <a href={`#/generate/${s.id.slice(3)}`}>{lessonsLabel(s.lessons)}</a>
                <span className="hint num"> · {s.minutes} min · {s.written.length ? `${s.written.length} written` : "Excel only"} · {new Date(s.made).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                <button type="button" className="btn btn-ghost btn-small" aria-label={`Delete the exam on ${lessonsLabel(s.lessons)}`} onClick={() => { deleteMine(s.id); setMine(loadMine()); }}><Trash2 size={13} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function Generate({ code }: { code?: string }) {
  return (
    <div className="page hub">
      <header className="hub-head stagger">
        <p className="hub-eyebrow"><Wand2 size={14} aria-hidden="true" /> {code ? <><a href="#/generate" className="linkish">Practice Generation</a> <span aria-hidden="true">/</span> Exam</> : "Practice Generation"}</p>
        <h1>{code ? (code.startsWith("my") ? "Your practice exam" : "Practice exam") : "Extra practice: exams for any run of lessons"}</h1>
        {!code && <p className="hub-lede">Each one is written like his exams: a few Excel questions that need the whole procedure with the right formula, and written questions that ask you to explain. Pick the lessons you want to test.</p>}
      </header>
      {code ? <Exam code={code} /> : (
        <>
          {GROUPS.map((g, gi) => (
            <section key={g.title} className="hub-sec" aria-labelledby={`gg-${gi}`}>
              <div className="hub-sec-head"><h2 id={`gg-${gi}`}>{g.title}</h2><span className="hint">{g.blurb}</span></div>
              <div className="unit-cards gen-cards">{g.ranges.map((r) => <RangeCard key={r.label} r={r} minutes={g.minutes} />)}</div>
            </section>
          ))}
          <MakeOwn />
          <p className="hint">There was no Lesson 19, and regression runs to Lesson 23, so the last exam in each row goes to Lesson 23.</p>
        </>
      )}
    </div>
  );
}
