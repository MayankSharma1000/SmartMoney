const Expense = require("../models/Expense");
const { postDueBills } = require("../services/recurringService");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/apiResponse");
const { roundMoney } = require("../utils/money");

/* ========================= */
/* ADD EXPENSE */
/* ========================= */
const addExpense = asyncHandler(async (req, res) => {
    const {
      title,
      category,
      amount,
      date,
      note,
      paymentMethod
    } = req.body;

    const expenseAmount =
      roundMoney(amount);

    if (!title || !category) {
      return res.status(400).json({
        success: false,
        message: "Title and category are required"
      });
    }

    if (
      !Number.isFinite(expenseAmount) ||
      expenseAmount < 0.01
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid expense amount"
      });
    }

    let normalizedDate;

    if (date) {
      normalizedDate = new Date(date);

      if (
        Number.isNaN(
          normalizedDate.getTime()
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid expense date"
        });
      }
    }

    const expense = await Expense.create({
      user: req.user._id,
      title,
      category,
      amount: expenseAmount,
      date: normalizedDate || req.today,
      note,
      paymentMethod
    });

    return ApiResponse.success(
      res,
      expense,
      "Expense created successfully",
      201
    );
});

/* ========================= */
/* GET USER EXPENSES */
/* ========================= */

const getExpenses = asyncHandler(async (req, res) => {
    await postDueBills(req.user._id, req.today);

    const expenses = await Expense.find({
      user: req.user._id
    })
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return ApiResponse.success(
      res,
      {
        count: expenses.length,
        expenses
      },
      "Expenses fetched successfully"
    );
});

/* ========================= */
/* UPDATE EXPENSE */
/* ========================= */

const updateExpense = asyncHandler(async (req, res) => {
    const allowedFields = [
      "title",
      "category",
      "amount",
      "date",
      "note",
      "paymentMethod"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.amount !== undefined) {
      const normalizedAmount =
        roundMoney(updates.amount);

      if (
        !Number.isFinite(normalizedAmount) ||
        normalizedAmount < 0.01
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid expense amount"
        });
      }

      updates.amount =
        normalizedAmount;
    }

    if (updates.date !== undefined) {
      const normalizedDate =
        new Date(updates.date);

      if (
        Number.isNaN(
          normalizedDate.getTime()
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid expense date"
        });
      }

      updates.date = normalizedDate;
    }

    const updatedExpense =
      await Expense.findOneAndUpdate(
        {
          _id: req.params.id,
          user: req.user._id
        },
        {
          $set: updates
        },
        {
          returnDocument: "after",
          runValidators: true
        }
      );

    if (!updatedExpense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found"
      });
    }

    return ApiResponse.success(
      res,
      updatedExpense,
      "Expense updated successfully"
    );
});

/* ========================= */
/* DELETE EXPENSE */
/* ========================= */

const deleteExpense = asyncHandler(async (req, res) => {
    const expense = await Expense.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found"
      });
    }

    await expense.deleteOne();

    return ApiResponse.success(
      res,
      null,
      "Expense deleted successfully"
    );
});

module.exports = {
  addExpense,
  getExpenses,
  updateExpense,
  deleteExpense
};
