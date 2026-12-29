const { createUser, day } = require("./helpers");
const db = require("../db");

const signUp = async () => {
  const { api, id } = await createUser();
  const send = async (method, url, body, status = 200) =>
    (await api(method, url).send(body).expect(status)).body;
  const add = async (title, category, amount) =>
    (await send("post", "/api/transactions", { title, category, amount }, 201)).data;
  return { api, id, send, add };
};

describe("Activity", () => {
  test("money in and money out share one list with separate totals", async () => {
    const { add, send } = await signUp();
    await add("Lunch", "Food", 200);
    expect(await add("From Nani", "Gift", 500)).toMatchObject({ kind: "income" });

    const all = (await send("get", "/api/transactions")).data;
    expect(all).toMatchObject({ count: 2, totals: { amount: 200, received: 500, highest: 200 } });
    expect((await send("get", "/api/transactions?kind=income")).data.count).toBe(1);
    expect((await send("get", "/api/transactions?search=gift")).data.count).toBe(1);
  });

  test("changing the category moves a record between money in and money out", async () => {
    const { add, send } = await signUp();
    const { id } = await add("Amazon", "Shopping", 300);
    expect((await send("put", `/api/transactions/${id}`, { category: "Refund" })).data.kind).toBe("income");
  });

  test("many categories change together, and back again", async () => {
    const { add, send } = await signUp();
    const [a, b] = [await add("Uber", "Other", 100), await add("Ola", "Food", 150)];
    const change = (changes) => send("patch", "/api/transactions/categories", { changes });

    await change([{ id: a.id, category: "Transport" }, { id: b.id, category: "Transport" }]);
    expect((await send("get", "/api/transactions?category=Transport")).data.count).toBe(2);
    await change([{ id: a.id, category: a.category }, { id: b.id, category: b.category }]);
    expect((await send("get", "/api/transactions?category=Food")).data.count).toBe(1);
  });

  test("a bulk change with someone else's record changes nothing", async () => {
    const [me, other] = [await signUp(), await signUp()];
    const mine = await me.add("Uber", "Other", 100);
    const theirs = await other.add("Ola", "Food", 150);

    await me.send("patch", "/api/transactions/categories",
      { changes: [mine, theirs].map(({ id }) => ({ id, category: "Transport" })) }, 404);
    expect((await me.send("get", "/api/transactions")).data.transactions[0].category).toBe("Other");
    expect((await other.send("get", "/api/transactions")).data.transactions[0].category).toBe("Food");
  });
});

describe("Plan", () => {
  test("a goal keeps its weekly plan, and each change to its savings is noted", async () => {
    const { send } = await signUp();
    const goal = (await send("post", "/api/savings",
      { title: "Bicycle", targetAmount: 8000, category: "Other", plan: 200, planPeriod: "week" }, 201)).data;
    expect(goal).toMatchObject({ plan: 200, planPeriod: "week" });

    await send("put", `/api/savings/${goal.id}`, { currentAmount: 500 });
    await send("put", `/api/savings/${goal.id}`, { currentAmount: 300 });
    await send("put", `/api/savings/${goal.id}`, { plan: null });
    const rows = await db.query("select amount from goal_deposits order by id");
    expect(rows.map((row) => row.amount)).toEqual([50000, -20000]);
  });

  test("a bill can be edited, but only by its owner", async () => {
    const [me, other] = [await signUp(), await signUp()];
    const bill = { title: "Rent", amount: 9000, category: "Rent", nextDueDate: day(10) };
    const { id } = (await me.send("post", "/api/recurring-expenses", bill, 201)).data;

    await other.send("put", `/api/recurring-expenses/${id}`, bill, 404);
    const { data } = await me.send("put", `/api/recurring-expenses/${id}`, { ...bill, amount: 9500, nextDueDate: day(12) });
    expect(data).toMatchObject({ amount: 9500, nextDueDate: day(12) });
  });
});

describe("Wealth", () => {
  test("net worth is what you own, including goals, less what you owe", async () => {
    const { send } = await signUp();
    await send("post", "/api/investments", { name: "Fund", type: "Mutual Fund", investedAmount: 1000, currentValue: 1200 }, 201);
    await send("post", "/api/savings", { title: "Trip", targetAmount: 900, currentAmount: 300, category: "Travel" }, 201);
    const debt = (await send("post", "/api/debts", { name: "Card", type: "Credit card", balance: 2000 }, 201)).data;

    const wealth = (await send("get", "/api/wealth")).data;
    expect(wealth).toMatchObject({ netWorth: -500, totalOwned: 1500, totalOwed: 2000, inGoals: 300 });
    expect(wealth.history).toHaveLength(1);

    await send("put", `/api/debts/${debt.id}`, { balance: 500 });
    const later = (await send("get", "/api/wealth")).data;
    expect(later.history).toEqual([expect.objectContaining({ netWorth: 1000 })]);
  });

  test("a debt belongs to one person", async () => {
    const [me, other] = [await signUp(), await signUp()];
    const { id } = (await me.send("post", "/api/debts", { name: "Card", type: "Credit card", balance: 20 }, 201)).data;
    await other.send("put", `/api/debts/${id}`, { balance: 1 }, 404);
    await other.send("delete", `/api/debts/${id}`, undefined, 404);
    await me.send("delete", `/api/debts/${id}`, undefined, 200);
  });

  test("the new pages need a login", async () => {
    const { app, request } = require("./helpers");
    for (const url of ["/api/home", "/api/wealth", "/api/debts"]) await request(app).get(url).expect(401);
  });
});
