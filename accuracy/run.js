/*
 * Asks every question in questions.json and sorts the answers into exact,
 * wrong and "I don't know". Used by the tests and by `npm run accuracy`.
 */
const db = require("../server/db");
const account = require("./account.json");
const questions = require("./questions.json");
const budgets = require("../server/queries/budgets");
const debts = require("../server/queries/debts");
const goals = require("../server/queries/goals");
const holdings = require("../server/queries/holdings");
const bills = require("../server/queries/recurring");
const transactions = require("../server/queries/transactions");
const users = require("../server/queries/users");
const { ask } = require("../server/services/askService");
const { guessCategory, merchantOf } = require("../shared/merchants.mjs");
const { toPaise } = require("../server/utils/money");

/** Puts the made-up account into the database. */
const createAccount = async () => {
  const { id } = await users.create(db, {
    name: "Accuracy Test", email: `accuracy-${Date.now()}@example.invalid`, passwordHash: "none",
    recoveryHash: null, dateOfBirth: "1998-02-10"
  });
  const user = await users.update(db, id, { monthlyIncome: toPaise(account.monthlyIncome), onboardingCompleted: true });

  for (const record of account.transactions) {
    await transactions.create(db, id, { note: "", ...record, amount: toPaise(record.amount) });
  }
  for (const bill of account.bills) {
    await bills.create(db, id, { frequency: "Monthly", paymentMethod: "Auto Debit", ...bill, amount: toPaise(bill.amount) });
  }
  for (const goal of account.goals) {
    await goals.create(db, id, {
      notes: "", planPeriod: "month", ...goal,
      targetAmount: toPaise(goal.targetAmount), currentAmount: toPaise(goal.currentAmount), plan: toPaise(goal.plan)
    });
  }
  for (const own of account.holdings) {
    await holdings.create(db, id, {
      platform: "", notes: "", purchaseDate: "2026-01-10", ...own,
      investedAmount: toPaise(own.investedAmount), currentValue: toPaise(own.currentValue)
    });
  }
  for (const debt of account.debts) await debts.create(db, id, { ...debt, balance: toPaise(debt.balance) });
  await budgets.save(db, id, `${account.today.slice(0, 7)}-01`, toPaise(account.budget));
  return user;
};

const isExact = (expected, got) =>
  got.figure === expected.answer &&
  (!expected.verdict || got.verdict === expected.verdict) &&
  (!expected.both || expected.both.every((value, i) => got.lines[i]?.amount === value));

const askAll = async () => {
  const user = await createAccount();
  const result = { exact: [], wrong: [], refusedRightly: [], refusedNeedlessly: [], total: questions.length };

  for (const expected of questions) {
    const got = await ask(user, account.today, expected.ask);
    if (!got.understood) (expected.answer === null ? result.refusedRightly : result.refusedNeedlessly).push(expected.ask);
    else if (isExact(expected, got)) result.exact.push(expected.ask);
    else result.wrong.push({ ask: expected.ask, expected: expected.answer, got: got.figure, title: got.title });
  }
  return result;
};

/** How well names are put in categories: from the word list alone, then learning from each correction. */
const categorise = () => {
  const spending = account.transactions.filter(({ kind }) => kind === "expense");
  const names = [...new Map(spending.map((record) => [record.title, record])).values()];
  const score = (records, learned) => {
    const count = { right: 0, other: 0, wrong: 0, total: records.length };
    for (const { title, category } of records) {
      const guess = guessCategory(title, learned);
      count[guess === category ? "right" : guess === "Other" ? "other" : "wrong"] += 1;
      if (learned && guess !== category) learned[merchantOf(title)] = category;
    }
    return count;
  };
  return { names: score(names), records: score(spending), learning: score(spending, {}) };
};

module.exports = { askAll, categorise, createAccount };
