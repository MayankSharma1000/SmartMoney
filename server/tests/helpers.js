const request = require("supertest");
const app = require("../app");

const PASSWORD = "Password123!";
const ADULT_BIRTHDAY = "1990-05-15";
const DAY = 24 * 60 * 60 * 1000;

let counter = 0;

/** The login cookie a response set, ready to send back. */
const cookieOf = (response) => response.headers["set-cookie"][0].split(";")[0];

/** Registers a new adult and returns their login, id and a logged-in request helper. */
async function createUser({
  name = "Test User",
  email = `user-${process.pid}-${(counter += 1)}@example.com`
} = {}) {
  const response = await request(app)
    .post("/api/auth/register")
    .send({ name, email, password: PASSWORD, dateOfBirth: ADULT_BIRTHDAY })
    .expect(201);

  const cookie = cookieOf(response);
  const api = (method, url, login = cookie) =>
    request(app)[method](url).set("Cookie", login);

  return {
    api,
    cookie,
    email,
    id: response.body.user.id,
    user: response.body.user,
    recoveryCode: response.body.recoveryCode
  };
}

/** Calendar day in UTC, `offset` days from today, as YYYY-MM-DD. */
const day = (offset = 0) =>
  new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

module.exports = { app, request, createUser, cookieOf, day, PASSWORD, ADULT_BIRTHDAY };
