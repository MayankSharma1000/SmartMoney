const { rateLimit } = require("express-rate-limit");

const db = require("../db");
const attempts = require("../queries/attempts");
const { hash } = require("../utils/secrets");

const WINDOW_MS = 15 * 60 * 1000;

/** Keeps the counts in the database, so every copy of the server sees them. */
const countsFor = (name) => {
  const keyOf = (address) => hash(`${name}:${address}`);
  return {
    localKeys: false,
    async increment(address) {
      const { hits, resetsAt } = await attempts.add(db, keyOf(address), WINDOW_MS);
      return { totalHits: hits, resetTime: new Date(resetsAt) };
    },
    decrement: (address) => attempts.takeBack(db, keyOf(address)),
    resetKey: (address) => attempts.clear(db, keyOf(address))
  };
};

const createLimiter = (name, options) =>
  rateLimit({
    windowMs: WINDOW_MS,
    store: countsFor(name),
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
const passwordLimiter = createLimiter("password", {
  limit: 10,
  skipSuccessfulRequests: true
});

const registerLimiter = createLimiter("register", { limit: 20 });

/* High enough for a class or an office sharing one connection. */
const demoLimiter = createLimiter("demo", { limit: 100 });

module.exports = { passwordLimiter, registerLimiter, demoLimiter };
