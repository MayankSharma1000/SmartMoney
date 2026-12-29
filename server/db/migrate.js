const fs = require("node:fs");
const path = require("node:path");

const FOLDER = path.join(__dirname, "migrations");

/* Any fixed number works; it makes two servers starting together take turns. */
const LOCK = 7236410;

/** Runs each new file in `migrations` once, in name order, all or nothing. */
const migrate = (db) =>
  db.transaction(async (tx) => {
    await tx.query("select pg_advisory_xact_lock($1)", [LOCK]);
    await tx.exec(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())"
    );

    const done = new Set(
      (await tx.query("select name from schema_migrations")).map((row) => row.name)
    );
    const files = fs.readdirSync(FOLDER).filter((name) => name.endsWith(".sql")).sort();

    for (const name of files) {
      if (done.has(name)) continue;
      await tx.exec(fs.readFileSync(path.join(FOLDER, name), "utf8"));
      await tx.query("insert into schema_migrations (name) values ($1)", [name]);
    }
  });

module.exports = migrate;
