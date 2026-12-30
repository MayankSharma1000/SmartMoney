const db = require("../db");
const budgets = require("../queries/budgets");
const goals = require("../queries/goals");
const holdings = require("../queries/holdings");
const transactions = require("../queries/transactions");
const { postDueBills } = require("./recurringService");
const { startOfMonth } = require("../utils/calendar");
const healthScore = require("../utils/healthScore");
const { fromPaise } = require("../utils/money");

/* How many past months describe "typical" spending. */
const TYPICAL_MONTHS = 3;

const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);

/** Average of the last full months that have any spending, or null. */
const typicalSpend = (months) =>
  months.length ? fromPaise(Math.round(sum(months, "total") / months.length)) : null;

/**
 * The monthly spending to judge someone by. The first days of a month look
 * cheap, so this never uses the current month alone.
 */
const spendingToJudge = (typical, monthlyBudget, spentSoFar) => {
  const expected = typical ?? (monthlyBudget || null);
  return expected === null ? null : Math.max(expected, spentSoFar);
};

/** This month's summary, for the PDF and Excel reports. */
const buildDashboard = async (user, today) => {
  await postDueBills(user.id, today);

  const monthStart = startOfMonth(today);
  const [categories, pastMonths, goalTotals, holdingTotals, budget] = await Promise.all([
    transactions.byCategory(db, user.id, monthStart, startOfMonth(today, 1)),
    transactions.monthTotals(db, user.id, startOfMonth(today, -TYPICAL_MONTHS), monthStart),
    goals.totals(db, user.id),
    holdings.totals(db, user.id),
    budgets.find(db, user.id, monthStart)
  ]);

  const income = fromPaise(user.monthlyIncome) || 0;
  const monthlyBudget = fromPaise(budget?.amount ?? 0);
  const totalExpenses = fromPaise(sum(categories, "amount"));
  const currentInvestmentValue = fromPaise(holdingTotals.value);
  const typical = typicalSpend(pastMonths);

  return {
    monthlyBudget,
    totalExpenses,
    savingsRate: income > 0 && typical !== null ? Math.round((1 - typical / income) * 100) : null,
    healthScore: healthScore({
      income,
      spending: spendingToJudge(typical, monthlyBudget, totalExpenses),
      investments: currentInvestmentValue,
      budget: monthlyBudget
    }),
    totalSavings: fromPaise(goalTotals.saved),
    currentInvestmentValue,
    investmentProfit: fromPaise(holdingTotals.value - holdingTotals.invested),
    categories: categories.map(({ category, amount }) => ({ category, amount: fromPaise(amount) }))
  };
};

module.exports = { buildDashboard };
