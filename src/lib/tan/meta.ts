// Generated from the tan-task practice builder (Dec 13 2026). His tan "Task" cells, grouped; the practice
// workbooks are public/tan/tanNN.xlsx (id tan:NN) and the keys tanNN-key.xlsx. Marking data: answers.json.
export type TanTask = { source: string; cell: string; text: string };
export type TanGroup = { code: string; title: string; lessons: number[]; tasks: TanTask[]; tabs: string[]; parts: number };
export const TAN_GROUPS: TanGroup[] = [
 {
  "code": "01",
  "title": "Simulate any discrete random variable",
  "lessons": [
   9,
   10
  ],
  "tasks": [
   {
    "source": "Lesson 9, notes.xlsx",
    "cell": "Expectation!B17",
    "text": "Task: Use the RNG to produce 1000 dice rolls. Record the frequency of each outcome and put it in a table."
   },
   {
    "source": "Lesson 10, notes.xlsx",
    "cell": "Discrete RVs!B2",
    "text": "Task: Simulate a dice roll 1000 times and make a frequency table (3 minutes)"
   },
   {
    "source": "Lesson 10, notes.xlsx",
    "cell": "Discrete RVs!H9",
    "text": "Potential Task: Be able to do this for any random variable in <10 mins"
   },
   {
    "source": "Lesson 10, notes.xlsx",
    "cell": "Independence!F6 (+ B5, B7, B9)",
    "text": "O, the number is odd"
   },
   {
    "source": "Old probability homework solutions.xlsx",
    "cell": "Sheet1!G40:J44",
    "text": "Y*Pr(Y) | E[Y]= =SUM(G41:G44)"
   },
   {
    "source": "Old probability homework solutions.xlsx",
    "cell": "Sheet1!K54:K63",
    "text": "As a decimal"
   }
  ],
  "tabs": [
   "T01 Dice sim",
   "T01 Any RV sim A",
   "T01 Any RV sim B",
   "T01 Die events",
   "T01 E table"
  ],
  "parts": 170
 },
 {
  "code": "02",
  "title": "The Central Limit Theorem by simulation",
  "lessons": [
   12
  ],
  "tasks": [
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Tasks!B4",
    "text": "1. Simulate a pair of dice throws 1000 times and take their sum. Produce a frequency chart/histogram of these results."
   },
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Dice throws!H3 / J3",
    "text": "Sum  |  Histogram of the sums"
   },
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Tasks!B7",
    "text": "2. Create your own random variable and simulate it 1000 times. Produce a frequency table/ histogram of the results."
   },
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Your own RV!B11",
    "text": "Task: simulate 1000 times and make a histogram"
   },
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Tasks!B10",
    "text": "3. Rerun your simulation a second time and take the average of your two results. Make a histogram of these averages."
   },
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Tasks!B13",
    "text": "4. Simulate your random variable 1000 times, a hundred times, and take the average (so you have 1000 averages of 100 things). Compute the Z-score and plot a histogram."
   },
   {
    "source": "Lesson 12, notes.xlsx",
    "cell": "Tasks!B16",
    "text": "5. Notice the Central Limit Theorem by plotting NORM.DIST(_,_,_,FALSE)"
   }
  ],
  "tabs": [
   "T02 L12 Dice sums",
   "T02 L12 Own RV averages",
   "T02 L12 CLT Z-scores"
  ],
  "parts": 98
 },
 {
  "code": "03",
  "title": "Where the sample mean lands",
  "lessons": [
   13
  ],
  "tasks": [
   {
    "source": "Lesson 13, notes.xlsx",
    "cell": "Confidence interval!B8",
    "text": "Task: Use the RNG to simulate this. Compute the sample mean and find the difference between this and the true mean of 11."
   },
   {
    "source": "Lesson 13, notes.xlsx",
    "cell": "Confidence interval!B17",
    "text": "Task: What is the probability that when you collect the sample and find the sample mean it is less than 10.5?"
   },
   {
    "source": "Lesson 13, notes.xlsx",
    "cell": "Confidence interval!B25",
    "text": "Task: You begin to doubt the manufacturer's claims. If the manufacturer is telling the truth inside what range does the sample mean have a 95% probability of appearing?"
   }
  ],
  "tabs": [
   "T03 Sample mean A",
   "T03 Sample mean B",
   "T03 Sample mean C"
  ],
  "parts": 54
 },
 {
  "code": "04",
  "title": "Intervals when σ is known",
  "lessons": [
   14
  ],
  "tasks": [
   {
    "source": "Lesson 14, notes.xlsx",
    "cell": "'Confidence int 1'!B2:B3",
    "text": "Task: The heights of 18 year old males are normally distributed with mean 68 inches (5'8'') and standard deviation 3 inches. If I select 5 of you at random, inside what range of heights is there a 90% chance the sample mean will belong?"
   },
   {
    "source": "Lesson 14, notes.xlsx",
    "cell": "'Confidence int 1'!B13",
    "text": "Task: You use the RNG to simulate your own sample of 5 heights. Is your sample mean inside or outside the interval?"
   },
   {
    "source": "Lesson 14, notes.xlsx",
    "cell": "'Confidence int 2'!B2:B3, B17",
    "text": "Task: The number of online orders a store processes a day has standard deviation 156. The true mean is unknown. A sample of ten days of orders is taken shown below. Inside what interval is there a 95% chance the true mean belongs?"
   },
   {
    "source": "Lesson 14, notes.xlsx",
    "cell": "'Confidence int 2'!B19",
    "text": "Task: inside what range are you 75% sure the true mean belongs?"
   }
  ],
  "tabs": [
   "T04 CI1 mu+sigma known",
   "T04 CI2 sigma known"
  ],
  "parts": 40
 },
 {
  "code": "05",
  "title": "Intervals and the biased “dumb” variance",
  "lessons": [
   15
  ],
  "tasks": [
   {
    "source": "Lesson 15, notes.xlsx",
    "cell": "Tasks!B3",
    "text": "Task 1. IQ scores are normally distributed with mean 100 and standard deviation 15. If I were to measure the IQ scores of a class of 30 students and take the average, inside what interval is there an 80% chance the sample mean will belong?"
   },
   {
    "source": "Lesson 15, notes.xlsx",
    "cell": "Tasks!B14",
    "text": "Task 2. A mortar is designed to strike a target at a distance of 2 miles with a standard deviation of 0.1 miles. Someone accidentally bumps into the mortar before firing 8 shots whose distances are recorded below. Inside what range are we 90% sure the true mean belongs?"
   },
   {
    "source": "Lesson 15, notes.xlsx",
    "cell": "'Sample variance'!B2",
    "text": "Task: Sample X_{1,2} ~ N(100,15^2) twenty times and compute the \"dumb variance\" and sample variance for each trial of (X_1,X_2). Discuss biased estimators."
   }
  ],
  "tabs": [
   "T05 L15 xbar interval",
   "T05 L15 mean CI",
   "T05 L15 dumb var"
  ],
  "parts": 64
 },
 {
  "code": "06",
  "title": "Variance test and the two-sample z-test",
  "lessons": [
   18
  ],
  "tasks": [
   {
    "source": "Lesson 18, notes.xlsx",
    "cell": "Exercise!B2:B3",
    "text": "Task: Simulate 10 normally distributed random variables with mean 0 and std_dev 1. Test a null hypothesis which claims that the variance is less than 1 with significance 20%."
   },
   {
    "source": "Lesson 18, notes.xlsx",
    "cell": "Two-sample!B11:B13",
    "text": "Task: Use the RNG to make two difference samples (each size 10). X~N(10,1), Y~N(9,1). Use the Toolpak to perform a hypothesis test on the null hypothesis which hypothesizes both means are equal with alpha=20% assuming we know the true standard deviations (1 for both)."
   }
  ],
  "tabs": [
   "T06 L18 variance test",
   "T06 L18 two-sample A",
   "T06 L18 two-sample B"
  ],
  "parts": 48
 },
 {
  "code": "07",
  "title": "Squared sums: SSE, SST, SSR and the quartet",
  "lessons": [
   20,
   21
  ],
  "tasks": [
   {
    "source": "Lesson 20, notes completed.xlsx",
    "cell": "Regression!F9",
    "text": "Task: make a chart for this data."
   },
   {
    "source": "Lesson 20, notes completed.xlsx",
    "cell": "Squared sums!J18:O20",
    "text": "Task: create a scatter chart of the data and guess [y-intercept, slope]; SSE =SUMPRODUCT(G4:G51,G4:G51)"
   },
   {
    "source": "Lesson 20, notes completed.xlsx",
    "cell": "Squared sums!J31:J32",
    "text": "Task: given this data use the line of best fit to predict how many goals are scored if a team has 50 shots."
   },
   {
    "source": "Lesson 21, notes completed.xlsx",
    "cell": "Squared sums!C2:C3",
    "text": "Task: In the table below the chart, enter your own parameters for the y-intercept and slope and complete the prediction and residual/error columns. Next, compute the next two columns for total variation and 'explainable variation'. Finally, use all of this to verify SST=SSE+SSR."
   },
   {
    "source": "Lesson 21, notes completed.xlsx",
    "cell": "Quartet!C3:C4",
    "text": "Task: for each of the four (X,Y) samples below, make a simple linear regression chart and find the equation for the line of least squares and the coefficient of determination (R-squared) for each."
   }
  ],
  "tabs": [
   "T07 L20 Chart SSE",
   "T07 L21 SST SSE SSR",
   "T07 L21 Quartet"
  ],
  "parts": 112
 },
 {
  "code": "08",
  "title": "Residuals and the LINE assumptions",
  "lessons": [
   21,
   23
  ],
  "tasks": [
   {
    "source": "Lesson 21, notes completed.xlsx",
    "cell": "LINE!C2",
    "text": "Task: Use the Toolpak to create column of residuals for each y. Comment on the LINE assumptions."
   },
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "'Residual analysis'!C2",
    "text": "Task: Use the Toolpak to create column of residuals for each y. Comment on the LINE assumptions."
   }
  ],
  "tabs": [
   "T08 Set A LINE",
   "T08 Set B LINE",
   "T08 Set C LINE"
  ],
  "parts": 99
 },
 {
  "code": "09",
  "title": "A full regression case (the college tasks)",
  "lessons": [
   22
  ],
  "tasks": [
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!I3",
    "text": "Tasks: This shows the real data for thousands of US colleges. It shows the tuition fee (out of state) and median earnings ten years after graduation."
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J6",
    "text": "(a) What should be the independent and dependent variable? Plot a scatter chart and include a line of best fit."
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J7",
    "text": "(b) Use the Toolpak to perform a regression analysis. What is Babson's residual and interpret this answer."
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J8",
    "text": "(c) What is the squared sum of errors; the standard error of the estimate; and the coefficient of determination?"
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J9",
    "text": "(d) What does the model predict the earnings will be if the tution is 80,000?"
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J10",
    "text": "(e) If the median earnings of a student is 75,000, what does the model predict their college's tuition to be?"
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J11",
    "text": "(f) Is there a statisically significant relation between tuition fee and earnings? Perform a hypothesis test with significance 1%."
   },
   {
    "source": "Lesson 22, notes completed.xlsx",
    "cell": "Sheet1!J12",
    "text": "(g) Is our previous hypothesis test justified? Perform a residual analysis to assess whether our LINE assumptions hold."
   }
  ],
  "tabs": [
   "T09 Case A ad spend",
   "T09 Case B rent"
  ],
  "parts": 139
 },
 {
  "code": "10",
  "title": "Log regression (Moore's law)",
  "lessons": [
   23
  ],
  "tasks": [
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "Exercises!J4",
    "text": "(a) Produce a scatter chart showing how the number of transistors has changed with time. Is a linear model appropriate for this trend?"
   },
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "Exercises!J5",
    "text": "(b) Take the logarithm using \"=LOG\" of the transistors and perform a regression analysis on this data."
   },
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "Exercises!J6",
    "text": "(c) Use the model to complete the prediction and residuals column. "
   },
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "Exercises!J7",
    "text": "(d) How many transistors does the model predict we have in 2026? Is this correct? Explain why we should or should not trust the linear model's prediction."
   },
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "Exercises!J8",
    "text": "(e) make a (year,residual) scatter chart, an ordered residual chart, and a histogram of residuals and with reference to these charts discuss each of the LINE assumptions in residual analysis."
   },
   {
    "source": "Lesson 23, notes completed.xlsx",
    "cell": "Exercises!J9",
    "text": "(f) Test the null hypothesis that there is no relation between the year and the logarithm of transistors with alpha=1%."
   }
  ],
  "tabs": [
   "T10 SetA app users",
   "T10 SetB storage cost"
  ],
  "parts": 80
 },
 {
  "code": "11",
  "title": "Inventory simulation (last year's final)",
  "lessons": [
   11
  ],
  "tasks": [
   {
    "source": "S26_Final, solutions.xlsx / S26_Final.xlsx / homework 8 (last years final).xlsx",
    "cell": "Simulation!B5:K5",
    "text": "Table 4: Restock 1 laptop per week. Trial | Random number | Simulated Demand | Inventory | Units Sold | Shortage | Revenue | Inventory cost | Shortage cost | Net Revenue"
   },
   {
    "source": "S26_Final, solutions.xlsx / S26_Final.xlsx / homework 8 (last years final).xlsx",
    "cell": "Simulation!M5:V5",
    "text": "Table 5: Restock 2 laptops per week. Trial | Random number | Simulated Demand | Inventory | Units Sold | Shortage | Revenue | Inventory cost | Shortage cost | Net Revenue"
   }
  ],
  "tabs": [
   "T11 Kayaks A",
   "T11 Aquariums B"
  ],
  "parts": 64
 },
 {
  "code": "12",
  "title": "Exam 1 skills: SUMIF, descriptive stats, gradebook",
  "lessons": [
   2,
   4,
   6
  ],
  "tasks": [
   {
    "source": "F25_Exam1_solutions.xlsx",
    "cell": "Part 1!AA20:AB29",
    "text": "1.(d) Produce a chart which shows the combined market capitalization of each industry. Note, it might be helpful to create your own table.  [tan helper table: Industry | Sum, =SUMIF($W$7:$W$26,AA21,$V$7:$V$26)]"
   },
   {
    "source": "F25_Exam1_solutions.xlsx",
    "cell": "Part 2!E29:V29, E30",
    "text": "Column totals  [=SUM(E7:E28) per item; answers 2.(a) the probability that an ingot barter results in an Ender Pearl, and 2.(b) What is the most common item to result from a barter?]"
   },
   {
    "source": "F25_Exam1_solutions.xlsx",
    "cell": "Part 2!AG8:AH22",
    "text": "Toolpak Descriptive Statistics output (Mean, Standard Error, Median, Mode, Standard Deviation, Sample Variance, Kurtosis, Skewness, Range, Minimum, Maximum, Sum, Count) for 2.(c) Consider the speedrun times given in Table 4. Fill in the table on the right."
   },
   {
    "source": "F25_Exam1_solutions.xlsx",
    "cell": "Part 2!AG48:AG99",
    "text": "Histogram bins  [for 2.(f) In the space below produce a histogram of speedrun times. Adjust the bin sizes so that they have width 1.]"
   },
   {
    "source": "Homework 4, solutions.xlsx",
    "cell": "Raw data!A11:W11",
    "text": "(Ex for final)  [Aulus Postumius Albus: Exam 2 and Final entered as 0; his ET formula moves the Exam 2 weight onto the final: =(20*Exam1/40+50*Final/90)/70]"
   },
   {
    "source": "Homework 4, solutions.xlsx",
    "cell": "Raw data!A46:W46",
    "text": "(Ex for final)  [Quintus Caecilius Metellus: Final entered as 0; hand-edited ET formula. Rule: if a student is excused from the final then they score zero.]"
   },
   {
    "source": "Lesson 2, notes on the fly.xlsx",
    "cell": "Formatting!J13, J17",
    "text": "=1/3 (shown 0.3333) and the typed 0.33 (shown 0.3300). The number that is displayed is not the same thing as the value stored by Excel. / There is a difference between what Excel interprets as a value or a string."
   }
  ],
  "tabs": [
   "T12 Exam1 Set A",
   "T12 Exam1 Set B",
   "T12 Gradebook Set A",
   "T12 Gradebook Set B"
  ],
  "parts": 154
 }
];
