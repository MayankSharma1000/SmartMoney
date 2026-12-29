const jwt = require("jsonwebtoken");

/* `v` ties the token to the current password; changing it ends older logins. */
const generateToken = (user) =>
  jwt.sign(
    { id: user._id, v: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );

module.exports = generateToken;
