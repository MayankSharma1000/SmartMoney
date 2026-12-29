# Frontend

React 18 and Vite. The first load is about 66 KB of compressed JavaScript; every screen's code loads when it is first opened.

## Screens

| Address | Shows |
| --- | --- |
| `/` | Before logging in: what the app does and the two demos. After: Home, which differs for teens and adults |
| `/activity` | All money in and out, with search, edit, undo and changing many categories at once |
| `/plan` | Goals, bills, regular income and (adults) the month's budget |
| `/wealth` | Adults: what you own, what you owe and net worth by month |
| `/account` | Details, colours, reports, password, recovery code, feedback, deleting the account |
| `/login`, `/register`, `/recover`, `/setup` | Getting in |

## Folders

| Folder | Holds |
| --- | --- |
| `src/pages` | One file per screen |
| `src/components` | Shared pieces: `Page`, `Dialog`, `Form`, `QuickAdd`, `PiggyBank`, `Jar` |
| `src/hooks` | `useData` loads, `useForm` saves, `useRecords` changes records with undo |
| `src/context` | Who is logged in, and the notice with "Undo" |
| `src/utils` | Plain functions: dates, goal plans, reading a quick add, reports |
| `src/styles` | `tokens.css` has every colour and size, `app.css` the rest |

## How it fits together

- **Requests** go through `src/api.js`. Errors come back as sentences that can be shown as they are.
- **After saving anything**, call `refresh()`. Every number on screen loads again from the server; nothing is added up in the browser.
- **Colours** come from two settings on the page: `data-look` (teen or adult) and `data-theme` (light or dark). Use the names in `tokens.css`, never a colour directly.
- **Quick add** (`src/utils/quickAdd.js`) uses fixed rules and shows what it understood before anything is saved.
- **Pictures are to scale.** The piggy bank fills by area, and each band in the jar is as tall as its share.

- **Two layouts.** Up to 899 px wide: one column, with the menu at the bottom. From 900 px: a side menu and cards that fill the window. `Page` takes a `layout` name, and the "Computers" part of `app.css` arranges it. `useWide()` is for things a phone should not load at all.

## Before changing the look

Check it at 320, 960, 1440 and 1920 px wide, in light and dark, with the keyboard only, and keep Lighthouse at 95 or more for performance and accessibility.
