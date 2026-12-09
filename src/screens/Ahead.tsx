// Regression (Unit 3, Lessons 20–23): taught after Exam 2. #/ahead[/diagnostic|/check|/papers]
import type { ReactNode } from "react";
import { ClipboardCheck, FileSpreadsheet, Gauge, ListChecks, TrendingUp } from "lucide-react";
import Diagnostic from "../components/Diagnostic.tsx";
import { lessonsInUnit } from "../lib/lessons/index.ts";
import { unitBookId, VERSIONS } from "../lib/lessons/books.ts";
import Quiz from "../components/Quiz.tsx";
import { PracticePanel } from "../components/Books.tsx";
import { pooledQuiz } from "./Unit.tsx";
import { LessonRow } from "./Lessons.tsx";
import "./screens.css";
import "./hub.css";

const TABS = [
  { id: "", label: "Lessons", icon: ListChecks },
  { id: "diagnostic", label: "Diagnostic", icon: Gauge },
  { id: "check", label: "Quick check", icon: ClipboardCheck },
  { id: "papers", label: "Practice paper", icon: FileSpreadsheet },
] as const;

export default function Ahead({ tab }: { tab?: string }) {
  const t = TABS.find((x) => x.id === (tab ?? ""))?.id ?? "";
  const ls = lessonsInUnit(3);
  let body: ReactNode;
  if (t === "diagnostic") body = <Diagnostic id="dx:u3" like="modelled on the regression sections of past finals" />;
  else if (t === "check") body = (
    <section className="panel" aria-labelledby="ac-h">
      <div className="panel-head"><h2 id="ac-h">Quick check</h2><span className="hint">10 questions</span></div>
      <Quiz id="unit:3" items={pooledQuiz([3])} pick={10} />
    </section>
  );
  else if (t === "papers") body = (
    <PracticePanel headId="ap-h" title="Practice paper" ids={Array.from({ length: VERSIONS }, (_, k) => unitBookId(3, k + 1))} />
  );
  else body = (
    <section className="hub-sec" aria-labelledby="al-h">
      <div className="hub-sec-head"><h2 id="al-h">The lessons</h2></div>
      {ls.length ? <ol className="lrows stagger">{ls.map((L) => <LessonRow key={L.n} L={L} />)}</ol> : <p className="notice">These lessons are being written.</p>}
    </section>
  );
  return (
    <div className="page hub">
      <header className="hub-head stagger">
        <p className="hub-eyebrow"><TrendingUp size={14} aria-hidden="true" /> Unit 3 · Regression</p>
        <h1>Regression, residuals and multiple regression</h1>
      </header>
      <nav className="seg lesson-tabs" aria-label="Parts of Regression">
        {TABS.map(({ id, label, icon: Icon }) => (
          <a key={id || "lessons"} href={`#/ahead${id ? `/${id}` : ""}`} aria-current={t === id ? "page" : undefined} className="seg-link"><Icon size={14} aria-hidden="true" />{label}</a>
        ))}
      </nav>
      <div className="lesson-body" key={t}>{body}</div>
    </div>
  );
}
