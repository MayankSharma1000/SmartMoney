const { FIELDS } = require("./users");

module.exports = {
  create: (db, { tokenHash, userId, expiresAt }) =>
    db.query(
      "insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)",
      [tokenHash, userId, expiresAt]
    ),

  findUser: async (db, tokenHash) =>
    (
      await db.query(
        `select ${FIELDS} from sessions s join users u on u.id = s.user_id
         where s.token_hash = $1 and s.expires_at > now()
           and (u.demo_until is null or u.demo_until > now())`,
        [tokenHash]
      )
    )[0],

  remove: (db, tokenHash) =>
    db.query("delete from sessions where token_hash = $1", [tokenHash]),

  removeAllFor: (db, userId) =>
    db.query("delete from sessions where user_id = $1", [userId]),

  removeExpired: (db) => db.query("delete from sessions where expires_at <= now()")
};
