const logger = require("../utils/logger");

/** Status and message that are safe to show, or null for an unexpected failure. */
const describe = (err) => {
  if (err.type === "entity.too.large") {
    return [413, "That request is too large."];
  }
  if (err.type?.startsWith("entity.") || err.type === "encoding.unsupported") {
    return [400, "The request could not be read."];
  }
  if (err.statusCode && err.statusCode < 500) {
    return [err.statusCode, err.message];
  }
  return null;
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const known = describe(err);

  if (!known) logger.error(err.stack || err.message);

  const [status, message] = known || [
    500,
    "Something went wrong. Please try again."
  ];

  return res.status(status).json({
    success: false,
    message,
    ...(known && err.code && { code: err.code })
  });
};

module.exports = errorHandler;
