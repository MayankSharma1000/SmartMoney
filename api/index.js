/*
 * The whole API as one Vercel function. vercel.json sends every /api address here.
 * On a computer, server/server.js starts the same app instead.
 */
const app = require("../server/app");
const db = require("../server/db");
const logger = require("../server/utils/logger");

let connecting;

/* Once for each copy of the function. After a failure, the next visitor tries again. */
const connect = () => {
  connecting ??= db.connect().catch((error) => {
    connecting = undefined;
    throw error;
  });
  return connecting;
};

module.exports = async (req, res) => {
  try {
    await connect();

    /* Vercel may already have read the body, forms included. Only JSON is let through. */
    if ("body" in req) {
      const isJson = /^application\/json\b/i.test(req.headers["content-type"] ?? "");
      const body = isJson ? req.body : {};
      Object.defineProperty(req, "body", { value: body ?? {}, writable: true, configurable: true, enumerable: true });
      req._body = true;
    }
  } catch (error) {
    const unreadable = error.statusCode === 400;
    if (!unreadable) logger.error(`Could not connect to the database: ${error.message}`);

    res.statusCode = unreadable ? 400 : 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({
      success: false,
      message: unreadable ? "The request could not be read." : "SmartMoney is waking up. Please try again in a moment."
    }));
    return;
  }
  app(req, res);
};
