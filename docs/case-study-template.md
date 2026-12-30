# Default Case-Study Template

One template renders every case study, in two places:

- **Sheet**: opens over the home page when a card is clicked (`/en?project=<slug>`, shareable, Back closes it).
- **Page**: the standalone, indexable page `/en/work/<slug>` (and `/tr/...`), used by search engines, new tabs and shared links.

**Preview every section and block:** run the dev server and open `/en/work/template` (or `/tr/work/template`). It's development-only and returns 404 in production. The example lives in `lib/case-study/template-example.ts`.

## How a case study is built

A project in `lib/work.ts` has fixed fields (title, company, period, industry, platforms, role, team, summary, `seo`, `glance`, `cover`) plus an ordered list of **sections**. Each section has a `type`, an optional `title` (write it as the finding, e.g. "Patients drop off at payment"), an optional `lead`, and a list of **blocks**. Use only what you can show honestly; empty chapters disappear, and the chapter bar appears once there are 3 or more chapters.

### Chapters and section types

| Chapter | Section `type` | Default title (EN / TR) |
|---|---|---|
| 01 Overview | *(always: meta + Challenge / Approach / Outcome from `glance`)* | — |
| | `role` | My role & responsibilities / Rolüm ve sorumluluklarım |
| | `team` | Team & collaboration / Ekip ve iş birliği |
| Problem | `background`, `problem`, `goals` | Background · Problem statement · Goals & objectives |
| Discovery | `research`, `user-research`, `competitors`, `personas`, `journey` | Research & discovery · User research · Competitor analysis · User personas · User journey |
| Approach | `process`, `ia`, `flows`, `wireframes`, `exploration`, `testing`, `iterations`, `decisions` | Process at a glance · Information architecture · User flows · Wireframes · Design exploration · Usability testing · Iterations & improvements · Design decisions |
| Solution | `solution`, `key-screens`, `ui-design`, `visual-design`, `prototyping` | Final solution · Key screens & features · UI design · Visual design & design system · Prototyping & interactions |
| Impact | `outcomes` | Outcomes & results |
| Reflection | `learnings` | Learnings & next steps |

Sections are always shown in this order, whatever order you write them in.

### Blocks

| `kind` | Use for | Width |
|---|---|---|
| `text` | 1–2 short paragraphs | reading column |
| `list` (`chips` / `bullets`) | responsibilities, methods, learnings | reading column |
| `cards` (`numbered?`) | goals, research insights, features | reading column |
| `metrics` | verified numbers, or qualitative outcomes without `value` | reading column |
| `decisions` | "chose X (over Y) because…" | reading column |
| `quote` | a real participant or stakeholder quote | reading column |
| `callout` | problem statement / key insight (dark card) | reading column |
| `flow` | a user flow or state sequence as numbered cards, two in a row on phones and four on wide screens | reading column |
| `steps` | process steps on the dark panel | full width |
| `personas` | persona cards (goals / frustrations) | full width |
| `journey` | journey map with sentiment and opportunities | full width |
| `table` | competitor / feature comparison | full width |
| `image` | one image at its own proportions, never cropped. Alone in a section with no heading or copy it is the whole section, edge to edge, and image sections that follow one another join with no gap, as on Behance (panel template "Tek görsel") | full width |
| `media` (`full` / `two` / `three` / `four`) | screens, wireframes, IA diagrams, prototype stills; `frame: browser / phone / none`, `caption`, numbered `annotations` | full width |
| `versions` | before/after or v1 → v2 → final with notes | full width |

## The "bands" layout

A project can set `layout: "bands"` to tell its story as a run of full-width panels instead of numbered chapters (`components/case-study/bands.tsx`; Tovivu in `lib/projects/tovivu.ts` is the reference). Use it when there are enough real screens to carry the page.

What changes:

