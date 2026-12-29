# Architecture

```text
React app  ->  /api (Express)  ->  Postgres
                 routes      check the input, call a service
                 services    the money rules
                 queries     SQL only
```

- `src` is the React app. Pages call the API through `src/services`, which all use `src/config/http.js`.
- `server` is the API.
- `shared` holds what both sides must agree on: the lists of choices, the age rules and one schema per request. The app checks a form with the same schema the API uses.

## Three rules

1. **Money is whole paise (or cents)** in the database and in every sum. It becomes rupees only on the way out, in the services.
2. **A date is a calendar day**, written `2026-12-29`. "Today" comes from the user's timezone, which the app sends with each request.
3. **Totals come from the database**, never from adding up what is on the screen.
