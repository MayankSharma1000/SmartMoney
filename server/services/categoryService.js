const db = require("../db");
const rules = require("../queries/merchantRules");
const { merchantOf, usualCategory } = require("../../shared/merchants.mjs");

/** `{ merchant: category }` for one person. */
const learned = async (userId) =>
  Object.fromEntries((await rules.list(db, userId)).map(({ merchant, category }) => [merchant, category]));

/** Remembers a correction. Going back to the usual category forgets it, so "undo" leaves nothing behind. */
const learn = async (database, userId, title, category) => {
  const merchant = merchantOf(title);
  if (merchant.length < 2) return;
  if (usualCategory(title) === category) await rules.remove(database, userId, merchant);
  else await rules.save(database, userId, merchant, category);
};

/** A new name we have no category for: the first choice made for it is kept. */
const learnNew = async (userId, title, category) => {
  if (category === "Other" || usualCategory(title) !== "Other") return;
  if (!(merchantOf(title) in (await learned(userId)))) await learn(db, userId, title, category);
};

module.exports = { learned, learn, learnNew };
