# Menufi

## Design rules
- Follow `design/DESIGN_SYSTEM.md` for every UI change. Read it before touching styles.
- Never write a raw colour, font size or font weight outside `design/tokens.css`. A control filled white always pairs `--c-btn-primary` with `--c-btn-primary-text`. Phase colours are the `--ph-*` tokens and are signals only (dots, pill outline, glowing edge, top glow).
- Component rules live in `design/system.css`; icons in `design/icons.js`.
- No weight above 500, no text above 20px unless it's a number, no shadows, no tinted secondary text.
- Rounded rectangles for cards, buttons, checkboxes, segmented controls and the avatar, with modest corners. Fully round only for chips, status pills, the tab bar, the phase dots, radio buttons and switches. No other circles, and never a box inside a box.
- Spacing comes from the parent's gap or the box's own padding; components never have outer margins. Use only spacing tokens (DESIGN_SYSTEM.md §12).
- No `!important` and no `:not(#_x)` hacks. Rules live in cascade layers (DESIGN_SYSTEM.md §11).
- If something isn't covered by the design system, ask. Don't invent a value.

## Audit
- Before finishing any UI change, run `npm run audit`, look at the screenshots of every screen you touched, and fix any new finding. A task isn't done while the audit shows new problems. See `scripts/audit/README.md`.
