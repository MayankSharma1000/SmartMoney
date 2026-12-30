/*
 * The two demo accounts. Each visitor gets a private copy of made-up records,
 * dated around today, and it is deleted after a day.
 */
const crypto = require("node:crypto");

const db = require("../db");
const debts = require("../queries/debts");
const goals = require("../queries/goals");
const holdings = require("../queries/holdings");
const budgets = require("../queries/budgets");
const lessons = require("../queries/lessons");
const netWorth = require("../queries/netWorth");
const bills = require("../queries/recurring");
const users = require("../queries/users");
const sessions = require("./sessionService");
const { kindOf } = require("../../shared/options.js");
const { addDays, addMonths, daysBetween, startOfMonth } = require("../utils/calendar");
const { toPaise } = require("../utils/money");

const DEMO_HOURS = 24;
const HISTORY_MONTHS = 5;
const HISTORY_WEEKS = 15;

const insertRecords = (tx, userId, records) => {
  const column = (field) => records.map((record) => record[field]);

  return tx.query(
    `insert into transactions (user_id, kind, title, category, amount, payment_method, date)
     select $1, * from unnest($2::text[], $3::text[], $4::text[], $5::bigint[], $6::text[], $7::date[])`,
    [
      userId,
      records.map((record) => kindOf(record.category)),
      column("title"),
      column("category"),
      records.map((record) => toPaise(record.amount)),
      column("paymentMethod"),
      column("date")
    ]
  );
};

const record = (date, title, category, amount, paymentMethod = "UPI") => ({
  date, title, category, amount, paymentMethod
});

/* ---------- Adult ---------- */

const SALARY = 60000;

/* Day of the month, name, recurring category, spending category, amount. */
const ADULT_BILLS = [
  [3, "Rent", "Rent", "Bills", 9000],
  [18, "Electricity", "Utilities", "Bills", 1850],
  [20, "Internet", "Internet", "Bills", 799],
  [25, "Phone", "Bills", "Bills", 399],
  [28, "Health insurance", "Insurance", "Bills", 2152]
];

const ADULT_PURCHASES = [
  [1, "Groceries", "Food", 1650], [2, "Metro card", "Transport", 500], [4, "Swiggy", "Food", 450],
  [5, "Lunch with team", "Food", 380], [6, "Medicines", "Health", 320], [7, "Groceries", "Food", 1240],
  [8, "Uber", "Transport", 260], [9, "T-shirts", "Shopping", 1100], [10, "Swiggy", "Food", 520],
  [11, "Movie tickets", "Entertainment", 640], [12, "Chai and snacks", "Food", 140],
  [14, "Groceries", "Food", 1480], [15, "Metro card", "Transport", 500], [16, "Birthday gift", "Shopping", 800],
  [17, "Dinner out", "Food", 960], [19, "Uber", "Transport", 310], [21, "Groceries", "Food", 1390],
  [22, "Swiggy", "Food", 430], [23, "Haircut", "Other", 300], [24, "Books", "Education", 450],
  [26, "Weekend trip", "Travel", 2100], [27, "Swiggy", "Food", 390], [29, "Groceries", "Food", 1120]
];

const fillAdult = async (tx, userId, today) => {
  const records = [];
  const thisMonth = startOfMonth(today);

  for (let back = HISTORY_MONTHS; back >= 0; back -= 1) {
    const month = startOfMonth(today, -back);
    const add = (day, ...rest) => {
      const date = addMonths(month, 0, day);
      if (date <= today) records.push(record(date, ...rest));
    };

    add(1, "Salary", "Salary", SALARY, "Net Banking");
    ADULT_BILLS.forEach(([day, title, , category, amount]) => add(day, title, category, amount, "Auto Debit"));

    /* Food costs a little more this month and shopping a little less. */
    ADULT_PURCHASES.forEach(([day, title, category, amount]) => {
      const change = back ? 1 - (back % 3) * 0.04 : { Food: 1.18, Shopping: 0.8 }[category] || 1;
      add(day, title, category, Math.round((amount * change) / 10) * 10);
    });
  }
  /* Two things for the app to notice: a monthly payment not in the bills, and a double payment. */
  for (let back = HISTORY_MONTHS - 1; back >= 0; back -= 1) {
    records.push(record(addMonths(addDays(today, -6), -back), "StreamBox", "Entertainment", 199, "Credit Card"));
  }
  const paidTwice = record(addDays(today, -2), "Pizza House", "Food", 640);
  records.push(paidTwice, paidTwice);
  await insertRecords(tx, userId, records);

  const nextOn = (day) => {
    const date = addMonths(thisMonth, 0, day);
    return date > today ? date : addMonths(thisMonth, 1, day);
  };
  for (const [day, title, category, , amount] of ADULT_BILLS) {
    await bills.create(tx, userId, {
      title, category, amount: toPaise(amount), frequency: "Monthly",
      nextDueDate: nextOn(day), paymentMethod: "Auto Debit"
    });
  }
  await bills.create(tx, userId, {
    title: "Salary", category: "Salary", amount: toPaise(SALARY), frequency: "Monthly",
    nextDueDate: nextOn(1), paymentMethod: "Net Banking"
  });

  const goal = (title, category, target, saved, plan) =>
    goals.create(tx, userId, {
      title, category, notes: "", planPeriod: "month",
      targetAmount: toPaise(target), currentAmount: toPaise(saved), plan: toPaise(plan)
    });
  await goal("Trip to Goa", "Travel", 30000, 12000, 3000);
  await goal("Emergency fund", "Emergency Fund", 150000, 90000, 7000);

  const own = (name, type, invested, value) =>
    holdings.create(tx, userId, {
      name, type, investedAmount: toPaise(invested), currentValue: toPaise(value),
      purchaseDate: addMonths(today, -14), platform: "", notes: ""
    });
  await own("Index fund", "Mutual Fund", 45000, 51200);
  await own("Fixed deposit", "Fixed Deposit", 50000, 52300);
  await own("Savings account", "Bank account", 48000, 48000);

  const owe = (name, type, balance, rate, payment) =>
    debts.create(tx, userId, { name, type, balance: toPaise(balance), rate, payment: toPaise(payment) });
  await owe("College loan", "Education loan", 104000, 9.5, 2600);
  await owe("Phone EMI", "Other", 8400, 0, 1400);
  await owe("Credit card", "Credit card", 16000, 42, 800);

  await budgets.save(tx, userId, thisMonth, toPaise(35000));
  await lessons.save(tx, userId, { lesson: "split-your-income", score: 4, total: 4 });

  const past = [[176000, 171000], [189500, 163000], [205000, 154600], [221800, 145900], [238200, 137200]];
  for (const [i, [owned, owed]] of past.entries()) {
    await netWorth.save(tx, userId, {
      month: startOfMonth(today, i - past.length), owned: toPaise(owned), owed: toPaise(owed)
    });
  }
};

