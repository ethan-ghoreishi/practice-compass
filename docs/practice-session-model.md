# The practice session model (schema v18)

What a block's result means, when an item comes back, and what the Plan and
Routine controls do with time. Every number below is a constant in the code;
every example is a literal fixture value a test asserts. Nothing here claims an
optimal music-learning algorithm — these are bounded, published defaults.

Sources: `src/domain/scheduling.ts` (`decideReview`, `WORKING_RETURN_DAYS`),
`src/domain/scoring.ts` (`returnIntentOf`, `effectiveReturnDate`,
`candidatePool`, `sameWork`), `src/domain/practiceSessionModel.ts`
(`nextPractice`, validation, study prompts), `src/domain/plan.ts`
(`removePlanSegment`, `movePlanSegment`, `skipPlanSegment`, `planRunTime`,
`theoryTurnDue`), `src/domain/routines.ts` (`skipCurrentSegment`,
`skipSegmentUnpractised`, `removePendingSegment`, `routineRunTime`),
`src/store/useStore.ts` (`closeSession`, `setReturnIntent`, `saveNotes`,
`persistAgain`), `src/store/notesDrafts.ts`, `src/components/ItemNotes.tsx`.

---

## 1. Three questions, kept apart

A close answers three different questions, and the old model blurred them:

| question | where it lives | default |
|---|---|---|
| What did this block cover? | `PracticeBlock.scope`: `focused` (a chunk, one aspect) or `whole` (an explicit whole-item check) | `focused`; a legacy block has NO scope and stays unknown |
| What happened there? | `PracticeBlock.result` — the six results plus `not_logged` (shown as "Not assessed") | none: a result is chosen, or "Save without a result" |
| Is the whole item ready to be kept fresh? | `PracticeItem.returnIntent`: `working` or `keep_fresh` | absent = derived: an explicit `maintenance` status keeps its old meaning (`keep_fresh`), everything else is `working` |

`returnIntent` is separate from WHO owns the date (`reviewMode`,
`nextReviewSource`). Readiness is never inferred from a stable result, a mode,
a title, elapsed time, a status label other than `maintenance`, or a
successful part. Status suggestions appear only for a whole-item check and
apply only when tapped; "Keep it fresh" is offered (never pre-selected) after a
stable whole-item check on a Working item. A part is its own item: nothing it
records propagates to its parent.

## 2. The decision table (`decideReview`)

Cases are decided top to bottom. "keep" leaves the date AND the open review row
exactly as they are; "set" writes one date to the item and replaces/completes
its open row in the same write (`computeReviewOutcome`).

