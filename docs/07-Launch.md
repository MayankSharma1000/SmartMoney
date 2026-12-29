# Putting it online

The app and its API run on Vercel, and the data is in Neon. Both have free plans. Keep the database address secret: anyone who has it can read everything.

## 1. Create the database

1. Sign in at [neon.com](https://neon.com) and create a project.
2. For the region, choose **AWS Asia Pacific (Singapore)**. It is the closest to India, `vercel.json` runs the API in the same place, and it cannot be changed later.
3. Press **Connect**, leave **Connection pooling** on, and copy the address. The host name should contain `-pooler`.

The tables are made by themselves the first time the site is opened.

## 2. Create the site

1. Sign in at [vercel.com/new](https://vercel.com/new) with GitHub and import this repository. Leave the build settings as they are; `vercel.json` has them.
2. Before deploying, open **Environment Variables** and add:

   | Name | Value | Environment |
   | --- | --- | --- |
   | `DATABASE_URL` | The address from Neon | Production only |

   With "Production only", a pull request's preview cannot reach real data. Its first screen opens, but logging in and the demos do not.
3. Press **Deploy**.

If you add or change a variable later, deploy again: the site keeps the old value until then.

## 3. Check it

- `/api/health` on your new address should say "SmartMoney is running".
- Open both demos.

After that, every merge into `main` goes live by itself.

## Good to know

- Neon's free database sleeps after five quiet minutes, so the first demo after that takes a little longer. The first screen does not wait for it.
- Do not set `TEEN_ACCOUNTS`. Teens can use the demo, but real teen accounts need a parent's approval, which is not built.
- If you edit the small script in `index.html`, its fingerprint in `vercel.json` must change too. A test tells you.
- **If the site says it is waking up and stays that way**, the database address is missing or wrong. The reason is in Vercel under **Logs**.
