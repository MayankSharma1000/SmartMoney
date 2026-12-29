const changes = require("./changes");

const COLUMNS = {
  title: "title",
  targetAmount: "target",
  currentAmount: "saved",
  targetDate: "target_date",
  category: "category",
  notes: "notes",
  plan: "plan",
  planPeriod: "plan_period"
};

const FIELDS = `id, title, target as "targetAmount", saved as "currentAmount",
  target_date as "targetDate", category, notes, plan, plan_period as "planPeriod", saved >= target as "isCompleted",
  created_at as "createdAt"`;

module.exports = {
  create: async (db, userId, goal) =>
    (
      await db.query(
        `insert into goals (user_id, title, target, saved, target_date, category, notes, plan, plan_period)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning ${FIELDS}`,
        [
          userId, goal.title, goal.targetAmount, goal.currentAmount,
          goal.targetDate ?? null, goal.category, goal.notes,
          goal.plan ?? null, goal.planPeriod ?? "month"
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

  addDeposit: (db, { userId, goalId, amount, date }) =>
    db.query(
      "insert into goal_deposits (goal_id, user_id, amount, date) values ($1, $2, $3, $4)",
      [goalId, userId, amount, date]
    ),

  /** What went into each goal between two days. */
  deposits: (db, userId, from, before) =>
    db.query(
      `select goal_id as "goalId", sum(amount)::bigint as amount
       from goal_deposits where user_id = $1 and date >= $2 and date < $3 group by goal_id`,
      [userId, from, before]
    ),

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
