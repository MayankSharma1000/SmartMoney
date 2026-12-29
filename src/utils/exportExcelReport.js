import ExcelJS from "exceljs";

import {
  safeArray,
  getSummaryRows,
  safeNumber,
  formatDate,
} from "./reportHelpers";

export const exportExcelReport = async ({
  currency = "INR",
  dashboardData = {},
  budgetStats = {},
  transactions = [],
  insights = [],
}) => {
  try {
    const records = safeArray(transactions);
    const safeInsights = safeArray(insights);

    const workbook = new ExcelJS.Workbook();

    workbook.creator = "SmartMoney";
    workbook.created = new Date();

    /* =====================================
       SUMMARY SHEET
    ===================================== */

    const summarySheet =
      workbook.addWorksheet("Summary");

    summarySheet.columns = [
      {
        header: "Metric",
        key: "metric",
        width: 28,
      },
      {
        header: "Value",
        key: "value",
        width: 24,
      },
    ];

    summarySheet.addRows(
      [
        ["Currency", currency],
        ...getSummaryRows({ dashboardData, budgetStats }),
      ].map(([metric, value]) => ({ metric, value }))
    );

    /* =====================================
       MONEY IN AND OUT SHEET
    ===================================== */

    const recordsSheet =
      workbook.addWorksheet("Money in and out");

    recordsSheet.columns = [
      {
        header: "Title",
        key: "title",
        width: 24,
      },
      {
        header: "In or out",
        key: "kind",
        width: 12,
      },
      {
        header: "Category",
        key: "category",
        width: 20,
      },
      {
        header: "Amount",
        key: "amount",
        width: 16,
      },
      {
        header: "Date",
        key: "date",
        width: 18,
      },
      {
        header: "Payment",
        key: "payment",
        width: 20,
      },
      {
        header: "Note",
        key: "note",
        width: 35,
      },
    ];

    records.forEach((record) => {
      recordsSheet.addRow({
        title:
          record?.title || "Untitled",
        kind:
          record?.kind === "income" ? "In" : "Out",
        category:
          record?.category ||
          "Uncategorized",
        amount: safeNumber(
          record?.amount
        ),
        date: formatDate(
          record?.date
        ),
        payment:
          record?.paymentMethod ||
          "N/A",
        note:
          record?.note || "",
      });
    });

    /* =====================================
       INSIGHTS SHEET
    ===================================== */

    const insightsSheet =
      workbook.addWorksheet("Insights");

    insightsSheet.columns = [
      {
        header: "No.",
        key: "number",
        width: 10,
      },
      {
        header: "Insight",
        key: "insight",
        width: 80,
      },
    ];

    safeInsights.forEach(
      (item, index) => {
        insightsSheet.addRow({
          number: index + 1,
          insight:
            typeof item === "string"
              ? item
              : JSON.stringify(item),
        });
      }
    );

    /* =====================================
       BASIC WORKSHEET FORMATTING
    ===================================== */

    [
      summarySheet,
      recordsSheet,
      insightsSheet,
    ].forEach((sheet) => {
      const headerRow = sheet.getRow(1);

      headerRow.font = {
        bold: true,
      };

      headerRow.alignment = {
        vertical: "middle",
      };

      sheet.views = [
        {
          state: "frozen",
          ySplit: 1,
        },
      ];
    });

    /* =====================================
       GENERATE & DOWNLOAD FILE
    ===================================== */

    const buffer =
      await workbook.xlsx.writeBuffer();

    const blob = new Blob(
      [buffer],
      {
        type:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;

    link.download =
      "smartmoney-financial-report.xlsx";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  } catch (error) {
    console.error(
      "Failed to export Excel report:",
      error
    );

    throw error;
  }
};
