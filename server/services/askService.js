const db = require("../db");
const bills = require("../queries/recurring");
const budgets = require("../queries/budgets");
const goals = require("../queries/goals");
const transactions = require("../queries/transactions");
const { readQuestion } = require("../ask/read");
const { subscriptions } = require("./alertService");
const { forecast } = require("./forecastService");
const { buildHome } = require("./homeService");
const { datesBefore, postDueBills } = require("./recurringService");
const wealth = require("./wealthService");
const { accountTypeOn } = require("../../shared/age.mjs");
const { kindOf } = require("../../shared/options.mjs");
const { addDays, addMonths, daysBetween, startOfMonth } = require("../utils/calendar");
const { fromPaise, toPaise } = require("../utils/money");

const RECORDS_SHOWN = 10;
const AVERAGE_MONTHS = 3;
const FURTHEST_MONTHS = 12;

const DONT_KNOW = { understood: false };
const sum = (rows, field = "amount") => rows.reduce((total, row) => total + row[field], 0);
const inRupees = (rows) => rows.map((row) => ({ ...row, amount: fromPaise(row.amount) }));
const joined = (subjects) => subjects.map(({ label }) => label).join(" and ");

/** Every answer: what was asked, the figure, how it was made and the records behind it. */
const answer = (title, figure, unit, more = {}) => ({ understood: true, title, figure, unit, ...more });

const filtersFor = (question, date, subjects) => ({
  kind: question.records,
  from: date?.from,
  to: date?.to,
  subjects,
  methods: question.filters.methods,
  above: question.filters.above === undefined ? undefined : toPaise(question.filters.above),
  below: question.filters.below === undefined ? undefined : toPaise(question.filters.below)
});

const nameOf = ({ records, filters }, subjects) =>
  [
    subjects.length ? joined(subjects) : records === "income" ? "Money in" : "Spending",
    filters.methods && `by ${filters.methods.join(" or ")}`
  ].filter(Boolean).join(", ");

const totalOf = (totals, records) => (records === "income" ? totals.received : totals.spent);

const showRecords = async (userId, filters, options = {}) =>
  inRupees(await transactions.list(db, userId, filters, { limit: RECORDS_SHOWN, ...options }));

/* ---------- Records ---------- */

