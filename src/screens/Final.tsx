// Final review: #/final[/hour|/test|/papers|/check|/defs]. The final is cumulative (Wed 16 Dec 2026, LGRAC).
import { useMemo, useState, type ReactNode } from "react";
import { BookMarked, CalendarClock, ClipboardCheck, FileSpreadsheet, Gauge, Printer, Route, Timer } from "lucide-react";
import Diagnostic from "../components/Diagnostic.tsx";
import { LESSONS, lessonsInUnit } from "../lib/lessons/index.ts";
import { finalBookId, VERSIONS } from "../lib/lessons/books.ts";
import { finalDate, daysTo } from "../lib/lessons/dates.ts";
import { quizBest } from "../lib/lessons/progress.ts";
import type { UnitId } from "../lib/lessons/types.ts";
import Quiz from "../components/Quiz.tsx";
import { PracticePanel } from "../components/Books.tsx";
import { pooledQuiz } from "./Unit.tsx";
import { lessonPracticeBest } from "./Lessons.tsx";
import "./screens.css";
import "./hub.css";

const TABS = [
  { id: "", label: "How to prepare", icon: Route },
  { id: "hour", label: "1-hour diagnostic", icon: Timer },
  { id: "test", label: "Practice test", icon: Gauge },
  { id: "papers", label: "Review papers", icon: FileSpreadsheet },
  { id: "check", label: "Mixed check", icon: ClipboardCheck },
  { id: "defs", label: "Every definition", icon: BookMarked },
] as const;

function UnitBar({ u, label, href }: { u: UnitId; label: string; href: string }) {
  const ls = lessonsInUnit(u);
  const done = ls.filter((L) => quizBest(`lesson:${L.n}`) || lessonPracticeBest(L) !== null).length;
  return (
    <a className="final-unit lift" href={href}>
      <b>{label}</b>
      <span className="bar" aria-hidden="true"><span style={{ width: `${ls.length ? (100 * done) / ls.length : 0}%` }} /></span>
      <span className="hint num">{done} of {ls.length} lessons started</span>
    </a>
  );
}

/** His study session (Canvas announcement): shown until it has happened. */
const SESSION_END = new Date(2026, 11, 14, 17, 0);

function Prepare() {
  return (
    <div className="stack">
      <section className="panel" aria-labelledby="day-h">
        <div className="panel-head"><h2 id="day-h">On the day</h2><span className="hint">From his announcement</span></div>
        <ul className="watch-list">
          <li><b>Wednesday 16 December, 1–3pm, in LGRAC.</b> With accommodations registered with Accessibility Services: the same time in Gerber 101. Arrive 10 minutes early.</li>
          <li>Two hours. The questions are on paper; your answers go in an Excel file you upload to Canvas.</li>
          <li><b>The 3pm deadline is strict:</b> a file not uploaded in time isn't graded. He announces when there are 5 minutes left; save and upload then.</li>
          <li><b>Bring a Windows laptop (your ThinkPad).</b> The exam file doesn't work on a Mac.</li>
          <li>No calculators. Scrap paper is provided.</li>
          <li>Notes: two sides of handwritten notes on letter-size paper. Typed notes are confiscated.</li>
          <li>The Excel file logs every edit and keystroke and which window is in front. Don't minimise Excel or switch windows. If it happens by mistake, tell him straight away.</li>
        </ul>
      </section>
      <section className="panel" aria-labelledby="what-h">
        <div className="panel-head"><h2 id="what-h">What's on it</h2><span className="hint">Cumulative, about a third each</span></div>
        <ul className="watch-list">
          <li><a href="#/unit/1"><b>Exam 1 material</b></a>: spreadsheets, charts, descriptive measures, linear models, simulation, probability and the normal distribution.</li>
          <li><a href="#/unit/2"><b>Exam 2 material</b></a>: the CLT, confidence intervals, one- and two-sample hypothesis tests, Type I/II errors and the chi-squared variance test.</li>
          <li><a href="#/ahead"><b>Since Exam 2: regression</b></a>. His list:
            <ol className="final-steps final-reg">
              <li><span>A linear regression model on real data: which variable is dependent and which independent, and why they may or may not be correlated. <a href="#/lesson/20">Lesson 20</a></span></li>
              <li><span>A scatter chart with a trendline, the line of best fit and predictions; a column of predictions and residuals. <a href="#/lesson/20">Lesson 20</a></span></li>
              <li><span>SST, SSR, SSE, the standard error and R²: the equations, what they mean, and finding them quickly with the Toolpak. <a href="#/lesson/21">Lesson 21</a></span></li>
              <li><span>SSE is the squared sum of residuals, and the line of best fit makes it as small as possible (least squares). <a href="#/lesson/20">Lesson 20</a></span></li>
              <li><span>The slope test from the Toolpak's p-value and test statistic; judging the model with R² and the standard error; confidence intervals for the slope. <a href="#/lesson/22">Lesson 22</a></span></li>
              <li><span>The LINE assumptions and residual analysis: the (x, residual) chart, the ordered residual chart and the histogram of residuals. <a href="#/lesson/22">Lesson 22</a></span></li>
              <li><span>Multiple regression: coefficients and p-values from the Toolpak, and why adjusted R² is used. <a href="#/lesson/23">Lesson 23</a></span></li>
            </ol>
          </li>
        </ul>
      </section>
      <section className="panel" aria-labelledby="how-h">
        <div className="panel-head"><h2 id="how-h">How he says to study</h2><span className="hint">In his order</span></div>
        <ol className="final-steps">
          <li><b>Start with the notes.</b> <span>Definitions are in red, representative exam tasks in orange. <a href="#/final/defs">Every definition</a> can show only the red ones; each lesson's Active recall tests you on them.</span></li>
          <li><b>Master the homeworks.</b> <span>Solutions are on Canvas. A question almost identical to a homework is good news. Each lesson's Excel practice is in the homework style.</span></li>
          <li><b>Work through every past exam, timed, in exam conditions.</b> <span>They're in Canvas › Files › Past Exams. Some older questions differ a little from this term's content. Then sit the <a href="#/final/test">practice test</a> here: two hours, a third each, marked when you upload it. Short on time? The <a href="#/final/hour">1-hour diagnostic</a> is half the length, same balance, and its report lists the lessons to go back to.</span></li>
          <li><b>Use AI.</b> <span>He suggests a study guide from the notes, and new exams made by varying past questions. Dr Phil (the AI tutor) can make practice sets on any topic, and the <a href="#/final/papers">review papers</a> mix every area.</span></li>
          {Date.now() < SESSION_END.getTime() && <li><b>Come to his study session.</b> <span>Monday 14 December, 1–5pm, Gerber Hall, Classroom 213.</span></li>}
        </ol>
      </section>
      <section aria-labelledby="units-h">
        <div className="hub-sec-head"><h2 id="units-h">Where you are</h2></div>
        <div className="final-units">
          <UnitBar u={1} label="Unit 1" href="#/unit/1" />
          <UnitBar u={2} label="Unit 2" href="#/unit/2" />
          <UnitBar u={3} label="Regression" href="#/ahead" />
        </div>
      </section>
    </div>
  );
}

