# How the scheduler decides — the numbers, written down

Every figure below is a real constant in the code, named so you can find it,
and every example is the actual output of the functions named. Nothing here is
an "optimal" claim: these are sane, bounded defaults, chosen so a reviewer can
calculate any answer by hand and disagree with a specific number rather than
with a black box.

Sources: `src/domain/scoring.ts`, `src/domain/plan.ts`, `src/domain/scheduling.ts`,
`src/domain/lessonAgenda.ts`, `src/domain/practiceSessionModel.ts`. The session
model these numbers serve (scope, return intention, controls) is in
`docs/practice-session-model.md`.

---

## 1. Priority — what to practise

```
priority = importance×2 + difficulty + fragility + overdue + neglected
         + lessonUrgency − exposurePenalty
```

| term | range | source |
|---|---|---|
| importance×2 | 2 – 10 | the item's own 1–5 rating |
| difficulty | 1 – 5 | the item's own 1–5 rating |
| fragility | 0 – 5 | `FRAGILITY_BY_STATUS` (fragile/repairing 5, usable 3, new 2, maintenance/integrated 1, performance-ready 0, resting 2) |
| overdue | 0 – 5 | days past `effectiveReturnDate` — the stored `nextReviewDate`, but for a Working item never later than `WORKING_MAX_GAP_DAYS` (3) after its last practice: due today 1, 1–2 days 2, 3–6 days 3, 7–13 days 4, 14+ days 5 |
| neglected | 0 – 4 | days since last touched: ≤3 → 0, ≤7 → 1, ≤14 → 2, ≤30 → 3, 31+ → 4 |
| lessonUrgency | 0 – 8 | see §2 |
| exposurePenalty | 0 – 8 | see §3 |

Two things are deliberately **not** terms:

- **A teacher question.** It used to add 3 points. A question is something to
  ask, not evidence the item needs practice, and it quietly reordered the day
  around a note to self.
- **A permanent saturation penalty.** Over-practice is measured as decaying
  recent minutes (§3), so three identical results in January stop mattering
  long before September.

Ties break on the item's own id (`scoreItems`), never on the order storage
happened to return the rows in.

**Eligibility.** `isProactiveCandidate` is the ONE policy shared by Today's
recommendations, the initial plan, regeneration, swaps and every fallback:
resting ("dormant") material never surfaces in a suggestion. It stays fully
practisable by choosing it directly, keeps its review data, and comes straight
back with a status change.

Today's cards, a build, a regeneration and a swap all draw from the SAME
candidate pool, not just the same eligibility test: `candidatePool`
(`scoring.ts`) steps aside anything practised today — a routine's unassessed
block included — while anything else is eligible, EXCEPT live class work
(`classRepeats`): a commitment practised today stays available in every
session until its class, its reason saying "Practised earlier today — class
work stays …". The pool falls back to repeating today's work only when
nothing else is eligible, saying so in every reason, and never says so beside
fresh work or class repeats. Nothing about a commitment is completed by
practising it, and nothing it does moves a date (2026-10-28).

**Reserved class work.** A Session Plan seats every non-resting item
explicitly prepared for the NEAREST upcoming non-archive class on its
instrument (`requiredClassWork`, every class tied on that date) before any
optional role, diversity, study turn, anchor preference or segment count — at
its floor (10 for a whole work, 2 otherwise), counted toward the segment
target but never removed by it, and protected from the allocator's seating
cuts. The score is unchanged: reservation is a seat, not a bigger number. If
the floors cannot all fit, the ranking picks the useful subset (each item
whose floor still fits), the plan holds class work only, and the rest are
named with the minimum length; nothing fits → nothing to start. Fixtures:
two whole works at 20 → 10 + 10; at 15 → one at 15, the other named, minimum
20; one whole work at 5 → nothing, minimum 10; four 2-minute parts at 10 →
3, 3, 2, 2. A swap can never
hand back material the build itself stepped past, and a warm-up swap excludes
a due-for-review or lesson-committed candidate exactly as the build's own
warm-up pool does. A piece and its own part are one intended work
(`sameWork`): suggestions show one of them, unless the other has its own due
review.

## 2. Lesson urgency — from the commitment's own class

A `preparation` entry in the lesson agenda names ONE item and ONE class. That
class's own date is the only deadline it carries.

