# Brand: Earshot (working name: Table Seating)

Drafted 2026-12-21 by an agent following [the design module](../modules/design/design.md), from the project's own documents and Rasmus's description, for him to react to. It was not worked out in conversation: the brief and the feel are the agent's reading, and nothing here is settled until Rasmus has said yes to it. Plan item [#2](../plans/2-design-run-and-readme-pitch.md).

## Brief

- **What it is.** A web app that turns a guest list, who-knows-whom and a drawn floor plan into several seating arrangements, scores each from 0 to 100 and lets you pick one, all in the browser with nothing uploaded.
- **Who it is for, in what moment.** The person hosting or organising an event of 40 to 300 guests (a wedding, a milestone birthday, a conference dinner), usually an amateur, working in the evenings from a spreadsheet and a head full of family politics. They are anxious about offending someone and tired of moving names by hand.
- **What has to be true after ten seconds.** "This takes the dread out. It is clever, and it is on my side."
- **Positioning (Rasmus, 2026-12-21).** The reason to use it, and what competitors do not say: everyone knows about half of the people around them and meets the rest. Most tools keep friends together or avoid conflicts; this one plans for the evening to be both comfortable and worth going to. The README and the voice lead with it.
- **The category's default look.** Two of them. Wedding sites: blush and gold, script lettering, florals, hearts and rings. Event software: corporate blue, floor-plan CAD, enterprise vocabulary (venue, banquet, covers).
- **Neighbours (found by web search in December 2026):** PerfectTablePlan, SeatPlan.io, Planning Pod, Social Tables, SmartDraw's seating charts, SeatPlanning and a field of seating apps for iPad. The product must not be mistaken for any of them.
- **Constraints.** A desktop-first web app (wizard, an SVG plan to drag on), English for now, names with diacritics, open-source fonts only, no illustration budget, a categorical colour for each guest group (so a palette that works six to eight at once).

## Values and feel

- **What we want to elicit:** relief, confidence, being understood, a little delight when the first arrangement appears.
- **What we must never elicit:** bridal-cliché, corporate and enterprise, cutesy, "magic", pressure.
- **Is / is not:** warm, not frilly. Clever, not clinical. Grown-up, not stuffy. Precise, not cold. Calm, not sleepy.
- **Scales.** Tone: balanced. Temperature: warm. Volume: quiet. Era: classic with a contemporary hand. Hand: made. Reach: for everyone who hosts. Pace: calm. Role: a host who has done this before. It may move: celebratory when the first arrangement scores well, plain when a plan cannot fit its guests.
- **References from outside the category.** Not yet asked. Rasmus: three things you love and three you dislike, from anywhere, and what it is about each.

## Directions

Three boards, rendered and checked:

- [A, Place card](directions/placecard.html): letterpress stationery; ivory, deep ink, one vermilion; Instrument Serif, Public Sans and JetBrains Mono.
- [B, Floor plan](directions/floorplan.html): an architect's drawing; cool vellum, graphite, pencil blue and a fine grid; Schibsted Grotesk and JetBrains Mono.
- [C, Dinner party](directions/dinnerparty.html): a long table; linen, terracotta and olive, round shapes; Young Serif and Source Sans 3.

**Recommendation: A, Place card.** It is the only one that leaves both category defaults at once: no blush and no corporate blue, and it keeps the warmth a nervous host needs. B is the most on-message about precision but sits closest to the venue software the brief says not to resemble, and has the least to say that is its own; C is the friendliest but its rounded warmth under-sells the thing the app is actually good at, the cleverness, and tips toward the food-blog look. A's owned element is the display serif used boldly for headings and the score, with the vermilion used once per view. The question that decides it is what each makes Rasmus feel, ahead of which he likes.

## The chosen system (A, pending Rasmus)

