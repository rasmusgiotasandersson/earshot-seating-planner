# PROJECT.md

## What this repo is

**Table Seating** (working name) — a local web app that makes seating plans for weddings, birthdays, conferences and similar events simple. The owner is building it with an agent; it has no deadline and is meant to be used, not just demoed.

### What the app does

1. **Guests and groups.** A guest belongs to a group ("Bride's family", "Hockey team"). Inside a group everyone knows each other; across groups nobody does. *Exceptions* override that, in either direction, between two people, a person and a group, or two groups (e.g. the common friends all know the hockey team, but two of the common friends don't know each other). Exceptions apply from least to most specific (group–group, then person–group, then person–person), later entries winning ties.
2. **Labels.** Any guest can carry arbitrary labels, categorical (`Child`, `Sex`, `Diet`) or numerical (`Age`). A few presets are one click. A label can be *distributed* (neighbours should differ) or *matched* (neighbours should be alike), with a weight, either among people within earshot or among everyone at the same table.
3. **Couples.** Couples are a unit. They stay seated together (neighbour link: next to, across or diagonal, or side-by-side only if the owner wants the traditional arrangement) and count as knowing each other.
4. **Room and tables.** Top-down floor plan with rectangular (n seats per long side, m per end, any side switched off), round and half-round tables, drawn with selectable floor, table and chair styles. Tables can be dragged, rotated and pushed together; a chair that no longer fits (it would sit inside another table, collide with another chair or leave the room) disappears, and the seating logic follows. *Earshot* is geometric: two seats at the same (joined) table cluster within a radius can talk, nearer pairs weigh more.
5. **Optimiser.** Metropolis simulated annealing in Rust, compiled to WebAssembly and run in a Web Worker so the plan animates while it improves. The objective is that each person knows a target share of the people within earshot, default 50 %, overridable per guest, per table and globally (a conference wants 0 %, a children's table wants 100 %). Label rules add to the objective. Hard constraints: pinned guests, guests reserved for tables or seats (honorary table, toastmaster, children's table, optionally exclusive), couples kept together. Moves swap a single person or move a couple as one unit onto an adjacent pair of seats, displacing whoever is there.
6. **Demo.** The default data set is fictional characters from Star Wars, Harry Potter, Disney and Lord of the Rings, grouped by franchise, with cross-franchise and within-franchise exceptions, couples, an age label and a good/evil label.

### Stack and why

- **Engine: Rust → WASM** (`engine/`). The core is plain Rust with native unit tests; a thin `wasm-bindgen` layer exposes it. At the sizes involved (≤ a few hundred guests) TypeScript would be fast enough, so the choice rests on speed headroom for many restarts, one tested core that could later also back a CLI, and the owner's wish to try WASM. The engine knows nothing about geometry, groups or labels: the frontend resolves them into a *knows* graph, an *earshot* graph, couple links, label value arrays and allowed-seat lists, and the engine optimises over that.
- **Frontend: React + TypeScript + Vite** (`web/`), the plan drawn as SVG (crisp zoom, easy hit-testing, CSS styling), state in Zustand and persisted to `localStorage`. Canvas would be faster for thousands of elements, which this app never has.
- Run: `cd web && npm install && npm run dev` (the dev script builds the WASM first; needs Rust with the `wasm32-unknown-unknown` target and `wasm-pack`). Tests: `cargo test --release` in `engine/`, `npm test` in `web/`.
- The plan lives in the browser's `localStorage`; "Load demo" replaces it with the franchise data set. Satisfaction numbers shown in the UI are computed in TypeScript from the same graphs the engine gets; the engine's own report feeds only the live optimiser run.

### Open

- A guest dragged by hand can split a couple; the result panel shows "couples together" below the total, and the next optimisation puts them back.
- Earshot is geometric and per cluster of joined tables; two tables with an aisle between them never hear each other.
- Traditional "lady to the gent's right" ordering is not modelled; couples are only kept linked.
- Per-table earshot radius.
