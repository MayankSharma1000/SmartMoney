const changes = require("./changes");
const { EXPENSE_CATEGORIES, PAYMENT_METHODS } = require("../../shared/options.mjs");

const COLUMNS = {
  title: "title",
  category: "category",
  amount: "amount",
  date: "date",
  note: "note",
  paymentMethod: "payment_method"
};

const FIELDS =
  'id, title, category, amount, date, note, payment_method as "paymentMethod", recurring_id as "recurringId"';

const NEWEST_FIRST = "date desc, created_at desc, id";

const escapeLike = (text) => text.replace(/[\\%_]/g, "\\$&");

const containing = (options, text) =>
  options.filter((option) => option.toLowerCase().includes(text.toLowerCase()));

/** The part after "where" for a user's expenses, narrowed by any filters given. */
const matching = (userId, { search, category, paymentMethod, from, to, before } = {}) => {
  const params = [userId];
  const clauses = ["user_id = $1", "kind = 'expense'"];
  const add = (value, clause) => {
    if (!value) return;
    params.push(value);
    clauses.push(clause(`$${params.length}`));
  };

  add(category, (p) => `category = ${p}`);
  add(paymentMethod, (p) => `payment_method = ${p}`);
  add(from, (p) => `date >= ${p}`);
  add(to, (p) => `date <= ${p}`);
  add(before, (p) => `date < ${p}`);

  if (search) {
    /* Categories and payment methods are short lists, so they are matched here, not on every row. */
    params.push(
      containing(EXPENSE_CATEGORIES, search),
      containing(PAYMENT_METHODS, search),
      `%${escapeLike(search)}%`
    );
    const [categories, methods, text] = [2, 1, 0].map((back) => `$${params.length - back}`);
    clauses.push(
      `(category = any(${categories}) or payment_method = any(${methods}) or title ilike ${text} or (note <> '' and note ilike ${text}))`
    );
  }

  return { where: clauses.join(" and "), params };
};

module.exports = {
  create: async (db, userId, expense) =>
    (
      await db.query(
        `insert into transactions (user_id, title, category, amount, date, note, payment_method)
         values ($1, $2, $3, $4, $5, $6, $7) returning ${FIELDS}`,
        [
          userId, expense.title, expense.category, expense.amount,
          expense.date, expense.note, expense.paymentMethod
        ]
      )
    )[0],

  totals: async (db, userId, filters) => {
    const { where, params } = matching(userId, filters);
    return (
      await db.query(
        `select count(*)::int as count,
                coalesce(sum(amount), 0)::bigint as total,
                coalesce(max(amount), 0) as highest,
                count(distinct date)::int as days
         from transactions where ${where}`,
        params
      )
    )[0];
  },

  list: (db, userId, filters, { limit, offset } = {}) => {
    const { where, params } = matching(userId, filters);
    const page = limit ? `limit ${Number(limit)} offset ${Number(offset)}` : "";
    return db.query(
      `select ${FIELDS} from transactions where ${where} order by ${NEWEST_FIRST} ${page}`,
      params
    );
  },

  update: async (db, userId, id, values) => {
    const { sql, params } = changes(COLUMNS, values, 3);
    const mine = "where id = $1 and user_id = $2 and kind = 'expense'";
    const rows = sql
      ? await db.query(`update transactions set ${sql} ${mine} returning ${FIELDS}`, [id, userId, ...params])
      : await db.query(`select ${FIELDS} from transactions ${mine}`, [id, userId]);
    return rows[0];
  },

  remove: async (db, userId, id) =>
    (
      await db.query(
        "delete from transactions where id = $1 and user_id = $2 and kind = 'expense' returning id",
        [id, userId]
      )
    )[0],

  /**
   * Records one payment of a bill, unless it is already there or the user typed
   * the same payment in by hand within `days` of the due date.
   */
  addBillPayment: (db, bill, { category, date, days }) =>
    db.query(
      `insert into transactions
         (user_id, title, category, amount, payment_method, date, recurring_id, recurring_date)
       select $1, $2, $3, $4, $5, $6::date, $7, $6::date
       where not exists (
         select 1 from transactions
         where user_id = $1 and kind = 'expense' and recurring_id is null
           and lower(title) = lower($2) and amount = $4
           and date between $6::date - $8::int and $6::date + $8::int
       )
       on conflict (recurring_id, recurring_date) do nothing`,
      [bill.userId, bill.title, category, bill.amount, bill.paymentMethod, date, bill.id, days]
    ),

  byCategory: (db, userId, from, before) =>
    db.query(
      `select category, sum(amount)::bigint as amount, count(*)::int as count
       from transactions
       where user_id = $1 and kind = 'expense' and date >= $2 and date < $3
       group by category order by amount desc, category`,
      [userId, from, before]
    ),

  /** Days 1-7, 8-14, 15-21 and the rest of the month. */
  byWeek: (db, userId, from, before) =>
    db.query(
      `select least(4, ceil(extract(day from date) / 7.0))::int as week, sum(amount)::bigint as amount
       from transactions
       where user_id = $1 and kind = 'expense' and date >= $2 and date < $3
       group by week`,
      [userId, from, before]
    ),

  /** One total for each month that has any spending. */
  monthTotals: (db, userId, from, before) =>
    db.query(
      `select sum(amount)::bigint as total
       from transactions
       where user_id = $1 and kind = 'expense' and date >= $2 and date < $3
       group by date_trunc('month', date)`,
      [userId, from, before]
    )
};
