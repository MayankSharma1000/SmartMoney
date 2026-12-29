const changes = require("./changes");

const COLUMNS = {
  name: "name",
  type: "type",
  investedAmount: "invested",
  currentValue: "value",
  purchaseDate: "purchase_date",
  platform: "platform",
  notes: "notes"
};

const FIELDS = `id, name, type, invested as "investedAmount", value as "currentValue",
  purchase_date as "purchaseDate", platform, notes, created_at as "createdAt"`;

module.exports = {
  create: async (db, userId, holding) =>
    (
      await db.query(
        `insert into holdings (user_id, name, type, invested, value, purchase_date, platform, notes)
         values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${FIELDS}`,
        [
          userId, holding.name, holding.type, holding.investedAmount,
          holding.currentValue, holding.purchaseDate, holding.platform, holding.notes
        ]
      )
    )[0],

  list: (db, userId) =>
    db.query(`select ${FIELDS} from holdings where user_id = $1 order by created_at desc, id`, [userId]),

  update: async (db, userId, id, values) => {
    const { sql, params } = changes(COLUMNS, values, 3);
    const mine = "where id = $1 and user_id = $2";
    const rows = sql
      ? await db.query(`update holdings set ${sql} ${mine} returning ${FIELDS}`, [id, userId, ...params])
      : await db.query(`select ${FIELDS} from holdings ${mine}`, [id, userId]);
    return rows[0];
  },

  remove: async (db, userId, id) =>
    (await db.query("delete from holdings where id = $1 and user_id = $2 returning id", [id, userId]))[0],

  totals: async (db, userId) =>
    (
      await db.query(
        `select count(*)::int as count, coalesce(sum(invested), 0)::bigint as invested,
                coalesce(sum(value), 0)::bigint as value
         from holdings where user_id = $1`,
        [userId]
      )
    )[0]
};
