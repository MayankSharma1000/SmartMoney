const db = require("../db");
const debts = require("../queries/debts");
const goals = require("../queries/goals");
const plans = require("../queries/moneyPlans");
const transactions = require("../queries/transactions");
const { moneyIn } = require("./homeService");
const { postDueBills } = require("./recurringService");
const { accountTypeOn } = require("../../shared/age.mjs");
const { COSTLY_DEBTS, NEEDS } = require("../../shared/lessons.mjs");
const { startOfMonth } = require("../utils/calendar");
const fail = require("../utils/fail");
const { fromPaise } = require("../utils/money");

const DEFAULT_PLAN = { needs: 50, wants: 30, savings: 20, healthCover: false, lifeCover: false };
const MONTHS_AVERAGED = 3;
/* A common rule of thumb: three months of needs, kept for emergencies. */
const MONTHS_KEPT = 3;

const sum = (rows, field = "amount") => rows.reduce((total, row) => total + row[field], 0);
const isNeed = (row) => NEEDS.includes(row.category);

/** What needs cost in a usual month: the average of the last full months with any spending. */
const usualNeeds = async (userId, today) => {
  const months = await Promise.all(
    Array.from({ length: MONTHS_AVERAGED }, (_, i) =>
      transactions.byCategory(db, userId, startOfMonth(today, -i - 1), startOfMonth(today, -i))
    )
  );
  const used = months.filter((rows) => rows.length);
  /* Whole rupees: an average is not exact to the paisa. */
  return used.length ? Math.round(sum(used.flat().filter(isNeed)) / used.length / 100) * 100 : 0;
};

const adultsOnly = (user, today) => {
  if (accountTypeOn(user.dateOfBirth, today) === "teen") throw fail(403, "This is for adult accounts");
};

const build = async (user, today) => {
  adultsOnly(user, today);
  await postDueBills(user.id, today);

  const [from, to] = [startOfMonth(today), startOfMonth(today, 1)];
  const [saved, income, spending, deposits, goalList, debtList, needsAMonth] = await Promise.all([
    plans.find(db, user.id),
    moneyIn(user, today),
    transactions.byCategory(db, user.id, from, to),
    goals.deposits(db, user.id, from, to),
    goals.list(db, user.id),
    debts.list(db, user.id),
    usualNeeds(user.id, today)
  ]);

  const plan = saved || DEFAULT_PLAN;
  const total = income.salary + income.otherIncome;
  const share = (percent) => fromPaise(Math.round((total * percent) / 100));
  const needs = sum(spending.filter(isNeed));
  const emergency = sum(goalList.filter((goal) => goal.category === "Emergency Fund"), "currentAmount");
  const costly = sum(debtList.filter((debt) => COSTLY_DEBTS.includes(debt.type)), "balance");

  return {
    plan,
    income: fromPaise(total),
    rows: [
      { name: "needs", percent: plan.needs, planned: share(plan.needs), used: fromPaise(needs) },
      { name: "wants", percent: plan.wants, planned: share(plan.wants), used: fromPaise(sum(spending) - needs) },
      { name: "savings", percent: plan.savings, planned: share(plan.savings), used: fromPaise(Math.max(0, sum(deposits))) }
    ],
    emergency: {
      saved: fromPaise(emergency),
      needsAMonth: fromPaise(needsAMonth),
      target: fromPaise(needsAMonth * MONTHS_KEPT),
      months: needsAMonth ? Math.floor((emergency / needsAMonth) * 10) / 10 : null
    },
    costlyDebt: fromPaise(costly),
    done: {
      emergency: needsAMonth > 0 && emergency >= needsAMonth * MONTHS_KEPT,
      debt: costly === 0,
      cover: plan.healthCover && plan.lifeCover
    }
  };
};

const save = async (user, today, changes) => {
  adultsOnly(user, today);
  await plans.save(db, user.id, { ...DEFAULT_PLAN, ...(await plans.find(db, user.id)), ...changes });
  return build(user, today);
};

module.exports = { build, save };
