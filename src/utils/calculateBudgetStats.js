export const calculateBudgetStats = (monthlyBudget, spent) => {
  const difference = Math.round((monthlyBudget - spent) * 100) / 100;
  const used = monthlyBudget ? (spent / monthlyBudget) * 100 : 0;

  return {
    spent,
    remaining: Math.max(0, difference),
    overspent: monthlyBudget ? Math.max(0, -difference) : 0,

    /* Rounds away from 100, so 100% only ever means exactly on budget. */
    percentageUsed: used > 100 ? Math.ceil(used) : Math.floor(used),
  };
};
