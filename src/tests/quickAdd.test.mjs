import assert from "node:assert/strict";
import { test } from "node:test";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../../shared/options.mjs";
import { readQuickAdd } from "../utils/quickAdd.js";

/* A Friday. */
const TODAY = "2027-01-15";

const reads = (typed, expected) =>
  test(`"${typed}"`, () => {
    const { record } = readQuickAdd(typed, TODAY);
    assert.ok(record, "should be understood");
    for (const [field, value] of Object.entries(expected)) assert.equal(record[field], value, field);
  });

reads("450 swiggy yesterday upi", {
  amount: 450, title: "Swiggy", date: "2027-01-14", paymentMethod: "UPI", category: "Food"
});
reads("60 samosa today cash", { amount: 60, title: "Samosa", date: TODAY, paymentMethod: "Cash", category: "Food" });
reads("swiggy 450", { amount: 450, title: "Swiggy" });
reads("₹1,250.50 groceries", { amount: 1250.5, title: "Groceries", category: "Food" });
reads("rs 99 pens", { amount: 99, title: "Pens", category: "Education" });
reads("99rs pens", { amount: 99, title: "Pens" });
reads("1.5k rent", { amount: 1500, category: "Bills" });
reads("450 iphone 15 case", { amount: 450, title: "Iphone 15 case" });
reads("200 bus 12 jan", { amount: 200, title: "Bus", date: "2027-01-12" });
reads("12 jan 200 bus", { amount: 200, title: "Bus", date: "2027-01-12" });
reads("300 uber 28 dec", { date: "2026-12-28", category: "Transport" });
reads("300 uber monday", { date: "2027-01-11", title: "Uber" });
reads("300 uber friday", { date: "2027-01-08" });
reads("80 juice 3 days ago", { date: "2027-01-12", amount: 80, title: "Juice" });
reads("500 pocket money", { category: "Pocket money", title: "Pocket money" });
reads("60000 salary", { category: "Salary" });
reads("+500 dadi", { category: "Other income", amount: 500, title: "Dadi" });
reads("500 from nani", { category: "Gift", title: "From nani" });
reads("500 from Riya", { category: "Other income", title: "From Riya" });
reads("250 gift for mum", { category: "Shopping", title: "Gift for mum" });
reads("999 credit card shoes", { paymentMethod: "Credit Card", title: "Shoes" });
reads("120 something odd", { category: "Other", title: "Something odd" });
reads("100 flowers 31 feb", { date: TODAY, amount: 100 });

test("says what is missing instead of guessing", () => {
  assert.match(readQuickAdd("swiggy", TODAY).hint, /amount/);
  assert.match(readQuickAdd("450", TODAY).hint, /what it was for/);
  assert.match(readQuickAdd("450 upi", TODAY).hint, /what it was for/);
  assert.match(readQuickAdd("0 lunch", TODAY).hint, /amount/);
  assert.deepEqual(readQuickAdd("   ", TODAY), {});
});

test("every category it picks is one the server accepts", () => {
  const all = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
  for (const typed of ["1 chai", "1 metro", "1 flight", "1 netflix", "1 doctor", "1 amazon", "1 cashback", "1 interest"]) {
    assert.ok(all.includes(readQuickAdd(`${typed}`, TODAY).record.category), typed);
  }
});
