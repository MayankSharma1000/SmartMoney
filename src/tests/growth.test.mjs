import assert from "node:assert/strict";
import test from "node:test";

import { grow, inTodaysMoney, moveSplit, payOff, pretendYear } from "../utils/growth.js";

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual} is not ${expected}`);

test("one amount grows once a year on what it already earned", () => {
  /* 1,000 + 10% = 1,100, and 1,100 + 10% = 1,210 */
  near(grow({ start: 1000, years: 2, rate: 10 }).value, 1210);
});

test("monthly savings with no growth are just added up", () => {
  assert.deepEqual(grow({ start: 500, monthly: 100, years: 2, rate: 0 }), { value: 2900, putIn: 2900, earned: 0 });
});

test("monthly savings at 1% a month", () => {
  /* 100 x (1.01^12 - 1) / 0.01 = 1,268.25 */
  const { value, putIn, earned } = grow({ monthly: 100, years: 1, rate: (1.01 ** 12 - 1) * 100 });
  near(value, 1268.25);
  assert.equal(putIn, 1200);
  near(earned, 68.25);
});

test("inflation takes away from what money can buy", () => {
  /* 1,210 after two years of 10% inflation buys what 1,000 buys today */
  near(inTodaysMoney(1210, 2, 10), 1000);
});

test("paying off a debt", () => {
  /* 1,000 + 100 - 600 = 500, then 500 + 50 - 550 = 0. Interest is 100 + 50. */
  const result = payOff({ balance: 1000, monthlyRate: 10, payment: 600 });
  assert.equal(result.months, 2);
  near(result.interest, 150);
  assert.equal(payOff({ balance: 1000, monthlyRate: 10, payment: 100 }), null);
});

test("an income split always adds up to 100", () => {
  const split = { needs: 50, wants: 30, savings: 20 };
  assert.deepEqual(moveSplit(split, "needs", 60), { needs: 60, wants: 24, savings: 16 });
  assert.deepEqual(moveSplit({ needs: 100, wants: 0, savings: 0 }, "needs", 71), { needs: 71, wants: 15, savings: 14 });
  for (let value = 0; value <= 100; value += 1) {
    const moved = moveSplit(split, "wants", value);
    assert.equal(moved.needs + moved.wants + moved.savings, 100);
    assert.ok(Math.min(...Object.values(moved)) >= 0);
  }
});

test("a pretend year changes each pot by the percentage it shows", () => {
  /* dice 0: savings 4%, gold is its 4th year (12%), shares its 8th (11%) */
  const { next, changes } = pretendYear({ savings: 1000, gold: 1000, shares: 1000 }, 0);
  assert.deepEqual(changes, { savings: 4, gold: 12, shares: 11 });
  assert.deepEqual(next, { savings: 1040, gold: 1120, shares: 1110 });
});
