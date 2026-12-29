module.exports = {
  save: async (db, userId, month, amount) =>
    (
      await db.query(
        `insert into budgets (user_id, month, amount) values ($1, $2, $3)
         on conflict (user_id, month) do update set amount = excluded.amount
         returning month, amount`,
        [userId, month, amount]
      )
    )[0],

  find: async (db, userId, month) =>
    (await db.query("select month, amount from budgets where user_id = $1 and month = $2", [userId, month]))[0]
};
