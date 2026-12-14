// Review mode: after an upload, go through the mistakes one at a time. Each shows the student's own sheet
// around the answer cell, what they had against the answer and the class's formula, asks why it went wrong
// (the mini error log), and has Dr Phil beside it, who gets the snapshot with the first question. At the end,
// a practice exam aimed at the lessons behind the mistakes (content gaps weigh most).
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ArrowUp, Check, ClipboardList, Footprints, HelpCircle, LoaderCircle, Sparkles, Square, Target, X } from "lucide-react";
import type { BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { PartGrade, QuestionGrade, WorkbookGrade } from "../lib/grade.ts";
import { snapAround, snapPng, colName, type Snap } from "../lib/sheetSnap.ts";
import { REASONS, reasonLabel, logError, loadLog, targetLessons, type ReasonId } from "../lib/errorLog.ts";
import { runTutorTurn, type ToolRun, type TutorSet } from "../lib/claude.ts";
import { writeExamQuestions } from "../lib/ai.ts";
import { diagById } from "../lib/diag/index.ts";
import { LENGTHS, lessonsLabel, newMyId, pickMakers, saveMine, writtenBrief, buildMyPaper } from "../lib/diag/custom.ts";
import { LESSONS } from "../lib/lessons/index.ts";
import type { GraphicSpec } from "../lib/graphic.ts";
import { useSession } from "../session.tsx";
import { useOnline } from "../lib/online.ts";
import { KEY_IN_TEXT } from "../lib/vault.ts";
import Markdown from "./Markdown.tsx";
import TutorGraphic from "./TutorGraphic.tsx";
import { useStickToBottom } from "./useStickToBottom.ts";
import DrPhil from "./DrPhil.tsx";
import { Formula } from "./ui.tsx";
import { ToolLedger, SetCard } from "../screens/Tutor.tsx";
import "../screens/tutor.css";
import "../screens/mocks.css";
import "./review.css";

type Mark = { score: number; feedback?: string };
type Item = { key: string; q: QuestionGrade; p: PartGrade; lesson?: number; text?: string; snap: Snap | null; written?: Mark };

const lessonOf = (topic: string) => { const m = /^lesson:(\d+)/.exec(topic); return m ? Number(m[1]) : undefined; };
const pts = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

/** The question's wording: from the diagnostic's paper when there is one, else the question's prompt. */
function questionText(g: WorkbookGrade, q: QuestionGrade): string | undefined {
  const P = g.id.startsWith("dx:") ? diagById(g.id) : null;
  if (P) {
    const n = q.index + 1;
    for (const s of P.sections) for (const it of s.items) if (it.kind === "q" && it.n === n) return it.text;
  }
  return q.q.prompt && q.q.prompt !== q.q.title ? q.q.prompt : undefined;
}

export function reviewItems(g: WorkbookGrade, marks: Record<string, Mark>): Item[] {
  const out: Item[] = [];
  for (const q of g.questions) for (const p of q.parts) {
    const wkey = `${q.index}:${p.part.id}`;
    const written = p.status === "written" ? marks[wkey] : undefined;
    if (p.ok) continue;
    if (p.status === "written" && (!written || written.score >= 1)) continue;
    const moved = p.ai?.kind === "moved" ? p.ai.cell : undefined;
    out.push({
      key: `${g.id || g.title}|q${q.index + 1}:${p.part.id}`, q, p, lesson: lessonOf(q.q.topic), text: questionText(g, q),
      snap: snapAround(g.book, p.tab, p.cell, moved && !moved.includes("!") ? moved : undefined), ...(written ? { written } : {}),
    });
  }
  return out;
}

function SnapGrid({ s }: { s: Snap }) {
  const f = s.formula(s.focus.r, s.focus.c);
  return (
    <figure className="snap">
      <div className="snap-scroll">
        <table className="snap-grid" aria-label={`Your sheet "${s.tab}" around ${colName(s.focus.c)}${s.focus.r}`}>
          <thead><tr><th aria-hidden="true" />{s.cols.map((c) => <th key={c} scope="col">{colName(c)}</th>)}</tr></thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r}>
                <th scope="row">{r}</th>
                {s.cols.map((c) => {
                  const focus = r === s.focus.r && c === s.focus.c, also = s.also && r === s.also.r && c === s.also.c;
                  return <td key={c} className={focus ? "snap-focus" : also ? "snap-also" : undefined} title={s.formula(r, c)}>{s.cell(r, c)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="hint">Your file, tab “{s.tab}”. Red box: the answer cell{f ? <> · your formula <code className="formula">{f}</code></> : " · no formula in it"}{s.also ? " · green: where your answer actually was" : ""}</figcaption>
    </figure>
  );
}

// ---------- Dr Phil beside the mistake ----------
type Part = { type: "text"; text: string } | { type: "tool"; runs: ToolRun[] } | { type: "graphic"; spec: GraphicSpec } | { type: "set"; set: TutorSet };
type Turn = { role: "user"; text: string; shot?: string } | { role: "assistant"; parts: Part[]; error?: string };
type Thread = { history: BetaMessageParam[]; turns: Turn[] };

const ASKS = [
  { icon: Footprints, label: "Walk me through it step by step", text: "Walk me through this one step by step. Give me one step at a time and wait for me to try it before the next one. Don't give me the final answer until I've had a go." },
  { icon: HelpCircle, label: "Why was mine wrong?", text: "Why is my answer wrong? Look at my value (and my formula, if there is one) and tell me what I most likely did, then the fix, in a few lines." },
  { icon: Target, label: "Give me 3 like this", text: "Make me a short practice set (3 questions) on exactly this kind of question, so I can check I've got it now." },
];

function context(g: WorkbookGrade, it: Item, reason?: ReasonId): string {
  const { q, p } = it;
  const f = p.tab ? g.book?.formulas?.[p.tab]?.[p.cell] : undefined;
  return [
    `I'm in review mode, going through the mistakes from my ${g.title} one at a time.`,
    `${q.q.title}${q.section ? ` (${q.section})` : ""}${it.lesson ? `, Lesson ${it.lesson}` : ""}.`,
    it.text ? `The question: ${it.text}` : "",
    `Part ${p.part.id}) ${p.part.label}. Answer cell ${p.tab ? `${p.tab}!` : ""}${p.cell}.`,
    it.written
      ? `My written answer: "${p.mine}". Model answer: ${String(p.part.answer)}${p.part.keyPoints ? ` Key points: ${p.part.keyPoints.join("; ")}.` : ""}${it.written.feedback ? ` Marker's note: ${it.written.feedback}` : ""}`
      : `My answer: ${p.mine}${f ? ` (my formula: ${f})` : ""}. The right answer: ${p.answer}, the class's way: ${p.part.excel}. ${p.part.explain ?? ""}`,
    p.slip ? `The site thinks the slip was: ${p.slip}` : p.roundedTo !== undefined ? `The site says I rounded to ${p.roundedTo} decimals.` : "",
    p.ai ? `A second check noted: ${p.ai.note}` : "",
    reason ? `Why I think I got it wrong: ${reasonLabel(reason)}.` : "",
    it.snap ? "The screenshot is my own sheet around that cell (red box = the answer cell)." : "",
  ].filter(Boolean).join("\n");
}

function ReviewTutor({ g, it, reason, threads }: { g: WorkbookGrade; it: Item; reason?: ReasonId; threads: Map<string, Thread> }) {
  const { apiKey, fp } = useSession();
  const online = useOnline();
  const thread = threads.get(it.key) ?? { history: [], turns: [] };
  if (!threads.has(it.key)) threads.set(it.key, thread);
  const [turns, setTurns] = useState<Turn[]>(thread.turns);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const scrollBox = useRef<HTMLDivElement>(null);
  useEffect(() => { thread.turns = turns; }, [turns]); // eslint-disable-line react-hooks/exhaustive-deps
  const followChat = useStickToBottom(scrollBox, [turns]);
  useEffect(() => () => abort.current?.abort(), []);

  async function send(text: string, label?: string) {
    const t = text.trim();
    if (!t || busy || !apiKey || !fp) return;
    if (KEY_IN_TEXT.test(t)) { setWarn("That message has an API key in it, so it wasn't sent."); return; }
    setWarn(null); setDraft("");
    const first = thread.history.length === 0;
    const shot = first && it.snap ? snapPng(it.snap) : null;
    const body = first ? `${context(g, it, reason)}\n\n${t}` : t;
    thread.history.push({
      role: "user",
      content: shot ? [{ type: "image" as const, source: { type: "base64" as const, media_type: shot.mediaType, data: shot.data } }, { type: "text" as const, text: body }] : body,
    });
    followChat();
    setTurns((ts) => [...ts, { role: "user", text: label ?? t, ...(shot ? { shot: shot.url } : {}) }, { role: "assistant", parts: [] }]);
    const update = (fn: (a: Extract<Turn, { role: "assistant" }>) => void) => setTurns((ts) => {
      const copy = ts.slice();
      const last = { ...(copy[copy.length - 1] as Extract<Turn, { role: "assistant" }>) };
      last.parts = last.parts.map((x) => ({ ...x })) as Part[];
      fn(last); copy[copy.length - 1] = last; return copy;
    });
    const ac = new AbortController(); abort.current = ac; setBusy(true);
    const len = thread.history.length;
    try {
      await runTutorTurn(apiKey, fp, thread.history, {
        onText: (d) => update((a) => { const l = a.parts[a.parts.length - 1]; if (l && l.type === "text") l.text += d; else a.parts.push({ type: "text", text: d }); }),
        onTool: (runs) => update((a) => { a.parts.push({ type: "tool", runs }); }),
        onGraphic: (spec) => update((a) => { a.parts.push({ type: "graphic", spec }); }),
        onSet: (set) => update((a) => { a.parts.push({ type: "set", set }); }),
        onStatus: () => {},
      }, ac.signal);
    } catch (e) {
      thread.history.length = len - 1;
      update((a) => { a.error = e instanceof Error ? e.message : String(e); });
    } finally { setBusy(false); abort.current = null; }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); send(draft); };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } };

  return (
    <aside className="rv-tutor" aria-label="Dr Phil on this mistake">
      <div className="rv-tutor-head"><DrPhil size={30} title="Dr Phil" /><div><b>Dr Phil</b><span className="hint">AI tutor · sees your sheet for this mistake</span></div></div>
      {/* A page link from Dr Phil opens in a new tab here, so following it doesn't close the review. */}
      <div className="rv-tutor-scroll" ref={scrollBox} onClick={(e) => {
        const a = (e.target as HTMLElement).closest("a[data-site-link]");
        if (!a) return;
        e.preventDefault();
        window.open(a.getAttribute("href") ?? "#/home", "_blank", "noopener");
      }}>
        {turns.length === 0 && (
          <div className="rv-asks">
            {ASKS.map((a) => <button key={a.label} className="starter rv-ask" onClick={() => send(a.text, a.label)} disabled={!online || !apiKey}><a.icon size={14} aria-hidden="true" />{a.label}</button>)}
            {!online && <p className="hint">Dr Phil needs internet. The review itself works offline.</p>}
          </div>
        )}
        {turns.map((t, i) => t.role === "user" ? (
          <div key={i} className="msg msg-user">{t.shot && <div className="msg-shots"><img src={t.shot} alt="Your sheet, sent to Dr Phil" /></div>}<p>{t.text}</p></div>
        ) : (
          <div key={i} className="msg msg-ai">
            {t.parts.map((p, j) => p.type === "text" ? <Markdown key={j} text={p.text} /> : p.type === "graphic" ? <TutorGraphic key={j} spec={p.spec} /> : p.type === "set" ? <SetCard key={j} set={p.set} /> : <ToolLedger key={j} runs={p.runs} />)}
            {i === turns.length - 1 && busy && <p className="tutor-status"><LoaderCircle size={14} className="spin" aria-hidden="true" /> Dr Phil is thinking</p>}
            {t.error && <p className="notice" role="alert">{t.error}</p>}
          </div>
        ))}
      </div>
      {warn && <p className="notice" role="alert" data-noreport>{warn}</p>}
      <form className="rv-composer" onSubmit={submit}>
        <label htmlFor="rv-msg" className="sr-only">Message Dr Phil about this mistake</label>
        <textarea id="rv-msg" rows={1} placeholder={turns.length ? "Your step, or a question" : "Ask about this mistake"} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} />
        {busy
          ? <button type="button" className="btn btn-primary btn-icon" onClick={() => abort.current?.abort()} aria-label="Stop"><Square size={14} aria-hidden="true" /></button>
          : <button type="submit" className="btn btn-primary btn-icon" disabled={!draft.trim() || !online || !apiKey} aria-label="Send"><ArrowUp size={16} aria-hidden="true" /></button>}
      </form>
    </aside>
  );
}

