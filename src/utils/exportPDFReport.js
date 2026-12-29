import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
  safeArray,
  getSummaryRows,
  safeNumber,
  formatDate,
} from "./reportHelpers";

export const exportPDFReport = ({
  currency = "INR",
  dashboardData = {},
  budgetStats = {},
  transactions = [],
  insights = [],
}) => {
  const doc = new jsPDF();

  /* The PDF's built-in font has no rupee sign, so amounts use the code. */
  const money = (value) =>
    `${currency} ${safeNumber(value).toLocaleString(
      currency === "INR" ? "en-IN" : "en-US"
    )}`;

  const records = safeArray(transactions);
  const safeInsights = safeArray(insights);

  doc.setFontSize(20);
  doc.text("SmartMoney Financial Report", 14, 18);

  doc.setFontSize(11);
  doc.text(
    `Generated on: ${new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })}`,
    14,
    28
  );

  /* ---------- Financial Summary ---------- */

  autoTable(doc, {
    startY: 38,
    head: [["Metric", "Value"]],
    body: getSummaryRows({ dashboardData, budgetStats }).map(
      ([label, value]) => [
        label,
        typeof value === "number" ? money(value) : value,
      ]
    ),
  });

  /* ---------- Smart Insights ---------- */

  if (safeInsights.length > 0) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 12,
      head: [["Smart Insights"]],
      body: safeInsights.map((item) => [
        typeof item === "string"
          ? item
          : JSON.stringify(item),
      ]),
    });
  }

  /* ---------- Money in and out ---------- */

  if (records.length > 0) {
    const previousTableEnd =
      doc.lastAutoTable?.finalY || 38;

    autoTable(doc, {
      startY: previousTableEnd + 12,
      head: [
        [
          "Title",
          "In or out",
          "Category",
          "Amount",
          "Date",
          "Payment",
        ],
      ],
      body: records.map((record) => [
        record?.title || "Untitled",
        record?.kind === "income" ? "In" : "Out",
        record?.category || "Uncategorized",
        money(record?.amount),
        formatDate(record?.date),
        record?.paymentMethod || "N/A",
      ]),
    });
  }

  doc.save("smartmoney-financial-report.pdf");
};