| days until that class | points |
|---:|---:|
| today | 8 |
| 1 – 2 | 7 |
| 3 – 5 | 6 |
| 6 – 10 | 5 |
| 11 – 20 | 4 |
| 21+ | 3 |
| already passed / unassigned / no commitment | 0 |

A commitment made for a class in March scores March's urgency, never the
nearer class's. This is what the old rolling `assignedForLesson` boolean could
not express: it meant "the next one", whenever that happened to be, for ever.

## 3. Recent exposure — how much you have actually played it

Minutes, over local calendar days, decaying to nothing across a bounded window.

| constant | value | meaning |
|---|---:|---|
| `EXPOSURE_WINDOW_DAYS` | 7 | older practice contributes nothing |
| weight | `(7 − daysAgo) / 7` | today 1.0, yesterday 6⁄7 … six days ago 1⁄7 |
| `EXPOSURE_MINUTES_PER_POINT` | 10 | decayed minutes per penalty point |
| `EXPOSURE_PENALTY_MAX` | 8 | the ceiling — equal to the largest class-deadline boost |
| `SATURATION_EXPOSURE_MINUTES` | 60 | decayed minutes at which the item is *shown* as heavily practised |

Worked example: 40 minutes yesterday, the day before and the day before that
gives `40×(6+5+4)/7 = 85.7` decayed minutes → `floor(85.7/10) = 8` points,
which is the cap.

Why the cap equals the maximum lesson urgency: sustained heavy practice can
**fully offset** a deadline, so maintenance work stays reachable behind a
repeatedly drilled committed item — and it can never do **more** than offset
it, so genuinely urgent work is never buried by having been practised.

Minutes, not block counts: one 30-minute session and three 10-minute ones are
the same amount of practice. Counting blocks made the longer session read as
*less* exposure. Routine-bound and unlogged blocks count exactly like any
other; a future-dated block contributes nothing to past exposure.

## 4. Diversity — a modest preference, never a quota

An item's musical **dimension** is its own `strand`, else its `itemType`. No new
taxonomy, and missing metadata simply contributes no preference either way.

| constant | value | applies |
|---|---:|---|
| `DIVERSITY_SAME_SESSION_PENALTY` | 1 | the dimension is already in this plan |
| `DIVERSITY_RECENT_DAYS_PENALTY` | 1 | the dimension was practised in the last 2 days |

Maximum 2 points, against a priority that runs to the high twenties: real needs
always win. There are no mandatory category counts, no round-robin calendar, no
randomness, and nothing for the owner to maintain.

**A turn for study.** A Theory / listening study item (strand `reading_theory`)
not practised for `THEORY_TURN_GAP_DAYS` (4) local days gains
`THEORY_TURN_POINTS` (3) in the plan's MIDDLE picks only — never the anchor, the
warm-up or the cool-down (study is not playing) — so it surfaces once the
urgent work is seated and there is room, and its reason says so. A study item
is never a work (`isWork`), so it never takes a whole work's 10-minute floor.
No study item means no filler.

## 5. The session — spending the minutes

| constant | value | meaning |
|---|---:|---|
| `MIN_BUDGET_MINUTES` / `MAX_BUDGET_MINUTES` | 5 / 120 | accepted whole-minute budgets; anything else is rejected at the boundary |
| `SHORT_SESSION_MINUTES` | 12 | below this: ONE useful main focus, no warm-up, no cool-down |
| `MAIN_WORK_FLOOR_MINUTES` | 5 | a warm-up may only exist if at least this much main work survives it |
| `MIN_SEGMENT_MINUTES` | 2 | the floor for a drill, technique, passage or part |
| `WORK_SEGMENT_MINUTES` | 10 | the floor for a whole work (`isWork`: a top-level gusheh, a full piece, anything with dastgāh/form/composer) in a multi-segment plan — the app's standard block (`DEFAULT_DURATION_MINUTES`), the same on every instrument |
| `MAX_SEGMENT_MINUTES` | 25 | longest single block the planner will propose |
| `warmupShare` | 0.12 (0.10–0.15) | the warm-up's minutes: exactly `round(B × warmupShare)`, never more |
| `deepWorkShare` | 0.33 (0.25–0.40) | nudges the deep bucket's weight |
| `reviewSlotMinMinutes` / `Max` | 3 / 7 | a retrieval check stays a check — while other planned work can use the minutes, and never below a whole work's floor |

Order of decisions:

