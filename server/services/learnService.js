const db = require("../db");
const lessons = require("../queries/lessons");
const { LESSONS } = require("../../shared/lessons.mjs");
const { accountTypeOn } = require("../../shared/age.mjs");
const fail = require("../utils/fail");

const progress = async (user) => ({ done: await lessons.list(db, user.id) });

const finish = async (user, today, lesson, result) => {
  const type = accountTypeOn(user.dateOfBirth, today) || "adult";
  if (!LESSONS[type].includes(lesson)) throw fail(404, "Lesson not found");
  return lessons.save(db, user.id, { lesson, ...result });
};

module.exports = { progress, finish };
