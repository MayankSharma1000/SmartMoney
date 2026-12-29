const express = require("express");

const { buildDashboard } = require("../services/dashboardService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/summary", asyncHandler(async (req, res) => {
  success(res, await buildDashboard(req.user, req.today));
}));

module.exports = router;
