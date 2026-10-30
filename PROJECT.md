# PROJECT.md

## What this repo is

**Table Seating** (working name) — a local web app that makes seating plans for weddings, birthdays, conferences and similar events simple. The owner is building it with an agent; it has no deadline and is meant to be used, not just demoed.

### What the app does

The home screen lists events (each a seating plan with its own title) plus a read-only **Example** (franchise characters at one wedding; it can be copied, and the copy edited). A new event is a five-step wizard; the steps stay open for navigation at any time.

1. **Event.** Title and an optional cap on the number of guests.
2. **Guests.** Organised by groups: add a group, choose whether its members all know each other (default) or are strangers, then add its people. A live counter shows room left or how many guests are over the cap; confirming the list offers to raise the cap if it is exceeded. *Who knows whom* lists exceptions between two people, a person and a group, or two groups (most specific wins). *Details* are arbitrary labels, categorical or numeric (Age, Diet, …), edited in a grid. A person can have a partner (couples are seated together and know each other) and up to two parents with a role (mother/father/parent); parents and children know each other.
3. **Floor plan.** WYSIWYG: rectangular, round and half-round tables sized in metres, with every chair that fits created automatically along long sides and ends. Tables drag, rotate and push together; a chair that would sit inside another table, collide with another chair, leave the room or hit stage/bar/pillar disappears. Selecting several tables follows the platform's gesture (⌘ or Ctrl-click, Shift-click works everywhere), and a selection can be *joined* into one table: a compound has one name and one set of reservations, its members move and rotate together, and everyone at it is within earshot of each other. Doors, windows, stages, dance floors, bars, serving areas and so on are placed the same way. One floor, table and chair style applies to the whole room. A counter compares chairs with guests.
4. **Seat rules.** Rules attach to the thing they are about, through a menu opened there: right-click (or click) a chair or a table on the plan, and hover to see what is reserved. A person, a group, a categorical label value or a numeric label range may be reserved to a chair, a table or a joined table, optionally with "no one else" at a table. Chairs are taken out and brought back from the same menu (taken-out chairs show as dashed outlines in the Floor plan and Seat rules steps, "Bring all back" restores every one). Chairs left in stay available to the optimiser. The side panel only lists reservations. Young children (below an age, from the Age label) sit next to a parent (either, mother or father), with a per-child override ("always", "never", or a different parent). Label rules seat similar guests together or spread them apart.
5. **Seating.** One dial sets how much guests should know the people within earshot (default 50 %). *Generate* produces several arrangements; each is scored 0–100, ranked best-first or newest-first, and one is marked chosen. Arrangements store the floor plan they were made for. If the chair set is unchanged (tables merely moved), old arrangements map onto the new plan; if the chairs changed they are shown on their original plan with a notice and an option to restore it. Advanced "Look closer" colours guests by group, fit, or any label, highlights a label value, and shows couples, parent–child pairs and earshot. The cost curve is not shown to users; each run logs to the console at debug level.

*Earshot* is the handful of people one would plausibly hold a real conversation with: the nearest neighbour on each side (full weight), the next nearest, and whoever sits directly across or diagonally across when the table is narrow (about 1.75 m between chairs at most; a wide table has no across). Only seats at the same table, or joined tables, can hear each other. There is no radius setting.

**Optimiser.** Metropolis simulated annealing in Rust, compiled to WebAssembly and run in a Web Worker. The objective is that each person knows the dial's share of the people within earshot; label rules add to it. Hard constraints: reservations and couples (a couple moves as one unit onto a neighbour link, displacing whoever is there). Children next to a parent are a heavily weighted soft constraint, repaired by dedicated moves (a child follows its parents, or hops next to one).

### Stack and why

- **Engine: Rust → WASM** (`engine/`). The core is plain Rust with native unit tests; a thin `wasm-bindgen` layer exposes it. At the sizes involved (≤ a few hundred guests) TypeScript would be fast enough, so the choice rests on speed headroom for many restarts, one tested core that could later also back a CLI, and the owner's wish to try WASM. The engine knows nothing about geometry, groups or labels: the frontend resolves them into a *knows* graph, an *earshot* graph, couple links, label value arrays and allowed-seat lists, and the engine optimises over that.
- **Frontend: React + TypeScript + Vite** (`web/`), the plan drawn as SVG (crisp zoom, easy hit-testing, CSS styling), state in Zustand and persisted to `localStorage`. Canvas would be faster for thousands of elements, which this app never has.
- Run: `cd web && npm install && npm run dev` (the dev script builds the WASM first; needs Rust with the `wasm32-unknown-unknown` target and `wasm-pack`). Tests: `cargo test --release` in `engine/`, `npm test` in `web/`.
- Events live in the browser's `localStorage` (`table-seating-v2`). The example is rebuilt from `web/src/model/demo.ts` on every load; only its generated arrangements are kept. Fit colours and the "known by" percentage are computed in TypeScript from the same graphs the engine gets.

### Open

- A guest dragged by hand can split a couple or leave a child away from a parent; the counts in "This arrangement" show it.
- Two tables with an aisle between them never hear each other.
- Traditional "lady to the gent's right" ordering is not modelled; couples are only kept linked.
- A child next to a parent uses the same neighbour links as couples; a family of two parents plus children is not held together as a block, only each child to a parent.
