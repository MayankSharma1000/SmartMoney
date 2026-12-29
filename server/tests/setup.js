const db = require("../db");

/*
 * Each test file gets its own Postgres, in memory, inside the test process.
 * TEST_DATABASE_URL runs them on a real server instead. Its data is wiped, so
 * only ever point it at a database made for testing.
 */
const url = process.env.TEST_DATABASE_URL;

beforeAll(() => db.connect(url ? { url } : { memory: true }));

/* Every other table belongs to a user, except the login attempts, so this clears them all. */
afterEach(async () => {
  await db.query("delete from users");
  await db.query("delete from attempts");
});

afterAll(() => db.close());
