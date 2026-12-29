const { ageOn, accountTypeOn } = require("../../shared/age.mjs");
const db = require("../db");
const { app, request, createUser, cookieOf, day, PASSWORD, ADULT_BIRTHDAY } = require("./helpers");
const { User } = require("./records");

const NEW_PASSWORD = "Different456!";

const validUser = {
  name: "Test User",
  email: "test@example.com",
  password: "Password123",
  dateOfBirth: ADULT_BIRTHDAY
};

const post = (path, body) => request(app).post(`/api/auth/${path}`).send(body);

/** The birthday of someone who turned `years` exactly `days` days ago. */
const birthday = (years, days = 0) => {
  const today = day(-days);
  return `${Number(today.slice(0, 4)) - years}${today.slice(4)}`;
};

describe("Creating an account", () => {
  test("creates the user, logs them in and gives a recovery code once", async () => {
    const response = await post("register", validUser).expect(201);

    expect(response.body.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      accountType: "adult",
      onboardingCompleted: false
    });
    expect(response.body.recoveryCode).toMatch(/^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/);

    const me = await request(app).get("/api/auth/me").set("Cookie", cookieOf(response)).expect(200);
    expect(me.body.user.email).toBe(validUser.email);
    expect(me.body.recoveryCode).toBeUndefined();
  });

  test("never sends or stores a password, recovery code or login that could be reused", async () => {
    const response = await post("register", validUser).expect(201);
    const stored = JSON.stringify([
      await db.query("select * from users"),
      await db.query("select * from sessions")
    ]);
    const token = cookieOf(response).split("=")[1];

    for (const secret of [validUser.password, response.body.recoveryCode, token]) {
      expect(stored).not.toContain(secret);
    }
    expect(JSON.stringify(response.body)).not.toMatch(/hash|password/i);
  });

  test("the login cookie cannot be read by scripts or sent from other sites", async () => {
    const response = await post("register", validUser).expect(201);
    expect(response.headers["set-cookie"][0]).toMatch(/HttpOnly/);
    expect(response.headers["set-cookie"][0]).toMatch(/SameSite=Lax/);
  });

  test("rejects an invalid email", async () => {
    const { body } = await post("register", { ...validUser, email: "invalid-email" }).expect(400);
    expect(body.message).toBe("Invalid email format");
  });

  test.each(["weak", `Aa1${"x".repeat(80)}`])("rejects the password %s", async (password) => {
    await post("register", { ...validUser, password }).expect(400);
  });

  test("rejects an email that is already used, whatever its letter case", async () => {
    await post("register", validUser).expect(201);
    const { body } = await post("register", { ...validUser, email: "TEST@example.com" }).expect(400);
    expect(body.message).toBe("User already exists");
  });

  test("two sign-ups at the same moment make one account", async () => {
    const statuses = (await Promise.all([1, 2, 3].map(() => post("register", validUser))))
      .map((response) => response.status)
      .sort();

    expect(statuses).toEqual([201, 400, 400]);
    expect(await User.count()).toBe(1);
  });
});

