import { api } from "../api";
import { calculateBudgetStats } from "./calculateBudgetStats";
import { generateInsights } from "./generateInsights";

const FORMATS = {
  pdf: () => import("./exportPDFReport").then((file) => file.exportPDFReport),
  excel: () => import("./exportExcelReport").then((file) => file.exportExcelReport)
};

/** Downloads everything as a PDF or Excel file. The heavy code loads only now. */
export const downloadReport = async (format, currency) => {
  const [make, { data: summary }, { data: records }] = await Promise.all([
    FORMATS[format](),
    api.get("/dashboard/summary"),
    api.get("/transactions/export")
  ]);

  await make({
    currency,
    dashboardData: summary,
    budgetStats: calculateBudgetStats(summary.monthlyBudget, summary.totalExpenses),
    insights: generateInsights(summary),
    transactions: records.transactions
  });
};
