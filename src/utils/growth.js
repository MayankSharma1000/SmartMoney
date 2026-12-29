/* The sums behind the calculators. Rates are yearly percentages unless they say otherwise. */

/** What savings become: a first amount, then the same amount at the end of every month. */
export const grow = ({ start = 0, monthly = 0, years, rate }) => {
  const perMonth = (1 + rate / 100) ** (1 / 12) - 1;
  let value = start;
  for (let month = 0; month < years * 12; month += 1) value = value * (1 + perMonth) + monthly;

  const putIn = start + monthly * years * 12;
  return { value, putIn, earned: value - putIn };
};

/** What a future amount could buy at today's prices. */
export const inTodaysMoney = (value, years, inflation) => value / (1 + inflation / 100) ** years;

const LONGEST = 600;

/** Paying off a debt with the same amount each month. Null when it would never end. */
export const payOff = ({ balance, monthlyRate, payment }) => {
  let left = balance;
  let interest = 0;
  for (let months = 1; months <= LONGEST; months += 1) {
    const added = (left * monthlyRate) / 100;
    if (payment <= added) return null;
    interest += added;
    left = left + added - payment;
    if (left <= 0.005) return { months, interest };
  }
  return null;
};

/** Splits that always add up to 100: moving one changes the other two in proportion. */
export const moveSplit = (split, name, value) => {
  const others = Object.keys(split).filter((key) => key !== name);
  const left = 100 - value;
  const had = others.reduce((total, key) => total + split[key], 0);
  const first = had ? Math.round((left * split[others[0]]) / had) : Math.round(left / 2);
  return { ...split, [name]: value, [others[0]]: first, [others[1]]: left - first };
};

/* ---------- Pretend investing ---------- */

/* Made-up yearly changes, in percent. Bigger gains come with bigger drops. */
export const PRETEND = {
  savings: { name: "Savings account", years: [4] },
  gold: { name: "Gold", years: [18, -6, 9, 12, -9, 7, 15, -3, 5, 10] },
  shares: { name: "Share fund", years: [22, -18, 14, 27, 6, -24, 31, 11, -7, 19] }
};

/** One pretend year. `dice` is a number from 0 up to 1, so tests can choose the year. */
export const pretendYear = (money, dice) => {
  const changes = {};
  const next = {};
  Object.entries(PRETEND).forEach(([key, { years }], i) => {
    /* Each kind lands on a different year, as real ones do. */
    changes[key] = years[Math.floor(((dice + i * 0.37) % 1) * years.length)];
    next[key] = Math.round(money[key] * (1 + changes[key] / 100));
  });
  return { next, changes };
};
