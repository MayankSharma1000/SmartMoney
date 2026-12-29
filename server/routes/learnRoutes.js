const express = require("express");

const learn = require("../services/learnService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await learn.progress(req.user));
}));

router.put("/:lesson", asyncHandler(async (req, res) => {
  const result = parse(schemas.quizResult, req.body);
  success(res, await learn.finish(req.user, req.today, req.params.lesson, result), "Saved");
}));

module.exports = router;
