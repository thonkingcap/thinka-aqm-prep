// Usage logs, so the site's author can see how many students it helps.
// Logged: a random visitor id, the name the student types, active minutes on the site, a count of Claude
// requests (which feature), each request's estimated cost and token counts, a short key tag (part of
// a one-way hash of the key, or "code" for access codes) so unique keys can be counted, and 👍/👎 on
// Dr Phil's replies (which reply number, plus an optional reason). Never the key itself or anything it
// could be rebuilt from, and never answers or messages. Feature ideas are the one piece of text kept,
// and only because the student writes and sends one on purpose.
// Rows go to a Supabase function that can only append (log_event); this key can't read anything back.
// Everything here is fire-and-forget: it never throws and never blocks the page.
import { useEffect, useState } from "react";

const ENDPOINT = "https://kxtdmgpecxlzyepshryw.supabase.co/rest/v1/rpc/log_event";
const PUBLISHABLE = "sb_publishable_fDz6DAgzrVmsxMp_THba5g_swF5jxXH";
const VISITOR_KEY = "aqm.visitor";
const NAME_KEY = "aqm.name";

export type ClaudeFeature = "tutor" | "mark" | "design" | "plan" | "verify";
type Kind = "hello" | "time" | "claude" | "key" | "cost" | "rate";
export type UsagePayload = { p_visitor: string; p_kind: Kind; p_name?: string; p_email?: string; p_seconds?: number; p_feature?: ClaudeFeature; p_page?: string; p_key_tag?: string; p_cost?: number; p_tokens_in?: number; p_tokens_out?: number; p_rating?: -1 | 0 | 1; p_ref?: string; p_detail?: RateReason };
export type RateReason = "wrong" | "confusing" | "long" | "off";

/** The current key's tag: the first 10 characters of its one-way fingerprint, or "code". */
let keyTag: string | null = null;
export function setUsageKey(tag: string | null) { keyTag = tag && /^[A-Za-z0-9_-]{1,16}$/.test(tag) ? tag : null; }
const withKey = () => (keyTag ? { p_key_tag: keyTag } : {});
/** The Babson email a student without a key signed in with (sent with their rows so the admin page can show it). */
let email: string | null = null;
export function setUsageEmail(e: string | null) {
  const changed = e !== email;
  email = e && /^[a-z0-9._%+-]+@babson\.edu$/i.test(e) ? e.toLowerCase() : null;
  if (changed && email) send(payload("hello"));
}

const store = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

