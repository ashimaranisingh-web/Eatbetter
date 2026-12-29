# Menufi

## Design rules
- Follow `design/DESIGN_SYSTEM.md` for every UI change. Read it before touching styles.
- Never write a raw colour, font size or font weight outside `design/tokens.css`. A control filled white always pairs `--c-btn-primary` with `--c-btn-primary-text`. Phase colours are the `--ph-*` tokens and are signals only (dots, pill outline, glowing edge, top glow), plus tertiary text links (`--ph-now-bright`), the app's accent.
- Component rules live in `design/system.css`; icons in `design/icons.js`.
- No weight above 500, no text above 20px unless it's a number, no shadows, no tinted secondary text.
- Rounded rectangles for cards, buttons, checkboxes and segmented controls, with modest corners. Fully round only for chips, status pills, the tab bar, the phase dots, radio buttons, switches and the avatar. No other circles, and never a box inside a box.
- Spacing comes from the parent's gap or the box's own padding; components never have outer margins. Use only spacing tokens (DESIGN_SYSTEM.md §12).
- No `!important` and no `:not(#_x)` hacks. Rules live in cascade layers (DESIGN_SYSTEM.md §11).
- If something isn't covered by the design system, ask. Don't invent a value.

## Before and after every UI change
- Read `menufi_rules.md` and `menufi_taste.md` first.
- When Ash changes or renames something, search the whole app and change it everywhere, not just the screen she showed.
- Before saying it's done, run `npm run hygiene` and the done check in `menufi_rules.md`, and end the reply with the filled-in done check.

## Brand
- The app's name is **Menufi**: capital M, one word. Never Menufy, Menu-fi, Menify, MenuFi or Menufi.app.
- The logo is always lowercase "menufi" (`img/logo/`, `brand.js`). Its accessibility label is "Menufi".
- The logo's dot uses only the `--dot-*` tokens, picked by `brandDotColor()` in `brand.js`. The app icon and the first-launch splash are always brand pink.

## Audit
- Only run `npm run audit` when Ash asks for it. See `scripts/audit/README.md`.

## Working with Ash
- Change only what Ash asks for. No extra fixes, tidy-ups or "while I'm here" changes; mention them instead.
- Start every reply with "Hi Ash".
- Never run the audit unless Ash asks.
