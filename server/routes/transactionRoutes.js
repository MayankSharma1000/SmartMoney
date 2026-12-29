const express = require("express");

const { learned } = require("../services/categoryService");
const transactions = require("../services/transactionService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();
const recordId = (req) => parse(schemas.recordId, req.params).id;

router.get("/", asyncHandler(async (req, res) => {
  const search = parse(schemas.transactionSearch, req.query);
  success(res, await transactions.list(req.user.id, search, req.today));
}));

router.get("/export", asyncHandler(async (req, res) => {
  success(res, { transactions: await transactions.all(req.user.id, req.today) });
}));

/* The categories this person has chosen for names we did not know, or got wrong. */
router.get("/learned", asyncHandler(async (req, res) => {
  success(res, await learned(req.user.id));
}));

router.post("/", asyncHandler(async (req, res) => {
  const record = parse(schemas.newTransaction, req.body);
  success(res, await transactions.create(req.user.id, record, req.today), "Added", 201);
}));

router.patch("/categories", asyncHandler(async (req, res) => {
  const { changes } = parse(schemas.categoryChanges, req.body);
  success(res, await transactions.setCategories(req.user.id, changes), "Saved");
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const changes = parse(schemas.transactionChanges, req.body);
  success(res, await transactions.update(req.user.id, recordId(req), changes), "Saved");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await transactions.remove(req.user.id, recordId(req));
  success(res, null, "Deleted");
}));

module.exports = router;
