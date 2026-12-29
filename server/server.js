require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5500;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing. Add it to .env before starting.");
    process.exit(1);
  }

  await connectDB();

  app.listen(PORT, () => {
    console.log(
      `SmartMoney server running on port ${PORT}`
    );
  });
};

startServer();
