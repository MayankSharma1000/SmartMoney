const express = require("express");

const {
  registerUser,
  loginUser,
  completeOnboarding,
  updateProfile,
  changePassword,
  deleteAccount,
} = require("../controllers/authController");

const {
  protect,
} = require("../middleware/authMiddleware");

const {
  passwordLimiter,
  registerLimiter,
} = require("../middleware/credentialLimiter");

const router = express.Router();

router.post(
  "/register",
  registerLimiter,
  registerUser
);

router.post(
  "/login",
  passwordLimiter,
  loginUser
);

router.patch(
  "/onboarding",
  protect,
  completeOnboarding
);

router.patch(
  "/profile",
  protect,
  updateProfile
);

router.patch(
  "/password",
  protect,
  passwordLimiter,
  changePassword
);

router.delete(
  "/account",
  protect,
  passwordLimiter,
  deleteAccount
);

module.exports = router;
