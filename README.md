# Table Seating

Table Seating is a local web app for building floor plans and generating seating arrangements. The product and its current behavior are described in [PROJECT.md](PROJECT.md). This README is for people starting work on the code.

## Get the app running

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
- [`AGENTS.md`](AGENTS.md) and [`.template/AGENTS.md`](.template/AGENTS.md): project workflow and repository rules.

## General coding conventions

- Keep product-specific concepts in the frontend model and convert them at a clear boundary for the optimizer. Avoid teaching the Rust engine about UI or domain presentation when a resolved graph or array will do.
- Keep deterministic domain logic in small helpers that can be reasoned about independently of React. Components should coordinate state and render the UI; geometry and rule resolution belong in model modules.
- Preserve domain IDs in stored documents and use numeric indexes only in the compiled optimizer input. This makes persisted event data independent of a particular compile ordering.
- Keep units explicit. Furniture dimensions and positions are metres; angles in the stored model are degrees unless a field says otherwise.
- Prefer existing dependencies and patterns. Add a dependency only when it solves a concrete need that the current stack does not handle well.
- Add or update focused tests alongside pure model behavior or engine behavior when changing it. Existing tests live in `web/src/model/model.test.ts` and `engine/tests/`.
- Keep user-facing behavior and its rationale current in `PROJECT.md`; keep implementation guidance here or in the relevant folder README.
