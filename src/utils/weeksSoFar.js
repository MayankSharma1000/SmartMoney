/** How many of the chart's four weeks have started; the last one runs to month end. */
export const weeksSoFar = (now = new Date()) =>
  Math.min(4, Math.ceil(now.getDate() / 7));
