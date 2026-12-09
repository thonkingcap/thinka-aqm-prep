// Every lesson, in course order. Each lesson file is written against kit.ts and checked by lessons.test.ts.
import type { Lesson, UnitId } from "./types.ts";
import { RED_DEFS } from "./red.ts";
import { prettyMath as pm } from "../symbols.ts";
import { LESSON_01 } from "./l01.ts";
import { LESSON_02 } from "./l02.ts";
import { LESSON_03 } from "./l03.ts";
import { LESSON_04 } from "./l04.ts";
import { LESSON_06 } from "./l06.ts";
import { LESSON_07 } from "./l07.ts";
import { LESSON_08 } from "./l08.ts";
import { LESSON_09 } from "./l09.ts";
import { LESSON_10 } from "./l10.ts";
import { LESSON_11 } from "./l11.ts";
import { LESSON_12 } from "./l12.ts";
import { LESSON_13 } from "./l13.ts";
import { LESSON_14 } from "./l14.ts";
import { LESSON_15 } from "./l15.ts";
import { LESSON_16 } from "./l16.ts";
import { LESSON_17 } from "./l17.ts";
import { LESSON_18 } from "./l18.ts";
import { LESSON_20 } from "./l20.ts";
import { LESSON_21 } from "./l21.ts";
import { LESSON_22 } from "./l22.ts";
import { LESSON_23 } from "./l23.ts";

const ALL: Lesson[] = [LESSON_01, LESSON_02, LESSON_03, LESSON_04, LESSON_06, LESSON_07, LESSON_08, LESSON_09, LESSON_10, LESSON_11, LESSON_12, LESSON_13, LESSON_14, LESSON_15, LESSON_16, LESSON_17, LESSON_18, LESSON_20, LESSON_21, LESSON_22, LESSON_23].sort((a, b) => a.n - b.n);

/** Lessons with his red-highlighted definitions tagged (see red.ts). */
export const LESSONS: Lesson[] = ALL.map((L) => shown({ ...L, defs: L.defs.map((d) => ({ ...d, red: RED_DEFS.has(`${L.n}|${d.term}`) })) }));

/**
 * The text a student reads, with maths as symbols (H_0: mu → H₀: μ, X_i → Xᵢ, p^15 → p¹⁵; see symbols.ts).
 * Terms, ids, Excel formulas and function names are kept exactly, since saved marks and workbooks use them.
 */
function shown(L: Lesson): Lesson {
  return {
    ...L,
    summary: pm(L.summary),
    defs: L.defs.map((d) => ({ ...d, text: pm(d.text) })),
    examples: L.examples.map((e) => ({ ...e, setup: pm(e.setup), takeaway: e.takeaway && pm(e.takeaway), steps: e.steps.map((st) => ({ ...st, say: pm(st.say) })) })),
    quiz: L.quiz.map((q) => ({ ...q, q: pm(q.q), options: q.options.map(pm), why: pm(q.why) })),
    excel: L.excel.map((x) => ({ ...x, use: pm(x.use) })),
    watch: L.watch.map(pm),
  };
}

export const lessonByN = (n: number) => LESSONS.find((l) => l.n === n) ?? null;
export const lessonsInUnit = (u: UnitId) => LESSONS.filter((l) => l.unit === u);
