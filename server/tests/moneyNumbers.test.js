const Expense = require("../models/Expense");
const RecurringExpense = require("../models/RecurringExpense");
const User = require("../models/User");
const { createUser, day } = require("./helpers");

const inUTC = (req) => req.set("X-Timezone", "UTC");

const summary = async (api) =>
  (await inUTC(api("get", "/api/dashboard/summary")).expect(200)).body.data;

const monthsAgo = (count, dayOfMonth = 10) => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - count, dayOfMonth)
  );
};

const expense = (user, amount, date) => ({
  user,
  title: "Purchase",
  category: "Food",
  amount,
  date
});

const rent = (overrides = {}) => ({
  title: "Rent",
  category: "Rent",
  amount: 100,
  frequency: "Monthly",
  nextDueDate: day(0),
  ...overrides
});

describe("Totals", () => {
  test("add up exactly, without decimal drift", async () => {
    const { api } = await createUser();

    for (const amount of [0.1, 0.2]) {
      await inUTC(api("post", "/api/expenses"))
        .send({ title: "Sweets", category: "Food", amount })
        .expect(201);
    }

    const data = await summary(api);
    expect(data.totalExpenses).toBe(0.3);
    expect(data.categoryChart).toEqual([{ category: "Food", amount: 0.3 }]);
  });

  test("a new expense without a date lands on today in the user's own timezone", async () => {
    const { api } = await createUser();

    // These zones are 25 hours apart, so their calendar days always differ.
    const save = async (zone) =>
      (
        await api("post", "/api/expenses")
          .set("X-Timezone", zone)
          .send({ title: "Lunch", category: "Food", amount: 5 })
          .expect(201)
      ).body.data.date.slice(0, 10);

    const localDay = (zone) =>
      new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date());

    expect(await save("Pacific/Kiritimati")).toBe(localDay("Pacific/Kiritimati"));
    expect(await save("Pacific/Pago_Pago")).toBe(localDay("Pacific/Pago_Pago"));
  });

  test("an unknown timezone is ignored instead of failing", async () => {
    const { api } = await createUser();
    await api("get", "/api/dashboard/summary")
      .set("X-Timezone", "Not/AZone")
      .expect(200);
  });
});

describe("Recurring bills", () => {
  test("a bill that is due counts as spending and moves to its next date", async () => {
    const { api } = await createUser();
    await inUTC(api("post", "/api/recurring-expenses")).send(rent()).expect(201);

    const data = await summary(api);
    expect(data.totalExpenses).toBe(100);
    expect(data.recentTransactions[0].title).toBe("Rent");

    const bill = await RecurringExpense.findOne();
    expect(bill.nextDueDate.getTime()).toBeGreaterThan(Date.now());
  });

  test("is never counted twice, even when screens load at the same moment", async () => {
    const { api } = await createUser();
    await RecurringExpense.create({ ...rent(), user: (await User.findOne())._id });

    await Promise.all(Array.from({ length: 6 }, () => summary(api)));

    expect((await summary(api)).totalExpenses).toBe(100);
    expect(await Expense.countDocuments()).toBe(1);
  });

  test("a payment already typed in by hand is not added again", async () => {
    const { api } = await createUser();
    await inUTC(api("post", "/api/expenses"))
      .send({ title: "rent", category: "Bills", amount: 100, date: day(0) })
      .expect(201);
    await inUTC(api("post", "/api/recurring-expenses")).send(rent()).expect(201);

    expect((await summary(api)).totalExpenses).toBe(100);
  });

  test("a bill due in the future is not counted yet", async () => {
    const { api } = await createUser();
    await inUTC(api("post", "/api/recurring-expenses"))
      .send(rent({ nextDueDate: day(3) }))
      .expect(201);

    expect((await summary(api)).totalExpenses).toBe(0);
  });

  test("deleting the payment does not bring it back", async () => {
    const { api } = await createUser();
    await inUTC(api("post", "/api/recurring-expenses")).send(rent()).expect(201);

    const { body } = await inUTC(api("get", "/api/expenses")).expect(200);
    await api("delete", `/api/expenses/${body.data.expenses[0]._id}`).expect(200);

    expect((await summary(api)).totalExpenses).toBe(0);
  });
});

