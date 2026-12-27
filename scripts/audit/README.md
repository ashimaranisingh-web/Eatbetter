# Menufi audit

Run `npm run audit`. It takes about two minutes and writes:

- `audit/report.md`: every finding, grouped so one problem appears once with every screen it's on
- `audit/screens/`: one screenshot per screen. `name.png` is the whole screen, top to bottom
  (tab bar hidden, because a long screenshot would stamp it mid-page). `name-end.png` is the
  screen scrolled to the very end, tab bar in place.

Nothing leaves this computer: the app is served locally and every request to another site is blocked.

## What it checks

| Check | Where | What counts as a problem |
|---|---|---|
| Raw values | code (`static.mjs`) | a colour, size, weight, spacing, corner or shadow written outside `design/tokens.css`; a spacing token off the scale |
| Rules | code + screen | weight above 500, text above 20px (numbers allowed), margins on components, shadows for depth, round buttons (chips, status pills, tab bar, dots, radios and switches may be round), icons in a circle or box, spacing off 4/8/12/16/24/32/40 |
| Layout | screen (`page-checks.js`) | text cut off, text overlapping (not counted when one is scrolled behind something solid, like a sticky footer, or cut off by the scrolling box it sits in), wider than the screen, tap targets under 44 × 44, text still under the tab bar when scrolled to the end |
| Double spacing | screen | a margin added on top of the parent's padding or gap |
| Box inside a box | screen | a container with its own fill or an outline (borders, or a shadow ring) inside another one, at least half its width. Small controls (buttons, checkboxes, radios, switches, chips, sliders) aren't boxes; the page, sheets and setup are surfaces |
| Accessibility | screen (axe-core) | contrast below 4.5:1, icon buttons without a label, images without a name |
| Console | screen | every error and warning |
| Data | code + screen | localStorage keys, Supabase tables and the widget data shape compared with `audit/data-shape.json` |

## Screens

Home, Menstruation, Nutrition and Fitness for one day in each phase (period day 2, follicular day 8,
ovulation day 14, PMS day 22), then on the PMS day: Profile, PMS plan, its Why drawer, Craving,
food search, Hormones explained, Log today, Weekly goals, Start a challenge, the Plan/Log/Guide picker.
In every phase too: the food tray (list open, One meal), a saved meal row, a saved meal's foods, and the cycle log
with a reason for every craving chip.
Then the splash and every setup step up to "Look right?".

To add a sheet or page, add a line to `EXTRAS` in `run.mjs`.

## Test data

`audit/fixture.json` is a made-up person (name "Test"), loaded fresh for every run. The audit moves her
period start so that "today" lands on the day of each phase. Setup uses the same answers with
"setup finished" removed, so every step's Continue is on.

## Changing data on purpose

If a change is meant to alter saved data (a new key, a new widget field), check old saved days
still open, then delete `audit/data-shape.json` and run the audit to save the new shape.
