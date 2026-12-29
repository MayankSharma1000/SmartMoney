const { app, request, cookieOf, createUser } = require("./helpers");
const db = require("../db");
const demo = require("../services/demoService");
const { alerts } = require("../services/alertService");
const { forecast } = require("../services/forecastService");
const { buildHome } = require("../services/homeService");

const start = async (as) => {
  const response = await request(app).post("/api/auth/demo").send({ as }).expect(201);
  const cookie = cookieOf(response);
  return {
    user: response.body.user,
    api: (method, url) => request(app)[method](url).set("Cookie", cookie)
  };
};

describe("Demo accounts", () => {
  test.each([["teen"], ["adult"]])("the %s demo opens in one step with records in it", async (as) => {
    const { user, api } = await start(as);
    expect(user).toMatchObject({ isDemo: true, accountType: as, onboardingCompleted: true });

    const { body } = await api("get", "/api/home").expect(200);
    expect(body.data.type).toBe(as);
    expect(body.data.goals.length).toBeGreaterThan(0);
    expect((await api("get", "/api/transactions")).body.data.count).toBeGreaterThan(5);
  });

  /* First, middle and last days of months, and a leap day. */
  test.each([["2027-01-01"], ["2027-02-28"], ["2027-03-15"], ["2027-12-31"], ["2028-02-29"]])(
    "both demos look sensible on %s",
    async (today) => {
      const adult = await demo.open("adult", today);
      const teen = await demo.open("teen", today);
      const home = await buildHome(adult.user, today);

      expect(home.safe.total).toBeGreaterThan(5000);
      expect(home.changes.hasHistory).toBe(true);
      expect(home.bills.length).toBeGreaterThan(0);
      expect(await buildHome(teen.user, today)).toMatchObject({ have: 2150, kept: 1800, canSpend: 350 });

      /* Both have something to look at, and enough history to look ahead. */
      expect((await alerts(adult.user.id, today)).map(({ kind }) => kind)).toEqual(["double", "regular"]);
      expect((await alerts(teen.user.id, today)).map(({ kind }) => kind)).toEqual(["double"]);
      expect(await forecast(adult.user, today)).toMatchObject({ low: expect.any(Number) });
      expect(await forecast(teen.user, today)).toMatchObject({ low: expect.any(Number) });

      const [{ late }] = await db.query("select count(*)::int as late from transactions where date > $1", [today]);
      expect(late).toBe(0);
    }
  );

  test("every visitor gets their own copy", async () => {
    const [one, two] = [await start("adult"), await start("adult")];
    const before = (await two.api("get", "/api/transactions")).body.data.count;

    const { id } = (await one.api("get", "/api/transactions")).body.data.transactions[0];
    await two.api("delete", `/api/transactions/${id}`).expect(404);
    await one.api("delete", `/api/transactions/${id}`).expect(200);
    expect((await two.api("get", "/api/transactions")).body.data.count).toBe(before);
  });

  test("an old copy stops working at once and is then deleted; real accounts stay", async () => {
    const real = await createUser();
    const old = await start("teen");
    await db.query("update users set demo_until = now() - interval '1 minute' where demo_until is not null");

    await old.api("get", "/api/home").expect(401);
    await start("adult");
    const left = await db.query("select id from users");
    expect(left).toHaveLength(2);
    expect(left.map((row) => row.id)).toContain(real.id);
  });

  test("a demo cannot be logged in to with a password or take an email address", async () => {
    const { user, api } = await start("adult");
    await request(app).post("/api/auth/login").send({ email: user.email, password: "demo" }).expect(401);
    await api("patch", "/api/auth/profile").send({ email: "someone@example.com" }).expect(403);
  });

  test("only the two demos exist", () =>
    request(app).post("/api/auth/demo").send({ as: "admin" }).expect(400));
});
