/*
 * Copies your old MongoDB records into the new database. MongoDB is only read.
 *
 *   npm run import:mongo             copy, compare totals and save
 *   npm run import:mongo -- --check  do everything except saving
 */
require("dotenv").config({ quiet: true });

const { MongoClient } = require("mongodb");

const db = require("../server/db");
const { importFromMongo, COLLECTIONS } = require("../server/import/mongoImport");

const CHECK_ONLY = process.argv.includes("--check");
const MONGO_URI = process.env.MONGO_URI;

const readMongo = async () => {
  const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const source = client.db();
    const lists = await Promise.all(
      COLLECTIONS.map((name) => source.collection(name).find().toArray())
    );
    return Object.fromEntries(COLLECTIONS.map((name, i) => [name, lists[i]]));
  } finally {
    await client.close();
  }
};

/** Thrown to undo a finished import when only checking. */
class CheckFinished extends Error {
  constructor(report) {
    super("Check finished");
    this.report = report;
  }
}

const run = (source) =>
  CHECK_ONLY
    ? db
        .transaction(async (tx) => {
          const inside = { transaction: (work) => work(tx) };
          throw new CheckFinished(await importFromMongo(inside, source));
        })
        .catch((error) => {
          if (error instanceof CheckFinished) return error.report;
          throw error;
        })
    : importFromMongo(db, source);

const main = async () => {
  if (!MONGO_URI) throw new Error("MONGO_URI is missing from .env.");

  const source = await readMongo();
  if (!source.users.length) throw new Error("No users found in that MongoDB database.");

  await db.connect();
  const { imported, skipped, withoutOwner } = await run(source);

  imported.forEach((tables, i) => {
    console.log(`\nUser ${i + 1}: rows / totals in paise, the same before and after`);
    console.table(tables);
  });
  console.log(`${CHECK_ONLY ? "Checked, nothing saved" : "Imported"}: ${imported.length} users.`);
  if (skipped) console.log(`Skipped ${skipped} users who are already in the new database.`);
  if (withoutOwner) {
    console.log(`Left out ${withoutOwner} records whose user no longer exists in MongoDB.`);
  }
};

main()
  .catch((error) => {
    console.error(`Nothing was imported. ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => db.close());
