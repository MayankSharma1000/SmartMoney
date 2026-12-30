/* The quick questions on Home. Teens and adults each have their own. The ids are also in shared/lessons.js. */
const REAL = ["It’s real", "It’s a trick"];
const q = (id, ask, options, answer, why) => ({ id, ask, options, answer, why });

export const QUICK = {
  teen: [
    q("won-500", "“You won ₹500! Enter your UPI PIN to get it.”", REAL, 1, "You never need a PIN to get money. A PIN only sends money out."),
    q("ten-weeks", "You save ₹50 a week. How much is that in 10 weeks?", ["₹60", "₹500", "₹5,000"], 1, "50 times 10 is 500."),
    q("pay-friend-back", "Your friend is next to you and asks you to scan their code to pay back ₹40.", REAL, 0, "You know them and you owe it. Check the name and the amount before you pay."),
    q("which-need", "Which one is a need?", ["Lunch at school", "A new game", "Stickers"], 0, "You must eat. The others can wait."),
    q("bank-code", "“This is your bank. Read me the code we just sent you.”", REAL, 1, "Banks never ask for a code. Anyone who has it can take your money."),
    q("ten-percent", "You have ₹200 and it grows 10%. How much now?", ["₹210", "₹220", "₹400"], 1, "10% of 200 is 20."),
    q("double-money", "“Pay ₹99 now and get double back tomorrow.”", REAL, 1, "No one can promise to double your money. Ask a parent before you pay anyone new."),
    q("chips", "Two packs of the same chips: 50 g for ₹20, or 100 g for ₹35. Which gives more for your money?", ["50 g", "100 g"], 1, "Two small packs cost ₹40 for the same 100 g."),
    q("game-card", "A game asks for a parent’s card number to give you free coins.", REAL, 1, "Free things do not need a card. Ask a parent first."),
    q("goal-day", "What is the best time to put money in your goal?", ["The day you get it", "When some is left"], 0, "Money you save first is not spent by mistake.")
  ],
  adult: [
    q("power-cut", "“Your power will be cut tonight. Call this number and pay now.”", REAL, 1, "They want you to rush. Check your bill in the power firm’s own app."),
    q("part-card-bill", "Your card bill is ₹20,000 and you pay ₹2,000. What happens to the rest?", ["No interest if you pay on time", "Interest is added"], 1, "Interest stops only when you pay the full bill."),
    q("job-fee", "A job offer asks for ₹1,500 to “hold your place”.", REAL, 1, "Real firms do not charge you to give you a job."),
    q("prices-beat-savings", "Prices go up 6% and your savings grow 4%. What can you buy?", ["More", "Less", "The same"], 1, "Prices grew faster than your money."),
    q("refund-pin", "You get a refund from a shop. The app asks for your UPI PIN to receive it.", REAL, 1, "You never need a PIN to get money."),
    q("share-saved", "You earn ₹50,000 and save ₹10,000. What share is that?", ["10%", "20%", "25%"], 1, "10,000 is one fifth of 50,000."),
    q("customs-call", "“I am from customs. Stay on this video call or you will be arrested.”", REAL, 1, "No agency in India arrests people by video call. Hang up and call 1930."),
    q("not-in-shares", "Which money should not go into shares?", ["Rent for next month", "Savings for 15 years away"], 0, "Shares can fall just when you need the money."),
    q("in-app-notice", "Your bank’s app shows a new notice inside the app, after you log in. No link, no code.", REAL, 0, "It is in the bank’s own app and asks for nothing. That is the safe place to read it."),
    q("loan-year", "A loan of ₹1,000 at 3% a month. How much interest is that in a year, if you pay none of it back?", ["About ₹30", "About ₹120", "Over ₹360"], 2, "3% a month is 36% a year, and interest is added on interest too.")
  ]
};
