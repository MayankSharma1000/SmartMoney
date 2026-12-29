const db = require("../db");
const transactions = require("../queries/transactions");
const { postDueBills } = require("./recurringService");
const { kindOf } = require("../../shared/options.mjs");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const toPublic = (record) => ({ ...record, amount: fromPaise(record.amount) });

module.exports = {
  create: async (userId, record, today) =>
    toPublic(
      await transactions.create(db, userId, {
        ...record,
        kind: kindOf(record.category),
        amount: toPaise(record.amount),
        date: record.date || today
      })
    ),

  /** One page of records, with totals for everything that matches the filters. */
  async list(userId, { page, limit, ...filters }, today) {
    await postDueBills(userId, today);

    const { count, spent, received, highest, days } = await transactions.totals(db, userId, filters);
    const pages = Math.max(1, Math.ceil(count / limit));
    const shown = Math.min(page, pages);
    const rows = count
      ? await transactions.list(db, userId, filters, { limit, offset: (shown - 1) * limit })
      : [];

    return {
      transactions: rows.map(toPublic),
      count,
      page: shown,
      pages,
      totals: {
        amount: fromPaise(spent),
        received: fromPaise(received),
        highest: fromPaise(highest),
        perSpendingDay: days ? fromPaise(Math.round(spent / days)) : 0
      }
    };
  },

  /** Every record, for a report. */
  async all(userId, today) {
    await postDueBills(userId, today);
    return (await transactions.list(db, userId)).map(toPublic);
  },

  async update(userId, id, changes) {
    const record = await transactions.update(db, userId, id, {
      ...changes,
      ...(changes.category && { kind: kindOf(changes.category) }),
      ...(changes.amount !== undefined && { amount: toPaise(changes.amount) })
    });
    if (!record) throw fail(404, "Transaction not found");
    return toPublic(record);
  },

  /** Changes all of them or, if one is missing, none. */
  setCategories: (userId, changes) =>
    db.transaction(async (tx) => {
      const wanted = changes.map((change) => ({ ...change, kind: kindOf(change.category) }));
      const changed = await transactions.setCategories(tx, userId, wanted);

      if (changed.length !== new Set(changes.map((change) => change.id)).size) {
        throw fail(404, "Transaction not found");
      }
      return { changed: changed.length };
    }),

  async remove(userId, id) {
    if (!(await transactions.remove(db, userId, id))) throw fail(404, "Transaction not found");
  }
};
