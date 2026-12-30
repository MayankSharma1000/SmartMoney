/*
 * The sums behind the debt planner. Interest is a yearly percentage, and a
 * month's share of it is a twelfth, which is how loans and cards are quoted.
 */
const LONGEST = 600;

const round = (amount) => Math.round(amount * 100) / 100;

/** What all debts together add in interest in one month. */
export const interestAMonth = (debts) =>
  round(debts.reduce((total, { balance, rate }) => total + (balance * rate) / 1200, 0));

const ORDERS = {
  interest: (a, b) => b.rate - a.rate || a.balance - b.balance,
  smallest: (a, b) => a.balance - b.balance || b.rate - a.rate
};

/** The debts in the order that extra money goes to them. */
export const inOrder = (debts, first) => [...debts].sort(ORDERS[first]);

/**
 * Clears debts with one fixed amount a month: the least on each, and everything
 * left over on the one that goes first. Once a debt is gone, its share moves on
 * to the next. `{ months, interest, order }`, or null if it would never end.
 */
export const clearDebts = ({ debts, monthly, first }) => {
  const list = inOrder(debts, first).map((debt) => ({ ...debt, left: debt.balance }));
  let interest = 0;

  for (let month = 1; month <= LONGEST; month += 1) {
    for (const debt of list) {
      const added = round((debt.left * debt.rate) / 1200);
      interest += added;
      debt.left = round(debt.left + added);
    }

    let toPay = monthly;
    const pay = (debt, most) => {
      const paid = Math.min(most, debt.left, toPay);
      debt.left = round(debt.left - paid);
      toPay = round(toPay - paid);
      if (!debt.left && !debt.done) debt.done = month;
    };
    for (const debt of list) pay(debt, debt.payment ?? 0);
    for (const debt of list) pay(debt, debt.left);

    if (list.every((debt) => debt.done)) {
      return {
        months: month,
        interest: round(interest),
        order: list.map(({ id, name, done }) => ({ id, name, months: done })).sort((a, b) => a.months - b.months)
      };
    }
  }
  return null;
};

/** Paying only the least on each debt, and nothing more once one is cleared. Null if one never ends. */
export const payOnlyLeast = (debts) => {
  const each = debts.map((debt) => clearDebts({ debts: [debt], monthly: debt.payment ?? 0, first: "interest" }));
  if (each.includes(null)) return null;
  return {
    months: Math.max(...each.map(({ months }) => months)),
    interest: round(each.reduce((total, one) => total + one.interest, 0))
  };
};

const STEPS = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 50000];

/** Where the slider starts and ends. It never goes below what must be paid. */
export const payRange = (debts, chosen = 0) => {
  const owed = debts.reduce((total, { balance }) => total + balance, 0);
  const least = debts.reduce((total, { payment, balance }) => total + Math.min(payment ?? 0, balance), 0);
  /* Without a known least, start just above the interest: any less and the debt grows. */
  const start = Math.max(least, interestAMonth(debts) * 1.1, owed / 240);
  const end = Math.max(start * 4, owed / 6, chosen);
  const step = STEPS.find((size) => (end - start) / size <= 80) ?? STEPS.at(-1);
  const min = Math.ceil(start / step) * step;
  return { least, min, max: Math.max(min + step, Math.ceil(end / step) * step), step };
};

const NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Mar 2028": the month that is `months` after `today`. */
export const monthAfter = (today, months) => {
  const [year, month] = today.split("-").map(Number);
  const index = year * 12 + month - 1 + months;
  return `${NAMES[index % 12]} ${Math.floor(index / 12)}`;
};

/** "2 years and 3 months" */
export const inWords = (months) => {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
  return [years && count(years, "year"), rest && count(rest, "month")].filter(Boolean).join(" and ") || "0 months";
};
