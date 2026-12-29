const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const savingsRoutes = require("./routes/savingsRoutes");
const investmentRoutes = require("./routes/investmentRoutes");
const recurringExpenseRoutes = require("./routes/recurringExpenseRoutes");
const aiRoutes = require("./routes/aiRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const adminRoutes = require("./routes/adminRoutes");

const errorHandler = require("./middleware/errorHandler");
const { setToday } = require("./utils/calendar");

const app = express();

/* ========================= */
/* LOGGING */
/* ========================= */

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

/* ========================= */
/* MIDDLEWARE */
/* ========================= */

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5501",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("Not allowed by CORS");
      error.statusCode = 403;

      return callback(error);
    },
    credentials: true
  })
);

app.use(helmet());

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true
  })
);

app.use(mongoSanitize());

app.use(setToday);

/* ========================= */
/* HEALTH CHECK */
/* ========================= */

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SmartMoney API is running"
  });
});

/* ========================= */
/* ROUTES */
/* ========================= */

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/budget", budgetRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/savings", savingsRoutes);
app.use("/api/investments", investmentRoutes);
app.use(
  "/api/recurring-expenses",
  recurringExpenseRoutes
);
app.use("/api/ai", aiRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/admin", adminRoutes);

/* ========================= */
/* ERROR HANDLER */
/* ========================= */

app.use(errorHandler);

module.exports = app;
