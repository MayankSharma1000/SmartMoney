const db = require("../db");
const goals = require("../queries/goals");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const toPublic = (goal) => ({
  ...goal,
  targetAmount: fromPaise(goal.targetAmount),
  currentAmount: fromPaise(goal.currentAmount),
  plan: fromPaise(goal.plan)
});

const inPaise = (goal) => ({
  ...goal,
  ...(goal.targetAmount !== undefined && { targetAmount: toPaise(goal.targetAmount) }),
  ...(goal.plan && { plan: toPaise(goal.plan) }),
  ...(goal.currentAmount !== undefined && { currentAmount: toPaise(goal.currentAmount) })
});

module.exports = {
  toPublic,

  create: async (userId, goal) => toPublic(await goals.create(db, userId, inPaise(goal))),

  list: async (userId) => (await goals.list(db, userId)).map(toPublic),

  update: (userId, id, input, today) =>
    db.transaction(async (tx) => {
      const goal = await goals.lock(tx, userId, id);
      if (!goal) throw fail(404, "Savings goal not found");

      const changes = inPaise(input);
      const updated = { ...goal, ...changes };

      if (updated.currentAmount > updated.targetAmount) {
        throw fail(400, "Current amount must be between 0 and the target amount");
      }

      const deposit = updated.currentAmount - goal.currentAmount;
      if (deposit) {
        await goals.addDeposit(tx, { userId, goalId: id, amount: deposit, date: today });
      }
      return toPublic(Object.keys(changes).length ? await goals.update(tx, id, changes) : goal);
    }),

  remove: (userId, id) => goals.remove(db, userId, id)
};