| # | condition | decision | spacing state |
|---|---|---|---|
| 1 | no result / `not_logged` (routine runs, "Save without a result") | keep | untouched |
| 2 | `reviewMode: manual` | keep | untouched |
| W1 | Working, PROTECTED future date (owner's, fixed cadence, or unknown provenance) | keep | untouched |
| W2 | Working, fixed cadence due or unscheduled | set today + `reviewIntervalDays` | untouched |
| W3 | Working, otherwise (engine-owned future date, due, or none) | set today + `WORKING_RETURN_DAYS[result]`; keep when already exactly that date | untouched |
| F | Keep fresh, FOCUSED evidence (any result, `worse` and `performable` included) | keep | untouched |
| K | Keep fresh, WHOLE-item check | the spaced-retention engine (§3) | per §3 |

`WORKING_RETURN_DAYS`: worse **1**, same **1**, slightly better **2**, stable
alone **2**, stable in context **3**, performable **3** — weaker evidence never
returns later than stronger. W3 deliberately may bring an engine-owned long
date FORWARD (the old "only worse moves an automatic date earlier" rule now
holds for Keep fresh alone). Same is never failed recall anywhere.

The close screen decides with the intention THIS close leaves the item in: a
"Keep it fresh" chosen on the screen is an input to the same decision that is
previewed, saved and explained.

## 3. Keep fresh, whole-item check (unchanged retention engine)

Protected future date: keep. Engine-owned future date: keep, except `worse`,
which brings it forward to the earlier of the existing date and the relearn
gap. Due or unscheduled: fixed cadence uses its own gap; `worse` resets spacing
to the relearn gap; a stable result advances SM-2 at most once per local day
(`srLastProgressDay`); same / slightly better hold the current gap. Numbers:
`docs/scheduling-evidence.md` §6.

## 4. Next practice — derived, never stored (`nextPractice`)

| kind | when | date | stored review date |
|---|---|---|---|
| `class` | a LIVE preparation names this item (`preparationDatesByItem`: an upcoming, same-instrument, non-archive lesson) | today until its class — practised earlier today included ("still available this session"), never "back tomorrow" for having been played | reported as kept, never overwritten |
| `working` | Working intent | `effectiveReturnDate`: the earlier of the stored date and `WORKING_MAX_GAP_DAYS` (**3**) after the last practice | reported as kept when later |
| `retention` | Keep fresh with a date | the stored date | — |

Ranking reads the same derivation: the `overdue` term uses
`effectiveReturnDate`, and the class term is `lessonUrgencyScore` from the
same live preparation. A passed, removed, retargeted, unassigned,
other-instrument or archive-origin lesson contributes nothing; a question
contributes nothing.

## 5. One candidate pool (`candidatePool`)

Today's cards, a plan's build, regeneration and swaps all draw from it:
anything practised today — a routine's unassessed block included — steps
aside while anything else is eligible, EXCEPT live class work
(`classRepeats`: a preparation for an upcoming class), which stays available
in every session until its class and says so ("Practised earlier today —
class work stays…"). With nothing else eligible the pool repeats today's work
and every reason says so; it never claims that while fresh work or class
repeats are waiting.

**Reserved class work (Plan only).** `requiredClassWork` names the items
explicitly prepared for the NEAREST upcoming non-archive class on the session
instrument (every class tied on that date); non-resting ones are seated by
`buildSessionPlan` before the anchor, warm-up, middle picks, cool-down,
diversity and the study turn, each at its floor (10 for a whole work, 2
otherwise), counting toward the segment target but never removed by it, and
protected from the allocator's seating cuts. A later class keeps only its
bounded urgency. When the floors do not fit, the useful subset is taken in
ranking order (each item whose floor still fits), the plan holds class work
only, the rest are named (`classOmitted`), and nothing starts without a
choice made against that exact coverage (`planClassCoverage`,
`planStartRefusal`): "Start without N class items". Nothing fits → nothing to
start, with the minimum ("Use N min", or "more than one plan holds" past 120).
A manual remove or swap is an override the coverage shows, never repaired.
Resting commitments are listed as resting, never seated. Today shows a small
ranked suggestion from the same pool, never every commitment.
A piece and its own part are one intended work (`sameWork`): one card or
segment, unless the other has its own due review — a swap included, judged
against the segments that stay. Urgency outranks variety:
diversity and the theory turn act only in a plan's middle picks.

## 6. Theory / listening study

An ordinary practice item with strand `reading_theory`, created through the
existing kind-first Add practice item ("Theory / listening study"). It is never
a work (`isWork`), so it never reaches My repertoire or a whole work's
10-minute floor, whatever its title or dastgāh says. A study item not practised
for `THEORY_TURN_GAP_DAYS` (**4**) local days gains `THEORY_TURN_POINTS`
(**3**) in a plan's MIDDLE picks only — never the anchor, and never a warm-up
or cool-down (study is not playing) — so it gets a turn once the urgent work is
seated and there is room.
Item pages offer optional, dismissible study prompts (stable ids, Farsi wording,
questions not facts) that only pre-fill Add practice item.

## 7. Plan and Routine controls — one policy

Selected time is CAPACITY. Removing, skipping or moving on never lengthens
another entry by itself; freed time stays visibly unused until the owner
deliberately reallocates. Before Start, that can be an explicit preview edit
(`reuseFreedMinutes` / `reuseFreedRoutineMinutes`, offered by `FreedTime`):
"Spread over the rest" or "Give to one…" — the Plan's to work then reviews,
each up to its ceiling (25; a warm-up its share, a cool-down its split + 1,
and spread never to either), the Routine's in its authored proportions
(`fitRoutineToMinutes`) or all to one entry. Only freed minutes are spent,
once; a prior unplanned remainder stays unplanned; identity and order never
change; nothing regenerates; the saved routine is untouched; a recipient that
cannot take a minute is never offered. Regenerate / a new length / a new
routine length replace the preview. While RUNNING nothing reallocates.

| state | Plan | Routine | records |
|---|---|---|---|
| before start: remove an entry | `removePlanSegment` — others keep minutes; summary says unused | `removeFromPreview` — the run starts without it; the saved routine is untouched | nothing |
| before start: reuse freed time | `reuseFreedMinutes` (spread / one entry) | `reuseFreedRoutineMinutes` (spread / one entry) | nothing |
| before start: reorder | Move earlier / Move later (`movePlanSegment`) — the whole segment moves | (order is the routine's own) | nothing |
| before start: reallocate | Regenerate / new length → `buildSessionPlan` | "Run it for a different length" → `fitRoutineToMinutes` | nothing |
| running: a later entry | Skip (`skipPlanSegment(run, i)`) | Remove (`removePendingSegment`) | nothing |
| running: current, skip | "Skip this one — save nothing" (block discarded, segment skipped) | Skip (`skipSegmentUnpractised`) — even after time passed | nothing for THAT occurrence |
| running: current, keep partial | Finish → Close → Save (result or "Save without a result"), then the plan advances | Move on (`skipCurrentSegment`) — the elapsed time is kept | the real minutes |
| finish / end | already-saved blocks stay | Finish & save writes one `not_logged`, `focused` block per practised bound item | real minutes only |

The one product difference: a Plan segment is an independently closed block
with its own result and scheduling decision; a Routine is one continuous clock
whose blocks are unassessed (optional capture after, never a retention
judgement). Overtime is recorded as practice and never charged to another
target. An earlier real occurrence of a repeated routine item survives skipping
a later one. A legacy run (no `skipped` flags) keeps its old skip credit.

Time figures, each separate: Plan `planRunTime` → available / planned /
remaining / unused / recorded (a done segment occupies what it actually took,
up to its target, so finishing early frees the rest as unused); Routine
`routineRunTime` → planned / remaining /
unused (seconds), recorded = `aggregateItemMinutes`.

## 8. Notes without a Done dependency

`DurableNotes` (items and lessons alike): every keystroke is held on the device
(`notesDrafts.ts`, localStorage, synchronous — the outstanding window before a
durable copy exists is zero for the local copy and `AUTOSAVE_QUIET_MS` (**800
ms**) plus the IndexedDB write for the canonical one). Leaving — route change,
Finish, a routine boundary, another owner, unmount — writes the draft to the
record it was typed for; collapsing is a Done (written, then closed once it
lands; a failure keeps it open). "Saved." waits for IndexedDB. The store's
`saveNotes(owner, text, base)` decides every write against what is stored NOW:
same text → nothing; stored text unchanged since `base` → replaced; stored text
changed underneath (sync, import, restore, another editor) → BOTH kept, stored
first, then this text under `KEPT_DRAFT_HEADING`; record gone → nothing written,
draft kept on the device. After a reload, held drafts replay through the same
decision before the app opens. Item and lesson ids never share a draft. When a
write kept both texts, the device copy becomes that kept-both text,
so a retry or a reload never replays the old draft onto it
a second time. The copy always holds the latest words typed. Its base has ONE
owner for every editor lifetime, the replay and every action: as each
whole-state persist lands, `notesLanded` (`notesDrafts.ts`, fed by the store's
storage adapter) re-bases the copy on the landed text when the copy accounts
for it — text this device's `saveNotes` wrote, the stored text it kept
beside its own, or the text an editor showed once words are typed in it
(landed already or still landing) — and never on a replacement nobody typed
over (a pull, an import), which a replay must still keep beside it. Opening an
editor alone accounts for nothing. The copy is dropped only when the latest
issued write has landed holding its words. A remount, a replay acknowledged
under a live editor, a Pause or link persisting refused words, or typing in an
editor opened on a replacement therefore replay the newest words exactly once.

## 9. Data and compatibility

Schema **18** keeps v17 data intact and records the chosen class on new references. Earlier practice history retains its original meaning: legacy blocks keep no scope,
items derive their intention, long legacy dates stay exactly as stored (made
reachable by §4, never rewritten on hydration). `validateDB` refuses an
unknown `scope` or `returnIntent`; hydration (`migrate` AND `merge`) refuses an
unreadable `activeRoutine`/`activePlan` shape before anything is installed. A
v16 build refuses a v17 file (`SchemaTooNewError`): update both devices, then
sync as usual.

## 10. Consumer inventory

| consumer | reads | checked by |
|---|---|---|
| `closeSession` | `decideReview` via `computeReviewOutcome` (scope, intent) | ac-8, ac-9 |
| CloseBlock line / "Why this date?" | `planNextReview` + `nextPractice`, same inputs | ac-11 |
| ItemDetail Next practice, Comes back as | `nextPractice`, `setReturnIntent` | ac-9, ac-11 |
| Today cards | `recommend` → `candidatePool` (class repeats), `sameWork`, `effectiveReturnDate` | ac-10; 2026-10-28 ac-2 |
| Plan build / regenerate / swap | `buildSessionPlan` / `swapSegment` → `candidatePool`, `requiredClassWork`, theory turn | ac-10, ac-12; 2026-10-28 ac-2, ac-3 |
| Plan preview / run controls | `removePlanSegment`, `movePlanSegment`, `skipPlanSegment`, `planRunTime` | ac-2, ac-4, ac-5 |
| Routine preview / run controls | `fitRoutineToMinutes`, `skipCurrentSegment`, `skipSegmentUnpractised`, `removePendingSegment` | ac-1, ac-2, ac-3 |
| Item and lesson notes | `DurableNotes`, `saveNotes`, `notesDrafts` | ac-6, ac-7 |
| Every inbound door | `validateDB` (+ `validateUnfinishedRun` at hydration) | ac-13, ac-14 |
| Insights, teacher report, history | results unchanged; history shows scope | checked clean: no reader treats scope as a result |
| RoutineEdit | keeps a bound segment with no label | ac-1 |

## 11. Proof route and its limits

```
npx vitest run tests/practice-session-families.test.ts tests/practice-session.browser.test.ts tests/practice-session-inbound.browser.test.ts tests/ci-browser-setup.test.ts
```

Each acceptance check is ONE named test. Domain and store families run in
Node (the store with its IndexedDB adapter stubbed, as `blocks.test.ts` does);
journeys drive Chromium and WebKit through `tests/practiceBrowser.ts`.
Expected dates and minutes are literals. Limits: no proof of a process kill
before any storage acknowledges; native iPhone keyboard, sound and wake are
the owner's device check (ac-17); whether the model makes sense in real Setar
practice is the owner's walkthrough (ac-18).

### The reported "only the first item is logged" routine

Reproduced through the real editor: a segment bound to an item with no label
of its own was DROPPED by RoutineEdit's save (`cleanSegments` filtered on the
label alone), so the saved routine had one segment and only the first item was
ever practised or logged. Fixed at that choke point: a bound segment is kept
and shows its item's title. Checked clean: the run's aggregation, Finish before
capture, capture omitted, reload after finish, and history (which never
filtered `not_logged`).

## 12. Live practice — family proof map (2026-10-28, issue #58)

One session model: freed preview time is an explicit choice, the next class's
work is reserved in every Plan, optional routine feedback clears honestly, a
question can be asked without stopping, and an opt-in metronome shares the
one practice sound. Fixtures are fixed LOCAL clocks (2026-10-28 08:00 and
19:00; next class 2026-10-30) and every expected minute, id, date and record
is a literal in `tests/fixtures/live-practice-expectations.json`, worked out
by hand from the rules above.

| family (named test) | invariants | consumers swept |
|---|---|---|
| ac-1 `preview time choices preserve identity order capacity and unused remainders` | kept + freed = previewed; only freed time is spent, once; identity, role, reason, floor and order unchanged; ceilings (25, warm-up share, cool-down split + 1; spread never to an optional role); prior remainder stays; saved routine untouched; Start = preview; running Skip / Move on / early Finish keep their accounting | SessionPlan preview, `startPlan`, `planRunTime`; RoutineRunner preview (content, fitted length, short on time, every start door via `startRoutineRun`), `routineRunTime`, `aggregateItemMinutes` |
| ac-2 `next class work survives morning practice in every evening plan` | required = nearest class's non-resting preparations; seated in every build / regeneration / length change (12–120) whatever exposure or same-day practice, once each; class reasons honest, never "nothing else eligible"; stored dates and spacing untouched; counterexamples: uncommitted morning item, later / passed / archive / unassigned / question-only / other-instrument / resting | `candidatePool` → Today (`recommend`), build, swap; `nextPractice` → ItemDetail, CloseBlock; `planSegmentReason`, summary |
| ac-3 `class plan capacity exceptions name omissions before any partial start` | floors 10 / 2; 20 → both works, 15 → one + named omission + minimum 20, 5 → nothing to start (needs 10); parts past the old segment count; parent + child both seated when both prepared, uncommitted relatives only with their own due review, siblings distinct; > 120 → partial, no impossible increase; tied classes; remove / swap → `edited` omission; a choice is bound to budget + subset + omissions + revision + day | SessionPlan coverage card, swap (a required item's floor applies even to the only row), Start ("Start without…"), `planStartRefusal` (a required item under its floor is `short`: never seated, never startable), store `startPlan` (installs only after the live recheck), store `beginPlanSegment` → `planSegmentStartable` (each segment's Start rechecks the LIVE required set and the item's floor as it is now: a required item grown into a whole work is refused `short`, unskipped, said on the PlanRunner row) |
| ac-4 `routine feedback can be cleared without changing practice or retention` | Clear → `not_logged`, observation kept; `lastResult` = newest remaining assessment, absent when none, a newer one left alone; idempotent in memory, yet every Save / Try again writes again so a failed write is made durable; foreign / deleted block refuses all; minutes, scope, reviews, dates, spacing, status unchanged | RoutineCapture, `captureRoutineResults`, history (`recentResults`), Insights (`generateInsights`), report (`buildReportData`) |
| ac-5 `live teacher questions retain capture ownership while practice continues` | words in `useLiveQuestion` (memory only) through ONE lifecycle: 800 ms quiet autosave, Done (closes once the latest write is acknowledged, writing a refused one again), Try again (always writes; with the field empty it writes the words the question holds), a class chosen after the question exists (a write with its own acknowledgement, even with the field empty), flush on leaving; owner frozen at open (`openQuestionCapture`), revalidated before the first write (`captureTargetProblem`, words kept on refusal); ONE question per capture — later writes update that id, a removed one is never recreated; blank never writes; only the latest attempt sets the status and every answered attempt settles; Saved = IndexedDB acknowledged the question's current revision — the entry object the latest attempt wrote is still the agenda's (`liveQuestionAcknowledged`, by identity, never by value), so any change elsewhere (retarget, class or item deletion or move), even one restoring the written values, is unconfirmed until the capture's own write lands, and Done writes it first; a blank field whose question was removed elsewhere closes with no write, never recreated; boundaries, Skip / Move on, the automatic end and background catch-up keep the field; clock, notes draft, markers, preparations and ranking untouched | ActiveBlock (ordinary, Plan), RoutineRunner (bound, unbound, boundary, Routine complete), CloseBlock (the live field beside its own independent question), Today (unsaved words only; any recovery screen, once it shows a capture, keeps it through its own acknowledged autosave or retry until Done), ItemDetail agenda, TeacherReport (by lesson id) |
| ac-6 `metronome scheduling and cue priority survive sound lifecycle changes` | beats on the audio clock (`LOOKAHEAD_SECONDS`), one scheduler, tempo 40–240 from the next unplaced beat, late timer skips to the grid; stop cancels placed beats; context replacement, lost readiness, hidden, paused, left → stopped, never restarted; resume denied / rejected / never settled or landing late → no beat; cue ducks the beat for `CUE.totalSeconds`, a Start or restart inside the window still yields (per-tick routed level); claims once | `practiceCue` (`onContextReplaced`, `onPracticeCue`, `onSoundState`), `metronome.ts`, store start / resume doors |
| ac-7 `live practice tools preserve clocks notes records and mobile controls` | the same, through real screens in Chromium and WebKit: tempo / level controls, question across a boundary and keyboard dismissal, notes durable, ring + cue at the target, freed-time cancel / spread then Start = preview, no extra blocks after a finished run and a reload | ActiveBlock, SessionPlan, RoutineRunner, Settings' test sound (unchanged), conformance sweep (`/active`, running routine) |

Expected question records in the ac-5 journey are literal per capture — its
final text, item and lesson id (or none) — and one id per capture across every
autosave, retry and reload; the support test `a live question writes one agenda
question whose every answered write settles` drives the same lifecycle against
storage it answers by hand. The shared `useAcknowledgedSaves` settles an
answered write whose re-issue declines; its callers were checked: MusicTerms,
Materials, ItemForm and SetarSetupReview (a declining re-issue now settles),
StageDetail and ArchiveRefresh (constant draft, unreachable), RoutineCapture
(no live draft). Lessons, ClassQuestions, ItemAgenda, LessonAgenda and the
report read agenda entries by lesson id and are unchanged.

Checked clean, unchanged: `SchedulingExplanation` (its class sentence already
holds), Insights and the teacher report (read results, never `not_logged` as
one), `closeSession`'s question (a separate entry), StartBlock (no allocation
list), sync / backup / migrations (no new persisted field: tempo and level are
module memory, the preview and coverage are component state).

Route:

```
npx vitest run tests/live-practice-families.test.ts tests/live-practice.browser.test.ts tests/practice-cues.browser.test.ts tests/practice-session-families.test.ts tests/practice-session.browser.test.ts
```

Limits: the audio port records what is scheduled, not what a speaker plays;
a mobile keyboard is approximated by focus and blur; changes underneath an
open question field that only sync could make (a deleted class or item) are
proved on `captureTargetProblem`, while midnight passing under it, a
question removed from the item's agenda and its class deleted after it was
written (detached, never reattached) are proved through the real screen.
Delayed and refused writes are injected by holding IndexedDB transactions in
the page; a write the device never acknowledged before the browser is killed
is not claimed durable — no second store exists to imply it. Real audibility beside the Setar, BPM comfort and
keyboard return are the owner's walkthrough (ac-8).

## 13. Shaping a session as you play — family proof map (2026-11-29, issue #64)

The lane's acceptance families and their one question each. Expected minutes,
seconds, keys and records are literals worked out by hand (ac-1 in
`tests/fixtures/live-practice-expectations.json`, the rest inline).

| family (named test) | owns | invariants | consumers swept |
|---|---|---|---|
| ac-1 `preview time choices preserve identity order capacity and unused remainders` | preview allocation | a NAMED grant gives ALL freed time to that row, any role (60′ 25/20/15: both removals to the 25′ row → 60, 0 unused); spread / regenerate keep the 25′ ceiling and the warm-up/cool-down shares; cancel, repeat, order, identity, prior remainder unchanged; a grant moves no class-coverage key | `reuseFreedMinutes`, `freedRoom` (spread only), SessionPlan Give to one (every row offered), FreedTime focus; routine preview unchanged (companion cases) |
| ac-2 `session plan reordering preserves segment identity allocation and execution order` | plan execution, attribution, elapsed | only Begin tags a block (`PlanBlockOrigin`: run `startedAt` + row key); `ownedPlanSegment` is the one owner test for close, skip-unsaved, discard, Begin-again (resume), skip (refused for the open row) and reorder (the open row never moves or is passed); controls name rows by key (`planSegmentIndex`); spent = Σ measured `elapsedSeconds` + the live owned block, remaining = open row's rest + pending targets (2′ done, 3′ of 5′, 4′ pending → 5 / 6; 7′ of 5′ → 9 / 4); edited minutes, off-plan blocks and an ended run's block never count; an older untagged run keys its rows once (`withPlanKeys`), credits nothing, labels its total partial | `beginPlanSegment`, `closeSession`, `cancelSession`, `skipPlanBlockUnsaved`, `skipPlanSegment`, `movePlanRunSegment`, `endPlan`, persist `merge` / `validateUnfinishedRun`, ActiveBlock (skip-unsaved offered only for the owned block), PlanRunner, Today (counts only) |
| ac-3 `routine controls distinguish skipped time from partial practice across run transitions` | routine order, clock, record identity | a reorder swaps the frozen authored entry AND its effective seconds (`moveRunSegment`), only rows after the clock; boundaries already passed, the clock and the time figures do not move at the move; keys (`r<i>`, `withRunKeys`) survive pause and reload; the next cue follows the new order; after the timeline ends remaining is 0 and spent stops at its end; Finish aggregates per item; routine and review rows untouched | `moveRoutineSegment`, RoutineRunner (preview `moveInPreview`, live list), `routineSessionTime`, `segmentBoundaries`, `aggregateItemMinutes` |
| ac-4 `live practice tools preserve clocks notes records and mobile controls` | rendered run controls | reorder by tap and keyboard, focus kept on the moved control or its twin (`keepMoveFocus`); one quiet `SessionTime` line in PlanRunner, ActiveBlock (owned blocks only) and RoutineRunner; Pause freezes it, Resume moves it | SessionPlan, ActiveBlock, RoutineRunner |

Session time in a routine is the run's own clock (`runElapsedSeconds`); in a
plan it is the sum of each row's measured seconds — no second ticking clock.
A row discarded or skipped after time passed keeps its seconds once with zero
recorded; `planRunTime` (planned / remaining / unused / recorded) is
unchanged and still labels recorded practice separately.

Limits: reorder is proved in Node through the real store and in both engines
through the screens; a long pause across midnight is not re-proved here (the
existing day-rollover journeys own it).

### Whole-app audit dispositions (2026-11-29)

- **Fixed at the shared cause:** the plan misattribution (`ownedPlanSegment`);
  the refused import that left records naming deleted bytes (`installSnapshot`);
  blob deletion before its record landed (item, lesson and attachment removal,
  reset and clear-all now delete after landing); stale-window writes (durable
  generation); sync reusing a blob by id (`gitBlobSha`); a Material section
  that vanished for an empty item; unnamed link inputs, a reference editor that
  cleared its input before the write landed and accepted duplicates and
  credential-bearing links; a practice-screen Material toggle with no expanded
  state; an export that could pair records with bytes from another moment and
  called an incomplete backup complete (now one storage transaction, below).
- **Dependencies:** `npm audit --omit=dev` found one production chain,
  `react-router`/`react-router-dom` 7.18.0 (GHSA-qwww-vcr4-c8h2, RSC action
  CSRF). This app mounts a static `HashRouter` with no RSC or actions, so it
  was not reachable; the compatible lock-only fix (7.18.7) was taken anyway.
  The remaining advisories are dev/build-time only and never ship.
- **Checked clean, unchanged:** More, Music terms, Routine edit, Pathway and
  Stage detail, Insights, the teacher report, Settings (apart from the export
  wording), the update banner and cold-start recovery (they route through
  `importFullBackup`, so the new install covers them).
- **Measured, not changed:** composing an item's material (`itemFiles`) on the
  39-class, 94-piece synthetic archive (`tests/fixtures/setar-archive.json`)
  with a pinned reference on every item — the path that walks every class —
  costs about 0.15 ms per composition (Node 22, this Mac), against a practice
  screen that composes one item per one-second tick. The earlier memo had no
  such measurement behind it and was removed; the reproducible measurement is
  the named test `item material composes well inside a practice tick on a
  real-size archive` (bounded by one frame, two orders of magnitude above).
  Whole-state subscription re-renders on the practice screens (one-second
  ticks) were not changed for the same reason;
  base64 memory during export and snapshot publishing (bounded by the 40 MB
  attachment ceiling; no reachable failure found).

### Rework after the sealed review (2026-11-29) — one row per family

Each family is the review's sealed slug (`.prismatica/reviews/…`, frontmatter).
"Missed" says what the previous test could not see; every counterexample is
now a step of the named test, beside a sibling the earlier test also missed.

| family | invariant, in our words | choke point | consumers fixed · checked clean | named test (companions) | the earlier test missed |
|---|---|---|---|---|---|
| snapshot-write-authority | no window may write, install or erase over work another window acknowledged; every replacement decides against what storage holds | `idb.ts`: a writer marker (`windowId:n`) stamped by every envelope write and checked, with the generation, by every checked write, install and export; no-op writes skipped; a landed write broadcast so a stale window says so at once | fixed: persist `setItem`, blob put/delete, `installSnapshot` (import, restore, recovery, pull, Keep remote), reset and clear (now `eraseAllData` → `installSnapshot`, envelope + byte clear + fence in one transaction), export · clean: notes recovery (`notesLanded`), `storageSettled` callers | ac-12 `a refused or interrupted snapshot install preserves the matching database and attachment bytes` (steps 8, 11) | staleness only AFTER a replacement; B's ordinary write of an unfinished block (no generation move) and A's ordinary save over it; reset/clear split across two transactions. Step 8 runs with the cross-window notice silenced, so only the storage boundary refuses |
| snapshot-content-and-completeness | an export, a publication and a losing archive each pair compatible bytes with one database and name what is missing | `buildFullBackupWithRev` reads the envelope and every attachment row in ONE read transaction (refused when stale); `LocalSnapshot.missing`; state-only admission checks size | fixed: Settings export, sync snapshot (push / first push / keep local refused while files are missing), pre-sync archive (`missing` recorded and shown), losing archive branch (`manifest.missing`), state-only import (size) · clean: `decodeBackupFiles` (already refuses omissions) | ac-12 (steps 7, 9, 10); ac-13 (step 4) | one window only; the exporter never saw another window's same-id install; `missing` was computed and dropped by sync |
| sync-compares-complete-snapshots | both sides' file bytes take part in the three-way decision | `snapshotKey(hash, [id, blob sha])` for local, remote (manifest, no download) and the base (the key the book recorded with the agreed copy; a book from before keys reads that agreed commit once); with no attachments it IS the records' hash | fixed: `runSync`, `resolveSyncConflict` bookkeeping; the in-sync bytes post-check folded in · clean: `attachmentEntries` (blob reuse by bytes), legacy format-1 read | ac-13 `sync and conflict archives preserve attachment content across snapshot replacement` (steps 1, 2) | only "same records, different bytes" at in-sync; a bytes-only change beside a records change on the other side was decided on records alone |
| material-write-acknowledgement | a file or reference control says "added/saved" only once THAT operation landed and keeps newer input through failure | `addAttachment` awaits its record (refusal: record taken back out); `removeAttachment` restores on refusal; `useAddFiles` (both pickers); ReferenceEditor's per-operation acknowledgement (`saveSeq`, draft read through a ref, retry only while the op stands); Lessons link entry | fixed: Attachments, ItemDetail Files, ReferenceEditor (link, class file, remove), Lessons class link · clean: ItemNotes, `useAcknowledgedSaves` (ui.tsx), RoutineRunner finish, live questions | ac-11 `an empty practice item can use a direct link or one chosen class file` | the metadata write never failed in a test; no delayed write raced a newer draft |
| session-controls-own-the-shown-occurrence | Start, move, skip, remove and focus act on the occurrence on screen | keys passed from the render: `beginPlanSegment(key)` (`stale`), `skipRoutineRun(key)` / `moveOnRoutineRun(key)`, `removeRoutineSegment(key)`; routine Start always runs the previewed list; duplicate run keys refused at hydration; `keepMoveFocus(row, dir)` by `data-move` | fixed: PlanRunner, RoutineRunner (preview + live), SessionPlan preview · clean: ActiveBlock skip-unsaved (bound by the block's own origin), plan skip/move (already by key) | ac-2, ac-3 (`routine controls distinguish skipped time from partial practice across run transitions`), ac-4 `live practice tools preserve clocks notes records and mobile controls` | reorder-only previews, a boundary crossed between render and tap, repeated titles |
| session-time-discloses-missing-evidence | elapsed time is measured or visibly partial, also when nothing was recorded | `releaseBlock` (every unsaved release of the open block); `PlanRun.unmeasured` set by `withPlanKeys` | fixed: `cancelSession`, `deleteItem`, `closeSession` with its item gone; `planSessionTime` · clean: `installDatabase` (clears plan and block together), `skipPlanBlockUnsaved` | ac-2 `session plan reordering preserves segment identity allocation and execution order` | legacy partiality looked only at done rows; deletion bypassed discard |
| review-date-provenance | one next-practice answer; a date with no recorded owner stays "not recorded" | ItemDetail `ReviewOwnership` says who, never the date | fixed: the ownership line and transfer hint · clean: `computeReviewOutcome` keep branch (leaves the source unchanged), CloseBlock preview, SchedulingExplanation | ac-7 `review ownership controls distinguish explicit transfer from ordinary item edits` (sections 1, 8, 9) | it counted dates in the stats grid only, and had no automatic-mode date without a source |
| class-file-identity-and-provenance | a chosen file keeps its class and root; a typed path claims no choice | `itemFiles`: the class holding the path ON the class date stored at choosing (a same-date tie claims none); one file per root and path | fixed: composition, Material rows, practice disclosure · clean: `classFileChoices` "already there" by path (the same NAS file) | ac-11 (older of two classes sharing a path; typed path); courseSeed companion (course vs archive root) | provenance came from the newest class holding the path |
| legacy-reference-display | a retained sign-in never prints in a new label, visible or accessible | `displayReferencePath` at composition and class-file choices | fixed: picker rows and Use names, Material rows, ReferenceEditor status · clean: Lessons' own list (pre-existing, not new) | ac-11 (button names and page text) | the item list only |
| archive-decisions-reachable-and-preserving | every musical decision is reachable, and a correction keeps the file's identity | operator `outstanding` (rosters per class), `formatAssetStem` (the scanner's inverse), Swift choices; Refresh `attentionGroups` by class | fixed: roster-only classes, unnamed demos, per-file corrections keeping role and part, Refresh copy naming Setar classes · clean: the writer's own refusal of an existing destination | ac-8 (companion `offers every class decision and keeps a corrected file's role and part`); ac-10 (Refresh lines) | the fixture had no roster-only class and no numbered part |
| operator-outcome-and-recovery | a lost Apply/Retry reply stays unknown until inspected; reopening recovers the actual state | Swift `mutating` replies, the Mac's pending-request note, operator `status` (request record, journal preview id) and `resume` (publication-only retry, which recognises an already-landed index as unchanged) | fixed: Swift apply/retry/rollback, reopen (interrupted → rollback offer, filed → finish publishing) · clean: the writer's journal and retry | ac-8 `the operator submits only the confirmed archive decision and reports its publication state` | it stopped at "unconfirmed" with the branch already holding the digest |
| operator-compatible-release | the installed launcher, the NAS release and the journal are compatible before any change | launcher handshake (`version` digests vs `release.json`) before apply/retry/resume/rollback-change; install and rollback switch app and NAS release together; one established state folder per archive | fixed: install, rollback, every mutating command, `--state` binding · native proof: rehearsed 2026‑11‑29 (docs/nas-topology.md) | ac-8; launcher companion `accepts the documented configuration and refuses a change it cannot match to its release` | install and rollback switched only the Mac app; an empty alternative state folder read as "nothing filed" |
| audit-evidence-for-performance-changes | an optimisation needs a representative measurement | the measurement above | `itemFiles` memo removed | `item material composes well inside a practice tick on a real-size archive` | no dataset or delay behind the memo |

Limits, said plainly: the writer marker makes a second window that falls
behind refuse its saves visibly (reload is the way on; typed notes survive
through their recovery copy) — it is not a merge. The operator's portable
proof uses the isolated publisher; THIS round's native rehearsal (install from
HEAD, NAS release, handshake both ways, lost reply → resume, duplicate,
rollback over the real SSH hop) was run by the builder on 2026‑11‑29 against
the disposable folder with the substitute publisher (docs/nas-topology.md). It
found two operator faults, fixed in the same commit: a duplicate request
reported the publication as recorded at apply time (still "unconfirmed") after
a resume had confirmed it — it now reports the current publication; and the
launcher's release probe (before a change, and before a rollback) conflated an
unreachable NAS with a release that does not answer as recorded — only ssh's
own failure (exit 255) now reads as unreachable.

### Second rework (2026-11-29) — what round one's tests could not see

Eleven families came back from the second sealed review. Each row names the
invariant in our words, why the round-one test passed anyway (the method that
changed), the one choke point now holding it, and every consumer fixed or
checked clean. Each counterexample is a step of the named test, beside the
sibling it was probed with; each new step was run against the previous code
and fails there.

| family | invariant | round one missed | choke point now | consumers fixed · checked clean | named test step (sibling) |
|---|---|---|---|---|---|
| sync-compares-complete-snapshots | a sync decision compares ONE local copy, the base agreed BEFORE it and the head it publishes over | it modelled separate devices only — never two windows sharing one book — and never two first pushes | `runSync`/`resolveSyncConflict`: the book is read before `buildSnapshot` and re-checked before every write (`bookGuard`); `publish` treats a snapshot at a just-initialised head as a race; a conflict carries `compared` (local key, head) and is resolved only against it | fixed: in-sync, push, first push, pull, keep local, keep remote, `githubSync.resolveConflict` (`shownConflict`) · clean: `advanceHead` (already fast-forward only), `attachmentEntries` | ac-13 steps 5 (window A over B's NEW; a stale resolution re-asks) and 6 (two first pushes) |
| snapshot-write-authority | every envelope write, the first-load migration included, is checked against what storage holds | the migration was an unchecked `kv.put`; no test ever loaded from the old localStorage store | `idbStorage.getItem`: read, absence check and migration in one transaction; another window's save is adopted, never overwritten; `removeItem` checked too | fixed: migration, `removeItem` (unreached) · clean: `setItem`, blob writes, `installSnapshot`, `readDurableCopy`; `savePreSyncArchive` only follows a `readDurableCopy` that asserted currency | ac-12 step 15 (a real second connection's write queued between the empty read and the migration) |
| snapshot-content-and-completeness | bytes are a record's file only at its recorded size; an incomplete copy is never called complete, in sync or restorable | size was checked at the state-only door only; `missing` never reached the in-sync branch; Settings offered Restore whatever the archive lacked | `decodeBackupFiles` (size), `buildFullBackupWithRev` (held = recorded size), `runSync` in-sync (`incomplete`), Settings archive line | fixed: full import/pull/Keep remote/restore/recovery (one decoder), export, sync snapshot, in-sync, pre-sync archive line · clean: state-only admission (already sized), losing archive manifest | ac-12 steps 12–14; ac-13 step 4 (two copies lacking one file) |
| material-write-acknowledgement | a pending file, link or removal belongs to the owner and operation it was made for, and says so only when THAT write landed | no test changed the shown owner between failure and Try again, deleted an owner mid-write, or failed a class-link removal | `useAddFiles` (pending and note carry their owner), `addAttachmentMeta` (refuses a gone owner), `addItemReference` → reference id, ReferenceEditor ops by item + reference id, Lessons removal acknowledgement; LessonDetail and ReferenceEditor keyed by owner | fixed: both file pickers, item links and class files, lesson link removal · clean: LessonRecordings add (already acknowledged), ItemNotes, `useAcknowledgedSaves` | ac-11 (retry after moving to another item on the same screen; owner deleted while its bytes are written; refused class-link removal) |
| class-file-identity-and-provenance | a chosen file keeps the class it was chosen from, across later class changes | identity was (path, date): two classes of one date, or the chosen one deleted, made it claim none or another | the reference records `lessonId` (now protected by schema v18; v17 links keep their existing fields); `itemFiles` shows that class only while it holds the path | fixed: composition, Material rows, practice disclosure, `consolidateLesson` (a Combine rebinds the chosen class to the survivor) · clean: typed links (record no class) | ac-11 (two classes of one date; Class 40 deleted — Class 39 never shown); companion `setar duplicate lesson repair…` (the record follows a Combine) |
| legacy-reference-display | no shown or spoken label prints a link's sign-in | `displayReferencePath` handled a whole-URL string only; the Lessons row printed titles raw | `displayReferencePath` strips userinfo from every link inside any text | fixed: picker rows and Use names, Material rows, ReferenceEditor rows and Remove names, Lessons rows and Remove names · clean: archive/course titles (generated from filenames), attachments (file names) | ac-11 (a descriptive title + link in the picker, item and lesson rows) |
| review-date-provenance | every close explanation keeps unknown ownership unknown | ownership was asserted on the item page only; `decideReview`'s keep reasons said "Your own date" for any protected date | `reviewDateOwner` (scheduling.ts), shared by `decideReview`'s reasons and `nextPractice`'s kept note | fixed: Working keep, Keep-fresh-whole keep (and fixed cadence now says so) · clean: CloseBlock override text ("The date you chose." only for a typed date), SchedulingExplanation | ac-7 section 10 (both close summaries, then reopen) |
| session-controls-own-the-shown-occurrence | a block owns a plan row only when it is that occurrence; focus never falls to nothing | ownership matched run + key only; the reload step used `setState`, never the hydration door; no test gave all freed time by keyboard | `ownedPlanSegment(run, active)` also requires the row's item; `hydratePlanRun` (called by `merge`) drops a tag beside keys minted at hydration; `FreedTime` returns focus to the total it changed | fixed: close, skip-unsaved, discard, reorder, ActiveBlock, PlanRunner, Today counts, both previews · clean: routine keys (controls take keys from the render) | ac-2 (reopen through `persist.rehydrate`: a tag naming another item's row; a legacy run keyed at hydration); ac-4 (keyboard Give to one in the plan, Give in the routine preview) |
| session-time-discloses-missing-evidence | a completion screen says clock time, records and missing evidence apart | Routine complete re-derived minutes from the last render's segments; the plan's "nothing practised" read only done rows | Routine complete renders the blocks `finishRoutine(at)` saved and the run's clock at that same instant; PlanRunner's copy keys on recorded / spent / partial | fixed: both completion screens · clean: header lines (`planRunTime`, `SessionTime`) | ac-4 (a tap across an unshown boundary saves and shows two items; a binding deleted mid-run shows nothing recorded beside its clock time) |
| archive-decisions-reachable-and-preserving | each next question is asked against the archive as it is after the last answer | Finder walked one list fetched before any change | the Mac app reads `outstanding` again after every change; a question left for now stays left that visit | fixed: Swift loop · clean: the writer's own refusal of an already-registered piece | ac-8 companion (one new name in two classes: after registering it in one, the other asks a roster question) |
| operator-outcome-and-recovery | a request's outcome is its own journal's; a reply that never came is inspected, never overwritten | the operator re-parsed the journal itself (legacy `published` read pending) and answered duplicates and resumes from whichever journal was current; Swift cleared its note on any refusal and carried on | `normalizeJournal`/`recordedJournal` (the writer's one reading); each request records its `journalId`, its publication live while current, settled when replaced, else `superseded`; resume retries only its own; Swift clears a note only on an answer about that request, sends nothing while one is unanswered, stops on unknown | fixed: `applyDecision`, `requestStatus`, `resumeRequest`, `status`, Swift resume/apply · clean: retry and rollback (unchanged, journal-bound) | ac-8 (repeat confirmed A while B pending; resume A retries nothing; an older `published` journal) |
| operator-compatible-release | no change is filed unless its publisher is usable for this release and its journal folder is this archive's | the installer allowed no publisher, and a release folder holds no runner; the new-state override never looked inside the folder | `publisherReady` before apply/retry/resume/rollback and as `preflight` at install (sudo's non-executing policy query, or the named paths); install and every change require `PC_REMOTE_PUBLISH`; the override binds only a folder with no journal or requests; the operator runs by real path | fixed: launcher install and changes, operator CLI, `establishState` · clean: `version` handshake | ac-8 (missing publisher path; a four-module release with none); launcher companion (no `PC_REMOTE_PUBLISH`); companion (override over another archive's journal) |

Native evidence for the operator rows is the builder's rehearsal of this round
(docs/nas-topology.md), over the real SSH hop with the substitute publisher.
Limits: the Swift loop's choices are driven by modal dialogs, so its re-read,
its status gate before every question round and its one-change-at-a-time rule
are proved natively (pending note kept on a refused handshake, then resumed to
"Published"; "A change is waiting to be published" before any question; the
first question after a fresh install), not by a portable test.

Siblings found while closing these families, fixed in the same round: a book
compared whole made another window's in-sync run (time only) read as a move
(now only the agreed key and commit, and a move reruns); a request could
settle an unconfirmed state and a resume could then publish a later hand-made
change (now final states only, and resume only on its own journal); the
operator compared paths, so a symlinked release folder exited silently (now
by real path); and install lost the NAS's own refusal text.

### Sound (ac-15), bounded investigation

Reviewed `practiceCue.ts`, `metronome.ts`, SoundNote, hide/resume and Test →
Start: Test readies a fresh shared context, `onContextReplaced` stops
outstanding beats, the metronome reuses a running context and starts only
from a tap. No demonstrated cause of long-idle silence and no misleading
recovery action was found, so nothing changed; `metronome scheduling and cue
priority survive sound lifecycle changes` remains the portable baseline. A
simulated clock cannot establish physical audibility after a long idle — that
stays the owner's optional observation (ac-16).

**Intermittent failure, 2026‑11‑29.** A full Check at `e68dfcd` failed once in
`practice cues preserve wall clock boundaries and every recorded minute`
("expected 1 to be +0"); that commit and its successor touched no cue, clock or
session code, the test passed three isolated runs, and the next full Check (at
`a1737d2`) passed. The page clock is installed running, so the likeliest cause
is real time under full-suite load carrying the 598 s fast-forward past the
600 s target before the "no cue yet" read; the post-reload zero is the other
reading the message fits. No regression is shown, so the test is unchanged; a
recurrence is to be diagnosed from vitest's failure location, not re-run.

### Owner walkthrough (ac-16) — about ten minutes

On the phone or the Mac, with any Setar data:

1. Today → **Plan**, 60 min. Remove two rows; **Give to one…** and give each
   release to the same row. The plan shows 60 planned, nothing unused.
2. **Start plan**, Start the first row. The quiet line under the timer reads
   "N min spent · M min left". Pause.
3. Back to the plan: move an upcoming row with ↑/↓ (the open row stays put).
   Reload the page; the order and the clock are as you left them. Resume,
   Finish, choose a result, **Save block** — two taps on the close screen.
4. On an item with no material: **Material → Choose a class file**, pick a
   class and **Use** one file. It shows where it came from; nothing else moved.
5. On the Mac, open **Setar classes** (Applications / Spotlight). macOS may
   first ask to let it find devices on local networks — choose **Allow** (it
   reaches the NAS that way; each update asks once). It is pointed at a staged
   copy, so its question and choices are safe to try: recognise the question,
   pick an answer, see the preview and the roster, Cancel or Confirm.

Optional: after a long idle, Test the sound and start the beat — an
observation only, never a pass condition.

### Rework after the 30 November rejection

The preceding tables describe earlier patches. This table records what their tests missed and where the new evidence lives. AC numbers refer to the named tests in the current contract.

| Family | Gap in the previous proof | Repair and contrasting case |
| --- | --- | --- |
| Sync comparison | The remote moved before a decision, never during archival or after publication. | AC13 moves the remote during automatic pull and Keep GitHub, and advances the book during push and Keep this device. Pull, publication and bookkeeping recheck the same comparison. The GitHub browser fixture advances main only when its ref changes. |
| Snapshot write authority | Both tabs ran the new writer. First load used a valid legacy envelope. | AC12 checks migration races and malformed localStorage. The inbound journey opens the shipped v17 writer beside v18 on one origin. Envelope and file writes from the older adapter refuse. Its file clear leaves the upgraded bytes intact. Archive-slot writes check the durable revision and writer in their transaction. |
| Attachment identity and restore | Equal sizes were accepted across owners. Missing-file warnings depended on newer archive metadata. | AC12 substitutes another owner's same-size record and opens an older incomplete slot. Import checks the local attachment record. Settings checks the archived data and file inventory before offering restore. |
| Operator recovery | A request was inspected after a network failure, but an older confirmation could still act on the next journal. | AC8 tries stale recovery and duplicate request IDs with different previews. The native app records its destination and request before Apply. The writer compares the recovery token under its lock. |
| Operator release | Existence checks missed bare commands and directories. App and settings switched separately. | AC8 exercises missing and non-runnable publishers and restricted resume input. Installation checks private state and publisher, then swaps a bundle carrying its own release binding. Native evidence is in the NAS runbook. |
| Archive decisions | Re-reading after a group still offered its second correction on the first preview. Registration always offered a roster choice. | Finder confirms one file per visit to the outstanding list, checks publication again, and offers a taught-in-class choice at registration only for an unnamed demonstration. AC8 exercises separate registrations, corrections and publication recovery. |
| Material acknowledgement | Matching field values missed a changed kind or newly selected class. The original class could disappear. | AC11 holds a write while changing a class or just a kind. Item and lesson editors bind successful writes to their draft. The lesson reconciliation test sends a late add to a class removed by Combine and checks the revision. |
| Class file identity | The picker looked only at pins. Combine had coverage, a published rename did not. | The material composition test checks an automatically supplied correction at the chooser and store boundary. The rename-consumers test follows a chosen pin while retaining an identical typed path and a pin from another class. |
| Legacy reference display | The earlier fixture used a password without spaces and skipped the Refresh details. | AC11 reads a descriptive button name containing a legacy URL. The archive metadata journey opens Technical details without a media base, checks the displayed address and reads the original back from storage. |
| Review date provenance | The prior test tried an automatic-mode unknown date and never explicitly re-entered the suggested date. | AC7 checks the retained date in fixed and manual modes, and distinguishes a type change from explicitly entering the same date before saving and reopening. |
| Durable completion | Successful writes covered both clocks, but the refusal case had recorded routine blocks. | AC4 refuses the final write of a zero-block routine and a plan close. Both retain a retry. Plan credit and routine completion wait for acknowledgement. |
| Flow truth | The previous report described implementation while three owner-visible claims were stale. | The Session Plan, Log a class and Sync proposals amend the affected steps. AC1/2/4, AC9/11 and AC12/13 exercise those claims respectively. Canonical adoption belongs to the owner. |

Schema v18 stores the class selected for a reference. V17 data upgrades without inferring provenance. The inbound journey also restores a retained v17 backup in the shipped v17 client and verifies that client refuses a v18 export. Mandatory instructions remain in the root AGENTS.md. The agent-context tests check the baseline prohibitions, file references and 32 KiB reading budget.

The Check also exposed a distinction in the class-file family. Choosing a class file already supplied by the archive is refused. A separately authored manual link to that path remains editable and removable without suppressing the archive file. The existing named archive deletions test now exercises both operations on the same score. The live teacher-question companion verifies that the editor keeps its words during “Finishing routine” and that “Routine complete” follows the storage acknowledgement.


### Rework of the three findings sealed on 30 November

| Family | What the last test missed | Shared boundary and recovery proof |
| --- | --- | --- |
| `sync-retry-is-bounded` | The engine test stopped at one moved outcome. It never waited for Settings to finish. | “sync stops on a failed save, bounds moving copies and honours the next request” injects a real IndexedDB quota failure. Sync makes zero GitHub calls and export recovers the durable copy. After a successful edit, the test counts remote head reads for persistent movement, a settled retry and a new online request during the last comparison. |
| `rollback-route-after-storage-upgrade` | AC14 restored the backup before upgrading the origin. | “session model inbound doors preserve live practice and fail before replacing data” cold-loads the previous build on the upgraded origin, then restores the pre-upgrade export on that Mac in a fresh profile. It compares all restored records and file bytes and reads back the original upgraded profile. |
| `operator-compatible-release` | AC8 proved request recovery through a healthy release. The earlier native rehearsal switched releases with no pending receipt. Its procedure was then committed with no recorded run, and no test ran the shell's pending-note gates. | AC8 checks the four-module handshake and reads the same request through a restored release. “a pending recovery note survives every refused release switch before any connection” runs the shell's lock, destination, release-record and rollback gates in the Mac Check (skipped on ubuntu CI). The 30 November native run in `docs/nas-topology.md` records what was observed over SSH. It also found two ways a pair that was never the prior one could end up at the newest kept path `rollback` chooses: a failed install swap, and a rollback's own swap. Both are fixed and the fixes observed. |

### Rework of the `operator-compatible-release` finding sealed on 30 November (19:45)

**Invariant.** A release rollback restores the pair that the live app replaced, or nothing. The live app's own record names that pair. `install` writes the record into the candidate before the one atomic swap, so the swap commits the record with the app. No later step can corrupt it. Bundle names, their times, the clock and NAS digests that match are never evidence.

**What 7902aa0 and its test missed.** That fix kept choosing by the newest `(kept …)` name. It made correctness depend on two best-effort relabels after a swap, so an interruption or a failed relabel undid it. It was proved only by one happy-path native sequence, with no named test.

**Consumers.**

- `install`, fixed: it writes the record before staging.
- `rollback`, fixed: it reads only the live app's record, and the glob and sort are gone.
- The `(not installed …)` and `(rolled back …)` relabels are now labels only.
- Checked clean: the Swift `--switch-app`, which is the swap itself, and Swift line 266, a human instruction. Also the pending-note gate, which still refuses first, and the older-launcher `PC_REMOTE_DIR` branch, which is unchanged.

**Proof.** The named test “a release rollback restores only the pair the live app replaced” runs in the Mac Check and is skipped on ubuntu CI. It drives the real `install` and `rollback` with the real compiled swap in a temporary home. A local stand-in NAS runs each release's real four modules, so every release answers `version` identically. The test covers:

- a clock set back a year;
- a never-installed candidate under the newest kept name;
- a relabel undone after a rollback;
- an older-launcher predecessor;
- a live app with no record beside kept apps the NAS would accept;
- a record naming another release, a path, a gone bundle or a foreign bundle, each refused with nothing changed.

Run against the 7902aa0 launcher, it fails at the first rollback, which activates the never-installed candidate. The native run over SSH is in `docs/nas-topology.md`.

### Rework of `operator-compatible-release` sealed on 30 November (22:08)

Rollback must restore the immediately preceding Mac bundle and its NAS release,
or leave the live bundle, kept bundle and shared configuration untouched.

`8b0c6a1` bound the correct kept slot and NAS directory. The named test extended
in `e0e1384` covered a mismatched directory and a successful config-dependent
rollback. It left the kept Mac payload intact and exercised the config rewrite
only when the rename succeeded. The extended test failed against that launcher
when a changed kept launcher was successfully installed with the original NAS
folder and module digests still in place.

- `install` records the eligible predecessor's Mac fingerprint in the same
  record that the atomic swap already carried. `rollback` verifies it after the
  NAS checks and refuses linked and self-referential slots. Old two-line
  records cannot prove the Mac payload, so rollback refuses them.
- The config-dependent branch can use an already matching shared setting.
  Both paths through rollback leave the config file untouched. The named test
  observes a mismatch refusal, then a real immutable-bundle swap failure with
  the correct setting. It compares the live and kept trees and config bytes
  after each attempt and verifies the legacy launcher reads its release after
  the successful swap.
- The NAS handshake is a separate check. The named test changes a module in
  the exact recorded release folder while leaving the Mac bundle intact, and
  observes a refusal with both Mac trees and config unchanged.
- The compiled `--switch-app` still owns the single atomic rename. Pending
  note gates, shelf relabels and the distinct archive `rollback-change`
  operation keep their existing evidence. The current package's `rollback`
  is the supported entry after restoring a pre-record app. The new native
  evidence in `docs/nas-topology.md` runs it beside a NAS-valid decoy.

The Mac Check runs “a release rollback restores only the pair the live app
replaced” in `tests/setar-operator.test.ts`. Its local transport substitute
runs the real four NAS modules. AC8's named archive-decision test still covers
the maintenance writer and publication recovery. The native run covers the
actual Mac bundle and host-verified SSH connection.
