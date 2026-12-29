const db = require("../db");
const sessions = require("../queries/sessions");
const { hash, newSessionToken } = require("../utils/secrets");

const SESSION_DAYS = 7;

/** Starts a login and returns the token to put in the cookie. */
const start = async (userId, tx = db) => {
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await sessions.create(tx, { tokenHash: hash(token), userId, expiresAt });
  return { token, expiresAt };
};

/** Ends every login of this user and starts a fresh one. */
const restart = async (userId, tx) => {
  await sessions.removeAllFor(tx, userId);
  return start(userId, tx);
};

module.exports = {
  start,
  restart,
  end: (token) => sessions.remove(db, hash(token)),
  findUser: (token) => sessions.findUser(db, hash(token)),
  removeExpired: () => sessions.removeExpired(db)
};
