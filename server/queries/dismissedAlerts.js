module.exports = {
  list: async (db, userId) =>
    (await db.query("select key from dismissed_alerts where user_id = $1", [userId])).map(({ key }) => key),

  add: (db, userId, key) =>
    db.query("insert into dismissed_alerts (user_id, key) values ($1, $2) on conflict do nothing", [userId, key]),

  remove: (db, userId, key) =>
    db.query("delete from dismissed_alerts where user_id = $1 and key = $2", [userId, key])
};
