const db = require("../db");
const budgets = require("../queries/budgets");
const goals = require("../queries/goals");
const bills = require("../queries/recurring");
const transactions = require("../queries/transactions");
const goalService = require("./goalService");
const { datesBefore, postDueBills } = require("./recurringService");
const { accountTypeOn } = require("../../shared/age.mjs");
const { kindOf } = require("../../shared/options.mjs");
const { addDays, addMonths, daysBetween, startOfMonth } = require("../utils/calendar");
const { fromPaise } = require("../utils/money");

const BILLS_SHOWN = 4;
const CHANGES_SHOWN = 3;

/* Far enough ahead to always find the next bill, even a yearly one. */
const LOOK_AHEAD_MONTHS = 13;

const WEEKS_PER_MONTH = 52 / 12;

const sum = (rows, field = "amount") => rows.reduce((total, row) => total + row[field], 0);

/** Bills (or income) due after today and before `end`, soonest first. */
const dueBefore = (recurring, kind, today, end) =>
  recurring
    .filter((bill) => bill.isActive && kindOf(bill.category) === kind)
    .flatMap((bill) =>
      datesBefore(bill, today, end).map((date) => ({
        id: bill.id,
        title: bill.title,
        amount: bill.amount,
        date
      }))
    )
    .sort((a, b) => a.date.localeCompare(b.date));

const inRupees = (rows) => rows.map((row) => ({ ...row, amount: fromPaise(row.amount) }));

/**
 * What this month's plan keeps for one goal. Money already put in this month is
 * part of the plan, not extra, and a goal never takes more than it still needs.
 */
const keptFor = (goal, deposited) => {
  const needed = goal.targetAmount - goal.currentAmount + deposited;
  const monthly =
    goal.planPeriod === "week" ? Math.round((goal.plan || 0) * WEEKS_PER_MONTH) : goal.plan || 0;

  return Math.max(0, deposited, Math.min(monthly, needed));
};

/** Spending so far this month next to the same days of last month. */
const compareMonths = async (userId, today) => {
  const lastMonth = startOfMonth(today, -1);
  const sameDay = addMonths(today, -1);

  const [now, before] = await Promise.all([
    transactions.byCategory(db, userId, startOfMonth(today), addDays(today, 1)),
    transactions.byCategory(db, userId, lastMonth, addDays(sameDay, 1))
  ]);

  const amountIn = (rows, category) => rows.find((row) => row.category === category)?.amount ?? 0;
  const categories = [...new Set([...now, ...before].map((row) => row.category))];

  return {
    hasHistory: before.length > 0,
    from: lastMonth,
    to: sameDay,
    items: categories
      .map((category) => ({
        category,
        now: amountIn(now, category),
        before: amountIn(before, category)
      }))
      .sort(
        (a, b) =>
          Math.abs(b.now - b.before) - Math.abs(a.now - a.before) ||
          a.category.localeCompare(b.category)
      )
      .slice(0, CHANGES_SHOWN)
      .map((item) => ({ ...item, now: fromPaise(item.now), before: fromPaise(item.before) }))
  };
};

/** This month's income. A recorded salary replaces the usual one, so it is never counted twice. */
const moneyIn = async (user, today) => {
  const income = await transactions.incomeByCategory(db, user.id, startOfMonth(today), startOfMonth(today, 1));
  const recorded = sum(income.filter((row) => row.category === "Salary"));
  return {
    salary: recorded || user.monthlyIncome || 0,
    salaryRecorded: recorded > 0,
    otherIncome: sum(income) - recorded
  };
};

/** Safe to spend = money in - spent - bills still to come - kept for goals. */
const adultHome = async (user, today, { recurring, goalList }) => {
  const monthStart = startOfMonth(today);
  const nextMonth = startOfMonth(today, 1);

  const [spending, { salary, salaryRecorded, otherIncome }, deposits, budget, changes] = await Promise.all([
    transactions.byCategory(db, user.id, monthStart, nextMonth),
    moneyIn(user, today),
    goals.deposits(db, user.id, monthStart, nextMonth),
    budgets.find(db, user.id, monthStart),
    compareMonths(user.id, today)
  ]);

  const spent = sum(spending);
  const billsToCome = sum(dueBefore(recurring, "expense", today, nextMonth));
  const kept = goalList.reduce((total, goal) => {
    const deposited = deposits.find((row) => row.goalId === goal.id)?.amount ?? 0;
    return total + keptFor(goal, deposited);
  }, 0);

  const safe = salary + otherIncome - spent - billsToCome - kept;
  const daysLeft = daysBetween(today, nextMonth);

  return {
    hasIncome: salary + otherIncome > 0,
    safe: {
      total: fromPaise(safe),
      perDay: fromPaise(Math.floor(Math.max(0, safe) / daysLeft / 100) * 100),
      salary: fromPaise(salary),
      salaryRecorded,
      otherIncome: fromPaise(otherIncome),
      spent: fromPaise(spent),
      billsToCome: fromPaise(billsToCome),
      kept: fromPaise(kept)
    },
    daysLeft,
    monthEnd: addDays(nextMonth, -1),
    budget: budget ? fromPaise(budget.amount) : null,
    changes
  };
};

/** Can spend = money I have - kept in goals - bills before more money arrives. */
const teenHome = async (user, today, { recurring, goalList }) => {
  const have = await transactions.balance(db, user.id, today);
  const [nextMoney] = dueBefore(recurring, "income", today, addMonths(today, LOOK_AHEAD_MONTHS));
  const until = nextMoney?.date ?? startOfMonth(today, 1);

  const kept = sum(goalList, "currentAmount");
  const billsToCome = sum(dueBefore(recurring, "expense", today, until));
  const canSpend = have - kept - billsToCome;

  return {
    have: fromPaise(have),
    kept: fromPaise(kept),
    billsToCome: fromPaise(billsToCome),
    canSpend: fromPaise(canSpend),
    until,
    nextMoney: nextMoney ? inRupees([nextMoney])[0] : null
  };
};

const buildHome = async (user, today) => {
  await postDueBills(user.id, today);

  const [recurring, goalList] = await Promise.all([bills.list(db, user.id), goals.list(db, user.id)]);
  const type = accountTypeOn(user.dateOfBirth, today) || "adult";
  const records = { recurring, goalList };
  const upcoming = dueBefore(recurring, "expense", today, addMonths(today, LOOK_AHEAD_MONTHS));

  return {
    type,
    today,
    ...(type === "teen"
      ? await teenHome(user, today, records)
      : await adultHome(user, today, records)),
    bills: inRupees(upcoming.slice(0, BILLS_SHOWN)),
    /* The goal closest to being reached comes first. */
    goals: goalList
      .filter((goal) => !goal.isCompleted)
      .sort(
        (a, b) => b.currentAmount / b.targetAmount - a.currentAmount / a.targetAmount
      )
      .map(goalService.toPublic)
  };
};

module.exports = { buildHome, keptFor, moneyIn };