1. **The anchor** — the highest-priority eligible item, whatever role it turns
   out to fill. (It used to be chosen last, after a "deep work" slot had
   already been filled, which is how a five-minute session preferred new deep
   work to an item committed for tomorrow's class.)
2. **Warm-up**, only if one is wanted and one is *suitable*: low demand
   (difficulty ≤ 3) AND evidence of familiarity (a settled status or 3+ real
   sessions), and material whose floor its share reaches — a whole work warms
   up only when `round(B × warmupShare)` is at least 10. A due review or a
   class commitment is never spent as the warm-up; with nothing suitable the
   warm-up is omitted honestly.
3. **The middle**, by adjusted priority, up to a segment target by budget
   (1 / 2 / 3 / 4 / 5 / 6 / 7 for <12 / <20 / <30 / <45 / <60 / <90 / rest).
4. **Cool-down**, optional, from settled material whose floor its share
   reaches: its weighted split of the minutes after the warm-up, computed with
   it seated.
5. **Seating.** A segment stays only while every seated segment can still
   reach its floor. The optional roles go first (cool-down, then warm-up), then
   the lowest-priority work; the anchor always stays. One seated segment takes
   the whole budget, up to 25.

Minutes (`allocateMinutes`, the one allocator a build and a Swap share): the warm-up gets its share; everything else splits the rest by bucket
weight (deep 2.6, lesson 1.8, review 1.2, cool-down 0.9), lifted to its floor
and trimmed back from the lowest priority if the floors push past the budget,
plus one rounding pass. Review segments are then held inside the slot window —
their excess goes to deep and lesson work only. Overflow goes to deep and
lesson work first, each up to 25, and only then to reviews. **The optional
roles never carry overflow**: the warm-up never exceeds its share, the cool-down
its split plus one rounding minute. Anything left is an honest remainder — and
stated in the summary — which therefore appears only when every segment that
may take minutes is at 25.

Remove (`removePlanSegment`) leaves every other segment's minutes exactly as
built: the freed minutes stay UNUSED, and the summary says so, until the owner
hands them back before Start — `reuseFreedMinutes`: spread one minute at a
time in the plan's order to focus and class work, then reviews, each up to 25,
never to a warm-up or cool-down; or all to one chosen entry up to ITS ceiling
(a warm-up its share, a cool-down its split + 1) — or until Regenerate or a
new length. Only freed minutes are spent, once; an unplanned remainder stays
unplanned. Fixture (45 min: warm-up 5, focus 15, class 10, review 6, cool-down
4; remove the class): spread → focus 25, 0 freed; give the cool-down → 8, 6
still freed. Move earlier / later
(`movePlanSegment`) reorders whole segments and nothing else; Start runs the
owner's order. Swap offers only material whose floor
fits the slot — in a warm-up or cool-down, the role's share, never the minutes a
rounding pass lifted above it (a whole work cools down only on a share of 10).
The floor is fixed on each segment when it is planned
(`floorMinutes`); a running plan persisted before floors existed has none and
still runs. A plan of drills alone keeps exactly the minutes it had wherever no
warm-up or cool-down absorbed overflow and nothing reached 25
(`src/domain/plan.test.ts` holds the earlier allocator's literal outputs).

### Representative outputs

Computed before schema 17. Since then a Working item's overdue term reads
`effectiveReturnDate` (§1), which can raise an item whose stored date lies
further out than three days after its last practice; the shape below is
unchanged.

The same five items every time: a familiar darāmad, a phrase committed to a
class two days away, a new chahār-mezrāb, a fragile riz drill practised for
20 minutes yesterday, and a solid tasnif whose review is two days overdue. The
darāmad, the chahār-mezrāb and the tasnif are whole works; the phrase and the
riz drill are not. At 20 minutes the darāmad no longer warms up on a 2-minute
share, and the tasnif no longer cools down on leftovers.

### 5 minutes

> 5 min · 1 focus block.

| min | role | item | reason |
|---:|---|---|---|
| 5 | lesson | Foroud phrase (for class) | For your class on 2027-01-17 — 2 days away. |

### 10 minutes

> 10 min · 1 focus block.

| min | role | item | reason |
|---:|---|---|---|
| 10 | lesson | Foroud phrase (for class) | For your class on 2027-01-17 — 2 days away. |

### 20 minutes

> 20 min · 2 focus blocks.

| min | role | item | reason |
|---:|---|---|---|
| 8 | lesson | Foroud phrase (for class) | For your class on 2027-01-17 — 2 days away. |
| 12 | deep | Chahār-mezrāb (new) | Focused work — it matters most right now. |

### 45 minutes

> 45 min · 3 focus blocks and 1 review.

| min | role | item | reason |
|---:|---|---|---|
| 8 | lesson | Foroud phrase (for class) | For your class on 2027-01-17 — 2 days away. |
| 14 | deep | Chahār-mezrāb (new) | Focused work — it matters most right now. |
| 13 | deep | Riz evenness | Focused work — it’s still shaky and needs rebuilding. |
| 10 | review | Tasnif (solid, due) | Due for review (due 2027-01-13) — 2 days overdue. |

### 60 minutes

> 60 min · 4 focus blocks and 1 review.

| min | role | item | reason |
|---:|---|---|---|
| 9 | lesson | Foroud phrase (for class) | For your class on 2027-01-17 — 2 days away. |
| 14 | deep | Chahār-mezrāb (new) | Focused work — it matters most right now. |
| 14 | deep | Riz evenness | Focused work — it’s still shaky and needs rebuilding. |
| 10 | review | Tasnif (solid, due) | Due for review (due 2027-01-13) — 2 days overdue. |
| 13 | deep | Darāmad (familiar) | Focused work on what needs the most attention. |

The tasnif's review gets 10, not the 7-minute ceiling: a whole work's floor
holds. Before this change the same library planned 20 minutes as a 2-minute
darāmad warm-up, 12 on the phrase and a 6-minute tasnif cool-down.

Read the 5-minute answer off §1–§2 by hand: the committed phrase scores
`8 + 3 + 3 + 0 + 0 + 7 − 0 = 21`, the new chahār-mezrāb `8 + 5 + 2 + 0 + 0 + 0 − 0 = 15`.
The commitment is the difference, and it disappears the day after that class.

## 6. The review decision — what moves a date

The whole decision is one pure function, `decideReview`, and the close screen,
the store and the preview are three renderings of its single result.

### 6a. Which engine decides: return intention and scope (schema 17)

A result describes its block's `scope` — `focused` (a chunk or one aspect, the
default) or an explicit `whole`-item check — and the item comes back under a
return intention, `working` or `keep_fresh` (derived from the old maintenance
status when absent; never from a result). Before the table below:

| case | date | spacing |
|---|---|---|
| no result, or manual mode | unchanged | unchanged |
| Working, a protected future date | unchanged | unchanged |
| Working, fixed cadence due or unscheduled | today + the configured interval | untouched |
| Working, otherwise (an engine-owned date, due, or none) | today + `WORKING_RETURN_DAYS[result]`: worse 1, same 1, slightly better 2, stable alone 2, stable in context 3, performable 3 — may bring a long engine date FORWARD; the same date again is a keep | untouched |
| Keep fresh, focused evidence (any result) | unchanged — the whole-item check is still to come | unchanged |
| Keep fresh, whole-item check | the table below | the table below |

Worked example: an unfinished piece with 8 good reviews and a 90-day gap closes
a focused `stable_in_context` → back in 3 days, spacing untouched (it used to
expand to 90 × ease). The class opportunity and the Working gap are DERIVED by
`nextPractice` for the explanation and the ranking, never written over a
stored date. Readiness (a status suggestion, Keep fresh) is offered only for a
whole-item check and applies only when tapped.

### 6b. Keep fresh, whole-item check — the spaced-retention engine

| situation | date | spacing |
|---|---|---|
| no result logged (`not_logged`, or none) | unchanged | unchanged |
| a routine block — `not_logged` when saved, or a result captured afterwards on Routine complete | unchanged: a routine never reaches this decision | unchanged |
| manual mode | unchanged | unchanged |
| a **protected** future date (the owner's, a fixed cadence, or legacy-unknown provenance) | unchanged, whatever the result | unchanged |
| an **automatic** future date, any result but `worse` | unchanged — this is extra practice, not the review | unchanged |
| an automatic future date, `worse` | the EARLIER of the existing date and the repair proposal | reset (reps 0) |
| due (or never scheduled), fixed cadence | today + the configured interval | untouched |
| due, `worse` | today + `sm2SlipResetDays` × urgency modifier | reset (reps 0) |
| due, `same` / `slightly_better` | today + the CURRENT gap again | repetitions and ease untouched |
| due, a stable result, not yet advanced today | SM-2 expansion | reps + 1, ease updated, marker set to today |
| due, a stable result, already advanced today | unchanged | unchanged |

A result captured on Routine complete is written onto that run's own block and
is real evidence for every reader of results — the item's history, `lastResult`
(only while it is the item's latest logged block), the three-same hint and its
suppression of a status suggestion, Insights and the teacher report — but it
never reaches this decision: no date, open review or SM-2 state moves.

| constant | default | bounds |
|---|---:|---|
| `sm2FirstIntervalDays` | 2 | 1 – 4 |
| `sm2SecondIntervalDays` | 6 | 3 – 10 |
| `sm2SlipResetDays` | 1 | 1 – 3 |
| ease | starts 2.5, floor 1.3 | SM-2's own formula |
| urgency modifier | `(1 + (3−importance)×0.08) × (1 + (3−difficulty)×0.05)` | 0.756 – 1.276 |

The rationale always reports the FINAL interval after the modifier. A three-day
repair setting on an easy, unimportant item produces a four-day date, and says
"back in 4 days" — it used to say three.

**The three stable results** (`stable_alone`, `stable_in_context`,
`performable`) are the only ones that count as retention evidence.
`same` is not failed recall: no improvement is distinct from deterioration, and
reading it as a slip (which this engine used to do) reset a schedule the
musician had every reason to trust.

**One advance per item per local calendar day**, recorded on the item as
`srLastProgressDay`. It is an administrative eligibility marker, never a
measured score: clearing and re-arming the date, reloading, syncing, or simply
closing a second block cannot buy a second expansion.

**Provenance.** `nextReviewSource` says whether the engine or the owner chose
the current date. Absent means legacy-unknown, which the v12 migration never
guesses and the engine protects exactly as carefully as the owner's own. The
item page says so in those words — "Who set this date is not recorded, so it
is kept and protected until it comes due" — never "You chose" and never "the
app manages", and a close that keeps the date leaves the source absent. Review
scheduling says WHO owns the date and never repeats it: Next practice is the
one answer to when (2026‑11‑29).

## 7. Ownership of a date — who manages it, and what that does NOT mean

No number in this document changes here. This section only records WHO owns the
next date, because that is the one thing about scheduling the UI can most easily
misrepresent.

**"Use automatic scheduling" is administration, not evidence.**
`transferToAutomaticReview` (`scheduling.ts`) moves an item from `manual` or
`interval` to `auto` and marks `nextReviewSource: 'auto'`. Both together say the
ENGINE now has authority over the pending date. Neither says the date was
calculated, and neither says a review happened:

- the pending date is KEPT, byte-for-byte;
- `srReps`, `srEase`, `srIntervalDays` and `srLastProgressDay` are untouched, so
  the next eligible close resumes from exactly the rung the item was already on;
- no block is written, no result is invented, no statistic and no completed
  review row moves.

Only later ELIGIBLE real practice — a `stable_alone` / `stable_in_context` /
`performable` result, at or after the due date, not already advanced today —
supplies retention evidence, exactly as it does for an item that was always
automatic. The UI must never describe the retained date as a new calculation.

**Who owns a date is said by one helper, everywhere.** `reviewDateOwner`
(`scheduling.ts`) answers "your date" (manual mode, or a date the owner typed),
"fixed cadence", "set by the app", or — when no source was recorded — "an older
date". `decideReview`'s keep reasons on a protected date (Working, and Keep
fresh beside a future date) and `nextPractice`'s kept-date note both read it, so
a date of unknown provenance is never called the owner's own at close. No date
or number moved.

**It refuses rather than guesses.** Open review rows that disagree with the item
or with each other, or rows pending with no item date at all, are an ambiguity
the owner has to resolve with "Change review date"; the transfer names the
conflict and writes nothing. An item with no date and no open rows becomes
unscheduled under automatic management, `nextReviewSource` ABSENT — there is no
date whose provenance it could describe — and stays so until an explicit
"Review today".

**An ordinary save never releases a protected date.** Editing a title, a status
or an estimate leaves `reviewMode` and `nextReviewSource` exactly as they were, so
a date the owner chose keeps its protection. Only the explicit control transfers
ownership, and only an explicit date change, a snooze or "Schedule again"
re-establishes the owner's.

**"Review today" resolves the day at the moment of the tap**, not from the polled
clock the screen was rendered with — the same guard the close screen's Save
already applies, for the same reason: a device left open across local midnight
would otherwise write the day the panel was drawn on. Both paths refresh what is
displayed and let the next tap through, rather than silently writing the stale day.

## Rules in full

Moved from `AGENTS.md` on 2026-10-22 to keep the always-loaded rules within
their budget (UI refresh lane, owner amendment). `AGENTS.md` still states every
rule below as a short binding line and points here; this section keeps the
mechanism, identifiers and examples that go with them, in the UI-refresh
lane's condensed wording of the base rules, every clause kept. Both bind;
neither weakens the other. Change a rule in both places.

### Review scheduling stays explainable (r-explainable-scheduling)

Numbers: `docs/scheduling-evidence.md`. One pure decision, `decideReview` (`scheduling.ts`), which preview, write and screen render.

- Practice is exposure. Working (`returnIntentOf`) returns in 1-3 days (`WORKING_RETURN_DAYS`), ignoring spacing, and may bring an engine-owned date forward; only a Keep-fresh WHOLE check's eligible retention evidence (a stable result, due, not yet advanced today: `srLastProgressDay`) advances spacing, and there only `worse` may bring an automatic date forward, never later. `same` is not failure; nothing else reads as failure. Class and Working-gap returns are derived (`nextPractice`), never written. A future date the owner owns (or of unknown provenance) is protected until due, and manual mode with no new date keeps it. A keep completes nothing.
- An open date editor is bound to its item and date (`reviewDateDraftFor`, reconciled each render, never from an effect). "Schedule again", "Use automatic scheduling" (`transferToAutomaticReview`, keeps the date) and "Review today" (day read at the tap) are administration and record no practice; an ordinary item save never releases a protected date; ambiguous schedules are refused, never guessed; never describe a retained date as a new calculation.
- Bounded params (`SchedulingParams`, `clampSchedulingParams`) are threaded wherever a date is shown or saved. The published priority formula, `importance*2 + difficulty + fragility + overdue + neglected + lessonUrgency - exposurePenalty`, is what the code computes (`src/domain/scoring.test.ts`) and Settings shows with live values; keep it deterministic, never an opaque model. Status enum keys stay stable; change only labels (`labels.ts`).

### The Session Plan is a view over real blocks

`plan.ts` reuses the same `scoreItems` priorities, never a second ranking: no scores, no "optimal" claims, its evidence never dressed up as an optimum. Minutes never exceed the budget; a whole work (`isWork`) gets at least 10 beside other work; warm-up and cool-down never exceed their shares or take overflow (`allocateMinutes`); a budget outside 5-120 is rejected, never clamped (`validateBudgetMinutes`); one `isProactiveCandidate` policy and one `candidatePool` serve build and swap; resting material never surfaces, even by fallback; warm-up is for familiar easy items, never a due review or class commitment; diversity stays subordinate to real needs; a study item (`reading_theory`) gets a bounded middle-pick turn, never a work's floor, a warm-up or a cool-down. the nearest class's preparations are seated first at their floors, or named as omitted, and a partial or edited plan starts only through a choice bound to that coverage; Remove leaves the freed minutes unused until the owner spreads or gives them before Start, Regenerate or a new length; Move earlier/later reorders whole segments only, and Start runs the owner's order. A plan is stale when `rev` or the local day moves; Start rechecks the day and refuses visibly. It runs real blocks, each segment's item revalidated at start; skipping logs nothing. The running plan (`activePlan`, `planMinutesByInstrument`) is store state, never in `PracticeDB`, sync or a backup.

## 8. The 2026-11-29 changes (issue #64) — where the numbers did NOT move

No coefficient, default, ceiling for automatic allocation, history rule or
schema changed. Three presentations and one explicit allocation did:

- **Give to one is the owner naming a row**, so it takes all the freed time,
  warm-up and cool-down included (§5's shares and the 25′ ceiling still govern
  spread, regeneration and the build). Proved by ac-1.
- **The close screen never shows a chosen-looking date or type before a
  result.** With no result there is no plan, so the adjustments say "pick how
  it went first"; the review type is shown selected only beside a date that
  will be saved. A type-only change still never takes ownership of the date
  (`closeOverrideDate`); proved after reopen by ac-7.
- **One next-practice answer on the item page.** The stats tile repeating the
  stored review date is gone; `nextPractice` alone answers, with a kept date
  shown only when it differs (a class opportunity beside a protected review).
- **Readiness and return are named apart** at close: "How ready it is now
  (status)" and "How soon it comes back" — the enum keys and their effects are
  unchanged (ac-5 pins the weights and decisions).
