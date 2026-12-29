const Budget = require("../models/Budget");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/apiResponse");
const { roundMoney } = require("../utils/money");
const { MONTHS } = require("../utils/calendar");

const setBudget = asyncHandler(async (req, res) => {
    const { monthlyBudget, month, year } = req.body;

    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: "User not authorized"
      });
    }

    const budgetAmount = roundMoney(monthlyBudget);

    if (
      !Number.isFinite(budgetAmount) ||
      budgetAmount < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid monthly budget"
      });
    }

    const selectedMonth =
      month ||
      MONTHS[req.today.getUTCMonth()];

    if (!MONTHS.includes(selectedMonth)) {
      return res.status(400).json({
        success: false,
        message:
          "Please enter a valid budget month"
      });
    }

    const selectedYear =
      year === undefined ||
      year === null ||
      year === ""
        ? req.today.getUTCFullYear()
        : Number(year);

    if (
      !Number.isInteger(selectedYear) ||
      selectedYear < 2020 ||
      selectedYear > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid budget year"
      });
    }

    const budget = await Budget.findOneAndUpdate(
      {
        user: req.user._id,
        month: selectedMonth,
        year: selectedYear
      },
      {
        user: req.user._id,
        monthlyBudget: budgetAmount,
        month: selectedMonth,
        year: selectedYear
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true
      }
    );

    return ApiResponse.success(
      res,
      budget,
      "Budget saved successfully"
    );
});

const getBudget = asyncHandler(async (req, res) => {
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: "User not authorized"
      });
    }

    const month = MONTHS[req.today.getUTCMonth()];

    const year = req.today.getUTCFullYear();

    const budget = await Budget.findOne({
      user: req.user._id,
      month,
      year
    });

    return ApiResponse.success(
      res,
      budget,
      "Budget fetched successfully"
    );
});

module.exports = {
  setBudget,
  getBudget
};
