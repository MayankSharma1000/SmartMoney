import { addDays, addMonths, dayMonth, monthYear } from "./days.js";

/* A round number close to `value`: 1, 2 or 5 followed by zeros. */
const round = (value) => {
  const size = 10 ** Math.floor(Math.log10(Math.max(1, value)));
  return [1, 2, 5, 10].map((digit) => digit * size).reduce((best, option) =>
    Math.abs(option - value) < Math.abs(best - value) ? option : best
  );
};

const STOPS = 24;

/** The slider for a goal: where it starts and ends, and a sensible first amount. */
export const sliderFor = (remaining, plan) => {
  const step = Math.min(round(remaining / STOPS), Math.max(1, Math.floor(remaining)));
  const max = Math.max(step, Math.ceil(remaining / step) * step);
  return {
    min: step,
    max,
    step,
    value: Math.min(max, plan ? Math.max(step, Math.round(plan / step) * step) : Math.round(max / 8 / step) * step || step)
  };
};

/** How much to save each time to have a goal ready by its date, or null without one. */
export const neededBy = ({ remaining, targetDate, period, today }) => {
  if (!targetDate || targetDate <= today) return null;
  const days = (new Date(targetDate) - new Date(today)) / (24 * 60 * 60 * 1000);
  return Math.ceil(remaining / Math.max(1, Math.floor(days / (period === "week" ? 7 : 365 / 12))));
};

/**
 * How long a goal takes at `amount` each week or month, and the day it is ready.
 * `next` is the day money next goes in, when that is known.
 */
export const timeToGoal = ({ remaining, amount, period, today, next }) => {
  const count = Math.max(1, Math.ceil(remaining / amount));

  if (period === "week") {
    const date = addDays(next || addDays(today, 7), (count - 1) * 7);
    return {
      count,
      unit: count === 1 ? "week" : "weeks",
      ready: date.slice(0, 4) === today.slice(0, 4) ? dayMonth(date, true) : `${dayMonth(date)} ${date.slice(0, 4)}`
    };
  }
  return { count, unit: count === 1 ? "month" : "months", ready: monthYear(addMonths(today, count)) };
};
