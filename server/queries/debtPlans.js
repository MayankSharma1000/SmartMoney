module.exports = {
  find: async (db, userId) =>
    (await db.query("select monthly, first from debt_plans where user_id = $1", [userId]))[0],

  save: (db, userId, { monthly, first }) =>
    db.query(
      `insert into debt_plans (user_id, monthly, first) values ($1, $2, $3)
       on conflict (user_id) do update set monthly = excluded.monthly, first = excluded.first`,
      [userId, monthly, first]
    )
};
