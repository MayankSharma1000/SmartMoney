const db = require("../db");
const dismissed = require("../queries/dismissedAlerts");
const bills = require("../queries/recurring");
const transactions = require("../queries/transactions");
const { merchantOf } = require("../../shared/merchants.mjs");
const { addDays, addMonths, daysBetween } = require("../utils/calendar");
const { fromPaise } = require("../utils/money");

const LOOK_BACK_DAYS = 200;
const RECENT_DAYS = 30;

/* A monthly payment: at least three, each 26 to 34 days after the one before. */
const TIMES_NEEDED = 3;
const MONTH_GAP = [26, 34];

/* Unusual: at least four earlier payments, and 2.5 times the middle one. */
const USUAL_NEEDED = 4;
const UNUSUAL_TIMES = 2.5;

const middle = (amounts) => [...amounts].sort((a, b) => a - b)[Math.floor(amounts.length / 2)];
const isMonthly = (payments) =>
  payments.length >= TIMES_NEEDED &&
  payments.slice(1).every((payment, i) => {
    const gap = daysBetween(payments[i].date, payment.date);
    return gap >= MONTH_GAP[0] && gap <= MONTH_GAP[1];
  });

/* The amount may change once, as it does when a price goes up. */
const priceSteps = (payments) => payments.slice(1).filter((payment, i) => payment.amount !== payments[i].amount).length;

/** Payments that come every month at a steady price, by merchant. */
const steady = (groups, today) =>
  [...groups.values()].filter(
    (payments) =>
      isMonthly(payments) &&
      priceSteps(payments) <= 1 &&
      daysBetween(payments.at(-1).date, today) <= MONTH_GAP[1] + 5
  );

const regularPayments = (groups, today, billNames) =>
  steady(groups, today)
    .map((payments) => payments.at(-1))
    .filter((last) => !billNames.has(merchantOf(last.title)));

const priceRises = (groups, today) =>
  steady(groups, today).flatMap((payments) => {
    const last = payments.at(-1);
    const before = payments.find((payment) => payment.amount !== last.amount);
    const first = payments.find((payment) => payment.amount === last.amount);
    return before && last.amount > before.amount && daysBetween(first.date, today) <= 2 * RECENT_DAYS
      ? [{ record: last, before: before.amount }]
      : [];
  });

const isRecent = (payment, today) => daysBetween(payment.date, today) <= RECENT_DAYS;

/* The same amount to the same place within a day, and never otherwise. A daily fare is not one. */
const doublePayments = (groups, today, usualAmount) =>
  [...groups.values()].flatMap((payments) => {
    const byAmount = new Map();
    for (const payment of payments) {
      if (payment.amount < usualAmount) continue;
      byAmount.set(payment.amount, [...(byAmount.get(payment.amount) ?? []), payment].slice(-3));
    }
    return [...byAmount.values()]
      .filter((same) => same.length === 2 && isRecent(same[1], today) && daysBetween(same[0].date, same[1].date) <= 1)
      .map(([, second]) => second);
  });

/** Where `amount` belongs in a sorted list. */
const placeIn = (sorted, amount) => {
  let [low, high] = [0, sorted.length];
  while (low < high) {
    const half = (low + high) >> 1;
    if (sorted[half] < amount) low = half + 1;
    else high = half;
  }
  return low;
};

/* Each payment is compared with the middle one of those before it, kept in order as we go. */
const unusual = (groups, today) =>
  [...groups.values()].flatMap((payments) => {
    const before = [];
    return payments.flatMap((record) => {
      const usual = before[Math.floor(before.length / 2)];
      const found =
        before.length >= USUAL_NEEDED && record.amount >= usual * UNUSUAL_TIMES && isRecent(record, today);
      before.splice(placeIn(before, record.amount), 0, record.amount);
      return found ? [{ record, usual }] : [];
    });
  });

const inRupees = (record) => ({ ...record, amount: fromPaise(record.amount) });

const read = async (userId, today) => {
  const [payments, recurring] = await Promise.all([
    transactions.payments(db, userId, addDays(today, -LOOK_BACK_DAYS), today),
    bills.list(db, userId)
  ]);
  const groups = new Map();
  for (const payment of payments) {
    const name = merchantOf(payment.title);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(payment);
  }
  return {
    groups,
    recurring,
    billNames: new Set(recurring.map((bill) => merchantOf(bill.title))),
    usualAmount: payments.length ? middle(payments.map(({ amount }) => amount)) : 0
  };
};

/** Things worth a second look, most urgent first, without the ones marked as fine. */
const alerts = async (userId, today) => {
  const { groups, billNames, usualAmount } = await read(userId, today);
  const hidden = new Set(await dismissed.list(db, userId));

  return [
    ...doublePayments(groups, today, usualAmount).map((record) => ({
      key: `double:${record.id}`, kind: "double", record: inRupees(record)
    })),
    ...unusual(groups, today).map(({ record, usual }) => ({
      key: `unusual:${record.id}`, kind: "unusual", record: inRupees(record), usual: fromPaise(usual)
    })),
    ...priceRises(groups, today).map(({ record, before }) => ({
      key: `rise:${merchantOf(record.title)}:${record.amount}`, kind: "rise", record: inRupees(record), before: fromPaise(before)
    })),
    ...regularPayments(groups, today, billNames).map((record) => ({
      key: `regular:${merchantOf(record.title)}`, kind: "regular", record: inRupees(record),
      nextDueDate: addMonths(record.date, 1) > today ? addMonths(record.date, 1) : addMonths(record.date, 2)
    }))
  ].filter(({ key }) => !hidden.has(key));
};

/** Every subscription: the ones listed as bills, and monthly payments that are not. */
const subscriptions = async (userId, today) => {
  const { groups, recurring, billNames } = await read(userId, today);
  return [
    ...recurring
      .filter((bill) => bill.isActive && bill.category === "Subscription" && bill.frequency === "Monthly")
      .map(({ title, amount }) => ({ title, amount })),
    ...regularPayments(groups, today, billNames).map(({ title, amount }) => ({ title, amount }))
  ].sort((a, b) => b.amount - a.amount || a.title.localeCompare(b.title));
};

module.exports = {
  alerts,
  subscriptions,
  dismiss: (userId, key) => dismissed.add(db, userId, key),
  restore: (userId, key) => dismissed.remove(db, userId, key)
};
