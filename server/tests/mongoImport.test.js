const bcrypt = require("bcryptjs");

const db = require("../db");
const { importFromMongo, dayOf } = require("../import/mongoImport");
const { app, request, cookieOf } = require("./helpers");
const { Expense, User } = require("./records");

const at = (day) => new Date(`${day}T00:00:00.000Z`);

const oldDatabase = (changes = {}) => ({
  users: [
    { _id: "u1", name: "Asha", email: "Asha@Example.com", password: bcrypt.hashSync("Password123", 4), monthlyIncome: 50000.5, currency: "USD", onboardingCompleted: true },
    { _id: "u2", name: "Ravi", email: "ravi@example.com", password: bcrypt.hashSync("Password456", 4) }
  ],
  expenses: [
    { _id: "e1", user: "u1", title: "Tea", category: "Food", amount: 0.1, date: at("2026-03-01"), paymentMethod: "UPI" },
    { _id: "e2", user: "u1", title: "Bun", category: "Food", amount: 0.2, date: at("2026-03-02"), note: "Two" },
    { _id: "e3", user: "u1", title: "Rent", category: "Bills", amount: 900, date: at("2026-03-05"), recurringExpense: "r1" },
    { _id: "e4", user: "u2", title: "Bus", category: "Transport", amount: 30, date: at("2026-03-05") },
    { _id: "e5", user: "gone", title: "Old", category: "Other", amount: 1, date: at("2026-03-05") }
  ],
  recurringexpenses: [
    { _id: "r1", user: "u1", title: "Rent", category: "Rent", amount: 900, frequency: "Monthly", nextDueDate: at("2999-04-30"), dueDay: 31, paymentMethod: "UPI", isActive: true }
  ],
  savings: [{ _id: "s1", user: "u1", title: "Bike", targetAmount: 1000, currentAmount: 250.75, targetDate: at("2027-01-01") }],
  investments: [{ _id: "i1", user: "u1", name: "Fund", type: "ETF", investedAmount: 100, currentValue: 110.1, purchaseDate: at("2026-01-01") }],
  budgets: [{ _id: "b1", user: "u1", monthlyBudget: 5000, month: "March", year: 2026 }],
  feedbacks: [{ _id: "f1", user: "u1", name: "Asha", email: "asha@example.com", message: "Hello there" }],
  ...changes
});

describe("Import from MongoDB", () => {
  test("brings everything across with the same totals, and the old password works", async () => {
    const report = await importFromMongo(db, oldDatabase());

    expect(report).toMatchObject({ skipped: 0, withoutOwner: 1 });
    expect(report.imported[0]).toEqual({
      recurring: "1 / 90000",
      transactions: "3 / 90030",
      goals: "1 / 100000 / 25075",
      holdings: "1 / 10000 / 11010",
      budgets: "1 / 500000",
      feedback: "1"
    });

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "asha@example.com", password: "Password123" })
      .expect(200);

    expect(login.body.user).toMatchObject({
      monthlyIncome: 50000.5, currency: "USD", accountType: null, hasRecoveryCode: false
    });

    const get = async (url) =>
      (await request(app).get(url).set("Cookie", cookieOf(login)).expect(200)).body.data;

    const { transactions: expenses, totals } = await get("/api/transactions");
    expect(totals.amount).toBe(900.3);
    expect(expenses[1]).toMatchObject({ title: "Bun", date: "2026-03-02", note: "Two" });
    expect((await get("/api/recurring-expenses"))[0].nextDueDate).toBe("2999-04-30");
    expect(expenses[0].recurringId).toBe((await get("/api/recurring-expenses"))[0].id);
    expect((await db.query("select due_day from recurring"))[0].due_day).toBe(31);
  });

  test("running it again changes nothing", async () => {
    await importFromMongo(db, oldDatabase());
    const report = await importFromMongo(db, oldDatabase());

    expect(report).toMatchObject({ imported: [], skipped: 2 });
    expect(await Expense.count()).toBe(4);
  });

  test("one bad record saves nothing at all", async () => {
    const old = oldDatabase();
    old.expenses[3].amount = -5;

    await expect(importFromMongo(db, old)).rejects.toThrow(/transactions/);
    expect(await User.count()).toBe(0);
  });

  test("a total that does not match saves nothing at all", async () => {
    const lossy = {
      transaction: (work) =>
        db.transaction((tx) =>
          work({
            query: async (sql, params) => {
              const rows = await tx.query(sql, params);
              if (sql.startsWith("insert into transactions")) {
                await tx.query("update transactions set amount = amount + 1 where title = 'Tea'");
              }
              return rows;
            }
          })
        )
    };

    await expect(importFromMongo(lossy, oldDatabase())).rejects.toThrow(/do not match/);
    expect(await User.count()).toBe(0);
  });

  test("a picked day is kept, and an automatic time becomes that day here", () => {
    expect(dayOf(at("2026-03-01"))).toBe("2026-03-01");
    expect(dayOf(new Date(2026, 2, 1, 23, 30, 5))).toBe("2026-03-01");
    expect(dayOf(undefined)).toBeNull();
  });
});
