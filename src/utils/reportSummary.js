const NOT_ENOUGH_DATA = "Not enough data";

export const budgetStats = (monthlyBudget, spent) => {
  const difference = Math.round((monthlyBudget - spent) * 100) / 100;
  const used = monthlyBudget ? (spent / monthlyBudget) * 100 : 0;

  return {
    left: Math.max(0, difference),
    over: monthlyBudget ? Math.max(0, -difference) : 0,
    /* Rounds away from 100, so 100% only ever means exactly on budget. */
    percentUsed: used > 100 ? Math.ceil(used) : Math.floor(used)
  };
};

/** The top of both reports. Amounts stay numbers, so each report can format them. */
export const summaryRows = (summary) => {
  const { savingsRate, healthScore, monthlyBudget, totalExpenses } = summary;
  const budget = budgetStats(monthlyBudget, totalExpenses);

  return [
    ["Spent this month", totalExpenses],
    ["Total savings", summary.totalSavings],
    ["Investment value", summary.currentInvestmentValue],
    ["Investment profit", summary.investmentProfit],
    ["Typical savings rate", savingsRate === null ? NOT_ENOUGH_DATA : `${savingsRate}%`],
    ["Health score", healthScore === null ? NOT_ENOUGH_DATA : `${healthScore}/100`],
    ["Monthly budget", monthlyBudget],
    ["Budget used", `${budget.percentUsed}%`],
    budget.over > 0 ? ["Over budget by", budget.over] : ["Budget left", budget.left]
  ];
};

/** Short observations about this month. */
export const insightsOf = ({ monthlyBudget, totalExpenses, categories, healthScore, savingsRate }) => {
  if (!totalExpenses) return ["Add this month's expenses to unlock smart insights."];

  const [top] = [...categories].sort((a, b) => b.amount - a.amount);
  const share = Math.round((top.amount / totalExpenses) * 100);

  return [
    `${top.category} is ${share}% of your spending this month.`,
    monthlyBudget && totalExpenses > monthlyBudget && "You are over your budget for this month.",
    monthlyBudget &&
      totalExpenses <= monthlyBudget &&
      totalExpenses > monthlyBudget * 0.8 &&
      "You have used more than 80% of this month's budget.",
    savingsRate !== null && savingsRate < 0 && "You usually spend more than you earn.",
    savingsRate >= 20 && `You usually keep ${savingsRate}% of your income.`,
    healthScore >= 80 && "Your financial health score is excellent."
  ].filter(Boolean);
};
