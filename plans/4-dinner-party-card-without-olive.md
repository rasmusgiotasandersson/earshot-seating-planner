# Dinner party card without the olive

Scope: project

## What it is about

Rasmus likes direction C, Dinner party, best (2026-12-21) but finds its olive side bar daring and off-putting to some people. This item makes a review card: Direction C with the side bar in three alternatives, so he can pick one. Walnut `#3A2A20` is the agent's recommendation; wine `#5A2A2E` and deep slate `#2F3B3A` are the others.

## What will change

A new board, `brand/directions/dinnerparty-v2.html`, listed in `deliverables.toml` as a report. The original board stays as it was, for comparison. `brand/brand.md` and the app are not changed until Rasmus has chosen.

## How it is checked

Contrast of the side-bar text on each option goes through `modules/design/contrast.py`; the board is rendered and looked at at its real size.

## Needs deciding

Which side-bar colour, and whether C replaces the recommended direction A (which would change the recommendation in `brand/brand.md` and be logged in `DECISIONS.md`).

## Outcome

Built `brand/directions/dinnerparty-v2.html` (2026-12-21): Direction C with the olive removed from the palette and the full product screen shown three times, one per side-bar colour (walnut `#3A2A20`, wine `#5A2A2E`, deep slate `#2F3B3A`). Linen text on each is 11.7:1, 9.9:1 and 9.9:1 (`contrast.py`); the rendered page was checked at its real size. The original board is unchanged. Listed in `deliverables.toml` as a report. Rasmus has not yet chosen a colour, so `brand/brand.md` and the app are untouched; the choice, and whether C replaces the recommended A, are still his.
