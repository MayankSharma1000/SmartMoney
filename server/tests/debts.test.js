const crypto = require("node:crypto");

const db = require("../db");
const { createUser, day } = require("./helpers");

const signUp = async () => {
  const { api, id } = await createUser();
  const send = async (method, url, body, status = 200) => (await api(method, url).send(body).expect(status)).body;
  return { id, send };
};

const CARD = { name: "Card", type: "Credit card", balance: 1000, rate: 42, payment: 100 };

describe("Clearing debts", () => {
  test("interest and the least to pay are kept, and may be unknown", async () => {
    const { send } = await signUp();
    const card = (await send("post", "/api/debts", CARD, 201)).data;
    expect(card).toMatchObject(CARD);
    const loan = (await send("post", "/api/debts", { name: "Loan", type: "Home loan", balance: 500, rate: "", payment: "" }, 201)).data;
    expect(loan).toMatchObject({ rate: null, payment: null });

    expect((await send("put", `/api/debts/${loan.id}`, { rate: "8.25" })).data).toMatchObject({ rate: 8.25, balance: 500 });
    expect((await send("put", `/api/debts/${card.id}`, { payment: "" })).data).toMatchObject({ rate: 42, payment: null });
    await send("post", "/api/debts", { ...CARD, rate: -1 }, 400);
    await send("post", "/api/debts", { ...CARD, rate: 501 }, 400);
    await send("post", "/api/debts", { ...CARD, payment: 0 }, 400);
  });

  test("a payment lowers the debt, and the last one clears it", async () => {
    const { send } = await signUp();
    const { id } = (await send("post", "/api/debts", CARD, 201)).data;

    expect((await send("post", `/api/debts/${id}/payments`, { amount: 400.5, addRecord: true })).data).toEqual({ left: 599.5 });
    const { transactions } = (await send("get", "/api/transactions?page=1&limit=10")).data;
    expect(transactions).toEqual([expect.objectContaining({ title: "Paid Card", amount: 400.5, category: "Bills", kind: "expense" })]);

    await send("post", `/api/debts/${id}/payments`, { amount: 600 }, 400);
    expect((await send("post", `/api/debts/${id}/payments`, { amount: 599.5 })).data).toEqual({ left: 0 });
    expect((await send("get", "/api/debts/plan")).data.debts).toEqual([]);
    expect((await send("get", "/api/transactions?page=1&limit=10")).data.count).toBe(1);
  });

  test("the plan is remembered, and shows usual spending on wants only", async () => {
    const { send } = await signUp();
    const [year, month] = day(0).split("-").map(Number);
    const past = (back) => new Date(Date.UTC(year, month - 1 - back, 10)).toISOString().slice(0, 10);
    for (const [category, amount, back] of [["Shopping", 3000, 1], ["Shopping", 1000, 2], ["Food", 9000, 1], ["Travel", 90, 1]]) {
      await send("post", "/api/transactions", { title: "Past", category, amount, date: past(back) }, 201);
    }
    const before = (await send("get", "/api/debts/plan")).data;
    expect(before.plan).toBeNull();
    expect(before.wants).toEqual([{ category: "Shopping", amount: 2000 }]);

    const saved = (await send("put", "/api/debts/plan", { monthly: 5000, first: "smallest" })).data;
    expect(saved.plan).toEqual({ monthly: 5000, first: "smallest" });
    await send("put", "/api/debts/plan", { monthly: 0, first: "smallest" }, 400);
    await send("put", "/api/debts/plan", { monthly: 10, first: "luck" }, 400);
  });

  test("it belongs to one person, and only to adults", async () => {
    const [me, other] = [await signUp(), await signUp()];
    const { id } = (await me.send("post", "/api/debts", CARD, 201)).data;
    await other.send("post", `/api/debts/${id}/payments`, { amount: 1 }, 404);

    await db.query("update users set date_of_birth = $2 where id = $1", [me.id, day(-14 * 366)]);
    await me.send("get", "/api/debts/plan", undefined, 403);
    await me.send("put", "/api/debts/plan", { monthly: 10, first: "interest" }, 403);
    await me.send("post", "/api/debts", CARD, 403);
    await me.send("post", `/api/debts/${id}/payments`, { amount: 1 }, 403);
  });
});

describe("Sending a record again", () => {
  const record = { title: "Samosa", category: "Food", amount: 60 };

  test("the same id adds it once", async () => {
    const { send } = await signUp();
    const id = crypto.randomUUID();
    const first = (await send("post", "/api/transactions", { ...record, id }, 201)).data;
    const second = (await send("post", "/api/transactions", { ...record, id }, 201)).data;
    expect(second).toEqual(first);
    expect(first.id).toBe(id);
    expect((await send("get", "/api/transactions?page=1&limit=10")).data.count).toBe(1);
  });

  test("another person's id shows nothing of theirs", async () => {
    const [me, other] = [await signUp(), await signUp()];
    const id = crypto.randomUUID();
    await me.send("post", "/api/transactions", { ...record, id }, 201);
    const answer = await other.send("post", "/api/transactions", { ...record, id }, 409);
    expect(JSON.stringify(answer)).not.toContain("Samosa");
    await me.send("post", "/api/transactions", { ...record, id: "1" }, 400);
  });
});

describe("Quick questions", () => {
  test("an answered question is remembered until someone starts again", async () => {
    const [me, other] = [await signUp(), await signUp()];
    await me.send("put", "/api/learn/quick/job-fee", { correct: true });
    await me.send("put", "/api/learn/quick/job-fee", { correct: false });
    await me.send("put", "/api/learn/quick/nothing", { correct: true }, 404);
    await me.send("put", "/api/learn/quick/won-500", { correct: true }, 404);

    expect((await me.send("get", "/api/learn")).data.quick).toEqual(["job-fee"]);
    expect((await other.send("get", "/api/learn")).data.quick).toEqual([]);
    await me.send("delete", "/api/learn/quick");
    expect((await me.send("get", "/api/learn")).data.quick).toEqual([]);
  });
});
