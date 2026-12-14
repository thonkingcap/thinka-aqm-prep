// Every address on the site that Dr Phil may link to, and the check the chat uses before it shows one as a link.
// Kept free of heavy imports (it is loaded by the Markdown renderer). siteRoutes.test.ts checks these lists
// against the lessons, the practice exams and the screens' own tab lists, so a renamed tab can't leave a dead link.
import { ALL_RANGES, codeOf } from "./diag/ranges.ts";

/** Lessons with a page (#/lesson/<n>). There was no Lesson 19; Lesson 5 (trivia quiz) has no page. */
export const LESSON_NUMBERS = [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23] as const;

/** Each page's tabs, as the third part of the address (the first tab is the page's own address). */
export const LESSON_TABS = ["learn", "example", "recall", "check", "practice"] as const;
export const UNIT_TABS = ["lessons", "check", "papers"] as const; // Unit 2 adds "kit"
export const FINAL_TABS = ["hour", "test", "papers", "check", "defs"] as const;
export const AHEAD_TABS = ["diagnostic", "check", "papers"] as const;
export const AREA_IDS = ["ci", "ht1", "ht2", "two"] as const;
/** The tan-task sets (#/generate/tan01 … tan12): his tan "Task" cells redone with new numbers (screens/Tan.tsx). */
export const TAN_CODES = Array.from({ length: 12 }, (_, i) => `tan${String(i + 1).padStart(2, "0")}`);
export const GENERATE_CODES = [...ALL_RANGES.map(codeOf), ...TAN_CODES];

const has = (list: readonly (string | number)[], x: string | number | undefined) => x !== undefined && list.includes(x as never);

/** True for an in-site address like "#/lesson/8/practice" that opens a real page or tab. */
export function isSiteRoute(href: string): boolean {
  const m = /^#\/([a-z0-9/-]*)$/i.exec(href.trim());
  if (!m) return false;
  const [page, a, b, ...rest] = m[1].replace(/\/+$/, "").split("/");
  if (rest.length) return false;
  const only = a === undefined && b === undefined;
  switch (page) {
    case "home": case "lessons": case "units": case "exam3": case "lab": case "tutor": case "key":
      return only;
    case "lesson":
      return has(LESSON_NUMBERS, Number(a)) && String(Number(a)) === a && (b === undefined || has(LESSON_TABS, b));
    case "unit":
      return (a === "1" || a === "2") && (b === undefined || has(UNIT_TABS, b) || (a === "2" && b === "kit"));
    case "final":
      return b === undefined && (a === undefined || has(FINAL_TABS, a));
    case "ahead":
      return b === undefined && (a === undefined || has(AHEAD_TABS, a));
    case "generate":
      return b === undefined && (a === undefined || has(GENERATE_CODES, a));
    case "area":
      return b === undefined && has(AREA_IDS, a);
    default:
      return false;
  }
}