describe("Age", () => {
  test("is counted in whole years, changing on the birthday", () => {
    expect(ageOn("2008-12-29", "2026-12-28")).toBe(17);
    expect(ageOn("2008-12-29", "2026-12-29")).toBe(18);
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });

  test("a teen becomes an adult on their 18th birthday", () => {
    expect(accountTypeOn("2008-12-29", "2026-12-28")).toBe("teen");
    expect(accountTypeOn("2008-12-29", "2026-12-29")).toBe("adult");
    expect(accountTypeOn(null, "2026-12-29")).toBeNull();
  });

  test("someone turning 18 today can sign up", async () => {
    await post("register", { ...validUser, dateOfBirth: birthday(18) })
      .set("X-Timezone", "UTC")
      .expect(201);
  });

  test.each([
    ["17", birthday(18, -1), "PARENT_APPROVAL_NEEDED"],
    ["12", birthday(12), "PARENT_APPROVAL_NEEDED"],
    ["11", birthday(12, -1), "TOO_YOUNG"]
  ])("nothing is saved for someone aged %s", async (_, dateOfBirth, code) => {
    const { body, headers } = await post("register", { ...validUser, dateOfBirth })
      .set("X-Timezone", "UTC")
      .expect(403);

    expect(body.code).toBe(code);
    expect(headers["set-cookie"]).toBeUndefined();
    expect(await User.count()).toBe(0);
  });

  test("a teen account works once teen accounts are switched on", async () => {
    process.env.TEEN_ACCOUNTS = "on";
    try {
      const { body } = await post("register", { ...validUser, dateOfBirth: birthday(14) }).expect(201);
      expect(body.user.accountType).toBe("teen");
    } finally {
      delete process.env.TEEN_ACCOUNTS;
    }
  });

  test.each([undefined, "", "2001-02-30", "yesterday", day(5)])(
    "the date of birth %s is refused",
    async (dateOfBirth) => {
      await post("register", { ...validUser, dateOfBirth }).expect(400);
    }
  );

  test("an older account can add its date of birth, once", async () => {
    const { api, id } = await createUser();
    await db.query("update users set date_of_birth = null where id = $1", [id]);
    expect((await api("get", "/api/auth/me")).body.user.accountType).toBeNull();

    const add = (dateOfBirth) => api("patch", "/api/auth/date-of-birth").send({ dateOfBirth });

    await add(birthday(15)).expect(403);
    expect((await add(ADULT_BIRTHDAY).expect(200)).body.user.accountType).toBe("adult");
    await add("1980-01-01").expect(400);
  });
});

describe("Logging in and out", () => {
  test("logs in with the right password", async () => {
    await post("register", validUser).expect(201);
    const { body } = await post("login", validUser).expect(200);
    expect(body.user.email).toBe(validUser.email);
  });

  test("gives the same answer for a wrong password and an unknown email", async () => {
    await post("register", validUser).expect(201);

    const wrong = await post("login", { ...validUser, password: "WrongPassword123" }).expect(401);
    const unknown = await post("login", { ...validUser, email: "nobody@example.com" }).expect(401);

    expect(wrong.body.message).toBe("Invalid credentials");
    expect(unknown.body).toEqual(wrong.body);
  });

  test("logging out ends the login on the server, not just in the browser", async () => {
    const { api } = await createUser();
    await api("get", "/api/budget").expect(200);
    await api("post", "/api/auth/logout").expect(200);
    await api("get", "/api/budget").expect(401);
  });

  test("an expired login stops working", async () => {
    const { api } = await createUser();
    await db.query("update sessions set expires_at = now() - interval '1 second'");
    await api("get", "/api/budget").expect(401);
    expect((await api("get", "/api/auth/me").expect(200)).body.user).toBeNull();
  });

  test("nobody logged in is a normal answer, and a made-up login is ignored", async () => {
    expect((await request(app).get("/api/auth/me").expect(200)).body.user).toBeNull();
    await request(app).get("/api/budget").set("Cookie", "sm_session=made-up").expect(401);
  });
});

describe("Changing the password", () => {
  test("ends every other login and keeps this one going", async () => {
    const { api, email } = await createUser();
    const other = cookieOf(await post("login", { email, password: PASSWORD }).expect(200));

    const response = await api("patch", "/api/auth/password")
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
      .expect(200);

    await api("get", "/api/budget").expect(401);
    await api("get", "/api/budget", other).expect(401);
    await api("get", "/api/budget", cookieOf(response)).expect(200);

    await post("login", { email, password: PASSWORD }).expect(401);
    await post("login", { email, password: NEW_PASSWORD }).expect(200);
  });

  test.each([
    ["a wrong current password", "Wrong1234", NEW_PASSWORD],
    ["the same password again", PASSWORD, PASSWORD],
    ["a weak new password", PASSWORD, "weak"]
  ])("refuses %s without logging out", async (_, currentPassword, newPassword) => {
    const { api } = await createUser();
    await api("patch", "/api/auth/password").send({ currentPassword, newPassword }).expect(400);
    await api("get", "/api/budget").expect(200);
  });
});

