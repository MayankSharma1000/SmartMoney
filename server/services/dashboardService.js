const db = require("../db");
const budgets = require("../queries/budgets");
const goals = require("../queries/goals");
const holdings = require("../queries/holdings");
const transactions = require("../queries/transactions");
const { generateAnalytics } = require("../analytics/analyticsEngine");
const { MONTHS } = require("../../shared/options.mjs");
const { postDueBills } = require("./recurringService");
const { startOfMonth } = require("../utils/calendar");
const { fromPaise } = require("../utils/money");

/* How many past months describe "typical" spending. */
const TYPICAL_MONTHS = 3;

const RECENT_TRANSACTIONS = 5;

const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);

/** Average of the last full months that have any spending, or null. */
const typicalSpend = (months) =>
  months.length ? fromPaise(Math.round(sum(months, "total") / months.length)) : null;

/**
 * The monthly spending to judge someone by. The first days of a month look
 * cheap, so this never uses the current month alone.
 */
const getSpendingBasis = (typicalMonthlySpend, monthlyBudget, spentSoFar) => {
  const expected = typicalMonthlySpend ?? (monthlyBudget || null);

  return expected === null ? null : Math.max(expected, spentSoFar);
};

const buildDashboard = async (user, today) => {
  await postDueBills(user.id, today);

  const monthStart = startOfMonth(today);
  const nextMonth = startOfMonth(today, 1);

  const [categories, weeks, pastMonths, recent, goalTotals, holdingTotals, budget] =
    await Promise.all([
      transactions.byCategory(db, user.id, monthStart, nextMonth),
      transactions.byWeek(db, user.id, monthStart, nextMonth),
      transactions.monthTotals(db, user.id, startOfMonth(today, -TYPICAL_MONTHS), monthStart),
      transactions.list(
        db,
        user.id,
        { kind: "expense", from: monthStart, before: nextMonth },
        { limit: RECENT_TRANSACTIONS, offset: 0 }
      ),
      goals.totals(db, user.id),
      holdings.totals(db, user.id),
      budgets.find(db, user.id, monthStart)
    ]);

  const monthlyIncome = fromPaise(user.monthlyIncome) || 0;
  const monthlyBudget = fromPaise(budget?.amount ?? 0);
  const totalExpenses = fromPaise(sum(categories, "amount"));
  const totalSavings = fromPaise(goalTotals.saved);
  const currentInvestmentValue = fromPaise(holdingTotals.value);
  const typicalMonthlySpend = typicalSpend(pastMonths);

  return {
    user: {
      name: user.name,
      email: user.email,
      currency: user.currency,
      monthlyIncome,
      onboardingCompleted: user.onboardingCompleted
    },

    period: {
      month: MONTHS[Number(today.slice(5, 7)) - 1],
      year: Number(today.slice(0, 4))
    },

    monthlyIncome,
    monthlyBudget,
    totalExpenses,
    typicalMonthlySpend,

    savingsRate:
      monthlyIncome > 0 && typicalMonthlySpend !== null
        ? Math.round((1 - typicalMonthlySpend / monthlyIncome) * 100)
        : null,

    totalSavings,
    totalSavingsTarget: fromPaise(goalTotals.target),
    totalInvested: fromPaise(holdingTotals.invested),
    currentInvestmentValue,
    investmentProfit: fromPaise(holdingTotals.value - holdingTotals.invested),

    expenseCount: sum(categories, "count"),
    savingsGoalCount: goalTotals.count,
    investmentCount: holdingTotals.count,

    ...generateAnalytics({
      monthlyIncome,
      monthlyBudget,
      totalExpenses,
      spendingBasis: getSpendingBasis(typicalMonthlySpend, monthlyBudget, totalExpenses),
      totalSavings,
      currentInvestmentValue
    }),

    categoryChart: categories.map(({ category, amount }) => ({
      category,
      amount: fromPaise(amount)
    })),

    monthlyChart: [1, 2, 3, 4].map((week) => ({
      month: `Week ${week}`,
      expenses: fromPaise(weeks.find((row) => row.week === week)?.amount ?? 0)
    })),

    recentTransactions: recent.map(({ id, title, category, amount, date, paymentMethod }) => ({
      id,
      title,
      category,
      amount: fromPaise(amount),
      date,
      paymentMethod
    }))
  };
};

module.exports = { buildDashboard };
