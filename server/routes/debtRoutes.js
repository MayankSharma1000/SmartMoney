const express = require("express");

const debts = require("../services/debtService");
const adultsOnly = require("../utils/adultsOnly");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.js");

const router = express.Router();
const recordId = (req) => parse(schemas.recordId, req.params).id;

router.use((req, res, next) => {
  adultsOnly(req.user, req.today);
  next();
});

/* Every debt, the plan to clear them, and spending that could be cut to pay faster. */
router.get("/plan", asyncHandler(async (req, res) => {
  success(res, await debts.build(req.user.id, req.today));
}));

router.put("/plan", asyncHandler(async (req, res) => {
  success(res, await debts.savePlan(req.user.id, req.today, parse(schemas.debtPlan, req.body)), "Saved");
}));

router.post("/", asyncHandler(async (req, res) => {
  success(res, await debts.create(req.user.id, parse(schemas.debt, req.body)), "Added", 201);
}));

router.post("/:id/payments", asyncHandler(async (req, res) => {
  const payment = parse(schemas.debtPayment, req.body);
  success(res, await debts.pay(req.user.id, recordId(req), req.today, payment), "Saved");
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const changes = parse(schemas.debtChanges, req.body);
  success(res, await debts.update(req.user.id, recordId(req), changes), "Saved");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await debts.remove(req.user.id, recordId(req));
  success(res, null, "Deleted");
}));

module.exports = router;
