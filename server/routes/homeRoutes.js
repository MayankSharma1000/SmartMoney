const express = require("express");

const { alerts } = require("../services/alertService");
const { forecast } = require("../services/forecastService");
const { buildHome } = require("../services/homeService");
const { success } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", asyncHandler(async ({ user, today }, res) => {
  const home = await buildHome(user, today);
  const [ahead, found] = await Promise.all([forecast(user, today, 0, home), alerts(user.id, today)]);
  success(res, { ...home, forecast: ahead, alerts: found });
}));

module.exports = router;
