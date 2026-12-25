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

Sign up with an email and the planner is saved online, in a [Supabase](https://supabase.com) database, and on each device. The same planner opens on a phone and a laptop, works offline, and syncs within about 10 seconds while it is open. When two devices change things at the same time, both changes are kept. If both change the same single value, the device that syncs last wins.

Database rules let each person read and change only their own rows (see `supabase/schema.sql`). The data is not end-to-end encrypted, so the owner of the Supabase project can read it.

Older accounts with a username stay in one browser. **Settings → Use it on your phone too** moves one online. **Settings → Download backup** saves a copy as a file.

## Run it

```bash
npm install
npm run dev      # http://localhost:5180
npm test         # unit tests for dates, streaks, money, merging and syncing
npm run build    # production build in dist/
```

## How the code is arranged

```
src/
  App.jsx           routes: logged out, setup, planner
  pages/            one file for each page
  components/       shared pieces: cards, charts, wheel, pebbles, drawing
  lib/
    store.js        app state (Zustand + Immer), saving, undo, when to sync
    storage.js      what this browser keeps (IndexedDB)
    auth.js         accounts that live in one browser
    cloud.js        online accounts and planner parts (Supabase)
    sync.js         keeps this device and the online copy the same
    merge.js        joins changes from two devices
    stats.js        pure functions: progress, streaks, money
    defaults.js     the shape of a new account
```

To use your own database: make a Supabase project, run `supabase/schema.sql` in its SQL editor, add your site address under Authentication → URL Configuration, and put the project URL and publishable key in `src/lib/cloudConfig.js`. With an empty URL the planner works in one browser only.

Built with React, Vite, Tailwind CSS, Motion, Zustand and Tiptap.
