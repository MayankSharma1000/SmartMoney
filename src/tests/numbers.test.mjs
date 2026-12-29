import assert from "node:assert/strict";
import { test } from "node:test";

import { calculateBudgetStats } from "../utils/calculateBudgetStats.js";
import { formatCurrency } from "../utils/formatCurrency.js";
import { formatDate } from "../utils/formatDate.js";
import { weeksSoFar } from "../utils/weeksSoFar.js";
import { generateInsights } from "../utils/generateInsights.js";

const plain = (text) => text.replace(/\s/g, " ");

test("overspending is reported, not hidden", () => {
  assert.deepEqual(calculateBudgetStats(50000, 69999), {
    spent: 69999,
    remaining: 0,
    overspent: 19999,
    percentageUsed: 140
  });
});

test("just over budget never rounds back to 100%", () => {
  assert.equal(calculateBudgetStats(50000, 50100).percentageUsed, 101);
});

test("just under budget never rounds up to 100%", () => {
  assert.equal(calculateBudgetStats(50000, 49900).percentageUsed, 99);
});

test("the budget insight uses this month's spending only", () => {
  const month = {
    monthlyBudget: 1000,
    totalExpenses: 100,
    categoryChart: [{ category: "Food", amount: 100 }]
  };
  assert.ok(!generateInsights(month).some((text) => /budget/i.test(text)));
  assert.ok(
    generateInsights({ ...month, totalExpenses: 850 }).some((text) => /80%/.test(text))
  );
  assert.ok(
    generateInsights({ ...month, totalExpenses: 1200 }).some((text) => /over your/i.test(text))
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

test("the weekly average only counts weeks that have started", () => {
  const on = (day) => weeksSoFar(new Date(2026, 11, day));
  assert.deepEqual([1, 7, 8, 21, 22, 31].map(on), [1, 1, 2, 3, 4, 4]);
});
