const express = require("express");

const recurring = require("../services/recurringService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await recurring.list(req.user.id, req.today));
}));

router.post("/", asyncHandler(async (req, res) => {
  const bill = parse(schemas.recurring, req.body);
  success(
    res,
    await recurring.create(req.user.id, bill, req.today),
    "Recurring expense created successfully",
    201
  );
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const { id } = parse(schemas.recordId, req.params);
  const bill = parse(schemas.recurring, req.body);
  success(res, await recurring.update(req.user.id, id, bill, req.today), "Saved");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await recurring.remove(req.user.id, parse(schemas.recordId, req.params).id);
  success(res, null, "Recurring expense deleted successfully");
}));

module.exports = router;
