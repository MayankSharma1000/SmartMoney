module.exports = {
  list: (db, userId) =>
    db.query("select merchant, category from merchant_rules where user_id = $1", [userId]),

  save: (db, userId, merchant, category) =>
    db.query(
      `insert into merchant_rules (user_id, merchant, category) values ($1, $2, $3)
       on conflict (user_id, merchant) do update set category = excluded.category, updated_at = now()`,
      [userId, merchant, category]
    ),

  remove: (db, userId, merchant) =>
    db.query("delete from merchant_rules where user_id = $1 and merchant = $2", [userId, merchant])
};
