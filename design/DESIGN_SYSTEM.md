# Menufi Design System (Phase 2: dark and serene)

The single source of truth. Every value lives in `design/tokens.css`; the component rules live in `design/system.css`; icons live in `design/icons.js`. If this file and the code disagree, this file wins: fix the code.

## 1. The feeling
Black cards on black with hairline borders. Grey labels sit above white values. Colour appears only as a small dot, a thin glowing edge or a soft glow at the top of the screen. It's never a fill, never a wash, and never body text.

## 2. Colour
**Neutrals (about 90% of every screen):** `--c-page` (page), `--c-card` (cards), `--c-inset` (a card inside a card), `--c-raised` (chips, pills, tracks), `--c-line` (dividers, card borders), `--c-line-strong` (button and checkbox outlines), `--c-ink` (important text, values), `--c-ink-2` (secondary text), `--c-ink-3` (small labels, inactive tab icons), `--c-advice` (advice sentences).

Secondary text is always plain grey. Never tint it with a phase colour.

**Light mode:** Profile > Light Mode (store.js sets `data-mode="light"` on `<html>`; a script in the `<head>` of index.html sets it before the first paint). White page always, never white cards on grey. No glows, washes, shadows, blur (except the tab bar) or see-through phase colour. Brightness stays everywhere; only finished items step back. Colour values are in the light block of `design/tokens.css`; the few light-only component rules are at the end of `design/system.css` (dark never matches them). Cards: white, 0.5px `--c-line` hairline, 14px corners. Phase colours come in two shades: deep `--ph-*` for thin things (1px icons, dots, the selected tab icon, the wordmark dot, the status pill outline) and bright `--ph-*-bright` for things with area (bars, rings) on a `--lt-track` track. Done meals and workouts stay white (`--c-done`) with `--c-ink-2` titles and a `--lt-done-ico` icon; their checkbox is a soft `--c-raised` box with a `--c-ink` tick, never solid black; nothing moves. Period red is crimson in light mode (`#C42B3C`, never orange) and a softer red in dark (`#E35D57`, not system red). Picked chips, the picked day and the selected tab are `--c-raised`; a picked toggle button is white with a hairline. The splash M and wordmark are near-black. `data-theme` stays "light" and the `noir` class stays on in both looks; only `data-mode` changes.

**Filled white controls:** a control filled white always uses the pair `--c-btn-primary` (fill) and `--c-btn-primary-text` (text, icon or knob). Never `--c-ink` for both: `--c-ink` is white, so text drawn with it disappears. A switch that's on: white track `--c-btn-primary`, dark knob `--c-btn-primary-text`; off: `--c-raised` track, white knob.

**Phase colours (signals only):** `--ph-period`, `--ph-follicular`, `--ph-ovulation`, `--ph-pms` (each with `-rgb` and a lighter `-core`). `design/cycle-theme.js` points `--ph-now` at today's phase (or the picked day's).
Use them only for: the week-strip dots and the dot next to a phase name; the phase status pill outline (`--pill-line-alpha`) and fill (`--pill-fill-alpha`); the glowing bottom edge of a card; the glow at the top of the four main tabs (`--glow`). Never for body text, card fills, buttons, large areas or icons. A phase colour always sits next to the phase's name. One message, one colour.

Full phase colour (--ph-*) only for signals under 8px: dots, status pill outline, glow. Anything bigger (bars, progress, rings, icons) uses --ph-now-bright (90% saturation). Never text, never card fills, never checkboxes.

