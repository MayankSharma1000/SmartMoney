import { useCallback, useEffect, useRef, useState } from "react";

import { errorMessage } from "../config/http";
import { ITEMS_PER_PAGE } from "../constants/pagination";
import { getExpenses } from "../services/expenseService";

const EMPTY = {
  expenses: [],
  count: 0,
  page: 1,
  pages: 1,
  totals: { amount: 0, highest: 0, perSpendingDay: 0 }
};

const TYPING_PAUSE = 250;

/** One page of expenses from the server, following the filters as they change. */
export const useExpenseList = (filters) => {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latest = useRef(0);
  const { page, search, category, paymentMethod } = filters;

  const reload = useCallback(async () => {
    /* A slow answer to an older question must not replace a newer one. */
    const request = (latest.current += 1);
    const isLatest = () => request === latest.current;

    try {
      const response = await getExpenses({
        page,
        search,
        category,
        paymentMethod,
        limit: ITEMS_PER_PAGE
      });
      if (!isLatest()) return;
      setData(response.data);
      setError("");
    } catch (err) {
      if (isLatest()) {
        setError(errorMessage(err, "We could not load your expenses. Please try again."));
      }
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [page, search, category, paymentMethod]);

  const searched = useRef(search);

  useEffect(() => {
    const typing = searched.current !== search;
    searched.current = search;

    const timer = setTimeout(reload, typing ? TYPING_PAUSE : 0);
    return () => clearTimeout(timer);
  }, [reload, search]);

  return { ...data, loading, error, reload };
};
