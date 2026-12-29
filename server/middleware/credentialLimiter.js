const rateLimit = require("express-rate-limit");

const createLimiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () =>
      process.env.NODE_ENV === "test" &&
      process.env.TEST_RATE_LIMIT !== "on",
    message: {
      success: false,
      message: "Too many attempts. Please try again in 15 minutes."
    },
    ...options
  });

/** Wrong passwords only; successful requests are not counted. */
const passwordLimiter = createLimiter({
  limit: 10,
  skipSuccessfulRequests: true
});

const registerLimiter = createLimiter({ limit: 20 });

/* High enough for a class or an office sharing one connection. */
const demoLimiter = createLimiter({ limit: 100 });

module.exports = { passwordLimiter, registerLimiter, demoLimiter };
