const express = require("express");

const moneyPlan = require("../services/moneyPlanService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await moneyPlan.build(req.user, req.today));
}));

router.put("/", asyncHandler(async (req, res) => {
  success(res, await moneyPlan.save(req.user, req.today, parse(schemas.moneyPlan, req.body)), "Saved");
}));

module.exports = router;
