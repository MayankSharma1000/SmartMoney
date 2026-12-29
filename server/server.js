require("dotenv").config({ quiet: true });

const app = require("./app");
const db = require("./db");

const PORT = process.env.PORT || 5500;

const start = async () => {
  await db.connect();

  const server = app.listen(PORT, () => {
    console.log(`SmartMoney server running on port ${PORT}`);
  });

  /* Close the database cleanly. SIGUSR2 is how nodemon asks for a restart. */
  for (const signal of ["SIGINT", "SIGTERM", "SIGUSR2"]) {
    process.once(signal, async () => {
      server.close();
      await db.close().catch(() => {});
      process.exit(0);
    });
  }
};

start().catch((error) => {
  console.error(`SmartMoney could not start: ${error.message}`);
  process.exit(1);
});
