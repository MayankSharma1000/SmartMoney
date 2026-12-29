/*
 * Ways to save and invest. These explain how each works; none is a tip to buy.
 * `teen: false` leaves it out of the teen version. `rules` need a fact each.
 */
export const OPTIONS = [
  {
    id: "savings", name: "Savings account", risk: "Low", good: "Money you may need any day",
    how: "The bank keeps your money and pays a little interest. You can take it out at any time.",
    lock: "None", least: "Set by the bank", tax: "Interest counts as income",
    who: "Anyone. A parent helps if you are under 18", start: "Visit a bank with your ID, or use its own app.",
    rules: [["Covered up to ₹5 lakh in each bank if the bank fails.", "depositCover"], ["The post office account pays 4% a year.", "savingsRates"]]
  },
  {
    id: "rd", name: "Recurring deposit", risk: "Low", good: "Saving the same amount each month",
    how: "You put in a fixed amount every month. The rate is set on day one and does not change.",
    lock: "The time you choose", least: "Set by the bank", tax: "Interest counts as income",
    who: "Anyone. A parent helps if you are under 18", start: "Open one in your bank’s app or at the branch.",
    rules: [["In a bank, it is covered up to ₹5 lakh, along with your other money there.", "depositCover"]]
  },
  {
    id: "fd", name: "Fixed deposit", risk: "Low", good: "Money you need on a known date",
    how: "You leave one amount for a set time at a set rate. If you take it out early, you often earn less.",
    lock: "The time you choose", least: "Set by the bank", tax: "Interest counts as income",
    who: "Anyone. A parent helps if you are under 18", start: "Open one in your bank’s app or at the branch.",
    rules: [["In a bank, it is covered up to ₹5 lakh, along with your other money there.", "depositCover"], ["The five-year post office deposit pays 7.5% a year.", "savingsRates"]]
  },
  {
    id: "ppf", name: "PPF", risk: "Low", good: "Goals 15 years away",
    how: "A long savings plan run by the government. The rate can change every three months.",
    lock: "15 years, with some early withdrawals", least: "₹500 a year", tax: "Growth is tax-free",
    who: "Anyone. A parent runs it if you are under 18", start: "Ask a bank or a post office.",
    rules: [["You can put in ₹500 to ₹1.5 lakh a year. It runs for 15 years.", "ppfRules"], ["It pays 7.1% a year.", "savingsRates"]]
  },
  {
    id: "funds", name: "Mutual fund", risk: "Medium to high", good: "Goals five years away or more",
    how: "Many people’s money is pooled to buy lots of shares, loans or both. Its worth goes up and down.",
    lock: "Often none", least: "Set by the fund", tax: "Tax on the gain when you sell",
    who: "Anyone. A parent runs it if you are under 18", start: "Use a firm on SEBI’s list. Check it with SEBI Check first.",
    rules: [["For share funds held over a year, gains above ₹1.25 lakh a year are taxed at 12.5%.", "shareTax"], ["Under 18, a parent or guardian runs the account.", "minorFunds"], ["SEBI Check tells you if a UPI ID or account is real.", "sebiCheck"]]
  },
  {
    id: "gold", name: "Gold", risk: "Medium", good: "A small part of a mix",
    how: "You can buy metal, or a fund that holds gold. It pays no interest. You gain only if the price goes up.",
    lock: "None", least: "Set by the seller", tax: "Tax on the gain when you sell",
    who: "Anyone. A parent helps if you are under 18", start: "Compare making charges on jewellery with the fees of a gold fund.",
    rules: []
  },
  {
    id: "shares", name: "Shares", risk: "High", good: "Money you can leave for many years", teen: false,
    how: "You own a small part of one company. It may do very well, or you may lose most of it.",
    lock: "None", least: "The price of one share", tax: "Tax on the gain when you sell",
    who: "Adults", start: "Open a demat account with a broker on SEBI’s list.",
    rules: [["Held over a year, gains above ₹1.25 lakh a year are taxed at 12.5%.", "shareTax"], ["SEBI Check tells you if a UPI ID or account is real.", "sebiCheck"]]
  },
  {
    id: "nps", name: "NPS", risk: "Medium", good: "Income after you stop work", teen: false,
    how: "A pension plan. Your money goes into a mix of shares and loans that you choose.",
    lock: "Until 60, or for 15 years", least: "Set by the scheme", tax: "Has its own rules. Ask a tax expert",
    who: "Age 18 to 85", start: "Join through a bank or the official NPS site.",
    rules: [["If you have over ₹12 lakh when you leave, at least 20% must buy a pension.", "nps"]]
  }
];

/* The lines of the side-by-side table. */
export const ROWS = [
  ["good", "Good for"], ["risk", "Risk of loss"], ["lock", "Locked for"], ["least", "Least you need"], ["tax", "Tax"], ["who", "Who can open it"]
];
