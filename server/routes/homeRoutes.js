const express = require("express");

const { buildHome } = require("../services/homeService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await buildHome(req.user, req.today));
}));

module.exports = router;
