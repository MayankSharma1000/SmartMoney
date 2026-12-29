const express = require("express");

const goals = require("../services/goalService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();
const recordId = (req) => parse(schemas.recordId, req.params).id;

router.get("/", asyncHandler(async (req, res) => {
  const list = await goals.list(req.user.id);
  success(res, { count: list.length, goals: list });
}));

router.post("/", asyncHandler(async (req, res) => {
  const goal = parse(schemas.newGoal, req.body);
  success(res, await goals.create(req.user.id, goal), "Savings goal created successfully", 201);
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const changes = parse(schemas.goalChanges, req.body);
  success(res, await goals.update(req.user.id, recordId(req), changes, req.today), "Savings goal updated successfully");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await goals.remove(req.user.id, recordId(req));
  success(res, null, "Savings goal deleted successfully");
}));

module.exports = router;
