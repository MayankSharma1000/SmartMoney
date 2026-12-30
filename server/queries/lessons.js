module.exports = {
  quickAnswers: async (db, userId) =>
    (await db.query("select question from quick_answers where user_id = $1 order by question", [userId])).map((row) => row.question),

  /* The first answer counts. */
  saveQuickAnswer: (db, userId, question, correct) =>
    db.query(
      "insert into quick_answers (user_id, question, correct) values ($1, $2, $3) on conflict do nothing",
      [userId, question, correct]
    ),

  forgetQuickAnswers: (db, userId) => db.query("delete from quick_answers where user_id = $1", [userId]),

  list: (db, userId) =>
    db.query("select lesson, score, total from lesson_progress where user_id = $1 order by done_at", [userId]),

  /* Trying again never lowers a score. */
  save: async (db, userId, { lesson, score, total }) =>
    (
      await db.query(
        `insert into lesson_progress (user_id, lesson, score, total) values ($1, $2, $3, $4)
         on conflict (user_id, lesson) do update
           set score = greatest(lesson_progress.score, excluded.score), total = excluded.total
         returning lesson, score, total`,
        [userId, lesson, score, total]
      )
    )[0]
};
