/* Every list of choices, used by both the app and the API. */

export const EXPENSE_CATEGORIES = [
  "Food", "Transport", "Shopping", "Bills", "Entertainment",
  "Health", "Education", "Travel", "Other"
];

/* No name is in both lists, so a category alone says whether money came in or went out. */
export const INCOME_CATEGORIES = [
  "Salary", "Pocket money", "Gift", "Business", "Freelance",
  "Interest", "Refund", "Money I had", "Other income"
];

export const kindOf = (category) => (INCOME_CATEGORIES.includes(category) ? "income" : "expense");

export const PAYMENT_METHODS = [
  "UPI", "Cash", "Credit Card", "Debit Card", "Net Banking", "Auto Debit", "Other"
];

export const RECURRING_CATEGORIES = [
  "Bills", "Rent", "EMI", "Insurance", "Subscription",
  "Utilities", "Internet", "Education", "Health", "Other"
];

/* Money that arrives by itself, such as pocket money every Sunday. */
export const RECURRING_INCOME = ["Salary", "Pocket money", "Interest", "Other income"];

export const FREQUENCIES = ["Weekly", "Monthly", "Quarterly", "Yearly"];

export const GOAL_CATEGORIES = [
  "Emergency Fund", "Car", "House", "Travel",
  "Wedding", "Education", "Retirement", "Other"
];

export const DEBT_TYPES = [
  "Credit card", "Home loan", "Education loan", "Vehicle loan",
  "Personal loan", "Borrowed from someone", "Other"
];

export const HOLDING_TYPES = [
  "Bank account", "Cash", "Property",
  "Stock", "Mutual Fund", "ETF", "Gold", "Crypto",
  "Bond", "Fixed Deposit", "PPF", "NPS", "Other"
];

export const CURRENCIES = [
  "INR", "USD", "EUR", "GBP", "AED", "SGD", "CAD", "AUD", "JPY"
];

export const EMPLOYMENT_TYPES = [
  "Student", "Salaried", "Business", "Freelancer", "Retired", "Other"
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
