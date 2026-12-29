# API

Every address starts with `/api`. All need a login except those marked "open". Replies are `{ success, message, data }`; the `auth` ones put `user` at the top level.

| Request | Does |
| --- | --- |
| `GET /auth/me` | Who is logged in, or `null` (open) |
| `POST /auth/register` | Creates an account and gives the recovery code (open) |
| `POST /auth/login`, `POST /auth/logout` | (open) |
| `POST /auth/recover` | Sets a new password with the recovery code (open) |
| `PATCH /auth/onboarding`, `/profile`, `/password`, `/date-of-birth` | Change the account |
| `POST /auth/recovery-code` | Makes a new recovery code; needs the password |
| `DELETE /auth/account` | Deletes the account and everything in it |
| `GET /dashboard/summary` | This month at a glance |
| `GET /expenses` | One page. `page`, `limit` (up to 100), `search`, `category`, `paymentMethod`, `from`, `to` |
| `GET /expenses/export` | Every expense, for reports |
| `POST /expenses`, `PUT /expenses/:id`, `DELETE /expenses/:id` | |
| `GET`, `POST /recurring-expenses`, `DELETE /recurring-expenses/:id` | |
| `GET`, `POST /savings`, `PUT`, `DELETE /savings/:id` | |
| `GET`, `POST /investments`, `PUT`, `DELETE /investments/:id` | |
| `GET`, `POST /budget` | This month's budget |
| `GET`, `POST /feedback` | |

`GET /expenses` also returns `totals` for everything that matches the filters, not only the page shown.
