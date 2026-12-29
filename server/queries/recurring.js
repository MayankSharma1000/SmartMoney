const changes = require("./changes");

const COLUMNS = {
  title: "title",
  category: "category",
  amount: "amount",
  frequency: "frequency",
  nextDueDate: "next_due_date",
  dueDay: "due_day",
  paymentMethod: "payment_method"
};

const FIELDS = `id, user_id as "userId", title, category, amount, frequency,
  next_due_date as "nextDueDate", due_day as "dueDay",
  payment_method as "paymentMethod", is_active as "isActive"`;

const DUE = "user_id = $1 and is_active and next_due_date <= $2";

module.exports = {
  create: async (db, userId, bill) =>
    (
      await db.query(
        `insert into recurring
           (user_id, title, category, amount, frequency, next_due_date, due_day, payment_method)
         values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${FIELDS}`,
        [
          userId, bill.title, bill.category, bill.amount, bill.frequency,
          bill.nextDueDate, Number(bill.nextDueDate.slice(8)), bill.paymentMethod
        ]
      )
    )[0],

  list: (db, userId) =>
    db.query(
      `select ${FIELDS} from recurring where user_id = $1 order by next_due_date, created_at, id`,
      [userId]
    ),

  find: async (db, userId, id) =>
    (await db.query(`select ${FIELDS} from recurring where id = $1 and user_id = $2`, [id, userId]))[0],

  update: async (db, userId, id, values) => {
    const { sql, params } = changes(COLUMNS, values, 3);
    return (
      await db.query(
        `update recurring set ${sql} where id = $1 and user_id = $2 returning id`,
        [id, userId, ...params]
      )
    )[0];
  },

  anyDue: async (db, userId, today) =>
    (await db.query(`select exists (select 1 from recurring where ${DUE}) as due`, [userId, today]))[0].due,

  /** Holds the rows until the transaction ends, so two requests cannot both pay them. */
  lockDue: (db, userId, today) =>
    db.query(`select ${FIELDS} from recurring where ${DUE} order by id for update`, [userId, today]),

  moveTo: (db, id, nextDueDate) =>
    db.query("update recurring set next_due_date = $2 where id = $1", [id, nextDueDate]),

  remove: async (db, userId, id) =>
    (await db.query("delete from recurring where id = $1 and user_id = $2 returning id", [id, userId]))[0]
};
