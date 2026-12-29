const Feedback = require("../models/Feedback");
const User = require("../models/User");
const { app, request, createUser, PASSWORD } = require("./helpers");

const NEW_PASSWORD = "Different456!";

describe("Bad input gets a clear 400, never a 500", () => {
  test.each([
    ["an id that is not an id", "put", "/api/expenses/not-an-id", { title: "Lunch" }],
    ["an unknown category", "post", "/api/expenses", { title: "Lunch", category: "Nope", amount: 5 }],
    ["a one-letter title", "post", "/api/savings", { title: "x", targetAmount: 5 }],
    ["an object as a title", "post", "/api/expenses", { title: { a: 1 }, category: "Food", amount: 5 }]
  ])("%s", async (_, method, url, payload) => {
    const { api } = await createUser();
    const { body } = await api(method, url).send(payload).expect(400);

    expect(body.success).toBe(false);
    expect(body.message).not.toMatch(/Cast|validation failed|`|ObjectId/);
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
      .send({ email: "noname@example.com", password: PASSWORD })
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
    const spy = jest
      .spyOn(Feedback, "find")
      .mockImplementation(() => {
        throw new Error("mongodb://secret-host refused");
      });

    const { body } = await api("get", "/api/feedback").expect(500);
    spy.mockRestore();

    expect(JSON.stringify(body)).not.toContain("secret-host");
  });
});

describe("Password change", () => {
  test("ends every older login and keeps this one going", async () => {
    const { api } = await createUser();

    const { body } = await api("patch", "/api/auth/password")
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
      .expect(200);

    await api("get", "/api/budget").expect(401);
    await api("get", "/api/budget", body.token).expect(200);
  });

  test("a wrong current password is not reported as being logged out", async () => {
    const { api } = await createUser();
    await api("patch", "/api/auth/password")
      .send({ currentPassword: "Wrong1234", newPassword: NEW_PASSWORD })
      .expect(400);
  });
});

test("deleting an account removes everything, including feedback", async () => {
  const { api } = await createUser();
  await api("post", "/api/feedback").send({ message: "Nice app" }).expect(201);
  await api("delete", "/api/auth/account")
    .send({ password: PASSWORD, confirmation: "DELETE" })
    .expect(200);

  expect(await Feedback.countDocuments()).toBe(0);
  expect(await User.countDocuments()).toBe(0);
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
  });
});
