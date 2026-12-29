import { useMemo } from "react";

import { useAuth } from "../context/AuthContext";
import { getAllExpenses } from "../services/expenseService";
import { calculateBudgetStats } from "../utils/calculateBudgetStats";
import { generateInsights } from "../utils/generateInsights";
import { useDashboard } from "./useDashboard";

export const useFinancialReport = () => {
  const { user } = useAuth();
  const { dashboardData, loading, error, reload } = useDashboard();

  const budgetStats = useMemo(
    () =>
      calculateBudgetStats(
        dashboardData?.monthlyBudget || 0,
        dashboardData?.totalExpenses || 0
      ),
    [dashboardData]
  );

  const insights = useMemo(
    () => generateInsights(dashboardData || undefined),
    [dashboardData]
  );

  /* The full expense list is only needed, and only downloaded, for a report. */
  const buildReport = async () => {
    if (!dashboardData) {
      throw new Error("Your financial data has not loaded yet.");
    }

    const { data } = await getAllExpenses();

    return {
      currency: user?.currency || "INR",
      dashboardData,
      budgetStats,
      insights,
      expenses: data.expenses,
    };
  };

  const exportPDF = async () => {
    const [report, { exportPDFReport }] = await Promise.all([
      buildReport(),
      import("../utils/exportPDFReport"),
    ]);
    exportPDFReport(report);
  };

  const exportExcel = async () => {
    const [report, { exportExcelReport }] = await Promise.all([
      buildReport(),
      import("../utils/exportExcelReport"),
    ]);
    await exportExcelReport(report);
  };

  return {
    exportPDF,
    exportExcel,
    loading,
    error,
    reload,
    dashboardData,
    budgetStats,
    insights,
  };
};
