# Practice Compass

A calm, **local‑first** music practice tracker for a serious adult learner.
Built around self‑regulated learning — *plan → focus → monitor → evaluate → adapt* —
rather than raw repetition time.

> **One item. One mode. One focus. One result. One next action.**

It works out of the box for **Persian Setar**, **Persian Tar** and **Classical Guitar**,
and for any future instrument, piece, étude, technical drill, lesson, improvisation
prompt or repertoire item.

There is no backend, no account, no audio analysis and no AI judgement.
**IndexedDB on the device is the source of truth** (app data + attached files); every
install works fully offline. Devices stay in sync through a GitHub repo you own
(atomic whole snapshots, compared by content hash, conflicts archived — see *Using
it*), and a single backup file (JSON data + embedded files) exports/imports everything
as a fallback. Hosted free on GitHub Pages;
daily home is the **MacBook**, with the **iPhone** as companion.

---

## What it does

- **Opens on YOUR session.** Today starts with "which instrument am I practising now?" —
  pick Setar and everything on screen is Setar's: one clear *Practise now* card (with a
  plain-language reason), that instrument's class work, due reviews, and pathway position.
  Other instruments never leak in; a cross-instrument Overview is one deliberate tap away.
- **Gives you a path to trust — for every instrument.** Editable **Pathways** you follow
  at your own pace, always seeing where you stand and what's ahead. No rush, no deadlines,
  no competition. Three are seeded and fully editable: **Classical Guitar Shed** (1A from
  the official syllabus with two guided routines; Levels 1–3 from the real course),
  **Setar · ردیف میرزا عبدالله** (a partial, dastgāh-scoped radif reference — an older
  install keeps its mixed Setar pathway), and **Tar · Honarestān method** and the Khonyagar
  course, with the same radif reference offered for Tar — shared suggestions, separate
  practice. Create your own; rename/reorder sections and stages; pin the stage you're
  actually in (teacher-led work doesn't move linearly); archive a pathway and restore it.
  Taking a suggestion binds it to your item, so moving the item never offers it twice; Link
  an existing item, Unlink, Remove from pathway and Hide never delete anything.
- **Walks you through a session.** Guided routines run as a hands-free, segment-by-segment
  timer — clearly labelled as a warm-up, not logged practice.
- **Tells you what to practise next.** A deterministic recommendation engine surfaces
  three explained cards: *Best Next Focus*, *Quick Win*, and *Maintenance*.
- **Maps the whole repertoire.** Repertoire opens on *My repertoire*: the works you
  actually play — radif gushehs and composed maestro pieces side by side under their
  dastgāh, guitar pieces by study source — with one search (title, gusheh, dastgāh, form,
  maestro, source, in Farsi or Latin) and Dastgāh / Form / Composer filters. Parent works
  appear once; a matching part shows its parent; unclassified works sit under "No dastgāh
  yet". Your view, instrument and filters survive opening a piece and coming back. «Shur»
  and «شور» are one dastgāh through a small shared vocabulary (More → Musical terms);
  your own text is never rewritten.
- **Creates items in one step.** Quick add stays title-only; "Add practice item" asks
  what you're adding first (gusheh, composed piece, passage, étude, technique…) and
  shows only the fields that kind needs, with study source (creatable inline), pathway
  stage, lesson and parent work connectable at creation — no create-then-edit round
  trips.
- **Stays in sync across devices — safely.** MacBook and iPhone share the same data
  through a GitHub repo you own: snapshots publish atomically (one git commit each),
  changes are compared by content hash (not clocks), both copies are archived before
  any conflict resolution, and everything is recoverable from the repo's history.
  **Practice is never destroyed by a replacement you did not aim at it** — an open
  session, running or paused, fresh or stale, ordinary or routine, and equally a block
  you started and finished while the sync was still running. Background sync defers
  quietly (saying so on screen) and resumes on its own — the moment you finish or discard
  an open session, or on its next run if the practice is already recorded, where a
  changed copy on both sides becomes an explicit choice rather than a silent overwrite. A
  deliberate Import, Restore archive or Keep remote refuses out loud instead, naming the
  block that is in the way.
- **Shows how much you have actually practised.** A quiet minutes-and-blocks line low on
  Today, and today / this week / all time per instrument on Insights. Calendar figures,
  not rolling windows — late last night belongs to yesterday and the week starts Monday.
  Every instrument you have ever practised gets a row, retired ones included, and both
  screens keep their clock live so leaving a tab open across midnight rolls the day over.
  Neutral counts: no goal, no streak, no bar that fills.
- **Closes the loop.** The next action you chose last time is shown when you practise
  that item again, before you start playing.
- **Keeps études concrete.** Break a piece into parts (bars, phrases, one technical
  problem); the piece page always names *one* part to practise now, for 10 minutes, and
  suggests a smaller unit or new strategy when things stall — never quotas.
- **Makes starting trivial.** A quick‑start flow gets you practising in under 30 seconds
  with smart defaults (status → mode, item → focus, 10‑minute default).
- **Keeps the practice screen quiet.** Just the item, the mode, the focus and a timer.
- **Closes a block in under a minute.** One result, one observation, one next action,
  and gentle suggestions for the next review date and status change.
- **Notices patterns.** The Insights screen offers calm, neutral observations
  (balance, neglect, saturation, repeated "same" results, cross‑instrument bottlenecks…).
- **Holds everything for a piece.** Attach your teacher's PDFs, photos of scores, or
  recordings to any item, and keep free-form notes — so the app is the single source for
  your practice, not a notebook full of glued printouts.
- **Prepares your lessons.** A copyable Teacher Report summarises what you worked on,
  what improved, what's still fragile and what to ask — plus a dedicated
  **Questions for next class** list (Copy / Download / print).
- **Speaks Persian.** The built-in Setar and Tar pathways, dastgāhs, gushehs, forms and
  composers are all in Farsi (radif of Mirzā Abdollāh; the Honarestān method), rendered
  right-to-left, searchable by Latin transliteration.
- **Links your class recordings.** Full class videos stay on your NAS; each lesson holds
  a small link that opens the recording on demand — nothing large ever enters the app.

---

## Using it (MacBook + iPhone)

The app lives at **https://ethan-ghoreishi.github.io/practice-compass/** — published
automatically from `main` by GitHub Actions (`deploy.yml`). Install it once per device
and it runs as its own offline app; no terminal, no dev server, no VPN:

- **Mac (Safari):** open the URL → File → **Add to Dock**. (Chrome: install icon in the
  address bar.) It opens as a dock app, full-screen, works with no internet.
- **iPhone (Safari):** open the URL → Share → **Add to Home Screen**.

Being a PWA, each install keeps working entirely offline; an internet connection is only
used to fetch app updates and to sync data.

### Sync between devices (free, via GitHub)

Data syncs through a small private GitHub repo you own
(`ethan-ghoreishi/practice-compass-data`) — no server, no cost:

1. Create a **fine-grained personal access token**: GitHub → Settings → Developer
   settings → Fine-grained tokens → Generate new. Repository access: **only**
   `practice-compass-data`. Permissions → **Contents: Read and write**.
2. In the app on each device: **Settings → Sync (GitHub)** → paste the repo and token →
   **Connect & sync**.
3. That's it. It syncs when the app opens, shortly after changes, and when you come
   back online. If both devices changed since the last sync, the app asks which copy to
   keep — and archives the other one (in-app restore slot + an `archive/…` branch in
   the repo) before replacing anything. It never merges silently, and an interrupted
   sync never leaves a half-written copy on either side.

Manual **Export/Import backup** (one JSON file with data + attachments) remains in
Settings as a belt-and-braces fallback.

## Developing

Requires Node 20+ (developed on Node 26).

```bash
npm install
npm run dev        # start the dev server (http://localhost:5173)
npm run build      # type-check + production build into dist/
npm run preview    # preview the production build
npm run lint       # eslint
npm test           # run the Vitest suite once
npm run test:watch # watch mode
```

Pushing to `main` deploys to GitHub Pages (CI runs lint + tests + build first). The prod
base path is `/practice-compass/` (override with `PC_BASE=/`).
`scripts/nas-mirror.mjs` optionally publishes the same build into a NAS folder as an HTTPS
mirror, for trying an unmerged build on a phone — never required, never the primary. It is a dry
run unless given `--apply`, writes only inside a folder it created (or one carrying its marker),
and never deletes anything. Read [`docs/nas-topology.md`](docs/nas-topology.md) first: it maps
what each NAS path really reaches.

---

## Tech stack

| Concern        | Choice                                             |
| -------------- | -------------------------------------------------- |
| UI             | React 19 + TypeScript + Vite                       |
| State          | Zustand, persisted to **IndexedDB (Dexie)**        |
| Files          | Attachment blobs in IndexedDB (Dexie table)        |
| Routing        | React Router (hash router)                         |
| PWA / offline  | `vite-plugin-pwa` (Workbox)                        |
| Styling        | Hand‑written CSS design system (no framework)      |
| Tests          | Vitest (pure domain logic)                         |
| Host           | GitHub Pages (auto-deploy from `main`)             |
| Sync           | User-owned GitHub repo via the Contents API        |

The codebase is deliberately split into a **pure domain layer** (no React, fully
unit‑tested) and a thin UI layer on top.

```
src/
  domain/      pure logic: types, scoring, recommend, scheduling, insights, report, seed, io
  store/       Zustand store, persistence, lookups, session helpers
  components/   shared UI primitives, layout, icons
  pages/        one file per route
  styles/       global.css design system
```

---

## Data model

Five core objects (see [`src/domain/types.ts`](src/domain/types.ts)):

- **Instrument** — Setar, Tar, Classical Guitar, or anything you add.
- **Material** — a source/collection an item belongs to (a radif, a course, a set of
  études). `sourceType`, `parentTitle`, `section`, `status`, etc.
- **PracticeItem** — the heart of the app. A phrase, bar, exercise, technique, full
  piece, improvisation prompt or body/tension issue. Carries `status`, `importance`
  (shown as **Personal priority**), `difficulty` (shown as **Current effort**),
  `primaryFocus`, `notes` (**Working notes** — the item's one notebook), review/stat
  fields, and optional nested **Persian** and **Classical‑guitar** identity metadata
  (dastgāh/gushe/form/composer; lesson number/bars).
- **PracticeBlock** — one focused unit of practice (5–20 min): `mode`, `focus`,
  `constraint`, `result`, `observation`, `nextAction`.
- **Review** — a scheduled spaced‑review for an item (`dueDate`, `reviewType`).

Item status ladder: `new → fragile → repairing → usable → integrated → performable`,
plus `maintenance` and `dormant` for resting material.

**One home per kind of information.** Working notes (`item.notes`) belong to the item and
last as long as it does. An observation and a next action belong to one recorded block.
A question belongs to a class, in the lesson agenda. Nothing copies one into another, and
schema **v13** retired the older fields that competed with them (`currentProblem`,
`bestStrategy`, `tags`, the item's cached last observation, the block's body note and the
fourteen Persian/Guitar working-detail fields) — a one-way, owner-authorised exception
recorded in [`DECISIONS.md`](DECISIONS.md). The identity fields that say what a piece *is*
were kept.

**Terms, references and hides (schema v15).** Dastgāh/Āvāz, Form and Composer/maestro
share one small vocabulary (built-ins in code, your custom terms and edits in
`musicTerms`); a field holds either a term reference or your own text. An item's
`catalogRefs` say which pathway suggestions it answers, independent of where it is
placed; a pathway's `hiddenRefs` hide suggestions there; a course's own study source
carries a stable `sourceKey`. See [`docs/repertoire-experience.md`](docs/repertoire-experience.md).

Everything is plain JSON and round‑trips cleanly through export/import. The persisted
shape carries a `schemaVersion` for future migrations; a file from a NEWER build is
refused by version rather than silently downgraded, so rolling back means restoring the
backup you kept, never a down-migration.

---

## Recommendation logic

For each item a **priority score** is computed deterministically
(see [`src/domain/scoring.ts`](src/domain/scoring.ts)):

```
priority = importance*2 + difficulty + fragility + overdue
         + neglected + lessonUrgency − exposurePenalty
```

| Component         | Meaning                                                        |
| ----------------- | -------------------------------------------------------------- |
| `importance`      | **Personal priority** 1–5, doubled (the stored field is `importance`) |
| `difficulty`      | **Current effort** 1–5 (the stored field is `difficulty`)      |
| `fragility`       | by status (fragile/repairing = 5 … performable = 0)            |
| `overdue`         | how many days past `nextReviewDate` (0–5)                      |
| `neglected`       | days since last touched, banded 0–4                            |
| `exposurePenalty` | decaying recent MINUTES, so January's drilling is not a September penalty |
| `lessonUrgency`   | 3–8 for a commitment to a SPECIFIC class, climbing as that class nears |

A teacher question contributes **nothing**: a question is something to ASK, not evidence
that an item needs practice. It used to add three points and quietly reorder the day
around a note to self.

**Three cards** are then chosen (see [`src/domain/recommend.ts`](src/domain/recommend.ts)):

1. **Best Next Focus** — highest score, avoiding saturated items unless none remain.
2. **Quick Win** — difficulty ≤ 3, importance ≥ 3, status usable/fragile/repairing, not saturated.
3. **Maintenance** — integrated/performable/maintenance/dormant item that is due or neglected.

Each card explains itself in one neutral sentence, e.g.
*"Top priority — important, fragile, and 2d overdue."*

**Review scheduling** when a block closes is the SM-2 engine described under
[Review scheduling](#review-scheduling) below (see
[`src/domain/scheduling.ts`](src/domain/scheduling.ts)). There is no fixed
result-to-interval table: the gap comes from the item's own reps, ease and interval.

Status changes are **suggested, never forced** (e.g. *stable alone* on a fragile item
suggests promotion to *usable*).

---

## Repertoire: pathways and items are one thing

The **item is the only unit of work**; a pathway is a *view over your items*, not a
separate to-do list. The Repertoire tab shows the same items two ways — by pathway, or as
a filterable list.

- An item can be **placed in a pathway stage** (`stageId`); stage progress is derived
  from the mastery status of the items in it. Nothing to tick off separately.
- Each stage lays your items over a **reference catalog** of known gushes / lesson areas
  ([`pathwaySeed.ts`](src/domain/pathwaySeed.ts)) — one tap turns a suggestion into a real
  item, pre-filled with type, focus and conscious-practice guidance. Pure derivations +
  tests in [`pathways.ts`](src/domain/pathways.ts).
- **Conscious practice**: dastgāh stages carry character intros (what to listen for), each
  gushe carries a standing prompt (find the shāhed, the ist, the forud), and the practice
  screen keeps the item's **Working notes** one tap away — the same notebook you write on
  its own page, readable and editable while you practise.
- **Guided routines** ([`RoutineRunner`](src/pages/RoutineRunner.tsx)) walk you through a
  session segment by segment, hands-free.
- Pathways and stages are fully editable; deleting them never deletes your items.

## Lessons (classes with a teacher)

Per-instrument lesson log matching the real workflow: record the class → rewatch →
type up notes (**Farsi welcome**: every text field is direction-aware) → create or link
the concrete practice items right on the lesson card → they appear in that instrument's
Today. Each lesson lists what was worked on (a link — unlinking never deletes the item),
and any item can be flagged *for next class*, which gives it a priority boost that
climbs as **that instrument's** class approaches.

**Small hand-outs are app attachments** (PDFs, photos, short audio — size-capped).
**Full class videos are NAS references, never bytes:** a lesson holds a small link
(title + relative NAS path, or a full HTTPS URL) that resolves against the NAS base URL
you set in Settings; the video opens only when you tap it, and never enters local
storage, sync, or backups. Removing a link never deletes the NAS file. Your logged Setar
class history (37 monthly classes) imports additively from Settings.

**Questions for next class:** flag an item *for next class* and give it a teacher
question, and it collects into a per-instrument list on the upcoming lesson and the
Teacher Report — with Copy, Download and print-friendly export (Farsi-aware). Practising
never erases a question; you remove it by editing the item.

## The Setar archive

The Setar class archive on the NAS (39 class folders, a 94-piece canonical registry) becomes
historical lessons, repertoire items and correctly scoped practice material through
**Settings → Refresh Setar archive**.

A read-only Node scanner runs unattended on the NAS and publishes a deterministic JSON index
to its own branch of the private data repo; the app fetches that index with the GitHub
connection it already has, shows what would change, asks only the questions that genuinely
need an answer, and applies the lot in one go. Media never travels — only paths do, stored
relative to the archive root so each device resolves them through its own base URL.

An import can establish membership, provenance and material. It can never establish
practice: no minutes, no results, no review dates, no SM-2 state, and an imported class
stays history even when its date is ahead of this device's clock. New pieces arrive
**resting** so they do not flood today's suggestions.

Setup, the corpus baseline, the recorded source hashes and the rollback route:
[`docs/setar-archive.md`](docs/setar-archive.md).

## Review scheduling

Reviews use a **spaced-repetition engine** (SM-2 — the algorithm behind Anki), adapted to
music in [`scheduling.ts`](src/domain/scheduling.ts). Each item tracks reps, an ease factor
and its interval: every time a piece/gushe holds up, the gap before you revisit it grows;
when it slips, the gap resets so you relearn it. Personal priority and Current effort
(stored as `importance`/`difficulty`) pull material a little sooner. It returns a one-line rationale. Per item you can override the mode:

- **Auto** — the engine decides (default).
- **Every N days** — a fixed cadence you choose.
- **Manual** — you set each date yourself.

**A result is required to save a block.** The six options are already the first thing on
the close screen, so this adds no field — it makes a choice already there a required one.
"Save without a result" stays one tap away and records the minutes WITHOUT touching the
schedule: the item's next review date and its open review row both stand exactly as they
were. Answering nothing is not declining, and the one place every caller routes through
(`computeReviewOutcome`) returns the date and the row decision together, so the two can
never disagree.

**An abandoned clock never writes practice you did not do.** Closing a block whose timer
ran far past its target proposes the *target* rather than the wall-clock gap, with one
plain line saying why; ordinary overtime still proposes the real elapsed time, and the
figure is editable either way.

Due reviews offer three honest actions: **practise** (the only thing that completes a
review), **not now** (hidden until tomorrow, no schedule change), and **+2d** (genuinely
moves the date). Item statuses use plain language — *Not practised yet · Shaky · Fixing
problems · Coming together · Solid · Performance-ready · Keeping fresh · Resting* — with
a one-line description in the picker.

## Devices, sync & handoff

Each device keeps its **own local copy** (IndexedDB) and works fully offline. With
**Sync (GitHub)** connected in Settings, devices exchange whole snapshots through your
data repo — one git commit per snapshot, published atomically (a failed or interrupted
sync leaves the previous snapshot untouched). A brand-new empty data repo is bootstrapped
automatically on the first sync (the older builds errored with *“Git Repository is
empty”*). Sync compares content hashes three-way (like git), so pathway edits, deletions
and attachment changes all count; when both sides changed you choose explicitly, and the
losing copy is archived first — in-app ("Restore it" in Settings) and as an `archive/…`
branch in the repo. Attachments upload once each (immutable); only new or deleted files
transfer. Without sync, moving data is a manual backup export → import.

**No replacement runs over unfinished practice.** A running block lives outside the synced
database, so a mid-block device looks unchanged to the hash comparison and a remote change
would otherwise resolve to a straight pull that discarded it. Presence is what protects a
session — never whether its clock is ticking, so pausing protects rather than exposes, and
a long-abandoned clock is protected too: an implausible *duration* says nothing about
whether the session holds practice worth keeping. Automatic sync therefore reports a
distinct **waiting** state (not an error) and retries the instant the session clears,
whether it was finished or discarded. Import, Restore archive and Keep remote refuse with
a message naming the session — never a silent no-op, never a silent discard. Resolving it
is yours: Finish, correct the minutes, or Discard, all one tap from Today's In-progress
card, which labels a clock that has run far past its target.

**Four storage roles, kept distinct** (Settings explains them): **local data** is the
offline source of truth; **GitHub sync** is the small versioned multi-device transport
(one private repo per app that needs it — a phone-only app needs none); **NAS backup**
is your own independent full export (don't treat the sync repo as your only backup); and
**NAS recordings** hold the large class videos the other three never carry.

## Updates

The app updates itself: when a build with a different stamp is published, an
in-app banner offers **Reload** (updates are also checked hourly, when the app
regains focus and on reconnect). The offer waits while practice holds the window
— a block, a session plan, a routine or its completion screen — and while
something only memory holds would be lost (a save still landing, a close draft
kept by Back, a teacher question awaiting autosave, or notes whose device
recovery copy failed). The offer appears at the next break. Only a tap
reloads that window, once the tapped worker can serve it. If a route's code
is missing and a worker can open it, that route offers Reload in place. The
running build is shown at the bottom of Settings. A device still on the
previous release can take the update through its existing banner.

## Install as an app (PWA)

Practice Compass is an installable, offline-capable Progressive Web App (via
`vite-plugin-pwa`) — see **Using it** above for the per-device steps. Icons are
generated from [`public/icon.svg`](public/icon.svg) with `npm run gen:icons`.

## Design principles

Calm, focused, serious, elegant, fast, uncluttered — encouraging but never cheesy.

- No gamification, streaks, fake mastery %, leaderboards or guilt.
- One muted accent, soft hierarchy, generous spacing.
- Type has two roles: the serif names a thing — page titles, the practice timer, the
  header wordmark and the Practise-now item title — and the system sans carries
  everything else (section headings, labels in sentence case, body, controls).
- One button system: a filled primary only for a region's main action, outlined
  buttons otherwise, quiet ghost buttons for row actions; on a phone every control is
  at least a 44px tap.
- Mobile‑first, with a bottom tab bar and a one‑tap **Start** button.
- The practice screen hides all chrome to protect attention.
- Insights are neutral and useful, never nagging.

---

## Future roadmap

- CSV export
- Calendar reminders
- Teacher‑sharing PDF
- Seed Levels 1B–5 of CGS in full detail from each sub-level's syllabus

Done: ✅ PWA offline install · ✅ Pathways unified with items (catalog + one-tap add +
undo) · ✅ SM-2 spaced-repetition review with manual override, snooze & not-now ·
✅ IndexedDB source of truth · ✅ Attachments on items *and* lessons · ✅ Full backup with
files + device handoff warnings · ✅ Lesson↔item linking with per-instrument class
deadlines (Farsi-aware) · ✅ Per-instrument session workspace · ✅ Sections, stage pinning
& étude parts · ✅ Persian repertoire view (dastgāh × form × composer) · ✅ One-step item
creation · ✅ GitHub Pages hosting + device sync via GitHub · ✅ CI.

See [`docs/product-spec.md`](docs/product-spec.md) for the product thinking, and
[`AGENTS.md`](AGENTS.md) for the rules that keep this tool from bloating.

---

## License

MIT.
