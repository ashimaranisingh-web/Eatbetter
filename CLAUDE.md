# Menufi

## Design rules
- Follow `design/DESIGN_SYSTEM.md` for every UI change. Read it before touching styles.
- Never write a raw colour, font size or font weight outside `design/tokens.css`. Phase colours are the `--ph-*` tokens and are signals only (dots, pill outline, glowing edge, top glow).
- Component rules live in `design/system.css`; icons in `design/icons.js`.
- No weight above 500, no text above 20px unless it's a number, no shadows, no tinted secondary text.
- No `!important` and no `:not(#_x)` hacks. Rules live in cascade layers (DESIGN_SYSTEM.md §11).
- If something isn't covered by the design system, ask. Don't invent a value.
