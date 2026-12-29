const db = require("../db");
const bills = require("../queries/recurring");
const transactions = require("../queries/transactions");
const { kindOf } = require("../../shared/options.mjs");
const { addDays, addMonths } = require("../utils/calendar");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");

/* Bills older than this are skipped rather than added to the history. */
const CATCH_UP_MONTHS = 12;

const MONTHS_PER_PERIOD = { Monthly: 1, Quarterly: 3, Yearly: 12 };

const EXPENSE_CATEGORY = {
  Subscription: "Entertainment",
  Education: "Education",
  Health: "Health",
  Other: "Other"
};

const transactionCategory = (category) =>
  kindOf(category) === "income" ? category : EXPENSE_CATEGORY[category] || "Bills";

const nextDate = (date, frequency, dueDay) =>
  frequency === "Weekly"
    ? addDays(date, 7)
    : addMonths(date, MONTHS_PER_PERIOD[frequency], dueDay);

/** Records every bill due up to `today` as an expense and moves its due date on. */
const postDueBills = async (userId, today) => {
  if (!(await bills.anyDue(db, userId, today))) return;

  const oldest = addMonths(today, -CATCH_UP_MONTHS);

  await db.transaction(async (tx) => {
    for (const bill of await bills.lockDue(tx, userId, today)) {
      let due = bill.nextDueDate;

      while (due <= today) {
        if (due >= oldest) {
          await transactions.addBillPayment(tx, bill, {
            date: due,
            kind: kindOf(bill.category),
            category: transactionCategory(bill.category),
            days: bill.frequency === "Weekly" ? 3 : 5
          });
        }
        due = nextDate(due, bill.frequency, bill.dueDay);
      }

      await bills.moveTo(tx, bill.id, due);
    }
  });
};

const toPublic = ({ userId, dueDay, ...bill }) => ({
  ...bill,
  amount: fromPaise(bill.amount)
});

/** Every day a bill falls due after `today` and before `end`. */
const datesBefore = (bill, today, end) => {
  const dates = [];
  for (
    let due = bill.nextDueDate;
    due < end;
    due = nextDate(due, bill.frequency, bill.dueDay)
  ) {
    if (due > today) dates.push(due);
  }
  return dates;
};

module.exports = {
  datesBefore,
  nextDate,
  postDueBills,

  async create(userId, bill, today) {
    const { id } = await bills.create(db, userId, { ...bill, amount: toPaise(bill.amount) });

    /* A bill due today or earlier is recorded straight away. */
    await postDueBills(userId, today);
    return toPublic(await bills.find(db, userId, id));
  },

  async list(userId, today) {
    await postDueBills(userId, today);
    return (await bills.list(db, userId)).map(toPublic);
  },

  async update(userId, id, bill, today) {
    const { nextDueDate } = bill;
    const updated = await bills.update(db, userId, id, {
      ...bill,
      amount: toPaise(bill.amount),
      dueDay: Number(nextDueDate.slice(8))
    });
    if (!updated) throw fail(404, "Recurring expense not found");

    await postDueBills(userId, today);
    return toPublic(await bills.find(db, userId, id));
  },

  async remove(userId, id) {
    if (!(await bills.remove(db, userId, id))) throw fail(404, "Recurring expense not found");
  }
};
