const express = require("express");

const feedback = require("../services/feedbackService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  success(res, await feedback.list(req.user.id));
}));

router.post("/", asyncHandler(async (req, res) => {
  const { message } = parse(schemas.feedback, req.body);
  success(res, await feedback.create(req.user, message), "Feedback submitted successfully.", 201);
}));

module.exports = router;
