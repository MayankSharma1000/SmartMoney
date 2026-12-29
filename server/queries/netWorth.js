module.exports = {
  save: (db, userId, { month, owned, owed }) =>
    db.query(
      `insert into net_worth (user_id, month, owned, owed) values ($1, $2, $3, $4)
       on conflict (user_id, month) do update set owned = excluded.owned, owed = excluded.owed`,
      [userId, month, owned, owed]
    ),

  since: (db, userId, month) =>
    db.query(
      "select month, owned, owed from net_worth where user_id = $1 and month >= $2 order by month",
      [userId, month]
    )
};
