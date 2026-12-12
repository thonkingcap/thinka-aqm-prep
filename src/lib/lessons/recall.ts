// Active recall for a lesson: its brain map is the lesson's own definitions and Excel functions, shown by
// name only. The student writes what they remember; Dr Phil marks each against the professor's wording
// (the definition text, or how he uses the function), and the map remembers how it went, on this device.
//
// Nothing new is authored here: every answer comes from the lesson file, which comes from his notes.
import type { Lesson } from "./types.ts";

export type RecallKind = "def" | "excel";
export type RecallNode = {
  /** Stable id: "<lesson>|d|<term>" or "<lesson>|x|<function>". */
  id: string;
  kind: RecallKind;
  /** What the student sees. */
  name: string;
  /** What they're asked to write. */
  ask: string;
  /** His answer, from the lesson file. */
  answer: string;
  /** Highlighted red in his notes. */
  red?: boolean;
  source?: string;
};

const ASK_DEF = "What is it? Define it the way he did, with an example if you can.";
const ASK_EXCEL = "What does it do, and how does he use it in this lesson?";
/** For an Excel entry that is a task (a chart, a column, a test), not a function or Toolpak tool. */
const ASK_TASK = "How do you do it in Excel, and what does he use it for in this lesson?";
const isFunction = (fn: string) => /^(=|\(|[A-Z][A-Z0-9.]+\b(?![a-z])|Toolpak|Data Analysis|Random Number|Histogram \()/.test(fn);

/** A lesson file's definitions are written for reading, so some don't work as a "define it" prompt: a heading like
 *  "Example" or "It depends on the definition", a worked case, a rule, a repeat of another node. Each of those is
 *  tuned here by its id: `null` leaves it off the map, otherwise a clearer name and/or a question that the
 *  lesson's text actually answers. recall.test.ts checks every id still exists. */
export const TUNE: Record<string, null | { name?: string; ask?: string }> = {
  // Lesson 1
  "1|d|Data (instances)": { name: "Data as instances of a variable", ask: "How is data related to a variable? Give examples." },
  "1|d|Two types of data": { ask: "What are the two types of data?" },
  "1|d|It depends on the definition": { name: "Discrete or continuous: it can depend on the definition", ask: "Why can the same variable count as discrete or continuous? Use his miles-from-home example." },
  "1|d|Excel as a calculator": { ask: "How do you write a formula in Excel, and which symbols do the arithmetic?" },
  "1|x|= + − * / ^": null, // the same as "Excel as a calculator"
  // Lesson 2
  "2|d|Cell": { ask: "What is a cell, and how is a cell named?" },
  "2|d|Rows and columns": { ask: "How are rows and columns labelled?" },
  "2|d|Writing an array": { name: "How to write an array", ask: "How do you write an array? Give an example." },
  "2|d|Column and row (arrays)": { name: "Column and row arrays", ask: "What are a column array and a row array? Give an example of each." },
  "2|d|Excel is a calculator": { ask: "In what sense is Excel a calculator? Give examples." },
  "2|d|Value or string": { name: "Value or string", ask: "What is the difference between a value and a string in Excel?" },
  "2|d|Displayed vs stored": { name: "Displayed vs stored values", ask: "Why can the number Excel displays differ from the value it stores? Give an example." },
  "2|d|Formula": { ask: "How must every Excel formula begin? Give an example." },
  "2|d|Relative and absolute references (key fact)": { ask: "When you fill a formula, what happens to B6, $K$4, E$8 and $D13?" },
  "2|d|ORDER SIZE (IF)": { name: "Classifying rows with IF", ask: "Orders of 10,000 or more are Large, others Small. What formula labels each row?" },
  "2|d|Conditional counts and sums": { ask: "Which functions answer 'how many O-ring orders?', 'how many payments under 30?', 'O-ring orders from one supplier?' and 'total cost of one item?'" },
  "2|x|Filling and $": null, // the same as "Relative and absolute references"
  // Lesson 3
  "3|d|Two dimensions": null, // folded into "Which way round"
  "3|d|Example": null, // the example belongs to "Independent and dependent variables"
  "3|d|Independent and dependent variables": { ask: "What are independent and dependent variables? Give his exam-score example." },
  "3|d|Which way round": { name: "Which variable goes on which axis", ask: "Which variable goes on the horizontal axis and which on the vertical axis?" },
  "3|d|Choosing a chart": { ask: "What decides which type of chart is appropriate?" },
  "3|d|Line": { name: "Line chart", ask: "When do you use a line chart? Give his example." },
  "3|d|Scatter": { name: "Scatter chart", ask: "When do you use a scatter chart? Give his example." },
  "3|d|Bar": { name: "Bar chart", ask: "When do you use a bar chart? Give his example." },
  "3|d|Pie": { name: "Pie chart", ask: "When do you use a pie chart? Give his example." },
  "3|d|Not exhaustive → no pie": { name: "When a pie chart is wrong", ask: "X is categorical, but a pie chart is still wrong. Why?" },
  "3|d|All charts must": { name: "What every chart needs", ask: "What must every chart have?" },
  "3|d|Axis titles carry units": { ask: "What must an axis title say? Give a wrong and a right example." },
  "3|d|The six charts (key fact)": { ask: "Name the six charts. What must you be able to do with them?" },
  "3|x|Insert › Charts": { ask: "How do you insert a chart, and which chart types are there?" },
  // Lesson 4
  "4|d|n and Xᵢ": { ask: "What do n and Xᵢ stand for in a sample?" },
  "4|d|Range and mid range": { ask: "What are the range and the mid range, and how do you work them out?" },
  "4|d|Quartiles and IQR": { ask: "What does QUARTILE.INC give for k = 0 to 4, and what is the IQR?" },
  "4|d|Whiskers (boxplot)": { name: "Boxplot whiskers", ask: "Where do a boxplot's upper and lower whiskers end?" },
  "4|d|Z-score and outliers": { ask: "What is a Z-score, and how does it pick out outliers?" },
  // Lesson 6
  "6|d|Outliers": null, // a lead-in; the two definitions follow
  "6|d|Numerical descriptive measures": { ask: "Which measures go in his table of numerical descriptive measures?" },
  "6|d|Bins (Toolpak histogram)": { ask: "What are bins, and which values does each bin count in a Toolpak histogram?" },
  "6|x|MAX, MIN": { ask: "What does he check with MAX and MIN before anything else?" },
  // Lesson 7
  "7|d|Describing a histogram": { ask: "Which words can describe a histogram's shape?" },
  "7|d|Earthquake histogram": { name: "His earthquake histogram", ask: "Describe the shape of his earthquake histogram, and why he called it a bad chart." },
  "7|d|Mortality histogram": { name: "His mortality histogram", ask: "Describe the shape of his mortality histogram and explain the spike at birth." },
  "7|d|Skew and mean vs median (key fact)": { name: "Skew and mean vs median", ask: "In left-skewed data, how do the mean, median and mode compare? Why?" },
  "7|d|Revenue and total cost lines": { ask: "What are the revenue and total cost lines? Say what each letter stands for." },
  "7|x|Absolute references in a line": { ask: "How do you fill a column of R and TC values so the constants stay fixed?" },
  // Lesson 8
  "8|d|Least number to make a profit": { ask: "How do you get the least number you must sell to make a profit? Give his example." },
  "8|d|Line from two points": { ask: "How do you find the slope and intercept of a line through two points?" },
  "8|d|Three ways of finding a probability": { ask: "What are the three ways of finding a probability? Give an example of each." },
  "8|d|All probabilities add to 1": { name: "Probabilities add to 1", ask: "What must the probabilities of all the outcomes add up to?" },
  "8|d|Random number generation (Toolpak)": { ask: "What are the steps to simulate a random variable with the Toolpak?" },
  "8|x|TR and TC columns with $ references": { ask: "How do you build the TR and TC columns so they fill down correctly?" },
  "8|x|=F/(P−V)": { name: "Breakeven quantity in Excel", ask: "How do you work out the breakeven quantity in Excel, and the revenue at breakeven?" },
  // Lesson 9
  "9|d|Expectation and the simulated average": { ask: "How does the average of 1000 simulated rolls relate to E[X]? What price would you pay to play his game?" },
  "9|d|Four ways of making new events from old": { ask: "What are the four ways of making new events from old ones?" },
  "9|d|Not A": { name: "Pr(not A)", ask: "How do you find Pr(not A) from Pr(A)?" },
  "9|x|=1-SUM(...)": { name: "A missing probability", ask: "How do you find a missing probability in a distribution table?" },
  // Lesson 10
  "10|d|Simulation and frequency table": { ask: "How do you simulate 1000 rolls and make a frequency table?" },
  "10|d|Single values have probability 0": { ask: "For a continuous random variable, why is Pr(X = 50 cm) zero?" },
  "10|d|Total area 1 and the uniform density": { ask: "What is the total area under a density? What height is the uniform density on 0 to 100?" },
  "10|d|Piecewise-linear densities (key fact)": { name: "Densities made of straight lines", ask: "How do you find an unknown height, and then probabilities, for a density made of straight lines?" },
  "10|d|Values from probabilities: NORM.INV (key fact)": { name: "Values from probabilities: NORM.INV", ask: "How do you find the value with a given probability below it?" },
  "10|d|Empirical rule (key fact)": { name: "Empirical rule", ask: "What share of a normal distribution lies within 1, 2 and 3 standard deviations of the mean?" },
  "10|x|Z-score: =(x-mean)/std_dev or STANDARDIZE": { name: "Z-score in Excel" },
  // Lesson 11
  "11|d|Half of a normal is below the mean": { ask: "For a normal X with mean 100, what is Pr(X < 100), and why?" },
  "11|d|Less than": { name: "Normal probability: less than", ask: "For IQ ~ N(100, 15²), how do you find Pr(X < 78)?" },
  "11|d|Greater than": { name: "Normal probability: greater than", ask: "For IQ ~ N(100, 15²), how do you find Pr(X > 78)?" },
  "11|d|Between": { name: "Normal probability: between", ask: "For IQ ~ N(100, 15²), how do you find Pr(70 < X < 120)?" },
  "11|d|Independent selections multiply": { ask: "Two people are picked independently. How do you find the chance both have IQ > 78?" },
  "11|d|All of n and at least one (key fact)": { name: "All of n, and at least one", ask: "With n independent picks each with probability p, what are Pr(all n) and Pr(at least one doesn't)?" },
  "11|d|Expectation, two ways": { ask: "What are the two ways of computing E[X] in Excel?" },
  "11|d|Variance and standard deviation of X": { ask: "How do you compute Var[X] and the standard deviation of X in Excel?" },
  "11|d|Simulating 1000 trials": { ask: "How do you simulate 1000 trials of his game and find your average winnings?" },
  "11|d|Percentiles": { ask: "How do you find a percentile of simulated trials? Which function does he use?" },
  "11|d|Monte Carlo simulation (key fact)": { name: "Monte Carlo simulation" },
  "11|d|Realistic simulated numbers": { ask: "How do you turn a simulated normal number into a realistic count of customers?" },
  "11|d|Inventory bookkeeping": { ask: "How are units sold, shortage and next week's inventory worked out?" },
  // Lesson 12
  "12|d|A sample as random variables": { ask: "How do you model a sample of size n with random variables?" },
  "12|d|Z-score of a sample mean (key fact)": { name: "Z-score of a sample mean" },
  "12|d|Averaging makes a bell (the simulation tasks)": { name: "Averaging makes a bell", ask: "What happens to the histogram as you average more draws? What did his simulation show?" },
  "12|d|NORM.INV": { ask: "What does NORM.INV find?" },
  "12|d|Normal notation": { ask: "What does X ~ N(μ, σ²) mean?" },
  // Lesson 13
  "13|d|Why the normal matters": null, // the same as Lesson 12's "Normal notation"
  "13|d|A sample as random variables": { ask: "How do you model a sample of size n with random variables?" },
  "13|d|Range for the sample mean (the potential task)": { name: "Range for the sample mean", ask: "How do you find the range with a (1 − α) chance of holding the sample mean?" },
  "13|d|Probability for the sample mean (key fact)": { name: "Probability for the sample mean", ask: "How do you find Pr(X̄ < 10.5)?" },
  "13|x|ABS": { ask: "What does ABS measure in this lesson?" },
  // Lesson 14
  "14|d|Z_α/2 (key fact)": { name: "Z_α/2", ask: "How do you find Z_α/2 for a (1 − α) interval? Give it for 90% and 95%." },
  "14|d|Scenario 1: μ and σ known (key fact)": { name: "Scenario 1: μ and σ known", ask: "With μ and σ known, what are the lower and upper limits, and what do they hold?" },
  "14|d|Scenario 2: σ known, μ unknown (key fact)": { name: "Scenario 2: σ known, μ unknown", ask: "With σ known but μ unknown, what are the lower and upper limits, and what do they hold?" },
  "14|d|Landing outside is not a surprise": { name: "Landing outside a 90% interval", ask: "2 of 27 students landed outside the 90% interval. Is that a surprise? Why?" },
  "14|x|Arithmetic": { name: "Interval limits in Excel", ask: "How do you write the lower and upper limits in Excel?" },
  // Lesson 15
  "15|d|Why an unknown σ is a problem": { ask: "Why is an unknown σ a problem when you build an interval?" },
  "15|d|Estimate; biased estimator": { name: "Biased estimator", ask: "What is an estimate, and when is it biased?" },
  "15|d|Biased versus unbiased (his examples)": { name: "Biased versus unbiased", ask: "Which variance estimate is biased and which is unbiased?" },
  "15|d|T.DIST and T.INV": { ask: "How do T.DIST and T.INV compare with NORM.DIST and NORM.INV?" },
  "15|d|Scenario 3: nothing known (key fact)": { name: "Scenario 3: nothing known", ask: "With μ and σ both unknown, what are the lower and upper limits?" },
  "15|d|Interpreting an interval": { ask: "How do you say in words what an interval means? Give one for each scenario." },
  // Lesson 16
  "16|d|Significance α (Step 0)": { name: "Significance α (Step 0)" },
  "16|d|The big idea": { name: "The big idea of a hypothesis test", ask: "What is the big idea behind a hypothesis test?" },
  "16|d|p-value (Step 2)": { name: "p-value (Step 2)" },
  "16|d|Sample statistic": { ask: "In a test about the mean, what is the sample statistic?" },
  "16|d|Two tails": { name: "Two-tailed p-value", ask: "How do you get the p-value for a two-tailed test?" },
  "16|d|Decision (Step 3)": { ask: "How do you decide whether to reject the null hypothesis?" },
  "16|d|Rejecting is not proof": { ask: "If you reject H₀, does that prove it is false? Why?" },
  "16|d|Critical values": { ask: "What are critical values, and how do they give the same decision as the p-value?" },
  "16|d|Non-normal data": { ask: "His trivia scores weren't normal. Why could he still test the mean?" },
  // Lesson 17
  "17|d|T test, σ unknown (Exercise 1)": { name: "T test when σ is unknown", ask: "Walk through the T test when σ is unknown: the standard error, the statistic and the p-value." },
  "17|d|Critical value check": { ask: "How do you check the decision with critical values?" },
  "17|d|Z test, σ assumed (Exercises 2–3)": { name: "Z test when σ is assumed", ask: "Walk through the Z test when σ is assumed: the standard error, the statistic and the p-value." },
  "17|d|Why σ matters (Exercise 4)": { name: "Why σ matters", ask: "What happens to the Z statistic when the assumed σ is larger? Why?" },
  "17|d|Critical values before the sample (Exercise 5)": { name: "Critical values before the sample", ask: "Can you find critical values before you see the sample? Find them for 10 boxes at α = 1%." },
  "17|d|What about dispersion?": null, // a lead-in to the variance
  "17|d|Simulating the sample variance": { ask: "What did his simulation of sample means and sample variances show about their shapes?" },
  "17|d|One-tailed test, H₀: μ ≤ μ₀": { ask: "Which tail rejects H₀: μ ≤ μ₀? Give the critical value and the p-value." },
  "17|d|One-tailed test, H₀: μ ≥ μ₀": { ask: "Which tail rejects H₀: μ ≥ μ₀? Give the critical value and the p-value." },
  "17|d|Mean and std dev of 0/1 outcomes": { ask: "For outcomes recorded as 1 or 0, what are the sample mean and sample variance?" },
  "17|d|Paired data": { ask: "How do you test a paired sample?" },
  // Lesson 18
  "18|d|FACT: the pdf for sample variance": { name: "The distribution of the sample variance", ask: "For a sample of n independent, identical normal variables, what distribution describes the sample variance?" },
  "18|d|The chi-squared distribution": { ask: "How is the chi-squared distribution like the t-distribution, and how is it different?" },
  "18|d|Variance test, Steps 0–1": { ask: "What are steps 0 and 1 of the variance test?" },
  "18|d|Variance test, Step 2": { ask: "What is step 2 of the variance test: the statistic, and the functions for p-values and critical values?" },
  "18|d|Variance test, Step 3": { ask: "What is step 3 of the variance test: when do you reject?" },
  "18|d|Which tail": { name: "Which tail in a variance test", ask: "Which tail rejects H₀: σ² ≤ σ₀²? Give the p-value and the critical value." },
  "18|d|Two populations": { name: "Comparing two populations", ask: "When would you compare two populations? Give examples." },
  "18|d|Same steps for two samples": { ask: "Do the steps of a hypothesis test change for two samples? List them." },
  "18|d|Unpaired vs paired": { ask: "What is the difference between unpaired and paired samples, and how do you test a paired one?" },
  // Lesson 20
  "20|d|Sample points": { ask: "What do xᵢ and yᵢ stand for?" },
  "20|d|Predicting with the line": { ask: "How do you use the line of best fit to predict? Use his 50 shots example." },
  // Lesson 21
  "21|d|SST, SSE and SSR": { ask: "What are SST, SSE and SSR? Give each formula." },
  "21|d|Total and explainable variation columns": { ask: "What goes in the total and explainable variation columns, and how do they give SST and SSR?" },
  "21|d|SST = SSE + SSR": { ask: "How do SST, SSE and SSR relate, and when does that hold exactly?" },
  "21|d|SSE: the penalty score": { ask: "What does SSE measure?" },
  "21|d|Interpreting the standard error": { ask: "What does the standard error tell you about a model? Should it be big or small?" },
  "21|d|Interpreting R²": { ask: "What does R² tell you? What does a good model have?" },
  "21|d|The quartet: look at the chart": { name: "His quartet: look at the chart", ask: "Four data sets have nearly the same trendline and R². What does that teach you?" },
  "21|d|Toolpak residuals for the LINE assumptions": { ask: "How do you get residuals from the Toolpak, and what do you comment on with them?" },
  // Lesson 22
  "22|d|Choosing x and y": { ask: "In his college data, which variable is x and which is y? Why?" },
  "22|d|A residual, interpreted": { name: "Interpreting a residual", ask: "Babson's residual was large and positive. What does that mean?" },
  "22|d|SST, SSE and SSR in the Toolpak": { ask: "Where do SST, SSE and SSR appear in the Toolpak report?" },
  "22|d|R² interpreted": { name: "Interpreting R² (college data)", ask: "His college model had R² = 0.43. What did he conclude?" },
  "22|d|Standard error interpreted": { name: "Interpreting the standard error (college data)", ask: "His college model's standard error was 12,597. What does that mean?" },
  "22|d|Predicting forwards": { ask: "How do you predict y from x with the line of best fit?" },
  "22|d|Predicting backwards": { ask: "How do you find the x that gives a particular y?" },
  "22|d|Deciding from the Toolpak": { ask: "How do you decide the slope test from the Toolpak report, and how do you put it in words?" },
  "22|d|The test statistic by hand": { ask: "How do you find the slope's test statistic, degrees of freedom and critical values by hand?" },
  "22|d|Residual analysis": { ask: "Which three charts make up a residual analysis, and why do you need one?" },
  "22|d|Ordered residuals: independence": { ask: "What does the ordered residual chart check, and what should it look like?" },
  "22|d|The (x, residual) chart: linearity and equal variances": { ask: "What does the (x, residual) chart check, and what should it look like?" },
  "22|d|Histogram of residuals: normality": { ask: "What does the histogram of residuals check, and what should it look like?" },
  // Lesson 23
  "23|d|Running it in the Toolpak": { ask: "How do you run a multiple regression in the Toolpak?" },
  "23|d|Prediction": { name: "Predicting with several x's", ask: "How do you predict y from a multiple regression? Use his pie example." },
  "23|d|Interpreting a coefficient": { ask: "What does a coefficient βⱼ mean in a multiple regression?" },
  "23|d|R² and adjusted R²": { ask: "Why is adjusted R² used instead of R² to compare models with different numbers of x's?" },
  "23|d|Dropping insignificant variables": { ask: "Some P-values are above α. What do you do?" },
  "23|d|Straightening exponential growth": { ask: "The scatter chart curves sharply upwards. What do you do?" },
  "23|d|Residual analysis, again": { name: "Residual analysis after any regression", ask: "After any regression, which three charts do you make and what do you say about them?" },
};

function tuned(id: string, name: string, ask: string) {
  const t = TUNE[id];
  if (t === null) return null;
  return { name: t?.name ?? name.replace(/ \(key fact\)$/, ""), ask: t?.ask ?? ask };
}

export const recallNodes = (L: Lesson): RecallNode[] => [
  ...L.defs.flatMap((d) => {
    const id = `${L.n}|d|${d.term}`;
    const t = tuned(id, d.term, ASK_DEF);
    return t ? [{ id, kind: "def" as const, ...t, answer: d.text, red: !!d.red, source: d.source }] : [];
  }),
  ...L.excel.flatMap((x) => {
    const id = `${L.n}|x|${x.fn}`;
    const t = tuned(id, x.fn, isFunction(x.fn) ? ASK_EXCEL : ASK_TASK);
    return t ? [{ id, kind: "excel" as const, ...t, answer: x.use }] : [];
  }),
];

/** Pure. Every node id the lesson files could produce, tuned away or not (for the test). */
export const allRecallIds = (L: Lesson) => [...L.defs.map((d) => `${L.n}|d|${d.term}`), ...L.excel.map((x) => `${L.n}|x|${x.fn}`)];

// ---------- what the student remembered ----------
export type Score = 0 | 0.5 | 1;
export type RecallMark = { score: Score; ts: number };
const KEY = "aqm.recall.v1";
export const RECALL_EVENT = "aqm:recall";

/** Pure. The saved marks from storage text, keeping only well-formed ones. */
export function parseRecall(raw: string | null): Record<string, RecallMark> {
  try {
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, RecallMark> = {};
    for (const [k, m] of Object.entries(v as Record<string, unknown>)) {
      const o = m as Partial<RecallMark> | null;
      if (o && (o.score === 0 || o.score === 0.5 || o.score === 1) && typeof o.ts === "number") out[k] = { score: o.score, ts: o.ts };
    }
    return out;
  } catch {
    return {};
  }
}

export function readRecall(): Record<string, RecallMark> {
  try { return parseRecall(localStorage.getItem(KEY)); } catch { return {}; }
}

export function saveRecall(marks: Record<string, Score>) {
  const all = { ...readRecall() };
  const ts = Date.now();
  for (const [id, score] of Object.entries(marks)) all[id] = { score, ts };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private window: progress just isn't kept */ }
  window.dispatchEvent(new CustomEvent(RECALL_EVENT));
}

export type Strength = "new" | "weak" | "partial" | "solid";
export const strengthOf = (m: RecallMark | undefined): Strength => (!m ? "new" : m.score === 1 ? "solid" : m.score === 0.5 ? "partial" : "weak");

/** Pure. How many of a lesson's nodes are solid, and how many have been tried. */
export function recallSummary(nodes: RecallNode[], marks: Record<string, RecallMark>) {
  let solid = 0, tried = 0;
  for (const n of nodes) {
    const m = marks[n.id];
    if (!m) continue;
    tried++;
    if (m.score === 1) solid++;
  }
  return { solid, tried, total: nodes.length };
}

/** Pure. The nodes worth another go: never tried, or not yet solid. */
export const notSolid = (nodes: RecallNode[], marks: Record<string, RecallMark>) => nodes.filter((n) => marks[n.id]?.score !== 1);
