const sessions = require("../services/sessionService");
const asyncHandler = require("../utils/asyncHandler");
const fail = require("../utils/fail");

const COOKIE = "sm_session";

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/"
});

const readToken = (req) =>
  req.headers.cookie?.match(/(?:^|;\s*)sm_session=([^;\s]+)/)?.[1];

const setSession = (res, { token, expiresAt }) =>
  res.cookie(COOKIE, token, { ...cookieOptions(), expires: expiresAt });

const clearSession = (res) => res.clearCookie(COOKIE, cookieOptions());

/** Lets a request through only with a live session, and sets `req.user`. */
const protect = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  req.user = token && (await sessions.findUser(token));

  if (!req.user) throw fail(401, "Please log in again.");
  next();
});

module.exports = { protect, readToken, setSession, clearSession };
