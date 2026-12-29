const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const errorHandler = require("./middleware/errorHandler");
const { protect } = require("./middleware/session");
const db = require("./db");
const asyncHandler = require("./utils/asyncHandler");
const { setToday } = require("./utils/calendar");
const fail = require("./utils/fail");

const app = express();

/* On Vercel, the visitor's address is in a header that Vercel itself sets. */
if (process.env.VERCEL) app.set("trust proxy", 1);

const allowedOrigins = [
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173"]),
  ...(process.env.CLIENT_URL || "").split(",").map((origin) => origin.trim()).filter(Boolean)
];

const hostOf = (origin) => (URL.canParse(origin) ? new URL(origin).host : null);

/* The login is a cookie, so other websites must not be able to use it. */
const checkOrigin = cors((req, done) => {
  const origin = req.get("Origin");
  const allowed =
    !origin || allowedOrigins.includes(origin) || hostOf(origin) === req.get("Host");

  done(allowed ? null : fail(403, "Not allowed by CORS"), { origin: true, credentials: true });
});

if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.use(helmet());
app.use(checkOrigin);

/* JSON only: a plain HTML form on another site cannot send it. */
app.use(express.json());
app.use(setToday);

app.get("/", (req, res) => {
  res.json({ success: true, message: "SmartMoney API is running" });
});

/** Says whether the API can reach its database. */
app.get("/api/health", asyncHandler(async (req, res) => {
  await db.query("select 1");
  res.json({ success: true, message: "SmartMoney is running" });
}));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/dashboard", protect, require("./routes/dashboardRoutes"));
app.use("/api/budget", protect, require("./routes/budgetRoutes"));
app.use("/api/transactions", protect, require("./routes/transactionRoutes"));
app.use("/api/ask", protect, require("./routes/askRoutes"));
app.use("/api/alerts", protect, require("./routes/alertRoutes"));
app.use("/api/home", protect, require("./routes/homeRoutes"));
app.use("/api/wealth", protect, require("./routes/wealthRoutes"));
app.use("/api/debts", protect, require("./routes/debtRoutes"));
app.use("/api/learn", protect, require("./routes/learnRoutes"));
app.use("/api/money-plan", protect, require("./routes/moneyPlanRoutes"));
app.use("/api/savings", protect, require("./routes/savingsRoutes"));
app.use("/api/investments", protect, require("./routes/investmentRoutes"));
app.use("/api/recurring-expenses", protect, require("./routes/recurringExpenseRoutes"));
app.use("/api/feedback", protect, require("./routes/feedbackRoutes"));

app.use(errorHandler);

module.exports = app;
