# Seating optimizer

This crate is the search engine for seating assignments. It is plain Rust with a small `wasm-bindgen` wrapper. It can be exercised natively with `cargo test --release` from this folder, and built for the browser by `npm run build:wasm` from `web/` (requires `wasm-pack` and the `wasm32-unknown-unknown` target).

## Files

- `src/problem.rs`: serialized input schema. This is the wire format produced by `web/src/model/compile.ts`.
- `src/model.rs`: validates and prepares the problem for fast scoring: relationship lookups, seat adjacency, allowed-seat masks, and rule metadata; owns the energy calculation.
- `src/anneal.rs`: initial feasible assignment, move proposals, Metropolis acceptance, cooling schedule, progress/report values, and evaluation of a supplied assignment.
- `src/lib.rs`: public Rust API plus the thin WASM interface (`Optimizer` and `evaluate`). Keep browser bindings here; keep the core algorithm independent of WASM.
- `tests/anneal.rs`: native integration tests for generated arrangements and constraints.

## Optimizer boundary

The engine receives counts and numeric indexes rather than frontend IDs. `compile.ts` resolves groups, exceptions, labels, room geometry, and reservations before serializing the input. The important inputs are:

- `knows`: guest pairs that know each other.
- `near`: weighted seat pairs whose occupants are within earshot.
- `links`: directly neighboring seats used for couples and family adjacency.
- `table_of`: the table cluster for each seat.
- `couples`, `allowed`, `requirements`, per-person targets, and label rules.

Keep the problem schema and its compiler in sync. Validate malformed indexes and impossible constraints at the engine boundary, and return useful errors rather than panicking on user-editable data. Maintain the native core so algorithm changes can be tested without a browser; keep WASM-specific conversion and exports thin.

## Algorithm notes

The search uses Metropolis simulated annealing. It starts with a feasible arrangement, proposes local seat-assignment moves, and accepts improvements plus some worse moves according to a cooling temperature. The best state seen is reported, along with score components and per-seat statistics. Couples move as a unit; reservations are enforced through allowed-seat masks. Family adjacency currently contributes a weighted objective with dedicated repair moves.

Scoring and move behavior are performance-sensitive. Prefer incremental energy updates for local changes, preserve deterministic behavior for a fixed seed, and add focused native tests for new constraints or move types. The frontend controls run length and temperature schedule; avoid embedding UI policy in the core.
