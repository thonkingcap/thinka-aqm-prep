// Test fixture for "Make your own": one exam per lesson using every one of its Excel makers, plus written
// questions, so diag.test.ts proves the conversion from lesson exercises to exam tabs for the whole course.
//   node --experimental-strip-types src/lib/diag/diag.test.ts src/lib/diag/custom.fixture.ts
import { LESSONS } from "../lessons/index.ts";
import { buildMyPaper, type MySpec } from "./custom.ts";

const W = (lesson: number) => [
  { lesson, q: `Explain in a sentence or two what your answer to Question 1 tells the manager about Lesson ${lesson}'s topic.`, model: "A full answer states the value found in Question 1, what it measures in context, and the decision it supports.", points: ["states the value", "explains it in context"], marks: 2 },
  { lesson, q: "Why did you use the Excel function you chose in Question 1 rather than another one?", model: "Because the question asks for this specific quantity and that function computes it from the data, as in class.", points: ["names the function", "says why it fits"], marks: 1 },
];
export const MY_FIXTURES = LESSONS.map((L) => buildMyPaper({
  id: `dx:myfix${L.n}`, lessons: [L.n], minutes: 60, made: 0,
  makers: L.makers.map((m) => m.key), written: W(L.n),
} satisfies MySpec));
