const changes = require("./changes");

const COLUMNS = { name: "name", type: "type", balance: "balance" };
const FIELDS = "id, name, type, balance";

module.exports = {
  create: async (db, userId, debt) =>
    (
      await db.query(
        `insert into debts (user_id, name, type, balance) values ($1, $2, $3, $4) returning ${FIELDS}`,
        [userId, debt.name, debt.type, debt.balance]
      )
    )[0],

  list: (db, userId) =>
    db.query(`select ${FIELDS} from debts where user_id = $1 order by created_at desc, id`, [userId]),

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
