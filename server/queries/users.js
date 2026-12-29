const changes = require("./changes");

const COLUMNS = {
  name: "name",
  email: "email",
  monthlyIncome: "monthly_income",
  currency: "currency",
  employmentType: "employment_type",
  onboardingCompleted: "onboarding_completed",
  dateOfBirth: "date_of_birth",
  passwordHash: "password_hash",
  recoveryHash: "recovery_hash",
  demoUntil: "demo_until"
};

const FIELDS = Object.entries(COLUMNS)
  .map(([field, column]) => `u.${column} as "${field}"`)
  .concat("u.id")
  .join(", ");

const first = async (rows) => (await rows)[0];

module.exports = {
  FIELDS,

  /** Undefined when the email is already taken. */
  create: (db, user) =>
    first(
      db.query(
        `insert into users as u (name, email, password_hash, recovery_hash, date_of_birth)
         values ($1, $2, $3, $4, $5)
         on conflict (email) do nothing
         returning ${FIELDS}`,
        [user.name, user.email, user.passwordHash, user.recoveryHash, user.dateOfBirth]
      )
    ),

  findByEmail: (db, email) =>
    first(db.query(`select ${FIELDS} from users u where email = $1`, [email])),

  update: async (db, id, values) => {
    const { sql, params } = changes(COLUMNS, values, 2);
    if (!sql) {
      return first(db.query(`select ${FIELDS} from users u where id = $1`, [id]));
    }
    return first(
      db.query(`update users as u set ${sql} where id = $1 returning ${FIELDS}`, [id, ...params])
    );
  },

  /** Works once per code: the same statement checks the old code and replaces it. */
  resetWithRecoveryCode: (db, { email, oldHash, newHash, passwordHash }) =>
    first(
      db.query(
        `update users as u set password_hash = $4, recovery_hash = $3
         where email = $1 and recovery_hash = $2
         returning ${FIELDS}`,
        [email, oldHash, newHash, passwordHash]
      )
    ),

  removeOldDemos: (db) => db.query("delete from users where demo_until <= now()"),

  remove: (db, id) => db.query("delete from users where id = $1", [id])
};
