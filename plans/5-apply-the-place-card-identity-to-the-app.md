# #5 Apply the Place card identity to the app

Scope: project

The chosen direction in [brand/brand.md](../brand/brand.md) (Place card: ivory and deep ink, one vermilion, Instrument Serif, Public Sans) and the name Earshot Seating Planner are applied to the web app: the colours and fonts in `web/src/index.css`, the name in the page title and the header, and the favicon (a dot inside two rings). Checked by the typecheck and tests and by looking at the page in a browser, light and dark.

## Outcome

Done 2026-12-21. `web/src/index.css` takes the Place card colours (ivory, deep ink, vermilion; a dark set of deep navy with a lighter vermilion, which the brand tokens did not have), loads Instrument Serif, Public Sans and JetBrains Mono from `web/src/fonts/`, and sets headings and the header name in the serif. The header and page title say Earshot (Seating Planner in the title), and the favicon is the dot inside two rings. Tests pass (27); the typecheck needs the built optimiser package, which was copied in to check. Seen in a headless browser in dark mode on the events page only; the planner screens, light mode and print view were not looked at, and the 8 group colours in `model/colors.ts` were left as they were.
