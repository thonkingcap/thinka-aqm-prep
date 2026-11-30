// Turns maths written as computer syntax (LaTeX like \epsilon or \hat{y}, or ASCII like beta_0,
// x^2, x-bar) into the symbols a student would see on paper: ε, ŷ, β₀, x², x̄. Used on Dr Phil's
// replies and pictures, and on lesson text, as a safety net: text already in symbols is unchanged.
// Inline code (`=SQRT(A1)^2`) and Excel formulas (a word starting with "=") are never touched.

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ",
  vartheta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ",
  tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};
const COMMANDS: Record<string, string> = {
  cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠",
  approx: "≈", sim: "~", infty: "∞", to: "→", rightarrow: "→", leftarrow: "←", sum: "Σ", prod: "Π", int: "∫",
  partial: "∂", ldots: "…", cdots: "⋯", dots: "…", circ: "°", degree: "°", percent: "%", "%": "%", "$": "$",
  in: "∈", notin: "∉", cap: "∩", cup: "∪", emptyset: "∅", sqrt: "√", neg: "¬", ell: "ℓ", prime: "′",
};
const SUB: Record<string, string> = {
  0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉", "+": "₊", "-": "₋", "−": "₋",
  "=": "₌", "(": "₍", ")": "₎", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ",
  p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ",
};
const SUP: Record<string, string> = {
  0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻", "−": "⁻",
  "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ", k: "ᵏ", x: "ˣ", t: "ᵗ",
};
const HAT = "̂";
const BAR = "̄";

/** `s` in sub- or superscript characters, or null when one of its characters has none. */
function script(s: string, map: Record<string, string>): string | null {
  let out = "";
  for (const c of s) {
    const m = map[c];
    if (!m) return null;
    out += m;
  }
  return out;
}

/** One LaTeX snippet (no $ delimiters) as plain symbols. */
function fromLatex(tex: string): string {
  let s = tex;
  for (let guard = 0; guard < 4; guard++) {
    const before = s;
    s = s
      .replace(/\\([A-Za-z]+)(?![A-Za-z])/g, (m, name: string) => (name === "sqrt" ? m : GREEK[name] ?? COMMANDS[name] ?? m))
      .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname|textbf|textit|mbox)\s*\{([^{}]*)\}/g, "$1")
      .replace(/\\(?:hat|widehat)\s*\{\s*([A-Za-z])\s*\}|\\(?:hat|widehat)\s+([A-Za-z])/g, (_, a, b) => (a ?? b) + HAT)
      .replace(/\\(?:bar|overline)\s*\{\s*([A-Za-z])\s*\}|\\(?:bar|overline)\s+([A-Za-z])/g, (_, a, b) => (a ?? b) + BAR)
      .replace(/\\(?:overline|bar)\s*\{([^{}]*)\}/g, "$1" + BAR)
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a: string, b: string) => `${wrap(a)}/${wrap(b)}`)
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a: string) => `√${wrap(a)}`);
    if (s === before) break;
  }
  return s
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\s*([()[\]|.]|\\[{}])/g, (_, d: string) => (d === "." ? "" : d.replace("\\", "")))
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\\\\/g, " ")
    .replace(/\\([A-Za-z]+|[%$])/g, (m, name: string) => GREEK[name] ?? COMMANDS[name] ?? m)
    .replace(/\{([^{}]*)\}/g, (m, inner: string, at: number, all: string) => (all[at - 1] === "^" || all[at - 1] === "_" ? m : inner));
}

/** Brackets a fraction part that is more than one symbol, so a/b reads the right way. */
const wrap = (s: string) => (/^[\w.√αβγδεθλμνπρσφχωΣΔ̂̄]+$/u.test(s.trim()) ? s.trim() : `(${s.trim()})`);

