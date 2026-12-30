const db = require("../db");
const debts = require("../queries/debts");
const plans = require("../queries/debtPlans");
const transactions = require("../queries/transactions");
const { NEEDS } = require("../../shared/lessons.js");
const { startOfMonth } = require("../utils/calendar");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const MONTHS_AVERAGED = 3;
/* Smaller amounts than this a month are not worth a line. */
const WORTH_SHOWING = 10000;

const toPublic = (debt) => ({ ...debt, balance: fromPaise(debt.balance), payment: fromPaise(debt.payment) });

const inPaise = ({ balance, payment, ...debt }) => ({
  ...debt,
  ...(balance !== undefined && { balance: toPaise(balance) }),
  ...(payment !== undefined && { payment: payment === null ? null : toPaise(payment) })
});

/** What each kind of "want" costs in a usual month: the average of the last full months with spending. */
const usualWants = async (userId, today) => {
  const months = await Promise.all(
    Array.from({ length: MONTHS_AVERAGED }, (_, i) =>
      transactions.byCategory(db, userId, startOfMonth(today, -i - 1), startOfMonth(today, -i))
    )
  );
  const used = months.filter((rows) => rows.length);
  const totals = new Map();
  for (const { category, amount } of used.flat()) {
    if (!NEEDS.includes(category)) totals.set(category, (totals.get(category) ?? 0) + amount);
  }

  return [...totals]
    /* Whole rupees: an average is not exact to the paisa. */
    .map(([category, total]) => ({ category, amount: Math.round(total / used.length / 100) * 100 }))
    .filter(({ amount }) => amount >= WORTH_SHOWING)
    .sort((a, b) => b.amount - a.amount)
    .map(({ category, amount }) => ({ category, amount: fromPaise(amount) }));
};

const build = async (userId, today) => {
  const [list, plan, wants] = await Promise.all([
    debts.list(db, userId),
    plans.find(db, userId),
    usualWants(userId, today)
  ]);
  return {
    today,
    debts: list.map(toPublic),
    plan: plan ? { monthly: fromPaise(plan.monthly), first: plan.first } : null,
    wants
  };
};

module.exports = {
  toPublic,
  build,

  async savePlan(userId, today, { monthly, first }) {
    await plans.save(db, userId, { monthly: toPaise(monthly), first });
    return build(userId, today);
  },

  create: async (userId, debt) => toPublic(await debts.create(db, userId, inPaise(debt))),

  async update(userId, id, changes) {
    const debt = await debts.update(db, userId, id, inPaise(changes));
    if (!debt) throw fail(404, "Debt not found");
    return toPublic(debt);
  },

  async remove(userId, id) {
    if (!(await debts.remove(db, userId, id))) throw fail(404, "Debt not found");
  },

  /** Lowers what is left. A debt paid in full is taken off the list. */
  pay: (userId, id, today, { amount, addRecord }) =>
    db.transaction(async (tx) => {
      const debt = await debts.findForUpdate(tx, userId, id);
      if (!debt) throw fail(404, "Debt not found");

      const paid = toPaise(amount);
      if (paid > debt.balance) throw fail(400, "That is more than you owe on this. Check what is left to pay.");
      const left = debt.balance - paid;

      if (left) await debts.update(tx, userId, id, { balance: left });
      else await debts.remove(tx, userId, id);

      if (addRecord) {
        await transactions.create(tx, userId, {
          kind: "expense", title: `Paid ${debt.name}`.slice(0, 100), category: "Bills",
          amount: paid, date: today, note: "", paymentMethod: "Other"
        });
      }
      return { left: fromPaise(left) };
    })
};