describe("Health score and savings rate", () => {
  test("are based on typical full months, not on how early in the month it is", async () => {
    const { api, id } = await createUser();
    await User.updateOne({ _id: id }, { monthlyIncome: 1000 });
    await Expense.create([
      expense(id, 900, monthsAgo(1)),
      expense(id, 700, monthsAgo(2))
    ]);

    // Nothing spent this month yet, but a typical month is 800 of 1000.
    const data = await summary(api);
    expect(data.typicalMonthlySpend).toBe(800);
    expect(data.savingsRate).toBe(20);
    expect(data.financialHealthScore).toBeLessThan(50);
  });

  test("one expensive month does not change what is usual, but does lower the score", async () => {
    const { api, id } = await createUser();
    await User.updateOne({ _id: id }, { monthlyIncome: 1000 });
    await Expense.create(expense(id, 300, monthsAgo(1)));
    const before = await summary(api);

    await Expense.create(expense(id, 900, new Date(day(0))));
    const after = await summary(api);

    expect(before.savingsRate).toBe(70);
    expect(after.savingsRate).toBe(70);
    expect(after.financialHealthScore).toBeLessThan(before.financialHealthScore);
  });

  test("say there is not enough data instead of guessing", async () => {
    const { api, id } = await createUser();
    await User.updateOne({ _id: id }, { monthlyIncome: 1000 });

    const data = await summary(api);
    expect(data.savingsRate).toBeNull();
    expect(data.financialHealthLabel).toBe("Not enough data");
    expect(data.financialHealthScore).toBe(0);
  });

  test("spending more than you earn gives a negative savings rate", async () => {
    const { api, id } = await createUser();
    await User.updateOne({ _id: id }, { monthlyIncome: 1000 });
    await Expense.create(expense(id, 1500, monthsAgo(1)));

    expect((await summary(api)).savingsRate).toBe(-50);
  });
});

describe("Due dates", () => {
  const { nextDate, postDueBills } = require("../services/recurringService");
  const date = (text) => new Date(`${text}T00:00:00.000Z`);
  const next = (from, frequency, dueDay) =>
    nextDate(date(from), frequency, dueDay).toISOString().slice(0, 10);

  test.each([
    ["2026-01-31", "Monthly", 31, "2026-02-28"],
    ["2026-02-28", "Monthly", 31, "2026-03-31"],
    ["2028-01-30", "Monthly", 30, "2028-02-29"],
    ["2026-11-30", "Quarterly", 30, "2027-02-28"],
    ["2028-02-29", "Yearly", 29, "2029-02-28"],
    ["2026-12-15", "Monthly", 15, "2027-01-15"],
    ["2026-12-28", "Weekly", 28, "2027-01-04"]
  ])("%s %s (due on the %i) moves to %s", (from, frequency, dueDay, expected) => {
    expect(next(from, frequency, dueDay)).toBe(expected);
  });

  test("missed months are filled in on their own dates, up to a year back", async () => {
    const { id } = await createUser();
    const bill = (title, nextDueDate) =>
      RecurringExpense.create({ ...rent({ title, nextDueDate }), user: id });

    await bill("Gym", date("2026-01-31"));
    await bill("Very old", date("2020-01-10"));

    await postDueBills(id, date("2026-04-15"));

    const dates = async (title) =>
      (await Expense.find({ title }).sort("date")).map((e) =>
        e.date.toISOString().slice(0, 10)
      );

    expect(await dates("Gym")).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
    expect(await dates("Very old")).toHaveLength(12);
    expect((await RecurringExpense.findOne({ title: "Gym" })).nextDueDate).toEqual(
      date("2026-04-30")
    );
  });
});
