import { useCallback, useEffect, useState } from "react";

import { getDashboardSummary } from "../services/dashboardService";

export const useDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setDashboardData((await getDashboardSummary()).data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { dashboardData, loading, error, reload };
};
