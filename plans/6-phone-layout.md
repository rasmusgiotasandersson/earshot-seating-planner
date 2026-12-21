# #6 Show the floor plan on a phone

Scope: project

On a phone the 400-pixel side panel fills the whole width and the floor plan beside it shrinks to nothing, so no floor plan can be seen (Rasmus, 2026-12-21, opening the dev server from his phone). On narrow screens the plan goes on top and the panel below it, each with room; the header wraps. Checked by loading the page at a phone width in a browser and seeing the plan.

## Outcome

Done 2026-12-21. `web/src/index.css` has a rule for screens up to 800 px wide: the floor plan goes on top (55% of the screen height, at least 320 px), the panel below it at full width, and the header and its buttons wrap. Seen in a browser at phone width on the example event: the plan with its tables and legend shows, with the seating controls under it. Not tried on a real phone, with a touch drag or pinch on the plan, or in the editing views (Guests, Floor plan, Seat rules), which may still be cramped.
