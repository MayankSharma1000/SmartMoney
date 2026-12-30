const express = require("express");

const learn = require("../services/learnService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.js");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await learn.progress(req.user));
}));

router.put("/quick/:question", asyncHandler(async (req, res) => {
  const answer = parse(schemas.quickAnswer, req.body);
  await learn.answerQuick(req.user, req.today, req.params.question, answer);
  success(res, null, "Saved");
}));

/* Starts the quick questions again from the first one. */
router.delete("/quick", asyncHandler(async (req, res) => {
  await learn.forgetQuick(req.user);
  success(res, null, "Deleted");
}));

router.put("/:lesson", asyncHandler(async (req, res) => {
  const result = parse(schemas.quizResult, req.body);
  success(res, await learn.finish(req.user, req.today, req.params.lesson, result), "Saved");
}));

module.exports = router;
