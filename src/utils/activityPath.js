const PER_PAGE = 30;

/** The address Activity asks for, shared so that the first page can be ready early. */
export const activityPath = (filters) =>
  `/transactions?${new URLSearchParams({ ...filters, limit: PER_PAGE })}`;
