const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No token provided."
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = await User.findById(decoded.id).select(
      "-password"
    );

    if (
      !req.user ||
      (decoded.v || 0) !== (req.user.tokenVersion || 0)
    ) {
      return res.status(401).json({
        success: false,
        message: "Please log in again."
      });
    }

    next();

  } catch (error) {

    /* A database problem is not the user being logged out. */
    if (!(error instanceof jwt.JsonWebTokenError)) return next(error);

    return res.status(401).json({
      success: false,
      message: "Please log in again."
    });

  }
};

module.exports = {
  protect
};