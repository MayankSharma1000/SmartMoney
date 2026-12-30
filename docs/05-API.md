# API

Every address starts with `/api`. All need a login except those marked "open". Replies are `{ success, message, data }`; the `auth` ones put `user` at the top level.

| Request | Does |
| --- | --- |
| `GET /health` | Whether the API can reach its database (open) |
| `GET /auth/me` | Who is logged in, or `null` (open) |
| `POST /auth/register` | Creates an account and gives the recovery code (open) |
| `POST /auth/login`, `POST /auth/logout` | (open) |
| `POST /auth/demo` | Opens a demo: `as` is `teen` or `adult` (open) |
| `POST /auth/recover` | Sets a new password with the recovery code (open) |
| `PATCH /auth/onboarding`, `/profile`, `/password`, `/date-of-birth` | Change the account |
| `POST /auth/recovery-code` | Makes a new recovery code; needs the password |
| `DELETE /auth/account` | Deletes the account and everything in it |
| `GET /home` | Everything on the first screen, with the month-end forecast and alerts |
| `POST /ask` | Answers a `question`. `understood: false` means it does not know |
| `GET /alerts`, `POST /alerts/dismiss`, `/alerts/restore` | Things worth a look; hide one by its `key`, or bring it back |
| `GET /dashboard/summary` | This month's summary, for reports |
| `GET /transactions` | One page. `page`, `limit` (up to 100), `search`, `kind`, `category`, `paymentMethod`, `from`, `to` |
| `GET /transactions/export` | Every record, for reports |
| `GET /transactions/learned` | Categories learned from corrections, by name |
| `POST /transactions`, `PUT`, `DELETE /transactions/:id` | The category decides whether it is money in or out. A new record may bring its own `id`; sent twice, it is added once |
| `PATCH /transactions/categories` | Changes up to 100 categories, all or none |
| `GET`, `POST /recurring-expenses`, `PUT`, `DELETE /recurring-expenses/:id` | Bills and regular income |
| `GET`, `POST /savings`, `PUT`, `DELETE /savings/:id` | |
| `GET`, `POST /investments`, `PUT`, `DELETE /investments/:id` | |
| `GET /wealth` | What you own and owe, and net worth by month |
| `POST /debts`, `PUT`, `DELETE /debts/:id` | Adults |
| `POST /debts/:id/payments` | Lowers what is left. The last payment removes the debt |
| `GET`, `PUT /debts/plan` | Adults: debts, the chosen monthly amount and order, and usual spending on wants |
| `GET`, `POST /budget` | This month's budget |
| `GET /learn` | Lessons finished, with the best score in each, and quick questions answered |
| `PUT /learn/quick/:question`, `DELETE /learn/quick` | Remembers an answer; starts again |
| `PUT /learn/:lesson` | Saves a quiz score. A lower score never replaces a higher one |
| `GET`, `PUT /money-plan` | Adults: the income split, and progress on each next step |
| `GET`, `POST /feedback` | |

`GET /transactions` also returns `totals` for everything that matches the filters, not only the page shown.