// ---------- the end: what the log says, and practice aimed at it ----------
function Wrap({ g, items, reasons, onClose, onBack }: { g: WorkbookGrade; items: Item[]; reasons: Record<string, ReasonId>; onClose: () => void; onBack: () => void }) {
  const { apiKey, fp } = useSession();
  const online = useOnline();
  const [making, setMaking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const counts = REASONS.map((r) => ({ ...r, n: items.filter((it) => reasons[it.key] === r.id).length })).filter((r) => r.n);
  const max = Math.max(1, ...counts.map((r) => r.n));
  // Lesson 5 (trivia quiz) has no exercises of its own; Lesson 6 practises the same tools.
  const lessons = targetLessons(items.map((it) => ({ lesson: it.lesson === 5 ? 6 : it.lesson, reason: reasons[it.key] })))
    .filter((n) => LESSONS.some((L) => L.n === n && L.makers.length));
  // 30 minutes holds about three lessons' exercises; with four, start at an hour so none is dropped.
  const [minutes, setMinutes] = useState<number>(lessons.length > 3 ? 60 : 30);
  const history = useMemo(() => {
    const all = loadLog();
    return REASONS.map((r) => ({ ...r, n: all.filter((e) => e.reason === r.id).length })).filter((r) => r.n);
  }, []);
  const historyTotal = history.reduce((t, r) => t + r.n, 0);

  async function make() {
    if (!lessons.length) return;
    setMaking(true); setErr(null);
    try {
      const id = newMyId();
      const makers = pickMakers(id, lessons, minutes);
      const len = LENGTHS.find((l) => l.minutes === minutes) ?? LENGTHS[0];
      const focus = `Aim at this student's mistakes from ${g.title}: ` + items.slice(0, 14).map((it) => `${it.p.part.label}${it.lesson ? ` (Lesson ${it.lesson})` : ""}${reasons[it.key] ? `: ${reasonLabel(reasons[it.key])}` : ""}`).join("; ");
      let written: Awaited<ReturnType<typeof writeExamQuestions>> = [];
      if (apiKey && online) {
        try { written = await writeExamQuestions(apiKey, fp ?? "", writtenBrief(lessons, makers, id), lessons, len.written, focus.slice(0, 1500)); }
        catch { written = []; /* the Excel questions still make a full exam */ }
      }
      const spec = { id, lessons, minutes, makers, written, made: Date.now(), focus: `From your review of ${g.title}` };
      buildMyPaper(spec);
      saveMine(spec);
      onClose();
      location.hash = `#/generate/${id.slice(3)}`;
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally { setMaking(false); }
  }

  return (
    <div className="rv-wrap">
      <h2>Review done</h2>
      <p className="hint">{items.length} mistake{items.length === 1 ? "" : "s"} gone through. {Object.keys(reasons).length < items.length ? `${items.length - Object.keys(reasons).length} without a reason logged.` : "Every one logged."}</p>
      {counts.length > 0 && (
        <section aria-labelledby="rv-why">
          <h3 id="rv-why" className="review-h">Why they went wrong</h3>
          <ul className="rv-bars">
            {counts.map((r) => <li key={r.id}><span>{r.label}</span><span className="rv-bar" aria-hidden="true"><span style={{ width: `${(100 * r.n) / max}%` }} /></span><b className="num">{r.n}</b></li>)}
          </ul>
          {counts[0] && <p className="hint rv-advice">{({
            silly: "Mostly slips: on the exam, reread each answer cell before moving on, and keep formulas pointing at the data.",
            gap: "Mostly content gaps: the practice below leans on those lessons. Reread the red definitions first.",
            excel: "Mostly Excel: the practice below drills the functions. Lessons' Excel practice tabs are the fastest fix.",
            misread: "Mostly misreading: underline what each part asks (which tail, which value) before typing.",
            time: "Mostly time: sit the next one timed and skip a stuck part, then come back.",
            rounding: "Mostly rounding: leave the formula in the cell, never a typed rounded number.",
          } as Record<ReasonId, string>)[[...counts].sort((a, b) => b.n - a.n)[0].id]}</p>}
        </section>
      )}
      <section className="rv-make" aria-labelledby="rv-make-h">
        <h3 id="rv-make-h" className="review-h">Practice aimed at these mistakes</h3>
        {lessons.length ? (
          <>
            <p>A fresh exam on <b>{lessonsLabel(lessons)}</b>{counts.some((r) => r.id === "gap") ? ", content gaps first" : ""}. Marked when you upload it, like this one.</p>
            <div className="row">
              <div className="seg" role="group" aria-label="Length">
                {LENGTHS.slice(0, 2).map((l) => <button key={l.minutes} aria-pressed={minutes === l.minutes} onClick={() => setMinutes(l.minutes)}>{l.label}</button>)}
              </div>
              <button className="btn btn-primary" onClick={make} disabled={making}>{making ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}{making ? "Making your exam" : "Make my practice exam"}</button>
            </div>
            {!online && <p className="hint">Offline: the exam will have the Excel questions only.</p>}
          </>
        ) : <p className="hint">These mistakes aren't tied to lessons the generator covers. Ask Dr Phil for a set on any of them (“Give me 3 like this”).</p>}
        {err && <p className="notice" role="alert">{err}</p>}
      </section>
      {historyTotal > items.length && (
        <p className="hint">Your error log so far ({historyTotal} mistakes): {history.map((r) => `${r.label} ${r.n}`).join(" · ")}.</p>
      )}
      <div className="row">
        <button className="btn btn-ghost" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />Back to the mistakes</button>
        <button className="btn btn-secondary" onClick={onClose}><Check size={16} aria-hidden="true" />Done</button>
      </div>
    </div>
  );
}

export default function ReviewMode({ g, marks, onClose }: { g: WorkbookGrade; marks: Record<string, Mark>; onClose: () => void }) {
  const items = useMemo(() => reviewItems(g, marks), [g, marks]);
  const [i, setI] = useState(0);
  const [reasons, setReasons] = useState<Record<string, ReasonId>>(() => {
    const log = loadLog();
    return Object.fromEntries(items.flatMap((it) => { const e = log.find((x) => x.key === it.key); return e ? [[it.key, e.reason]] : []; }));
  });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const threads = useRef(new Map<string, Thread>()).current;
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    box.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [onClose]);
  useEffect(() => { box.current?.querySelector(".rv-main")?.scrollTo({ top: 0 }); }, [i]);

  function pick(it: Item, r: ReasonId) {
    setReasons((x) => ({ ...x, [it.key]: r }));
    logError({ key: it.key, paper: g.id, title: g.title, part: `${it.q.q.title.replace(/\.$/, "")}, ${it.p.part.id}) ${it.p.part.label}`.slice(0, 200), lesson: it.lesson, reason: r, ...(notes[it.key] ? { note: notes[it.key].slice(0, 300) } : {}), ts: Date.now() });
  }
  function saveNote(it: Item) {
    const r = reasons[it.key];
    if (r) pick(it, r);
  }

  const done = i >= items.length;
  const it = items[Math.min(i, items.length - 1)];
  const logged = Object.keys(reasons).filter((k) => items.some((x) => x.key === k)).length;

  // On <body>: an animated (transformed) ancestor would otherwise trap the fixed overlay inside the page.
  return createPortal(
    <div className="rv" role="dialog" aria-modal="true" aria-label={`Review mode: ${g.title}`} ref={box} tabIndex={-1}>
      <header className="rv-head">
        <div className="rv-title"><ClipboardList size={16} aria-hidden="true" /><b>Review mode</b><span className="hint">{g.title}</span></div>
        {items.length > 0 && (
          <div className="rv-progress" aria-label={`Mistake ${Math.min(i + 1, items.length)} of ${items.length}`}>
            {items.map((x, k) => (
              <button key={x.key} className={`rv-dot${k === i ? " now" : ""}${reasons[x.key] ? " logged" : ""}`} onClick={() => setI(k)} aria-label={`Mistake ${k + 1}${reasons[x.key] ? `, logged: ${reasonLabel(reasons[x.key])}` : ""}`} aria-current={k === i ? "step" : undefined} />
            ))}
            <span className="hint num">{done ? "Summary" : `${i + 1} of ${items.length}`} · {logged} logged</span>
          </div>
        )}
        <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Leave review mode"><X size={16} aria-hidden="true" /></button>
      </header>

      {items.length === 0 ? (
        <div className="rv-wrap"><h2>Nothing to review</h2><p className="hint">Every marked answer is right.</p><button className="btn btn-secondary" onClick={onClose}>Close</button></div>
      ) : done ? (
        <div className="rv-body rv-body-wrap"><Wrap g={g} items={items} reasons={reasons} onClose={onClose} onBack={() => setI(items.length - 1)} /></div>
      ) : (
        <div className="rv-body">
          <section className="rv-main" key={it.key} aria-labelledby="rv-q">
            <p className="hint rv-where">{it.q.section ?? ""}{it.lesson ? <>{it.q.section ? " · " : ""}<a href={`#/lesson/${it.lesson === 5 ? 6 : it.lesson}`} onClick={onClose}>Lesson {it.lesson}</a></> : null}{` · worth ${pts(it.p.points)} point${it.p.points === 1 ? "" : "s"}`}</p>
            <h2 id="rv-q">{it.q.q.title}</h2>
            {it.text && <p className="rv-text">{it.text}</p>}
            <h3 className="rv-part">{it.p.part.id}) {it.p.part.label}</h3>
            {it.snap ? <SnapGrid s={it.snap} /> : <p className="hint">No snapshot for this one (the answer cell wasn't found on a sheet).</p>}

            {it.written ? (
              <div className="rv-compare written">
                <div><span className="hint">You wrote</span><p>{it.p.mine || "Nothing"}</p></div>
                <div><span className="hint">Model answer</span><p>{String(it.p.part.answer)}</p></div>
                {it.p.part.keyPoints && <p className="hint">Full marks needs: {it.p.part.keyPoints.join("; ")}.</p>}
                {it.written.feedback && <p className="slip-note"><b>Marker:</b> {it.written.feedback}</p>}
              </div>
            ) : (
              <div className="rv-compare">
                <div className="rv-cell rv-yours"><span className="hint">Yours ({it.p.cell})</span><b className="num">{it.p.mine}</b></div>
                <div className="rv-cell rv-right"><span className="hint">Answer</span><b className="num">{it.p.answer}</b></div>
              </div>
            )}
            {!it.written && (
              <div className="rv-fix">
                {it.p.slip && <p className="slip-note"><b>Likely slip:</b> {it.p.slip}</p>}
                {it.p.roundedTo !== undefined && <p className="round-note">Right method, rounded to {it.p.roundedTo} decimal{it.p.roundedTo === 1 ? "" : "s"}: leave the formula in the cell.</p>}
                {it.p.ai && <p className="ai-note"><Sparkles size={12} aria-hidden="true" /> <b>Claude's check:</b> {it.p.ai.note}</p>}
                <div><span className="hint">The class's way</span> {it.p.part.excel.startsWith("=") ? <Formula f={it.p.part.excel} /> : <span>{it.p.part.excel}</span>}</div>
                {it.p.part.explain && <p className="hint">{it.p.part.explain}</p>}
              </div>
            )}

            <fieldset className="rv-why">
              <legend>Why did you get this wrong?</legend>
              <div className="rv-chips">
                {REASONS.map((r) => (
                  <button key={r.id} type="button" className="rv-chip" aria-pressed={reasons[it.key] === r.id} onClick={() => pick(it, r.id)} title={r.hint}>{r.label}</button>
                ))}
              </div>
              <label className="sr-only" htmlFor="rv-note">A note to yourself (optional)</label>
              <input id="rv-note" className="input rv-note" placeholder="A note to yourself (optional): what to do differently" value={notes[it.key] ?? ""} onChange={(e) => setNotes((x) => ({ ...x, [it.key]: e.target.value }))} onBlur={() => saveNote(it)} />
            </fieldset>

            <div className="row rv-nav">
              <button className="btn btn-ghost" onClick={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0}><ArrowLeft size={16} aria-hidden="true" />Back</button>
              <button className="btn btn-primary" onClick={() => setI((k) => k + 1)}>{i === items.length - 1 ? "Finish review" : "Next mistake"}<ArrowRight size={16} aria-hidden="true" /></button>
              {!reasons[it.key] && <span className="hint">Pick a reason first: it decides your practice.</span>}
            </div>
          </section>
          <ReviewTutor key={`tutor:${it.key}`} g={g} it={it} reason={reasons[it.key]} threads={threads} />
        </div>
      )}
    </div>,
    document.body,
  );
}
