const request = require("supertest");
const { app, createUser } = require("./helpers");

/* ========================= */
/* TEST HELPERS */
/* ========================= */

const createUserAndToken = async (
  email = "expense-user@example.com"
) => (await createUser({ email })).cookie;

const validExpense = {
  title: "Groceries",
  category: "Food",
  amount: 1250.5,
  date: "2026-07-20",
  note: "Weekly groceries",
  paymentMethod: "UPI"
};

/* ========================= */
/* EXPENSE API */
/* ========================= */

describe("Expense API", () => {
  /* ========================= */
  /* AUTHENTICATION */
  /* ========================= */

  test("POST /api/transactions rejects unauthenticated request", async () => {
    const response =
      await request(app)
        .post("/api/transactions")
        .send(validExpense)
        .expect(401);

    expect(response.body.success).toBe(false);
  });

  /* ========================= */
  /* CREATE */
  /* ========================= */

  test("POST /api/transactions creates an expense", async () => {
    const token =
      await createUserAndToken();

    const response =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send(validExpense)
        .expect(201);

    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      title: validExpense.title,
      category: validExpense.category,
      amount: validExpense.amount,
      note: validExpense.note,
      paymentMethod:
        validExpense.paymentMethod
    });

    expect(response.body.data.id).toEqual(
      expect.any(String)
    );
  });

  test("POST /api/transactions rejects zero amount", async () => {
    const token =
      await createUserAndToken();

    const response =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send({
          ...validExpense,
          amount: 0
        })
        .expect(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Please enter a valid amount"
    );
  });

  test("POST /api/transactions rejects negative amount", async () => {
    const token =
      await createUserAndToken();

    const response =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send({
          ...validExpense,
          amount: -500
        })
        .expect(400);

    expect(response.body.success).toBe(false);
  });

  test("POST /api/transactions rejects invalid date", async () => {
    const token =
      await createUserAndToken();

    const response =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send({
          ...validExpense,
          date: "not-a-date"
        })
        .expect(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Please enter a valid date"
    );
  });

  /* ========================= */
  /* READ */
  /* ========================= */

  test("GET /api/transactions returns authenticated user's expenses", async () => {
    const token =
      await createUserAndToken();

    await request(app)
      .post("/api/transactions")
      .set(
        "Cookie",
        token
      )
      .send(validExpense)
      .expect(201);

    const response =
      await request(app)
        .get("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.count).toBe(1);

    expect(
      response.body.data.transactions
    ).toHaveLength(1);

    expect(
      response.body.data.transactions[0].title
    ).toBe(validExpense.title);
  });

  test("GET /api/transactions isolates records between users", async () => {
    const firstToken =
      await createUserAndToken(
        "expense-owner@example.com"
      );

    const secondToken =
      await createUserAndToken(
        "expense-other@example.com"
      );

    await request(app)
      .post("/api/transactions")
      .set(
        "Cookie",
        firstToken
      )
      .send(validExpense)
      .expect(201);

    const response =
      await request(app)
        .get("/api/transactions")
        .set(
          "Cookie",
          secondToken
        )
        .expect(200);

    expect(response.body.data.count).toBe(0);

    expect(
      response.body.data.transactions
    ).toHaveLength(0);
  });

  /* ========================= */
  /* UPDATE */
  /* ========================= */

  test("PUT /api/transactions/:id updates owned expense", async () => {
    const token =
      await createUserAndToken();

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .put(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          token
        )
        .send({
          title: "Updated Groceries",
          amount: 1800
        })
        .expect(200);

    expect(response.body.success).toBe(true);

    expect(response.body.data.title).toBe(
      "Updated Groceries"
    );

    expect(response.body.data.amount).toBe(
      1800
    );
  });

  test("PUT /api/transactions/:id rejects negative amount", async () => {
    const token =
      await createUserAndToken();

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .put(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          token
        )
        .send({
          amount: -1
        })
        .expect(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Please enter a valid amount"
    );
  });

  test("PUT /api/transactions/:id rejects malformed amount", async () => {
    const token =
      await createUserAndToken();

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .put(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          token
        )
        .send({
          amount: "not-a-number"
        })
        .expect(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Please enter a valid amount"
    );
  });

  test("PUT /api/transactions/:id rejects invalid date", async () => {
    const token =
      await createUserAndToken();

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .put(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          token
        )
        .send({
          date: "invalid-date"
        })
        .expect(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Please enter a valid date"
    );
  });

  test("PUT /api/transactions/:id cannot update another user's expense", async () => {
    const ownerToken =
      await createUserAndToken(
        "update-owner@example.com"
      );

    const otherToken =
      await createUserAndToken(
        "update-other@example.com"
      );

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          ownerToken
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .put(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          otherToken
        )
        .send({
          title: "Unauthorized Update"
        })
        .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Transaction not found"
    );
  });

  /* ========================= */
  /* DELETE */
  /* ========================= */

  test("DELETE /api/transactions/:id deletes owned expense", async () => {
    const token =
      await createUserAndToken();

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .delete(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          token
        )
        .expect(200);

    expect(response.body.success).toBe(true);

    const expenses =
      await request(app)
        .get("/api/transactions")
        .set(
          "Cookie",
          token
        )
        .expect(200);

    expect(expenses.body.data.count).toBe(0);
  });

  test("DELETE /api/transactions/:id cannot delete another user's expense", async () => {
    const ownerToken =
      await createUserAndToken(
        "delete-owner@example.com"
      );

    const otherToken =
      await createUserAndToken(
        "delete-other@example.com"
      );

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Cookie",
          ownerToken
        )
        .send(validExpense)
        .expect(201);

    const expenseId =
      created.body.data.id;

    const response =
      await request(app)
        .delete(
          `/api/transactions/${expenseId}`
        )
        .set(
          "Cookie",
          otherToken
        )
        .expect(404);

    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Transaction not found"
    );
  });
});
