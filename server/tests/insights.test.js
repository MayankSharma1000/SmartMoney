const { createUser, day, app, request } = require("./helpers");
const { Expense, updateUser } = require("./records");
const { alerts, subscriptions } = require("../services/alertService");
const { forecast } = require("../services/forecastService");
const { ask } = require("../services/askService");

const TODAY = "2027-03-18";
const paid = (user, title, amount, dates, category = "Entertainment") =>
  Expense.create(dates.map((date) => ({ user: user.id, title, amount, category, date })));
const kinds = async (user) => (await alerts(user.id, TODAY)).map(({ kind }) => kind);

describe("Categories learned from corrections", () => {
  test("a correction is remembered, and undoing it forgets it", async () => {
    const { api } = await createUser();
    const add = async (title, category) =>
      (await api("post", "/api/transactions").send({ title, amount: 100, category, date: day(), paymentMethod: "UPI" }).expect(201)).body.data;
    const learned = async () => (await api("get", "/api/transactions/learned").expect(200)).body.data;

    const swiggy = await add("Swiggy", "Food");
    expect(await learned()).toEqual({});

    await api("put", `/api/transactions/${swiggy.id}`).send({ category: "Shopping" }).expect(200);
    expect(await learned()).toEqual({ swiggy: "Shopping" });
    await api("put", `/api/transactions/${swiggy.id}`).send({ category: "Food" }).expect(200);
    expect(await learned()).toEqual({});

    /* A name we do not know: the first choice is kept, and changing many at once counts too. */
    const miniso = await add("MINISO 4471", "Shopping");
    expect(await learned()).toEqual({ miniso: "Shopping" });
    await api("patch", "/api/transactions/categories").send({ changes: [{ id: miniso.id, category: "Education" }] }).expect(200);
    expect(await learned()).toEqual({ miniso: "Education" });
  });

  test("nobody sees what someone else taught it", async () => {
    const [one, two] = [await createUser(), await createUser()];
    await one.api("post", "/api/transactions").send({ title: "Zostel", amount: 100, category: "Travel", date: day(), paymentMethod: "UPI" });
    expect((await two.api("get", "/api/transactions/learned")).body.data).toEqual({});
  });
});

describe("Alerts", () => {
  test("a monthly payment that is not in the bills", async () => {
    const user = await createUser();
    await paid(user, "StreamBox", 199, ["2027-01-12", "2027-02-12", "2027-03-12"]);
    expect(await alerts(user.id, TODAY)).toMatchObject([{ kind: "regular", record: { amount: 199 }, nextDueDate: "2027-04-12" }]);
    expect(await subscriptions(user.id, TODAY)).toEqual([{ title: "StreamBox", amount: 19900 }]);
  });

  test("a price that went up", async () => {
    const user = await createUser();
    await paid(user, "Phone plan", 299, ["2026-12-10", "2027-01-10", "2027-02-10"], "Bills");
    await paid(user, "Phone plan", 349, ["2027-03-10"], "Bills");
    expect(await alerts(user.id, TODAY)).toMatchObject([{ kind: "rise", before: 299, record: { amount: 349 } }, { kind: "regular" }]);
  });

  test("a double payment, but not a fare paid every day", async () => {
    const user = await createUser();
    await paid(user, "Pizza House", 640, ["2027-03-15", "2027-03-15"], "Food");
    await paid(user, "Bus", 30, ["2027-03-12", "2027-03-13", "2027-03-14", "2027-03-15"], "Transport");
    expect(await kinds(user)).toEqual(["double"]);
  });

  test("an amount far above the usual one", async () => {
    const user = await createUser();
    await paid(user, "Electric", 1000, ["2026-11-02", "2026-12-09", "2027-01-20", "2027-02-25"], "Bills");
    await paid(user, "Electric", 2600, ["2027-03-15"], "Bills");
    expect(await alerts(user.id, TODAY)).toMatchObject([{ kind: "unusual", usual: 1000 }]);
  });

  test("ordinary shopping raises nothing", async () => {
    const user = await createUser();
    await paid(user, "Swiggy", 300, ["2027-01-03", "2027-01-19", "2027-02-02", "2027-03-01"], "Food");
    await paid(user, "Swiggy", 450, ["2027-02-22", "2027-03-14"], "Food");
    expect(await kinds(user)).toEqual([]);
  });

  test("marked as fine, it stays away for that person only, and can come back", async () => {
    const [one, two] = [await createUser(), await createUser()];
    for (const user of [one, two]) await paid(user, "Pizza", 640, [day(-1), day(-1)], "Food");
    const list = async ({ api }) => (await api("get", "/api/alerts").expect(200)).body.data;

    const [{ key }] = await list(one);
    await one.api("post", "/api/alerts/dismiss").send({ key }).expect(200);
    await one.api("post", "/api/alerts/dismiss").send({ key }).expect(200);
    expect(await list(one)).toEqual([]);
    expect(await list(two)).toHaveLength(1);

    await one.api("post", "/api/alerts/restore").send({ key }).expect(200);
    expect(await list(one)).toHaveLength(1);
  });
});

