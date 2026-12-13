// Daniel's study group for the final: his own write-up, the schedule and how to reach him.
// Opens by itself once per browser (after the name prompt) until the last session; after that only by button.
// While it is up the start pop-up waits (StartDialog checks studyGroupPending()).
import { useEffect, useRef, useState } from "react";
import { AtSign, Phone, X } from "lucide-react";
import "./studygroup.css";

// Bumped with each schedule update so everyone sees the pop-up once more.
const SEEN = "aqm.studygroup.seen.dec13";
/** The day after the last session (Tue 15 Dec): from then on it no longer opens by itself. */
const ENDS = new Date(2026, 11, 16);
export const studyGroupLive = () => new Date() < ENDS;
/** The latest change, shown at the top of the pop-up until it is over. */
const UPDATE = { text: "Today (Sun Dec 13) I'll be in the Foundry from 3:30 to 5:30 PM running a study group. Come through!", until: new Date(2026, 11, 13, 17, 30) };
export const openStudyGroup = () => window.dispatchEvent(new CustomEvent("aqm:studygroup"));

function seen(): boolean {
  try { return localStorage.getItem(SEEN) === "1"; } catch { return true; }
}
function markSeen() {
  try { localStorage.setItem(SEEN, "1"); } catch { /* ignore */ }
}
/** True while the study group pop-up is still to be shown automatically. */
export const studyGroupPending = () => studyGroupLive() && !seen();

/** Rooms come from the booking confirmations; a session without one yet says TBD. */
type Slot = { time: string; where?: string };
const TBD = "Location TBD";
const SCHEDULE: { day: string; slots: Slot[]; what?: string }[] = [
  { day: "Thu Dec 10", slots: [{ time: "5–7 PM", where: "Olin Hall, Classroom 120" }], what: "Full course overview" },
  { day: "Fri Dec 11", slots: [{ time: "No session" }] },
  { day: "Sat Dec 12", slots: [{ time: "11 AM–1 PM", where: "Olin Hall, Classroom 202" }, { time: "6–8 PM", where: TBD }], what: "Course review" },
  { day: "Sun Dec 13", slots: [{ time: "11 AM–1 PM", where: TBD }, { time: "3:30–5:30 PM", where: "The Foundry" }, { time: "6–8 PM", where: TBD }], what: "Course review" },
  { day: "Mon Dec 14", slots: [{ time: "No session" }], what: "Dr. Phil holds his course review" },
  { day: "Tue Dec 15", slots: [{ time: "11 AM–1 PM", where: TBD }], what: "Light review and short quiz" },
];

export default function StudyGroup({ allowed }: { allowed: boolean }) {
  const [open, setOpen] = useState(() => allowed && studyGroupPending());
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { if (allowed && studyGroupPending()) setOpen(true); }, [allowed]);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("aqm:studygroup", on);
    return () => window.removeEventListener("aqm:studygroup", on);
  }, []);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>(".start-x")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("a[href], button")];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() {
    const first = !seen();
    markSeen();
    setOpen(false);
    // The first time, the start pop-up was held back for this one: let it show now.
    if (first) window.dispatchEvent(new CustomEvent("aqm:studygroup-closed"));
  }

  if (!open) return null;
  return (
    <div className="start-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="start sg" role="dialog" aria-modal="true" aria-labelledby="sg-title" ref={box}>
        <button className="start-x" onClick={close} aria-label="Close"><X size={16} aria-hidden="true" /></button>
        <p className="sg-kicker">AQM final · Wed Dec 16</p>
        <h2 id="sg-title">Study group for the final</h2>
        {new Date() < UPDATE.until && <p className="sg-update" role="status"><b>Update:</b> {UPDATE.text}</p>}

        <div className="sg-body">
          <div className="sg-letter">
            <p>I'm (Daniel Idemudia) organizing a study group for the final. Full transparency, I am not an AQM whiz. I'm an above average student but I need a strong ending to secure an A. I'll be providing structure for the study group but I'll ultimately be relying on all the participants to help each other smoothen out gaps in our understanding.</p>
            <p>The study group is centered around the active recall method. We're going to review chunky parts of the course constantly and ask each other to recall that information to make sure that it sits in.</p>
            <p>There's also going to be a lot of practice problems and even if you get the answer right, you'll be asked to explain why it's right.</p>
            <p>I'll also have worksheets generated that simulate what I anticipate Dr. Phil's finals to look like.</p>
            <p>AI will be an aid in this process but it will not be the center of the course. The materials we'll use to study for the course will be generated with AI's assistance but most questions people have will be answered peer to peer. The purpose of this is two fold: #1 you get the answer to ur question, and #2 the person answering gets practice thinking about why something is the way that it is.</p>
            <p>Anyways, I hope it's helpful and if you want to change something about the way it's structured, talk to me whenever.</p>
          </div>

          <aside className="sg-side">
            <h3>Schedule</h3>
            <ol className="sg-schedule">
              {SCHEDULE.map(({ day, slots, what }) => (
                <li key={day} className={slots[0].where ? undefined : "off"}>
                  <b>{day}</b>
                  {slots.map((s) => (
                    <span key={s.time} className="sg-slot">
                      {s.time}
                      {s.where && <span className={s.where === TBD ? "sg-where tbd" : "sg-where"}>{s.where}</span>}
                    </span>
                  ))}
                  {what && <span className="sg-what">{what}</span>}
                </li>
              ))}
            </ol>
            <h3>Shoot me a heads up if you're coming</h3>
            <div className="sg-contact">
              <a className="btn btn-primary" href="sms:+18572345945"><Phone size={15} aria-hidden="true" /> (857) 234 5945</a>
              <a className="btn btn-ghost" href="https://instagram.com/thonkingcap" target="_blank" rel="noopener noreferrer"><AtSign size={15} aria-hidden="true" /> thonkingcap</a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
