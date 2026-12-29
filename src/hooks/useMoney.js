import { useCallback } from "react";

import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/formatCurrency";

/** Returns a function that formats an amount in the user's own currency. */
export const useMoney = () => {
  const currency = useAuth().user?.currency;

  return useCallback((value) => formatCurrency(value, currency), [currency]);
};
