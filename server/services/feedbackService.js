const db = require("../db");
const feedback = require("../queries/feedback");

module.exports = {
  create: (user, message) => feedback.create(db, user, message),
  list: (userId) => feedback.list(db, userId)
};
