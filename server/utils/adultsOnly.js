const { accountTypeOn } = require("../../shared/age.js");
const fail = require("./fail");

/** Stops a teen account from using something made for adults. */
module.exports = (user, today) => {
  if (accountTypeOn(user.dateOfBirth, today) === "teen") throw fail(403, "This is for adult accounts");
};
