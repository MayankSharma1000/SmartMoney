/*
 * Saved dates are calendar days stored as midnight UTC, so they are read back
 * in UTC. Reading them in local time would show the day before in the Americas.
 */

export function formatDate(value, { year = true } = {}) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(year && { year: "numeric" }),
  });
}