- **Order is yours.** Sections appear in the order they are written. There are no chapters and no chapter bar.
- **Top of the page is fixed:** hero in the project's brand colour with the `heroArt` cover render (a device mockup exported with a transparent background) and the facts beside it (role, `scope`, platforms, team, `tools`), a compact strip with the `stats` in one row, and an overview.
- **Team and people:** with `team` set (e.g. "3 people · design, frontend, backend") the hero's facts get a Team row. `people: [{ name, href? }]` lists the people under it as tags. A tag with `href` (an `https://` profile address) is a link that opens in a new tab; without one it is plain text, so the links can be added later. With `overview: { statement, statementMuted?, media? }` the overview is one sentence beside an image, followed by the `role` section's lead and chips; without it, it is built from `glance`. The page ends with a closing panel (contact buttons, role, scope, `tools`).
- **Per section:** `tone` sets the background (`paper` is the page, `surface` white, `mist` a grey one step deeper for white cards, `ink` dark, `brand` and `accent` from the theme), `tag` is the small label above the heading, `titleMuted` is the second half of a two-tone heading, `chips` are short labels under the lead, `note` is a small print line under the blocks, and `id` is needed when one section type is used more than once.
- **Image beside a section:** `aside` puts one image next to the heading and blocks, half the width each (`asideSide: "start"` moves it to the left). `fit: "contain"` shows it whole; `bleed` (in % of the box per side) lets a cut-out run past its card, e.g. a hand that overflows to the edge of the band. Export such an image on the band's own background colour: the exports are not transparent. For the dark theme, an image on a white or grey ground also needs a cut-out beside it, `<name>-dark.webp`, listed in `lib/case-study/dark-variants.ts`. `split: "end" | "start"` is the older variant that puts only the heading beside the blocks.
- **Diagram beside a section:** `asideDiagram` draws a diagram in the place of the `aside` image; pair it with a `legend` block, whose numbers match the marks on the diagram. Without a `kind` it is the app-structure phone wireframe (Tovivu). With `kind: "products"` it shows how three products connect: two `sources` on the left, whose connectors merge into one edge (named by `edge`) that ends at the `target` on the right, under the two column labels in `groups`. Each product has a `title`, one short line of `text` and a `media` preview, which covers the top of its card from the top of the image (export it at 208 × 92 for a source and 208 × 124 for the target, at 2× or more). The cards are numbered 1–3, sources first; `alt` describes the whole figure. The figure scales with its column; on a phone, where the column is narrower than 480px, it keeps that width and scrolls sideways, so its text stays readable.
- **Theme:** `theme: { brand, brandInk, accent, accentInk }` (`#rrggbb`). `brand` must read on white and `accent` on black. Keep them to the hero: numbered marks in a bands case study are set in a neutral tone.
- `period` and `team` are optional for any project; leave them out when they add nothing.

Blocks made for this layout (they also work in the chapter layout):

| `kind` | Use for | Width |
|---|---|---|
| `columns` (`chips?`, `numbered?`) | side-by-side comparison, structure diagram or decision flow; a column can carry `kicker`, `title`, `items`, labelled `rows` and a `tone` (`brand` / `accent`) | full width |
| `swatches` | colour tokens: name and hex | full width |
| `cards` with `columns: 3` | a longer run of short steps | full width of the block |
| `timeline` | a simple Gantt chart: `units` (e.g. weeks) and `bars` (`start`, `span`, `highlight?`); on phones it runs to the edges of the panel and pans by itself until the reader scrolls it (`lib/use-auto-pan.ts`). Use the project's real phases and durations | full width |
| `bento` | the design system at a glance: `cells` of type `scales` (colour steps and roles), `media` (one image on a card, with optional `lines`), `theme` (the same screen in light and dark), `image` (the image is the whole cell, edge to edge; its `label` is only read out) or `colours` (`swatches` as full-bleed colour blocks, each with its name and hex); `span` is the cell's width on a 12-column grid (3, 4, 5, 6, or 12 for a full row). A `media` cell with `span: 12` is for a wide strip, such as a row of icons: on phones the image keeps a width of 640px and scrolls sideways inside its card. On tablets the grid has two columns (spans 5 and up take both) and a narrow cell moves up into a gap left beside an earlier one, so a `3 + 6 + 3` row shows its two narrow cells side by side. A `colours` cell beside `image` cells takes the height of their row | full width |

Options added to existing blocks: `columns` takes `stack` (one under the other), a `text` line per column and the tones `ink` and `soft`; `flow` takes a `label` and `style: "chips"`; `versions` takes `boxed` (each version in its own card); `personas` takes a `portrait` per persona.

