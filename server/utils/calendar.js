/*
 * A date such as a purchase date is a calendar day, not a moment in time, so it
 * is text everywhere: "2026-12-29". Only "what day is it today" depends on where
 * the user is.
 */

const toDate = (day) => new Date(`${day}T00:00:00.000Z`);
const toDay = (date) => date.toISOString().slice(0, 10);

const dayFormatter = (timeZone) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

/** Today's calendar day in `timeZone`; an unknown zone falls back to the server's. */
const todayIn = (timeZone, now = new Date()) => {
  try {
    return dayFormatter(timeZone).format(now);
  } catch {
    return dayFormatter(undefined).format(now);
  }
};

const startOfMonth = (day, offset = 0) => {
  const date = toDate(day);
  return toDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1)));
};

/** Same day `count` months later, or the last day of a shorter month. */
const addMonths = (day, count, dayOfMonth = Number(day.slice(8))) => {
  const first = startOfMonth(day, count);
  const lastDay = Number(addDays(startOfMonth(first, 1), -1).slice(8));
  return `${first.slice(0, 8)}${String(Math.min(dayOfMonth, lastDay)).padStart(2, "0")}`;
};

const addDays = (day, count) =>
  toDay(new Date(toDate(day).getTime() + count * 24 * 60 * 60 * 1000));

/** Whole days from one calendar day to another. */
const daysBetween = (from, to) =>
  Math.round((toDate(to) - toDate(from)) / (24 * 60 * 60 * 1000));

/** Express middleware: sets `req.today` from the browser's timezone. */
const setToday = (req, res, next) => {
  req.today = todayIn(req.get("X-Timezone"));
  next();
};

module.exports = { todayIn, startOfMonth, addMonths, addDays, daysBetween, setToday };
