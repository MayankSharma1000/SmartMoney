const { check } = require("../../shared/schemas.mjs");
const fail = require("./fail");

/** Returns the checked input, or fails with a 400 that says what to fix. */
const parse = (schema, input) => {
  const { data, message } = check(schema, input);
  if (message) throw fail(400, message);
  return data;
};

module.exports = parse;