describe("Forecast", () => {
  test("the range is the least and the most spent in the same days of past months", async () => {
    const user = await createUser();
    await updateUser(user.id, { monthlyIncome: 50000 });
    await paid(user, "Food", 1000, ["2026-12-02", "2026-12-20"], "Food");
    await paid(user, "Food", 2000, ["2027-01-25"], "Food");
    await paid(user, "Food", 3000, ["2027-02-19"], "Food");

    /* 50,000, less 1,000 to 3,000 after the 18th. */
    expect(await forecast(user.user, TODAY)).toBeNull();
    const account = { ...user.user, monthlyIncome: 50000 * 100 };
    expect(await forecast(account, TODAY)).toMatchObject({ until: "2027-03-31", low: 47000, middle: 48000, high: 49000 });
  });

  test("says nothing without two full months", async () => {
    const user = await createUser();
    await paid(user, "Food", 1000, ["2027-02-02", "2027-03-02"], "Food");
    const account = { ...user.user, monthlyIncome: 50000 * 100 };
    expect(await forecast(account, TODAY)).toBeNull();
    expect(await ask(account, TODAY, "Can I afford 500?")).toMatchObject({ understood: false, reason: "history" });
  });
});

describe("Ask", () => {
  test("answers only from the person's own records", async () => {
    const [one, two] = [await createUser(), await createUser()];
    await paid(one, "Samosa", 60, [day()], "Food");
    const answerFor = async ({ api }) => (await api("post", "/api/ask").send({ question: "samosa today" }).expect(200)).body.data;

    expect(await answerFor(one)).toMatchObject({ understood: true, figure: 60, count: 1 });
    expect(await answerFor(two)).toMatchObject({ understood: false, words: ["samosa"] });
  });

  test("offers a close word instead of guessing", async () => {
    const user = await createUser();
    await paid(user, "Swiggy", 300, [TODAY], "Food");
    expect(await ask(user.user, TODAY, "swigy this month")).toMatchObject({ understood: false, suggestion: "swiggy" });
  });

  test("checks what it is sent, and who sends it", async () => {
    const { api } = await createUser();
    for (const question of [undefined, "", 5, "a".repeat(201)]) await api("post", "/api/ask").send({ question }).expect(400);
    await request(app).post("/api/ask").send({ question: "food" }).expect(401);
    await request(app).get("/api/alerts").expect(401);
  });

  test("a strange question is never an error", async () => {
    const { api } = await createUser();
    for (const question of ["%_'; drop table users; --", "@0 @1", "in the last 999 months", "99/99/9999", "((((", "₹₹", "रोटी last month", "top 0 expenses"]) {
      await api("post", "/api/ask").send({ question }).expect(200);
    }
  });
});
