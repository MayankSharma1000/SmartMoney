import { useCallback } from "react";

import { useSession } from "../context/Session";
import { formatCurrency } from "../utils/formatCurrency";

/** Returns a function that formats an amount in the user's own currency. */
export const useMoney = () => {
  const currency = useSession().user?.currency;
  return useCallback((value) => formatCurrency(value, currency), [currency]);
};

/** The same, with a proper minus sign for amounts below zero. */
export const useSignedMoney = () => {
  const money = useMoney();
  return useCallback((value) => (value < 0 ? `− ${money(-value)}` : money(value)), [money]);
};