function AllDefs() {
  const [onlyRed, setOnlyRed] = useState(false);
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    return LESSONS.map((L) => ({
      L, defs: L.defs.filter((d) => (!onlyRed || d.red) && (!s || `${d.term} ${d.text}`.toLowerCase().includes(s))),
    })).filter((g) => g.defs.length);
  }, [onlyRed, q]);
  const total = groups.reduce((s, g) => s + g.defs.length, 0);
  return (
    <section className="panel all-defs" aria-labelledby="ad-h">
      <div className="panel-head"><h2 id="ad-h">Every definition, by lesson</h2><span className="hint num">{total} shown</span></div>
      <div className="row all-defs-tools">
        <input className="input" type="search" placeholder="Search, e.g. variance" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search definitions" />
        <label className="check"><input type="checkbox" checked={onlyRed} onChange={(e) => setOnlyRed(e.target.checked)} /> Only the ones in red</label>
        <button className="btn btn-ghost btn-small" onClick={() => window.print()}><Printer size={14} aria-hidden="true" />Print</button>
      </div>
      {groups.map(({ L, defs }) => (
        <div key={L.n} className="all-defs-group">
          <h3><a href={`#/lesson/${L.n}`}>Lesson {L.n}: {L.title}</a>{L.beta && <span className="beta-tag">BETA</span>}</h3>
          <dl className="defs compact">
            {defs.map((d, k) => (
              <div key={k} className="def"><dt>{d.term}{d.red && <span className="pill pill-warn def-red">In red</span>}</dt><dd>{d.text}</dd></div>
            ))}
          </dl>
        </div>
      ))}
      {!groups.length && <p className="hint">Nothing matches.</p>}
    </section>
  );
}

export default function Final({ tab }: { tab?: string }) {
  const t = TABS.find((x) => x.id === (tab ?? ""))?.id ?? "";
  const days = daysTo(finalDate());
  let body: ReactNode;
  if (t === "hour") body = <Diagnostic id="dx:final60" like="a third each: Exam 1, Exam 2 and regression · half a final" />;
  else if (t === "test") body = <Diagnostic id="dx:final2" like="a third each: Exam 1, Exam 2 and regression" />;
  else if (t === "papers") body = <PracticePanel headId="fp-h" title="Final review papers" ids={Array.from({ length: VERSIONS }, (_, k) => finalBookId(k + 1))} />;
  else if (t === "check") body = (
    <section className="panel" aria-labelledby="fc-h">
      <div className="panel-head"><h2 id="fc-h">Mixed quick check</h2><span className="hint">15 questions</span></div>
      <Quiz id="final" items={pooledQuiz([1, 2, 3])} pick={15} />
    </section>
  );
  else if (t === "defs") body = <AllDefs />;
  else body = <Prepare />;
  return (
    <div className="page hub">
      <header className="hub-head stagger">
        <p className="hub-eyebrow"><CalendarClock size={14} aria-hidden="true" /> Final review</p>
        <p className="home-count"><span className="home-count-n num">{Math.max(0, days)}</span><span>{days > 0 ? `day${days === 1 ? "" : "s"} until the final · Wednesday 16 December` : days === 0 ? "The final is today. You've got this." : "The final has passed"}</span></p>
        <h1>Get ready for the final</h1>
      </header>
      <nav className="seg lesson-tabs" aria-label="Parts of the final review">
        {TABS.map(({ id, label, icon: Icon }) => (
          <a key={id || "prep"} href={`#/final${id ? `/${id}` : ""}`} aria-current={t === id ? "page" : undefined} className="seg-link"><Icon size={14} aria-hidden="true" />{label}</a>
        ))}
      </nav>
      <div className="lesson-body" key={t}>{body}</div>
    </div>
  );
}
