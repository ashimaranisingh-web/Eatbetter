# Menufi

## Design rules
- Follow `design/DESIGN_SYSTEM.md` for every UI change. Read it before touching styles.
- Use only tokens from `design/tokens.css`. Never write a raw colour, font size or font weight anywhere else.
- Cycle colours come only from `design/cycle-theme.js`.
- Spacing and corner values come only from the `--s-*` and `--r-*` tokens. No negative margins.
- No `!important` and no `:not(#_x)` hacks. Rules live in cascade layers (DESIGN_SYSTEM.md §15): edit the rule that sets a value instead of overriding it.
- If something isn't covered by the design system, ask. Don't invent a value.
- Before finishing any UI task, confirm there are no new raw values and no duplicate token definitions.
