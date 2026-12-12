// Practice Generation: ready-made practice exams over a run of lessons, in his exam format (the questions are
// written in the workbook itself), marked on upload, with written answers marked by Dr Phil.
import { Sparkles, Timer, Wand2 } from "lucide-react";
import Diagnostic from "../components/Diagnostic.tsx";
import { LESSONS } from "../lib/lessons/index.ts";
import { diagById } from "../lib/diag/index.ts";
import { paperPoints } from "../lib/diag/kit.ts";
import "./screens.css";
import "./hub.css";

type Range = { a: number; b: number; label: string };
const pad = (n: number) => String(n).padStart(2, "0");
export const genId = (r: Range) => `dx:gen${pad(r.a)}${pad(r.b)}`;
const R = (a: number, b: number, label = `Lessons ${a}–${b}`): Range => ({ a, b, label });

/** The pre-made exams. There was no Lesson 5 or 19, and regression runs to Lesson 23, so the last range of each size ends there. */
export const GROUPS: { title: string; blurb: string; minutes: number; ranges: Range[] }[] = [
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
    ? <a className="unit-card gen-card" href={`#/generate/${pad(r.a)}${pad(r.b)}`}>{body}</a>
    : <div className="unit-card gen-card gen-soon" aria-disabled="true">{body}</div>;
}

function Exam({ code }: { code: string }) {
  const r = ALL_RANGES.find((x) => `${pad(x.a)}${pad(x.b)}` === code);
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

export default function Generate({ code }: { code?: string }) {
  return (
    <div className="page hub">
      <header className="hub-head stagger">
        <p className="hub-eyebrow"><Wand2 size={14} aria-hidden="true" /> {code ? <><a href="#/generate" className="linkish">Practice Generation</a> <span aria-hidden="true">/</span> Exam</> : "Practice Generation"}</p>
        <h1>{code ? "Practice exam" : "Practice exams for any run of lessons"}</h1>
        {!code && <p className="hub-lede">Each one is written like his exams: a few Excel questions that need the whole procedure with the right formula, and written questions that ask you to explain. Pick the lessons you want to test.</p>}
      </header>
      {code ? <Exam code={code} /> : (
        <>
          {GROUPS.map((g) => (
            <section key={g.title} className="hub-sec" aria-labelledby={`gg-${g.minutes}`}>
              <div className="hub-sec-head"><h2 id={`gg-${g.minutes}`}>{g.title}</h2><span className="hint">{g.blurb}</span></div>
              <div className="unit-cards gen-cards">{g.ranges.map((r) => <RangeCard key={r.label} r={r} minutes={g.minutes} />)}</div>
            </section>
          ))}
          <section className="hub-sec" aria-labelledby="gg-own">
            <div className="hub-sec-head"><h2 id="gg-own"><Sparkles size={16} aria-hidden="true" /> Make your own</h2><span className="hint">Needs an API key</span></div>
            <p className="hint">Coming next: pick any lessons and a length, and Claude writes a fresh exam in the same format.</p>
          </section>
          <p className="hint">There was no Lesson 5 or Lesson 19, and regression runs to Lesson 23, so the last exam in each row goes to Lesson 23.</p>
        </>
      )}
    </div>
  );
}
