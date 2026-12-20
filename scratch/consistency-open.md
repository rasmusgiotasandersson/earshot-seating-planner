# Open consistency findings

Findings from `/consistency` that haven't been resolved yet. Working notes — not a source of truth about anything, and not meant for anyone skimming the project. `/fix-consistency` works through this list.

Empty is the normal state. Anything sitting here long enough to feel permanent probably belongs in the resolved log as a deliberate choice instead.

---

Run of 2026-12-21. All tracked documents were read (README files, `PROJECT.md`, `AGENTS.md` and the tool shims, `PLAN.md`, `DONE.md`, `DECISIONS.md`, `deliverables.toml`, `.claude/launch.json`) and the main claims checked against the code (`web/src`, `engine/`) and the git log. No broken links (`check_links.py` passes). The product description in `PROJECT.md` matches the code where checked: earshot weights and the 1.75 m across distance (`web/src/model/geometry.ts:202`), the decoration and colour lists (`web/src/model/types.ts:118-119`), the default *Hosts* group, the 50 % dial default, the `table-seating-v2` key and `ARRANGEMENT_VERSION` (`web/src/model/store.ts:8-10`), and the debug log per run (`web/src/model/run.ts:65`). Findings, worst first.

## 1. Rasmus's direction from the business-case conversation is in no document

`transcripts/conversations/2026-10-30-event-planning-platform-business-case.md` holds a conversation about where the app could go: a hosted event-planning platform free for party planners, a possible database layer for users instead of local-first storage, and starting with just the table seater to test it before committing to a business. None of this reached a document. `PROJECT.md:5` describes the project only as "a local web app … meant to be used", and the stack section (`PROJECT.md:21-26`) treats `localStorage` with no backend as given. An agent planning storage or accounts today would not know that hosting is on Rasmus's mind.

**Proposed fix:** ask Rasmus what of that conversation still stands. Then capture it in a short "Where it could go" paragraph in `PROJECT.md`, with any concrete next step (for example a hosted build or user accounts) as an item under Later in `PLAN.md`, or record in `consistency-resolved.md` that it was an exploration that does not change the project.

## 2. `DECISIONS.md` is empty although the history holds many shaping calls

`DECISIONS.md` has no entries. The history and `PROJECT.md` show calls that change what the project does or are costly to reverse, made in agent sessions: Rust compiled to WebAssembly for the engine (`PROJECT.md:23`), SVG over canvas and Zustand with `localStorage` (`PROJECT.md:24-26`), earshot as nearest/next/across instead of a radius (commit `5a20155`), the cost curve hidden from users (`PROJECT.md:17`), and clearing saved arrangements on an arrangement-version change (commits `7613b8e`, `b2f5bf9`, and the rule in `AGENTS.md`). The core asks that calls found already made be logged with who made them and raised for ratification.

**Proposed fix:** go through these with Rasmus and log each as made by him, on an agent's proposal, or by an agent alone and ratified (or reversed), pointing at the `PROJECT.md` section that holds the substance.

## 3. `PROJECT.md`'s "Open" section is neither open questions nor plan items

`PROJECT.md:28` heads four known limitations "Open" (hand-dragged guests can split a couple, tables across an aisle never hear each other, no traditional gender ordering, families not held as a block). `README.md:46` calls the same section "known limitations". `PLAN.md` is empty, so none of them is tracked as possible work, and with eager execution on there is nothing for an agent to take up next.

**Proposed fix:** rename the section to "Known limitations" to match `README.md`, and ask Rasmus which, if any, he wants fixed; add those as items under Later or Next in `PLAN.md` linking to the section.

## 4. An unrelated personal conversation is committed in this project's transcripts

`transcripts/conversations/2026-10-30-gmail-contacts-export.{md,json}` is about exporting Rasmus's Gmail contacts to a spreadsheet and has nothing to do with Table Seating. It was swept in with commit `a5b7a4f` ("Commit the work in progress before the kit update"). It ends with an app note that the conversation "was not committed" (a git lock error), which is now untrue; the business-case transcript carries the same stale note.

**Proposed fix:** ask Rasmus whether to remove the Gmail transcript from this repository (it would remain in history) or keep it; the stale "not committed" notes are written by the app and need no change unless they mislead.

## 5. The `ARRANGEMENT_VERSION` rule names a trigger the project does not have

`AGENTS.md` says to bump `ARRANGEMENT_VERSION` "when shipping a new app version". The project has no releases or version numbers (`web/package.json` is `0.0.0`; the app runs from the development server). What actually makes old arrangements stale is a change to how arrangements are stored or scored, which `PROJECT.md:26` describes as "an arrangement-version change". An agent cannot tell from the rule when to bump.

**Proposed fix:** reword the rule to name the real trigger, e.g. "When a change makes saved arrangements stale (their stored shape, the scoring, or what the optimiser produces), bump `ARRANGEMENT_VERSION` …", after confirming with Rasmus that this is what was meant.

## 6. Run and storage instructions are kept in three places

How to run and test the app is written in `PROJECT.md:25`, `README.md:9-17` and `web/README.md:5-13`; the `localStorage` key is in `PROJECT.md:26` and `web/README.md:3`. `README.md:57` says implementation guidance belongs in the READMEs and `PROJECT.md` holds behaviour and rationale. The copies agree today but will drift.

**Proposed fix:** cut `PROJECT.md:25` down to a link to `README.md`, keeping the stack rationale in `PROJECT.md`.

## 7. `PROJECT.md` refers to "the owner" instead of by name

`PROJECT.md:5` ("The owner is building it with an agent") and `PROJECT.md:23` ("the owner's wish to try WASM"). The core's rule is to name people and never say "the owner".

**Proposed fix:** replace both with "Rasmus".

## 8. `deliverables.toml` names the kit by its old name

`deliverables.toml:1` says "The Soredia app lists these …". The kit moved from `.soredia/` to `.hemvist/` (commit `ef3613d`) and is called Hemvist everywhere else.

**Proposed fix:** change "Soredia" to "Hemvist" in the comment.

## 9. `web/README.md` says there is no lint script, but a linter is installed unused

`web/README.md:45` says the project "does not define a formatter or standalone lint script". That is true of the scripts, but `web/package.json` lists `oxlint` as a dev dependency with no script that runs it.

**Proposed fix:** either add `"lint": "oxlint"` to the scripts and mention it in both READMEs, or drop the dependency; the README sentence then follows.

## 10. `web/README.md`'s source map leaves out two files

The source map (`web/README.md:19-33`) does not mention `src/plan/PlanMenu.tsx` (the chair and table context menus the Seat rules step relies on) or `src/wizard/common.tsx`.

**Proposed fix:** add `PlanMenu.tsx` to the `src/plan/` line and `common.tsx` to the `src/wizard/` line.
