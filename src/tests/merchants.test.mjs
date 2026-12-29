import assert from "node:assert/strict";
import { test } from "node:test";

import { guessCategory, merchantOf } from "../../shared/merchants.mjs";
import { periodName } from "../utils/days.js";
import { readQuickAdd } from "../utils/quickAdd.js";

test("order numbers and signs are not part of a name", () => {
  assert.equal(merchantOf("SWIGGY*Order 88213"), "swiggy order");
  assert.equal(merchantOf("Domino's Pizza"), "domino's pizza");
});

test("a learned category wins over the word list, and the longest name wins", () => {
  const learned = { amazon: "Education", "amazon fresh": "Food" };
  assert.equal(guessCategory("Amazon"), "Shopping");
  assert.equal(guessCategory("Amazon", learned), "Education");
  assert.equal(guessCategory("AMAZON FRESH 1182", learned), "Food");
  assert.equal(guessCategory("Amazonia tour", learned), "Other");
});

test("quick add uses what was learned", () => {
  const { record } = readQuickAdd("300 miniso", "2027-01-15", { miniso: "Shopping" });
  assert.equal(record.category, "Shopping");
});

test("periods read naturally", () => {
  assert.equal(periodName({ from: "2027-02-01", to: "2027-02-28" }), "February 2027");
  assert.equal(periodName({ from: "2026-01-01", to: "2026-12-31" }), "2026");
  assert.equal(periodName({ from: "2027-03-05", to: "2027-03-05" }), "5 Mar 2027");
  assert.equal(periodName({ from: "2026-12-01", to: "2027-02-28" }), "1 Dec 2026 to 28 Feb 2027");
});
