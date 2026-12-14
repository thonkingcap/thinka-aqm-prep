// Dr Phil's site map and link check: every address he is given opens a real page, and the lists match the site.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LESSONS } from "./lessons/index.ts";
import { siteMapText } from "./siteMap.ts";
import { isSiteRoute, LESSON_NUMBERS, LESSON_TABS, UNIT_TABS, FINAL_TABS, AHEAD_TABS, AREA_IDS, GENERATE_CODES } from "./siteRoutes.ts";
import { prettyMath } from "./symbols.ts";
import { diagById } from "./diag/index.ts";
import { ALL_RANGES, genId } from "./diag/ranges.ts";

let n = 0;
const ok = (c: boolean, msg: string) => { assert.ok(c, msg); n++; };

// The lists match the lessons, the exams and each screen's own tabs.
assert.deepEqual([...LESSON_NUMBERS], LESSONS.map((L) => L.n)); n++;
const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const tabIds = (file: string) => {
  const s = src(file);
  const block = s.slice(s.indexOf("const TABS = ["), s.indexOf("] as const;", s.indexOf("const TABS = [")));
  return [...block.matchAll(/id: "([^"]*)"/g)].map((m) => m[1]).filter(Boolean);
};
assert.deepEqual(tabIds("../screens/Lessons.tsx"), [...LESSON_TABS]); n++;
assert.deepEqual(tabIds("../screens/Unit.tsx"), [...UNIT_TABS]); n++;
ok(src("../screens/Unit.tsx").includes('id: "kit"'), "Unit 2 has the kit tab");
assert.deepEqual(tabIds("../screens/Final.tsx"), [...FINAL_TABS]); n++;
assert.deepEqual(tabIds("../screens/Ahead.tsx"), [...AHEAD_TABS]); n++;
for (const id of AREA_IDS) ok(src("./areas.ts").includes(`id: "${id}"`), `area ${id} exists`);
for (const r of ALL_RANGES) ok(!!diagById(genId(r)), `practice exam ${genId(r)} exists`);
ok(GENERATE_CODES.includes("0709") && GENERATE_CODES.includes("u3"), "generate codes");
const app = src("../App.tsx");
for (const page of ["home", "lessons", "lesson", "units", "unit", "final", "ahead", "generate", "exam3", "area", "lab", "tutor", "key"]) ok(app.includes(`case "${page}"`), `App routes #/${page}`);

// Every concrete address in the site map and in Dr Phil's prompt examples is a real page.
const map = siteMapText();
const addrs = [...map.matchAll(/#\/[A-Za-z0-9/<>-]+/g)].map((m) => m[0]).filter((a) => !a.includes("<"));
ok(addrs.length > 60, `site map lists many pages (${addrs.length})`);
for (const a of addrs) ok(isSiteRoute(a), `site map address ${a} is a page`);
const prompt = src("./claude.ts");
for (const m of prompt.matchAll(/\]\((#\/[^)]+)\)/g)) ok(isSiteRoute(m[1]), `prompt example ${m[1]} is a page`);
ok(/Lesson 8: Linear models, breakeven/.test(map) && map.includes("#/lesson/8 ") && /Breakeven: monthly profit/.test(map), "breakeven is under Lesson 8");

// The check itself.
for (const good of ["#/lesson/8/practice", "#/lesson/8", "#/lesson/23/recall", "#/final", "#/final/defs", "#/generate/0709", "#/generate/u1", "#/unit/2/kit", "#/unit/1/papers", "#/ahead/diagnostic", "#/area/ci", "#/tutor", "#/lessons/"])
  ok(isSiteRoute(good), `${good} is a page`);
for (const bad of ["#/lesson/19", "#/lesson/5/practice", "#/lesson/08", "#/lesson/8/quiz", "#/unit/1/kit", "#/unit/3", "#/final/exam", "#/generate/0102", "#/area/x", "#/lessons/8", "#/admin", "https://example.com", "javascript:alert(1)", "#/lesson/8/practice/x", "lesson/8", "#lesson/8"])
  ok(!isSiteRoute(bad), `${bad} is not a page`);

// The chat runs prettyMath over each line before reading links: it must leave the addresses alone.
for (const a of addrs) ok(prettyMath(`[x](${a})`) === `[x](${a})`, `prettyMath keeps ${a}`);

console.log(`siteRoutes: ${n} checks passed`);
