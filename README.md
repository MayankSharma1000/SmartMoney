# SmartMoney

Know what you can spend, and save for what you want. For ages 12 and up.

**[Open SmartMoney](https://smart-money-teal.vercel.app)**

![The first screen, with a teen and an adult demo](docs/screenshots/welcome.png)

**Try it without signing up:** the first screen has a teen demo and an adult demo. Each opens in one click with its own copy of made-up data.

## What it does

- **Safe to spend:** money in, less spending, bills to come and savings. Tap it to see the sum.
- **Quick add:** type `450 swiggy yesterday upi` and it is saved. Correct a category once and it remembers.
- **Goals:** move a slider and see the day you reach it.
- **Ask:** "food last month vs this month" or "can I afford 30,000 in March?" You get the figure, the sum and the records. If it is not sure, it says so.
- **Month end:** what you should have left, as a range from your own past months.
- **Worth a look:** double payments, price rises, unusual amounts and monthly payments you may have forgotten.
- **Activity:** search, edit and undo, or change many categories at once.
- **Wealth:** what you own, what you owe, and your net worth by month.
- **Clear your debts:** adults move a slider for what they can pay each month and see when they will be free of debt, what the interest costs, which debt to clear first, and where to find money to finish sooner.
- **Learn:** short lessons with quizzes, different for teens and adults. Every rule links to its source.
- **Grow:** a calculator that counts rising prices, and ways to save and invest side by side. Teens can practise with pretend money.
- **Protect:** a scam checker, steps after a fraud, and a next-step plan for your income.
- **Two versions:** a piggy bank for ages 12 to 17, a jar for adults. Real teen accounts stay closed until parent approval is built.
- PDF and Excel reports, light and dark, full keyboard use.

**On a computer**

![Adult home on a computer](docs/screenshots/adult-computer.png)

![Teen home on a computer](docs/screenshots/teen-computer.png)

![An answer with its sum](docs/screenshots/ask-computer.png)

![Learn on a computer](docs/screenshots/learn-computer.png)

**On a phone**

| Teen | Adult | Adult, dark |
| --- | --- | --- |
| ![Teen home](docs/screenshots/teen-home.png) | ![Adult home](docs/screenshots/adult-home.png) | ![Net worth in dark mode](docs/screenshots/wealth-dark.png) |

## Built with

React, Vite, Node.js, Express, Postgres and Zod, made to run on Vercel and Neon. No paid services and no AI: every number is worked out from your own records with plain code.

## Measured

| | Result, 29 December 2026 |
| --- | --- |
| Main screens with 20,000 records | Each answered within 50 ms, on one computer |
| Lighthouse, live first screen, phone and computer | 100 for performance, accessibility, best practices and SEO |
| First load | About 66 KB of compressed JavaScript |
| Ask box | 251 questions: 199 exact, 0 wrong, 52 "I don't know" |

On a published set of 251 questions about 408 made-up records, the ask box answered 199 exactly, none wrongly, and said "I don't know" to 52. See [the questions, results and limits](accuracy/README.md), or run `npm run accuracy`.

## Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:5173. To use it on a phone, join the same Wi-Fi and open the "Network" address that the command prints.

That is all: with no settings, the data is kept on your computer in `~/.smartmoney`. See [Database](docs/04-Database.md) to use a Postgres server or bring your data from MongoDB. Needs Node 22.12 or newer.

`npm test` runs every test. It uses its own temporary database, never yours.

## Documentation

- [Architecture](docs/01-Architecture.md)
- [Backend](docs/02-Backend.md)
- [Frontend](docs/03-Frontend.md)
- [Database](docs/04-Database.md)
- [API](docs/05-API.md)
- [Roadmap](docs/06-Roadmap.md)
- [Putting it online](docs/07-Launch.md)

## Author

Mayank Sharma
