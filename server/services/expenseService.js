const db = require("../db");
const transactions = require("../queries/transactions");
const { postDueBills } = require("./recurringService");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const toPublic = (expense) => ({ ...expense, amount: fromPaise(expense.amount) });

module.exports = {
  create: async (userId, expense, today) =>
    toPublic(
      await transactions.create(db, userId, {
        ...expense,
        amount: toPaise(expense.amount),
        date: expense.date || today
      })
    ),

  /** One page of expenses, with totals for everything that matches the filters. */
  async list(userId, { page, limit, ...filters }, today) {
    await postDueBills(userId, today);

    const { count, total, highest, days } = await transactions.totals(db, userId, filters);
    const pages = Math.max(1, Math.ceil(count / limit));
    const shown = Math.min(page, pages);
    const rows = count
      ? await transactions.list(db, userId, filters, { limit, offset: (shown - 1) * limit })
      : [];

    return {
      expenses: rows.map(toPublic),
      count,
      page: shown,
      pages,
      totals: {
        amount: fromPaise(total),
        highest: fromPaise(highest),
        perSpendingDay: days ? fromPaise(Math.round(total / days)) : 0
      }
    };
  },

  /** Every expense, for a report. */
  async all(userId, today) {
    await postDueBills(userId, today);
    return (await transactions.list(db, userId)).map(toPublic);
  },

  async update(userId, id, changes) {
    const expense = await transactions.update(db, userId, id, {
      ...changes,
      ...(changes.amount !== undefined && { amount: toPaise(changes.amount) })
    });
    if (!expense) throw fail(404, "Expense not found");
    return toPublic(expense);
  },

  async remove(userId, id) {
    if (!(await transactions.remove(db, userId, id))) throw fail(404, "Expense not found");
  }
};
