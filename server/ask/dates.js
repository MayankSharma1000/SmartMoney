const { addDays, startOfMonth } = require("../utils/calendar");

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const SHORT = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sept?", "oct", "nov", "dec"];
const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const MONTH = MONTHS.map((name, i) => `${name}|${SHORT[i]}`).join("|");
const DAY = `(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH})(?: (20\\d\\d))?`;
const DAY_US = `(${MONTH}) (\\d{1,2})(?:st|nd|rd|th)?(?: (20\\d\\d))?`;
const NUMBERS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 12 };
const COUNT = `(\\d{1,3}|${Object.keys(NUMBERS).filter((word) => word !== "a").join("|")})`;

const monthNumber = (name) => MONTHS.findIndex((full, i) => new RegExp(`^(${full}|${SHORT[i]})$`).test(name));
const two = (number) => String(number).padStart(2, "0");
const count = (text) => NUMBERS[text] ?? Number(text);
const mondayOf = (day) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
const endOfMonth = (day) => addDays(startOfMonth(day, 1), -1);
const wholeMonth = (first) => ({ from: first, to: endOfMonth(first), unit: "month" });
const wholeYear = (year) => ({ from: `${year}-01-01`, to: `${year}-12-31`, unit: "year" });

/** Reads every date in a question. `past` says which way a bare "March" points. */
const readDates = (question, today, past = true) => {
  const year = Number(today.slice(0, 4));

  const dayOf = (day, month, named) => {
    const at = (y) => {
      const date = `${y}-${two(monthNumber(month) + 1)}-${two(day)}`;
      const real = new Date(`${date}T00:00:00Z`);
      return !Number.isNaN(real.getTime()) && real.toISOString().startsWith(date) ? date : null;
    };
    if (named) return at(named);
    const now = at(year);
    if (past) return now && now > today ? at(year - 1) : now;
    return now && now < today ? at(year + 1) : now;
  };

  const monthOf = (name, named) => {
    const first = (y) => `${y}-${two(monthNumber(name) + 1)}-01`;
    if (named) return first(named);
    const now = first(year);
    if (past) return now > today ? first(year - 1) : now;
    return endOfMonth(now) < today ? first(year + 1) : now;
  };

  const span = (from, to) => (from && to && from <= to ? { from, to, unit: "days" } : null);
  const week = mondayOf(today);

  /* Longer wordings first, so "last 3 months" is not read as "last month". */
  const rules = [
    [`(?:from|between) ${DAY} (?:to|and|till|until) ${DAY}`, (m) => span(dayOf(m[1], m[2], m[3]), dayOf(m[4], m[5], m[6]))],
    [`${DAY} to ${DAY}`, (m) => span(dayOf(m[1], m[2], m[3]), dayOf(m[4], m[5], m[6]))],
    [`(?:from|between) (${MONTH})(?: (20\\d\\d))? (?:to|and|till|until) (${MONTH})(?: (20\\d\\d))?`, (m) => {
      const to = monthOf(m[3], m[4]);
      const from = monthOf(m[1], m[2] ?? (monthNumber(m[1]) <= monthNumber(m[3]) ? to.slice(0, 4) : Number(to.slice(0, 4)) - 1));
      return { ...span(from, endOfMonth(to)), unit: "months" };
    }],
    [`since ${DAY}`, (m) => span(dayOf(m[1], m[2], m[3]), today)],
    [`since (${MONTH})(?: (20\\d\\d))?`, (m) => ({ ...span(monthOf(m[1], m[2]), today), unit: "months" })],
    ["(?:on )?(?:the )?day before yesterday", () => span(addDays(today, -2), addDays(today, -2))],
    ["(?:on )?yesterday(?:'s)?", () => span(addDays(today, -1), addDays(today, -1))],
    ["today(?:'s)?", () => span(today, today)],
    [`(?:in |over |for |during )?(?:the )?(?:last|past|previous) ${COUNT} days`, (m) => span(addDays(today, 1 - count(m[1])), today)],
    [`(?:in |over |for |during )?(?:the )?(?:last|past|previous) ${COUNT} weeks`, (m) => span(addDays(today, 1 - 7 * count(m[1])), today)],
    /* Full months, so a month that has only begun does not pull the total down. */
    [`(?:in |over |for |during )?(?:the )?(?:last|past|previous) ${COUNT} months`, (m) =>
      count(m[1]) > 0 && { from: startOfMonth(today, -count(m[1])), to: addDays(startOfMonth(today), -1), unit: "months" }],
    ["(?:in |during )?this week(?:'s)?(?: so far)?", () => ({ from: week, to: addDays(week, 6), unit: "week" })],
    ["(?:in |during )?(?:last|previous|the last|the previous) week(?:'s)?", () => ({ from: addDays(week, -7), to: addDays(week, -1), unit: "week" })],
    ["(?:in |during )?(?:this|the current) month(?:'s)?(?: so far)?", () => wholeMonth(startOfMonth(today))],
    ["(?:in |during )?(?:last|previous|the last|the previous) month(?:'s)?", () => wholeMonth(startOfMonth(today, -1))],
    ["(?:in |during )?(?:the )?month before last", () => wholeMonth(startOfMonth(today, -2))],
    ["(?:in |during )?this year(?:'s)?(?: so far)?", () => wholeYear(year)],
    ["(?:in |during )?(?:last|previous|the last|the previous) year(?:'s)?", () => wholeYear(year - 1)],
    ...(past
      ? []
      : [
          ["(?:on )?tomorrow(?:'s)?", () => span(addDays(today, 1), addDays(today, 1))],
          ["(?:in |by |during )?next month", () => wholeMonth(startOfMonth(today, 1))],
          ["(?:in |by |during )?next week", () => ({ from: addDays(week, 7), to: addDays(week, 13), unit: "week" })],
          [`in ${COUNT} months`, (m) => wholeMonth(startOfMonth(today, count(m[1])))]
        ]),
    [`(?:on )?(?:the )?${DAY}`, (m) => span(dayOf(m[1], m[2], m[3]), dayOf(m[1], m[2], m[3]))],
    [`(?:on )?${DAY_US}`, (m) => span(dayOf(m[2], m[1], m[3]), dayOf(m[2], m[1], m[3]))],
    /* "may" is also a word, so it needs "in" or a year beside it. */
    [`(?:in|for|during|by) (${MONTH})(?: (20\\d\\d))?(?:'s)?`, (m) => wholeMonth(monthOf(m[1], m[2]))],
    [`(${MONTH}) (20\\d\\d)`, (m) => wholeMonth(monthOf(m[1], m[2]))],
    [`(${MONTH.replace("may|may|", "")})(?:'s)?`, (m) => wholeMonth(monthOf(m[1]))],
    ["(?:in|during|for) (20\\d\\d)", (m) => wholeYear(m[1])],
    [`(?:on |last )+(${WEEKDAYS.join("|")})`, (m) => {
      const back = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6 - WEEKDAYS.indexOf(m[1])) % 7 || 7;
      return span(addDays(today, -back), addDays(today, -back));
    }],
    ["(?:of )?all time|(?:in total )?(?:so far )?ever|since (?:the )?(?:start|beginning)|until now|till now", () => ({ from: null, to: null, unit: "all" })]
  ];

  const dates = [];
  let text = question;
  let failed = false;
  for (const [pattern, toRange] of rules) {
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "gu"), (...match) => {
      const at = match.findIndex((part) => typeof part === "number");
      const range = toRange(match.slice(0, at));
      if (!range?.unit) {
        failed = true;
        return match[0];
      }
      dates.push({ ...range, mark: `@${dates.length}` });
      return `@${dates.length - 1}`;
    });
  }

  /* In the order they were said, not the order the rules found them. */
  dates.sort((a, b) => text.indexOf(a.mark) - text.indexOf(b.mark));
  return { text, dates, failed };
};

module.exports = { readDates };
