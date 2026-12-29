const crypto = require("node:crypto");

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");

const newSessionToken = () => crypto.randomBytes(32).toString("base64url");

/* No 0/O or 1/I/L, which are easy to mix up on paper. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** 20 letters and digits (about 99 bits), so it cannot be guessed: "ABCDE-FGHJK-..." */
const newRecoveryCode = () =>
  Array.from({ length: 4 }, () =>
    Array.from({ length: 5 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("")
  ).join("-");

/** Same hash however the person types it: spaces, dashes and small letters do not matter. */
const hashRecoveryCode = (code) => hash(code.toUpperCase().replace(/[^A-Z0-9]/g, ""));

module.exports = { hash, newSessionToken, newRecoveryCode, hashRecoveryCode };
