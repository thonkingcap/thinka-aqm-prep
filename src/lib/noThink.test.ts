// How the site turns thinking off for each model (Sonnet 5.5 refuses "disabled"; Opus 5.5 can't turn it off).
import { noThinkFor, isThinkingError, nextNoThink, isToolChoiceError } from "./ai.ts";

let f = 0;
const ok = (c: boolean, m: string) => { if (!c) { f++; console.log("FAIL", m); } };
ok(noThinkFor("claude-sonnet-5") === "disabled", "Sonnet 5 takes disabled");
ok(noThinkFor("claude-sonnet-46") === "disabled", "Sonnet 4.6 takes disabled");
ok(noThinkFor("claude-sonnet-5-5") === "between_tools", "Sonnet 5.5 takes between_tools");
ok(noThinkFor("claude-opus-5-5") === "omit", "Opus 5.5 can't turn thinking off");
// The 400 the shared server returned for Sonnet 5.5 on Dec 13, as the SDK reports it.
const e = Object.assign(new Error(`400 {"type":"error","error":{"type":"invalid_request_error","message":"To turn thinking off on this model, send \\"thinking\\": {\\"type\\": \\"between_tools\\"} instead of {\\"type\\": \\"disabled\\"}."}}`), { status: 400 });
ok(isThinkingError(e), "that 400 is a thinking error");
ok(!isToolChoiceError(e), "and not a tool_choice error");
ok(nextNoThink(e, "disabled") === "between_tools", "after it, try between_tools");
ok(nextNoThink(new Error("400 thinking.type: disabled is not supported"), "between_tools") === "omit", "then leave thinking out");
ok(nextNoThink(e, "omit") === null, "and stop after that");
ok(!isThinkingError(Object.assign(new Error("429 rate limited"), { status: 429 })), "a 429 is not a thinking error");
console.log(`${f ? "FAILED" : "PASS"}: thinking-off per model`);
if (f) process.exit(1);
