const db = require("../db");
const { app, request, createUser, day, PASSWORD, ADULT_BIRTHDAY } = require("./helpers");

describe("Bad input gets a clear 400, never a 500", () => {
  test.each([
    ["an id that is not an id", "put", "/api/transactions/not-an-id", { title: "Lunch" }],
    ["an unknown category", "post", "/api/transactions", { title: "Lunch", category: "Nope", amount: 5 }],
    ["a one-letter title", "post", "/api/savings", { title: "x", targetAmount: 5 }],
    ["an object as a title", "post", "/api/transactions", { title: { a: 1 }, category: "Food", amount: 5 }],
    ["a day that does not exist", "post", "/api/transactions", { title: "Lunch", category: "Food", amount: 5, date: "2026-02-30" }],
    ["an amount too big to be exact", "post", "/api/transactions", { title: "Lunch", category: "Food", amount: 1e15 }],
    ["a zero byte", "post", "/api/transactions", { title: "Lunch\u0000", category: "Food", amount: 5 }],
    ["a list instead of a record", "post", "/api/transactions", []]
  ])("%s", async (_, method, url, payload) => {
    const { api } = await createUser();
    const { body } = await api(method, url).send(payload).expect(400);

    expect(body.success).toBe(false);
    expect(body.message).not.toMatch(/undefined|expected|received|syntax|constraint/i);
  });

  test("a login whose email is an object", async () => {
    await request(app)
      .post("/api/auth/login")
      .send({ email: { $gt: "" }, password: "x" })
      .expect(400);
  });

  test("a registration without a name", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "noname@example.com", password: PASSWORD, dateOfBirth: ADULT_BIRTHDAY })
      .expect(400);
  });

  test("broken JSON", async () => {
    const { body } = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{oops")
      .expect(400);

    expect(body.message).toBe("The request could not be read.");
  });

  test("unexpected failures do not reveal internal details", async () => {
    const { api } = await createUser();

    await db.exec("alter table feedback rename to secret_table_name");
    const { body } = await api("get", "/api/feedback");
    await db.exec("alter table secret_table_name rename to feedback");

    expect(body).toEqual({ success: false, message: "Something went wrong. Please try again." });
  });
});

describe("Text is only ever text", () => {
  test("quotes and SQL in a title or a search are stored and matched as typed", async () => {
    const { api } = await createUser();
    const title = "x'); drop table users; --";
    await api("post", "/api/transactions").send({ title, category: "Food", amount: 5 }).expect(201);

    const { body } = await api("get", "/api/transactions").query({ search: title }).expect(200);
    expect(body.data.transactions[0].title).toBe(title);
  });
});

describe("Other websites", () => {
  const from = (origin) =>
    request(app).get("/api/auth/me").set("Host", "smartmoney.example").set("Origin", origin);

  test("cannot call the API, but the app's own address can", async () => {
    await from("https://evil.example").expect(403);
    await from("null").expect(403);
    await from("https://smartmoney.example").expect(200);
    await from("http://localhost:5173").expect(200);
  });

  test("cannot send a plain form", async () => {
    await request(app)
      .post("/api/auth/login")
      .type("form")
      .send({ email: "a@example.com", password: PASSWORD })
      .expect(400);
  });
});

test("deleting an account removes everything that belongs to it, and nothing else", async () => {
  const leaver = await createUser();
  const stayer = await createUser();

  for (const { api } of [leaver, stayer]) {
    const send = (url, body) => api("post", url).send(body).expect((r) => expect(r.status).toBeLessThan(300));
    await send("/api/feedback", { message: "Nice app" });
    await send("/api/transactions", { title: "Lunch", category: "Food", amount: 5 });
    await send("/api/savings", { title: "Bike", targetAmount: 100 });
    await send("/api/budget", { monthlyBudget: 100 });
    await send("/api/recurring-expenses", { title: "Rent", amount: 100, nextDueDate: day(-3) });
    await send("/api/investments", { name: "Fund", type: "ETF", investedAmount: 10, currentValue: 11 });
  }

  await leaver.api("delete", "/api/auth/account")
    .send({ password: "Wrong1234", confirmation: "DELETE" })
    .expect(400);
  await leaver.api("delete", "/api/auth/account")
    .send({ password: PASSWORD, confirmation: "DELETE" })
    .expect(200);

  for (const table of ["sessions", "transactions", "goals", "budgets", "recurring", "holdings", "feedback"]) {
    const owners = await db.query(`select distinct user_id from ${table}`);
    expect(owners, table).toEqual([{ user_id: stayer.id }]);
  }
});

describe("Login limiter", () => {
  beforeAll(() => { process.env.TEST_RATE_LIMIT = "on"; });
  afterAll(() => { delete process.env.TEST_RATE_LIMIT; });

  test("blocks repeated wrong passwords but not ordinary profile edits", async () => {
    const { api, email } = await createUser();

    for (let i = 0; i < 12; i += 1) {
      await api("patch", "/api/auth/profile").send({ name: `Name ${i}` }).expect(200);
    }

    const attempt = () =>
      request(app).post("/api/auth/login").send({ email, password: "Wrong1234" });

    for (let i = 0; i < 10; i += 1) {
      await attempt().expect(401);
    }
    await attempt().expect(429);

    /* The count is in the database, where every copy of the live server sees it. */
    expect(await db.query("select max(hits) as most from attempts")).toEqual([{ most: 11 }]);
  });

  test("a right password does not use up a try", async () => {
    const { email } = await createUser();
    const login = () => request(app).post("/api/auth/login").send({ email, password: PASSWORD });

    for (let i = 0; i < 12; i += 1) await login().expect(200);
  });
});
