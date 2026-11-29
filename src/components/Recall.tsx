// A lesson's Active recall tab: the brain map (the lesson's terms and Excel functions, by name only), a sheet to
// write what you remember, and Dr Phil's check against the professor's wording. Marks are kept per term.
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Brain, Check, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";
import type { Lesson } from "../lib/lessons/types.ts";
import { notSolid, readRecall, RECALL_EVENT, recallNodes, recallSummary, saveRecall, strengthOf, type RecallNode, type Score, type Strength } from "../lib/lessons/recall.ts";
import { checkRecall } from "../lib/ai.ts";
import { useOnline } from "../lib/online.ts";
import { useSession } from "../session.tsx";
import "./recall.css";

type Mark = { score: Score; feedback?: string; by: "phil" | "self" };
type Phase = "map" | "write" | "review";

const STRENGTH: Record<Strength, string> = { new: "Not tried", weak: "Missed", partial: "Partly", solid: "Had it" };
const SCORES: { s: Score; label: string }[] = [{ s: 1, label: "Had it" }, { s: 0.5, label: "Partly" }, { s: 0, label: "Missed" }];

function useRecallMarks() {
  const [marks, setMarks] = useState(readRecall);
  useEffect(() => {
    const on = () => setMarks(readRecall());
    window.addEventListener(RECALL_EVENT, on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener(RECALL_EVENT, on); window.removeEventListener("storage", on); };
  }, []);
  return marks;
}

