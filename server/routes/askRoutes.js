const express = require("express");

const { ask } = require("../services/askService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.post("/", asyncHandler(async (req, res) => {
  const { question } = parse(schemas.question, req.body);
  success(res, await ask(req.user, req.today, question));
}));

module.exports = router;
