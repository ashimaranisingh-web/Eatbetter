# Menufi Design System (Phase 2: dark and serene)

The single source of truth. Every value lives in `design/tokens.css`; the component rules live in `design/system.css`; icons live in `design/icons.js`. If this file and the code disagree, this file wins: fix the code.

## 1. The feeling
Black cards on black with hairline borders. Grey labels sit above white values. Colour appears only as a small dot, a thin glowing edge or a soft glow at the top of the screen. It's never a fill, never a wash, and never body text.

## 2. Colour
**Neutrals (about 90% of every screen):** `--c-page` (page), `--c-card` (cards), `--c-inset` (a card inside a card), `--c-raised` (chips, pills, tracks), `--c-line` (dividers, card borders), `--c-line-strong` (button and checkbox outlines), `--c-ink` (important text, values), `--c-ink-2` (secondary text), `--c-ink-3` (small labels, inactive tab icons), `--c-advice` (advice sentences).

Secondary text is always plain grey. Never tint it with a phase colour.

**Phase colours (signals only):** `--ph-period`, `--ph-follicular`, `--ph-ovulation`, `--ph-pms` (each with `-rgb` and a lighter `-core`). `design/cycle-theme.js` points `--ph-now` at today's phase (or the picked day's).
Use them only for: the week-strip dots and the dot next to a phase name; the phase status pill outline (`--pill-line-alpha`) and fill (`--pill-fill-alpha`); the glowing bottom edge of a card; the glow at the top of the four main tabs (`--glow`). Never for body text, card fills, buttons, large areas or icons. A phase colour always sits next to the phase's name. One message, one colour.

**Buttons:** one primary per screen, white with black text (`--c-btn-primary`, `--c-btn-primary-text`). Everything else is quiet: `--c-inset`, a `--c-line-strong` outline, white text.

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

No text above 20px unless it is a number. Importance comes from size, space and white vs grey, never weight. Sentence case everywhere.

## 4. Shape and spacing
Soft rectangles: cards `--r-card`, a card inside a card `--r-inset`, the selected day `--r-inner`, checkboxes `--check` squares with `--r-check` corners. Circles only for the avatar (`--avatar`), pills and phase dots (`--dot`, `--dot-strip`). No box or circle behind a small icon or dot. Borders, not shadows: cards get a `--line` border in `--c-line`. Separate two kinds of information with one hairline; no lines between items of the same kind. Side margin and gap between cards `--s-4`; inside cards `--s-4`. Tap targets at least `--tap-min`.

## 5. Components (design/system.css)
- **Phase card:** dot + phase name, status pill on the right; advice sentence; one hairline; three facts (label `--t-tiny` `--c-ink-3` above value `--t-small` white, no column lines); glowing bottom edge (`.app-glow-edge`, `--edge-*`).
- **List card:** title outside the card with a grey detail on the right; outer card (`--c-card`, `--s-2` padding) around an inset list (`--c-inset`, `--r-inset`); rows = bare icon, title with a grey line under it, checkbox; footer with progress text and a quiet pill button.
- **Number card:** grey label, big number (`--t-number`, light) with a unit chip; the daily bar chart (kept by decision instead of a progress bar); one hairline; three facts.
- **Heads-up card:** dot in the next phase's colour + short title, grey text, glowing edge in that colour. No fill or coloured border.
- **Week strip:** letters `--t-small` `--c-ink-3`, `--dot-strip` phase dot. Selected day is glass: `--c-glass` fill, `--c-glass-edge` inside border, slight blur, `--r-inner`.
- **Tab bar:** floating, `--tabbar-h` tall, `--r-tabbar` corners, `--c-tabbar-bg` with blur and a `--c-line` border. Active tab: white pill, black icon and label. Inactive: icon only, `--c-ink-3`.
- **Checkbox:** empty = `--check-line` outline in `--c-check`; done = white fill, black tick.

## 6. The glow
The four main tabs get `--glow` at the top, in today's phase colour (or the picked day's). It fades to black before the first card's middle. Sheets, forms, onboarding and Profile have no glow.

## 7. Icons
`design/icons.js` (`EBIcons`): 24px grid, 1.5px stroke, round ends, a soft inner fill (`--c-icon-fill`). The tab bar uses `EBIcons.tab.*`, outline only. Icons are never placed inside a circle or box.

## 8. Motion
Selecting a day fades the content in over `--fade`; ticking fills over `--tick`. With Reduce Motion, changes are instant.

## 9. Not defined yet
Ask before inventing a value. Known gaps: some older screens (sheets, onboarding, Profile, Luna) still use older component rules that read the token aliases at the bottom of tokens.css. Move them onto the new names and delete the aliases.

## 10. Charts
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

## 11. Cascade (how rules win)
- No `:not(#_x)` specificity hacks and no `!important`, anywhere.
- Every rule lives in a cascade layer. The layer order is declared once, at the top of `design/tokens.css` (the last one, `l9_system`, holds design/system.css): `l{important}_{ids}_{classes}_{types}`, weakest first. Selectors inside a layer are wrapped in `:where()`, so within a layer the later rule wins.
- To change something, edit the rule that sets it. To add a rule that must win over an existing one, put it in the same layer after it, or in a stronger layer.
- A rule outside any layer beats every layered rule. Only write unlayered CSS on purpose.
- Inline `style=""` in templates beats every rule, so templates carry their final values (no rule should need to fight them).