export default function RecallPanel({ L }: { L: Lesson }) {
  const nodes = useMemo(() => recallNodes(L), [L]);
  const saved = useRecallMarks();
  const { apiKey, fp } = useSession();
  const online = useOnline();
  const [phase, setPhase] = useState<Phase>("map");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [sheet, setSheet] = useState<RecallNode[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sum = recallSummary(nodes, saved);
  const weak = notSolid(nodes, saved);

  function start(list: RecallNode[]) {
    if (!list.length) return;
    setSheet(list); setAnswers({}); setMarks({}); setError(null); setPicked(new Set());
    setPhase("write");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  function keep(next: Record<string, Mark>) {
    setMarks(next);
    saveRecall(Object.fromEntries(Object.entries(next).map(([id, m]) => [id, m.score])));
  }

  async function checkWithPhil() {
    if (!apiKey) return;
    setChecking(true); setError(null);
    try {
      // Short ids for Claude to echo back: the real ids hold symbols (H₀, σ) it might not copy exactly.
      const items = sheet.map((n, i) => ({ id: `r${i + 1}`, question: `${n.name}: ${n.ask}`, model: n.answer, keyPoints: [], answer: answers[n.id] ?? "" }));
      const res = await checkRecall(apiKey, fp ?? "", `Lesson ${L.n}, ${L.title}`, items);
      keep(Object.fromEntries(res.map((m, i) => [sheet[i].id, { score: m.score, feedback: m.feedback, by: "phil" as const }])));
      setPhase("review");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setChecking(false);
    }
  }
  function markMyself() {
    // Blank boxes are clearly missed; the rest wait for the student's own mark.
    const blank = Object.fromEntries(sheet.filter((n) => !(answers[n.id] ?? "").trim()).map((n) => [n.id, { score: 0 as Score, by: "self" as const }]));
    keep(blank);
    setPhase("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const setScore = (id: string, s: Score) => keep({ ...marks, [id]: { ...marks[id], score: s, by: marks[id]?.by ?? "self" } });

  // ---------- the map ----------
  if (phase === "map") {
    const branches: { title: string; list: RecallNode[] }[] = [
      { title: "Definitions and key facts", list: nodes.filter((n) => n.kind === "def") },
      { title: "In Excel", list: nodes.filter((n) => n.kind === "excel") },
    ];
    const pickedList = nodes.filter((n) => picked.has(n.id));
    return (
      <section className="panel recall" aria-labelledby="rc-h">
        <div className="panel-head">
          <h2 id="rc-h">Brain map</h2>
          <span className="hint num">{sum.solid} of {sum.total} recalled{sum.tried > sum.solid ? ` · ${sum.tried - sum.solid} to go again` : ""}</span>
        </div>
        <p className="rc-intro">Everything in this lesson, by name only. Write down what you remember about each one, no notes. Then Dr Phil checks it against the professor's notes.</p>
        <div className="rc-meter" aria-hidden="true"><span style={{ width: `${(sum.solid / (sum.total || 1)) * 100}%` }} /></div>

        <div className="rc-map">
          <div className="rc-root"><Brain size={15} aria-hidden="true" />Lesson {L.n}: {L.title}</div>
          <div className="rc-branches">
            {branches.filter((b) => b.list.length).map((b) => (
              <div key={b.title} className="rc-branch">
                <h3 className="rc-branch-name">{b.title}</h3>
                <ul className="rc-nodes">
                  {b.list.map((n) => {
                    const st = strengthOf(saved[n.id]);
                    return (
                      <li key={n.id}>
                        <button type="button" className={`rc-node rc-${st}`} aria-pressed={picked.has(n.id)} onClick={() => toggle(n.id)} title={`${STRENGTH[st]}${n.red ? " · in red in his notes" : ""}. Click to pick.`}>
                          {picked.has(n.id) && <Check size={12} aria-hidden="true" className="rc-tick" />}
                          <span className={b.title === "In Excel" ? "mono rc-fn" : undefined}>{n.name}</span>
                          {n.red && <span className="rc-red" aria-label="In red in his notes" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="rc-legend hint" aria-hidden="true">
          {(["new", "weak", "partial", "solid"] as const).map((s) => <span key={s}><i className={`rc-dot rc-${s}`} />{STRENGTH[s]}</span>)}
          <span><i className="rc-red rc-red-key" />In red in his notes</span>
        </div>

        <div className="row rc-actions">
          {pickedList.length > 0 ? (
            <>
              <button className="btn btn-primary" onClick={() => start(pickedList)}>Recall the {pickedList.length} I picked</button>
              <button className="btn btn-ghost btn-small" onClick={() => setPicked(new Set())}>Clear</button>
            </>
          ) : (
            <>
              <button className="btn btn-primary" onClick={() => start(sum.tried ? weak : nodes)} disabled={sum.tried > 0 && !weak.length}>
                {sum.tried ? (weak.length ? `Recall the ${weak.length} not yet solid` : "All recalled") : `Recall all ${nodes.length}`}
              </button>
              {sum.tried > 0 && <button className="btn btn-ghost" onClick={() => start(nodes)}>Recall all {nodes.length}</button>}
              <span className="hint">Or click terms on the map to pick a few.</span>
            </>
          )}
        </div>
      </section>
    );
  }

  // ---------- writing and the check ----------
  const reviewing = phase === "review";
  const unmarked = reviewing ? sheet.filter((n) => !marks[n.id]).length : 0;
  const got = sheet.reduce((s, n) => s + (marks[n.id]?.score ?? 0), 0);
  const again = sheet.filter((n) => (marks[n.id]?.score ?? 0) < 1);

  return (
    <section className="panel recall" aria-labelledby="rc-h">
      <div className="panel-head">
        <h2 id="rc-h">{reviewing ? "How you did" : "From memory"}</h2>
        <button className="linkish rc-back" onClick={() => setPhase("map")}><ArrowLeft size={13} aria-hidden="true" />Brain map</button>
      </div>
      {!reviewing ? (
        <p className="rc-intro">No notes, no tabs. Write what you remember in any words. Leave a box blank if nothing comes.</p>
      ) : unmarked ? (
        <p className="rc-intro">Compare with his notes and mark each one yourself: <b>{unmarked} left</b>.</p>
      ) : (
        <p className="rc-score"><b className="num">{Number.isInteger(got) ? got : got.toFixed(1)} / {sheet.length}</b> recalled{marks[sheet[0]?.id]?.by === "phil" ? ". Marked by Dr Phil; change any you disagree with." : "."}</p>
      )}

      <ol className="rc-sheet">
        {sheet.map((n, i) => {
          const m = marks[n.id];
          return (
            <li key={n.id} className={`rc-card${m ? ` rc-card-${strengthOf({ score: m.score, ts: 0 })}` : ""}`}>
              <div className="rc-card-head">
                <span className="rc-card-n num">{i + 1}</span>
                <div>
                  <h3 className={n.kind === "excel" ? "mono rc-fn" : undefined}>{n.name}{n.red && <span className="pill pill-warn rc-red-pill">In red</span>}</h3>
                  <p className="hint">{n.ask}</p>
                </div>
              </div>
              {!reviewing ? (
                <textarea
                  className="rc-text"
                  value={answers[n.id] ?? ""}
                  onChange={(e) => setAnswers((a) => ({ ...a, [n.id]: e.target.value }))}
                  autoFocus={i === 0}
                  rows={3}
                  aria-label={`What you remember about ${n.name}`}
                  disabled={checking}
                />
              ) : (
                <div className="rc-compare">
                  <div>
                    <p className="rc-label">You wrote</p>
                    <p className="rc-wrote">{(answers[n.id] ?? "").trim() || <span className="hint">Nothing.</span>}</p>
                  </div>
                  <div>
                    <p className="rc-label">In his notes</p>
                    <p className="rc-his">{n.answer}</p>
                    {n.source && <p className="hint rc-src">{n.source}</p>}
                  </div>
                  {m?.feedback && <p className="rc-feedback"><Sparkles size={13} aria-hidden="true" />{m.feedback}</p>}
                  <div className="seg rc-seg" role="group" aria-label={`Did you have ${n.name}?`}>
                    {SCORES.map(({ s, label }) => (
                      <button key={s} type="button" aria-pressed={m?.score === s} className={`rc-seg-${s === 1 ? "solid" : s === 0.5 ? "partial" : "weak"}`} onClick={() => setScore(n.id, s)}>{label}</button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!reviewing ? (
        <div className="row rc-actions">
          {apiKey
            ? <button className="btn btn-primary" onClick={checkWithPhil} disabled={checking || !online} title={online ? undefined : "Needs internet"}>
                {checking ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
                {checking ? "Dr Phil is checking" : "Check with Dr Phil"}
              </button>
            : null}
          <button className={`btn ${apiKey ? "btn-ghost" : "btn-primary"}`} onClick={markMyself} disabled={checking}>Show his notes and mark myself</button>
          {error && <p className="notice rc-error" role="alert">{error}</p>}
        </div>
      ) : (
        <div className="row rc-actions">
          {again.length > 0 && !unmarked && <button className="btn btn-primary" onClick={() => start(again)}><RotateCcw size={15} aria-hidden="true" />Try the {again.length} I didn't have again</button>}
          <button className={`btn ${again.length && !unmarked ? "btn-ghost" : "btn-primary"}`} onClick={() => setPhase("map")}>Back to the brain map</button>
        </div>
      )}
    </section>
  );
}