**Buttons:** exactly three styles, all rounded rectangles (never pills or circles):
| Type | Look | Size |
|---|---|---|
| Primary (one per screen) | `--c-btn-primary` fill, `--c-btn-primary-text`, `--t-body` `--w-medium` | full width, `--btn-h` tall, `--r-btn` corners |
| Secondary | `--c-inset` fill, `--line` `--c-line-strong` border, white `--t-small` `--w-medium` | `--btn-h-2` tall, `--r-btn-2` corners, `--btn-pad` sides |
| Tertiary (text link) | no fill or border, `--ph-now-bright` `--t-small` (the phase colour is the app's accent) | `--tap-min` tap area |
Icon buttons sit bare (no box or circle). Chips and status labels aren't buttons; they're fully round (`--r-pill`).
**Selection:** in a segmented control (3 / 4 / 5 meals, any either/or picker) the picked option is the **secondary selection**: a `--c-select-2` grey block with white text. White fill stays for the one primary action on a screen.

## 3. Type
One font: the system font (`--font-text`). Weights: `--w-light` (big numbers only), `--w-regular` (almost everything), `--w-medium` (small titles, button labels). No 600 or 700, no bold.

| Token | Size | Use |
|---|---|---|
| `--t-number` | 40px, light | Big numbers only, at most one per screen |
| `--t-headline` | 20px, regular | Screen headline, screen titles |
| `--t-title` | 16px, medium | Card titles |
| `--t-body` | 16px, regular | List item titles, paragraphs, advice |
| `--t-small` | 14px | Secondary lines, labels, chips, buttons |
| `--t-tiny` | 12px | Labels above stat values |

**Text roles.** Every piece of text is one of these, set with its `--type-*` token. Same role, same size, on every page.

| Role | Token | Size | Where |
|---|---|---|---|
| Page heading | `--type-page` | 20, regular | "Hey Ash", "Menstruation", "Fitness" |
| Section heading | `--type-section` | 16, medium | Outside a card: "Today", "Now", "Today's workout", "Kitchen" |
| Card heading | `--type-card-title` | 16, medium | First line inside a card: "Period · Day 4", heads-up title, "Breakfast", "Groceries" |
| Subheading | `--type-item` | 16, regular | List row titles: "25 min yoga", "Roasted chana + buttermilk" |
| Body | `--type-body` | 16, regular | Paragraphs and advice |
| Secondary | `--type-secondary` | 14, regular | Grey line under a title, buttons, chips |
| Label | `--type-label` | 12, regular | Labels above values ("Target", "Burned") |

No text above 20px unless it is a number. Importance comes from size, space and white vs grey, never weight. Sentence case everywhere.

**Outlines are borders, never shadows:** a box that needs an outline gets `border: var(--line) solid var(--c-line)`. A selected state changes the border colour (to `--c-ink`), never its width, so nothing inside shifts. Round things (the chart dot) use a border too, so they stay round on every iOS version.

**Titles, one style per role:**
- **Page title:** back arrow (44 tap area, its centre 38 from the edge), then the title on the left, `--t-headline` regular. No "Back" word, no centred title, no line under it. Pages: Profile, PMS plan, Craving, Add food, Hormones explained.
- **Sheet title:** `--t-headline` regular, left, close × on the right (Today's log, Weekly goals, New challenge).
- **Section title:** `--t-title` medium, `--c-ink` ("Today", "This week", and Profile's "Nutrition plan", "Privacy"…). Never grey.
- Exception: the food detail sheet (star · food name · ×) centres the food's name, because it's the item, not a screen.

## 4. Shape and spacing
**Shapes.** Rounded rectangles for cards `--r-card`, a card inside a card `--r-inset` (outer corner minus the padding between them: 20 − 8 = 12), the selected day `--r-inner`, buttons `--r-btn`/`--r-btn-2`, segmented controls, and checkboxes and weekly-goal boxes (`--check` squares, `--r-check` corners). Fully round only for chips and status pills (`--r-pill`), the tab bar and its active tab (`--r-tabbar`, the one navigation exception), the tiny phase dots (`--r-dot`), the avatar (`--r-avatar`: her photo, or on Home the person icon), switches (track `--r-pill`, knob `--r-dot`, the iOS standard), Nutrition's macro rings (a chart, not a box), and radio buttons, which stay circles because that's the standard for "pick one" (checkboxes are squares: "tick any"). No other circles. **One box, never a box inside a box:** a list sits straight in its card, rows divided by hairlines (Weekly goals: one panel, goals split by hairlines). Inside a card, a value is plain text in its row (Profile Name), a stepper is just its − and + buttons, and on a sheet a field's label sits above it with no panel around the pair. **Pick one** is always `.eb-radio` on the right of the row: round, `--check` size, selected = `--c-btn-primary` fill with a `--c-btn-primary-text` dot; the row itself doesn't fill. Borders, not shadows. Spacing rules are in §12.

## 5. Components (design/system.css)
- **Phase card:** dot + phase name, status pill on the right; advice sentence; one hairline; three facts (label `--t-tiny` `--c-ink-3` above value `--t-small` white, no column lines); glowing bottom edge (`.app-glow-edge`, `--edge-*`).
- **List card:** title outside the card with a grey detail on the right; outer card (`--c-card`, `--s-2` padding) around an inset list (`--c-inset`, `--r-inset`); rows = bare icon, no tile; meal and workout icons are `--ph-now-bright`, meal icons at a 1px line (mealBreakfast, mealLunch, mealSnack, mealDinner, mealCoffee); the same meal icon sits left of the meal name in each Nutrition meal card, title with a grey line under it, checkbox; a thin progress bar (`--prog-h`, `--ph-now-bright` fill on a `--c-raised` track) beside "2 of 5 done today"; a "Full day ›" text link in the title row; progress text in the footer.
- **Number card:** grey label 4 above the big number (`.app-numblock`), the big number (`--t-number`, light) with a unit chip; the daily bar chart (kept by decision: `--wk-bar-w` pills on a `--c-line` track, fully rounded; an empty day is just the track; today's letter white, the rest grey; no outline on days ahead); one hairline; three facts.
- **Day card (Nutrition):** a Number card. "Left today" (or "Over today") and the big number, a ⋯ button on the right (its sheet holds "Clear day", which always asks to confirm); one hairline; Target, Eaten, Burned as three facts (Burned has a small chevron and opens Fitness). Under it, one hairline and the Macros button; open, it shows four macro rings (Protein, Carbs, Fat, Fiber): `--ring-size` ring on a `--c-line` track, white fill toward the target, a second `--c-ink-3` lap when over; grams inside, name and "of 96g" (or "+12g over") under it. Above the meal cards, the section heading "Today's meals".
- **Heads-up card:** dot in the next phase's colour + short title, grey text, glowing edge in that colour. No fill or coloured border.
- **Week strip:** letters `--t-small` `--c-ink-3`, `--dot-strip` phase dot. Selected day is glass: `--c-glass` fill, `--c-glass-edge` inside border, slight blur, `--r-inner`.
- **Tab bar:** floating, `--tabbar-h` tall, `--r-tabbar` corners, `--c-tabbar-bg` with blur and a `--c-line` border. Active tab: white, fully round, black icon and label. Inactive: icon only, `--c-ink-3`.
- **Checkbox:** one look everywhere (meal ticks, plan ticks, Guide ticks, weekly goals, challenge ticks, setup rows): empty = 20px `--check` square, `--check-line` outline in `--c-check`, `--r-check` (5px) corners, no fill; done = `--c-check-fill` (12% white) with the outline at `--c-check-on` (40% white) and a thin white tick (`EBIcons.tick`, 1.5px, round ends, ~11px wide), never a solid white fill. The tick draws in over `--tick`; with Reduce Motion it just appears. A done row's title turns `--c-ink-2`, never struck through. Tap area stays 44 × 44.
- **Tick sequence** (a ticked row leaving a list, e.g. Home "Today"): tick 0–150ms, rest with a grey title to 600ms, slide left `--row-shift` and fade 600–850ms, the rows below close the gap 850–1100ms (`--ease-out`, no bounce). An Undo bar above the tab bar for 4s; Undo plays it back. A second tap finishes the first at once. Reduce Motion: fades only.
- **Meals (Nutrition):** one List card, one row per meal: bare icon, the dish, a grey line ("Lunch · 1–2pm · 267 cal"), a checkbox on the right. Tapping the row opens its sheet (Ate part of this, Replace / Add, each food). Extra slots come from one quiet "Add a slot" link. Write "about 400 cal", never "~400 cal".
- **Brand mark:** the glossy M (`mark.js`, `design/brand/m-glossy.png`): a soft, bubbly M in white glass, every end stretching to the edges. Only black and white; the phase colours stay signals. Source art in `art/brand/` (glossy and flat, full size; not shipped in the app). The app icon is the i of the logo: a white stem and a glowing brand-pink dot on black, with a soft pink glow at the top (`AppIcon.appiconset`: one image for default and dark, one for tinted). Hand-made images, not generated by a script.
- **No cycle data yet:** one card on Home only ("When did your last period start?", a row that opens the app's date sheet, Start). Other tabs: no card; the headline ends with an "Add date" link to the same sheet. No glow until a phase is known.
- **Mood faces** on the week strip are drawn in that day's phase colour, never black. There is no ready-made circle: people draw whatever they want. A roughly drawn circle snaps to a perfect circle (`snapCircle` in mood.js); other shapes stay as drawn.
- **Plan / Log / Guide:** the default lives in Profile; on Nutrition a small switch beside the headline ("Plan ⌄") drops down the three modes. "Wrap up my day" sits at the bottom once anything is logged (or on a day that's over or wrapped). It opens a full page: one summary card (phase glow on its top edge; date and cycle day; Eaten · Burned · Balance; Meals, Macros, Movement, How I felt, My note), sections divided by hairlines, one row pattern (name 16px with a 14px grey line under it, number 16px with its unit grey), empty sections hidden. Meals show no time of day (the log time isn't when she ate). Under it the weekly-pace line, then Edit my day | Share. Share sends the card as a 3x image of what's on screen; on iPhone the share sheet also has Save as PDF.
- **Chevrons:** right = opens a new screen or sheet; down = expands in place.
- **Section:** a title (`--t-title` medium, white) above its card, 8 apart, sharing the card's left edge; an optional grey detail or text link on the right. Every titled block on the four tabs follows this, including Your hormones, This week and Burned today.
- **No sticky headers** for now.
- **Logo:** the lowercase word **menufi** in Inter Light (300), outlined to paths (`brand.js` `EBBrand.logo()`, `img/logo/menufi-dark.svg` and `menufi-light.svg`; drawing 300 × 120, shown at `--logo-w` × `--logo-h`). Letters in `--logo-ink` (white, `#0E0E10` in light mode). The oversized dot on the i (`#mf-dot`) is the only colour and uses only the `--dot-*` tokens, picked by `brandDotColor(date, theme)`: today's phase (period, follicular, ovulation, PMS for every luteal day), or brand pink with no cycle data. It glows in its own colour in dark mode only (`--logo-glow-far`, `--logo-glow-near`). Accessibility label "Menufi". The app icon and the first-launch splash are always brand pink; the icon is never phase-coloured and has no white version (`design/brand/menufi-icon.svg`). Written in text, the name is always "Menufi".
- **Launch screen:** plain `#000000`, nothing on it (LaunchScreen.storyboard).
- **Splash · first launch** (onboarding not done; waits for a tap): `--spl-page` (black; white in light mode, no glow), logo at `--spl-top`. The i pops in from `--spl-pop-from` over `--spl-pop` (`--ease-pop`); from `--spl-open-at` it slides right while "menuf" comes out from behind it, clipped at the stem (`--spl-open`, `--ease-open`), and the dot runs period → follicular → ovulation → PMS → brand. Glow A (the dot's colour at the top, `--spl-glow-h`) fades in at `--spl-glow-at`; "**Me**nstruation · **Nu**trition · **Fi**tness" (`--t-small`, `--spl-sub` with initials in `--spl-sub-strong`) `--spl-logo-gap` under the logo at `--spl-sub-at`; the buttons rise in at `--spl-btn-at`: "Get started" (primary, `--spl-btn-h`, `--spl-btn-r`, 16/500) and "I already have an account" (`--spl-btn2-h`, `--spl-btn2-r`, a `--line` border in `--spl-btn2-line`, 15/400), 12 apart, `--spl-foot-bottom` from the bottom.
- **Splash · returning** (cold launch only, `brand.js` `EBBrand.returning()`; Home is drawn underneath; any tap skips): the wordmark fades in over `--ret-in` with the dot `--dot-unlit`; at `--ret-wake-at` the dot lights in today's colour with one pulse to `--ret-pulse` (`--ease-wake`) and its glow comes on; Glow A at `--ret-glow-at`; the day line ("Day 24 · PMS days", "Likely day …" for irregular, PCOS or unsure cycles; none with no cycle data) at `--ret-line-at`; crossfade to Home at `--ret-out-at` over `--ret-out`.
- **Reduce Motion:** both splashes show their last frame at once; only the fade to the next screen stays.

## 6. The glow
The four main tabs get `--glow` at the top, in today's phase colour (or the picked day's). It fades to black before the first card's middle. Sheets, forms, onboarding and Profile have no glow.

## 7. Icons
`design/icons.js` (`EBIcons`): 24px grid, 1.25px stroke (meal icons: `--icon-stroke-meal`, also 1.25), round ends, line only: no fill inside any icon. The tab bar uses `EBIcons.tab.*`, the same outlines. Icons are never placed inside a circle or box. A button's icon goes on the left of its words, except an arrow pointing right (Next, Continue, Get started), which goes on the right.

## 8. Motion
Selecting a day fades the content in over `--fade`; ticking fills over `--tick`. With Reduce Motion, changes are instant.

## 9. Not defined yet
Ask before inventing a value. The old token aliases are gone; every rule uses the names above. The only literal colours outside tokens.css are the two `theme-color` values (index.html, store.js), because browsers need a literal there; they match `--c-page`.

## 10. Charts
The standard for every chart in the app.
| Part | Value |
|---|---|
| Series colours | Hormone charts: `--c-hormone-*` (one matched family). Other charts: the selected line is `--ph-now` |
| Selected lines (one or more) | full colour, 2.5px |
| Other lines | the same colour at `--chart-dim-opacity` (0.35), 1.5px |
| Highlighted ranges (period, ovulation) | `--c-chart-band`, labelled above in `--t-tiny` `--c-ink-2`; no pills |
| Day scrubber | 1px dashed `--c-chart-scrub` |
| Dot | one per selected line: 9px in that line's colour, 2px `--c-page` ring |
| Axis labels | `--t-tiny` `--c-ink-2`; the current value `--t-tiny` `--w-medium` `--c-ink` |
| Series picker | Chips above the chart, each with a 6px dot in its series colour. Unselected: `--c-glass` / `--c-ink-2`. Selected: its colour at 18% / its colour. Several can be selected |

**Hormone colours are data only:** lines, dots and chip dots. Anything about one hormone (a legend entry, its section on Hormones explained, its small charts) uses that hormone's own `--c-hormone-*`, never `--ph-now`. Never for text, buttons or backgrounds, with one exception: a selected chip is tinted with its own colour so it matches its line.
Text in a chart uses only `--c-ink` and `--c-ink-2`.

## 12. Spacing

**No outer margins, in practice.** A column of things is a grid or flex with a gap; the children have `margin-block: 0`. A section label, its optional note and its list are one `.eb-group` (gap `--s-2`); groups sit in the page's column 16 apart. When one item must stand further apart (Profile's last group), it gets its own `padding-top`, not a margin. A grid inside a fixed-height scroller needs `grid-auto-rows: max-content`, or rows with clipped content collapse to 0.
Space comes from the parent, never the child. Components have no outer margins: the space between things is the parent's `gap`, the space inside a box is that box's own `padding`. Every gap on screen has one source.

| Token | Value | Use |
|---|---|---|
| `--s-1` | 4 | label to its value, a title to its grey line, chips in the hormone row |
| `--s-2` | 8 | section title to its card, header band parts, chips and buttons in a row |
| `--s-3` | 12 | parts inside a card, list rows top and bottom, icon to text |
| `--s-4` | 16 | page sides, card padding, between page blocks, list rows left and right |
| `--s-5` | 24 | between text links in a row |
| `--s-6` | 32 | rarely |
| `--s-7` | 40 | bottom of onboarding and the splash |

- **Page:** one stack, 16 between blocks. A section (title + card) is a block, so sections are 16 apart too, not 24. An empty holder is hidden so it can't double a gap.
- **Header band:** title row, headline and week strip, 8 apart; nothing extra under the days.
- **Cards:** 16 padding, 12 between parts. A hairline divider adds no space of its own.
- **Lists:** rows 12 top and bottom (16 at the sides when the list has no padding of its own), at least `--tap-min` tall, a hairline between rows, never after the last. Title to its grey line 4.
- **Lists in a card:** the card has no padding; the rows carry the spacing (12 top and bottom, 16 at the sides). No inner panel.
- **Pages opened inside the app** fill the screen and end with the tab bar's height + the safe area + 48 of space, so the last line can always scroll clear of the tab bar.
- **Tap targets** stay 44 even when the visible thing is smaller: the extra comes from an invisible tap area, not padding. In practice: add the control's class to the shared tap-area rule in `system.css` (a centred `::after`, at least `--tap-min` each way; switches use `::before` because `::after` is the knob). Text fields can't carry one, so they are `min-height: var(--tap-min)`.
- **No exceptions.** If a layout seems to need a value off this scale, ask.
- **Check it:** open the app with `?spacing=1` to outline every box (blue) and every stack (pink). Off for everyone else.

## 11. Cascade (how rules win)
- No `:not(#_x)` specificity hacks and no `!important`, anywhere.
- Every rule lives in a cascade layer. The layer order is declared once, at the top of `design/tokens.css` (the last one, `l9_system`, holds design/system.css): `l{important}_{ids}_{classes}_{types}`, weakest first. Selectors inside a layer are wrapped in `:where()`, so within a layer the later rule wins.
- To change something, edit the rule that sets it. To add a rule that must win over an existing one, put it in the same layer after it, or in a stronger layer.
- A rule outside any layer beats every layered rule. Only write unlayered CSS on purpose.
- Inline `style=""` in templates beats every rule, so templates carry their final values (no rule should need to fight them).
