const changes = require("./changes");
const {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS
} = require("../../shared/options.mjs");

const CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

const COLUMNS = {
  kind: "kind",
  title: "title",
  category: "category",
  amount: "amount",
  date: "date",
  note: "note",
  paymentMethod: "payment_method"
};

const FIELDS =
  'id, kind, title, category, amount, date, note, payment_method as "paymentMethod", recurring_id as "recurringId"';

const NEWEST_FIRST = "date desc, created_at desc, id";

const escapeLike = (text) => text.replace(/[\\%_]/g, "\\$&");

const containing = (options, text) =>
  options.filter((option) => option.toLowerCase().includes(text.toLowerCase()));

/** The part after "where" for a user's records, narrowed by any filters given. */
const matching = (userId, { search, kind, category, paymentMethod, from, to, before } = {}) => {
  const params = [userId];
  const clauses = ["user_id = $1"];
  const add = (value, clause) => {
    if (!value) return;
    params.push(value);
    clauses.push(clause(`$${params.length}`));
  };

  add(kind, (p) => `kind = ${p}`);
  add(category, (p) => `category = ${p}`);
  add(paymentMethod, (p) => `payment_method = ${p}`);
  add(from, (p) => `date >= ${p}`);
  add(to, (p) => `date <= ${p}`);
  add(before, (p) => `date < ${p}`);

  if (search) {
    /* Categories and payment methods are short lists, so they are matched here, not on every row. */
    params.push(
      containing(CATEGORIES, search),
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
  create: async (db, userId, record) =>
    (
      await db.query(
        `insert into transactions (user_id, kind, title, category, amount, date, note, payment_method)
         values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${FIELDS}`,
        [
          userId, record.kind, record.title, record.category, record.amount,
          record.date, record.note, record.paymentMethod
        ]
      )
    )[0],

  totals: async (db, userId, filters) => {
    const { where, params } = matching(userId, filters);
    return (
      await db.query(
        `select count(*)::int as count,
                coalesce(sum(amount) filter (where kind = 'expense'), 0)::bigint as spent,
                coalesce(sum(amount) filter (where kind = 'income'), 0)::bigint as received,
                coalesce(max(amount) filter (where kind = 'expense'), 0) as highest,
                count(distinct date) filter (where kind = 'expense')::int as days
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
    const mine = "where id = $1 and user_id = $2";
    const rows = sql
      ? await db.query(`update transactions set ${sql} ${mine} returning ${FIELDS}`, [id, userId, ...params])
      : await db.query(`select ${FIELDS} from transactions ${mine}`, [id, userId]);
    return rows[0];
  },

  /** Changes many categories in one statement; gives the ids it changed. */
  setCategories: (db, userId, changes) =>
    db.query(
      `update transactions t set category = c.category, kind = c.kind
       from unnest($2::uuid[], $3::text[], $4::text[]) as c (id, category, kind)
       where t.id = c.id and t.user_id = $1
       returning t.id`,
      [
        userId,
        changes.map((change) => change.id),
        changes.map((change) => change.category),
        changes.map((change) => change.kind)
      ]
    ),

  remove: async (db, userId, id) =>
    (
      await db.query(
        "delete from transactions where id = $1 and user_id = $2 returning id",
        [id, userId]
      )
    )[0],

  /**
   * Records one payment of a bill, unless it is already there or the user typed
   * the same payment in by hand within `days` of the due date.
   */
  addBillPayment: (db, bill, { kind, category, date, days }) =>
    db.query(
      `insert into transactions
         (user_id, title, category, amount, payment_method, date, recurring_id, recurring_date, kind)
       select $1, $2, $3, $4, $5, $6::date, $7, $6::date, $9
       where not exists (
         select 1 from transactions
         where user_id = $1 and kind = $9 and recurring_id is null
           and lower(title) = lower($2) and amount = $4
           and date between $6::date - $8::int and $6::date + $8::int
       )
       on conflict (recurring_id, recurring_date) do nothing`,
      [bill.userId, bill.title, category, bill.amount, bill.paymentMethod, date, bill.id, days, kind]
    ),

  byCategory: (db, userId, from, before) =>
    db.query(
      `select category, sum(amount)::bigint as amount, count(*)::int as count
       from transactions
       where user_id = $1 and kind = 'expense' and date >= $2 and date < $3
       group by category order by amount desc, category`,
      [userId, from, before]
    ),

  /** Money in, by category. */
  incomeByCategory: (db, userId, from, before) =>
    db.query(
      `select category, sum(amount)::bigint as amount
       from transactions
       where user_id = $1 and kind = 'income' and date >= $2 and date < $3
       group by category`,
      [userId, from, before]
    ),

  /** Everything that ever came in, less everything that went out. */
  balance: async (db, userId, today) =>
    (
      await db.query(
        `select coalesce(sum(case kind when 'income' then amount else -amount end), 0)::bigint as balance
         from transactions where user_id = $1 and date <= $2`,
        [userId, today]
      )
    )[0].balance,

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