/** Days, weeks or months in a period, not counting time that has not happened yet. */
const unitsIn = (per, from, to) => {
  const days = daysBetween(from, to) + 1;
  if (per === "day") return days;
  if (per === "week") return days / 7;
  return (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + 1;
};

const averageOf = async (user, today, question) => {
  const { per, subjects } = question;
  const first = await transactions.firstDate(db, user.id);
  if (!first) return DONT_KNOW;

  let date = question.date;
  if (!date || date.unit === "all") {
    date = date
      ? { from: first, to: today }
      : { from: startOfMonth(today, -AVERAGE_MONTHS), to: addDays(startOfMonth(today), -1) };
  }
  /* Time before the first record, and time still to come, are not part of it. */
  const from = date.from > first ? date.from : per === "month" ? startOfMonth(first) : first;
  const to = date.to < today ? date.to : today;
  if (from > to) return DONT_KNOW;

  const filters = filtersFor(question, { from, to }, subjects);
  const totals = await transactions.totals(db, user.id, filters);
  const total = totalOf(totals, question.records);
  const units = per === "record" ? totals.count : unitsIn(per, from, to);
  if (!units) return DONT_KNOW;

  return answer(
    `${nameOf(question, subjects)}, average ${per === "record" ? "each time" : `a ${per}`}`,
    fromPaise(Math.round(total / units)), "money",
    {
      period: { from, to },
      lines: [
        { label: "Total", amount: fromPaise(total) },
        { label: per === "record" ? "Records" : `${per[0].toUpperCase()}${per.slice(1)}s`, count: Math.round(units * 10) / 10 }
      ],
      records: await showRecords(user.id, filters), count: totals.count
    }
  );
};

const thisMonthOf = (today) => ({ from: startOfMonth(today), to: addDays(startOfMonth(today, 1), -1), unit: "month" });

const recordsAnswer = async (user, today, question) => {
  const { wants, subjects, top, records } = question;
  if (wants === "average") return averageOf(user, today, question);

  /* "When did I last" looks at everything; other questions mean this month unless they say. */
  const date = question.date ?? (["last", "topMonth"].includes(wants) ? null : thisMonthOf(today));
  const filters = filtersFor(question, date, subjects);
  const period = date?.from ? { from: date.from, to: date.to } : null;
  const name = nameOf(question, subjects);

  if (wants === "saved") {
    const totals = await transactions.totals(db, user.id, { from: date.from, to: date.to });
    return answer("Money in, less money out", fromPaise(totals.received - totals.spent), "money", {
      period,
      lines: [
        { label: "Money in", amount: fromPaise(totals.received) },
        { label: "Money out", amount: -fromPaise(totals.spent) }
      ]
    });
  }

  if (wants === "topCategory" || wants === "topMonth") {
    const by = wants === "topMonth" ? "month" : "category";
    const groups = await transactions.groups(db, user.id, filters, by);
    if (!groups.length) return answer(`${name}: nothing recorded`, 0, "money", { period });
    return answer(by === "month" ? "Your highest month" : "You spent the most on", groups[0].name, by === "month" ? "month" : "text", {
      period,
      lines: groups.slice(0, 5).map((group) =>
        by === "month" ? { month: group.name, amount: fromPaise(group.amount) } : { label: group.name, amount: fromPaise(group.amount) })
    });
  }

  if (wants === "last") {
    if (!subjects.length) return DONT_KNOW;
    const latest = await showRecords(user.id, { ...filters, to: filters.to ?? today });
    if (!latest.length) return answer(`${name}: nothing recorded`, 0, "count", { period });
    return answer(`${name}, last time`, latest[0].date, "date", {
      period, lines: [{ label: latest[0].title, amount: latest[0].amount }], records: latest
    });
  }

  if (wants === "largest" || wants === "smallest") {
    const found = await showRecords(user.id, filters, { limit: top, order: wants });
    return answer(
      `${name}, ${wants === "largest" ? "largest" : "smallest"}${top > 1 ? ` ${top}` : ""}`,
      found.length ? found[0].amount : 0, "money", { period, records: found, count: found.length }
    );
  }

  const totals = await transactions.totals(db, user.id, filters);
  const total = fromPaise(totalOf(totals, records));
  const shown = { period, records: totals.count ? await showRecords(user.id, filters) : [], count: totals.count };

  if (wants === "count") return answer(`${name}, how many`, totals.count, "count", { ...shown, lines: [{ label: "Total", amount: total }] });

  /* With several things added up, show each one. A record that fits two is counted once. */
  const lines = subjects.length > 1
    ? await Promise.all(subjects.map(async (subject) => ({
        label: subject.label,
        amount: fromPaise(totalOf(await transactions.totals(db, user.id, { ...filters, subjects: [subject] }), records))
      })))
    : [];
  const same = lines.length && Math.abs(sum(lines) - total) < 0.005;
  return answer(name, total, "money", { ...shown, lines: same ? lines : [] });
};

const compareAnswer = async (user, today, question) => {
  const { wants, by, dates, subjects, records } = question;
  const sides = by === "date"
    ? dates.map((date) => ({ date, subjects, period: { from: date.from, to: date.to } }))
    : subjects.map((subject) => ({ date: dates[0] ?? thisMonthOf(today), subjects: [subject], label: subject.label }));

  const lines = await Promise.all(sides.map(async (side) => {
    const totals = await transactions.totals(db, user.id, filtersFor(question, side.date, side.subjects));
    return {
      ...(side.label ? { label: side.label } : { period: side.period }),
      ...(wants === "count" ? { count: totals.count } : { amount: fromPaise(totalOf(totals, records)) })
    };
  }));
  const value = (line) => line.amount ?? line.count;
  const difference = Math.abs(toPaise(value(lines[0])) - toPaise(value(lines[1]))) / 100;

  return answer(`${nameOf(question, by === "date" ? subjects : [])}, the difference`, difference, wants === "count" ? "count" : "money", {
    lines,
    period: by === "date" ? null : { from: sides[0].date.from, to: sides[0].date.to },
    unfinished: by === "date" && sides.some(({ date }) => date.to > today)
  });
};

/* ---------- Now and later ---------- */

const affordAnswer = async (user, today, { amount, by }) => {
  const until = by ?? addDays(startOfMonth(today, 1), -1);
  const ahead = (Number(until.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(until.slice(5, 7)) - Number(today.slice(5, 7));
  if (ahead > FURTHEST_MONTHS) return DONT_KNOW;

  const plan = await forecast(user, today, ahead);
  if (!plan) return { ...DONT_KNOW, reason: "history" };

  const verdict = plan.low >= amount ? "yes" : plan.high < amount ? "no" : "close";
  return answer("After this you could have", (toPaise(plan.middle) - toPaise(amount)) / 100, "money", {
    verdict, until: plan.until, range: { low: plan.low, high: plan.high }, basedOn: plan.basedOn,
    lines: [...plan.lines, { label: "What you asked about", amount: -amount }]
  });
};

const forecastAnswer = async (user, today) => {
  const plan = await forecast(user, today);
  if (!plan) return { ...DONT_KNOW, reason: "history" };
  return answer("Left at the end of the month", plan.middle, "money", {
    until: plan.until, range: { low: plan.low, high: plan.high }, basedOn: plan.basedOn, lines: plan.lines
  });
};

const safeAnswer = async (user, today) => {
  const home = await buildHome(user, today);
  if (home.type === "teen") {
    return answer("You can spend", home.canSpend, "money", {
      until: home.until,
      lines: [
        { label: "All your money", amount: home.have },
        { label: "In your goals", amount: -home.kept },
        { label: "Bills before your next money", amount: -home.billsToCome }
      ].filter((line) => line.amount)
    });
  }
  if (!home.hasIncome) return { ...DONT_KNOW, reason: "income" };
  const { safe } = home;
  return answer("Safe to spend", safe.total, "money", {
    until: home.monthEnd,
    lines: [
      { label: safe.salaryRecorded ? "Salary this month" : "Your usual monthly income", amount: safe.salary },
      { label: "Other money in", amount: safe.otherIncome },
      { label: "Spent so far", amount: -safe.spent },
      { label: "Bills still to come", amount: -safe.billsToCome },
      { label: "Kept for your goals", amount: -safe.kept }
    ].filter((line) => line.amount)
  });
};

const worthAnswer = async (user, today, { part }) => {
  if (accountTypeOn(user.dateOfBirth, today) === "teen") return DONT_KNOW;
  const { totalOwned, totalOwed, netWorth } = await wealth.build(user.id, today);
  const lines = [{ label: "What you own", amount: totalOwned }, { label: "What you owe", amount: -totalOwed }];
  return part === "owed" ? answer("You owe", totalOwed, "money") : answer("Your net worth", netWorth, "money", { lines });
};

const budgetAnswer = async (user, today) => {
  const month = startOfMonth(today);
  const [budget, spending] = await Promise.all([
    budgets.find(db, user.id, month),
    transactions.byCategory(db, user.id, month, startOfMonth(today, 1))
  ]);
  if (!budget) return { ...DONT_KNOW, reason: "budget" };
  const spent = sum(spending);
  const left = budget.amount - spent;
  return answer(left < 0 ? "Over your budget by" : "Left in your budget", fromPaise(Math.abs(left)), "money", {
    period: thisMonthOf(today),
    lines: [{ label: "Budget", amount: fromPaise(budget.amount) }, { label: "Spent so far", amount: -fromPaise(spent) }]
  });
};

const goalAnswer = (goal, today, part) => {
  const missing = goal.targetAmount - goal.currentAmount;
  const lines = [
    { label: "Goal", amount: fromPaise(goal.targetAmount) },
    { label: "Saved", amount: -fromPaise(goal.currentAmount) }
  ];
  if (part === "saved") {
    return answer(`Saved for ${goal.title}`, fromPaise(goal.currentAmount), "money", {
      lines: [lines[0], { label: "Still to save", amount: fromPaise(Math.max(0, missing)) }]
    });
  }
  if (part === "missing" || missing <= 0) return answer(`Still to save for ${goal.title}`, fromPaise(Math.max(0, missing)), "money", { lines });
  if (!goal.plan) return { ...DONT_KNOW, reason: "plan" };
  const times = Math.ceil(missing / goal.plan);
  const ready = goal.planPeriod === "week" ? addDays(today, 7 * times) : addMonths(today, times);
  return answer(`${goal.title} is ready`, ready, "date", {
    lines: [...lines, { label: `Planned each ${goal.planPeriod}`, amount: fromPaise(goal.plan) }]
  });
};

const goalsAnswer = (goalList) =>
  answer("Saved in your goals", fromPaise(sum(goalList, "currentAmount")), "money", {
    lines: goalList.map((goal) => ({ label: goal.title, amount: fromPaise(goal.currentAmount) }))
  });

const billsAnswer = (recurring, today, { ids, from, to, when }) => {
  const end = to ? addDays(to, 1) : ids || when ? addMonths(today, 13) : startOfMonth(today, 1);
  const due = recurring
    .filter((bill) => bill.isActive && kindOf(bill.category) === "expense" && (!ids || ids.includes(bill.id)))
    .flatMap((bill) => datesBefore(bill, today, end).map((date) => ({ label: bill.title, date, amount: fromPaise(bill.amount) })))
    .filter((bill) => !from || bill.date >= from)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (when || (ids && !to)) return due.length ? answer(`${due[0].label} is next due`, due[0].date, "date", { lines: due.slice(0, 1) }) : DONT_KNOW;
  return answer("Bills still to come", Math.round(sum(due) * 100) / 100, "money", { until: addDays(end, -1), lines: due });
};

/** "How many" gets the number of lines, with the same lines below it. */
const counted = (found, title, { howMany }) =>
  howMany && found.understood ? { ...found, title, figure: found.lines.length, unit: "count" } : found;

/** The records' names behind a word that fits more than one, so nobody has to guess what was added up. */
const namesUsed = ({ subjects = [] }) => {
  const names = [...new Set(subjects.flatMap((subject) => (subject.titles?.length > 1 ? subject.titles : [])))];
  return names.length ? { names } : {};
};

/** Answers one question from the person's own records, or says it does not know. */
const ask = async (user, today, asked) => {
  await postDueBills(user.id, today);
  const [titles, goalList, recurring] = await Promise.all([
    transactions.titles(db, user.id), goals.list(db, user.id), bills.list(db, user.id)
  ]);
  const question = readQuestion(asked, today, { titles, goals: goalList, bills: recurring });

  switch (question.kind) {
    case "records": return { ...(await recordsAnswer(user, today, question)), ...namesUsed(question) };
    case "compare": return { ...(await compareAnswer(user, today, question)), ...namesUsed(question) };
    case "afford": return affordAnswer(user, today, question);
    case "forecast": return forecastAnswer(user, today);
    case "safe": return safeAnswer(user, today);
    case "worth": return worthAnswer(user, today, question);
    case "budget": return budgetAnswer(user, today);
    case "goal": return goalAnswer(goalList.find(({ id }) => id === question.id), today, question.part);
    case "goals": return counted(goalsAnswer(goalList), "Your goals", question);
    case "bills": return counted(billsAnswer(recurring, today, question), "Bills still to come", question);
    case "subscriptions": {
      const list = await subscriptions(user.id, today);
      return counted(answer("Subscriptions and monthly payments", Math.round(sum(list.map(({ amount }) => ({ amount: fromPaise(amount) }))) * 100) / 100, "money", {
        lines: list.map(({ title, amount }) => ({ label: title, amount: fromPaise(amount) }))
      }), "Subscriptions and monthly payments", question);
    }
    default: return { ...DONT_KNOW, words: question.words, suggestion: question.suggestion ?? null };
  }
};

module.exports = { ask };
