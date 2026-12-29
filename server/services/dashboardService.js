const Expense = require("../models/Expense");
const Savings = require("../models/Savings");
const Investment = require("../models/Investment");
const Budget = require("../models/Budget");
const User = require("../models/User");

const {
  generateAnalytics
} = require("../analytics/analyticsEngine");

const { postDueBills } = require("./recurringService");
const { MONTHS, startOfMonth } = require("../utils/calendar");
const { roundMoney } = require("../utils/money");

const {
  calculateDashboardTotals,
  getRecentTransactions
} = require("../utils/dashboardCalculations");

/* How many past months describe "typical" spending. */
const TYPICAL_MONTHS = 3;

/**
 * Average spending over the last full months that have any, or null.
 * This month is left out because it is not finished.
 */
async function getTypicalMonthlySpend(userId, monthStart) {
  const months = await Expense.aggregate([
    {
      $match: {
        user: userId,
        date: {
          $gte: startOfMonth(monthStart, -TYPICAL_MONTHS),
          $lt: monthStart
        }
      }
    },
    {
      $group: {
        _id: { $month: "$date" },
        total: { $sum: "$amount" }
      }
    }
  ]);

  if (!months.length) return null;

  return roundMoney(
    months.reduce((sum, month) => sum + month.total, 0) / months.length
  );
}

/**
 * The monthly spending to judge someone by. The first days of a month look
 * cheap, so this never uses the current month alone.
 */
function getSpendingBasis(typicalSpend, monthlyBudget, spentSoFar) {
  const expected = typicalSpend ?? (monthlyBudget || null);

  return expected === null ? null : Math.max(expected, spentSoFar);
}

async function buildDashboard(userId, today) {
  await postDueBills(userId, today);

  const monthStart = startOfMonth(today);
  const nextMonthStart = startOfMonth(today, 1);
  const currentMonth = MONTHS[today.getUTCMonth()];
  const currentYear = today.getUTCFullYear();

  /*
   * Fetch the authenticated user's actual
   * financial data.
   */
  const [
    user,
    expenses,
    savings,
    investments,
    budget,
    typicalMonthlySpend
  ] = await Promise.all([
    User.findById(userId)
      .select(
        "name email monthlyIncome currency onboardingCompleted"
      )
      .lean(),

    Expense.find({
      user: userId,
      date: {
        $gte: monthStart,
        $lt: nextMonthStart
      }
    })
      .select(
        "title category amount paymentMethod date"
      )
      .sort({ date: -1, createdAt: -1 })
      .lean(),

    Savings.find({
      user: userId
    }).lean(),

    Investment.find({
      user: userId
    }).lean(),

    Budget.findOne({
      user: userId,
      month: currentMonth,
      year: currentYear
    }).lean(),

    getTypicalMonthlySpend(userId, monthStart)
  ]);

  if (!user) {
    throw new Error("User not found");
  }

  const {
    totalExpenses,
    totalSavings,
    totalSavingsTarget,
    totalInvested,
    currentInvestmentValue,
    investmentProfit
  } = calculateDashboardTotals(
    expenses,
    savings,
    investments
  );

  const monthlyIncome =
    Number(user.monthlyIncome) || 0;

  const monthlyBudget =
    Number(budget?.monthlyBudget) || 0;

  const spendingBasis = getSpendingBasis(
    typicalMonthlySpend,
    monthlyBudget,
    totalExpenses
  );

  const savingsRate =
    monthlyIncome > 0 && typicalMonthlySpend !== null
      ? Math.round((1 - typicalMonthlySpend / monthlyIncome) * 100)
      : null;

  const analytics =
    generateAnalytics(
      {
        monthlyIncome,
        monthlyBudget,
        totalExpenses,
        spendingBasis,
        totalSavings,
        currentInvestmentValue
      },
      expenses
    );

  return {
    user: {
      name: user.name,
      email: user.email,
      currency: user.currency || "INR",
      monthlyIncome,
      onboardingCompleted:
        Boolean(user.onboardingCompleted)
    },

    period: {
      month: currentMonth,
      year: currentYear
    },

    monthlyIncome,

    monthlyBudget,

    totalExpenses,

    typicalMonthlySpend,

    savingsRate,

    totalSavings,

    totalSavingsTarget,

    totalInvested,

    currentInvestmentValue,

    investmentProfit,

    expenseCount:
      expenses.length,

    savingsGoalCount:
      savings.length,

    investmentCount:
      investments.length,

    financialHealthScore:
      analytics.financialHealthScore,

    financialHealthLabel:
      analytics.financialHealthLabel,

    healthBreakdown:
      analytics.healthBreakdown,

    categoryChart:
      analytics.categoryChart || [],

    monthlyChart:
      analytics.monthlyChart || [],

    insights:
      analytics.insights || [],

    recentTransactions:
      getRecentTransactions(expenses)
  };
}

module.exports = {
  buildDashboard
};
