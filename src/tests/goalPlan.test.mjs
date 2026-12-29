import assert from "node:assert/strict";
import { test } from "node:test";

import { addMonths, dayTitle } from "../utils/days.js";
import { neededBy, sliderFor, timeToGoal } from "../utils/goalPlan.js";

test("₹1,200 at ₹200 a week takes six weeks, counted from the next pocket money", () => {
  const plan = { remaining: 1200, amount: 200, period: "week", today: "2027-01-15", next: "2027-01-17" };
  assert.deepEqual(timeToGoal(plan), { count: 6, unit: "weeks", ready: "21 February" });
  assert.deepEqual(timeToGoal({ ...plan, amount: 5000 }), { count: 1, unit: "week", ready: "17 January" });
});

test("a part week or month still counts as one", () => {
  assert.equal(timeToGoal({ remaining: 1201, amount: 200, period: "week", today: "2027-01-15" }).count, 7);
  assert.deepEqual(timeToGoal({ remaining: 18000, amount: 3000, period: "month", today: "2027-08-31" }), {
    count: 6, unit: "months", ready: "February 2028"
  });
});

test("the slider always works, from one rupee to a house", () => {
  for (const remaining of [0.5, 1, 3, 40, 1200, 18000, 5e6, 1e12]) {
    const { min, max, step, value } = sliderFor(remaining, null);
    assert.ok(step > 0 && min > 0 && min <= value && value <= max, `${remaining}`);
    assert.ok(max >= remaining, `${remaining} can be reached at once`);
    assert.ok((max - min) / step <= 60, `${remaining} has few enough stops`);
  }
});

test("a goal with a date says how much to save each time", () => {
  const goal = { remaining: 1200, period: "month", today: "2027-01-15" };
  assert.equal(neededBy({ ...goal, targetDate: "2027-07-20" }), 200);
  assert.equal(neededBy({ ...goal, targetDate: "2027-01-10" }), null);
  assert.equal(neededBy({ ...goal, targetDate: null }), null);
});

test("dates read naturally", () => {
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(dayTitle("2027-01-01", "2027-01-02"), "Yesterday");
  assert.equal(dayTitle("2026-12-28", "2027-01-15"), "28 Dec 2026");
});