/* ---------- Teen ---------- */

const POCKET_MONEY = 500;
const TEEN_HAS = 2150;

const TEEN_EVERY_WEEK = [[1, "Samosa", "Food", 60], [3, "Bus fare", "Transport", 80], [5, "Juice", "Food", 40]];
const TEEN_EXTRAS = [
  "Notebooks|Education|120", "Movie with friends|Entertainment|250", "Comic book|Shopping|150",
  "Gift for Riya|Shopping|200", "Game add-on|Entertainment|180"
].map((extra) => extra.split("|"));

const fillTeen = async (tx, userId, today) => {
  /* 3 January 2027 is a Sunday. */
  const sinceSunday = ((daysBetween("2027-01-03", today) % 7) + 7) % 7;
  const lastSunday = addDays(today, -sinceSunday);
  const records = [];
  const add = (date, ...rest) => date <= today && records.push(record(date, ...rest));

  for (let week = HISTORY_WEEKS - 1; week >= 0; week -= 1) {
    const sunday = addDays(lastSunday, -7 * week);
    const [title, category, amount] = TEEN_EXTRAS[week % TEEN_EXTRAS.length];

    add(sunday, "Pocket money", "Pocket money", POCKET_MONEY, "Cash");
    TEEN_EVERY_WEEK.forEach(([day, ...rest]) => add(addDays(sunday, day), ...rest, "Cash"));
    add(addDays(sunday, 6), title, category, Number(amount), "Cash");
  }

  /* Paid twice, for the app to notice. */
  const paidTwice = record(addDays(today, -1), "Burger and fries", "Food", 120, "UPI");
  records.push(paidTwice, paidTwice);

  /* Starts with whatever makes today's total come out right. */
  const soFar = records.reduce(
    (total, { category, amount }) => total + (kindOf(category) === "income" ? amount : -amount), 0
  );
  const start = addDays(lastSunday, -7 * HISTORY_WEEKS);
  const difference = TEEN_HAS - soFar;
  records.push(
    difference > 0
      ? record(start, "Money I had", "Money I had", difference, "Cash")
      : record(start, "Cricket bat", "Shopping", -difference || 1, "Cash")
  );
  await insertRecords(tx, userId, records);

  await bills.create(tx, userId, {
    title: "Pocket money", category: "Pocket money", amount: toPaise(POCKET_MONEY),
    frequency: "Weekly", nextDueDate: addDays(lastSunday, 7), paymentMethod: "Cash"
  });
  await goals.create(tx, userId, {
    title: "Headphones", category: "Other", notes: "", planPeriod: "week",
    targetAmount: toPaise(3000), currentAmount: toPaise(1800), plan: toPaise(200)
  });
  await lessons.save(tx, userId, { lesson: "bank-account", score: 3, total: 4 });
};

/* ---------- Both ---------- */

const PEOPLE = {
  adult: { name: "Priya", age: 26, income: SALARY, work: "Salaried", fill: fillAdult },
  teen: { name: "Aarav", age: 14, income: null, work: "Student", fill: fillTeen }
};

const open = async (as, today) => {
  const { name, age, income, work, fill } = PEOPLE[as];
  await users.removeOldDemos(db);

  return db.transaction(async (tx) => {
    const { id } = await users.create(tx, {
      name,
      email: `${crypto.randomUUID()}@demo.invalid`,
      /* Not a real hash, so no password can ever match it. */
      passwordHash: "demo",
      recoveryHash: null,
      dateOfBirth: addMonths(today, -12 * age)
    });
    const user = await users.update(tx, id, {
      monthlyIncome: income === null ? undefined : toPaise(income),
      employmentType: work,
      onboardingCompleted: true,
      demoUntil: new Date(Date.now() + DEMO_HOURS * 60 * 60 * 1000)
    });

    await fill(tx, id, today);
    return { user, session: await sessions.start(id, tx) };
  });
};

module.exports = { open };
