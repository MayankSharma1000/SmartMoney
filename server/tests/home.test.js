const { createUser } = require("./helpers");
const { updateUser } = require("./records");
const db = require("../db");
const { addDays, startOfMonth } = require("../utils/calendar");
const { buildHome } = require("../services/homeService");
const users = require("../queries/users");

/* A fixed day, so the numbers do not depend on when the tests run. */
const TODAY = "2027-03-15";

const setUp = async ({ income = 0, birthday } = {}) => {
  const person = await createUser();
  if (income) await updateUser(person.id, { monthlyIncome: income });
  if (birthday) await db.query("update users set date_of_birth = $2 where id = $1", [person.id, birthday]);

  const add = (table, row) => {
    const values = { user_id: person.id, ...row };
    const columns = Object.keys(values);
    return db.query(
      `insert into ${table} (${columns}) values (${columns.map((_, i) => `$${i + 1}`)}) returning id`,
      Object.values(values)
    );
  };

  return {
    ...person,
    spend: (amount, date = TODAY, category = "Food") =>
      add("transactions", { title: category, category, amount: amount * 100, date, payment_method: "UPI" }),
    receive: (amount, category, date = TODAY) =>
      add("transactions", { kind: "income", title: category, category, amount: amount * 100, date, payment_method: "UPI" }),
    bill: (amount, date, category = "Bills", frequency = "Monthly") =>
      add("recurring", {
        title: category, category, amount: amount * 100, frequency,
        next_due_date: date, due_day: Number(date.slice(8)), payment_method: "UPI"
      }),
    goal: (target, saved, plan, period = "month") =>
      add("goals", {
        title: "Goal", category: "Other", target: target * 100, saved: saved * 100,
        plan: plan ? plan * 100 : null, plan_period: period
      }),
    home: async () => buildHome(await users.update(db, person.id, {}), TODAY)
  };
};

describe("Safe to spend", () => {
  test("is money in, less spending, bills to come and what goals keep", async () => {
    const me = await setUp({ income: 60000 });
    await me.spend(20000);
    await me.spend(999, "2027-02-10");
    await me.bill(5000, "2027-03-25");
    await me.bill(700, "2027-04-02");
    await me.goal(30000, 12000, 3000);

    const home = await me.home();
    expect(home.safe).toMatchObject({ salary: 60000, spent: 20000, billsToCome: 5000, kept: 3000, total: 32000 });
    /* 15 to 31 March is 17 days: 1882.35, shown as whole rupees. */
    expect(home.daysLeft).toBe(17);
    expect(home.safe.perDay).toBe(1882);
    expect(home.bills.map((bill) => bill.date)).toEqual(["2027-03-25", "2027-04-02", "2027-04-25", "2027-05-02"]);
  });

  test("a recorded salary replaces the usual one, and other money in is added", async () => {
    const me = await setUp({ income: 60000 });
    await me.receive(58000, "Salary");
    await me.receive(1500, "Gift");

    expect((await me.home()).safe).toMatchObject({
      salary: 58000, salaryRecorded: true, otherIncome: 1500, total: 59500
    });
  });

  test("a weekly bill counts every time it is still due this month", async () => {
    const me = await setUp({ income: 10000 });
    await me.bill(100, "2027-03-16", "Bills", "Weekly");
    /* 16, 23 and 30 March. */
    expect((await me.home()).safe.billsToCome).toBe(300);
  });

  test("money put into a goal this month is part of the plan, not on top of it", async () => {
    const me = await setUp({ income: 10000 });
    const [{ id }] = await me.goal(30000, 2000, 3000);
    const deposit = (amount) =>
      db.query("insert into goal_deposits (goal_id, user_id, amount, date) values ($1, $2, $3, $4)", [id, me.id, amount * 100, TODAY]);

    await deposit(1000);
    expect((await me.home()).safe.kept).toBe(3000);
    await deposit(2500);
    expect((await me.home()).safe.kept).toBe(3500);
  });

  test("a goal keeps no more than it still needs", async () => {
    const me = await setUp({ income: 10000 });
    await me.goal(1000, 800, 5000);
    expect((await me.home()).safe.kept).toBe(200);
  });

  test("can go below zero, but a day never does", async () => {
    const me = await setUp({ income: 100 });
    await me.spend(500);
    expect((await me.home()).safe).toMatchObject({ total: -400, perDay: 0 });
  });

  test("compares with the same days of last month", async () => {
    const me = await setUp({ income: 10000 });
    await me.spend(300);
    await me.spend(100, "2027-02-15");
    await me.spend(5000, "2027-02-16");

    const { changes } = await me.home();
    expect(changes).toMatchObject({ hasHistory: true, from: "2027-02-01", to: "2027-02-15" });
    expect(changes.items).toEqual([{ category: "Food", now: 300, before: 100 }]);
  });
});

describe("A teen's home", () => {
  const teen = { birthday: "2013-01-10" };

  test("can spend is what they have, less goals and bills before the next pocket money", async () => {
    const me = await setUp(teen);
    await me.receive(2500, "Pocket money", "2027-02-01");
    await me.spend(350);
    await me.goal(3000, 1800, 200, "week");
    await me.bill(500, "2027-03-21", "Pocket money", "Weekly");
    await me.bill(50, "2027-03-18");
    await me.bill(40, "2027-03-22");

    const home = await me.home();
    expect(home).toMatchObject({ type: "teen", have: 2150, kept: 1800, billsToCome: 50, canSpend: 300, until: "2027-03-21" });
    expect(home.nextMoney).toMatchObject({ amount: 500, date: "2027-03-21" });
    expect(home.safe).toBeUndefined();
  });

  test("works with nothing recorded yet", async () => {
    const me = await setUp(teen);
    expect(await me.home()).toMatchObject({ have: 0, canSpend: 0, until: "2027-04-01", nextMoney: null, goals: [] });
  });
});

test("regular income is recorded as money in on its day", async () => {
  const me = await setUp();
  await me.bill(500, addDays(TODAY, -1), "Pocket money", "Weekly");
  await me.home();

  const rows = await db.query("select kind, category, amount from transactions where user_id = $1", [me.id]);
  expect(rows).toEqual([{ kind: "income", category: "Pocket money", amount: 50000 }]);
});

test("the start of the month has no gap at a year end", () => {
  expect(startOfMonth("2027-01-15", -1)).toBe("2026-12-01");
});
