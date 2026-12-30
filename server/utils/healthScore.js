const between = (value, most) => Math.max(0, Math.min(most, value));

/**
 * 0 to 100: up to 40 for spending no more than half of income, 30 for income
 * left over, 20 for investments and 10 for keeping to a budget. Null without
 * an income or anything to judge spending by.
 */
module.exports = ({ income, spending, investments, budget }) => {
  if (!income || spending === null) return null;
  const share = (amount) => (amount / income) * 100;

  return Math.round(
    between(40 - (share(spending) - 50) * 0.8, 40) +
      between(share(income - spending), 30) +
      between(share(investments), 20) +
      (budget ? between(10 - ((spending / budget) * 100 - 100) * 0.2, 10) : 0)
  );
};
