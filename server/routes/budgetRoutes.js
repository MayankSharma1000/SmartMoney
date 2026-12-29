const express = require("express");

const budgets = require("../services/budgetService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await budgets.current(req.user.id, req.today));
}));

router.post("/", asyncHandler(async (req, res) => {
  const budget = parse(schemas.budget, req.body);
  success(res, await budgets.save(req.user.id, budget, req.today), "Budget saved successfully");
}));

module.exports = router;
