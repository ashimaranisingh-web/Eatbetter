# Menufi Design System

The single source of truth. Values live in `design/tokens.css`; cycle colours come from `design/cycle-theme.js`. If this file and the code disagree, this file wins: fix the code.

## 1. Principles
1. **Dark base, one pop of colour.** Mostly black and easy to read, with the cycle colour as the accent.
2. **Colour on the top third only, and only as much as the page needs.** Colour says "this is your phase". Home says it clearly; other tabs whisper it or let their content carry it, so the user isn't told the same thing on every screen.
3. **Colour has a job.** Cycle colour shows where she is in her cycle and what's tappable. Nothing is coloured just to decorate.
4. **One main action per screen.**
5. **Secondary text is tinted with the cycle colour, never grey.**
6. **Cooler as it gets darker.** Every gradient shifts slightly toward blue as it deepens.

## 2. Screen types and how much colour each gets
| Screen | Colour level | Why |
|---|---|---|
| Home | **Full gradient** (section 4) | The first fold answers "where am I today?" |
| Nutrition, Fitness | **Whisper gradient** (section 4) | Browsing and choosing; a hint keeps the app feeling like one family |
| Menstruation | **No gradient** (`--c-page`) | The calendar dots and hormone chart already show the phase; a gradient would compete with the chart colours |
| Tasks: modals, sheets, Add/Edit meal, logging, onboarding, Account/settings | **No gradient** (`--c-page`) | Focus on the task |

Cards, buttons and text follow the "main tabs" column in sections 5 and 7 on all four tabs, whatever their colour level.

## 3. Cycle colours
The colour changes a little **every day** along one smooth loop:
- **Period:** red → berry → plum
- **Follicular:** light purple (the base colour)
- **Ovulation:** deep purple
- **Luteal (including the PMS days at its end):** orchid → pink → rose red → back to red

It fits her own cycle: red lands on period day 1 and deep purple on her ovulation day.

| Token | Use |
|---|---|
| `--cy-top`, `--cy-mid`, `--cy-deep` | The gradient only (section 4) |
| `--cy-accent` (via `--c-tap`) | Tappable text, the active tab's icon and label, the cycle day number, selected states, meal and slot highlights (one colour for all meals), the user's progress bars |
| `--cy-tint` (via `--c-ink-2`) | All secondary text, small labels, inactive tab icons and labels, past-day calorie bars |
| `--cy-glass` | Cards and secondary buttons on main tabs |
| `--cy-glass-strong` | Main button on main tabs, active tab pill |

**Never follow the cycle (fixed):**
- Hormone chart lines (Estradiol, Progesterone, LH, FSH, Testosterone) and the Women/Men chart labels: data colours, unchanged.
- White primary buttons and selected chips (`--c-btn-primary`).
- Important text (`--c-ink`).

**Calendar and date-strip dots:** each dot uses **that day's own** accent (`cycleTheme(day, …)['--cy-accent']`), so the strip reads as a small, scrollable cycle.

**Status:** red is a cycle colour, so no red, orange or yellow means "status".
- Errors: `--c-ink` text plus a warning icon.
- Delete: `--c-ink` text, inside a confirmation sheet that says what will be deleted.
- Over target: a `--c-ink` cap on the bar, plus words ("Over by 172 on Thu").

## 4. Gradients
**Full (Home only):**
```
background: linear-gradient(180deg,
  var(--cy-top) 0px, var(--cy-mid) 170px, var(--cy-deep) 300px, var(--c-page) 460px) no-repeat, var(--c-page);
```
**Whisper (Nutrition, Fitness):**
```
background: linear-gradient(180deg,
  color-mix(in oklch, var(--cy-deep) 55%, var(--c-page)) 0px, var(--c-page) 260px) no-repeat, var(--c-page);
```
Both scroll with the content and never sit behind the tab bar.

## 5. Surfaces
| Element | Main tabs | Task screens |
|---|---|---|
| Card | `--cy-glass`, `backdrop-filter: blur(20px)`, 1px inset `--c-edge` | `--c-card`, no edge |
| Tile or chip inside a card | `--cy-glass` | `--c-raised` |
| Divider | `--c-divider` | `--c-divider` |
| Bar and progress track | `--c-track` | `--c-track` |
| Tab bar | `--c-tabbar` + blur. Active tab: pill `--cy-glass-strong`, **icon and label both `--c-tap`**. Inactive tabs: **icon and label (where shown) both `--c-ink-2`**. Icon and label in the same tab always share one colour. | same |

