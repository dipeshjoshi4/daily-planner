# Dipesh

A calm daily planner in React. Every part of your day is a stone that fills with colour as you get things done.

**Live site: https://dipeshjoshi4.github.io/daily-planner/**

Click **Try the demo** on the first page to look around with sample data.

## What is inside

- **Today:** pebble stack, week strip, schedule, one thing, top three, mood, energy, water, habits, trackers, reminders, notes
- **Year:** stat tiles, week bars, energy graph, habit squares, areas, life balance, next up
- **Planning:** goals, habits, wake-up tracker, calendar, projects
- **Work:** studies with a focus timer, job applications, X post drafts
- **Life:** money in rupees, groceries and meals, skin and hair routines, personal rules
- **Notebook:** rich text, checklists, pictures, files, voice notes, and drawing with pencil, marker and eraser
- Six colour moods, each with a glowing night look and a light paper look

The full list, with what is done and what is not, is in [PROGRESS.md](PROGRESS.md).

## Where your data lives

There is no server. Accounts and planner data stay in the browser where you made them. Passwords are stored only as a salted PBKDF2 hash, but the planner data itself is not encrypted. Nothing syncs between devices. A forgotten password can be reset from the login page on the same browser, by anyone who uses that browser. Use **Settings → Download backup** to keep a copy.

## Run it

```bash
npm install
npm run dev      # http://localhost:5180
npm test         # unit tests for dates, streaks, money and counts
npm run build    # production build in dist/
```

## How the code is arranged

```
src/
  App.jsx           routes: logged out, setup, planner
  pages/            one file for each page
  components/       shared pieces: cards, charts, wheel, pebbles, drawing
  lib/
    storage.js      the only file that knows where data is saved
    auth.js         sign up, log in, change or reset password
    store.js        app state (Zustand + Immer), saving, undo
    stats.js        pure functions: progress, streaks, money
    defaults.js     the shape of a new account
```

To add a cloud login later, replace what is inside `storage.js` and `auth.js`. The pages do not need to change.

Built with React, Vite, Tailwind CSS, Motion, Zustand and Tiptap.
