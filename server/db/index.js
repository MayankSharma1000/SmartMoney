/*
 * One small interface over two ways of running Postgres:
 *   DATABASE_URL set  -> that server (Neon, Docker, ...)
 *   otherwise         -> PGlite, real Postgres inside this process
 * `query` returns rows. `transaction` gives its callback the same interface.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const migrate = require("./migrate");
const logger = require("../utils/logger");

/* Whole numbers stay numbers, and a calendar day stays text ("2026-12-29"). */
const PARSERS = { 20: Number, 1082: (value) => value };

let current;

const openServer = (url) => {
  const { DatabaseError, Pool, types } = require("pg");
  const pool = new Pool({
    connectionString: url,
    max: 10,
    /* A lost connection gives an error within 10 seconds instead of hanging. */
    connectionTimeoutMillis: 10000,
    query_timeout: 10000,
    idleTimeoutMillis: 5000,
    keepAlive: true,
    types: { getTypeParser: (oid, format) => PARSERS[oid] || types.getTypeParser(oid, format) }
  });
  /* Closes idle connections before Vercel pauses the function. */
  if (process.env.VERCEL) require("@vercel/functions").attachDatabasePool(pool);
  pool.on("error", (error) => logger.error(`Database connection lost: ${error.message}`));

  const wrap = (client) => ({
    query: async (sql, values) => (await client.query(sql, values)).rows,
    exec: (sql) => client.query(sql)
  });

  return {
    ...wrap(pool),
    async transaction(work) {
      const client = await pool.connect();
      let lost = false;
      try {
        await client.query("begin");
        const result = await work(wrap(client));
        await client.query("commit");
        return result;
      } catch (error) {
        /* With the connection lost, Postgres undoes the work by itself. */
        lost = error.message === "Query read timeout";
        if (!lost) {
          await client.query("rollback").catch((problem) => {
            lost = !(problem instanceof DatabaseError);
          });
        }
        throw error;
      } finally {
        /* `true` closes a lost connection, so the next request gets a new one. */
        client.release(lost);
      }
    },
    close: () => pool.end()
  };
};

const isRunning = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};

/* Two processes writing to the same files would damage them. */
const lock = (dataDir) => {
  const file = `${dataDir}.lock`;
  const owner = Number(fs.existsSync(file) && fs.readFileSync(file, "utf8"));

  if (owner && owner !== process.pid && isRunning(owner)) {
    throw new Error(
      `The local database is already open in another process (${owner}). Stop it first.`
    );
  }
  fs.writeFileSync(file, String(process.pid));
  return () => fs.rmSync(file, { force: true });
};

const openLocal = async (dataDir) => {
  const { PGlite } = require("@electric-sql/pglite");
  let unlock = () => {};

  if (dataDir) {
    fs.mkdirSync(path.dirname(dataDir), { recursive: true });
    unlock = lock(dataDir);
  }

  const pglite = await PGlite.create({ dataDir, parsers: PARSERS });
  const wrap = (client) => ({
    query: async (sql, values) => (await client.query(sql, values)).rows,
    exec: (sql) => client.exec(sql)
  });

  return {
    ...wrap(pglite),
    transaction: (work) => pglite.transaction((tx) => work(wrap(tx))),
    async close() {
      await pglite.close();
      unlock();
    }
  };
};

/* In the home folder, because cloud sync can damage a live database. */
const defaultDataDir = () =>
  process.env.LOCAL_DB_DIR || path.join(os.homedir(), ".smartmoney", "database");

/** Opens the database and brings its tables up to date. */
const connect = async ({ url = process.env.DATABASE_URL, memory = false } = {}) => {
  if (!memory && !url && process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is missing.");
  }

  current = !memory && url
    ? openServer(url)
    : await openLocal(memory ? undefined : defaultDataDir());

  try {
    await migrate(current);
  } catch (error) {
    await module.exports.close().catch(() => {});
    throw error;
  }
  return module.exports;
};

const open = () => {
  if (!current) throw new Error("The database is not connected.");
  return current;
};

module.exports = {
  connect,
  query: (sql, values) => open().query(sql, values),
  exec: (sql) => open().exec(sql),
  transaction: (work) => open().transaction(work),
  async close() {
    await current?.close();
    current = undefined;
  }
};
