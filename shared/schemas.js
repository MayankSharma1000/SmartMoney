/* One definition of what each request may contain. The app shows the message it gives back. */
import * as z from "zod";

import {
  CURRENCIES, DEBT_TYPES, EMPLOYMENT_TYPES, EXPENSE_CATEGORIES, FREQUENCIES, GOAL_CATEGORIES,
  HOLDING_TYPES, INCOME_CATEGORIES, MONTHS, PAYMENT_METHODS, RECURRING_CATEGORIES, RECURRING_INCOME
} from "./options.js";

/* Far above any personal amount, and still exact when stored in paise. */
const MAX_AMOUNT = 1e12;

/* Postgres cannot store a zero byte in text. */
const NO_ZERO_BYTE = /^[^\0]*$/;

const text = (label, min, max) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`)
    .regex(NO_ZERO_BYTE, `${label} is not valid.`);

const optionalText = (label, max) =>
  z
    .string({ error: `${label} is not valid.` })
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .regex(NO_ZERO_BYTE, `${label} is not valid.`);

/** A number, or a number typed as text. Blank text is refused, not read as 0. */
const amount = (message, min = 0.01) =>
  z
    .union([z.number(), z.string().trim().min(1)], { error: message })
    .transform(Number)
    .refine((value) => value >= min && value <= MAX_AMOUNT, { error: message, abort: true });

const choice = (options, message) => z.enum(options, { error: message });

/** A real calendar day. Accepts YYYY-MM-DD or a full UTC timestamp; gives YYYY-MM-DD. */
const day = (message) =>
  z
    .string({ error: message })
    .regex(/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/, message)
    .transform((value) => value.slice(0, 10))
    .refine(
      (value) => {
        const date = new Date(`${value}T00:00:00Z`);
        return (
          !Number.isNaN(date.getTime()) &&
          date.toISOString().startsWith(value) &&
          value >= "1900-01-01" &&
          value <= "2200-12-31"
        );
      },
      { error: message }
    );

/** Forms send "" for a date left empty. */
const optionalDay = (message) =>
  z.preprocess((value) => (value === "" || value === null ? undefined : value), day(message).optional());

/* ---------- Accounts ---------- */

export const email = z
  .string({ error: "Invalid email format" })
  .trim()
  .toLowerCase()
  .max(254, "Invalid email format")
  .regex(/^[^\s@\0]+@[^\s@\0]+\.[^\s@\0]+$/, "Invalid email format");

/* bcrypt ignores everything after 72 bytes, so longer passwords are refused. */
export const newPassword = z
  .string({ error: "Password is required." })
  .regex(
    /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/,
    "Password must contain uppercase, lowercase, number and be 8+ characters."
  )
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    error: "Password is too long."
  });

const password = z
  .string({ error: "Password is required." })
  .min(1, "Password is required.")
  .max(200, "Password is not correct.");

const income = amount("Please enter a valid monthly income", 0);
const currency = choice(CURRENCIES, "Please select a supported currency");
const employmentType = choice(EMPLOYMENT_TYPES, "Please select a valid employment type");

export const dateOfBirth = day("Please enter your date of birth");

export const register = z.object({
  name: text("Name", 2, 60),
  email,
  password: newPassword,
  dateOfBirth
});

export const login = z.object({ email, password });

export const recover = z.object({
  email,
  recoveryCode: z
    .string({ error: "Recovery code is required." })
    .min(1, "Recovery code is required.")
    .max(100, "Recovery code is not correct."),
  newPassword
});

export const demo = z.object({
  as: choice(["teen", "adult"], "Please choose the teen or the adult demo")
});

export const birthday = z.object({ dateOfBirth });

export const onboarding = z.object({ monthlyIncome: income, currency, employmentType });

export const profile = z
  .object({ name: text("Name", 2, 60), email, monthlyIncome: income, currency, employmentType })
  .partial();

export const passwordChange = z.object({ currentPassword: password, newPassword });

export const passwordOnly = z.object({ password });

export const accountDeletion = z.object({
  confirmation: z.literal("DELETE", { error: 'Type "DELETE" to confirm account deletion' }),
  password
});

/* ---------- Money ---------- */

/* An expense, or money that came in: the category says which. */
const transaction = z.object({
  title: text("Title", 2, 100),
  category: choice([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES], "Please choose a valid category"),
  amount: amount("Please enter a valid amount"),
  date: optionalDay("Please enter a valid date"),
  note: optionalText("Note", 500),
  paymentMethod: choice(PAYMENT_METHODS, "Please enter a valid payment method")
});

/* The app chooses the id, so sending the same record twice adds it once. */
export const newTransaction = transaction.extend({
  id: z.uuid({ error: "Id is not valid." }).optional(),
  note: transaction.shape.note.default(""),
  paymentMethod: transaction.shape.paymentMethod.default("Cash")
});

export const transactionChanges = transaction
  .extend({ date: day("Please enter a valid date") })
  .partial();

/** Moves several records to another category at once, and moves them back for "undo". */
export const categoryChanges = z.object({
  changes: z
    .array(z.object({ id: z.uuid({ error: "Id is not valid." }), category: transaction.shape.category }))
    .min(1, "Please choose at least one record")
    .max(100, "Please choose 100 records or fewer")
});

/* "All" and blank both mean "do not filter". */
const filter = (schema) =>
  z.preprocess(
    (value) => (value === "" || value === "All" ? undefined : value),
    schema.optional()
  );

export const transactionSearch = z.object({
  page: z.coerce.number().int().min(1).max(1e6).default(1).catch(1),
  limit: z.coerce.number().int().min(1).max(100).default(10).catch(10),
  search: filter(optionalText("Search", 100)),
  kind: filter(choice(["expense", "income"], "Please choose money in or money out")),
  category: filter(transaction.shape.category),
  paymentMethod: filter(transaction.shape.paymentMethod),
  from: filter(day("Please enter a valid start date")),
  to: filter(day("Please enter a valid end date"))
});

const PLAN = "Please enter how much you plan to save";

export const recurring = z.object({
  title: text("Title", 2, 100),
  category: choice(
    [...RECURRING_CATEGORIES, ...RECURRING_INCOME],
    "Please enter a valid recurring expense category"
  ).default("Bills"),
  amount: amount("Please enter a valid recurring expense amount", 1),
  frequency: choice(FREQUENCIES, "Please enter a valid recurring expense frequency").default("Monthly"),
  nextDueDate: day("Please enter a valid next due date"),
  paymentMethod: choice(PAYMENT_METHODS, "Please enter a valid payment method").default("Auto Debit")
});

const SAVED = "Current amount must be between 0 and the target amount";

const goal = z.object({
  title: text("Title", 2, 100),
  targetAmount: amount("Please enter a valid target amount", 1),
  currentAmount: amount(SAVED, 0),
  targetDate: optionalDay("Please enter a valid target date"),
  category: choice(GOAL_CATEGORIES, "Please choose a valid goal category"),
  plan: z.preprocess((value) => (value === "" ? null : value), amount(PLAN, 1).nullable().optional()),
  planPeriod: choice(["week", "month"], "Please choose each week or each month").optional(),
  notes: optionalText("Notes", 500)
});

export const newGoal = goal.extend({
  currentAmount: z.preprocess((value) => (value === "" || value === null ? 0 : value), goal.shape.currentAmount.default(0)),
  category: goal.shape.category.default("Other"),
  notes: goal.shape.notes.default("")
}).refine((value) => value.currentAmount <= value.targetAmount, { error: SAVED });

export const goalChanges = goal
  .extend({ targetDate: day("Please enter a valid target date") })
  .partial();

const holding = z.object({
  name: text("Name", 2, 100),
  type: choice(HOLDING_TYPES, "Please choose a valid investment type"),
  investedAmount: amount("Please enter a valid invested amount", 1),
  currentValue: amount("Please enter a valid current value", 0),
  purchaseDate: optionalDay("Please enter a valid purchase date"),
  platform: optionalText("Platform", 100),
  notes: optionalText("Notes", 500)
});

export const newHolding = holding.extend({
  platform: holding.shape.platform.default(""),
  notes: holding.shape.notes.default("")
});

export const holdingChanges = holding
  .extend({ purchaseDate: day("Please enter a valid purchase date") })
  .partial();

/* Blank means "I do not know", which is kept as null. */
const orUnknown = (schema) => z.preprocess((value) => (value === "" ? null : value), schema.nullable().optional());

export const debt = z.object({
  name: text("Name", 2, 100),
  type: choice(DEBT_TYPES, "Please choose a valid type"),
  balance: amount("Please enter how much is left to pay", 1),
  rate: orUnknown(
    amount("Please enter the interest as a share a year, like 42", 0)
      .refine((value) => value <= 500, "Please check the interest. It should be 500% a year or less.")
  ),
  payment: orUnknown(amount("Please enter the least you must pay each month", 1))
});

export const debtChanges = debt.partial();

export const debtPlan = z.object({
  monthly: amount("Please choose how much to pay each month", 1),
  first: choice(["interest", "smallest"], "Please choose which debt goes first")
});

export const debtPayment = z.object({
  amount: amount("Please enter how much you paid"),
  addRecord: z.boolean({ error: "Please answer yes or no" }).default(false)
});

const blankIsMissing = (schema) =>
  z.preprocess((value) => (value === "" || value === null ? undefined : value), schema.optional());

export const budget = z.object({
  monthlyBudget: amount("Please enter a valid monthly budget", 1),
  month: blankIsMissing(choice(MONTHS, "Please enter a valid budget month")),
  year: blankIsMissing(
    z.coerce
      .number({ error: "Please enter a valid budget year" })
      .int("Please enter a valid budget year")
      .min(2020, "Please enter a valid budget year")
      .max(2100, "Please enter a valid budget year")
  )
});

const percent = z.number({ error: "Please choose a share" }).int("Please choose a share").min(0, "Please choose a share").max(100, "Please choose a share");
const yesNo = z.boolean({ error: "Please answer yes or no" });

/** The three shares travel together, because they must add up to 100. */
export const moneyPlan = z
  .object({ needs: percent, wants: percent, savings: percent, healthCover: yesNo, lifeCover: yesNo })
  .partial()
  .refine(
    ({ needs, wants, savings }) => {
      const shares = [needs, wants, savings].filter((share) => share !== undefined);
      return !shares.length || (shares.length === 3 && needs + wants + savings === 100);
    },
    { error: "The three shares must add up to 100%." }
  );

const count = z.number({ error: "The score is not valid." }).int("The score is not valid.").min(0, "The score is not valid.").max(50, "The score is not valid.");
export const quickAnswer = z.object({ correct: z.boolean({ error: "Please answer yes or no" }) });

export const quizResult = z
  .object({ score: count, total: count.min(1, "The score is not valid.") })
  .refine(({ score, total }) => score <= total, { error: "The score is not valid." });

export const feedback = z.object({ message: text("Feedback", 5, 1000) });

export const question = z.object({ question: text("Question", 2, 200) });
export const alertKey = z.object({ key: text("Alert", 3, 200) });

export const recordId = z.object({ id: z.uuid({ error: "Id is not valid." }) });

/* ---------- Checking ---------- */

/** `{ data }` when the input is good, `{ message }` with every problem when it is not. */
export const check = (schema, input) => {
  const result = schema.safeParse(input ?? {});
  if (result.success) return { data: result.data };

  const messages = result.error.issues.map((issue) =>
    issue.code === "invalid_type" && !issue.path.length
      ? "The request could not be read."
      : issue.message
  );
  return { message: [...new Set(messages)].join(" ") };
};
