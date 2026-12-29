const express = require("express");

const alerts = require("../services/alertService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await alerts.alerts(req.user.id, req.today));
}));

router.post("/dismiss", asyncHandler(async (req, res) => {
  await alerts.dismiss(req.user.id, parse(schemas.alertKey, req.body).key);
  success(res, null, "Saved");
}));

router.post("/restore", asyncHandler(async (req, res) => {
  await alerts.restore(req.user.id, parse(schemas.alertKey, req.body).key);
  success(res, null, "Saved");
}));

module.exports = router;