function uuid(): string {
  try { if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID(); } catch { /* fall through */ }
  const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${h()}${h()}-${h()}-4${h().slice(1)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${h().slice(1)}-${h()}${h()}${h()}`;
}

export function visitorId(): string {
  let id = store.get(VISITOR_KEY);
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) { id = uuid(); store.set(VISITOR_KEY, id); }
  return id;
}

/** Logging is off in development unless localStorage "aqm.logdev" is set, and off when offline. */
function enabled(): boolean {
  const dev = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV;
  if (dev && !store.get("aqm.logdev")) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  return typeof fetch === "function";
}

const page = () => {
  try { return (location.hash.replace(/^#\/?/, "").split("/")[0] || "home").slice(0, 40); } catch { return undefined; }
};

/** Builds the row. Exported for the test. */
export function payload(kind: Kind, extra: Omit<UsagePayload, "p_visitor" | "p_kind"> = {}): UsagePayload {
  const name = getName();
  return { p_visitor: visitorId(), p_kind: kind, ...(name ? { p_name: name } : {}), ...(email ? { p_email: email } : {}), p_page: page(), ...extra };
}

function send(body: UsagePayload) {
  if (!enabled()) return;
  try {
    fetch(ENDPOINT, {
      method: "POST",
      keepalive: true,
      headers: { apikey: PUBLISHABLE, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => { /* ignore */ });
  } catch { /* ignore */ }
}

// ---------- name ----------
export function getName(): string | null {
  const n = store.get(NAME_KEY)?.trim();
  return n ? n.slice(0, 60) : null;
}
export const hasName = () => !!getName();
export function setName(name: string) {
  const n = name.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
  if (!n) return;
  store.set(NAME_KEY, n);
  send(payload("hello", { p_name: n }));
  try { window.dispatchEvent(new CustomEvent("aqm:name")); } catch { /* ignore */ }
}
/** True until the student has typed a name. Re-renders when they do. */
export function useNeedsName(): boolean {
  const [need, setNeed] = useState(() => !hasName());
  useEffect(() => {
    const on = () => setNeed(!hasName());
    window.addEventListener("aqm:name", on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener("aqm:name", on); window.removeEventListener("storage", on); };
  }, []);
  return need;
}

// ---------- events ----------
/** One row per request sent to Claude (the tutor's tool-loop follow-ups count as requests too). */
export function logClaude(feature: ClaudeFeature) { send(payload("claude", { p_feature: feature, ...withKey() })); }
export function logKeyAdded() { send(payload("key", withKey())); }
/** One row per Claude reply: its estimated cost in dollars and its tokens. */
export function logCost(cost: number, tokensIn: number, tokensOut: number) {
  if (!(cost >= 0) || !Number.isFinite(cost)) return;
  send(payload("cost", { p_cost: Math.round(cost * 1e6) / 1e6, p_tokens_in: Math.round(tokensIn), p_tokens_out: Math.round(tokensOut), ...withKey() }));
}

/** 👍 (1), 👎 (-1) or taken back (0) on one Dr Phil reply. `ref` is "<chat id>:<reply number>"; the latest row per ref counts. */
export function logRating(ref: string, rating: -1 | 0 | 1, reason?: RateReason) {
  if (!/^[A-Za-z0-9_-]{1,24}:[0-9]{1,4}$/.test(ref)) return;
  send(payload("rate", { p_rating: rating, p_ref: ref, ...(rating === -1 && reason ? { p_detail: reason } : {}) }));
}

// ---------- feature ideas ----------
const IDEA_ENDPOINT = ENDPOINT.replace(/log_event$/, "suggest_idea");
/** Sends a feature idea. Resolves when it's stored; throws a message a student can read if it isn't. */
export async function sendIdea(body: string, source: "prompt" | "button"): Promise<void> {
  const text = body.trim().slice(0, 1000);
  if (text.length < 3) throw new Error("Write a few more words first.");
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("You're offline. Try again when you're back online.");
  const dev = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV;
  if (dev && !store.get("aqm.logdev")) { console.info("[dev] idea not sent:", text); return; }
  const name = getName();
  let res: Response;
  try {
    res = await fetch(IDEA_ENDPOINT, {
      method: "POST",
      headers: { apikey: PUBLISHABLE, "Content-Type": "application/json" },
      body: JSON.stringify({ p_visitor: visitorId(), p_body: text, ...(name ? { p_name: name } : {}), p_page: page(), p_source: source }),
    });
  } catch { throw new Error("Couldn't reach the server. Check your connection and try again."); }
  const ok = res.ok ? await res.json().catch(() => false) : false;
  if (ok !== true) throw new Error(res.ok ? "You've sent a lot of ideas in the last hour. Try again a bit later." : `That didn't send (${res.status}). Try again in a minute.`);
}

// ---------- time on site ----------
const ACTIVE_KEY = "aqm.activeSec";
/** Active seconds on the site in this browser, all visits together (drives the ideas prompt). */
export function activeSeconds(): number { return Number(store.get(ACTIVE_KEY)) || 0; }

const TICK = 15_000;          // sample every 15 s
const IDLE = 10 * 60_000;     // no input for 10 min: stop counting (a forgotten tab)
const FLUSH = 5 * 60;         // send a row every 5 active minutes
let started = false;

// ---------- time in Excel ----------
// The class is done in Excel, so after a workbook is downloaded the student is usually in Excel, not
// on this tab. While an "Excel stretch" is open (from a download until an upload, at most EXCEL_WINDOW),
// time away from the tab is counted too, up to EXCEL_CAP per stretch away, and logged with page "excel".
// The away moment is kept in localStorage, so closing the tab and coming back to upload still counts.
const EXCEL_KEY = "aqm.excel";      // ms of the last workbook download, while the stretch is open
const AWAY_KEY = "aqm.away";        // ms the tab was last hidden or closed
export const EXCEL_WINDOW = 4 * 3600_000;   // a stretch closes 4 h after the last download
export const EXCEL_CAP = 90 * 60_000;       // at most 90 min counted per time away
const EXCEL_MIN = 30_000;                   // shorter trips away aren't worth a row

const num = (k: string) => { const n = Number(store.get(k)); return Number.isFinite(n) && n > 0 ? n : 0; };
const drop = (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };
/** True while a downloaded workbook is (probably) open in Excel. */
export function excelOpen(now = Date.now()): boolean { const s = num(EXCEL_KEY); return s > 0 && now - s < EXCEL_WINDOW; }
/** Milliseconds of time away to count: only inside the stretch, at most EXCEL_CAP. Exported for the test. */
export function excelCredit(since: number, away: number, back: number): number {
  if (!since || !away || back <= away || away < since) return 0;
  const end = Math.min(back, since + EXCEL_WINDOW);
  return Math.max(0, Math.min(end - away, EXCEL_CAP));
}
function creditExcel() {
  const away = num(AWAY_KEY);
  drop(AWAY_KEY);
  const ms = excelCredit(num(EXCEL_KEY), away, Date.now());
  if (ms < EXCEL_MIN) return;
  let s = Math.round(ms / 1000);
  store.set(ACTIVE_KEY, String(activeSeconds() + s));
  while (s > 0) { const part = Math.min(3600, s); s -= part; send(payload("time", { p_seconds: part, p_page: "excel" })); }
}

/** Counts time while the tab is visible and the student has touched it in the last 10 minutes. */
export function startUsageClock() {
  if (started || typeof window === "undefined") return;
  started = true;
  let pending = 0;               // active seconds not yet sent
  let last = Date.now();
  let lastInput = Date.now();
  const visible = () => document.visibilityState === "visible";
  let wasVisible = visible();       // visibility since the last sample, so the moment of hiding still counts

  const sample = () => {
    const now = Date.now();
    const dt = Math.min(now - last, TICK * 2); // a sleeping laptop doesn't count
    last = now;
    // With a workbook open in Excel beside the tab, the mouse is in Excel: allow a longer quiet spell.
    if (wasVisible && now - lastInput < (excelOpen(now) ? EXCEL_CAP : IDLE)) pending += dt / 1000;
    wasVisible = visible();
  };
  const flush = (min = 5) => {
    sample();
    const s = Math.min(3600, Math.round(pending));
    if (s < min) return;
    pending -= s;
    store.set(ACTIVE_KEY, String(activeSeconds() + s));
    try { window.dispatchEvent(new CustomEvent("aqm:active")); } catch { /* ignore */ }
    send(payload("time", { p_seconds: s }));
  };

  for (const ev of ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"]) {
    window.addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true });
  }
  setInterval(() => { sample(); if (pending >= FLUSH) flush(); }, TICK);
  const leave = () => { flush(); if (excelOpen()) store.set(AWAY_KEY, String(Date.now())); };
  document.addEventListener("visibilitychange", () => {
    if (visible()) { last = Date.now(); lastInput = Date.now(); wasVisible = true; creditExcel(); } else leave();
  });
  window.addEventListener("pagehide", leave);
  // Any .xlsx download opens (or refreshes) the stretch; an upload closes it.
  window.addEventListener("aqm:download", () => store.set(EXCEL_KEY, String(Date.now())));
  window.addEventListener("aqm:upload", () => { creditExcel(); drop(EXCEL_KEY); });
  if (!excelOpen()) drop(EXCEL_KEY);
  if (visible()) creditExcel();     // came back in a new tab after closing the old one
}
