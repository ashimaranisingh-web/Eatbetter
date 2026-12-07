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
| Menstruation, Nutrition, Fitness | **Whisper gradient** (section 4), the same on all three | A very subtle hint keeps the app feeling like one family without competing with the content |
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
| `--cy-top`, `--cy-mid`, `--cy-deep`, `--cy-abyss` | The gradient only (section 4) |
| `--cy-accent` (via `--c-tap`) | Tappable text, the active tab's icon and label, the cycle day number, selected states, meal and slot highlights (one colour for all meals), the user's progress bars |
| `--cy-tint` (via `--c-ink-2`) | All secondary text, small labels, inactive tab icons and labels, past-day calorie bars |
| `--cy-glass` | Cards and secondary buttons on main tabs |
| `--c-glass` (neutral, not cycle-tinted) | Chips and icon buttons that must stay neutral, e.g. the hormone chips and the play button |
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
**Full (Home only):** bright at the top, then it sinks like deep water: the colour stays saturated as it darkens (`--cy-abyss`) before it reaches black. Interpolated in oklab so the fade never turns grey.
```
background: linear-gradient(in oklab 180deg,
  var(--cy-top) 0px, var(--cy-mid) 170px, var(--cy-deep) 300px,
  var(--cy-abyss) 480px, var(--c-page) 820px) no-repeat, var(--c-page);
```
**Whisper (Menstruation, Nutrition, Fitness):** very subtle: the darkest cycle shade fading to black over 360px.
```
background: linear-gradient(in oklab 180deg,
  var(--cy-abyss) 0px,
  color-mix(in oklab, var(--cy-abyss) 50%, var(--c-page)) 160px,
  var(--c-page) 360px) no-repeat, var(--c-page);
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
Icon style and sizes, motion. Keep current values and don't add new ones. These will be defined in a later pass. (Spacing and corners: sections 11–13.)

## 10. Reference only: cycle colours for a 28-day cycle with ovulation on day 14
Generated by `cycle-theme.js`. Never copy these values into styles.
| Day | Top | Deep | Tint | Accent |
|---|---|---|---|---|
| 1 | `#ca4459` | `#7e0032` | `#ffc0c4` | `#ffa3ab` |
| 3 | `#b12c55` | `#6d0034` | `#ffbfcd` | `#ffa3b6` |
| 5 | `#9d327d` | `#5b0058` | `#ffc0e9` | `#faa5da` |
| 7 | `#8e51b6` | `#480385` | `#e9c8ff` | `#dcaeff` |
| 9 | `#8376e7` | `#302da1` | `#d2cfff` | `#bdb9ff` |
| 11 | `#8b7ce9` | `#332ca1` | `#d4cfff` | `#c0b8ff` |
| 13 | `#6450d3` | `#21178d` | `#d0d0ff` | `#bbb9ff` |
| 14 | `#5936c8` | `#1e0282` | `#d2cfff` | `#bdb8ff` |
| 15 | `#6f35c3` | `#2f0081` | `#ddccff` | `#cbb4ff` |
| 17 | `#a447b8` | `#55007e` | `#f2c5fd` | `#e7aaf5` |
| 19 | `#bb51ad` | `#680076` | `#fcc2f1` | `#f3a7e6` |
| 21 | `#ca58a1` | `#76006c` | `#ffc0e6` | `#fba4d7` |
| 23 | `#cb5491` | `#79005f` | `#ffbfde` | `#ffa3cd` |
| 25 | `#c84a79` | `#7a004c` | `#ffbfd4` | `#ffa3c0` |
| 27 | `#c84564` | `#7c003b` | `#ffbfca` | `#ffa3b3` |

## 11. Spacing
Only use the spacing tokens `--s-1` to `--s-7` (4, 8, 12, 16, 24, 32, 48). No other values, no negative margins, no 1px nudges.

| Space | Token |
|---|---|
| Icon to its label | `--s-1` |
| Between chips; between tiles in a row or grid | `--s-2` |
| Card title to card content; between cards | `--s-3` |
| Page edge to content; card padding; between groups inside a card | `--s-4` |
| Between sections; above a section label | `--s-5` |
| Top of screen (below the status bar) to the screen header | `--s-6` |

**Rule of grouping:** space *inside* a group is always smaller than space *between* groups. A title is closer to its own content than to the next card.

## 12. Layout grid
- **One column.** Every card is full width: screen width minus `--page-margin` on each side.
- **One left edge per level.** Screen headers start at `--page-margin` (16px). Everything inside a card starts at `--page-margin` + `--card-padding` (32px). Nothing starts anywhere else, except the second column of a grid inside a card.
- **Grids inside cards** use equal columns with `--s-2` between them (2 columns for options, 3 for chips like Low / Medium / High).
- **Horizontal rails** (Workouts, Foods for energy): the first tile lines up with the card content edge (32px); the rail scrolls past the right edge, so the next tile peeks in. Tiles are `--s-2` apart.
- **Tap targets** are at least `--tap-min` (44px) tall and wide, even when the visible element is smaller.
- **Bottom of every scrolling screen:** `--tabbar-clearance`, so the last card never hides behind the tab bar.
- Prefer `gap` on the parent over margins on children.

## 13. Corner rounding
| Element | Token |
|---|---|
| Cards, sheets, modals | `--r-card` |
| Tiles, inputs, thumbnails, the character image inside a card | `--r-inner` |
| Bars, badges, small images | `--r-small` |
| Buttons, chips, tab pill, search bars | `--r-pill` |

**Nesting rule:** something inside a rounded box always has *smaller* corners than the box it sits in (card 20 → tile 12 → bar 8). Never the same or bigger.

## 14. Charts
The standard for every chart in the app.
| Part | Value |
|---|---|
| Series colours | Hormone charts: `--c-hormone-*` (one matched family). Other charts: the selected line is `--cy-accent` |
| Selected lines (one or more) | full colour, 2.5px |
| Other lines | the same colour at `--chart-dim-opacity` (0.35), 1.5px |
| Highlighted ranges (period, ovulation) | `--c-chart-band`, labelled above in `--t-tiny` `--c-ink-2`; no pills |
| Day scrubber | 1px dashed `--c-chart-scrub` |
| Dot | one per selected line: 9px in that line's colour, 2px `--c-page` ring |
| Axis labels | `--t-tiny` `--c-ink-2`; the current value `--t-tiny` `--w-semibold` `--c-ink` |
| Series picker | Chips above the chart, each with a 6px dot in its series colour. Unselected: `--c-glass` / `--c-ink-2`. Selected: its colour at 18% / its colour. Several can be selected |

**Hormone colours are data only:** lines, dots and chip dots. Never for text, buttons or backgrounds, with one exception: a selected chip is tinted with its own colour so it matches its line.
Text in a chart uses only `--c-ink` and `--c-ink-2`.

## 15. Cascade (how rules win)
- No `:not(#_x)` specificity hacks and no `!important`, anywhere.
- Every rule lives in a cascade layer. The layer order is declared once, at the top of `design/tokens.css`: `l{important}_{ids}_{classes}_{types}`, weakest first. Selectors inside a layer are wrapped in `:where()`, so within a layer the later rule wins.
- To change something, edit the rule that sets it. To add a rule that must win over an existing one, put it in the same layer after it, or in a stronger layer.
- A rule outside any layer beats every layered rule. Only write unlayered CSS on purpose.
- Inline `style=""` in templates beats every rule, so templates carry their final values (no rule should need to fight them).
