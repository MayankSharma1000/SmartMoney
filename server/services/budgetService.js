const db = require("../db");
const budgets = require("../queries/budgets");
const { MONTHS } = require("../../shared/options.mjs");
const { startOfMonth } = require("../utils/calendar");
const { fromPaise, toPaise } = require("../utils/money");

const toPublic = (budget) =>
  budget
    ? {
        monthlyBudget: fromPaise(budget.amount),
        month: MONTHS[Number(budget.month.slice(5, 7)) - 1],
        year: Number(budget.month.slice(0, 4))
      }
    : null;

module.exports = {
  /** Month and year default to the current ones, separately. */
  async save(userId, { monthlyBudget, month, year }, today) {
    const monthNumber = month ? MONTHS.indexOf(month) + 1 : Number(today.slice(5, 7));
    const firstDay = `${year || today.slice(0, 4)}-${String(monthNumber).padStart(2, "0")}-01`;

    return toPublic(await budgets.save(db, userId, firstDay, toPaise(monthlyBudget)));
  },

  current: async (userId, today) =>
    toPublic(await budgets.find(db, userId, startOfMonth(today)))
};
