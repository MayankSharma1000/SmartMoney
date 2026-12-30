const changes = require("./changes");

const COLUMNS = { name: "name", type: "type", balance: "balance", rate: "rate", payment: "payment" };
const FIELDS = "id, name, type, balance, rate::float8 as rate, payment";

module.exports = {
  create: async (db, userId, debt) =>
    (
      await db.query(
        `insert into debts (user_id, name, type, balance, rate, payment)
         values ($1, $2, $3, $4, $5, $6) returning ${FIELDS}`,
        [userId, debt.name, debt.type, debt.balance, debt.rate ?? null, debt.payment ?? null]
      )
    )[0],

  list: (db, userId) =>
    db.query(`select ${FIELDS} from debts where user_id = $1 order by balance desc, name`, [userId]),

  /** Read inside a transaction, so two payments at once cannot both use the old balance. */
  findForUpdate: async (tx, userId, id) =>
    (await tx.query(`select ${FIELDS} from debts where id = $1 and user_id = $2 for update`, [id, userId]))[0],

  update: async (db, userId, id, values) => {
    const { sql, params } = changes(COLUMNS, values, 3);
    const mine = "where id = $1 and user_id = $2";
    const rows = sql
      ? await db.query(`update debts set ${sql} ${mine} returning ${FIELDS}`, [id, userId, ...params])
      : await db.query(`select ${FIELDS} from debts ${mine}`, [id, userId]);
    return rows[0];
  },

  remove: async (db, userId, id) =>
    (await db.query("delete from debts where id = $1 and user_id = $2 returning id", [id, userId]))[0]
};
