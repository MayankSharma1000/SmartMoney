/*
 * A date such as a purchase date is a calendar day, not a moment in time.
 * It is stored as midnight UTC of that day, so month limits are UTC months and
 * only "what day is it today" depends on where the user is.
 */

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const dayFormatter = (timeZone) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

/** Today's calendar day in `timeZone`; an unknown zone falls back to the server's. */
const todayIn = (timeZone) => {
  let formatter;
  try {
    formatter = dayFormatter(timeZone);
  } catch {
    formatter = dayFormatter(undefined);
  }
  return new Date(`${formatter.format(new Date())}T00:00:00.000Z`);
};

const startOfMonth = (day, offset = 0) =>
  new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + offset, 1));

/** Same day `count` months later, or the last day of a shorter month. */
const addMonths = (day, count, dayOfMonth = day.getUTCDate()) => {
  const first = startOfMonth(day, count);
  const lastDay = new Date(startOfMonth(first, 1) - 1).getUTCDate();
  first.setUTCDate(Math.min(dayOfMonth, lastDay));
  return first;
};

const addDays = (day, count) =>
  new Date(day.getTime() + count * 24 * 60 * 60 * 1000);

/** Express middleware: sets `req.today` from the browser's timezone. */
const setToday = (req, res, next) => {
  req.today = todayIn(req.get("X-Timezone"));
  next();
};

module.exports = {
  MONTHS,
  todayIn,
  startOfMonth,
  addMonths,
  addDays,
  setToday
};