No shadows anywhere.

## 6. Typography
Only 5 sizes and 3 weights, in the system font.
| Role | Size | Weight | Colour | Use |
|---|---|---|---|---|
| hero | `--t-hero` | `--w-bold` | `--c-ink` | The ONE key number per screen (calories left on Home) |
| header | `--t-header` | `--w-semibold` | `--c-ink` | Screen header; the second-most-important item (the cycle day number uses `--c-tap`) |
| title | `--t-body` | `--w-semibold` | `--c-ink` | Card titles, summary statements |
| body | `--t-body` | `--w-regular` | `--c-ink` | Item names, sentences |
| secondary | `--t-small` | `--w-regular` | `--c-ink-2` | Descriptions, dates, meta |
| action | `--t-small` | `--w-semibold` | `--c-tap` | Text buttons (Log, Add, Show more) |
| label | `--t-small` | `--w-semibold` | `--c-ink-2` | Small section labels inside cards |
| tiny | `--t-tiny` | `--w-semibold` | `--c-ink-2` | Tab bar labels and chart axis letters only |

Sentence case everywhere: no uppercase text. Line height: `--lh-tight` for hero and header, `--lh-body` for everything else.

## 7. Buttons
| Type | Task screens | Main tabs |
|---|---|---|
| Primary (one per screen) | `--c-btn-primary`, text `--c-btn-primary-text` | `--cy-glass-strong`, text `--c-ink` |
| Secondary | `--c-raised`, text `--c-ink` | `--cy-glass`, text `--c-ink` |
| Text action | no background, `--c-tap` | same |
| Chip, unselected | `--c-raised`, text `--c-ink` | `--cy-glass`, text `--c-ink` |
| Chip, selected | `--c-btn-primary`, text `--c-btn-primary-text` | same |

All buttons and chips are pill-shaped. Full-width primary buttons use `--t-body` / `--w-semibold`; all others use the action role.

## 8. Button text
1. Start with a verb and say what happens ("Add meal", "Save changes", "Log how you feel").
2. Use one word only for flow steps ("Continue") or for small buttons inside a row or tile that already names the thing ("Log", "Add").
3. Sentence case. Never "Submit", "OK", "Yes" or "Click here".
4. Soft decline: "Not now" when skipping something optional. Use "Cancel" only to abandon something in progress.
5. Primary buttons: 2–4 words.

## 9. Not defined yet (don't invent these)
Spacing scale, corner radius, icon style and sizes, motion. Keep current values and don't add new ones. These will be defined in a later pass.

## 10. Reference only: cycle colours for a 28-day cycle with ovulation on day 14
Generated by `cycle-theme.js`. Never copy these values into styles.
| Day | Top | Deep | Tint | Accent |
|---|---|---|---|---|
| 1 | `#ca4459` | `#7e0032` | `#f2a6ab` | `#ffa3ab` |
| 3 | `#b12c55` | `#6d0034` | `#f1a6b3` | `#ffa3b6` |
| 5 | `#9d327d` | `#5b0058` | `#e7a7ce` | `#faa5da` |
| 7 | `#8e51b6` | `#480385` | `#cfaeea` | `#dcaeff` |
| 9 | `#8376e7` | `#302da1` | `#b8b6f6` | `#bdb9ff` |
| 11 | `#8b7ce9` | `#332ca1` | `#bab5f5` | `#c0b8ff` |
| 13 | `#6450d3` | `#21178d` | `#b7b6f6` | `#bbb9ff` |
| 14 | `#5936c8` | `#1e0282` | `#b8b6f6` | `#bdb8ff` |
| 15 | `#6f35c3` | `#2f0081` | `#c3b2f1` | `#cbb4ff` |
| 17 | `#a447b8` | `#55007e` | `#d8abe2` | `#e7aaf5` |
| 19 | `#bb51ad` | `#680076` | `#e1a8d7` | `#f3a7e6` |
| 21 | `#ca58a1` | `#76006c` | `#e8a7cc` | `#fba4d7` |
| 23 | `#cb5491` | `#79005f` | `#eba6c4` | `#ffa3cd` |
| 25 | `#c84a79` | `#7a004c` | `#efa6bb` | `#ffa3c0` |
| 27 | `#c84564` | `#7c003b` | `#f1a6b1` | `#ffa3b3` |
