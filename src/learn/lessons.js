/*
 * The lessons. Short sentences and everyday words: a test checks that a
 * 12-year-old can read them. `fact` names an entry in facts.js, and every rate,
 * limit or rule needs one. `widget` is something to try, in components/Widgets.
 */
const q = (ask, options, answer, why) => ({ ask, options, answer, why });

export const LESSON_WORDS = {
  /* ---------- Ages 12 to 17 ---------- */

  "bank-account": {
    title: "Open your first bank account",
    about: "What to take, who to ask and how to keep it safe.",
    cards: [
      { title: "Why have one?", text: "Cash can get lost. Money in a bank is safer, and the bank pays you a little extra for keeping it there. That extra is called interest." },
      { title: "Can I open one?", text: "Yes. A parent can open one with you at any age. From age 10, banks may let you run it on your own. Each bank sets its own limits, so ask first.", fact: "minorAccounts" },
      { title: "What to take", text: "Go with a parent. Take your Aadhaar card, a photo and proof of your age. Your parent brings their own ID too. Ask the bank for its full list before you go." },
      { title: "Is my money safe?", text: "If a bank fails, your money is covered up to ₹5 lakh in each bank. That counts what you put in and the interest.", fact: "depositCover" }
    ],
    questions: [
      q("What is interest on savings?", ["A fee you pay the bank", "Extra money the bank pays you", "A kind of card"], 1, "The bank pays you a little for keeping your money there."),
      q("You are 13. Who sets the limits on an account you run yourself?", ["Your school", "Your friends", "Your bank"], 2, "Each bank sets its own limits. Ask before you open it."),
      q("Can a child’s account go below zero?", ["No, never", "Yes, a little", "Only at night"], 0, "Banks must keep a child’s account at zero or more, so you cannot owe money on it."),
      q("Someone calls and says they are from your bank. They want your PIN. What do you do?", ["Tell them", "Hang up and tell a parent", "Send it by text"], 1, "Real banks never ask for your PIN.")
    ]
  },

  "needs-and-wants": {
    title: "Needs and wants",
    about: "Make your pocket money last.",
    cards: [
      { title: "What is a need?", text: "A need is something you must have, like lunch or the bus to school. A want is nice to have, like a new game. Both are fine. Needs come first." },
      { title: "Try it", text: "Sort these. There can be more than one good answer, but ask what happens if you go without.", widget: "sort" },
      { title: "Save first", text: "Put some money in your goal on the day you get it. Then spend what is left. If you wait until the end of the week, there is often nothing left to save." },
      { title: "Wait a day", text: "Do you want to buy something big? Wait one day. If you still want it tomorrow, look at your goal and choose." }
    ],
    questions: [
      q("Which one is a need?", ["A new phone case", "The bus to school", "A second pizza"], 1, "You must get to school. The others can wait."),
      q("When is the best time to save?", ["When you get the money", "When you have some left", "Next year"], 0, "Money you save first cannot be spent by mistake."),
      q("You get ₹500 a week and save ₹200. How much can you spend?", ["₹500", "₹200", "₹300"], 2, "500 less 200 is 300."),
      q("You see shoes you love. What helps most?", ["Buy them now", "Wait a day, then choose", "Borrow the money"], 1, "Many wants fade in a day. The ones that stay may be worth saving for.")
    ]
  },

  "saving-grows": {
    title: "How saving grows",
    about: "Small amounts can become big ones.",
    cards: [
      { title: "Interest on interest", text: "Say you have ₹1,000 and it grows 10% in a year. Now you have ₹1,100. Next year the whole ₹1,100 grows, so you get ₹110, not ₹100. This is called compound growth." },
      { title: "Try it", text: "Move the slider. See how much is your own money and how much is growth.", widget: "grow" },
      { title: "Time matters most", text: "The longer you leave money to grow, the more it helps you. Starting early with a little can beat starting late with a lot." },
      { title: "Prices grow too", text: "Things cost more over time. This is called inflation. If prices go up faster than your savings, your money buys less.", fact: "inflation" }
    ],
    questions: [
      q("You have ₹1,000 and it grows 10%. How much now?", ["₹1,010", "₹1,100", "₹2,000"], 1, "10% of 1,000 is 100. Add it on to get 1,100."),
      q("What does compound growth mean?", ["Growth on your growth", "Money that never changes", "A loan"], 0, "Last year’s growth also grows this year."),
      q("Asha saves from age 13. Ravi saves the same each month from age 20. Who has more at 25?", ["Ravi", "The same", "Asha"], 2, "Asha saved for longer, so more went in and it had more time to grow."),
      q("What is inflation?", ["Prices going up", "A bank card", "Free money"], 0, "When prices go up, the same money buys less.")
    ]
  },

  "safe-upi": {
    title: "Pay safely with UPI",
    about: "Your PIN, QR codes and what to check.",
    cards: [
      { title: "What a PIN does", text: "Your UPI PIN sends money out. You never need it to get money. If someone says “enter your PIN to receive”, it is a trick.", fact: "upiPin" },
      { title: "Read the name", text: "Before you pay, look at the name on the screen. Is it the person or shop you mean to pay? Check the amount too. Then type your PIN." },
      { title: "Keep it secret", text: "Do not share your PIN with friends. Do not write it down. Cover the screen when you type it. If someone saw it, change it." },
      { title: "Ask before you join", text: "Rules for young people differ from app to app. Ask a parent before you set up a payment app." }
    ],
    questions: [
      q("When do you need your UPI PIN?", ["To get money", "To send money", "To say hello"], 1, "A PIN is only for sending money."),
      q("A man says, “Scan this code and you will get ₹500.” What is it?", ["A gift", "A trick", "A game"], 1, "You scan a code to pay, not to be paid."),
      q("What should you check before you pay?", ["The name and amount", "The weather", "Your battery"], 0, "If the name is wrong, stop."),
      q("Your best friend asks for your PIN. What do you say?", ["Yes, they are my friend", "Only this once", "No, it is just for me"], 2, "A PIN is for one person only, even with friends.")
    ]
  },

  "spot-a-trick": {
    title: "Spot a money trick",
    about: "Four signs, and what to do.",
    cards: [
      { title: "They rush you", text: "“Do it now or lose it!” Tricks need you to act fast, so you do not stop to think. Real offers can wait while you ask someone." },
      { title: "It sounds too good", text: "No one can promise to double your money. A big prize from a contest you never joined is not real." },
      { title: "They want a secret", text: "They ask for a PIN, a password or a code from a text. Or they say, “Do not tell your parents.” Stop right there." },
      { title: "If it happens to you", text: "It is not your fault. Tell a parent at once. They can call the bank, and then 1930, the national helpline. The faster you tell someone, the better.", fact: "helpline" }
    ],
    questions: [
      q("“Pay ₹99 and get double back tomorrow.” Real or a trick?", ["Real", "A trick"], 1, "No one can promise to double your money."),
      q("Someone says, “Keep this a secret from your parents.” What does it tell you?", ["It is a nice surprise", "It is a warning sign"], 1, "People who want secrets often want your money."),
      q("A friend’s account asks you for money by text. What first?", ["Send it fast", "Call your friend to check"], 1, "The account may be stolen. A quick call can tell you."),
      q("You sent money to a cheat. What now?", ["Hide it", "Wait a week", "Tell a parent now"], 2, "Speed helps. A parent can call the bank and 1930.")
    ]
  },

  "how-investing-works": {
    title: "How investing works",
    about: "Why it can go up and down.",
    cards: [
      { title: "Saving or investing?", text: "Saving keeps money safe for soon. Investing uses money to buy something that may grow over many years. It may also fall." },
      { title: "What is a share?", text: "A share is a tiny part of a company. If the company does well, your share may be worth more. If it does badly, it may be worth less." },
      { title: "Do not pick just one", text: "A fund buys small parts of many companies. If one does badly, the others may help. This is called spreading your money." },
      { title: "At your age", text: "Until you are 18, a parent runs any real account for you. For now, you can practise here with pretend money.", fact: "minorFunds", link: { to: "/learn/practice", name: "Try pretend investing" } }
    ],
    questions: [
      q("You need the money next month. What fits best?", ["Saving", "Investing"], 0, "Investments can fall. Money you need soon should be safe."),
      q("What is a share?", ["A small part of a company", "A loan from a friend", "A bank card"], 0, "You own a tiny piece of it."),
      q("Why do people buy many companies and not one?", ["It looks nice", "If one falls, others may help", "It is a rule"], 1, "It spreads the risk."),
      q("Can an investment lose money?", ["No", "Yes"], 1, "Yes. That is why it suits money you will not need for years.")
    ]
  },

  "earn-a-little": {
    title: "Earn a little yourself",
    about: "Safe ways to make your own money.",
    cards: [
      { title: "Start at home", text: "Ask if there are extra jobs you can do for pay, like washing the car or helping a younger child read. Agree on the pay before you start." },
      { title: "Use what you are good at", text: "Can you draw, bake or fix a bike? You could sell cards at a school fair, or teach a friend to play the guitar." },
      { title: "Sell what you do not use", text: "Old books and toys can help someone else. Ask a parent first. Let them handle the sale if it is online." },
      { title: "Stay safe", text: "Never pay to get work. Never meet a stranger alone. School comes first. Always tell a parent what you are doing and who it is for." }
    ],
    questions: [
      q("What should you agree on before you start a job?", ["The pay", "The music", "Nothing"], 0, "Then no one is upset at the end."),
      q("A website asks you to pay ₹200 to join and earn. What is it?", ["A good start", "A trick"], 1, "You should never pay to get work."),
      q("You spend ₹100 on paper and sell cards for ₹350. What did you make?", ["₹350", "₹450", "₹250"], 2, "350 less 100 is 250. That is your profit."),
      q("Who should know about your job?", ["A parent", "No one"], 0, "It keeps you safe.")
    ]
  },

  /* ---------- Adults ---------- */

  "split-your-income": {
    title: "Split your income",
    about: "Give every rupee a job on payday.",
    cards: [
      { title: "Three jobs for money", text: "Needs are rent, food, bills and travel to work. Wants are eating out, shopping and fun. Savings are for later. Most plans start with these three." },
      { title: "A place to start", text: "Many people begin with 50% for needs, 30% for wants and 20% for savings. It is a rough guide, not a rule. In a big city, needs may take more." },
      { title: "Save on payday", text: "Move your savings on the day you get paid. Then you live on the rest and do not have to think about it." },
      { title: "See yours", text: "Your income plan shows this split next to what you really spent.", link: { to: "/learn/income-plan", name: "Open your income plan" } }
    ],
    questions: [
      q("You earn ₹40,000 and save 20%. How much is that?", ["₹2,000", "₹8,000", "₹20,000"], 1, "20% of 40,000 is 8,000."),
      q("Which one is a want?", ["Rent", "Medicine", "A film ticket"], 2, "It is nice to have, and it can wait."),
      q("When is the easiest day to save?", ["Payday", "The last day of the month"], 0, "Money you move first is not spent by mistake."),
      q("Your needs take 65%. What makes sense?", ["Give up", "Take less for wants and save what you can", "Borrow for the rest"], 1, "The split is a guide. A small saving still counts.")
    ]
  },

  "rainy-day": {
    title: "Build a rainy-day fund",
    about: "So a bad month stays a small problem.",
    cards: [
      { title: "What it is for", text: "A lost job, a hospital bill or a broken phone. A rainy-day fund pays for these, so you do not have to borrow." },
      { title: "How much?", text: "A common guide is three to six months of needs. That can look huge. Start with one month. Even ₹1,000 is better than none." },
      { title: "Where to keep it", text: "Keep it where you can get it fast, like a savings account. Do not put it in shares. They may be down on the day you need it." },
      { title: "Is it safe in a bank?", text: "If a bank fails, you are covered up to ₹5 lakh in each bank. This counts all your accounts there and the interest.", fact: "depositCover" }
    ],
    questions: [
      q("Your needs cost ₹20,000 a month. How much is three months?", ["₹23,000", "₹60,000", "₹2,00,000"], 1, "20,000 times 3 is 60,000."),
      q("Where should this money be?", ["In shares", "In a savings account", "Lent to a friend"], 1, "You may need it in a hurry."),
      q("You have ₹7 lakh in one bank. How much is covered if it fails?", ["All of it", "None", "₹5 lakh"], 2, "The limit is ₹5 lakh for each person in each bank."),
      q("Which is a good use of the fund?", ["A sale on shoes", "A hospital bill", "A trip"], 1, "It is for things you could not plan.")
    ]
  },

  "costly-debt": {
    title: "Get out of costly debt",
    about: "Why card bills grow, and how to stop them.",
    cards: [
      { title: "Cards can cost a lot", text: "Pay your card bill in full and there is no interest on it. Pay less, and one big card firm may charge up to 3.75% a month. That is 45% a year.", fact: "cardInterest" },
      { title: "Try it", text: "Move the slider to see how long a ₹50,000 bill takes to clear.", widget: "debt" },
      { title: "The smallest payment", text: "The “minimum due” keeps your card out of trouble. It does not stop the interest. Pay as much more as you can." },
      { title: "Which one first?", text: "Pay the least you must on every loan. Put all the extra on the one with the highest rate. When it is gone, move to the next." }
    ],
    questions: [
      q("You pay only the minimum due. What happens to the rest?", ["It is free", "It grows with interest", "It goes away"], 1, "Interest is added until you pay it all."),
      q("One loan costs 40% a year and one costs 9%. Where does extra money go?", ["The 40% one", "The 9% one"], 0, "It saves you the most."),
      q("Your savings earn 4%. Your card costs 45%. What helps more?", ["Paying the card", "Adding to savings"], 0, "You stop paying 45%, which is far more than 4%."),
      q("A lender wants a fee before it gives you a loan. What is it?", ["Normal", "A warning sign"], 1, "Paying first to get a loan is a common trick.")
    ]
  },

  insurance: {
    title: "Cover the big risks",
    about: "Health and life cover in plain words.",
    cards: [
      { title: "What it does", text: "You pay a little each year. If something big goes wrong, the insurer pays the large bill. You hope you never use it." },
      { title: "Health cover", text: "It helps to pay hospital bills. Check the limit, what is left out and how long you must wait for old illnesses. Cover from your job may end when the job does." },
      { title: "Life cover", text: "It pays your family if you die. It matters most if someone lives on your income. Plain cover with no savings part is called term insurance." },
      { title: "You can change your mind", text: "A new policy of a year or more comes with 30 days to read it. If it is not right, you can give it back in that time.", fact: "freeLook" }
    ],
    questions: [
      q("Who needs life cover the most?", ["A person with no one to support", "A parent whose family lives on one pay"], 1, "It protects people who need your income."),
      q("What is term insurance?", ["Life cover with no savings part", "A bank deposit", "A car loan"], 0, "You pay for cover only, so it often costs less."),
      q("You have health cover at work. What should you ask?", ["What colour the card is", "What happens if I leave"], 1, "It may end when your job does."),
      q("You bought a policy ten days ago and it is wrong for you. What can you do?", ["Nothing", "Give it back"], 1, "You have 30 days to return a new policy of a year or more.")
    ]
  },

  "beat-inflation": {
    title: "Keep up with prices",
    about: "Why money that sits still gets smaller.",
    cards: [
      { title: "Prices go up", text: "The aim in India is for prices to go up about 4% a year. At that pace, what costs ₹100 now costs about ₹148 in ten years.", fact: "inflation" },
      { title: "What it does to cash", text: "₹1,00,000 in a drawer is still ₹1,00,000 in ten years. But it would buy only what about ₹67,600 buys today." },
      { title: "Try it", text: "See how money may grow if you add some each month.", widget: "grow" },
      { title: "Real growth", text: "If your money grows 7% and prices go up 4%, you are about 3% better off. That last number is the one that counts." }
    ],
    questions: [
      q("Your savings grow 4% and prices go up 6%. Are you better off?", ["Yes", "No"], 1, "Prices went up more, so your money buys less."),
      q("What is real growth?", ["Growth after price rises", "Growth on paper", "Growth before tax"], 0, "It tells you what your money can buy."),
      q("Which money should still stay in the bank?", ["Money you need soon", "Money for 20 years away"], 0, "Being safe matters more than growth when you need it soon."),
      q("A fund grew 9% last year. Will it do so next year?", ["Yes, for sure", "No one can know"], 1, "The past does not promise the future.")
    ]
  },

  "ways-to-invest": {
    title: "Ways to invest",
    about: "Match the choice to when you need the money.",
    cards: [
      { title: "Start with when", text: "Do you need it within three years? Keep it safe, in a bank or a deposit. Is it for ten years or more? You have time to ride out the falls in shares." },
      { title: "Risk and reward", text: "Things that may grow more can also fall more. If someone says high growth and no risk, walk away." },
      { title: "Spread it", text: "A fund holds many shares or loans in one go. An index fund just follows the market, and its fees are often low. Fees come out of your money every year." },
      { title: "Check who you pay", text: "Use SEBI Check to see if a UPI ID or bank account really belongs to a firm on SEBI’s list. Do this before you send money.", fact: "sebiCheck", link: { to: "/learn/grow", name: "Compare the options" } }
    ],
    questions: [
      q("You need the money for college fees next year. What fits?", ["Shares", "A bank deposit"], 1, "A year is too short to wait out a fall."),
      q("“12% a month, no risk.” What is it?", ["A good deal", "A trick"], 1, "No honest firm can promise that."),
      q("Why do fees matter?", ["They come out every year", "They do not"], 0, "A small fee each year adds up over a long time."),
      q("The market falls 15% and your goal is 12 years away. What may help?", ["Sell it all in fear", "Look at your plan and give it time"], 1, "You have time. Selling now makes the loss real.")
    ]
  },

  "after-a-fraud": {
    title: "What to do after a fraud",
    about: "The first hour matters. So do the first five days.",
    cards: [
      { title: "First, call your bank", text: "Ask them to block the card, UPI or account. Use the number on your card or the bank’s own site. Do not use a number from a text or a search ad." },
      { title: "Then call 1930", text: "This is the national helpline for online money fraud. You can also report it at cybercrime.gov.in. Note down the number they give you.", fact: "helpline" },
      { title: "Do it within five days", text: "New RBI rules cover payments from 1 January 2027. If the leak was not your fault or the bank’s, and you tell the bank within five days, you should lose nothing. For some smaller losses you may get part back, but only if you told both the bank and 1930 within five days.", fact: "fraudRules" },
      { title: "No one arrests you by video", text: "Callers may say they are police and keep you on a video call. It is fake. No agency in India arrests people that way. Hang up and call 1930.", fact: "videoArrest" }
    ],
    questions: [
      q("Money left your account and it was not you. What is first?", ["Call the bank", "Post about it", "Wait for the monthly statement"], 0, "The bank can block more payments at once."),
      q("Which number is the national helpline?", ["1930", "1800", "100200"], 0, "1930 is for online money fraud."),
      q("“This is the police. Stay on this video call or we arrest you.” What is it?", ["A real arrest", "A trick"], 1, "No agency arrests people by video call."),
      q("Someone offers to get your lost money back for a fee. What is it?", ["Help", "Often a second trick"], 1, "Cheats return to people who lost money. The helpline is free.")
    ]
  },

  "earn-more": {
    title: "Earn more",
    about: "Ideas for a salary, a business or a side job.",
    cards: [
      { title: "In a job", text: "Write down what you did this year and what it was worth. Look up what others get for the same work. Then ask for a raise with both in hand." },
      { title: "On the side", text: "Sell a skill you have: teach, write, design, repair or cook. Start with one customer. Check that your job lets you do it." },
      { title: "In a business", text: "List what each thing you sell costs you and what it earns. Do more of what pays well. Keep the money of the business apart from your own." },
      { title: "Learn one thing", text: "Pick a skill that jobs near you ask for. Try a free course first. If you pay for one, ask to speak to people who took it." }
    ],
    questions: [
      q("What helps most when you ask for a raise?", ["Being angry", "Proof of what you did", "Luck"], 1, "Facts are hard to argue with."),
      q("You sell a cake for ₹600. It costs ₹380 to make. What do you earn?", ["₹220", "₹600", "₹980"], 0, "600 less 380 is 220."),
      q("“Work from home, ₹50,000 a week, pay ₹999 to join.” What is it?", ["A trick", "A good job"], 0, "Real work pays you. You do not pay it."),
      q("Your pay goes up ₹5,000. What is a smart first step?", ["Save some of it before you get used to it", "Spend it all"], 0, "It is easy to save money you never got used to having.")
    ]
  }
};
