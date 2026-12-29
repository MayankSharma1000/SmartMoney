const logger = require("../utils/logger");

const readable = (field) =>
  field
    .replace(/([A-Z])/g, " $1")
    .toLowerCase()
    .replace(/^./, (letter) => letter.toUpperCase());

/** Turns one Mongoose field problem into a sentence a person can act on. */
const describeField = (problem) => {
  const field = readable(problem.path || "value");

  switch (problem.kind) {
    case "required":
      return `${field} is required.`;
    case "minlength":
      return `${field} must be at least ${problem.properties.minlength} characters.`;
    case "maxlength":
      return `${field} must be ${problem.properties.maxlength} characters or fewer.`;
    case "min":
      return `${field} is too small.`;
    case "user defined":
      return problem.message;
    default:
      return `${field} is not valid.`;
  }
};

/** Status and message that are safe to show, or null for an unexpected failure. */
const describe = (err) => {
  if (err.name === "ValidationError") {
    return [400, Object.values(err.errors).map(describeField).join(" ")];
  }
  if (err.name === "CastError") {
    return [400, `${err.path === "_id" ? "Id" : readable(err.path)} is not valid.`];
  }
  if (err.code === 11000) {
    return [409, "That already exists."];
  }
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

  return res.status(status).json({ success: false, message });
};

module.exports = errorHandler;
