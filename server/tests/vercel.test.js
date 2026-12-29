const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const request = require("supertest");

const db = require("../db");
const handler = require("../../api/index");
const config = require("../../vercel.json");

/* What Vercel does before calling the function: it reads the body itself. */
let body;
const server = http.createServer((req, res) => {
  Object.defineProperty(req, "body", { configurable: true, get: body });
  handler(req, res);
});
beforeAll(() => new Promise((ready) => server.listen(0, "127.0.0.1", ready)));
afterAll(() => new Promise((closed) => server.close(closed)));
afterEach(() => vi.restoreAllMocks());

describe("The API as a Vercel function", () => {
  test("tries the database again after a failure, and says to wait meanwhile", async () => {
    body = () => undefined;
    vi.spyOn(db, "connect").mockRejectedValueOnce(new Error("asleep")).mockResolvedValue(db);

    const { body: answer } = await request(server).get("/api/health").expect(503);
    expect(answer.message).toMatch(/waking up/);
    await request(server).get("/api/health").expect(200);
    await request(server).get("/api/health").expect(200);
    expect(db.connect).toHaveBeenCalledTimes(2);
  });

  test("uses the body Vercel has read, but only when it is JSON", async () => {
    body = () => ({ as: "teen" });
    await request(server).post("/api/auth/demo").send({ as: "teen" }).expect(201);
    await request(server).post("/api/auth/demo").type("form").send("as=teen").expect(400);

    body = () => { throw Object.assign(new Error("Invalid JSON"), { statusCode: 400 }); };
    await request(server).post("/api/auth/demo").type("json").send("{").expect(400);
  });
});

test("the script in index.html is the one the security rule allows", () => {
  const [, script] = fs.readFileSync("index.html", "utf8").match(/<script>([\s\S]*?)<\/script>/);
  const hash = crypto.createHash("sha256").update(script).digest("base64");
  expect(JSON.stringify(config.headers)).toContain(`'sha256-${hash}'`);
});

/* Vercel cannot `require` an .mjs file. It converts .js files, so shared code must be .js. */
test("the API never requires an .mjs file", () => {
  const files = ["api", "server"].flatMap((folder) =>
    fs.readdirSync(folder, { recursive: true }).filter((name) => name.endsWith(".js")).map((name) => `${folder}/${name}`)
  );
  const wrong = files.filter((file) => /require\([^)]*\.mjs["'`]\)/.test(fs.readFileSync(file, "utf8")));
  expect(files.length).toBeGreaterThan(50);
  expect(wrong).toEqual([]);
});
