const express = require("express");

const wealth = require("../services/wealthService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();
const recordId = (req) => parse(schemas.recordId, req.params).id;

router.post("/", asyncHandler(async (req, res) => {
  success(res, await wealth.createDebt(req.user.id, parse(schemas.debt, req.body)), "Added", 201);
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const changes = parse(schemas.debtChanges, req.body);
  success(res, await wealth.updateDebt(req.user.id, recordId(req), changes), "Saved");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await wealth.removeDebt(req.user.id, recordId(req));
  success(res, null, "Deleted");
}));

module.exports = router;
