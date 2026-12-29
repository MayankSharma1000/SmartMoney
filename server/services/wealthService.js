const db = require("../db");
const debts = require("../queries/debts");
const goals = require("../queries/goals");
const holdings = require("../queries/holdings");
const netWorth = require("../queries/netWorth");
const { startOfMonth } = require("../utils/calendar");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const HISTORY_MONTHS = 12;

const debtToPublic = (debt) => ({ ...debt, balance: fromPaise(debt.balance) });

const debtInPaise = (debt) => ({
  ...debt,
  ...(debt.balance !== undefined && { balance: toPaise(debt.balance) })
});

const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);

module.exports = {
  /** What someone owns and owes now, and how that has changed month by month. */
  async build(userId, today) {
    const month = startOfMonth(today);
    const [owned, owing, goalTotals] = await Promise.all([
      holdings.list(db, userId),
      debts.list(db, userId),
      goals.totals(db, userId)
    ]);

    const totalOwned = sum(owned, "currentValue") + goalTotals.saved;
    const totalOwed = sum(owing, "balance");

    await netWorth.save(db, userId, { month, owned: totalOwned, owed: totalOwed });
    const history = await netWorth.since(db, userId, startOfMonth(today, 1 - HISTORY_MONTHS));

    return {
      netWorth: fromPaise(totalOwned - totalOwed),
      totalOwned: fromPaise(totalOwned),
      totalOwed: fromPaise(totalOwed),
      inGoals: fromPaise(goalTotals.saved),
      owned: owned.map(({ id, name, type, investedAmount, currentValue, purchaseDate }) => ({
        id,
        name,
        type,
        purchaseDate,
        investedAmount: fromPaise(investedAmount),
        currentValue: fromPaise(currentValue),
        change: fromPaise(currentValue - investedAmount)
      })),
      owed: owing.map(debtToPublic),
      history: history.map((row) => ({ month: row.month, netWorth: fromPaise(row.owned - row.owed) }))
    };
  },

  createDebt: async (userId, debt) =>
    debtToPublic(await debts.create(db, userId, debtInPaise(debt))),

  async updateDebt(userId, id, changes) {
    const debt = await debts.update(db, userId, id, debtInPaise(changes));
    if (!debt) throw fail(404, "Debt not found");
    return debtToPublic(debt);
  },

  async removeDebt(userId, id) {
    if (!(await debts.remove(db, userId, id))) throw fail(404, "Debt not found");
  }
};
