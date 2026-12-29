const bcrypt = require("bcryptjs");

const db = require("../db");
const users = require("../queries/users");
const sessions = require("./sessionService");
const { accountTypeOn, ageOn, MINIMUM_AGE } = require("../../shared/age.mjs");
const fail = require("../utils/fail");
const { fromPaise, toPaise } = require("../utils/money");
const { hashRecoveryCode, newRecoveryCode } = require("../utils/secrets");

const HASH_ROUNDS = 10;
const hashPassword = (password) => bcrypt.hash(password, HASH_ROUNDS);

/* Compared when no account matches, so both cases take the same time. */
const NO_ACCOUNT = bcrypt.hashSync("no account", HASH_ROUNDS);

/** What the app may know about a user: never a hash. */
const toPublic = (user, today) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  monthlyIncome: fromPaise(user.monthlyIncome),
  currency: user.currency,
  employmentType: user.employmentType,
  onboardingCompleted: user.onboardingCompleted,
  dateOfBirth: user.dateOfBirth,
  accountType: accountTypeOn(user.dateOfBirth, today),
  hasRecoveryCode: Boolean(user.recoveryHash),
  isDemo: Boolean(user.demoUntil)
});

/**
 * Indian law needs a parent's verified approval before we keep a child's data.
 * That step does not exist yet, so nothing is saved for anyone under 18 unless
 * TEEN_ACCOUNTS=on, which is for development only.
 */
const checkAge = (dateOfBirth, today) => {
  if (dateOfBirth > today) throw fail(400, "Please enter your date of birth");

  if (ageOn(dateOfBirth, today) < MINIMUM_AGE) {
    throw fail(403, `You need to be ${MINIMUM_AGE} or older to use SmartMoney.`, "TOO_YOUNG");
  }
  if (accountTypeOn(dateOfBirth, today) === "teen" && process.env.TEEN_ACCOUNTS !== "on") {
    throw fail(
      403,
      "Accounts for ages 12 to 17 need a parent's approval, and that step is not ready yet. Nothing you typed was saved.",
      "PARENT_APPROVAL_NEEDED"
    );
  }
};

const register = async ({ name, email, password, dateOfBirth }, today) => {
  checkAge(dateOfBirth, today);

  const recoveryCode = newRecoveryCode();
  const passwordHash = await hashPassword(password);

  return db.transaction(async (tx) => {
    const user = await users.create(tx, {
      name,
      email,
      dateOfBirth,
      passwordHash,
      recoveryHash: hashRecoveryCode(recoveryCode)
    });
    if (!user) throw fail(400, "User already exists");

    return { user, recoveryCode, session: await sessions.start(user.id, tx) };
  });
};

const login = async ({ email, password }) => {
  const user = await users.findByEmail(db, email);
  const matches = await bcrypt.compare(password, user?.passwordHash || NO_ACCOUNT);

  if (!user || !matches) throw fail(401, "Invalid credentials");

  await sessions.removeExpired();
  return { user, session: await sessions.start(user.id) };
};

/** Sets a new password with the recovery code, which is then replaced. */
const recover = async ({ email, recoveryCode, newPassword }) => {
  const nextCode = newRecoveryCode();
  const passwordHash = await hashPassword(newPassword);

  return db.transaction(async (tx) => {
    const user = await users.resetWithRecoveryCode(tx, {
      email,
      passwordHash,
      oldHash: hashRecoveryCode(recoveryCode),
      newHash: hashRecoveryCode(nextCode)
    });
    if (!user) throw fail(400, "That email and recovery code do not match.");

    return { user, recoveryCode: nextCode, session: await sessions.restart(user.id, tx) };
  });
};

const requirePassword = async (user, password, message) => {
  if (!(await bcrypt.compare(password, user.passwordHash))) throw fail(400, message);
};

const changePassword = async (user, { currentPassword, newPassword }) => {
  await requirePassword(user, currentPassword, "Current password is incorrect");

  if (currentPassword === newPassword) {
    throw fail(400, "New password must be different from your current password");
  }

  const passwordHash = await hashPassword(newPassword);

  return db.transaction(async (tx) => {
    await users.update(tx, user.id, { passwordHash });
    return sessions.restart(user.id, tx);
  });
};

const replaceRecoveryCode = async (user, { password }) => {
  await requirePassword(user, password, "Password is incorrect");

  const recoveryCode = newRecoveryCode();
  await users.update(db, user.id, { recoveryHash: hashRecoveryCode(recoveryCode) });
  return recoveryCode;
};

const updateProfile = async (user, changes) => {
  /* A visitor must not be able to hold someone's real email address. */
  if (user.demoUntil && changes.email) throw fail(403, "The demo account has no email to change.");

  try {
    return await users.update(db, user.id, {
      ...changes,
      ...(changes.monthlyIncome !== undefined && {
        monthlyIncome: toPaise(changes.monthlyIncome)
      })
    });
  } catch (error) {
    /* 23505: the database refused a second account with this email. */
    if (error.code === "23505") throw fail(400, "That email address is already in use");
    throw error;
  }
};

const completeOnboarding = (user, answers) =>
  updateProfile(user, { ...answers, onboardingCompleted: true });

/** For accounts made before we asked. It cannot be changed later. */
const addDateOfBirth = async (user, { dateOfBirth }, today) => {
  if (user.dateOfBirth) throw fail(400, "Your date of birth is already saved.");
  checkAge(dateOfBirth, today);
  return users.update(db, user.id, { dateOfBirth });
};

const deleteAccount = async (user, { password }) => {
  await requirePassword(user, password, "Password is incorrect");
  await users.remove(db, user.id);
};

module.exports = {
  toPublic,
  register,
  login,
  recover,
  changePassword,
  replaceRecoveryCode,
  updateProfile,
  completeOnboarding,
  addDateOfBirth,
  deleteAccount
};
