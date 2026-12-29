const FIELDS = 'id, name, email, message, status, created_at as "createdAt"';

module.exports = {
  create: async (db, user, message) =>
    (
      await db.query(
        `insert into feedback (user_id, name, email, message) values ($1, $2, $3, $4) returning ${FIELDS}`,
        [user.id, user.name, user.email, message]
      )
    )[0],

  list: (db, userId) =>
    db.query(`select ${FIELDS} from feedback where user_id = $1 order by created_at desc, id`, [userId])
};
