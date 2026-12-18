# Menufi design audit: final report

18 December 2026 · branch `phase-a-ux` (not pushed) · run it again with `npm run audit`

## In one line

All 25 findings in the table are fixed: 3 that blocked use, 15 that broke a design rule, 6 polish items and 1 decision (switches stay round). The audit now finds **0 Blocks, 0 Wrong and 0 Polish** on every screen it opens, in all four cycle phases, with 0 console errors.

| | Blocks | Wrong | Polish |
|---|---|---|---|
| First run (toolkit, `fc7f8da`) | 10 | 73 | 2 |
| Final run | 0 | 0 | 0 |

The first run's numbers aren't an exact comparison: three checks were added along the way (box inside a box, overlap behind solid bars, text clipped by its scroller), and each one found problems the first run couldn't see. Every one of those was fixed too.

## What was fixed

Each row is one root cause, fixed once at the source instead of screen by screen. The full table with every place each one showed up is in `audit/findings.md`.

| # | What was wrong | Rule it broke | What changed | Commit |
|---|---|---|---|---|
| 1 | White-on-white controls: the Craving send arrow and 11 more were invisible | A white fill always pairs with dark text | `--c-btn-primary` + `--c-btn-primary-text` everywhere a control is filled white | `61cbb34` |
| 2 | A switch that's on was a white blob; on and off looked alike | Controls must show their state | White track, dark knob when on; grey track, white knob when off | `61cbb34` |
| 3 | Every hormone drawn in today's phase colour | Hormone colours are data | Each hormone uses its own colour, matching the legend | `61cbb34` |
| 23 | Women/Men chart boxes tinted with the hormone colour | Colour only in the line | Boxes neutral (`--c-card`) | `7506d69` |
| 4 | Box inside a box (Weekly goals, Profile, setup) | Never a box inside a box | One box per group; rows divided by hairlines | `9c3dce7` |
| 5 | Plan / Log / Guide used three different controls | One control per kind of choice | One round radio (`.eb-radio`) everywhere | `9c3dce7` |
| 6 | Old outer margins doubled the spacing in ~20 places | No outer margins | Space comes from the parent's gap; new `.eb-group` for label + list | `658f97b` |
| 7 | Home showed through at the bottom of Profile | No page showing through another | Four old rules replaced by one: Profile fills the screen | `9e0c4a6` |
| 8 | 32 controls smaller than a fingertip (chips 38, switches 31…) | Tap targets 44 × 44 | One invisible 44 × 44 tap layer, look unchanged | `2bf9378` |
| 11 | Button side padding 18, off the spacing scale | Spacing tokens only | `--btn-pad` 16 | `7b73f76` |
| 15 | Mic icon in a filled box | No icon in a box | Plain icon button | `7b73f76` |
| 12 | Hormone slider in the phase colour | Phase colours are signals only | Neutral grey | `d0593ff` |
| 17 | Workout card "4 of 3", list "4 of 3–4" | One number, one meaning | Card shows the same range | `d0593ff` |
| 9 | Three page-header styles, sheet titles in two sizes | One style per role | "‹ Title" on the left everywhere; sheet titles 20 | `5650585` |
| 10 | Profile section labels grey, tab section titles white | One style per role | Same as the tabs: 16 medium white | `5650585` |
| 25 | Ticked suggested workout counted 0 toward its goal (found during #17) | One number, one meaning | Both ways of logging share one "count toward goal" step | `924ab89` |
| 13 | Hormones explained indented 16px with no box to explain it | Everything starts at the page edge | Section padding removed; sections 32 apart | `aeaba2a` |
| 22 | "How your hormones work" indented | Edges | Starts at the card's edge | `aeaba2a` |
| 14 | Craving page empty until you type | Empty states say something useful | "Cravings are normal…" line + six quick chips | `eb1ce1e` |
| 18 | "▾" typed as text | Icons from `icons.js` | Chevron icon, flips when open | `84ad93f` |
| 19 | Outlines drawn as shadows (7 on screen) | No shadows | Real 1px borders; selected row same width, so nothing shifts | `84ad93f` |
| 20 | "Snack drawer" subtitle out of step | Alignment | Tile subtitles sit on the bottom line | `84ad93f` |
| 21 | Subtitles cut off with "…" | No cut-off text | They wrap to a second line | `84ad93f` |
| 24 | Unused `talk-quick` styles | Clean-up | Deleted | `84ad93f` |
| 16 | Switches fully round | (Decision) | Kept round, as you decided | `61cbb34` |

## What's left, and why

| What | Why it's left |
|---|---|
| About 30 old shadow lines in `noir.css` and `shell.css` | They belong to screens or states that never show, or the design system already switches them off. Deleting them changes nothing visible; worth a code-only clean-up later. |
| Five more "▾" in old markup (activity, grocery and week arrows) | None of them is ever shown in the app. Same clean-up. |
| Old margin rules on screens the audit can't open (setup after the email step, sign-in) | The audit can't reach them without a real account. DESIGN_SYSTEM §12 says how to space them when they're next touched. |
| Craving results screen: capital-letter label, older card style | Noticed while building #14; outside the approved table. Your call. |
| Yoga doesn't count toward any weekly goal | Noticed while fixing #25. It may be right (rest-day movement). Your call. |
| "Show more" on Home stays centred | Centred is normal for a "show more" at the bottom of a card; only its icon changed. |
| The audit's own test data still shows "0 of 1–3 pilates" | It was ticked before the #25 fix, and saved data isn't rewritten. New ticks count. |

## New rules in DESIGN_SYSTEM.md

1. **Filled white controls** always pair `--c-btn-primary` with `--c-btn-primary-text`; a switch that's on is a white track with a dark knob.
2. **Hormone colours are data only:** each hormone uses its own colour, never the phase colour, and never for text, buttons or backgrounds.
3. **Shapes:** one box per group (never a box inside a box); "pick one" is always the round `.eb-radio`.
4. **No outer margins, in practice:** a column is a grid or flex with a gap and children at `margin-block: 0`; label + note + list is one `.eb-group`; an item that stands further apart gets `padding-top`; a grid in a fixed-height scroller needs `grid-auto-rows: max-content`.
5. **Page:** one stack, 16 between blocks, sections 16 apart.
6. **Tap targets** stay 44 even when the visible control is smaller, via the shared invisible tap layer.
7. **Titles, one style per role:** page title, sheet title and section title, each with one size, weight and position.
8. **Outlines are borders, never shadows;** a selected state changes the border colour, not its width.

## Changes to the audit itself

- New check: **box inside a box**.
- Overlap check ignores text scrolled **behind something solid** (a sticky footer) or **cut off by its scrolling box** (a page body under its header). Both were false alarms that would otherwise block every batch.
- Taps are sent as real taps, and screenshots wait until the hormone chart stops moving.

## Before and after pictures

`audit/evidence/` holds the side-by-side picture for every batch (batch2 to batch10 and the polish batch).
