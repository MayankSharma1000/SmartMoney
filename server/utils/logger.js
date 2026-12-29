const winston = require("winston");

/* Vercel keeps what is printed, and its disk cannot be written to. */
const files = process.env.VERCEL
  ? []
  : [
      new winston.transports.File({ filename: "logs/app.log" }),
      new winston.transports.File({ level: "error", filename: "logs/error.log" })
    ];

module.exports = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  silent: process.env.NODE_ENV === "test",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message }) => `${timestamp} [${level.toUpperCase()}] ${message}`)
  ),
  transports: [new winston.transports.Console(), ...files]
});
