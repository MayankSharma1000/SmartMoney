const changes = require("./changes");

const COLUMNS = {
  title: "title",
  targetAmount: "target",
  currentAmount: "saved",
  targetDate: "target_date",
  category: "category",
  notes: "notes"
};

const FIELDS = `id, title, target as "targetAmount", saved as "currentAmount",
  target_date as "targetDate", category, notes, saved >= target as "isCompleted",
  created_at as "createdAt"`;

module.exports = {
  create: async (db, userId, goal) =>
    (
      await db.query(
        `insert into goals (user_id, title, target, saved, target_date, category, notes)
         values ($1, $2, $3, $4, $5, $6, $7) returning ${FIELDS}`,
        [
          userId, goal.title, goal.targetAmount, goal.currentAmount,
          goal.targetDate ?? null, goal.category, goal.notes
        ]
      )
    )[0],

  list: (db, userId) =>
    db.query(`select ${FIELDS} from goals where user_id = $1 order by created_at desc, id`, [userId]),

  lock: async (db, userId, id) =>
    (await db.query(`select ${FIELDS} from goals where id = $1 and user_id = $2 for update`, [id, userId]))[0],

  update: async (db, id, values) => {
    const { sql, params } = changes(COLUMNS, values, 2);
    return (await db.query(`update goals set ${sql} where id = $1 returning ${FIELDS}`, [id, ...params]))[0];
  },

  remove: (db, userId, id) =>
    db.query("delete from goals where id = $1 and user_id = $2", [id, userId]),

  totals: async (db, userId) =>
    (
      await db.query(
        `select count(*)::int as count, coalesce(sum(saved), 0)::bigint as saved,
                coalesce(sum(target), 0)::bigint as target
         from goals where user_id = $1`,
        [userId]
      )
    )[0]
};
