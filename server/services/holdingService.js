const db = require("../db");
const holdings = require("../queries/holdings");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const toPublic = (holding) => {
  const profit = holding.currentValue - holding.investedAmount;

  return {
    ...holding,
    investedAmount: fromPaise(holding.investedAmount),
    currentValue: fromPaise(holding.currentValue),
    profit: fromPaise(profit),
    returnPercentage: ((profit / holding.investedAmount) * 100).toFixed(2)
  };
};

const inPaise = (holding) => ({
  ...holding,
  ...(holding.investedAmount !== undefined && { investedAmount: toPaise(holding.investedAmount) }),
  ...(holding.currentValue !== undefined && { currentValue: toPaise(holding.currentValue) })
});

module.exports = {
  create: async (userId, holding, today) =>
    toPublic(
      await holdings.create(db, userId, {
        ...inPaise(holding),
        purchaseDate: holding.purchaseDate || today
      })
    ),

  list: async (userId) => (await holdings.list(db, userId)).map(toPublic),

  async update(userId, id, changes) {
    const holding = await holdings.update(db, userId, id, inPaise(changes));
    if (!holding) throw fail(404, "Investment not found");
    return toPublic(holding);
  },

  async remove(userId, id) {
    if (!(await holdings.remove(db, userId, id))) throw fail(404, "Investment not found");
  }
};
