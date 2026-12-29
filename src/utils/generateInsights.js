/** Short observations about this month, from the dashboard summary. */
export const generateInsights = ({
  monthlyBudget = 0,
  totalExpenses = 0,
  categoryChart = [],
  financialHealthScore = 0,
  savingsRate = null,
} = {}) => {
  if (!totalExpenses) {
    return ["Add this month's expenses to unlock smart insights."];
  }

  const insights = [];
  const [top] = [...categoryChart].sort((a, b) => b.amount - a.amount);

  if (top) {
    const share = Math.round((top.amount / totalExpenses) * 100);
    insights.push(`${top.category} is ${share}% of your spending this month.`);
  }

  if (monthlyBudget && totalExpenses > monthlyBudget) {
    insights.push("You are over your budget for this month.");
  } else if (monthlyBudget && totalExpenses > monthlyBudget * 0.8) {
    insights.push("You have used more than 80% of this month's budget.");
  }

  if (savingsRate !== null && savingsRate < 0) {
    insights.push("You usually spend more than you earn.");
  } else if (savingsRate >= 20) {
    insights.push(`You usually keep ${savingsRate}% of your income.`);
  }

  if (financialHealthScore >= 80) {
    insights.push("Your financial health score is excellent.");
  }

  return insights;
};
