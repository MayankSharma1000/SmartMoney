const request = require("supertest");
const app = require("../app");

const PASSWORD = "Password123!";
const DAY = 24 * 60 * 60 * 1000;

let counter = 0;

/** Registers a new user and returns their token, id and an authorised request helper. */
async function createUser() {
  const email = `user-${process.pid}-${(counter += 1)}@example.com`;

  const { body } = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test User", email, password: PASSWORD })
    .expect(201);

  const api = (method, url, token = body.token) =>
    request(app)[method](url).set("Authorization", `Bearer ${token}`);

  return { api, email, token: body.token, id: body.user.id };
}

/** Calendar day in UTC, `offset` days from today, as YYYY-MM-DD. */
const day = (offset = 0) =>
  new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

module.exports = { app, request, createUser, day, PASSWORD };