/** Sub- and superscripts written with _ and ^, after a letter, digit, symbol or bracket. */
function scripts(s: string): string {
  return s
    .replace(/([A-Za-z0-9α-ωΑ-Ω)\]̂̄])\^\{([^{}]+)\}|([A-Za-z0-9α-ωΑ-Ω)\]̂̄])\^(-?[0-9]+|[nikxt]\b)/gu, (m, a, b, c, d) => {
      const sup = script((b ?? d).replace(/-/g, "−"), SUP);
      return sup ? (a ?? c) + sup : m;
    })
    .replace(/(?<![A-Za-z])([A-Za-zα-ωΑ-Ω][̂̄]?)_\{([^{}]+)\}|(?<![A-Za-z])([A-Za-zα-ωΑ-Ω][̂̄]?)_([0-9]+|[a-z])(?![A-Za-z0-9_'])/gu, (m, a, b, c, d) => {
      const sub = script(b ?? d, SUB);
      // No subscript characters for it (Z_{α/2}): keep the class's Z_α/2, without the braces.
      return sub ? (a ?? c) + sub : b !== undefined ? `${a}_${b}` : m;
    });
}

/** ASCII spellings: beta_0, mu0, x-bar, y_hat, sigma^2, epsilon, b1, R^2. */
function ascii(s: string): string {
  return s
    .replace(/\b([xXyYdD])\^?[-_ ]?bar\b/g, (_, v: string) => v + BAR)
    .replace(/\b([yYpP])[-_ ]?hat\b/g, (_, v: string) => v + HAT)
    .replace(/\b(alpha|beta|epsilon|varepsilon|sigma|mu|theta|lambda|rho)(?=(?:_?[0-9])|\^|\b)/g, (m, name: string, at: number, all: string) =>
      // "beta" alone is also a word (a beta version), so only change it as a symbol: beta_0, beta1, beta^2.
      (name === "beta" && !/^_?[0-9]|^\^/.test(all.slice(at + m.length))) ||
      // A name explaining the symbol right beside it ("σ (sigma)", "alpha α") stays a word.
      all.slice(Math.max(0, at - 4), at + m.length + 4).includes(GREEK[name])
        ? m
        : GREEK[name],
    )
    .replace(/([αβεσμθλρ])_?([0-9])\b/g, (_, g: string, d: string) => g + SUB[d])
    .replace(/\b([bx])([0-9])\b/g, (_, v: string, d: string) => v + SUB[d]);
}

/** A word that is (part of) an Excel formula: =…, a function call like NORM.DIST(, or a cell like E18 or $H$9. */
const EXCEL = /^[(]?=|[A-Z]{2,}(?:\.[A-Z0-9]+)*\(|\$?\b[A-Z]{1,2}\$?[0-9]+\^/;

/** A run of prose (no code) with its maths as symbols. Words starting with "=" (Excel formulas) are kept. */
function prose(text: string): string {
  // Delimited maths first: \( … \), \[ … \], $$ … $$, and $ … $ when it holds LaTeX (not "$5 and $10").
  let s = text
    .replace(/\\\((.+?)\\\)|\\\[(.+?)\\\]|\$\$(.+?)\$\$/g, (_, a, b, c) => fromLatex(a ?? b ?? c))
    .replace(/\$([^$\n]{1,120}?)\$/g, (m, inner: string) => (/\\[A-Za-z]|[\^_]\{?[\w−-]/.test(inner) && !/^\s|\s$/.test(inner) ? fromLatex(inner) : m));
  // Stray LaTeX commands outside delimiters.
  if (/\\[A-Za-z]/.test(s)) s = fromLatex(s);
  // Excel words are set aside while the rest is converted (whole text, so names can see their neighbours).
  const kept: string[] = [];
  const masked = s
    .split(/(\s+)/)
    .map((w) => (EXCEL.test(w) ? `${kept.push(w) - 1}` : w))
    .join("");
  return scripts(ascii(masked)).replace(/(\d+)/g, (_, i: string) => kept[Number(i)]);
}

/** Text with maths written as symbols. Inline `code` is left exactly as it is. */
export function prettyMath(text: string): string {
  if (!/[\\^_$]|bar\b|hat\b|alpha|beta|epsilon|sigma|\bmu|theta|lambda|rho|\b[bx][0-9]\b/.test(text)) return text;
  return text
    .split(/(`+[^`]*`+)/)
    // A part that starts with "=" is an Excel formula written out (=b0 cell + b1 cell*x1): leave it whole.
    .map((part, i) => (i % 2 || part.trimStart().startsWith("=") ? part : prose(part).normalize("NFC")))
    .join("");
}
