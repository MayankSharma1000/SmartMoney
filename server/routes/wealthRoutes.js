const express = require("express");

const wealth = require("../services/wealthService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await wealth.build(req.user.id, req.today));
}));

module.exports = router;
