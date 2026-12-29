const express = require("express");

const holdings = require("../services/holdingService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();
const recordId = (req) => parse(schemas.recordId, req.params).id;

router.get("/", asyncHandler(async (req, res) => {
  const list = await holdings.list(req.user.id);
  success(res, { count: list.length, investments: list });
}));

router.post("/", asyncHandler(async (req, res) => {
  const holding = parse(schemas.newHolding, req.body);
  success(res, await holdings.create(req.user.id, holding, req.today), "Investment created successfully", 201);
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const changes = parse(schemas.holdingChanges, req.body);
  success(res, await holdings.update(req.user.id, recordId(req), changes), "Investment updated successfully");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await holdings.remove(req.user.id, recordId(req));
  success(res, null, "Investment deleted successfully");
}));

module.exports = router;
