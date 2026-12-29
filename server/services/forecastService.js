const db = require("../db");
const bills = require("../queries/recurring");
const goals = require("../queries/goals");
const transactions = require("../queries/transactions");
const { buildHome, keptFor } = require("./homeService");
const { datesBefore } = require("./recurringService");
const { kindOf } = require("../../shared/options.mjs");
const { addDays, daysBetween, startOfMonth } = require("../utils/calendar");
const { fromPaise, toPaise } = require("../utils/money");

/* Your usual spending is the last three full months; fewer than two says too little. */
const MONTHS_USED = 3;
const MONTHS_NEEDED = 2;

/* Someone who joined after this day of a month did not record all of it. */
const FULL_MONTH_FROM_DAY = 5;

const sum = (values) => values.reduce((total, value) => total + value, 0);
const mean = (values) => Math.round(sum(values) / values.length / 100) * 100;
const spread = (values) => ({ least: Math.min(...values), usual: mean(values), most: Math.max(...values) });

/** Everyday spending (all but bills) in past months: whole months, and the days still left of this one. */
const usualSpending = async (userId, today, recurring) => {
  const monthStart = startOfMonth(today);
  const first = await transactions.firstDate(db, userId);
  if (!first) return null;

  const months = Array.from({ length: MONTHS_USED }, (_, i) => startOfMonth(today, i - MONTHS_USED))
    .filter((month) => first <= addDays(month, FULL_MONTH_FROM_DAY - 1));
  if (months.length < MONTHS_NEEDED) return null;

  const day = Number(today.slice(8));
  const rows = await transactions.everyday(db, userId, {
    from: months[0],
    before: monthStart,
    day,
    lastDay: Number(addDays(startOfMonth(today, 1), -1).slice(8)),
    bills: recurring.filter((bill) => kindOf(bill.category) === "expense").map((bill) => bill.title.toLowerCase())
  });
  const of = (field) => months.map((month) => rows.find((row) => row.month === month)?.[field] ?? 0);
  return { months, rest: spread(of("rest")), whole: spread(of("whole")) };
};

/** What bills or income add up to after `today` and before `end`. */
const dueIn = (recurring, kind, today, end) =>
  sum(
    recurring
      .filter((bill) => bill.isActive && kindOf(bill.category) === kind)
      .map((bill) => bill.amount * datesBefore(bill, today, end).length)
  );

/** This month: what is left today, less everyday spending for the days that remain. */
const thisMonth = (home, today, { recurring, goalList }) => {
  const nextMonth = startOfMonth(today, 1);
  if (home.type !== "teen") return [{ label: "Safe to spend now", amount: toPaise(home.safe.total) }];

  const daysLeft = daysBetween(today, nextMonth) - 1;
  const planned = sum(
    goalList.map((goal) => {
      const monthly = goal.planPeriod === "week" ? Math.floor(daysLeft / 7) * (goal.plan || 0) : 0;
      return Math.min(monthly, goal.targetAmount - goal.currentAmount);
    })
  );
  return [
    { label: "All your money", amount: toPaise(home.have) },
    { label: "In your goals", amount: -toPaise(home.kept) },
    { label: "Money still to come", amount: dueIn(recurring, "income", today, nextMonth) },
    { label: "Bills still to come", amount: -dueIn(recurring, "expense", today, nextMonth) },
    { label: "Planned for your goals", amount: -planned }
  ];
};

/** One later month: money in, less bills, goals and everyday spending. */
const laterMonth = (user, home, month, back, { recurring, goalList }) => {
  const last = addDays(month, -1);
  const next = startOfMonth(month, 1);
  const income =
    dueIn(recurring, "income", last, next) || (home.type === "teen" ? 0 : user.monthlyIncome || 0);

  const kept = sum(
    goalList.map((goal) => {
      /* What earlier months of the plan will already have put in. */
      const monthly = keptFor({ ...goal, currentAmount: 0 }, 0);
      const missing = goal.targetAmount - goal.currentAmount;
      return Math.max(0, Math.min(monthly, missing - monthly * back));
    })
  );
  return [
    { label: "Money in", month, amount: income },
    { label: "Bills", month, amount: -dueIn(recurring, "expense", last, next) },
    { label: "Planned for goals", month, amount: -kept }
  ];
};

/**
 * What should be left at the end of a month, `ahead` months from this one, as a
 * range: the least and the most you spent in the same days of past months.
 * Null when there is not enough history or no income to work from.
 */
const forecast = async (user, today, ahead = 0, known = null) => {
  const home = known ?? (await buildHome(user, today));
  const [recurring, goalList] = await Promise.all([bills.list(db, user.id), goals.list(db, user.id)]);
  if (home.type !== "teen" && !home.hasIncome) return null;

  const usual = await usualSpending(user.id, today, recurring);
  if (!usual) return null;

  const records = { recurring, goalList };
  const lines = [
    ...thisMonth(home, today, records),
    { label: "Everyday spending", month: startOfMonth(today), amount: -usual.rest.usual }
  ];
  let low = sum(lines.slice(0, -1).map((line) => line.amount));
  let high = low - usual.rest.least;
  low -= usual.rest.most;

  for (let i = 1; i <= ahead; i += 1) {
    const month = startOfMonth(today, i);
    const coming = laterMonth(user, home, month, i, records);
    const left = sum(coming.map((line) => line.amount));
    lines.push(...coming, { label: "Everyday spending", month, amount: -usual.whole.usual });
    low += left - usual.whole.most;
    high += left - usual.whole.least;
  }

  return {
    until: addDays(startOfMonth(today, ahead + 1), -1),
    low: fromPaise(low),
    middle: fromPaise(sum(lines.map((line) => line.amount))),
    high: fromPaise(high),
    basedOn: usual.months,
    lines: lines.filter((line) => line.amount).map((line) => ({ ...line, amount: fromPaise(line.amount) }))
  };
};

module.exports = { forecast };
