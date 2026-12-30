import assert from "node:assert/strict";
import { test } from "node:test";

import { clearDebts, inOrder, interestAMonth, inWords, monthAfter, payOnlyLeast, payRange } from "../utils/debtPlan.js";

const card = { id: "card", name: "Card", balance: 1000, rate: 24, payment: 100 };
const loan = { id: "loan", name: "Loan", balance: 500, rate: 12, payment: 100 };

test("one debt, worked out by hand", () => {
  /* 2% a month: 1000 + 20 - 510 = 510, then 510 + 10.20 - 510 = 10.20, then 10.20 + 0.20 is paid. */
  assert.deepEqual(clearDebts({ debts: [card], monthly: 510, first: "interest" }), {
    months: 3, interest: 30.4, order: [{ id: "card", name: "Card", months: 3 }]
  });
});

test("a debt with no interest is just a division", () => {
  const { months, interest } = clearDebts({ debts: [{ ...card, rate: 0 }], monthly: 250, first: "interest" });
  assert.deepEqual([months, interest], [4, 0]);
});

test("two debts by hand: the extra goes to the dearest one, then moves on", () => {
  /*
   * Month 1: card 1020, loan 505. Least 100 each, then 600 more on the card: 320 and 405.
   * Month 2: card 326.40, loan 409.05. The card is cleared, 473.60 is left for the loan.
   * Interest: 20 + 5 + 6.40 + 4.05 = 35.45.
   */
  const plan = clearDebts({ debts: [loan, card], monthly: 800, first: "interest" });
  assert.equal(plan.months, 2);
  assert.equal(plan.interest, 35.45);
});

test("the dearest first never costs more than the smallest first", () => {
  const debts = [{ ...card, balance: 90000 }, { ...loan, balance: 20000 }, { id: "x", name: "X", balance: 40000, rate: 36, payment: 1500 }];
  for (const monthly of [6000, 9000, 15000]) {
    const [dearest, smallest] = ["interest", "smallest"].map((first) => clearDebts({ debts, monthly, first }));
    assert.ok(dearest.interest <= smallest.interest, String(monthly));
  }
  assert.equal(clearDebts({ debts, monthly: 9000, first: "smallest" }).order[0].id, "loan");
});

test("paying less than the interest never ends, and says so", () => {
  assert.equal(clearDebts({ debts: [card], monthly: 20, first: "interest" }), null);
  assert.equal(payOnlyLeast([{ ...card, payment: 15 }]), null);
  assert.equal(payOnlyLeast([{ ...card, payment: null }]), null);
});

test("only the least on each is slower than moving money on", () => {
  const least = payOnlyLeast([card, loan]);
  const plan = clearDebts({ debts: [card, loan], monthly: 200, first: "interest" });
  assert.ok(plan.months < least.months && plan.interest < least.interest);
});

test("the slider starts at what must be paid, and above the interest", () => {
  assert.equal(interestAMonth([card, loan]), 25);
  const range = payRange([card, loan]);
  assert.equal(range.least, 200);
  assert.ok(range.min >= 200 && range.max > range.min);
  const unknown = [{ ...card, balance: 100000, payment: null }];
  assert.ok(clearDebts({ debts: unknown, monthly: payRange(unknown).min, first: "interest" }));
  assert.ok(payRange([card], 5000).max >= 5000);
});

test("extra money goes to the dearest debt, or to the smallest", () => {
  assert.equal(inOrder([loan, card], "interest")[0], card);
  assert.equal(inOrder([card, loan], "smallest")[0], loan);
});

test("dates and lengths read well", () => {
  assert.equal(monthAfter("2026-12-30", 1), "Jan 2027");
  assert.equal(monthAfter("2026-12-30", 24), "Dec 2028");
  assert.deepEqual([1, 12, 27].map(inWords), ["1 month", "1 year", "2 years and 3 months"]);
});
