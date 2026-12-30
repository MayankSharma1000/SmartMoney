const db = require("../db");
const transactions = require("../queries/transactions");
const { learn, learnNew } = require("./categoryService");
const { postDueBills } = require("./recurringService");
const { kindOf } = require("../../shared/options.js");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

const toPublic = (record) => ({ ...record, amount: fromPaise(record.amount) });

module.exports = {
  async create(userId, record, today) {
    const added = await transactions.create(db, userId, {
      ...record,
      kind: kindOf(record.category),
      amount: toPaise(record.amount),
      date: record.date || today
    });
    /* The app sends a record again when the first answer got lost. */
    const saved = added ?? (await transactions.update(db, userId, record.id, {}));
    if (!saved) throw fail(409, "This record could not be added. Please try again.");
    await learnNew(userId, saved.title, saved.category);
    return toPublic(saved);
  },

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
    const before = await transactions.update(db, userId, id, {});
    if (!before) throw fail(404, "Transaction not found");

    const record = await transactions.update(db, userId, id, {
      ...changes,
      ...(changes.category && { kind: kindOf(changes.category) }),
      ...(changes.amount !== undefined && { amount: toPaise(changes.amount) })
    });
    if (!record) throw fail(404, "Transaction not found");
    if (record.category !== before.category) await learn(db, userId, record.title, record.category);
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

      const merchants = new Map(changed.map(({ title, category }) => [title, category]));
      for (const [title, category] of merchants) await learn(tx, userId, title, category);
      return { changed: changed.length };
    }),

  async remove(userId, id) {
    if (!(await transactions.remove(db, userId, id))) throw fail(404, "Transaction not found");
  }
};
