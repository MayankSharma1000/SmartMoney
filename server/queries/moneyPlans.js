const FIELDS = `needs, wants, savings, health_cover as "healthCover", life_cover as "lifeCover"`;

module.exports = {
  find: async (db, userId) =>
    (await db.query(`select ${FIELDS} from money_plans where user_id = $1`, [userId]))[0],

  save: async (db, userId, plan) =>
    (
      await db.query(
        `insert into money_plans (user_id, needs, wants, savings, health_cover, life_cover)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (user_id) do update set
           needs = excluded.needs, wants = excluded.wants, savings = excluded.savings,
           health_cover = excluded.health_cover, life_cover = excluded.life_cover
         returning ${FIELDS}`,
        [userId, plan.needs, plan.wants, plan.savings, plan.healthCover, plan.lifeCover]
      )
    )[0]
};
