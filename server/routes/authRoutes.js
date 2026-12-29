const express = require("express");

const { demoLimiter, passwordLimiter, registerLimiter } = require("../middleware/credentialLimiter");
const { protect, readToken, setSession, clearSession } = require("../middleware/session");
const auth = require("../services/authService");
const demo = require("../services/demoService");
const sessions = require("../services/sessionService");
const asyncHandler = require("../utils/asyncHandler");
const parse = require("../utils/parse");
const schemas = require("../../shared/schemas.mjs");

const router = express.Router();

const reply = (req, res, user, { status = 200, ...extra } = {}) =>
  res.status(status).json({ success: true, user: auth.toPublic(user, req.today), ...extra });

/** Who is logged in. "Nobody" is a normal answer here, not an error. */
router.get("/me", asyncHandler(async (req, res) => {
  const token = readToken(req);
  const user = token && (await sessions.findUser(token));

  res.json({ success: true, user: user ? auth.toPublic(user, req.today) : null });
}));

router.post("/register", registerLimiter, asyncHandler(async (req, res) => {
  const input = parse(schemas.register, req.body);
  const { user, recoveryCode, session } = await auth.register(input, req.today);

  setSession(res, session);
  reply(req, res, user, { status: 201, recoveryCode });
}));

router.post("/login", passwordLimiter, asyncHandler(async (req, res) => {
  const { user, session } = await auth.login(parse(schemas.login, req.body));

  setSession(res, session);
  reply(req, res, user);
}));

/** Opens a private copy of the sample data. Nothing about the visitor is stored. */
router.post("/demo", demoLimiter, asyncHandler(async (req, res) => {
  const { user, session } = await demo.open(parse(schemas.demo, req.body).as, req.today);

  setSession(res, session);
  reply(req, res, user, { status: 201 });
}));

router.post("/recover", passwordLimiter, asyncHandler(async (req, res) => {
  const { user, recoveryCode, session } = await auth.recover(parse(schemas.recover, req.body));

  setSession(res, session);
  reply(req, res, user, { recoveryCode });
}));

router.post("/logout", asyncHandler(async (req, res) => {
  const token = readToken(req);
  if (token) await sessions.end(token);

  clearSession(res);
  res.json({ success: true });
}));

router.patch("/onboarding", protect, asyncHandler(async (req, res) => {
  const answers = parse(schemas.onboarding, req.body);
  reply(req, res, await auth.completeOnboarding(req.user, answers), {
    message: "Onboarding completed successfully"
  });
}));

router.patch("/profile", protect, asyncHandler(async (req, res) => {
  const changes = parse(schemas.profile, req.body);
  reply(req, res, await auth.updateProfile(req.user, changes), {
    message: "Profile updated successfully"
  });
}));

router.patch("/date-of-birth", protect, asyncHandler(async (req, res) => {
  const input = parse(schemas.birthday, req.body);
  reply(req, res, await auth.addDateOfBirth(req.user, input, req.today));
}));

router.patch("/password", protect, passwordLimiter, asyncHandler(async (req, res) => {
  const input = parse(schemas.passwordChange, req.body);

  setSession(res, await auth.changePassword(req.user, input));
  res.json({ success: true, message: "Password changed successfully" });
}));

router.post("/recovery-code", protect, passwordLimiter, asyncHandler(async (req, res) => {
  const input = parse(schemas.passwordOnly, req.body);
  res.json({ success: true, recoveryCode: await auth.replaceRecoveryCode(req.user, input) });
}));

router.delete("/account", protect, passwordLimiter, asyncHandler(async (req, res) => {
  await auth.deleteAccount(req.user, parse(schemas.accountDeletion, req.body));

  clearSession(res);
  res.json({ success: true, message: "Account deleted successfully" });
}));

module.exports = router;