Media additions: `frame: "device"` draws the bare phone for coloured bands (use `phone` when it should sit on a white card), `frame: "mockup"` shows a finished device render whole at phone width (export it on the band's background colour), `frame: "stage"` stands a browser window or a phone that is part of the image on a ground, one for the whole block when all its images are stages (add `pan: true` to make a window zoomable; a `two` layout that ends in a window and its phone version sets those two side by side, the window wider, and any window before them on a row of its own), `title` names the screen above the caption, and `pan: true` keeps a very wide image readable on phones by letting it scroll sideways. On a `media` block, `captions: "above"` puts each image's title and caption over it, set larger: use it for a row of key screens. `layout: "strip"` sets one page at several breakpoints in a row at one height, over the full width; on phones the first takes a row of its own. `layout: "four"` puts four in a row from large screens up and two on tablets; on phones the set swipes sideways, as `three` does. A `mockup` image with `full` (a larger file, best a PNG with a transparent ground) opens full-screen when clicked; on hover a tag with a magnifier follows the cursor. `video` on a `mockup` image plays a short silent clip (MP4 in `assets/work/<slug>/`) in its place while it is on screen; the image is the clip's first frame, and stays alone with reduced motion. `cues` on such a clip (`at` in seconds, `title`, `caption`) name its moments: when the clip is the only thing in its section, they become a list of steps under the heading, the clip sits on a card beside it (export it on the card's colour), on phones the steps stand side by side under the clip, the open one with its title and caption and the others as their number alone; the open step follows the clip and a click on a step takes the clip there; with reduced motion every caption is shown. A wide clip (`frame: "none"` with `video` and `cues`, exported on the band's colour) gets its steps in a numbered row above it instead; `phone` (`src`, `video`, `ratio`) is the version phones load in place of either kind, cut to the same timing. All of this can be done in the panel: add the "Telefon videosu ve adımlar" or "Geniş video ve adımlar" template (or open a section that already has a clip), upload the main video and, if the project needs one, a separate video for mobile, then write the steps and set how many seconds each one shows. The browser compresses the video to at most 4 MB before sending it (H.264, no sound, at most 1600 px wide, 840 px when portrait) and takes the first frame as the still. Explain screens with `title` and `caption`, not numbered markers.

## Visual slots (already in place for every project)

Every case study has image slots per stage in `lib/work-media.ts` — research boards, journey maps, user flows, wireframes, A/B variants, key screens (web + mobile), design-system sheets and design-QA comparisons. In **development** each empty slot shows a labelled frame with the exact file it is waiting for (e.g. `public/work/holacon/flow-organiser.webp`). In **production** empty slots are hidden, and a section whose only content is empty slots disappears with them — visitors never see "image coming soon".

To fill a slot:

1. Export the image (WebP, about 2× display width: ≈2400px wide for full-width and browser frames, ≈1200px tall-side for phone frames) to the path shown on the slot.
2. In `lib/work-media.ts`, add `src` to that slot with the same path minus `public`, e.g.
   `{ ...slot(HOLA, "flow-organiser.webp", …), src: "/work/holacon/flow-organiser.webp" }`
   (or edit the `slot()` call to pass it). Add a `caption` if the image needs explaining.
3. Covers: set `cover.src` / `cover.alt` in `lib/work.ts`. Without an image a cover is drawn: `field` and `ink` colours, a line `motif` in a 400 × 300 box (`components/work/project-cover.tsx`; `roadmap` is Tovivu's, drawn for a light field) and the project name. `cover.subtitle` adds a short descriptor under the name and sets the name larger, as a lockup sized from the cover's own width. A drawn cover shows the name, so the work card under it does not print it again; when a cover image carries the name itself (in both `src` and `wideSrc`), set `cover.titled: true` for the same result (CareGarden). The name stays in the card's link for screen readers either way. Design a new cover in Figma first and move it here once it is approved.
4. Under NDA: blur or recreate screens and add `note` to the project (shown under the overview).

Slot shapes: `16 / 10` browser frames (web screens), `9 / 19.5` phone frames (mobile screens; three-up sets swipe sideways on phones), `16 / 9` boards (flows, IA, research), `21 / 9` wide sheets (journeys, design systems).

## Writing rules

- Every fact must come from the CV or from real project material.
- Keep EN and TR saying the same thing. Turkish uses the formal "siz" voice.
- `seo.title` stays at 43 characters or fewer (the layout appends " | Mert Can Bakır" for ≤60 total); `seo.description` 120–160 characters.
