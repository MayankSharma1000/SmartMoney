# SmartMoney upgrade plan

Written 29 December 2026, after reading the code, running all 123 tests (they pass) and probing the running API.

## The goal

SmartMoney is the friend who knows about money: it shows where yours went, explains it in plain words, and helps you reach what you want next. Anyone aged 12 or over should manage without help.

Open the app, and within seconds know three things: **what is safe to spend, what is coming up, and what changed.** Every answer is calculated from your own records, shows its working, and is the same every time.

**"Better than using AI"** means this: a chatbot can misadd, needs your data sent to it, and cannot show you its sum. SmartMoney uses plain code and SQL instead. We only make that claim where a test proves it (see Phase 5). No paid AI service, the same choice as Mail Support Deflector.

## Who it is for

You enter your date of birth at sign-up, and it sets which version you get. Both use the same engine and data.

| | Teen (12 to 17) | Adult (18 and over) |
| --- | --- | --- |
| Home | Money I have, what I am saving for, what I can spend this week | Safe to spend, upcoming bills, what changed this month |
| Money in | Pocket money, gifts, small earnings | Salary, business, other income |
| Goals | "Headphones: 6 more weeks at 200 a week" | Purchase, emergency fund, home, retirement |
| Learn | Open a bank account, save, compound growth, UPI safety, spotting scams | Budgeting, emergency fund, insurance, debt, tax basics, investing |
| Investing | Learn and practise with pretend money | Options explained by goal, time and risk |
| Not shown | Loans, credit cards, trading | Nothing hidden |

At 18, a teen account moves to the adult version and keeps its history.

## What you can do in it

- **Create an account, log in, log out.** A recovery code given at sign-up resets a forgotten password, so no email service is needed.
- **Try the demo.** Two buttons on the first screen, "Demo as a teen" and "Demo as an adult". One click, no password. Each visitor gets a private sample copy that clears itself.
- **See where money went.** "You spent 8,400 on food, 1,200 more than last month", with the purchases behind it.
- **Reach a goal.** Say what you want, the price and the date. It gives the weekly amount, whether that fits your budget, and what to cut or how long to wait if it does not. Move a slider and the date changes at once.
- **Plan by income.** Enter your income and see a suggested split between needs, wants, savings and debt, which you can adjust.
- **Learn how money grows.** Each option (savings account, fixed and recurring deposits, PPF, mutual funds, gold, shares and more) has one page: how it works, risk, lock-in, minimum, tax, who can open it and how to start.
- **Grow your income.** Practical ideas by age and situation, such as skills, freelancing or asking for a raise.
- **Protect money.** Emergency fund progress, insurance basics, scam checks and what to do after fraud.
- **Know everything you own and owe.** Accounts, investments, loans and net worth in one place.

**What makes it interactive:** sliders that recalculate instantly, tappable charts that open the purchases behind them, short lessons with a quick question, goal milestones and a first-time tour. Milestones reward saving and learning, never spending.

**Plain words:** short sentences, no unexplained jargon, and tap any money term for its meaning.

## Rules that shape the design

These assume India. I read summaries, not the full legal texts, so have a professional check them before real under-18s sign up.

- **Children's data.** India's data protection law treats everyone under 18 as a child. It requires verifiable consent from a parent and bars tracking and behavioural monitoring. Most duties start 18 months after November 2025, so around May 2027. A child ticking a box is not enough.
  - *Our design:* until a parent has approved, a teen's records stay in their own browser and are not sent to our server. Accounts saved online for teens stay switched off until a proper parent-approval step is built and legally checked. The teen demo uses invented data only. No ads or tracking for anyone.
- **Bank accounts.** Since 2025, RBI lets banks offer accounts that children aged 10 and over run themselves. Each bank sets its own limits. The guide says so and links to the official source.
- **Investing under 18.** Demat accounts and mutual funds for minors are run by a parent or guardian. The teen version says "ask a parent" and never "invest now".
- **Advice.** Giving personalised investment advice for payment generally needs SEBI registration. The app explains types of investment and does the sums. It never says "buy this fund", and growth figures are shown as examples with a low, middle and high case, never as promises.
- **Facts go out of date.** Every rate, limit and rule carries its source and the date it was checked, and is flagged when it is over 90 days old.

## What was wrong before Phase 1

### Wrong numbers (most serious in a money app)

