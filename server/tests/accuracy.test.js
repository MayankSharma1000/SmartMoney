const account = require("../../accuracy/account.json");
const questions = require("../../accuracy/questions.json");
const { askAll, categorise } = require("../../accuracy/run");
const db = require("../db");

/* The one question with an answer that the ask box may still say it does not know. */
const NOT_YET = ["largest credit card payment in february"];

describe("Accuracy set", () => {
  test("is as large as promised, with no question twice", () => {
    expect(account.transactions.length).toBeGreaterThanOrEqual(300);
    expect(new Set(questions.map(({ ask }) => ask.toLowerCase())).size).toBe(questions.length);
    expect(questions.length).toBeGreaterThanOrEqual(200);
  });

  test("every answer given is exact, and nothing is guessed", async () => {
    const result = await askAll();
    expect(result.wrong).toEqual([]);
    expect(result.refusedNeedlessly).toEqual(NOT_YET);
    expect(result.exact.length + result.refusedRightly.length + NOT_YET.length).toBe(result.total);
  }, 60000);

  test("categories are never wrong, only \"Other\"", () => {
    const { names, records, learning } = categorise();
    expect([names.wrong, records.wrong, learning.wrong]).toEqual([0, 0, 0]);
    expect(learning.right).toBeGreaterThan(records.right);
  });

  afterAll(() => db.query("delete from users where email like 'accuracy-%@example.invalid'"));
});
