/*
 * Turns a question into something that can be looked up, or into null.
 *
 * Every word has to be accounted for: a date, an amount, a way of paying, a
 * category, a name from the person's own records, or a word that changes nothing.
 * One word left over means the question was not understood. That is what keeps
 * "food except swiggy" from being answered as plain "food".
 */
const { readDates } = require("./dates");
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES } = require("../../shared/options.mjs");

const METHODS = [
  [/\b(?:credit cards?)\b(?! (?:bill|payment))/, ["Credit Card"]],
  [/\b(?:debit cards?)\b/, ["Debit Card"]],
  [/\b(?:net ?banking)\b/, ["Net Banking"]],
  [/\bauto ?debit\b/, ["Auto Debit"]],
  [/\bupi\b/, ["UPI"]],
  [/\bcash\b/, ["Cash"]],
  [/\b(?:by|with|using|on|through|via|my) (?:a |my )?cards?\b/, ["Credit Card", "Debit Card"]]
];

const CATEGORY_WORDS = {
  transportation: "Transport", travelling: "Travel", traveling: "Travel", bill: "Bills", medical: "Health",
  healthcare: "Health", gifts: null, "other things": "Other", miscellaneous: "Other", salaries: "Salary",
  "pocket-money": "Pocket money", refunds: "Refund", freelancing: "Freelance"
};
const CATEGORY = new Map([
  ...[...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((name) => [name.toLowerCase(), name]),
  ...Object.entries(CATEGORY_WORDS).filter(([, name]) => name)
]);

/* These change nothing about what is being asked. "Not", "except" and "without" are left out on purpose. */
const PLAIN = new Set(
  `how much many what whats which where was were is are am be been do does did have has had i i've my mine the a an
   of on for at in to by with from it that this so far total totals altogether all money rupees rupee rs inr
   spend spends spent spending spendings expense expenses expenditure cost costs costed paid pay paying payment payments
   purchase purchases buy buying bought order orders ordered ordering use used using go goes went take took taken
   get got getting give gave given amount sum show tell see find list please can you could just only
   overall there any and records record transactions transaction entries stuff things thing out during over per
   much? hey hi ok actually exactly put me`.split(/\s+/)
);

/* Dropped only when the name is not found with them: "electricity bill" is recorded as "Electricity". */
const LOOSE = new Set(["bill", "bills", "fare", "fares", "ride", "rides", "charge", "charges", "trip", "trips", "recharge", "subscription", "shopping", "delivery", "food"]);

const COMPARE = /\b(?:vs\.?|versus|compared? (?:to|with)|compare|than|more or less|difference between)\b/;

const tidy = (question) =>
  ` ${question} `
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/₹|\brs\.? ?(?=\d)/g, " ")
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/(\d+(?:\.\d+)?) ?(k|thousand|lakhs?|lacs?|crores?)\b/g, (_, number, unit) =>
      String(Math.round(Number(number) * { k: 1e3, t: 1e3, l: 1e5, c: 1e7 }[unit[0]])))
    .replace(/\b(what|where|when|who|how)'s\b/g, "$1 is")
    .replace(/\bvs\./g, "vs")
    .replace(/[?!;:"“”()]/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/,/g, " , ")
    .replace(/\s+/g, " ")
    .trim();

const wordsOf = (text) => text.toLowerCase().match(/@?[\p{L}\p{M}\p{N}'-]+/gu) ?? [];
const base = (word) => word.replace(/'s$/, "").replace(/(?<=\p{L}{3})s$/u, "");

/** Finds the records' own names that hold every one of these words. */
const namesWith = (words, titles) => {
  const wanted = words.map(base);
  return titles.filter((title) => {
    const has = new Set(wordsOf(title).map(base));
    return wanted.every((word) => has.has(word));
  });
};

/** Letters to change to turn one word into another, up to 3. */
const distance = (a, b) => {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
};

/** "swigy" is close to "swiggy". Offered as a question, never used as the answer. */
const closest = (word, titles) => {
  if (word.length < 5) return null;
  const known = [...CATEGORY.keys(), ...titles.flatMap(wordsOf)].filter((other) => other.length >= 4);
  const best = known
    .map((other) => ({ other, away: distance(word, other) }))
    .sort((a, b) => a.away - b.away)[0];
  return best && best.away > 0 && best.away <= (word.length > 5 ? 2 : 1) ? best.other : null;
};

/** One thing being asked about: `{ category, titles, label }`, `{ unknown }`, or null for nothing. */
const readSubject = (text, titles, spending) => {
  const said = wordsOf(text).filter((word) => !word.startsWith("@"));
  const words = said.filter((word) => !PLAIN.has(word));
  if (!words.length) return null;

  const phrase = words.join(" ");
  /* A gift bought is a purchase with that name; "Gift" itself is money that came in. */
  const bought = spending && CATEGORY.get(phrase) === "Gift";
  if (CATEGORY.has(phrase) && !bought) return { category: CATEGORY.get(phrase), label: CATEGORY.get(phrase) };

  /* "My food bill" is Food. */
  const main = words.filter((word) => !/^(?:bills?|costs?)$/.test(word));
  if (main.length === 1 && EXPENSE_CATEGORIES.includes(CATEGORY.get(main[0]))) {
    return { category: CATEGORY.get(main[0]), label: CATEGORY.get(main[0]) };
  }

  /* Without the loose words only the plain name will do: "phone bill" is not "Phone case". */
  const kept = words.filter((word) => !LOOSE.has(word));
  const isPlainName = (title) =>
    wordsOf(title).every((word) => kept.map(base).includes(base(word)) || LOOSE.has(word) || PLAIN.has(word) || /^\d+$/.test(word));
  const found = namesWith(words, titles);
  const loose = kept.length ? namesWith(kept, titles).filter(isPlainName) : [];
  for (const [said, names] of [[words, found], [kept, loose]]) {
    if (names.length) {
      const label = said.join(" ");
      return { titles: names, label: names.length === 1 ? names[0] : label[0].toUpperCase() + label.slice(1) };
    }
  }

  /* "swiggy food": a category and a name together. */
  const category = words.find((word) => CATEGORY.has(word) && !/^bills?$/.test(word));
  const rest = words.filter((word) => word !== category);
  const names = category && rest.length ? namesWith(rest, titles) : [];
  if (names.length) {
    return { category: CATEGORY.get(category), titles: names, label: `${rest.join(" ")}, ${CATEGORY.get(category)}` };
  }
  const unknown = words.filter((word) => word !== category);
  return { unknown, suggestion: unknown.length === 1 ? closest(unknown[0], titles) : null };
};

const subjectsIn = (text, titles, spending) => {
  const subjects = text
    .split(/ and | & | or | , | vs | versus |\bcompared? (?:to|with)\b|\bcompare\b|\bthan\b|\bdifference between\b/)
    .map((part) => readSubject(part, titles, spending))
    .filter(Boolean);
  return { subjects, unknown: subjects.find((subject) => subject.unknown) };
};

/** Takes `pattern` out of `state.text`; true when it was there. */
const take = (state, pattern) => {
  const found = state.text.match(pattern);
  if (!found) return null;
  state.text = ` ${state.text.replace(pattern, " ")} `.replace(/\s+/g, " ");
  return found;
};

const NUMBER = "(\\d+(?:\\.\\d{1,2})?)";
const NOT_KNOWN = { kind: "unknown" };
const unknownFrom = ({ unknown }) => ({ ...NOT_KNOWN, words: unknown.unknown, suggestion: unknown.suggestion });

/* ---------- Questions about now and later ---------- */

const MONTH_END = /\b(?:by |at |till |until )?(?:the )?(?:month[- ]?end|end of (?:the |this )?month)\b/;

const readAfford = (question, today) => {
  if (!/\b(?:can|could|will|would) (?:i|we) (?:still )?(?:be able to )?(?:afford|buy|spend|pay|get)\b/.test(question)) return null;
  const { text, dates, failed } = readDates(question, today, false);
  const amounts = text.match(/(?<![@\w.])\d+(?:\.\d{1,2})?(?![\w.])/g) ?? [];
  if (!amounts.length) return null;

  /* A payment that repeats, or one with a condition, is a different sum. */
  const other = /\b(?:every|each|per|daily|monthly|weekly|yearly|emi|loan|if|not|without|except|and|or|times|days?|weeks?|months?|years?|later|after|before|soon|worth|more|less|extra)\b/;
  if (failed || amounts.length > 1 || dates.length > 1 || other.test(text.replace(MONTH_END, " "))) return NOT_KNOWN;
  const amount = Number(amounts[0]);
  if (!amount || /-\d|\b(?:shares?|stocks?|gold|silver|crypto|bitcoin|funds?|sip)\b/.test(text)) return NOT_KNOWN;

  /* "Buy 2 shirts" is a number of things, not a price. */
  const things = new RegExp(`\\b(?:afford|buy|spend|pay|get) \\d+(?:\\.\\d+)? (?!on |for |this |in |by |at |right |now|today|more |@| *$)`);
  if (things.test(`${text} `) && (amount < 1000 || /\b(?:buy|get) \d/.test(text))) return NOT_KNOWN;
  const [date] = dates;
  if (date && (date.to < today || date.unit === "year" || date.unit === "all")) return NOT_KNOWN;
  return { kind: "afford", amount, by: date?.to ?? null };
};

const readNow = (question, today, { titles, goals, bills }) => {
  const onlyPlain = (text, extra = "") => {
    const more = new Set(extra.split(" "));
    return wordsOf(text).every((word) => PLAIN.has(word) || more.has(word) || word.startsWith("@"));
  };
  const about = (pattern, extra) => pattern.test(question) && onlyPlain(question.replace(pattern, " "), extra);

  const howMany = /\bhow many\b/.test(question);
  if (about(MONTH_END, "will left over have remain remaining forecast balance expect")) return { kind: "forecast" };
  if (about(/\bforecast\b/, "month's month")) return { kind: "forecast" };

  if (
    about(/\bhow much (?:more )?(?:can|could|may) i (?:still |safely )?spend\b|\bwhat can i (?:still |safely )?spend\b|\bsafe to spend\b/, "today now left still month") ||
    about(/\bhow much (?:money )?(?:do i have|have i got|is|money is) (?:left|left over)\b|\bmoney left\b/, "now month today still spend")
  ) return { kind: "safe" };

  if (about(/\bnet ?worth\b/, "now today my current")) return { kind: "worth", part: "net" };
  if (about(/\bhow much (?:money )?do i (?:still )?owe\b|\bwhat do i owe\b|\b(?:my|total) debts?\b/, "now today in total")) return { kind: "worth", part: "owed" };

  if (/\bbudget\b/.test(question)) {
    return onlyPlain(question, "budget over under left still within month month's remaining now") ? { kind: "budget" } : NOT_KNOWN;
  }

  if (/\bsubscriptions?\b/.test(question) && onlyPlain(question, "subscription subscriptions active currently for each month monthly every")) {
    return { kind: "subscriptions", howMany };
  }

  if (/\bgoals?\b|\bsaved (?:up )?(?:for|towards)\b|\bhow (?:close|far)\b|\bstill need\b|\bneed (?:to save )?for\b|\bleft to save\b|\breach\b/.test(question)) {
    const text = question.replace(/\b(?:goals?|saved?|saving|savings|up|towards|close|far|still|need|left|reach|more|when|will|away|reached|as|me|going|doing)\b/g, " ");
    const words = wordsOf(text).filter((word) => !PLAIN.has(word));
    const about = /\b(?:need|left|more|far|close|when|reach)\b/.test(question);
    /* "My goal" is clear only when there is one. */
    const named = words.length ? goals.filter((goal) => namesWith(words, [goal.title]).length) : goals.length === 1 && about ? goals : [];
    if (named.length === 1) {
      const part = /\bwhen\b/.test(question)
        ? "when"
        : /\bsaved\b/.test(question) && !/\b(?:need|left|more|still)\b/.test(question) ? "saved" : "missing";
      return { kind: "goal", id: named[0].id, part };
    }
    if (!words.length && !about && /\bgoals?\b/.test(question)) return { kind: "goals", howMany };
    return NOT_KNOWN;
  }

  if (/\b(?:due|upcoming|coming up|next bill|bills? next|bills? (?:to come|left|to pay|still))\b/.test(question)) {
    const { text, dates, failed } = readDates(question, today, false);
    if (failed || dates.length > 1 || (dates[0] && dates[0].to < today)) return NOT_KNOWN;
    const words = wordsOf(text).filter(
      (word) => !PLAIN.has(word) && !word.startsWith("@") && !/^(?:due|upcoming|coming|next|bills?|left|still|come|when|will|soon)$/.test(word)
    );
    const named = words.length ? bills.filter((bill) => namesWith(words, [bill.title]).length) : bills;
    if (words.length && !named.length) return { ...NOT_KNOWN, words };
    return { kind: "bills", howMany, when: /\bwhen\b/.test(question), ids: words.length ? named.map(({ id }) => id) : null, from: /\b(?:by|before|until|till)\b/.test(question) ? null : dates[0]?.from ?? null, to: dates[0]?.to ?? null };
  }
  return null;
};

/* ---------- Questions about records ---------- */

const PER = { day: "day", daily: "day", week: "week", weekly: "week", month: "month", monthly: "month" };

const readRecords = (question, today, titles) => {
  const read = readDates(question, today);
  if (read.failed) return NOT_KNOWN;
  const { dates } = read;
  if (/\b(?:other|rather) than\b/.test(read.text)) return NOT_KNOWN;
  /* What I can, should or will spend is not something I have spent. */
  if (/\b(?:can|could|should|shall|will|would|may|might|must) (?:i|we|my|it)\b/.test(read.text)) return NOT_KNOWN;
  /* "Did I spend more than 5,000?" asks about the total, not about purchases over 5,000. */
  if (/^(?:did|do|have|has|had|was|were|is|are) .*\b(?:over|under|above|below|than|least) \d/.test(read.text)) return NOT_KNOWN;
  /* Money from someone else to me is not something I spent. */
  if (/\b(?:pay|paid|pays|give|gave|gives|send|sent|owes?|lend|lent) (?:to )?me\b/.test(read.text.replace(/^(?:please )?give me\b/, ""))) return NOT_KNOWN;
  const state = { text: ` ${read.text.replace(/\bshow me\b|\btell me\b|\bgive me\b/g, " show ")} ` };

  /* "this month than last" leaves out the second "month". */
  if (dates.length === 1 && / than last $/.test(state.text) && ["week", "month", "year"].includes(dates[0].unit)) {
    const before = readDates(`last ${dates[0].unit}`, today).dates[0];
    dates.push({ ...before, mark: "@1" });
    state.text = state.text.replace(/ than last $/, " than @1 ");
  }

  const filters = {};
  const above = take(state, new RegExp(`\\b(?:over|above|more than|greater than|bigger than) ${NUMBER}\\b`));
  const from = take(state, new RegExp(`\\b(?:at least|or more than) ${NUMBER}\\b`));
  const below = take(state, new RegExp(`\\b(?:under|below|less than|smaller than|cheaper than) ${NUMBER}\\b`));
  if (above) filters.above = Number(above[1]);
  if (from) filters.above = Number(from[1]) - 0.01;
  if (below) filters.below = Number(below[1]);

  for (const [pattern, names] of METHODS) {
    if (take(state, pattern)) filters.methods = [...(filters.methods ?? []), ...names];
  }

  const comparing = COMPARE.test(state.text) || / (?:more|less) .* or /.test(state.text);
  if (comparing) take(state, /\bdifference between\b/);
  if (comparing) take(state, /\b(?:more|less|higher|lower|difference)\b/);

  /* What kind of answer is wanted. The first one that fits is taken out of the text. */
  let wants = "total";
  let per = null;
  let top = 1;
  let kind = "expense";
  let asked = false;

  const income = () => {
    /* "Purchases I made" is spending; "how much did I make" is not. */
    if (/\b(?:purchases?|payments?|orders?|expenses?|transactions?)\b/.test(state.text)) take(state, /\b(?:make|made)\b/);
    if (take(state, /\b(?:earn|earned|earning|earnings|income|receive|received|came in|come in|coming in|get paid|got paid|make|made)\b/)) {
      kind = "income";
      asked = true;
    }
  };

  if (take(state, /\bwhen (?:did i|was|were) (?:the |my )?(?:last|latest|most recent)(?: time)?(?: i)?\b|\b(?:the )?last time (?:i|that i)\b|\bwhen did i last\b/)) {
    wants = "last";
  } else if (take(state, /\b(?:which|what) month\b(?=.*\b(?:most|highest|biggest)\b)/)) {
    take(state, /\b(?:the )?(?:most|highest|biggest)\b/);
    wants = "topMonth";
  } else if (
    take(state, /\b(?:which|what) category\b(?=.*\bmost\b)|\b(?:biggest|top|largest|highest) (?:spending )?category\b/) ||
    take(state, /\b(?:where did|where does|where is|where do) (?:most of )?(?:all )?my money (?:go|goes|going|went)\b/) ||
    take(state, /\bwhat (?:do|did|have) i (?:spend|spent) (?:the )?most (?:of my money )?(?:on)?\b|\bwhere (?:do|did) i spend (?:the )?most\b/)
  ) {
    take(state, /\b(?:the )?most\b/);
    wants = "topCategory";
  } else if (take(state, /\bhow (?:many|often)\b(?: times)?|\bnumber of\b/)) {
    wants = "count";
    income();
  } else {
    const superlative = take(state, /\b(?:the |my )?(?:top )?(\d{1,2} )?(biggest|largest|highest|costliest|most expensive|smallest|cheapest|lowest)\b/) ||
      take(state, /\btop (\d{1,2} )(?=expenses|purchases|payments|spends|transactions)/);
    if (superlative) {
      wants = /smallest|cheapest|lowest/.test(superlative[0]) ? "smallest" : "largest";
      top = Number(superlative[1] ?? 1);
      if (top < 1 || top > 20) return NOT_KNOWN;
    } else {
      const mean = take(state, /\b(?:on average|average|avg|usually|normally|typically|typical|usual)\b/);
      const unit = take(state, /\b(?:per|a|an|each|every) (day|week|month)\b/) || take(state, /\b(daily|weekly|monthly)\b/);
      const each = mean && take(state, /\b(?:per |each |a )?(?:order|purchase|payment|transaction|time|visit|ride)\b/);
      if (mean || unit) {
        wants = "average";
        per = unit ? PER[unit[1]] : each ? "record" : "month";
      }
    }
    income();
    if (wants === "total" && take(state, /\bhow much (?:money )?(?:did|have) i saved?\b|\bmy savings\b|\bsaved\b/)) wants = "saved";
  }

  const spending = /\b(?:spend|spent|spending|cost|costs|buy|bought|expenses?)\b/.test(read.text);
  const { subjects, unknown } = subjectsIn(state.text, titles, spending);
  if (unknown) return unknownFrom({ unknown });

  /* Money that came in and money that went out cannot be added together. */
  const isIncome = (subject) => INCOME_CATEGORIES.includes(subject.category);
  if (subjects.some(isIncome)) {
    if (spending || !subjects.every(isIncome)) return NOT_KNOWN;
    kind = "income";
  }

  const verb = /\b(?:spend|spends|spent|spending|spendings|expenses?|expenditure|cost|costs|paid|pay|payments?|purchases?|buy|bought|order|orders|ordered|transactions?|records?|total|put)\b/.test(read.text);
  const onlyFilters = filters.methods && dates.length && !state.text.replace(/@\d/g, "").trim();
  if (!asked && !verb && !comparing && !onlyFilters && !subjects.length && ["total", "average"].includes(wants)) return NOT_KNOWN;
  if (wants === "saved" && (subjects.length || comparing || Object.keys(filters).length)) return NOT_KNOWN;
  if (/^top/.test(wants) && (subjects.length || comparing)) return NOT_KNOWN;

  const query = { wants, records: kind, per, top, filters };

  if (comparing) {
    if (!["total", "count"].includes(wants)) return NOT_KNOWN;
    if (dates.length === 2 && subjects.length <= 1) return { kind: "compare", ...query, by: "date", dates, subjects };
    if (dates.length <= 1 && subjects.length === 2) return { kind: "compare", ...query, by: "subject", dates, subjects };
    return NOT_KNOWN;
  }
  if (dates.length > 1 || / or /.test(state.text)) return NOT_KNOWN;
  return { kind: "records", ...query, date: dates[0] ?? null, subjects };
};

/** `known` holds the person's own names: `{ titles, goals, bills }`. */
const readQuestion = (question, today, known) => {
  const text = tidy(question);
  return readAfford(text, today) ?? readNow(text, today, known) ?? readRecords(text, today, known.titles);
};

module.exports = { readQuestion };
