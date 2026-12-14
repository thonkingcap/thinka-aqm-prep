// Dr Phil's directory of the site: every page, what it is for, and which lesson holds which topic, so he can
// send a student straight to the right page or tab. Built from the lessons and exam lists themselves, so it
// stays in step with the site. Deterministic text: it sits in the cached system prompt.
import { LESSONS } from "./lessons/index.ts";
import { GROUPS, codeOf } from "./diag/ranges.ts";
import { TAN_GROUPS } from "./tan/meta.ts";

const UNIT_NAME = { 1: "Unit 1 (Exam 1)", 2: "Unit 2 (Exam 2)", 3: "Regression (since Exam 2, on the final only)" } as const;

function lessonLines(): string {
  return LESSONS.map((L) => {
    const ex = L.examples.map((e) => e.title).join("; ");
    const pr = L.makers.map((m) => m.title).join("; ");
    return `- Lesson ${L.n}: ${L.title}. #/lesson/${L.n} · ${UNIT_NAME[L.unit]}\n  Worked examples: ${ex}\n  Excel practice tabs: ${pr}`;
  }).join("\n");
}

function tanLines(): string {
  return TAN_GROUPS.map((g) => `${g.title} (Lesson${g.lessons.length > 1 ? "s" : ""} ${g.lessons.join(", ")}) #/generate/tan${g.code}`).join(" · ");
}

function examLines(): string {
  return GROUPS.map((g) => `- ${g.title} (${g.blurb.replace(/\.$/, "")}): ${g.ranges.map((r) => `${r.label} #/generate/${codeOf(r)}`).join(" · ")}`).join("\n");
}

export function siteMapText(): string {
  return `# The site's pages (for sending students to the right place)

Addresses are links inside the site. Write them as Markdown links with a short, clear label, e.g. [Lesson 8: Excel practice](#/lesson/8/practice).

Main pages (the menu):
- Home #/home: the hub; jump to any lesson, unit or the final.
- Lesson by lesson #/lessons: the list of every lesson. Each lesson page #/lesson/<n> has five tabs:
  - Learn #/lesson/<n> (or /learn): his definitions (red = the ones he highlighted), the Excel functions he used, and exam tips.
  - Worked example #/lesson/<n>/example: his examples solved step by step in Excel.
  - Active recall #/lesson/<n>/recall: a brain map of the lesson's terms and functions; the student writes each from memory and Dr Phil checks it.
  - Quick check #/lesson/<n>/check: a short multiple-choice quiz in the browser, no Excel.
  - Excel practice #/lesson/<n>/practice: downloadable Excel workbooks on that lesson's topics (one tab per topic, listed below), with an answer key; upload the filled file to have it marked.
- Unit by unit #/units. Unit 1 #/unit/1 and Unit 2 #/unit/2 each have: Diagnostic (the page itself: a full practice exam in that midterm's layout), Lessons #/unit/<u>/lessons, Mixed check #/unit/<u>/check (a quiz across the unit), Review papers #/unit/<u>/papers (Excel papers mixing the unit's lessons). Unit 2 also has the Midterm 2 toolkit #/unit/2/kit (last spring's Exam 3, the four study areas, the test lab).
- Final review #/final: How to prepare (the page itself: his announcement, what's on it, his study order, progress by unit), 1-hour diagnostic #/final/hour (45 points, a third each Exam 1 / Exam 2 / regression), Practice test #/final/test (full length, in the final's layout), Review papers #/final/papers, Mixed check #/final/check (15-question quiz across the course), Every definition #/final/defs (all his definitions in one list, good for the two pages of handwritten notes).
- Practice (Practice Generation) #/generate: ready-made practice exams in his exam format, marked on upload, with written answers marked by Dr Phil; and "Make your own" on the same page, where the student picks lessons and a length and the site builds a fresh exam. The ready-made exams:
${examLines()}
- His tan tasks (on the same Practice page, first row): the cells he fills tan in his notes are tasks students are expected to be able to do on the exam. Each set redoes a group of them with new numbers (Set A / Set B), marked on upload, with an answer key: ${tanLines()}
- Regression #/ahead: Lessons 20–23 together, with a Diagnostic #/ahead/diagnostic, a Quick check #/ahead/check and a Practice paper #/ahead/papers.
- Dr Phil #/tutor: this chat (it can also build custom Unit 2 practice sets).
- API key and balance #/key: the shared credit left, or switching to their own Claude key.
Older Midterm 2 pages, still working: Exam 3 #/exam3 (last spring's Exam 3 as a diagnostic), the four study areas #/area/ci (confidence intervals), #/area/ht1 (hypothesis testing I), #/area/ht2 (hypothesis testing II), #/area/two (two-sample tests), and the Test lab #/lab (try a one-sample hypothesis test with your own numbers and see the Excel formulas and the picture).

Things available on every marked upload (any practice workbook, paper or exam uploaded on any of the pages above): a report of what was right and wrong, "Review my mistakes" (one mistake at a time beside the student's own sheet, a "why did I get it wrong" log, and Dr Phil to ask), then a targeted practice exam built from their weak lessons. The lightbulb in the menu suggests a feature; "Have a problem?" reports a bug.

Where each topic is taught and practised (lesson by lesson):
${lessonLines()}`;
}
