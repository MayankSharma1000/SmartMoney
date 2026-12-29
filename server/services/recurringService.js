const crypto = require("crypto");
const mongoose = require("mongoose");

const Expense = require("../models/Expense");
const RecurringExpense = require("../models/RecurringExpense");
const { addDays, addMonths } = require("../utils/calendar");

/* Bills older than this are skipped rather than added to the history. */
const CATCH_UP_MONTHS = 12;

const MONTHS_PER_PERIOD = { Monthly: 1, Quarterly: 3, Yearly: 12 };

const EXPENSE_CATEGORY = {
  Subscription: "Entertainment",
  Education: "Education",
  Health: "Health",
  Other: "Other"
};

const nextDate = (date, frequency, dueDay) =>
  frequency === "Weekly"
    ? addDays(date, 7)
    : addMonths(date, MONTHS_PER_PERIOD[frequency] || 1, dueDay);

/* The same bill and day always give the same id, so MongoDB refuses a second copy. */
const paymentId = (billId, date) =>
  new mongoose.Types.ObjectId(
    crypto
      .createHash("sha256")
      .update(`${billId}:${date.toISOString()}`)
      .digest("hex")
      .slice(0, 24)
  );

/** True when the user already typed this payment in themselves. */
const enteredByHand = (bill, date) => {
  const days = bill.frequency === "Weekly" ? 3 : 5;

  return Expense.exists({
    user: bill.user,
    recurringExpense: null,
    title: bill.title,
    amount: bill.amount,
    date: { $gte: addDays(date, -days), $lte: addDays(date, days) }
  }).collation({ locale: "en", strength: 2 });
};

const addPayment = async (bill, date) => {
  if (await enteredByHand(bill, date)) return;

  try {
    await Expense.create({
      _id: paymentId(bill._id, date),
      user: bill.user,
      recurringExpense: bill._id,
      title: bill.title,
      category: EXPENSE_CATEGORY[bill.category] || "Bills",
      amount: bill.amount,
      paymentMethod: bill.paymentMethod,
      date
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
};

/** Records every bill due up to `today` as an expense and moves its due date on. */
const postDueBills = async (userId, today) => {
  const bills = await RecurringExpense.find({
    user: userId,
    isActive: true,
    nextDueDate: { $lt: addDays(today, 1) }
  }).lean();

  const oldest = addMonths(today, -CATCH_UP_MONTHS);

  await Promise.all(
    bills.map(async (bill) => {
      const dueDay = bill.dueDay || bill.nextDueDate.getUTCDate();
      let due = new Date(bill.nextDueDate);
      due.setUTCHours(0, 0, 0, 0);

      while (due <= today) {
        if (due >= oldest) await addPayment(bill, due);
        due = nextDate(due, bill.frequency, dueDay);
      }

      /* Only moves on if another request has not already done so. */
      await RecurringExpense.updateOne(
        { _id: bill._id, nextDueDate: bill.nextDueDate },
        { $set: { nextDueDate: due, dueDay } }
      );
    })
  );
};

module.exports = { postDueBills, nextDate };
