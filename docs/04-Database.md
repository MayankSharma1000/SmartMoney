# Database

SmartMoney uses Postgres.

- **With `DATABASE_URL`** it connects to that server.
- **Without it** it runs Postgres inside the app and keeps the data in `~/.smartmoney/database`. This is for one computer, and only one process can open it at a time. It is outside the project folder because cloud sync can damage a live database.

## Tables

| Table | Holds |
| --- | --- |
| `users` | Account, date of birth, income, currency |
| `sessions` | Who is logged in |
| `transactions` | All money in and out |
| `recurring` | Bills and regular income, and when they are next due |
| `budgets` | One amount per month |
| `goals` | Savings goals and how much is planned for each |
| `goal_deposits` | Money put into or taken out of a goal, by day |
| `holdings` | What someone owns |
| `debts` | What someone owes, with its yearly interest and least monthly payment when known |
| `debt_plans` | How much someone pays on debts each month, and which goes first |
| `quick_answers` | Quick questions already answered |
| `net_worth` | One row a month, for the line over time |
| `lesson_progress` | The best quiz score in each lesson |
| `money_plans` | How an adult splits their income, and the cover they say they have |
| `merchant_rules` | Categories learned from someone's corrections |
| `dismissed_alerts` | Alerts marked as fine |
| `attempts` | Tries at logging in, signing up and opening demos, kept for 15 minutes |
| `feedback` | Messages from users |

The database itself refuses negative amounts, savings above the target, and two budgets for one month. Deleting a user deletes everything they own.

## Changing the tables

Add a new numbered file to `server/db/migrations`. It runs once, when the server next starts. Never edit a file that has already run.

## Bringing your data from MongoDB

1. Start MongoDB, and keep `MONGO_URI` in `.env`.
2. Stop SmartMoney.
3. Check first. This saves nothing:

   ```bash
   npm run import:mongo -- --check
   ```

4. Import:

   ```bash
   npm run import:mongo
   ```

It only reads from MongoDB. Rows and totals are compared for every user, and any difference undoes the whole import. Running it again skips users who are already there. Passwords keep working. Each user is asked for their date of birth at the next login, and can make a recovery code in their account.
