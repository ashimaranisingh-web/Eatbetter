# Menufi rules

How the app must behave. These are firm: every screen follows them.
For colours, sizes and spacing, see `design/DESIGN_SYSTEM.md`.

## Bottom sheets
- Every bottom sheet opens over the screen it came from. The source screen stays visible behind it, dimmed with `--c-scrim`. Never a blank or solid background. (Ash, 28 Dec 2026)
- If the keyboard is up, it closes first, then the sheet slides up. (Ash, 28 Dec 2026)

## Scrolling
- Adding or changing something never moves the page. After search or a sheet closes, she's back where she was (e.g. still at Dinner), not at the top. (Ash, 28 Dec 2026)

## Buttons
- Buttons side by side or stacked share the width equally, with their text centred. (Ash, 28 Dec 2026)

## Meal cards
- Every meal card keeps its chevron (down arrow), even after it's ticked. (Ash, 28 Dec 2026)

## Search
- With an empty search, the order is: My meals, then Favourites, then Recent. (Ash, 28 Dec 2026)
- The search bar is 44px tall everywhere. (Ash, 28 Dec 2026)
- The "Add to …" bar only appears when two or more foods are picked. One food is added straight away. (Ash, 28 Dec 2026)

## Done check (before saying any UI change is finished)
Every reply about a UI change ends with this line, filled in honestly:
> Done check: hygiene ✓ · looked at phone size (screens) ✓ · fills the width ✓ · alignment ✓ · changed everywhere (N places) ✓ · sheets dimmed ✓ · tests ✓

1. `npm run hygiene` shows no new issues. It opens 13 screens and sheets at iPhone size and checks for: sheets on a solid background, cut-off text, button labels that wrap, buttons in a row that don't share the width or centre their text, pickers that don't fill their row, things off the screen, weight over 500, shadows, big non-number text, and old wording (`scripts/hygiene/banned.json`).
2. Look at the phone-size screenshot of every screen the change touched (`hygiene/screens/`). Check by eye what the script can't: empty space, balance, grouping, wording.
3. Search the whole app for anything renamed or changed, and count the places.
4. `npm test` passes.

When Ash spots a new kind of slip, add it here, and add a check or a banned word to `scripts/hygiene/` if a script can catch it. (Ash, 29 Dec 2026)
