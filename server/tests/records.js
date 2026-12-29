/*
 * Puts records straight into the database and reads them back, for tests that
 * need a starting point or want to check what was really stored.
 */
const db = require("../db");
const { MONTHS } = require("../../shared/options.mjs");

const paise = (amount) => Math.round(amount * 100);
const toDay = (value = new Date()) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : value;

const TABLES = {
  Expense: ["transactions", (r) => ({
    title: r.title,
    category: r.category,
    amount: paise(r.amount),
    payment_method: r.paymentMethod || "Cash",
    date: toDay(r.date)
  })],

  Savings: ["goals", (r) => ({
    title: r.title,
    category: r.category || "Other",
    target: paise(r.targetAmount),
    saved: paise(r.currentAmount || 0)
  })],

  Investment: ["holdings", (r) => ({
    name: r.name,
    type: r.type,
    invested: paise(r.investedAmount),
    value: paise(r.currentValue),
    purchase_date: toDay(r.purchaseDate)
  })],

  Budget: ["budgets", (r) => ({
    month: `${r.year}-${String(MONTHS.indexOf(r.month) + 1).padStart(2, "0")}-01`,
    amount: paise(r.monthlyBudget)
  })],

  RecurringExpense: ["recurring", (r) => ({
    title: r.title,
    category: r.category || "Bills",
    amount: paise(r.amount),
    frequency: r.frequency || "Monthly",
    next_due_date: toDay(r.nextDueDate),
    due_day: Number(toDay(r.nextDueDate).slice(8)),
    payment_method: r.paymentMethod || "Auto Debit"
  })],

  Feedback: ["feedback", (r) => ({
    name: r.name,
    email: r.email,
    message: r.message,
    ...(r.createdAt && { created_at: r.createdAt })
  })],

  User: ["users"]
};

const insert = async (table, row) => {
  const columns = Object.keys(row);
  const params = columns.map((_, i) => `$${i + 1}`).join(", ");
  const [saved] = await db.query(
    `insert into ${table} (${columns.join(", ")}) values (${params}) returning *`,
    Object.values(row)
  );
  return saved;
};

const camel = (column) => column.replace(/_(\w)/g, (_, letter) => letter.toUpperCase());

/** A stored row with the API's names and amounts. */
const readable = (row) => {
  const record = Object.fromEntries(
    Object.entries(row).map(([column, value]) => [camel(column), value])
  );
  if (record.amount !== undefined) record.amount /= 100;
  return record;
};

for (const [name, [table, toRow]] of Object.entries(TABLES)) {
  const find = async (filter = {}) =>
    (await db.query(`select * from ${table}`))
      .map(readable)
      .filter((record) => Object.entries(filter).every(([key, value]) => record[key] === value));

  exports[name] = {
    find,
    findOne: async (filter) => (await find(filter))[0] ?? null,
    findById: async (id) => (await find({ id }))[0] ?? null,
    count: async () => (await find()).length,

    async create(input) {
      const saved = [];
      for (const record of [input].flat()) {
        saved.push(await insert(table, { user_id: record.user, ...toRow(record) }));
      }
      return Array.isArray(input) ? saved : saved[0];
    }
  };
}

exports.updateUser = (id, { monthlyIncome, onboardingCompleted = false }) =>
  db.query(
    "update users set monthly_income = $2, onboarding_completed = $3 where id = $1",
    [id, paise(monthlyIncome), onboardingCompleted]
  );
