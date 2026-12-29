const { createUser } = require("./helpers");
const { Expense } = require("./records");

const setUp = async () => {
  const { api, id } = await createUser();
  const add = (title, category, amount, date, paymentMethod = "UPI") => ({
    user: id, title, category, amount, date, paymentMethod
  });

  await Expense.create([
    add("Rice", "Food", 100.1, "2026-03-01"),
    add("Dosa", "Food", 50.2, "2026-03-01", "Cash"),
    add("Bus pass", "Transport", 300, "2026-03-05"),
    add("100% cotton shirt", "Shopping", 999, "2026-04-02", "Credit Card")
  ]);

  const list = async (query) =>
    (await api("get", "/api/transactions").query(query).expect(200)).body.data;

  return { api, id, list };
};

const titles = (data) => data.transactions.map((expense) => expense.title);

describe("Expense list", () => {
  test("gives one page at a time, newest first, without gaps or repeats", async () => {
    const { list } = await setUp();
    const pages = [await list({ limit: 3 }), await list({ limit: 3, page: 2 })];

    expect(pages.map((page) => page.transactions.length)).toEqual([3, 1]);
    expect(new Set(pages.flatMap(titles)).size).toBe(4);
    expect(titles(pages[0])[0]).toBe("100% cotton shirt");
    expect(pages[0]).toMatchObject({ count: 4, page: 1, pages: 2 });
  });

  test("a page past the end shows the last page", async () => {
    const { list } = await setUp();
    const data = await list({ limit: 3, page: 99 });
    expect(data.page).toBe(2);
    expect(data.transactions).toHaveLength(1);
  });

  test("totals cover every match, not just the page shown", async () => {
    const { list } = await setUp();
    const { totals } = await list({ limit: 1 });
    expect(totals).toEqual({ amount: 1449.3, received: 0, highest: 999, perSpendingDay: 483.1 });
  });

  test("filters by category, payment and dates together, and totals follow", async () => {
    const { list } = await setUp();

    expect(titles(await list({ category: "Food", paymentMethod: "Cash" }))).toEqual(["Dosa"]);
    expect(titles(await list({ from: "2026-03-02", to: "2026-03-31" }))).toEqual(["Bus pass"]);
    expect(await list({ category: "Food" })).toMatchObject({
      count: 2,
      totals: { amount: 150.3, received: 0, highest: 100.1, perSpendingDay: 150.3 }
    });
    expect((await list({ category: "All", search: "", paymentMethod: "All" })).count).toBe(4);
  });

  test("search ignores letter case and treats % and _ as ordinary characters", async () => {
    const { list } = await setUp();

    expect(titles(await list({ search: "dOs" }))).toEqual(["Dosa"]);
    expect(titles(await list({ search: "credit" }))).toEqual(["100% cotton shirt"]);
    expect(titles(await list({ search: "100%" }))).toEqual(["100% cotton shirt"]);
    expect((await list({ search: "_" })).count).toBe(0);
  });

  test("no matches gives empty totals instead of failing", async () => {
    const { list } = await setUp();
    expect(await list({ search: "nothing like this" })).toEqual({
      transactions: [],
      count: 0,
      page: 1,
      pages: 1,
      totals: { amount: 0, received: 0, highest: 0, perSpendingDay: 0 }
    });
  });

  test("never returns more than 100 at once, except in the report export", async () => {
    const { api, id, list } = await setUp();
    await Expense.create(
      Array.from({ length: 110 }, (_, i) => ({
        user: id, title: `Item ${i}`, category: "Other", amount: 1, date: "2026-01-01"
      }))
    );

    expect((await list({ limit: 100 })).transactions).toHaveLength(100);
    expect((await list({ limit: 5000 })).transactions.length).toBeLessThanOrEqual(100);

    const { body } = await api("get", "/api/transactions/export").expect(200);
    expect(body.data.transactions).toHaveLength(114);
  });

  test("changing one field leaves the others alone", async () => {
    const { api, list } = await setUp();
    const { id } = (await list({ search: "Dosa" })).transactions[0];

    const { body } = await api("put", `/api/transactions/${id}`).send({ note: "With Asha" }).expect(200);

    expect(body.data).toMatchObject({
      title: "Dosa", category: "Food", amount: 50.2,
      date: "2026-03-01", paymentMethod: "Cash", note: "With Asha"
    });
  });
});
