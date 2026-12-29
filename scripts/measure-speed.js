/*
 * Times the main screens for someone with 20,000 expenses.
 *   npm run measure
 * Uses a temporary database, or TEST_DATABASE_URL, whose data it adds to.
 */
process.env.NODE_ENV = "test";

const app = require("../server/app");
const db = require("../server/db");

const EXPENSES = 20000;
const RUNS = 40;
const LIMIT_MS = 50;
const LIMIT_KB = 50;

const REQUESTS = {
  "Activity, first page": "/api/transactions",
  "Activity, last page": "/api/transactions?page=2000",
  "Activity, search": "/api/transactions?search=item%20199",
  "Activity, category and payment": "/api/transactions?category=Food&paymentMethod=UPI",
  "Home": "/api/home",
  "Ask, one figure": ["/api/ask", { question: "How much did I spend on food last month?" }],
  "Ask, three months ahead": ["/api/ask", { question: "Can I afford 30000 in 3 months?" }],
  "Report summary": "/api/dashboard/summary"
};

const main = async () => {
  const url = process.env.TEST_DATABASE_URL;
  await db.connect(url ? { url } : { memory: true });

  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;

  const signUp = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Speed Test",
      email: `speed-${Date.now()}@example.com`,
      password: "Password123",
      dateOfBirth: "1990-01-01"
    })
  });
  const { user } = await signUp.json();
  const headers = { Cookie: signUp.headers.get("set-cookie").split(";")[0] };

  /* Five years of spending, about 330 purchases a month. */
  await db.query(
    `insert into transactions (user_id, title, category, amount, payment_method, note, date)
     select $1, 'Item ' || i,
            (array['Food', 'Transport', 'Shopping', 'Bills', 'Health'])[1 + i % 5],
            100 + (i * 7919) % 500000,
            (array['UPI', 'Cash', 'Credit Card'])[1 + i % 3],
            'Bought for the house', current_date - (i % 1825)
     from generate_series(1, $2::int) i`,
    [user.id, EXPENSES]
  );
  await db.exec("analyze");

  const results = {};
  let slow = false;

  for (const [name, target] of Object.entries(REQUESTS)) {
    const [path, body] = [target].flat();
    const times = [];
    let bytes;

    for (let i = 0; i < RUNS; i += 1) {
      const start = performance.now();
      const response = await fetch(base + path, body
        ? { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : { headers });
      bytes = (await response.arrayBuffer()).byteLength;
      times.push(performance.now() - start);
      if (!response.ok) throw new Error(`${name} answered ${response.status}`);
    }

    times.sort((a, b) => a - b);
    const p95 = times[Math.ceil(RUNS * 0.95) - 1];
    slow ||= p95 > LIMIT_MS || bytes > LIMIT_KB * 1000;
    results[name] = {
      "middle ms": times[RUNS / 2].toFixed(1),
      "95% within ms": p95.toFixed(1),
      KB: (bytes / 1000).toFixed(1)
    };
  }

  console.table(results);
  console.log(slow ? "Over the limit." : `All within ${LIMIT_MS} ms and ${LIMIT_KB} KB.`);
  process.exitCode = slow ? 1 : 0;

  server.close();
  server.closeAllConnections();
  await db.close();
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