describe("Forgotten password", () => {
  const recover = (email, recoveryCode, newPassword = NEW_PASSWORD) =>
    post("recover", { email, recoveryCode, newPassword });

  test("the recovery code sets a new password, ends old logins and gives a new code", async () => {
    const { api, email, recoveryCode } = await createUser();
    const response = await recover(email, recoveryCode).expect(200);

    expect(response.body.recoveryCode).not.toBe(recoveryCode);
    await api("get", "/api/budget").expect(401);
    await api("get", "/api/budget", cookieOf(response)).expect(200);
    await post("login", { email, password: NEW_PASSWORD }).expect(200);

    await recover(email, recoveryCode, "Another789!").expect(400);
    await recover(email, response.body.recoveryCode, "Another789!").expect(200);
  });

  test("the code can be typed in small letters, without dashes", async () => {
    const { email, recoveryCode } = await createUser();
    await recover(email, ` ${recoveryCode.toLowerCase().replaceAll("-", " ")} `).expect(200);
  });

  test("one code used twice at the same moment works once", async () => {
    const { email, recoveryCode } = await createUser();
    const statuses = (await Promise.all([1, 2].map(() => recover(email, recoveryCode))))
      .map((response) => response.status)
      .sort();
    expect(statuses).toEqual([200, 400]);
  });

  test("a wrong code, someone else's code or an account without one is refused", async () => {
    const first = await createUser();
    const second = await createUser();

    await recover(first.email, "AAAAA-AAAAA-AAAAA-AAAAA").expect(400);
    await recover(first.email, second.recoveryCode).expect(400);

    await db.query("update users set recovery_hash = null where id = $1", [first.id]);
    await recover(first.email, first.recoveryCode).expect(400);
    await post("login", { email: first.email, password: PASSWORD }).expect(200);
  });

  test("a new code needs the password and replaces the old one", async () => {
    const { api, email, recoveryCode } = await createUser();
    await api("post", "/api/auth/recovery-code").send({ password: "Wrong1234" }).expect(400);

    const { body } = await api("post", "/api/auth/recovery-code").send({ password: PASSWORD }).expect(200);

    await recover(email, recoveryCode).expect(400);
    await recover(email, body.recoveryCode).expect(200);
  });
});

describe("Profile", () => {
  const answers = { monthlyIncome: 50000.5, currency: "INR", employmentType: "Salaried" };

  test("onboarding needs a login", async () => {
    await request(app).patch("/api/auth/onboarding").send(answers).expect(401);
  });

  test("onboarding saves the answers", async () => {
    const { api } = await createUser();
    const { body } = await api("patch", "/api/auth/onboarding").send(answers).expect(200);
    expect(body.user).toMatchObject({ ...answers, onboardingCompleted: true });
  });

  test("an email that belongs to someone else is refused", async () => {
    const first = await createUser();
    const second = await createUser();
    const { body } = await second.api("patch", "/api/auth/profile")
      .send({ email: first.email, name: "Changed" })
      .expect(400);

    expect(body.message).toBe("That email address is already in use");
    expect((await User.findById(second.id)).name).toBe("Test User");
  });

  test("only the fields sent are changed, and nothing outside the profile can be", async () => {
    const { api, id } = await createUser();
    await api("patch", "/api/auth/onboarding").send(answers).expect(200);

    const { body } = await api("patch", "/api/auth/profile")
      .send({ name: "New Name", id: "x", dateOfBirth: "1950-01-01", passwordHash: "x" })
      .expect(200);

    expect(body.user).toMatchObject({ ...answers, id, name: "New Name", dateOfBirth: ADULT_BIRTHDAY });
  });
});
