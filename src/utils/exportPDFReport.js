import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { formatDate } from "./formatDate";

const GAP = 12;

export const exportPDFReport = ({ currency, summary, insights, transactions }) => {
  const doc = new jsPDF();

  /* The PDF's built-in font has no rupee sign, so amounts use the code. */
  const money = (value) => `${currency} ${value.toLocaleString(currency === "INR" ? "en-IN" : "en-US")}`;

  doc.setFontSize(20);
  doc.text("SmartMoney Financial Report", 14, 18);
  doc.setFontSize(11);
  doc.text(`Generated on: ${new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })}`, 14, 28);

  autoTable(doc, {
    startY: 38,
    head: [["Metric", "Value"]],
    body: summary.map(([label, value]) => [label, typeof value === "number" ? money(value) : value])
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + GAP,
    head: [["Smart Insights"]],
    body: insights.map((insight) => [insight])
  });

  if (transactions.length) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + GAP,
      head: [["Title", "In or out", "Category", "Amount", "Date", "Payment"]],
      body: transactions.map(({ title, kind, category, amount, date, paymentMethod }) => [
        title, kind === "income" ? "In" : "Out", category, money(amount), formatDate(date), paymentMethod
      ])
    });
  }

  doc.save("smartmoney-financial-report.pdf");
};
