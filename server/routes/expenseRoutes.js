const express = require("express");

const expenses = require("../services/expenseService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();
const recordId = (req) => parse(schemas.recordId, req.params).id;

router.get("/", asyncHandler(async (req, res) => {
  const search = parse(schemas.expenseSearch, req.query);
  success(res, await expenses.list(req.user.id, search, req.today));
}));

router.get("/export", asyncHandler(async (req, res) => {
  success(res, { expenses: await expenses.all(req.user.id, req.today) });
}));

router.post("/", asyncHandler(async (req, res) => {
  const expense = parse(schemas.newExpense, req.body);
  success(res, await expenses.create(req.user.id, expense, req.today), "Expense created successfully", 201);
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const changes = parse(schemas.expenseChanges, req.body);
  success(res, await expenses.update(req.user.id, recordId(req), changes), "Expense updated successfully");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await expenses.remove(req.user.id, recordId(req));
  success(res, null, "Expense deleted successfully");
}));

module.exports = router;
