/** Which page buttons to show: first, last and those around the current one. `null` is a gap. */
export const pageNumbers = (current, pages) => {
  const wanted = [1, current - 1, current, current + 1, pages].filter(
    (page) => page >= 1 && page <= pages
  );

  return [...new Set(wanted)].flatMap((page, i, list) => {
    const skipped = page - (list[i - 1] ?? 0) - 1;
    if (skipped === 1) return [page - 1, page];
    return skipped > 1 ? [null, page] : [page];
  });
};
