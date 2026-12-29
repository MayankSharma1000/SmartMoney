/** An error whose message is safe to show. `code` lets the app react to it. */
const fail = (statusCode, message, code) =>
  Object.assign(new Error(message), { statusCode, code });

module.exports = fail;
