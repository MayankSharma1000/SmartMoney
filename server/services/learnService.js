const db = require("../db");
const lessons = require("../queries/lessons");
const { LESSONS, QUICK_QUESTIONS } = require("../../shared/lessons.js");
const { accountTypeOn } = require("../../shared/age.js");
const fail = require("../utils/fail");

const progress = async (user) => {
  const [done, quick] = await Promise.all([lessons.list(db, user.id), lessons.quickAnswers(db, user.id)]);
  return { done, quick };
};

const finish = async (user, today, lesson, result) => {
  const type = accountTypeOn(user.dateOfBirth, today) || "adult";
  if (!LESSONS[type].includes(lesson)) throw fail(404, "Lesson not found");
  return lessons.save(db, user.id, { lesson, ...result });
};

const answerQuick = async (user, today, question, { correct }) => {
  const type = accountTypeOn(user.dateOfBirth, today) || "adult";
  if (!QUICK_QUESTIONS[type].includes(question)) throw fail(404, "Question not found");
  await lessons.saveQuickAnswer(db, user.id, question, correct);
};

const forgetQuick = (user) => lessons.forgetQuickAnswers(db, user.id);

module.exports = { progress, finish, answerQuick, forgetQuick };