| Problem | Evidence |
| --- | --- |
| Recurring bills never count as spending, and their due date never moves on | Probe: overdue rent was missing from the month's total |
| A dashboard insight compares **all-time** spending with **this month's** budget | `src/utils/generateInsights.js` |
| "Savings rate" is always 0% in PDF and Excel reports | The API never sends that field |
| Overspending is hidden: ₹69,999 spent of ₹50,000 shows "100% used, ₹0 left" | `docs/screenshots/dashboard.png` |
| Health score is highest on the 1st of the month, before you have spent anything | `server/analytics/financialScore.js` |
| Amounts are stored as decimals, so 0.1 + 0.2 = 0.30000000000000004 | Probe |
| Many screens always show ₹, whichever of the 9 currencies you choose | Expenses, Investments, Recurring, Savings, charts |
| If the dashboard fails to load, it shows zeros instead of an error | `Dashboard.jsx` ignores `error` |
| "This month" follows the server's clock, not yours | `dashboardService.js` |

### Backend and security

- After a password change, the old login still works (probe: 200).
- Deleting an account leaves the person's feedback behind, including name and email (probe: 1 row left).
- Bad input returns a 500 with internal database wording instead of a clear 400.
- The login limiter also covers profile and password changes: 10 requests per 15 minutes in total.
- The login token sits in `localStorage`, and nothing handles its 12-hour expiry.
- 17 known vulnerabilities in production packages (3 critical, 10 high).

### Speed

| Request | 1,000 expenses | 20,000 expenses |
| --- | --- | --- |
| Expense list | 49 ms, 293 KB | 499 ms, 5.9 MB |
| Dashboard summary | 8 ms, 2 KB | 8 ms, 2 KB |

The expense list is always sent whole, and the dashboard downloads it too. The Dashboard code chunk is 102 KB compressed, and the app ships two chart libraries.

### Structure and interface

- 10 backend files are never used; 7 of them are empty.
- 17,483 lines of CSS against 15,270 lines of application code, with 288 `!important`.
- Budget, Profile and Support pages exist but cannot be reached. Expenses can be edited by the API but not in the app.
- The dashboard shows net worth, savings and investments twice each before anything useful.
- No live demo, no linting, no frontend tests.

## Target design

```
React app  ->  /api (Express on Vercel)  ->  Postgres (Neon)
                 routes      check input, call a service
                 services    the money rules, plain functions
                 queries     SQL only
```

| Area | Choice | Why |
| --- | --- | --- |
| Database | **Postgres** instead of MongoDB | Exact sums, rules enforced by the database, all-or-nothing changes, fast monthly totals. There is no live deployment to disturb, so now is the cheapest time |
| Money | Whole paise/cents | No rounding drift |
| Records | One `transactions` table for income, expenses and transfers | Every screen reads the same source, so numbers cannot disagree |
| Input checks | One schema per request, shared by app and API | One definition instead of several copies |
| Login | Secure cookie with sessions stored in the database | Logging out or changing the password really ends old sessions |
| Tests | Postgres running inside the test process | No Docker or database install |
| Styling | One set of design tokens, one small component set | Replaces the 17,483 lines |

**Trade-off:** Neon's free tier sleeps when idle, so the first visit after a quiet spell can be slower. If you would rather stay on MongoDB, the plan still works, but totals and consistency need more code.

**Tables:** users, sessions, accounts, transactions, categories, merchant_rules, budgets, recurring, goals, holdings, debts, lesson_progress. Lessons and product facts live in versioned files, so every change can be reviewed.

## Phases

Each phase is its own pull request and leaves the app working.

### Phase 1: Safe and correct (built, 29 December 2026)
- Sync with GitHub, update vulnerable packages, remove unused files.
- Fix every wrong number above, each with a test that fails first.
- Clear 400 errors, correct limiter, complete account deletion, old logins ended on password change.

**Done when:** every probe above gives the right answer, and no critical or high vulnerability is left without a written reason.

### Phase 2: New foundation (built, 29 December 2026)
- Postgres tables, routes/services/queries split, cookie sessions.
- Sign-up with date of birth, login, logout, recovery code, and the teen and adult account types.
- Expense list by page, with search, filters and totals done in the database.
- Recurring bills create their transactions and move their due date, never twice.
- One-time import script for your existing MongoDB data, checked by matching totals before and after.

**Done when:** with 20,000 expenses, the list and dashboard each answer in under 50 ms locally, with under 50 KB per response.

**Measured** (`npm run measure`, 95% of requests): list 9 ms, last page 14 ms, search 40 ms, dashboard 3 ms, each about 2 KB. Before: list 499 ms and 5.9 MB.

**Changed from the plan:** only the tables this phase uses exist. Accounts, merchant rules, debts and lesson progress arrive with the features that need them. The unused admin totals and "financial advice" endpoints were not carried over. Teen accounts exist but stay switched off until parent approval is built.

