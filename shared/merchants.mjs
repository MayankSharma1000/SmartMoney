/*
 * Which category a purchase belongs to, from its name. Someone's own corrections
 * come first, then these words. Anything else is "Other", never a guess.
 */
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./options.mjs";

const WORDS = {
  "Pocket money": ["pocket money", "allowance"],
  Salary: ["salary", "payday"],
  Gift: ["birthday money", "from nani", "from dadi", "from nana", "from dada", "from grandma", "from grandpa"],
  Refund: ["refund", "cashback"],
  Interest: ["interest"],
  Freelance: ["freelance"],
  Food: [
    "swiggy", "zomato", "blinkit", "zepto", "instamart", "bigbasket", "dmart", "grocery", "groceries", "kirana",
    "lunch", "dinner", "breakfast", "snack", "snacks", "samosa", "chai", "tea", "coffee", "juice", "pizza",
    "burger", "biryani", "dosa", "momos", "maggi", "chips", "ice cream", "canteen", "restaurant", "milk",
    "vegetables", "fruit", "fruits", "cafe", "bakery", "dominos", "domino's", "kfc", "mcdonalds", "mcdonald's",
    "starbucks", "haldiram", "haldirams", "dhaba", "sweets", "tiffin"
  ],
  Transport: [
    "uber", "ola", "rapido", "auto", "bus", "metro", "taxi", "cab", "petrol", "diesel", "fuel", "parking",
    "fastag", "toll", "rickshaw", "indian oil", "hp petrol", "bharat petroleum"
  ],
  Travel: [
    "flight", "hotel", "train", "irctc", "trip", "oyo", "makemytrip", "goibibo", "indigo", "air india",
    "redbus", "airbnb", "cleartrip"
  ],
  Bills: [
    "rent", "electricity", "recharge", "wifi", "internet", "broadband", "phone bill", "gas", "water bill", "emi",
    "insurance", "maintenance", "airtel", "jio", "bsnl", "vodafone", "lic", "dth", "tata power", "bescom"
  ],
  Entertainment: [
    "movie", "movies", "netflix", "hotstar", "spotify", "prime", "prime video", "game", "games", "concert",
    "bookmyshow", "pvr", "inox", "youtube premium", "steam", "playstation", "sonyliv", "jiohotstar"
  ],
  Health: [
    "medicine", "medicines", "doctor", "dr", "pharmacy", "hospital", "clinic", "gym", "dentist", "apollo",
    "pharmeasy", "1mg", "netmeds", "practo", "cult fit", "lab test"
  ],
  Education: [
    "book", "books", "notebook", "notebooks", "tuition", "course", "school", "college", "fees", "pen",
    "pens", "stationery", "udemy", "coursera", "coaching", "exam"
  ],
  Shopping: [
    "amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho", "croma", "ikea", "decathlon", "zara", "lifestyle",
    "clothes", "shoes", "shirt", "t-shirt", "jeans", "gift", "toy", "toys"
  ]
};

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = (words) => new RegExp(`(?:^| )${escape(words)}(?= |$)`);

/* Longest first, so "water bill" wins over a shorter word inside it. */
const KNOWN = Object.entries(WORDS)
  .flatMap(([category, words]) => words.map((words) => ({ category, length: words.length, found: pattern(words) })))
  .sort((a, b) => b.length - a.length);

/** The name without order numbers, signs and capitals: "SWIGGY*Order 8821" is "swiggy order". */
export const merchantOf = (title) =>
  title
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N}'-]+/gu, " ")
    .split(" ")
    .filter((word) => word && !/^[\d'-]+$/.test(word) && !/\d{3,}/.test(word))
    .join(" ");

/** The category the word list gives, before anything learned. */
export const usualCategory = (title) => {
  const name = merchantOf(title);
  const same = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find((category) => category.toLowerCase() === name);
  return same || KNOWN.find(({ found }) => found.test(name))?.category || "Other";
};

/** `learned` is `{ merchant: category }`. The longest name that fits wins. */
export const guessCategory = (title, learned = {}) => {
  const name = merchantOf(title);
  const own = Object.keys(learned)
    .filter((merchant) => pattern(merchant).test(name))
    .sort((a, b) => b.length - a.length)[0];
  return own ? learned[own] : usualCategory(title);
};
