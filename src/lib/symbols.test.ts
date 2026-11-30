// Maths written as computer syntax (\epsilon, beta_0, x^2) shows as the symbols on paper; code and formulas never change.
import assert from "node:assert/strict";
import { prettyMath } from "./symbols.ts";

const cases: [string, string][] = [
  ["Y = \\beta_0 + \\beta_1 X + \\epsilon", "Y = β₀ + β₁ X + ε"],
  ["the error term $\\varepsilon$", "the error term ε"],
  ["$\\hat{y} = b_0 + b_1 x$", "ŷ = b₀ + b₁ x"],
  ["\\(\\bar{x} \\pm 1.96 \\cdot \\frac{\\sigma}{\\sqrt{n}}\\)", "x̄ ± 1.96 · σ/√n"],
  ["R^2 = 0.81 and \\sigma^2 = 4", "R² = 0.81 and σ² = 4"],
  ["H_0: \\mu \\le 50", "H₀: μ ≤ 50"],
  ["beta_0 and beta1 and mu_0", "β₀ and β₁ and μ₀"],
  ["x-bar, x_bar and y-hat", "x̄, x̄ and ŷ"],
  ["the error term epsilon", "the error term ε"],
  ["sigma^2 over n", "σ² over n"],
  ["slope b1, intercept b0", "slope b₁, intercept b₀"],
  ["\\sum (y - \\hat{y})^2", "Σ (y - ŷ)²"],
  ["\\text{SE} = s/\\sqrt{n}", "SE = s/√n"],
  ["(answer cells alpha, n, X^bar)", "(answer cells α, n, X̄)"],
  ["p^15 and 1 − (1 − q)^15", "p¹⁵ and 1 − (1 − q)¹⁵"],
  ["the same as Z_{alpha/2}", "the same as Z_α/2"],
  ["variables X_i and H_0: mu = 100", "variables Xᵢ and H₀: μ = 100"],
];
for (const [input, want] of cases) assert.equal(prettyMath(input), want.normalize("NFC"), input);

const unchanged = [
  "Type `=SQRT(A1)^2` in C3, and `=T.INV(1-B1/2,B2-1)`",
  "It costs $5 and $10",
  "=(B4-$H$9)^2 filled down",
  "Get Ahead BETA lessons, a beta version",
  "Cell B1 holds n; x̄ = 12, s = 3, Z_α/2 = 1.96",
  "the alphabet, a sigmoid, mutual funds, file_name",
  "SLOPE(known_y's, known_x's): the Y range first",
  "=b0 cell + b1 cell*x1 + b2 cell*x2",
  "The population standard deviation is σ (sigma); the significance alpha α",
  "all 15 = NORM.DIST(10,7,3,TRUE)^15; at least one (=E18^10).",
  "Already in symbols: ŷ = b₀ + b₁x, ε, σ², √n",
];
for (const s of unchanged) assert.equal(prettyMath(s), s.normalize("NFC"), s);

console.log(`symbols.test: ${cases.length} conversions, ${unchanged.length} left alone OK`);
