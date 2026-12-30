const { app, createUser, day, request } = require("./helpers");
const { Budget, Expense, Investment, Savings, updateUser } = require("./records");
const { MONTHS } = require("../../shared/options.js");

const URL = "/api/dashboard/summary";
const summary = async ({ api }) => (await api("get", URL).set("X-Timezone", "UTC").expect(200)).body.data;

const today = new Date();
const lastMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 15));
const spend = (user, amount, category = "Food", date = today) => ({ user, title: "Purchase", amount, category, date });

const EMPTY = {
  monthlyBudget: 0, totalExpenses: 0, savingsRate: null, healthScore: null,
  totalSavings: 0, currentInvestmentValue: 0, investmentProfit: 0, categories: []
};

describe("Report summary", () => {
  test("needs a login, and is empty for a new account", async () => {
    await request(app).get(URL).expect(401);
    expect(await summary(await createUser())).toEqual(EMPTY);
  });

  test("adds up this month's spending, goals, investments and budget", async () => {
    const me = await createUser();
    await updateUser(me.id, { monthlyIncome: 50000 });
    await Expense.create([spend(me.id, 1500), spend(me.id, 500, "Transport"), spend(me.id, 9000, "Shopping", lastMonth)]);
    await Savings.create([
      { user: me.id, title: "Emergency Fund", targetAmount: 10000, currentAmount: 4000 },
      { user: me.id, title: "Travel Fund", targetAmount: 20000, currentAmount: 6000 }
    ]);
    await Investment.create([
      { user: me.id, name: "Index Fund", type: "Mutual Fund", investedAmount: 10000, currentValue: 12000 },
      { user: me.id, name: "Gold Holding", type: "Gold", investedAmount: 5000, currentValue: 4500 }
    ]);
    const [year, month] = day(0).split("-").map(Number);
    await Budget.create({ user: me.id, monthlyBudget: 25000, month: MONTHS[month - 1], year });

    const data = await summary(me);
    expect(data).toMatchObject({
      monthlyBudget: 25000, totalExpenses: 2000, savingsRate: 82,
      totalSavings: 10000, currentInvestmentValue: 16500, investmentProfit: 1500
    });
    expect(data.categories).toHaveLength(2);
    expect(data.categories).toEqual(
      expect.arrayContaining([{ category: "Food", amount: 1500 }, { category: "Transport", amount: 500 }])
    );
  });

  test("never includes another person's money", async () => {
    const [me, other] = [await createUser(), await createUser()];
    await Expense.create(spend(other.id, 9999));
    await Savings.create({ user: other.id, title: "Trip", targetAmount: 50000, currentAmount: 40000 });
    await Investment.create({ user: other.id, name: "Shares", type: "Stock", investedAmount: 30000, currentValue: 35000 });
    expect(await summary(me)).toEqual(EMPTY);
  });
});

describe("Health score", () => {
  const healthScore = require("../utils/healthScore");
  const base = { income: 1000, spending: 500, investments: 0, budget: 0 };

  test.each([
    ["half of income spent", {}, 70],
    ["with investments and a kept budget", { investments: 200, budget: 500 }, 100],
    ["20% over budget", { budget: 500, spending: 600 }, 68],
    ["everything spent", { spending: 1000 }, 0],
    ["no income", { income: 0 }, null],
    ["nothing to judge spending by", { spending: null }, null]
  ])("%s", (_, changes, score) => {
    expect(healthScore({ ...base, ...changes })).toBe(score);
  });
});
