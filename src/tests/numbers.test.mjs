import assert from "node:assert/strict";
import { test } from "node:test";

import { formatCurrency } from "../utils/formatCurrency.js";
import { formatDate } from "../utils/formatDate.js";
import { ageProblem } from "../utils/ageProblem.js";
import { localToday } from "../utils/localToday.js";
import { budgetStats, insightsOf } from "../utils/reportSummary.js";

const plain = (text) => text.replace(/\s/g, " ");

test("overspending is reported, not hidden", () => {
  assert.deepEqual(budgetStats(50000, 69999), { left: 0, over: 19999, percentUsed: 140 });
});

test("just over budget never rounds back to 100%", () => {
  assert.equal(budgetStats(50000, 50100).percentUsed, 101);
});

test("just under budget never rounds up to 100%", () => {
  assert.equal(budgetStats(50000, 49900).percentUsed, 99);
});

test("the budget insight uses this month's spending only", () => {
  const month = {
    monthlyBudget: 1000,
    totalExpenses: 100,
    categories: [{ category: "Food", amount: 100 }]
  };
  assert.ok(!insightsOf(month).some((text) => /budget/i.test(text)));
  assert.ok(
    insightsOf({ ...month, totalExpenses: 850 }).some((text) => /80%/.test(text))
  );
  assert.ok(
    insightsOf({ ...month, totalExpenses: 1200 }).some((text) => /over your/i.test(text))
  );
});

test("money uses the chosen currency and keeps small change", () => {
  assert.equal(plain(formatCurrency(1234, "USD")), "$1,234");
  assert.equal(plain(formatCurrency(0.3, "INR")), "₹0.30");
  assert.equal(plain(formatCurrency(150000, "INR")), "₹1,50,000");
  assert.equal(plain(formatCurrency(12.6, "JPY")).slice(1), "13");
});

test("a saved date shows the same day in every timezone", () => {
  assert.equal(formatDate("2026-12-01T00:00:00.000Z"), "1 Dec 2026");
  assert.equal(formatDate(null), "");
  assert.equal(formatDate("nonsense"), "");
});

test("a child's details are stopped before they are sent", () => {
  const today = "2026-12-29";
  assert.match(ageProblem("2008-12-30", today), /parent/);
  assert.match(ageProblem("2014-12-30", today), /12 or older/);
  assert.equal(ageProblem("2008-12-29", today), "");
  assert.notEqual(ageProblem("", today), "");
  assert.notEqual(ageProblem("2027-01-01", today), "");
});

test("today is this device's day, not the UTC one", () => {
  assert.equal(localToday(new Date(2026, 0, 5, 0, 30)), "2026-01-05");
});
