module.exports = {
  /** Counts one more try. The count starts again once its time is up. */
  add: async (db, key, windowMs) => {
    await db.query("delete from attempts where resets_at <= now()");
    const [row] = await db.query(
      `insert into attempts (key, hits, resets_at)
       values ($1, 1, now() + $2::int * interval '1 millisecond')
       on conflict (key) do update set hits = attempts.hits + 1
       returning hits, resets_at as "resetsAt"`,
      [key, windowMs]
    );
    return row;
  },

  takeBack: (db, key) => db.query("update attempts set hits = hits - 1 where key = $1 and hits > 0", [key]),

  clear: (db, key) => db.query("delete from attempts where key = $1", [key])
};
