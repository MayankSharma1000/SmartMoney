/* Calendar days are text everywhere ("2026-12-29"), read as UTC so they never shift. */

const toDate = (day) => new Date(`${day}T00:00:00Z`);

export const addDays = (day, count) =>
  new Date(toDate(day).getTime() + count * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Same day `count` months later, or the last day of a shorter month. */
export const addMonths = (day, count) => {
  const [year, month, date] = day.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + count, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + count, Math.min(date, lastDay))).toISOString().slice(0, 10);
};

const format = (day, options) => toDate(day).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

/** "15 Jan", or "15 January" with `long`. */
export const dayMonth = (day, long = false) =>
  format(day, { day: "numeric", month: long ? "long" : "short" });

export const monthYear = (day) => format(day, { month: "long", year: "numeric" });
export const monthName = (day) => format(day, { month: "short" });
export const weekday = (day) => format(day, { weekday: "long" });

/** "Fri, 15 Jan" */
export const shortDay = (day) => format(day, { weekday: "short", day: "numeric", month: "short" });

/** "Today", "Yesterday", "Fri, 15 Jan", or "15 Jan 2025" in another year. */
export const dayTitle = (day, today) => {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return day.slice(0, 4) === today.slice(0, 4) ? shortDay(day) : `${dayMonth(day)} ${day.slice(0, 4)}`;
};
