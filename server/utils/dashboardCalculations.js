const {
  RECENT_TRANSACTION_LIMIT
} = require("../constants/dashboardConstants");

const { roundMoney, sumMoney } = require("./money");

function calculateDashboardTotals(
  expenses = [],
  savings = [],
  investments = []
) {
  const totalExpenses = sumMoney(expenses, "amount");

  const totalSavings = sumMoney(savings, "currentAmount");

  const totalSavingsTarget = sumMoney(savings, "targetAmount");

  const totalInvested = sumMoney(investments, "investedAmount");

  const currentInvestmentValue = sumMoney(investments, "currentValue");

  const investmentProfit = roundMoney(
    currentInvestmentValue - totalInvested
  );

  return {
    totalExpenses,
    totalSavings,
    totalSavingsTarget,
    totalInvested,
    currentInvestmentValue,
    investmentProfit
  };
}

function getRecentTransactions(expenses = []) {
  return [...expenses]
    .sort(
      (a, b) =>
        new Date(b.date) - new Date(a.date)
    )
    .slice(0, RECENT_TRANSACTION_LIMIT || 5)
    .map((expense) => ({
      _id: expense._id,
      title: expense.title,
      category: expense.category,
      amount: expense.amount,
      date: expense.date,
      paymentMethod: expense.paymentMethod
    }));
}

module.exports = {
  calculateDashboardTotals,
  getRecentTransactions
};
