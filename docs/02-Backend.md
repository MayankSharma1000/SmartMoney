# Backend

| Folder | Holds |
| --- | --- |
| `server/routes` | One file per area: check the input, call a service, reply |
| `server/services` | The rules: logins, recurring bills, totals |
| `server/queries` | SQL, one file per table |
| `server/db` | The connection and the migrations |
| `server/analytics` | Health score and insights |
| `server/import` | The one-time import from MongoDB |

## Logins

- Logging in sets a cookie that scripts cannot read. It lasts 7 days. The database keeps only a hash of it.
- Logging out, changing the password or using the recovery code ends logins on the server.
- The recovery code is shown once, works once, and is stored as a hash.
- Other websites cannot call the API: it checks where a request comes from and accepts JSON only.
- Ten wrong passwords in 15 minutes blocks further tries for a while.

## Age

The date of birth decides the account type: teen (12 to 17) or adult. It is worked out each time, so a teen becomes an adult on their 18th birthday.

Sign-up is refused under 18 for now, because keeping a child's data needs a parent's verified approval, which is not built. `TEEN_ACCOUNTS=on` allows it on the server for development. Do not set it on a public site.

## The first screen's numbers

`homeService` works them out, and Home shows the same steps when you tap the number.

- **Adult, safe to spend** = money in this month − spent − bills still to come − kept for goals. A recorded salary replaces the usual monthly income. "Kept for goals" is each goal's plan for the month, or what was really put in if that is more.
- **Teen, can spend** = all money − money in goals − bills before the next pocket money.

## The income plan

`moneyPlanService` compares this month's income, split by the shares the user chose, with what happened.

- **Needs** are food, transport, bills, health and education. **Wants** are all other spending. **Savings** is what went into goals.
- **Rainy-day fund:** goals of the kind "Emergency Fund", against three months of needs. A month of needs is the average of the last three full months that have records.
- **Costly debt:** credit cards and personal loans.

## Demos

`POST /api/auth/demo` makes a private account with made-up records dated around today. It has no password, and stops working after a day. Old ones are deleted when the next demo opens.

## Recurring bills

Regular income, such as a salary or pocket money, works the same way.

When someone opens a screen that shows spending, bills that are due become expenses and their due date moves on. The bill is locked while this happens and each due date can be paid only once, so two screens loading together cannot add it twice.

## Tests

`npm test` needs no database: each test file runs its own Postgres in memory. To use a real server, point `TEST_DATABASE_URL` at a database made for testing, because its data is wiped:

```bash
TEST_DATABASE_URL=postgres://localhost/smartmoney_test npm run test:api -- --no-file-parallelism
```

`npm run measure` times the main screens with 20,000 records.
