# Accuracy set

Checks that the ask box gives exact figures, and says so when it does not know. All of it is made up.

- `account.json`: one account with 408 records over seven months, bills, goals, things owned and owed.
- `questions.json`: 251 questions and the right answer to each. `null` means the only right reply is "I don't know", with the reason.
- The answers were worked out by a separate script that shares no code with the app.

```bash
npm run accuracy
```

## Result, 29 December 2026

| | Questions |
| --- | --- |
| Answered exactly, to the paisa | 199 |
| Answered wrongly | 0 |
| Rightly answered "I don't know" | 51 |
| Not understood, though an answer exists | 1 |

So it says "I don't know" to 52 of 251 (21%). `npm test` fails if any answer is wrong.

| Putting names in categories | Right | Left as "Other" | Wrong |
| --- | --- | --- | --- |
| 70 different names, word list only | 55 | 15 | 0 |
| 395 payments, word list only | 331 | 64 | 0 |
| 395 payments, learning from each correction | 380 | 15 | 0 |

## What this does not show

- The questions and names were written by the same people who wrote the code, and misreadings found while testing were fixed and added to the set. Real people will word things in other ways, and will hear "I don't know" more often.
- It has not been compared with a chatbot. Anyone can do that with the two files.
- The set checks that a forecast is added up correctly. Nobody can check in advance that it comes true.
