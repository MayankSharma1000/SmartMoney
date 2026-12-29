const { app, createUser, day, request } = require("./helpers");

const signUp = async (details) => {
  const { api } = await createUser(details);
  return async (method, url, body, status = 200) => (await api(method, url).send(body).expect(status)).body;
};

describe("Lessons", () => {
  test("a finished lesson is remembered with its best score", async () => {
    const send = await signUp();
    await send("put", "/api/learn/rainy-day", { score: 3, total: 4 });
    await send("put", "/api/learn/rainy-day", { score: 1, total: 4 });
    expect((await send("get", "/api/learn")).data.done).toEqual([{ lesson: "rainy-day", score: 3, total: 4 }]);
    expect((await (await signUp())("get", "/api/learn")).data.done).toEqual([]);
  });

  test("unknown lessons, teen lessons and impossible scores are refused", async () => {
    const send = await signUp();
    await send("put", "/api/learn/nothing", { score: 1, total: 4 }, 404);
    await send("put", "/api/learn/safe-upi", { score: 1, total: 4 }, 404);
    await send("put", "/api/learn/rainy-day", { score: 5, total: 4 }, 400);
    await send("put", "/api/learn/rainy-day", {}, 400);
  });
});

describe("Income plan", () => {
  test("splits this month's income and compares it with what happened", async () => {
    const send = await signUp();
    const add = (title, category, amount, date) => send("post", "/api/transactions", { title, category, amount, date }, 201);
    await send("patch", "/api/auth/profile", { monthlyIncome: 40000 });
    await add("Rent", "Bills", 9000);
    await add("Shoes", "Shopping", 2000);

    const { data } = await send("get", "/api/money-plan");
    expect(data.income).toBe(40000);
    expect(data.rows).toEqual([
      { name: "needs", percent: 50, planned: 20000, used: 9000 },
      { name: "wants", percent: 30, planned: 12000, used: 2000 },
      { name: "savings", percent: 20, planned: 8000, used: 0 }
    ]);
    expect(data.emergency.months).toBeNull();
    expect(data.done).toEqual({ emergency: false, debt: true, cover: false });
  });

  test("the emergency fund is measured in months of needs", async () => {
    const send = await signUp();
    /* 10,000 of needs last month; wants do not count. */
    const [year, month] = day(0).split("-").map(Number);
    const lastMonth = new Date(Date.UTC(year, month - 2, 10)).toISOString().slice(0, 10);
    for (const [category, amount] of [["Bills", 7000], ["Food", 3000], ["Shopping", 5000]]) {
      await send("post", "/api/transactions", { title: "Past", category, amount, date: lastMonth }, 201);
    }
    const goal = { title: "Rainy day", targetAmount: 50000, currentAmount: 25000, category: "Emergency Fund" };
    const { id } = (await send("post", "/api/savings", goal, 201)).data;

    expect((await send("get", "/api/money-plan")).data).toMatchObject({
      emergency: { saved: 25000, needsAMonth: 10000, target: 30000, months: 2.5 }, done: { emergency: false }
    });
    await send("put", `/api/savings/${id}`, { currentAmount: 30000 });
    expect((await send("get", "/api/money-plan")).data.done.emergency).toBe(true);
  });

  test("costly debt and cover change the steps, and the split is kept", async () => {
    const send = await signUp();
    await send("post", "/api/debts", { name: "Card", type: "Credit card", balance: 5000 }, 201);
    await send("post", "/api/debts", { name: "Home", type: "Home loan", balance: 900000 }, 201);

    await send("put", "/api/money-plan", { needs: 60, wants: 20, savings: 20 });
    const { data } = await send("put", "/api/money-plan", { healthCover: true, lifeCover: true });
    expect(data).toMatchObject({ costlyDebt: 5000, plan: { needs: 60 }, done: { debt: false, cover: true } });

    await send("put", "/api/money-plan", { needs: 60, wants: 60, savings: 20 }, 400);
    await send("put", "/api/money-plan", { needs: 60 }, 400);
  });

  test("teens learn, but have no income plan", async () => {
    const open = await request(app).post("/api/auth/demo").send({ as: "teen" }).expect(201);
    const cookie = open.headers["set-cookie"];
    await request(app).get("/api/money-plan").set("Cookie", cookie).expect(403);
    const { body } = await request(app).get("/api/learn").set("Cookie", cookie).expect(200);
    expect(body.data.done).toHaveLength(1);
    await request(app).get("/api/learn").expect(401);
  });
});
