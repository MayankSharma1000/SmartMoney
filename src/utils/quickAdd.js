import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../../shared/options.mjs";
import { addDays } from "./days.js";

/*
 * Reads a purchase typed the way people say it: "450 swiggy yesterday upi".
 * Plain rules, so the same words always give the same answer.
 */

const METHODS = {
  UPI: ["upi", "gpay", "phonepe", "paytm", "bhim"],
  Cash: ["cash"],
  "Credit Card": ["credit card", "credit", "cc"],
  "Debit Card": ["debit card", "debit", "card"],
  "Net Banking": ["net banking", "netbanking", "neft", "imps"]
};

const HINTS = {
  "Pocket money": ["pocket money", "allowance"],
  Salary: ["salary", "payday"],
  Gift: ["birthday money", "from nani", "from dadi", "from nana", "from dada", "from grandma", "from grandpa"],
  Refund: ["refund", "cashback"],
  Interest: ["interest"],
  Freelance: ["freelance"],
  Food: [
    "swiggy", "zomato", "blinkit", "zepto", "bigbasket", "grocery", "groceries", "lunch", "dinner",
    "breakfast", "snack", "snacks", "samosa", "chai", "tea", "coffee", "juice", "pizza", "burger",
    "biryani", "dosa", "momos", "maggi", "chips", "ice cream", "canteen", "restaurant", "milk",
    "vegetables", "fruit", "cafe"
  ],
  Transport: [
    "uber", "ola", "rapido", "auto", "bus", "metro", "taxi", "cab", "petrol", "diesel", "fuel", "parking"
  ],
  Travel: ["flight", "hotel", "train", "irctc", "trip", "oyo"],
  Bills: [
    "rent", "electricity", "recharge", "wifi", "internet", "phone bill", "gas", "water bill", "emi",
    "insurance", "maintenance"
  ],
  Entertainment: [
    "movie", "movies", "netflix", "hotstar", "spotify", "prime", "game", "games", "concert", "bookmyshow"
  ],
  Health: ["medicine", "medicines", "doctor", "pharmacy", "hospital", "gym", "dentist"],
  Education: [
    "book", "books", "notebook", "notebooks", "tuition", "course", "school", "college", "fees", "pen",
    "pens", "stationery"
  ],
  Shopping: ["amazon", "flipkart", "myntra", "clothes", "shoes", "shirt", "t-shirt", "gift", "toy", "toys"]
};

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const AMOUNT =
  /(?:^|\s)(\+)?\s*(?:₹|rs\.?\s*|inr\s*)?(\d[\d,]*(?:\.\d{1,2})?)(k)?(?:\s*(?:rs|rupees|\/-))?(?=\s|$)/i;

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (text) => new RegExp(`(?:^|\\s)${escape(text)}(?=\\s|$)`, "i");

/** The first match for any word in `groups`, longest words first. */
const findWord = (text, groups) =>
  Object.entries(groups)
    .flatMap(([name, words]) => words.map((each) => ({ name, each })))
    .sort((a, b) => b.each.length - a.each.length)
    .find(({ each }) => word(each).test(text));

const readDate = (text, today) => {
  const rules = [
    [/(?:^|\s)today(?=\s|$)/i, () => today],
    [/(?:^|\s)yesterday(?=\s|$)/i, () => addDays(today, -1)],
    [/(?:^|\s)(\d{1,2}) days? ago(?=\s|$)/i, ([, days]) => addDays(today, -Number(days))],
    [
      new RegExp(`(?:^|\\s)(?:on |last )?(${WEEKDAYS.join("|")})(?=\\s|$)`, "i"),
      ([, name]) => {
        const back = (new Date(`${today}T00:00:00Z`).getUTCDay() - WEEKDAYS.indexOf(name.toLowerCase()) + 7) % 7;
        return addDays(today, -(back || 7));
      }
    ],
    [
      new RegExp(`(?:^|\\s)(?:on )?(\\d{1,2})(?:st|nd|rd|th)? (${MONTHS.join("|")})[a-z]*(?=\\s|$)`, "i"),
      ([, day, month]) => {
        const rest = `-${String(MONTHS.indexOf(month.toLowerCase()) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
        const year = Number(today.slice(0, 4));
        /* "28 Dec" typed in January means last month, not next December. */
        const date = `${year}${rest}` <= today ? `${year}${rest}` : `${year - 1}${rest}`;
        const real = new Date(`${date}T00:00:00Z`);
        return !Number.isNaN(real.getTime()) && real.toISOString().startsWith(date) ? date : null;
      }
    ]
  ];

  for (const [pattern, toDate] of rules) {
    const match = text.match(pattern);
    const date = match && toDate(match);
    if (date) return { date, text: text.replace(pattern, " ") };
  }
  return { date: today, text };
};

const tidy = (text) => {
  const title = text.replace(/\s+/g, " ").replace(/^(?:for|on|at) /i, "").trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
};

/** `{ record }` when it can be saved, `{ hint }` when something is missing. */
export const readQuickAdd = (typed, today) => {
  let text = ` ${typed.trim()} `;
  if (!text.trim()) return {};

  /* Dates go first, so the 12 in "12 jan" is not taken as the amount. */
  const dated = readDate(text, today);
  text = dated.text;

  const found = text.match(AMOUNT);
  const amount = found ? Number(found[2].replace(/,/g, "")) * (found[3] ? 1000 : 1) : 0;
  if (!amount) return { hint: "Add the amount, like 450 lunch" };
  text = text.replace(AMOUNT, " ");

  const paidWith = findWord(text, METHODS);
  if (paidWith) text = text.replace(word(paidWith.each), " ");

  const title = tidy(text);
  if (title.length < 2) return { hint: "Say what it was for, like 450 lunch" };

  const moneyIn = Boolean(found[1]) || /^from /i.test(title);
  const hint = findWord(text, HINTS)?.name;
  const named = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(
    (category) => category.toLowerCase() === title.toLowerCase()
  );
  const guess = named || hint || "Other";

  return {
    record: {
      title,
      amount: Math.round(amount * 100) / 100,
      date: dated.date,
      category: moneyIn && !INCOME_CATEGORIES.includes(guess) ? "Other income" : guess,
      paymentMethod: paidWith?.name || "Cash"
    }
  };
};
