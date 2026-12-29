/** Passes a failed promise to the error handler, which Express 4 does not do itself. */
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

module.exports = asyncHandler;
