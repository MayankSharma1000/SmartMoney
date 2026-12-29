import { formatDate as formatDay } from "./formatDate";

export const safeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

export const safeArray = (value) => (Array.isArray(value) ? value : []);

export const formatDate = (date) => formatDay(date) || "N/A";

const NOT_ENOUGH_DATA = "Not enough data";

/**
 * The summary shown at the top of both reports. Amounts stay numbers so each
 * report can format them; everything else is ready to print.
 */
export const getSummaryRows = ({ dashboardData = {}, budgetStats = {} }) => {
  const { savingsRate, financialHealthScore, financialHealthLabel } =
    dashboardData;

  return [
    ["Spent this month", safeNumber(dashboardData.totalExpenses)],
    ["Total savings", safeNumber(dashboardData.totalSavings)],
    ["Investment value", safeNumber(dashboardData.currentInvestmentValue)],
    ["Investment profit", safeNumber(dashboardData.investmentProfit)],
    [
      "Typical savings rate",
      typeof savingsRate === "number" ? `${savingsRate}%` : NOT_ENOUGH_DATA,
    ],
    [
      "Health score",
      financialHealthLabel === NOT_ENOUGH_DATA
        ? NOT_ENOUGH_DATA
        : `${safeNumber(financialHealthScore)}/100`,
    ],
    ["Monthly budget", safeNumber(dashboardData.monthlyBudget)],
    ["Budget used", `${safeNumber(budgetStats.percentageUsed)}%`],
    budgetStats.overspent > 0
      ? ["Over budget by", budgetStats.overspent]
      : ["Budget left", safeNumber(budgetStats.remaining)],
  ];
};
