# Earshot Seating Planner

**Seat your guests so everyone knows about half of the people around them, and meets the rest.**

Most seating charts just keep friends together. That is comfortable, and a little dull: the table of cousins stays a table of cousins. A good dinner has both: someone familiar beside you so you feel at home, and new faces to talk to so the evening is worth going to. Earshot plans for exactly that. One dial sets how much of each person's neighbourhood should be people they already know (half, by default), and it arranges the room to match.

You draw the room, say who knows whom, pin down the people who must (or must not) share a table, and press Generate. You get several arrangements, each scored out of 100 for how well it hits the dial, and you keep the one you like. Fifty to two hundred guests is a puzzle with feelings; Earshot does the puzzle and leaves you the feelings. It runs in your browser, with no account, and your guest list never leaves your computer.

*Earshot* is the idea behind the scoring: the handful of people you can actually hold a conversation with, the neighbour on each side, the next one along, and whoever is across the table.

## What it does

- **Guests by group, not by name.** Add the Lindqvists, the university friends, the choir. Everyone in a group knows each other unless you say otherwise; mark the exceptions ("Karin and Per do not speak"), the couples (seated together) and the children (next to a parent). Add labels such as age or diet to say things like "vegetarians at table 5".
- **A floor plan you draw.** Round, rectangular and half-round tables in metres; chairs appear on their own. Drag, rotate, push tables together, join them into one long table, and mark the stage, the bar or a pillar.
- **Rules where they belong.** Click a chair or a table and reserve it for a person, a group or a label, with "no one else" if you mean it. Take a chair out when the room has no space for it.
- **One dial.** How much should guests know the people within earshot? Half, by default; turn it up for a family do, down for a conference dinner where meeting strangers is the point.
- **Generate, compare, choose.** Each arrangement is scored 0 to 100 and ranked. Look closer to colour the guests by group, by how well they fit, or by any label. Pick one and it is kept with the plan it was made for.
- **An example to try.** A ready-made event with 102 guests shows what it does before you type a name.

## Get it running

[Open Earshot](https://rasmusgiotasandersson.github.io/earshot-seating-planner/) and start: nothing to install, no account. Your events are kept in your browser; **Save all events to a file** keeps a copy and moves them between computers. A guide is on the page itself ([web/public/guide.html](web/public/guide.html)). To run your own copy, step by step for people who have never done it: [INSTALL.md](INSTALL.md). Earshot is free and open source. Questions or ideas: [open an issue]( https://github.com/rasmusgiotasandersson/earshot-seating-planner/issues/new) or write to me on [LinkedIn](https://www.linkedin.com/in/rasmusanderssongbg/).

## Where it stands

A hobby project, built by Rasmus Andersson with an AI agent. The app is a working web app, hosted free on GitHub Pages and runnable on your own computer, as below. The optimiser is written in Rust and runs in your browser as WebAssembly, which suits the few hundred guests it is built for. What it does not do yet: seat a family of two parents and children as a block, traditional "lady to the gent's right" ordering, and the guests of two tables with an aisle between them hearing each other.

## Run it

The app runs in a browser; event data is stored in that browser's `localStorage`. It does not need a backend. The frontend development server builds the Rust optimizer to WebAssembly before starting Vite.

Install the prerequisites: Node.js and npm, Rust with the `wasm32-unknown-unknown` target, and `wasm-pack`. Then run:

```sh
cd web
npm install
npm run dev
```

For native optimizer work, run `cargo test --release` from `engine/`. The frontend test suite is `npm test` from `web/`; `npm run typecheck` checks TypeScript types. `npm run build` builds the WASM package, checks TypeScript, and makes a production frontend build.

## Architecture at a glance

```text
React screens and SVG plan
          │
          ▼
Zustand event model ── localStorage
          │
          ├── geometry.ts: furniture → chairs + conversation/neighbour graphs
          └── compile.ts: event concepts → indexed optimizer problem
                                  │ JSON
                                  ▼
                         Web Worker → WASM
                                  │
                           Rust optimizer
                                  │ assignment + score report
                                  └──────────────► saved arrangements
```

The frontend owns product concepts and presentation: guests, groups, labels, exceptions, reservations, room geometry, and editing. Before optimization, TypeScript resolves those concepts into a compact numeric problem. Rust knows about people, seats, relationship graphs, allowed seats, rules, and scoring; it does not know about React, SVG, groups, or the room editor. The same Rust core builds as a native library for tests and as WASM for the browser.

The optimizer runs in a Web Worker so search does not block drawing or input. It reports progress in chunks. A generated arrangement stores its seat assignment and a snapshot of the plan it was generated for, allowing the UI to show old results against their original chair layout when chair topology changes.

## Where to work

- [`web/README.md`](web/README.md): frontend structure, data flow, and conventions.
- [`engine/README.md`](engine/README.md): optimizer structure, problem boundary, and Rust conventions.
- [`PROJECT.md`](PROJECT.md): product behavior, design decisions, and known limitations.
- [`AGENTS.md`](AGENTS.md) and [`.hemvist/AGENTS.md`](.hemvist/AGENTS.md): project workflow and repository rules.

## General coding conventions

- Keep product-specific concepts in the frontend model and convert them at a clear boundary for the optimizer. Avoid teaching the Rust engine about UI or domain presentation when a resolved graph or array will do.
- Keep deterministic domain logic in small helpers that can be reasoned about independently of React. Components should coordinate state and render the UI; geometry and rule resolution belong in model modules.
- Preserve domain IDs in stored documents and use numeric indexes only in the compiled optimizer input. This makes persisted event data independent of a particular compile ordering.
- Keep units explicit. Furniture dimensions and positions are metres; angles in the stored model are degrees unless a field says otherwise.
- Prefer existing dependencies and patterns. Add a dependency only when it solves a concrete need that the current stack does not handle well.
- Add or update focused tests alongside pure model behavior or engine behavior when changing it. Existing tests live in `web/src/model/model.test.ts` and `engine/tests/`.
- Keep user-facing behavior and its rationale current in `PROJECT.md`; keep implementation guidance here or in the relevant folder README.

## Built with Hemvist

Earshot Seating Planner is built by one person and an AI agent working together in [Hemvist](https://github.com/rasmusgiotasandersson/hemvist-app), a free, open-source desktop app that keeps a long-running project as plain files (markdown in git), so that you and any AI agent can pick up exactly where the last session left off. What this app is for, every decision made and the plan ahead are in this repository for anyone to read. If you would like to work on something of your own this way, Hemvist is free to download.