- **Type.** Instrument Serif for headings and the score (large sizes only), Public Sans for all interface text, JetBrains Mono for figures in tables and rooms (seat numbers, sizes). Scale in [tokens.css](tokens.css): 13, 15, 20, 26, 36, 48, 64 px. All SIL OFL, files and licences in [fonts/](fonts/).
- **Colour.** Ivory `#F7F2E8`, stock `#FBF8F0`, ink `#1D2538`, muted ink `#5C6070`, rule `#DAD2C0`, vermilion `#B5311E` (actions, the score, selection: once per view). Eight group colours for guests, in [tokens.css](tokens.css) as `--color-group-1` to `-8`; they are mid-lightness so each reads on ivory and on stock, and the app must never rely on colour alone to tell a group, so the group name is always one hover away. Light only: a seating plan is a daytime job and the plan reads like paper. Add a dark set only if asked for.
- **Shape and space.** Small radii (3 and 6 px), hairline rules, space between things instead of shadows. Round tables and square corners elsewhere; no gradients, no glass.
- **Imagery.** The plan is the picture. No photos of weddings, no stock illustration, no hearts, rings or flowers.
- **Motion.** Short and easing (120 and 240 ms); chairs settle into place when an arrangement is applied. None under the reduced-motion setting.
- **Voice.** Plain, specific and dry; we state the facts. We say *41 of 48 neighbours known*, not *a perfect match!* Never: magic, dream, perfect day, effortless, journey, elevate, optimise your guests.
- **Logo.** The wordmark is *Earshot* in Instrument Serif. The mark is a dot (a guest) inside two rings (the circle within earshot), in ink with one vermilion centre; it holds at 16 px. See [board.html](board.html).

### Contrast, computed with `modules/design/contrast.py`

**Light**

| Pair | Colours | Ratio | Level |
|---|---|---|---|
| text on background | `#1D2538` on `#F7F2E8` | 13.7:1 | AAA |
| text on surface | `#1D2538` on `#FBF8F0` | 14.4:1 | AAA |
| muted text on background | `#5C6070` on `#F7F2E8` | 5.6:1 | AA |
| muted text on surface | `#5C6070` on `#FBF8F0` | 5.9:1 | AA |
| label on brand | `#FFF9EF` on `#B5311E` | 5.9:1 | AA |
| brand-coloured text on background | `#B5311E` on `#F7F2E8` | 5.5:1 | AA |
| danger text on background | `#8E1B2E` on `#F7F2E8` | 8.0:1 | AAA |
| success text on background | `#2F6B4F` on `#F7F2E8` | 5.6:1 | AA |
| warning text on background | `#8A5A00` on `#F7F2E8` | 5.3:1 | AA |
| text on the ink side bar | `#F2ECDD` on `#1D2538` | 13.0:1 | AAA |
| label on success | `#FFF9EF` on `#2F6B4F` | 6.0:1 | AA |
| label on danger | `#FFF9EF` on `#8E1B2E` | 8.5:1 | AAA |

## Name

The working name is *Table Seating*, a description a thousand other tools share. Brief for a name: it should point at what is different (a plan where people can *talk*, not just fit), be easy to say and spell after one hearing, read as friendly rather than corporate, and not say "wedding", because the app is for any event.

| Candidate | Kind | In favour | Against |
|---|---|---|---|
| **Earshot** | evocative, from the product itself | *Earshot* is the app's own concept (the handful of people you can hold a conversation with), so the name explains the feature; short, easy to say and spell; works for any event | Common English word (an audio library, other projects); a bit abstract for someone who just wants a seating plan |
| Placecard | descriptive | Says exactly what is at each seat | Tied to weddings; a descriptive word is a weak mark |
| Tablewise | compound | Clear, "table-wise" has a double meaning | Generic and forgettable; `tablewise.com` taken |

Screening, December 2026: GitHub names and npm packages looked up by script, the App Store searched through the web for each name together with "seating", domains through DNS. No seating or event app named Earshot or Placecard turned up in the searches; `earshot.io` and `placecard.com` showed no name servers at the time (`earshot.com` and `earshot.app` are taken). A GitHub project named earshot has about 7.5k stars (an unrelated project; it will rank ahead in a search). This is not legal clearance and not a trademark search: the registers (USPTO, EUIPO, WIPO) have not been searched and a lawyer should do that before money is spent on the name.

**Recommendation: Earshot.** It names the thing that makes the app different. The risk to weigh: a very common word, so the identity (the dot-and-rings mark, the vermilion, the serif) has to make it findable.

Not yet changed anywhere in the product: the app still calls itself Table Seating, and its storage key is `table-seating-v2`.

**How the name is used** (Rasmus, 2026-12-21): the logo and the app's own screens say only *Earshot*; the app store listing and the GitHub title say *Earshot Seating Planner*, so a newcomer sees what it is and people who know it can still find it. Same pattern as the other two projects; the descriptor is a proposal.

## Decisions for Rasmus

1. Does the brief read true?
2. Which direction, or which parts of which? (Recommended: A.)
3. The name: Earshot, another, or keep the descriptive one for now.
4. Applying the identity to the web app (tokens into `web/src/index.css`, fonts, favicon, name): done in [#5](../plans/5-apply-the-place-card-identity-to-the-app.md).
