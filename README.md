# Life Log v2

A private daily log with one goal: a design job or internship offer by **7 Jan 2027**.
Works offline, installs to the home screen, syncs between phone and laptop.

## Phase 1 (this build)

- **Today**: "Ready to hire" bar, 4 one-tap fields, a "Yesterday" switch, the day's design exercise and the next deadline.
- **Progress**: a rose per day, kept monthly bouquets, days logged, year heatmap, this week vs last week, big days.
- **Jobs**: applications by stage. Adding one at Applied (or later) adds 1 to that day's applications. A warning shows at 40 applications with no interview.
- **Menu**: big day, case studies, settings, backup (JSON, CSV, load, monthly calendar reminder) and sync.

How the numbers work:
- **The rose** opens by the share of the 3 daily targets: applications, case study step, exercise.
  - Posting is a weekly target (3 a week). It shows as "1 of 3 this week" and is not part of the rose.
  - A day with nothing logged is an empty spot. There are no streaks.
- **Case study steps**: "+" on Today ticks the next step of the current case study, and "−" unticks it. Ticking in the checklist also counts on that day. A case study counts toward X/3 when every step is ticked.

## Run locally

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

The Supabase project address and its publishable key are built into `src/lib/supabase.ts`. That key is safe to publish, because row-level security protects the data. `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY` override them, for example to point at another project.

## Set up sync (Supabase)

1. Create a project at supabase.com. Pick a region near India (Mumbai, `ap-south-1`).
2. **SQL Editor** → paste all of `supabase/schema.sql` → Run.
3. **Authentication → Sign In / Providers → Email**: leave Email on.
4. **Authentication → Emails → Templates → "Magic Link"**: replace the body with text that shows the code:
   ```html
   <h2>Your Life Log code</h2>
   <p>{{ .Token }}</p>
   ```
   The app signs in with this 6-digit code, not a link. On iPhone, a link would open in Safari, and Safari can't sign in the app installed on the home screen.
5. **Authentication → URL Configuration**: set Site URL to your Vercel URL.
6. **Project Settings → API keys**: copy the Project URL and the **publishable** key (or the legacy **anon** key). Never use the secret or `service_role` key.
7. Sign in once from the app. Then go to **Authentication → Sign In / Providers** and turn **off "Allow new users to sign up"**, so nobody else can make an account. Row-level security already stops anyone from reading your rows.

The free tier pauses a project after 7 days without use. Logging daily keeps it awake. If it does pause, the app keeps working offline and syncs after you press Restore in Supabase.

## Deploy (Vercel)

1. Push this folder to a private GitHub repo.
2. Go to vercel.com → Add New → Project → import the repo. The framework preset is **Vite**: build command `npm run build`, output folder `dist`.
3. **Settings → Environment Variables** (optional: only to use a different Supabase project):

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `VITE_SUPABASE_KEY` | the publishable (or anon) key |

4. Deploy. Put the Vercel URL into Supabase (step 5 above).

## Install on a phone

- **iPhone**: open the URL in Safari → Share → **Add to Home Screen**. Open it from the icon, then Menu → Sync → sign in.
- **Android**: open the URL in Chrome → menu → **Install app**.

Sign in on each device once. After that, logging works offline and syncs when the device is back online, comes to the front, or every minute while open.

## Backups

Menu → Backup:
- **Full JSON**: everything. This file can be loaded back in.
- **CSV**: daily numbers.

Loading a backup keeps whichever copy of each item changed last. A banner on Today reminds you once a month. The `.ics` button adds a monthly reminder to your calendar.

The v1 format isn't supported yet. Add a sample file and `parseBackup` in `src/lib/backup.ts` can be extended to read it.

## Code map

```
src/lib/date.ts      India-time dates
src/lib/logic.ts     targets, rose, ready-to-hire, weeks, funnel   (tests/logic.test.ts)
src/lib/db.ts        local database + every write                  (tests/db.test.ts)
src/lib/sync.ts      push/pull with Supabase                       (tests/sync.test.ts)
src/lib/backup.ts    export/import                                 (tests/backup.test.ts)
src/lib/prompts.ts   daily design exercise prompts
src/screens/         Today, Progress, Jobs, Menu (+ menu/*)
supabase/schema.sql  tables + row-level security
scripts/make-icons.mjs  draws the app icons (needs Playwright)
```

No analytics, no trackers, no third-party scripts. The only network calls go to your own Supabase project.

## Phase 2 (next)

Letters to future me (with an .ics reminder), the weekly check-in, and the timing check. The timing check sets `focusSkill` for `promptFor()`.
