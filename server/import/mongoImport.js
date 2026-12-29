/*
 * Moves records from the old MongoDB database into Postgres.
 *
 * Everything happens in one transaction. Counts and totals are compared for
 * every user before it is saved, and any difference undoes the whole import.
 */
const crypto = require("node:crypto");

const { MONTHS } = require("../../shared/options.mjs");
const { toPaise } = require("../utils/money");

const COLLECTIONS = [
  "users", "expenses", "recurringexpenses", "savings", "investments", "budgets", "feedbacks"
];

const BATCH = 500;

/**
 * The calendar day of a stored date. Dates people picked were saved as midnight
 * UTC. Dates filled in automatically carry a time, so those use the day it was
 * on this computer.
 */
const dayOf = (value) => {
  if (!value) return null;
  const date = new Date(value);
  const iso = date.toISOString();
  if (iso.endsWith("T00:00:00.000Z")) return iso.slice(0, 10);

  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
};

const createdAt = (doc) => doc.createdAt || doc._id?.getTimestamp?.() || new Date();

/* How each old collection becomes rows in a table. `money` columns are compared afterwards. */
const TABLES = [
  {
    from: "recurringexpenses",
    table: "recurring",
    money: ["amount"],
    row: (doc, ids) => ({
      id: ids.get(String(doc._id)),
      title: doc.title,
      category: doc.category,
      amount: toPaise(doc.amount),
      frequency: doc.frequency,
      next_due_date: dayOf(doc.nextDueDate),
      due_day: doc.dueDay || Number(dayOf(doc.nextDueDate).slice(8)),
      payment_method: doc.paymentMethod,
      is_active: doc.isActive !== false,
      created_at: createdAt(doc)
    })
  },
  {
    from: "expenses",
    table: "transactions",
    money: ["amount"],
    row: (doc, ids) => {
      const recurringId = ids.get(String(doc.recurringExpense)) || null;
      return {
        title: doc.title,
        category: doc.category,
        amount: toPaise(doc.amount),
        payment_method: doc.paymentMethod || "Other",
        note: doc.note || "",
        date: dayOf(doc.date || createdAt(doc)),
        recurring_id: recurringId,
        recurring_date: recurringId && dayOf(doc.date),
        created_at: createdAt(doc)
      };
    }
  },
  {
    from: "savings",
    table: "goals",
    money: ["target", "saved"],
    row: (doc) => ({
      title: doc.title,
      category: doc.category || "Other",
      target: toPaise(doc.targetAmount),
      saved: toPaise(doc.currentAmount || 0),
      target_date: dayOf(doc.targetDate),
      notes: doc.notes || "",
      created_at: createdAt(doc)
    })
  },
  {
    from: "investments",
    table: "holdings",
    money: ["invested", "value"],
    row: (doc) => ({
      name: doc.name,
      type: doc.type,
      invested: toPaise(doc.investedAmount),
      value: toPaise(doc.currentValue),
      purchase_date: dayOf(doc.purchaseDate || createdAt(doc)),
      platform: doc.platform || "",
      notes: doc.notes || "",
      created_at: createdAt(doc)
    })
  },
  {
    from: "budgets",
    table: "budgets",
    money: ["amount"],
    row: (doc) => ({
      month: `${doc.year}-${String(MONTHS.indexOf(doc.month) + 1).padStart(2, "0")}-01`,
      amount: toPaise(doc.monthlyBudget)
    })
  },
  {
    from: "feedbacks",
    table: "feedback",
    money: [],
    row: (doc) => ({
      name: doc.name || "",
      email: doc.email || "",
      message: doc.message,
      status: doc.status || "New",
      created_at: createdAt(doc)
    })
  }
];

const userRow = (doc, id) => ({
  id,
  name: doc.name,
  email: doc.email.trim().toLowerCase(),
  password_hash: doc.password,
  currency: doc.currency || "INR",
  monthly_income: doc.monthlyIncome == null ? null : toPaise(doc.monthlyIncome),
  employment_type: doc.employmentType || null,
  onboarding_completed: Boolean(doc.onboardingCompleted),
  created_at: createdAt(doc)
});

const insert = async (tx, table, rows, describe) => {
  if (!rows.length) return;
  const columns = Object.keys(rows[0]);

  const save = (batch) => {
    const params = [];
    const values = batch.map(
      (row) => `(${columns.map((column) => `$${params.push(row[column])}`).join(", ")})`
    );
    return tx.query(
      `insert into ${table} (${columns.join(", ")}) values ${values.join(", ")}`,
      params
    );
  };

  for (let i = 0; i < rows.length; i += BATCH) {
    try {
      await save(rows.slice(i, i + BATCH));
    } catch (error) {
      throw new Error(
        `Could not save ${describe} ${i + 1} to ${Math.min(i + BATCH, rows.length)}: ${error.message}`,
        { cause: error }
      );
    }
  }
};

/** Count and sums of one user's rows, as text that is easy to compare. */
const summarise = (rows, money) =>
  [rows.length, ...money.map((column) => rows.reduce((sum, row) => sum + row[column], 0))].join(" / ");

const verify = async (tx, { table, money }, userId, expected) => {
  const sums = money.map((column) => `coalesce(sum(${column}), 0)::bigint as ${column}`);
  const [saved] = await tx.query(
    `select count(*)::int as count${sums.map((sum) => `, ${sum}`).join("")}
     from ${table} where user_id = $1`,
    [userId]
  );
  const actual = [saved.count, ...money.map((column) => saved[column])].join(" / ");

  if (actual !== expected) {
    throw new Error(`Totals for ${table} do not match: expected ${expected}, saved ${actual}.`);
  }
};

/**
 * `source` holds one array of documents per collection. Users whose email is
 * already in Postgres are skipped, so running it twice changes nothing.
 */
const importFromMongo = (db, source) =>
  db.transaction(async (tx) => {
    const emails = new Set((await tx.query("select email from users")).map((row) => row.email));
    const report = { imported: [], skipped: 0, withoutOwner: 0 };
    const users = new Map();

    for (const doc of source.users) {
      const row = userRow(doc, crypto.randomUUID());
      if (emails.has(row.email)) {
        report.skipped += 1;
        users.set(String(doc._id), null);
      } else {
        users.set(String(doc._id), row);
      }
    }

    const newUsers = [...users.values()].filter(Boolean);
    await insert(tx, "users", newUsers, "users");

    const billIds = new Map(
      source.recurringexpenses.map((doc) => [String(doc._id), crypto.randomUUID()])
    );
    const totals = new Map(newUsers.map((user) => [user.id, {}]));

    for (const spec of TABLES) {
      const byUser = new Map(newUsers.map((user) => [user.id, []]));

      for (const doc of source[spec.from]) {
        const owner = users.get(String(doc.user));
        if (owner === undefined) report.withoutOwner += 1;
        if (owner) byUser.get(owner.id).push({ user_id: owner.id, ...spec.row(doc, billIds) });
      }

      await insert(tx, spec.table, [...byUser.values()].flat(), spec.table);

      for (const [userId, rows] of byUser) {
        const expected = summarise(rows, spec.money);
        await verify(tx, spec, userId, expected);
        totals.get(userId)[spec.table] = expected;
      }
    }

    report.imported = [...totals.values()];
    return report;
  });

module.exports = { importFromMongo, COLLECTIONS, dayOf };
