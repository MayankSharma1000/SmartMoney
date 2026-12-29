# SmartMoney

SmartMoney is a full-stack personal finance management application built with React, Node.js, Express and Postgres.

## Features

- Accounts with a recovery code, and logins that really end when you log out
- Expense tracking and categorization
- Monthly budget management
- Savings goals and progress tracking
- Investment portfolio tracking
- Recurring expense management
- Financial analytics and visualizations
- Financial health insights
- PDF and Excel financial report exports
- Responsive premium finance dashboard

## Tech Stack

React, Vite, Node.js, Express.js, Postgres, Zod, Axios, Recharts, Chart.js, jsPDF, ExcelJS.

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Expenses
![Expenses](docs/screenshots/expenses.png)

### Analytics
![Analytics](docs/screenshots/analytics.png)

### Savings
![Savings](docs/screenshots/savings.png)

### Investments
![Investments](docs/screenshots/investments.png)

### Recurring Expenses
![Recurring Expenses](docs/screenshots/recurring-expenses.png)

### Settings
![Settings](docs/screenshots/settings.png)

## Run Locally

```bash
npm install
npm run dev
```

That is all: with no settings, the data is kept on your computer in `~/.smartmoney`. See [Database](docs/04-Database.md) to use a Postgres server or bring your data from MongoDB. Needs Node 22.12 or newer.

`npm test` runs every test. It uses its own temporary database, never yours.

## Documentation

- [Architecture](docs/01-Architecture.md)
- [Backend](docs/02-Backend.md)
- [Frontend](docs/03-Frontend.md)
- [Database](docs/04-Database.md)
- [API](docs/05-API.md)
- [Roadmap](docs/06-Roadmap.md)

## Author

Mayank Sharma
