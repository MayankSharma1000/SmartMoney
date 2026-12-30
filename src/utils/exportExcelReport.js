import ExcelJS from "exceljs";

import { formatDate } from "./formatDate";

const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/* `columns` are `[title, width]`. The first row is bold and stays in view. */
const addSheet = (workbook, name, columns, rows) => {
  const sheet = workbook.addWorksheet(name);
  sheet.columns = columns.map(([header, width]) => ({ header, width }));
  sheet.addRows(rows);

  const heading = sheet.getRow(1);
  heading.font = { bold: true };
  heading.alignment = { vertical: "middle" };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
};

const save = (blob, name) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

export const exportExcelReport = async ({ currency, summary, insights, transactions }) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SmartMoney";
  workbook.created = new Date();

  addSheet(workbook, "Summary", [["Metric", 28], ["Value", 24]], [["Currency", currency], ...summary]);
  addSheet(
    workbook,
    "Money in and out",
    [["Title", 24], ["In or out", 12], ["Category", 20], ["Amount", 16], ["Date", 18], ["Payment", 20], ["Note", 35]],
    transactions.map(({ title, kind, category, amount, date, paymentMethod, note }) => [
      title, kind === "income" ? "In" : "Out", category, amount, formatDate(date), paymentMethod, note
    ])
  );
  addSheet(workbook, "Insights", [["No.", 10], ["Insight", 80]], insights.map((insight, i) => [i + 1, insight]));

  save(new Blob([await workbook.xlsx.writeBuffer()], { type: TYPE }), "smartmoney-financial-report.xlsx");
};