### Phase 3: Brilliant interface
- I will show you 2 or 3 visual directions to pick from before building, each with a teen and an adult home screen.
- First screen: what the app does, create account, log in, and the two demo buttons.
- **Home**, different for teens and adults as described above. Nothing shown twice.
- **Activity:** one list for everything, with edit, undo, search and bulk categorise.
- **Plan:** budgets, bills and goals together, with the goal sliders.
- **Wealth** (adults): what you own, what you owe, and net worth over time.
- Quick add from any screen: type `450 swiggy yesterday upi`.
- Light and dark, phone first, full keyboard use, clear empty and error states.

**Done when:** Lighthouse is 95+ for performance and accessibility on a phone profile, the first load is under 150 KB of compressed JavaScript, and a few people, including a 12 to 14 year old with a parent present, can add a purchase and set a goal without help.

**Built 29 December 2026.** The chosen style is a piggy bank for teens and a jar for adults. Lighthouse on a phone profile: 100 for performance and 100 for accessibility on the first screen, 99 and 100 on Home. The first load is 66 KB. Still to do: watching a few people, including a 12 to 14 year old with a parent, use it without help.

### Phase 4: Learn, protect and grow
- **Learn:** short interactive lessons for each age group, starting with "Open your first bank account".
- **Grow:** the option pages, a side-by-side comparison and a growth calculator that includes inflation.
- **Income plan:** the suggested split, plus a next-step checklist (emergency fund, costly debt, insurance, then investing).
- **Protect:** scam checker questions, fraud steps and emergency fund tracking.
- Practice investing with pretend money for teens.

**Done when:** every fact has a source and a checked date, every calculator has tests against hand-worked answers, and lessons pass a reading-level check for age 12.

**Built 29 December 2026.** Seven teen and eight adult lessons, each with four cards and a four-question quiz, plus a daily quick question for each age group. Tests check every sum, that every rate or rule names its source, and that every lesson reads at US school grade 6 or below. Facts older than 90 days show a warning on the page.

**To keep up to date:** the savings rates are for October to December 2026, so check them again in January. Five facts come from news, bank or fund pages, because no readable official page was found: the inflation target, the PPF rules, the savings rates, the UPI PIN rule and mutual funds for children.

### Phase 5: Better than asking an AI
- **Auto-categorise** by merchant, learning from each correction.
- **Ask box:** "food last month vs this month", "can I afford 30,000 in March?" It answers with the figure, the sum and the transactions behind it. If it does not understand, it says so.
- **Forecast:** balance to month end from known bills and your usual spending, shown as a range.
- **Spot** forgotten subscriptions, price rises, unusual charges and possible double payments.

**Done when:** a published test set of at least 200 questions and 300 transactions shows every answered question is numerically exact, and reports how often the app says "I don't know". We can run a chatbot on the same set for a fair comparison.

**Built 29 December 2026.** On 251 questions about 408 records: 199 answered exactly, none wrongly, and "I don't know" to 52, where 51 have no answer the app could give. [The set, the results and their limits](../accuracy/README.md) are published. No chatbot has been run on it yet, so we do not claim to beat one.

### Phase 6: Launch
- Deploy on Vercel with both demos working from the first screen and a GitHub link for recruiters.
- CI runs lint, tests, build and the accuracy set in parallel.
- New README with live link, screenshots and measured results.

**You will need to:** create the Neon database and add its connection string to Vercel yourself.

**Live 29 December 2026** at [smart-money-teal.vercel.app](https://smart-money-teal.vercel.app). The first version crashed on Vercel, because the API could not load `.mjs` files there; they are now `.js`. After the fix, both demos passed the browser checks on the live site at phone and computer sizes. Signing up was tested only on a computer. Steps: [Putting it online](07-Launch.md).

## Left out on purpose

Bank account linking, importing bank statements, reading bank messages, paid AI, recommending specific funds or shares, moving real money, live market prices, native mobile apps, admin dashboard.

## Sources for the rules

- [RBI: deposit accounts of minors, April 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12835)
- [LiveLaw: parental consent under the DPDP Rules 2025](https://www.livelaw.in/amp/top-stories/digital-personal-data-protection-rules-2025-notified-309928)
- [HDFC Fund: minor demat accounts](https://www.hdfcfund.com/learn/blog/what-minor-demat-account)
- [Who needs investment adviser registration](https://www.compliancecalendar.in/learn/investment-advisers-registration-who-needs-it-is-it-mandatory)
