# Decisions

Durable record of non-obvious choices. Newest first.

## After the second sealed review: decisions bound to what they compared (2026-11-29)

Eleven families came back (`.prismatica/reviews/…`); the method changed for
each, recorded with its round-one blind spot in `docs/practice-session-model.md`
§13 "Second rework". The decisions behind them:

- **A sync decision is bound to its three inputs.** The book is read BEFORE the
  local copy and re-checked before every write; a conflict carries the two
  copies it was shown (`compared`) and its resolution writes only while both
  are unchanged; a first push decided against an empty repository never builds
  on a snapshot another device published meanwhile. Chosen over a cross-window
  lock: the engine owns the comparison, and a lock would not cover the second
  device.
- **The first load from the old localStorage store is a checked write**, adopting
  another window's save rather than overwriting it.
- **Bytes are a record's file only at its recorded size**, at the full decoder
  and the export alike; an incomplete copy is never "in sync" and an archive
  lacking a file is not offered for restore.
- **A chosen class file records its lesson** (`lessonId`, optional, display-only).
  Derivation from path and date could not tell two classes of one date apart,
  nor survive the chosen one's deletion. Additive and unvalidated by design —
  an older build reads past it, so there is no schema bump, as with the
  lesson-scoped suppression of 2026-11-29.
- **A plan row is owned only by its own occurrence** (run, key AND item), and a
  run keyed at hydration drops the open block's tag (`hydratePlanRun`).
- **Completion screens report what was saved**, at the tap's instant, beside the
  clock time — never a re-derivation from the last render.
- **The Mac operator answers per request**, through the writer's own journal
  reading (`normalizeJournal`): a duplicate or a resume reports and retries only
  its own change. **No change without a usable publisher**: `PC_REMOTE_PUBLISH` is
  required (a release folder carries no runner) and preflighted by sudo's
  non-executing policy query; the new-state override binds only a folder with
  no journal. The Mac app reads `outstanding` again after each change and never
  sends a second change while one is unanswered.
- **Residual:** an ad-hoc signed build makes macOS ask Local Network permission
  once per update when launched from Finder — the owner's OS authorisation.

## After the sealed review: every window's work, whole snapshots, the occurrence shown, one release (2026-11-29)

Thirteen sealed families (`.prismatica/reviews/…`), reworked by family; the
proof map is `docs/practice-session-model.md` §13 "Rework after the sealed
review". The decisions behind them:

- **Another window's acknowledged work is never written over.** The
  generation fenced only replacements; B's ordinary write of an unfinished
  block was invisible to an idle A, whose install — or ordinary save — then
  erased it. Every envelope write now stamps a writer marker in its own
  transaction and every checked write, install and export proceeds only while
  storage holds the marker the window read or one it wrote. A refusal, not a
  merge: the stale window says so (at once, by a broadcast) and reloads;
  writes that change nothing are skipped, so opening a second window stales
  nothing. Reset and clear are the same one-transaction install.
- **A snapshot is its records AND its bytes.** Sync's three-way decision
  compares `snapshotKey` (records hash plus each attachment's Git blob id) for
  both sides and the agreed base (the key the book records; an older book reads
  its agreed commit once); a bytes-only change flows alone and is
  a conflict beside the other side's change. With no attachments the key is the
  records' hash, so older books and remotes read as before; an older book on
  a device with attachments takes its base from the commit it agreed on, so a
  one-sided change still flows.
  Exports read storage in one transaction; an incomplete snapshot is never
  published; a losing archive records what it lacked.
- **A control acts on the occurrence on screen**, by its key, and a stale tap
  changes nothing; an unsaved release of the open block keeps its clock time
  once; a plan run from before keys existed is labelled partial.
- **A chosen class file's class is the one holding it on the class date stored
  when it was chosen** — no schema change, a typed path claims nothing, a
  same-date tie claims nothing. One file is one path under one root.
- **The Mac operator is one release, Mac and NAS together**, checked by digest
  before every change, with one established state folder per archive; a lost
  reply is unknown until the reopen inspects it, and an index that already
  landed is recognised by the publication-only retry (unchanged, no commit) —
  no new read access to the private data repo was added for it.
- **No optimisation without a measurement**: the `itemFiles` memo was removed
  (0.15 ms per composition on the real-size synthetic archive).
- **Native rehearsal run by the builder** (2026‑11‑29, disposable folder,
  substitute publisher; `docs/nas-topology.md`): a duplicate request now
  reports the publication as it is now, not as recorded; in the release probe
  before a change or a rollback only ssh's own failure reads as an
  unreachable NAS, any other non-answer as a release mismatch.

## Shape a session as you play; one commit boundary for a whole install (2026-11-29)

Lane `20261129-shape-a-practice-session-as-you-play-wit-bd19` (issue #64).

- **A named grant overrides the shares.** Spread, regeneration and automatic
  selection keep their ceilings (25′, warm-up/cool-down shares). Naming one row
  in Give to one is the owner's own decision, so that row takes all freed time
  whatever its role — 60′ as 25/20/15 can end as one 60′ row. Class omission
  consent is unchanged: a grant seats nothing and moves no coverage key.
- **Only Begin binds a block to a plan row.** `closeSession` used to credit the
  current row by item id, so an ordinary start of the same piece marked the row
  done. A Begin now tags the block with the run's `startedAt` and the row's key;
  every control names rows by key, so a late tap never acts on whatever now
  sits at an old position. An older untagged block is ordinary practice: saved,
  never credited, the row left pending.
- **Session time is measured clock time.** Rows keep `elapsedSeconds` apart
  from the (editable) saved minutes; a discarded or skipped-after-start block
  counts once as spent, recorded zero. Older done rows without it label the
  total partial. No independent ticking clock.
- **One transaction installs a database and its files.** `replaceAllBlobs` ran
  before the late refusal, so a refused import left records naming bytes it had
  already deleted (reproduced on main). `installSnapshot` now writes the blobs,
  a durable generation and the persisted envelope together, after the last
  check, and memory changes only after the commit. A durable generation, checked
  inside every write's own transaction, refuses a window opened before another's
  replacement — a module mutex or an in-memory `rev` cannot establish that
  across windows. Blob deletion follows the landing of the record that drops it.
- **An attachment's identity is its bytes.** Sync reused a remote blob by
  attachment id and judged "in sync" by the database hash alone, so a backup
  carrying different bytes under the same id was published stale and reported
  in sync. Reuse is now by the bytes' own Git blob id; equal records with
  different bytes are an explicit conflict. `hashState` is unchanged, so no
  upgraded device sees a spurious conflict.
- **Choosing one class file pins a reference, never membership.** The item's
  Material entry exists even when empty. A chosen file is an ordinary direct
  reference (same base and resolver); which class it came from is derived from
  the class still holding the path. New links carrying a sign-in, a non-web
  scheme or a path outside the base are refused at the store, on items and
  lessons alike; older records are kept untouched and never printed with it.
- **The Mac operator is an adapter, not a second writer.** One musical
  decision maps to exactly one existing maintenance action, applied by its
  preview id, data on stdin; `register` is never consent to a roster; a request
  id answers a duplicate from its record; publication is reported from the
  writer's journal (filed / unconfirmed → retry only / confirmed at digest).
- **Rollback is reinstalling the previous build.** No schema bump: the build
  before this lane (`4c7f610`) hydrates this build's persisted state — keyed
  plan rows, measured seconds, a block tagged with its row, routine keys, the
  generation row — and imports its full export (proved in
  `practice-session-inbound.browser.test.ts`, section 10). The Mac app keeps
  each replaced copy, renamed, for `setar-operator.sh rollback`.

## Setar maintenance stops and asks rather than recover on a guess (2026-10-31)

Same lane, third sealed rejection; this supersedes the recovery and lock
bullets below. The owner's direction: the tool is used rarely, so a smaller
automatic surface that is correct beats recovery that guesses.

- **No automatic recovery from a private name.** A file under one of the
  tool's private names (`.<declaration>.captured-…`, `.<leaf>.dropping-…`)
  proves nothing about whose it is; deleting a "second name" or installing a
  capture lost someone's file. Every run now refuses while one exists, naming
  each with the `mv -n` that puts it back; `rollback`'s exact judgement then
  finishes. Only a killed run leaves one, and that run already needs a hand
  `release-lock`.
- **A write is recorded the instant the archive changes**, so a failure after
  it (keeping the replaced file, cleanup, the scan) is judged by the automatic
  put-back, which says "put back" only when it did. Every set-aside copy gets
  its own name, so no put-back can displace a kept file a handle still writes.
- **The lock is a folder holding one `<token>.json`**, renamed into place and
  released only by unlinking that exact name: no release, stale or concurrent,
  can take a newer run's lock (POSIX has no compare-and-delete by path; unique
  names make one).
- **A rename stays inside one session folder**, and every media write runs in
  that folder bound by inode (its leaf names only), so swapping the folder for
  a link cannot carry a write outside.
- **An unanswered ref write is retired only by evidence.** A non-force write
  from P can land only while the branch is at P: it stays guarded until the
  branch is observed elsewhere or a later write is accepted. A refused write
  (GitHub's 422 can mean validation, not movement) never retires it, and a run
  that ends while one is guarded never claims "nothing published".

## Setar maintenance: one owner per archive, writes proved at the write, publication open until observed (2026-10-31)

Same lane, second sealed rejection; this supersedes the dead-lock adoption
bullet of the entry below.

- **The lock belongs to the ARCHIVE, not the `--state` folder.** It is one
  dotfile in the archive root (the scanner skips it), written whole and then
  linked into place, so two runs through two state folders serialise and a
  record is never partial.
- **No lock is adopted on a guess.** A pid can be reused, a truncated record
  can name another process, and a publishing child outlives its killed
  parent; every claim/adopt scheme raced on cleanup. A run that finds a lock
  refuses and names it; the operator, having seen nothing running, releases
  that exact record (`release-lock --record <id>`), and the journal then says
  what to finish. An explicit step beats a silent wrong owner.
- **Every archive write proves its expected state AT the write.** A
  declaration is moved aside (atomic), its bytes judged, and the new file
  linked in (never overwrites); media get the new name by link, are judged,
  then lose the old one. Recovery passes what THIS change wrote as the
  expectation, never a fresh read. A run stopped with a declaration set aside
  has it put back by the next run. The replaced declaration is kept
  (`.<name>.superseded-<run>`), never unlinked: a handle still open on it can
  write at any time, even after the run, so only keeping the inode named loses
  nothing. A media name is dropped only after being moved to a private name
  and judged there, so a file renamed onto it in that instant keeps its name; a run stopped
  there has the next run put it back (or drop a second name of the moved file).
- **Publishers answer to the owner and to the archive as it is now.** Before
  writing anything after reading the ref, the publisher checks the lock (absent
  for the scheduled job, the caller's token for maintenance) and rescans; the
  ref write stays non-force from that read; it asks once more immediately
  before the ref write, so an `unchanged` newer decision (no ref move) is seen
  too. That alone cannot stop a publisher stalled after its last check (a
  slow request, a paused process): GitHub's non-force update guards only
  ancestry, so a newer decision that moves no ref — a rollback to what the
  branch already holds — cannot invalidate it. So publishers take turns: a
  localhost port is the seat, held from ref read to the ref write's answer
  and freed by the kernel when the holder exits (the read-only scheduled job
  can take it; no pid, no cleanup). Maintenance waits, the scheduled job
  refuses. A write asked for but never answered is recorded first; the next
  publisher, unless the branch shows it landed, moves the ref even for
  unchanged content — the one case that commits without new content, and
  only after a publisher died or lost its answer.
- **"Nothing published" is about one attempt.** The journal names each
  attempt's validated hash as open before any remote work, keeps every
  unconfirmed hash in `unresolved`, and clears them only on positive evidence
  that the branch holds the index. A later failure proved for its own attempt
  never resets an earlier unknown, and never promises a previous index exists.
- **The NAS still runs the earlier tool.** Redeploying all four runtime files
  together (the runner now forwards `--root` and the lock token) is the
  owner's step; the live checks must then be rerun (`docs/nas-topology.md`).

## Setar recovery undoes only its own write; a link binds only a class still the same (2026-10-31)

Same lane, after the sealed review asked for changes.

- **A Link is about the class the owner saw.** It adopts only a lesson still
  among the session's candidates (same instrument, date and number, unbound).
  Re-dated or renumbered before Apply, it is stale and asked again. The store
  names a stale decision before it raises a rebase question, so Refresh drops
  it instead of resubmitting it for ever.
- **Recovery is a compare, not an overwrite.** The journal records digests of
  what each declaration held before and after this change. `rollback` and the
  automatic put-back restore a file only from exactly that "after", judge
  every file (and the renamed media) before writing any, and refuse otherwise.
  The per-folder lock could never see another `--state` folder; the digest
  check can.
- **A dead lock is adopted by any run; the journal decides.** Every run that
  writes the archive records what it is doing (`prepared`, `rolling-back`)
  before its first write, so a lock whose process is gone guards nothing the
  journal does not already say. Adopting only the lock a `prepared` journal
  named left a run killed during publication, or during a rollback or retry,
  locked out for good. Archive state (`status`) and publication
  (`publication`) are separate fields. Same-process interruption is not a
  dead process, so the test kills real children.
- **The job proves it published the validated index.** Comparing the scan's
  hash after a scan-and-publish job is too late. So the hash goes in as the
  runner's one argument (sudo keeps arguments, not environment), and the
  publisher refuses before Git. Success needs its evidence line. "The last
  good index is still published" is said only on proof (exit 2, 3 or 4: the
  job stopped before its ref write). Any other failure, including a lost
  response after GitHub accepted the ref, is unconfirmed: a non-zero exit is
  no proof the ref did not move. `retry` settles it.
- **The NAS is not redeployed by this rework.** The owner's call. The sudo rule
  pins the runner's exact arguments, so a redeploy must widen it in the same
  step (`docs/nas-topology.md`).

## Setar NAS job: who may write what (2026-10-31)

Same lane, live NAS repair (record and rollback: `docs/nas-topology.md`).

- **The archive has one writer account, `ethan`, who owns it.** `setar-indexer`
  had inherited full control of the whole `homes` share. It now holds only a
  read grant on the Setar archive. `http` lost its grant on the token-bearing
  runtime share, because Web Station had no reason to read the token.
- **The maintenance hand-off is a one-command sudo rule, approved by the owner.**
  `ethan` may run exactly `/bin/sh …/run-setar-index.sh` as `setar-indexer`,
  so every publication comes from the job's own account and files. Running as
  root was rejected because it leaves root-owned declarations for Drive to carry.
  Publishing as `ethan` was rejected because it skips the job's account.
- **"All day" means every 15 minutes, 00:00–23:45, while the NAS is powered.**
  The owner's power schedule was left unchanged.

## One Setar class, one record — from planned lesson to archive session (2026-10-30)

Lane `20261030-keep-setar-lessons-and-preparation-coher-d2ee` (issue #60). The
identity matrix, consumers and proof routes are `docs/setar-lesson-lifecycle.md`.

- **Provenance is not intent.** Adopting or combining an owner's lesson no
  longer stamps `origin: 'archive'`; only a lesson the import creates is
  history-by-marker. A planned Class 42 bound to early material stays the next
  class until its date; an archive-only session dated ahead of the device clock
  stays history. Lessons adopted before this keep their marker (no clock-reading
  migration); they are all in the past.
- **Same instrument + date + number without path evidence now ASKS.** It used to
  create a competing lesson (the reported Class 41 pair). Number alone, date
  alone, another instrument or date (the real Class 38) still never match; a
  unique exact path still adopts on its own. A bound session is now examined for
  an unbound twin: Combine (owner's id survives, every reference rebound, no
  `deleteLesson`, no suppression) or Keep separate.
- **Keep separate is a lesson-scoped `session` suppression**
  (`{kind:'session', ref:N, itemId:<lessonId>}`), chosen over a new suppression
  kind because it passes the v17 validator unchanged: no schema bump, and a
  device still on the previous build accepts the synced snapshot (it shows the
  row as a session decision, harmlessly). Only an UNSCOPED session suppression
  hides a session.
- **Words in progress block a combine** (a held notes recovery copy or a live
  question capture on the twin): refused with the words kept, never folded away.
  Two Combine answers into one archive row contradict each other; the second is
  stale.
- **Diagnostics carry a `code`** (additive; index stays version 1, older apps
  ignore it, digest still verifies). Refresh groups attention by the one action
  it needs and names the class, never parsing the sentence. One new
  source-index commit follows, because diagnostics are inside `contentHash`.
- **One guided maintenance route** (`scripts/setar-archive-maintenance.mjs`)
  replaces hand-editing `PIECES.csv` / `RENAME-LOG.csv`: register, roster,
  rename; preview id; private rollback copy outside the archive; validate with
  the scanner's own grammar; scratch scan; publish through the existing job;
  `retry` and `rollback`; repeat is a no-op. A "piece name" starting with a role
  is refused as a filename mistake (Session 40's stacked `تمرین-من-نت-…`), never
  registered. The scanner stays read-only. This supersedes "only the owner edits
  the declarations" (2026-09-17): the owner still decides every fact; the tool
  makes the edit.
- **Sound recovery stays reachable when the page says ready.** A context left
  `running` but silent had no practice-screen tap; "No sound? Test it" now is,
  and a transient constructor refusal offers "Try sound again" (Settings no
  longer disables Test for it). Same fresh-in-the-tap context; nothing detected
  or automatic; metronome Start keeps reusing a running context, which after
  the tap is the fresh one.
- **CI test, not CI:** the apt-routing test proves per-probe `--max-time`,
  targets and safeguards by a recording `curl` shim and weakened scratch copies,
  with a 60 s deadlock guard, instead of racing wall-clock totals.

## A live teacher question saves itself; a class slot never starts below its floor (2026-10-29)

Rework of the 2026-10-28 lane (same contract, owner amendment of
2026-10-29) — no schema change, no persisted draft.

- **Owner decision: live questions autosave.** Supersedes only the explicit
  Save and the Cancel of 2026-10-28's "Ask teacher". A remembered Save lost
  thoughts, and the component-local draft vanished when a Routine finished on
  its own (the result screen replaced the field) or the screen was left. The
  words now live in an in-memory store slice (`useLiveQuestion`, never
  persisted) with ONE lifecycle — quiet-interval autosave (800 ms, the notes'
  own), Done, Try again, flush on leaving — so a boundary, the automatic end,
  background catch-up or navigation never takes them; Routine complete, Close
  and Today show what is still unsaved. The first write creates one agenda
  question for the owner frozen at opening (revalidated then); every later
  write updates that id and never recreates it once removed elsewhere ("Save
  as a new question" is the deliberate way). Blank never writes; Done closes
  only once the latest words are acknowledged; a refused write keeps words,
  owner and id until Try again. Saved means IndexedDB acknowledged those words
  — a refused write is never called durable, and a reload shows the last
  acknowledged text.
- **Every answered save settles.** The shared acknowledgement
  (`useAcknowledgedSaves`) left "Saving…" forever when the draft changed while
  a write was pending and its re-issue declined (cleared to blank). Fixed at
  that choke point for every editor using it: the answered write settles for
  the words it carried.
- **A required class item is never a token slot.** Swapping the only row of a
  5-minute class plan could seat a 10-minute whole work at 5, counted as
  covered and startable. A swap now applies the required item's floor however
  few rows the plan has; coverage counts an under-floor required item as
  `short`, not seated; and `startPlan` — the one door installing a run —
  rechecks coverage against live data and the true day, refusing a short slot
  outright and an unaccepted omission.

## Live practice: freed time on request, the next class reserved, a question and a beat without stopping (2026-10-28)

One heavy lane (contract 20261028-…-1934, issue #58), schema **17**, no new
persisted field. Model and proof map: `docs/practice-session-model.md` §5, §7,
§12. **Owner decisions** carried by the approved plan:

- **Freed preview time is the owner's to hand back** — supersedes the PREVIEW
  half of 2026-10-23's "Freed time stays free". Remove still leaves the minutes
  visibly unused with no further tap; "Spread over the rest" / "Give to one…"
  (Plan and Routine previews alike) are explicit edits before Start, within
  the allocator's own ceilings, spending only freed time and only once. Nothing
  becomes automatic: no regeneration, no reorder, no new candidates, no change
  to the saved routine, and a running Skip / Move on / early Finish still never
  lengthens anything — running boundaries stay frozen.
- **The next class's work is reserved, not merely boosted** — supersedes
  2026-10-23's "practised-today work, class work included, steps aside … and
  returns the next day". Practising a commitment did not prepare it, so live
  class work stays in the shared pool every session until its class (honestly
  labelled), and a Plan SEATS every non-resting item prepared for the nearest
  upcoming class before any optional role or heuristic, at its floor (10 for a
  whole work, 2 otherwise). When the floors cannot fit, the omissions are named
  with the minimum length, and a partial (or hand-edited) plan starts only
  through a choice bound to that exact coverage, revision and day. A later
  class keeps only its bounded urgency; the published score is unchanged (no
  larger multiplier, no second ranking); reservation is organisation, never
  retention evidence, so no date, review row or spacing moves.
- **Optional routine feedback clears.** A result chosen on Routine complete
  can go back to "Not assessed", before or after saving; the item's
  `lastResult` then follows the remaining assessed history. Reproduced first:
  clearing the only assessed block kept the cleared result in `lastResult`
  (`captureRoutineResults` returned early when nothing older remained), so
  Insights still announced it — fixed at that choke point.
- **A question and a beat while the clock runs.** "Ask teacher" appends one
  agenda question with its owner frozen when the field opens; Saved waits for
  the device and a retry rewrites the same entry. The metronome is a small,
  opt-in, unaccented beat on the one practice context, scheduled on the audio
  clock, stopped by anything that ends the screen's right to sound and never
  restarted by itself. The boundary cue became two rising triangle pulses
  (988 → 1319 Hz, 10 ms attack, held, 0.36 peak) — more energy and a shape no
  tick shares, rather than simply more gain — and ducks the beat for its
  0.56 s.

**Constants, not claims.** 80 BPM (40–240), three levels (0.12 / 0.22 / 0.34),
a 0.12 s look-ahead every 25 ms, the cue's envelope, and the reservation
floors are bounded defaults; real audibility beside the Setar on MacBook and
iPhone is the owner's walkthrough (ac-8).

**AGENTS.md budget.** The Claude profile sat 1 byte under its headroom
ceiling, so the changed rules were rewritten in place at their binding
minimum and two items moved to the docs that already state them in full: the
hands-free "Open gaps" line (`docs/setar-practice-reliability.md`, Rules in
full) and the Session Plan's study-turn clause (`docs/scheduling-evidence.md`,
Rules in full). The routine Clear result and mid-practice question rules live
in `docs/practice-session-model.md` §12 and their Flows; no pinned prohibition
was dropped.

## Practice records you can rely on, and returns that follow the work (2026-10-23)

One heavy lane (contract 20261023-…-34cc, issue #56), schema **17**. Model and
proof: `docs/practice-session-model.md`. **Owner decisions** carried by the
approved plan, each replacing a rule AGENTS.md used to state:

- **Notes never depend on Done.** The old rule — explicit Done, a draft dropped
  when its item changed — protected ownership by throwing words away; the owner
  lost notes by forgetting a tap. Now the draft is written, on every exit and
  after a quiet interval, to the record it was typed for; a device-local copy
  (`notesDrafts.ts`, localStorage, synchronous) covers the gap until IndexedDB
  acknowledges and is replayed after a reload. Conflicts follow the existing
  sync model — both texts kept, nothing silently overwritten — as plain text in
  the notebook rather than a new conflict screen. What no storage has
  acknowledged when the process dies is not promised.
- **Skip means nothing was practised.** Old Skip clamped and KEPT any positive
  elapsed time (a few milliseconds became a logged minute). Now Skip and Remove
  record nothing; Move on keeps what was practised. A legacy run's Skip keeps
  its old credit — never reinterpreted.
- **Freed time stays free.** The Plan preview's Remove used to re-spread the
  freed minutes over untouched work, quietly changing what each segment asked
  of the owner. Remove, Skip and Move on now never lengthen anything, in Plan
  and Routine alike; Regenerate / a new length / a routine length are the
  deliberate reallocations. The one Plan/Routine difference is structural: a
  plan segment is an independently closed block (Close, a result, scheduling),
  a routine one continuous unassessed clock.
- **A chunk is not the piece.** Results gained a `scope` (focused by default;
  an explicit whole-item check), and items a return intention (`working` /
  `keep_fresh`, derived from the old maintenance status when absent).
  Spacing (SM-2) now decides ONLY a Keep-fresh item's whole check; Working
  returns in 1–3 days (`WORKING_RETURN_DAYS`), which deliberately lets an
  assessed close bring an engine-owned long date forward — replacing "only
  `worse` may bring an automatic date forward" for Working items. Readiness
  (status, Keep fresh) is never pre-selected or inferred from a stable result.
- **Class work returns until its class.** The class opportunity and the
  Working gap (`WORKING_MAX_GAP_DAYS` = 3 after the last practice) are DERIVED
  (`nextPractice`, `effectiveReturnDate`) and never written, so protected,
  unknown-provenance and legacy long dates stay exactly as stored while the
  work stays reachable. Today's cards now share the plan's candidate pool:
  practised-today work, class work included, steps aside while anything else
  waits, and returns the next day.
- **Theory is ordinary practice.** "Theory / listening study" is a kind on the
  existing Add path (strand `reading_theory`), never a work, warm-up or
  cool-down; it earns a bounded middle-pick turn (`THEORY_TURN_GAP_DAYS` 4,
  `THEORY_TURN_POINTS` 3). Study prompts are Farsi questions behind stable ids
  that only pre-fill the form.

**The reported missing second item.** Reproduced through the real editor:
RoutineEdit dropped any segment with no label of its own, even one bound to an
item — so a routine whose second segment was only bound saved with one segment,
and only the first item was ever practised or logged. Fixed at that choke
point; aggregation, history and capture were checked clean
(`routine completion and history preserve all practised items without feedback`).

**Constants, not claims.** 1–3 days, 3 days, 4 days and 3 points are bounded
organisational defaults chosen against the counterexample fixtures, not
measured learning optima.

**CI.** The Azure mirror's small index answers instantly while its packages
crawl, so no small-file liveness probe can see it. `scripts/prepare-ci-browsers.sh`
bypasses that host by NAME (dropped from a mirror list that has another mirror,
rewritten to the Ubuntu archive in a direct source — only scheme and host
change), still drops dead mirrors by a bounded probe, and fails clearly when no
usable source is left. All three suite workflows run it; bounds unchanged. A
real Actions run after ship is the post-ship evidence.

**Data.** v16 → v17 converts nothing: legacy blocks keep no scope, items derive
their intention, dates stay. Every door validates the new fields; hydration
also validates the unfinished run's shape. A v16 build refuses a v17 file
whole (update both devices, then sync as usual).

**AGENTS.md budget.** The CLAUDE.md profile had 15 bytes of headroom, so the
changed rules were rewritten in place and neighbouring sentences tightened
word for word; no rule or pinned phrase was dropped.

## The UI refresh: one look, named and reachable controls, direction and dates that hold (2026-10-22)

One lane (contract 20261022-…-3b19, issue #54). **Owner decisions:** one
coherent lane rather than several (it also closes the two direction open gaps
AGENTS.md said needed lanes of their own: QuickAdd's instrument name and the
names fused into `insights.ts`); evolve the existing identity; keep every
colour token. No schema, migration, validation, sync or backup change.

- **Look.** Sans everywhere, the serif only where the app names a thing
  (`.page-title`, the timer, the wordmark, `.practise-title`); sentence-case
  labels; outlined secondary buttons and outlined row play buttons, a filled
  primary only for a region's main action; the instrument Active/Hidden
  control is a pressed pill, a state. Token values are pinned literally in
  `contrast.test.ts` against 24a84be.
- **B1 at the root:** `:where(.card-link) { display: block }` has zero
  specificity, so `.row`/`.stack-sm`/`.list-row` win whatever the order.
- **44px floor** below 760px for every button, select, input, textarea,
  summary and `a.btn` (stars and in-text links excepted). It makes the header's
  theme button 44px, so the header is 10px taller; the recommendation still
  clears the fold (`repertoire-viewport`, unchanged). A summary keeps its
  native marker and gains padding. Every `select` (`.select`, `select.input`)
  draws its own arrow and clips its chosen text: WebKit otherwise let a long
  option widen a grid field and scroll `main` sideways (the item form at 390).
- **B7.** "Why this date?" opens `SchedulingExplanation` (the same formula and
  spaced-repetition text Settings shows, with live values) in place. Back holds
  the close inputs in module memory keyed by the session's `startedAt` and item
  (`closeDraft.ts`): inputs only, never a derived decision; a minutes figure
  survives only if typed; a note changed during the extra practice wins; a
  newer block's draft is never cleared by an older one. Rejected: putting the
  draft in `active` (persisted store state) or in the database.
- **B8.** `partRelationRefusal` is judged only when a write sets or changes the
  link or the instrument, so an unrelated edit to a legacy self-parent (even a
  whole-form save resending it) is never newly refused; a part never offers
  "Add part". `addItem` returns `{ refusal }` instead of an id when refused.
- **B5.** `isolate` wraps each line of an owner value separately (a newline
  ends every bidi isolate) and leaves a line the owner already isolated whole.
- **B6.** The new `direction.test.ts` shapes require every data-title group to
  re-declare `textAlign: 'start'` — the AGENTS rule, now enforced: 30 groups
  gained it. The routine runner's segment group is centred instead (its screen
  is centred; 'center' points at no edge). Stage code and title render as one
  expression where they share a group.
- **Settings:** h2 sections, everyday controls first, prose (choices, review
  ownership, class commitments, NAS address notes, install steps, storage
  roles) in closed disclosures; the sync copy now says what `decideSync` does.

Where each family's proof lives (`npx vitest run <file> -t "<title>"`), and
what the base said:

- Route sweep, ac-1 (`tests/ui-conformance.browser.test.ts`, "every route
  reflows…"). `UI_BASE_ROOT=<checkout of 24a84be>` serves the base: **667
  failures** — under 44px 293 (Chromium 390) / 295 (WebKit 390) across 26
  route states; unnamed controls 15 per config (7 scheduling inputs and 2
  instrument names in Settings, report From/To, 3 New-routine selects, the
  item form's gusheh field); 0 h1 on Today's three states per config; B1 on
  Today's "Now in" card and both Repertoire pathway cards per config; reflow
  6/7 at 390 (the Insights table both windows, the Then-if-you-have-time
  reasons, WebKit's item form). Parts-open and block-in-progress states were
  added after that run. Final: 0.
- Direction measured, ac-2 (same file, "mismatched languages…"): base 8 per
  engine — QuickAdd name ltr, "14 days ago due", both Then reasons clipped,
  ":gusheh", the Farsi stage header left-aligned, "Study source:" touching its
  value (0px), the Insights body and the report line reordered. Final: 0.
- Direction shapes, ac-3 (`src/components/direction.test.ts`, "owner text and
  generated words…"), run on the base sources: **54** — data-title anchors 33
  (3 with no group, 30 not re-declaring start), generated words 5 (`due`,
  `gusheh:`, `Constraint:`, `Next:`, the fused `next:` title), label
  separators 15, instrument names 1 (QuickAdd). "each added shape fails when
  one fixed site is reverted" reverts one fixed site per shape in memory and
  asserts the shape reports it. Supported shapes and exclusions are written at
  the shapes; source scanning sees literal JSX only.
- Exported text, ac-5 (`src/domain/report.test.ts`): the expected base text
  was committed in dba8d2e, before `report.ts`/`questions.ts` changed; the
  output with only the added marks removed equals it byte for byte. Fixtures:
  a Farsi instrument, `عراق 3`, an English title with a comma and an en dash,
  a multi-line mixed question, an answer mixing scripts, a title already
  isolated. Insights, ac-4 (`src/domain/insights.test.ts`): approved wording
  written out for windows 7 and 30. Limits: these fixtures, not universal
  Unicode coverage; how a destination app renders U+2068/U+2069 is the
  owner's check (ac-14).
- Parent/part, ac-6 (`repertoire.test.ts`); family switch, ac-7
  (`itemFormValues.test.ts`); Settings, ac-8/ac-9 (ui-conformance); Close,
  ac-10/ac-15 (`post-practice.browser.test.ts`); midnight, ac-11
  (`tests/ui-date-refresh.browser.test.ts`, consumers: Lessons page and open
  lesson, Repertoire's two views, StageDetail's "for class"); palette, ac-12;
  fixture: `tests/fixtures/ui-refresh.json` (clock 2026-10-20 21:00 local).
- Owner packet (local review artefact, owner's choice 2026-10-23; images have
  no committed path in this lane). Folder:
  `/private/tmp/claude-501/-Users-Ehsan-workspace-active-practice-compass-lanes-20261022-refresh-the-ui-consistently-fix-confirme-3b19/03f50edb-f7fd-4f8f-b3a6-d703467acf11/scratchpad/packet/page/img/`, each pair `<name>-before.png` (base 24a84be, served via
  `UI_BASE_ROOT`) and `<name>-after.png` (this lane), same fixture, viewport
  and theme. The full 30+30 set is in `../../before/` and `../../after/`.
  It lives in a temporary directory: regenerate with `UI_PACKET_DIR=<dir> npx
  vitest run tests/ui-conformance.browser.test.ts -t "every route"` (add
  `UI_BASE_ROOT=<checkout of 24a84be>` for "before").
  - `today-chromium-390-light`: section labels in sentence case; the "Then"
    reason wraps instead of clipping beside a Farsi title; Details and row
    play are outlined, Start the one filled action; Today's order unchanged.
  - `repertoire-webkit-390-dark` (mixed-language list): "gusheh:" precedes its
    Farsi value (was ":gusheh"); pills and selects meet the 44px floor.
  - `item-chromium-1280-light` (mixed-language detail): "Study source:" keeps
    its gap from a Farsi value (was fused); semibold sentence-case labels.
  - `close-chromium-390-dark`: sans labels, 44px status pills and fields;
    "Why this date?" now explains in place (not in this frame).
  - `settings-chromium-1280-dark`: h2 sections, everyday controls first, prose
    in closed disclosures below; Active/Hidden reads as a state.

**AGENTS.md headroom (ac-17).** Base: AGENTS.md 31,880 bytes, profile with
CLAUDE.md 32,745 (23 spare). Condensing every section in place while keeping
each clause reached only 31,597 with this lane's new rules (~1.4 KB). The
owner then amended the lane twice (2026-10-23): mechanism, identifiers and
examples may move into subsystem docs, and ac-17's headroom is 3,584 bytes
(3.5 KiB) rather than 4,096, because nothing further could go without losing
rule content. A first slim rewrite of the moved sections narrowed or dropped
rules (unknown-provenance dates, the 10-minute work floor, Restore and commit
steps, the branch-restriction wording, the Active alignment exception, among
others); a clause-by-clause check against the base restored every one before
this was final. Final at the first review: AGENTS.md 28,266, profile 29,131.
The sealed review then compared the moved sections clause by clause and found
binding constraints that had survived only in the docs; they are back in
AGENTS.md (vibration best-effort; one catalogue resolver; never rewriting an
instrument for a binding; a run freezes its segments; wall-clock elapsed;
another term's spelling refused; Decisions/Skips/deletions persist; the NAS
publisher token separate and only in the NAS runtime; no course graph, inbound
door or schema change; eligibility = stable, due, not yet advanced today;
build/swap share `isProactiveCandidate`/`candidatePool`; warm-up from familiar
easy items; each item revalidated at start; reseeding never adds a stage to an
EXISTING pathway, the slim wording having said "never adds a stage"). Paid for
by wording only: the intro sentence, the budget line's parentheticals, the
roadmap line's repeat of the do-not heading, the quick-add step titles and
Today's routine labels (both in their code), the `digest` error quoted in
short, and the reason after "never isolate the element a group resolves from".
Final: AGENTS.md 28,304, profile 29,169 (3,599 spare).
Disposition:
- *Moved* under "Rules in full" (this lane's condensed wording of the base
  rules, every clause kept; hands-free practice keeps the base wording):
  Pathways, routines and repertoire → `docs/repertoire-experience.md`; the
  Setar archive → `docs/setar-archive.md`; Courses → `docs/cgs-course.md`
  (Khonyagar's doc points there); Review scheduling and the Session Plan →
  `docs/scheduling-evidence.md`; Hands-free practice →
  `docs/setar-practice-reliability.md`. AGENTS.md states each of their rules
  as a short binding line and points to the doc; identifiers that are only
  mechanism live in the doc.
- *Condensed in place* (wording only, every clause kept): every other section.
  Dropped as rationale, not rule: "(both orders fit above the fold)", the LAN
  example of an insecure context, "(clock, block, result, review, SM-2)".
- *Added*: `isolate`, the data-title/separator/one-isolate direction rules,
  instrument names in every file, `partRelationRefusal`,
  `dropUnshownIdentity`, `useDecisionNow` screens, in-place "Why this date?",
  the close draft, the UI conventions line; the closed Direction open-gaps
  bullet is gone (both gaps closed here).
`tests/ui-guidance.test.ts` checks the headroom and that every added,
reworded and restored rule (and each pointer) is present;
`tests/agent-context.test.ts` is unchanged. Its 3.5 KiB floor is this lane's
acceptance, not a standing budget: a later lane that needs the room revisits
it with the owner.

**After the sealed review (2026-10-23).** Five families, each closed at its
choke point and proved by a seeded revert:
- *One observation per block while Close is held.* Active's "Observation for
  this block" now edits the held draft's observation (`editHeldObservation`)
  instead of a second value Close chose between; ac-15 types on Close, edits
  on Active, and saves both. Consumers checked: CloseBlock restore/Back/Save/
  Discard, ActiveBlock's editor, `setSessionNote` (still used when no draft
  is held). Ceiling: after Back those edits are in memory only, so a reload
  loses them, where before they reached the persisted `active.note`; reload
  recovery of the draft is outside this lane.
- *The phone floor reaches every control.* A checkbox is tapped through its
  label: `label:has(> input[type=checkbox])` gets 44px (the one unlabelled
  site, Keeping fresh, now wraps its row in a label), InstallHint loses its
  inline 28px. The sweep measures a checkbox's label and now visits the
  install hint, routine fitting, a new routine's segment, a course's missing
  levels and a shipped pathway's missing stages (two stage-less fixture
  pathways); the Setar setup journey asserts its checkboxes. Revert: 14
  failures across both phone engines.
- *Row play buttons are outlined.* StageDetail unit and routine Start,
  PathwayDetail routine Start, ItemDetail's suggested part, the running
  plan's segment Start. The sweep fails any filled small play button and now
  visits a running plan and a work with parts; revert: 15 failures. Exposed
  on the way: ItemDetail's suggested-part reason truncated past main; it
  wraps now.
- *Rules stay loaded.* Above; every restored phrase joined `LANE_RULES`.
- *The packet.* Above, as a local folder.

Follow-ups (release valve): the plan picker reads "Your — session" when the
session instrument is unresolved after Overview (pre-existing); `goTo`'s no-heading branch now has no live page to
exercise (every route has an h1); many list titles still truncate rather than
wrap (Elsewhere rows, routine names); Settings' `.toast` stays fixed.

## Works get real plan time; sound and updates recover; practice revises the item (2026-10-14)

One lane (contract 20261014-…-d492, issue #51). Five owner reports met in the
practise → close loop, the plan that feeds it, the routine beside it and the
banner over all of them; none needed a schema change.

- **Plan floor, not an instrument rule.** `allocateMinutes` floored every
  segment at 2 minutes whatever the material, pinned the warm-up at
  `round(B × 0.12)` and let review overflow land in the cool-down, so Setar's
  familiar gushehs got 2-minute warm-ups and 11–25-minute cool-downs. Owner
  decision: a whole work (`isWork`) gets at least the existing 10-minute
  standard block in a multi-segment plan, on every instrument; drills keep 2;
  fewer, longer segments; no new setting. The optional roles never exceed
  their share and never carry overflow, which goes to deep and lesson work
  first. Rejected: a floor on warm-ups only, a Setar-keyed floor, leaving the
  overflow path (each fails `plan.test.ts`). Drill-only plans keep the old
  allocator's literal minutes wherever no role absorbed overflow.
- **Sound: a fresh context at every readying tap.** Reverses the 2026-10-05
  "one page-lifetime context". A context can report `running` and be silent,
  or stay `suspended`/`interrupted` past resume(), after a long idle; reusing it
  kept the cue silent until the app was reopened. Every Start, Resume, Test
  sound and Turn on sound now closes the page's context and creates and resumes
  a new one inside the tap. Rejected: renewing only when `closed`, or at a
  boundary (outside any gesture).
- **Updates: the app owns its registration.** workbox-window's banner offered
  an update with nothing waiting on an uncontrolled page (Reload did nothing)
  and reloaded other windows. `appUpdate.ts` registers once per page, offers
  only when this window runs older code (an uncontrolled page checks whether a
  worker precaches its own entry chunk), and reloads only the tapping window,
  once. A route whose code an update removed (its import failed AND the app
  now serves another entry) shows the offer in its place, never an automatic
  reload; any other import failure is the page's own error and surfaces as
  itself. On /close the offer waits unless the close screen's own code is gone.
  The stamp is the last commit that changed a build input
  (`scripts/app-version.mjs`), so records-only pushes publish byte-identical
  files and no offer. Rejected: keeping workbox-window with a reload fallback;
  a HEAD stamp.
- **Close revises Status, Primary focus, Current effort** behind one collapsed
  line, by key presence in the block's one write; the review is decided from
  the item as practised. Personal priority stays on the item page (owner).
- **Routine complete captures** a result and one line per recorded item onto
  that run's own blocks, after the minutes are saved; it never reaches a
  review. A full close per routine item was rejected as turning one finish
  into several forms.

Where each family's proof lives (one named test each; run it with
`npx vitest run <file> -t "<title>"`), and its limits:

- Plan floors and role shares: ac-1 in `src/domain/plan.test.ts`, on committed
  synthetic fixtures (Setar, Tar, Guitar, parts, Tar plus one work) swept over
  every budget, warm-up share and review window, through build, Remove (once
  and twice) and Swap; numbers in `docs/scheduling-evidence.md` §5. Limit:
  synthetic libraries — the owner's own is ac-14.
- Sound: ac-2 (`practiceCue.test.ts`) and ac-3 (`practice-cues.browser.test.ts`),
  `docs/setar-practice-reliability.md` §1b and §6,
  `node scripts/check-setar-practice-families.mjs --mutations`. Limit: a fake
  context proves its lifecycle, never audibility (ac-13).
- Updates and stamp: ac-8 (fake container), ac-9 and ac-10 (real builds on a
  local server, both engines), ac-11 (a temp git repo). Limit: no Pages CDN,
  no installed iPhone (ac-12).
- Close edits: ac-4 through the store's real `closeSession`; ac-5 in browsers.
  Routine capture: ac-6 and ac-7. Their readers: `docs/scheduling-evidence.md` §6.

Red on base (ee7a091): ac-1 — "Setar … 12 min … s-shahnaz is a work: expected
2 to be ≥ 10"; ac-2 and ac-3 — `docs/setar-practice-reliability.md` §1b; ac-9
— row A times out waiting for the Reload's load, row C reloads the other window.
The base cannot run the others: ac-4–8, ac-10 and ac-11 drive what it does not
have (`itemEdits`, `captureRoutineResults`, `appUpdate.ts`, the stamp module).

The named partial fixes, each applied alone to a clean tree at 0b6e065 and run
against only its acceptance test (restored with `git checkout` after). Every
one FAILS:

| Partial fix (exact change) | Test | Fails with |
|---|---|---|
| Floor on warm-ups only (`buildSessionPlan` passes 2 for every other bucket) | ac-1 | Setar 12 min: "s-l1 is a work: expected 6 ≥ 10" |
| Instrument-keyed floor (`segmentFloor` only for `setar`) | ac-1 | Guitar 12 min: "g-piece2 is a work: expected 3 ≥ 10" |
| Overflow still into the cool-down (cool-down capped at 25, in the overflow list) | ac-1 | Setar 120 min: "cool-down: expected 25 ≤ 13" |
| Renewal only when closed or at a boundary | ac-2 | the 2026-10-14 mutation run (`docs/setar-practice-reliability.md` §6) |
| workbox-window kept with a reload fallback (`useRegisterSW`, `updateServiceWorker(true)` then `location.reload()` after 1.5 s) | ac-9 | row A, V2 found early: no offer (Chromium, 20 s timeout) |
| Automatic reload when a route's code is missing (`location.reload()` in `routeCodeMissing`) | ac-8 | "expected [ {offer: true…}, 1 ] to equal [ …, 0 ]" |
| Offer on a first install (every worker read as newer) | ac-8 | "own first install: expected true to be false" |
| HEAD-based stamp (`git log -1 HEAD`, no pathspec) | ac-11 | ".prismatica/records/change.md: expected '2020-03-02·8bd935f' to be '2020-03-01·e4d7e81'" |
| Review computed from the edited item (`computeReviewOutcome` given `applyCloseEdits(item, …)`) | ac-4 | "auto · status suggested · focus set · effort changed · save · edit present" |
| Routine annotation by item instead of block (a capture applied to every block of its item) | ac-6 | "run-A · worse · observation" — a block outside the run changed |

## Browser journeys wait on events; CI and the Gate are bounded and run once (2026-10-08)

One technical lane (contract 20261007-…-0e6c, issue #49). Four families had failed
lanes that never touched them. Each is now held in one shared place and proven by
a discriminating test; the planner's account was validated, and where it was
wrong, measured instead.

- **Navigation: the planner's mechanism was refuted; the hazard was the current
  route.** Measured with `delayPagesMs` in both engines: on a `page.goto` hop React
  hides the outgoing page behind the Suspense fallback (`display: none`), so the old
  visible-nav wait already held through a lazy load. The outgoing page stays
  VISIBLE only in the transition a tap starts. What failed was `goTo` to the route a
  tap had just opened: in WebKit that is a full document load, which aborted the
  write the tap issued. The layout journey's CI failure (`webkit@1280px: expected 0
  to be greater than 0`) reproduced in 4 of 4 runs with slow storage and the old `goTo`.
  A one-off audit found 44 such call sites (about 100 calls) in 11 journeys. `goTo` now refuses
  the current route, and returns once `main` is visible and its h1 has been replaced
  (element or text; a page with no h1 by its text). Two URLs with one heading pass
  `arrival`, which must be the destination's own: `goTo` refuses one the page being
  left already shows, before navigating. That holds by construction: an arrival
  both pages show proves nothing about which one it matched. A real-browser probe
  did not reproduce an early return (the role locator skips the heading hidden
  behind the Suspense fallback); the refusal does not depend on that. A read helper that may already be on its page uses `show`. It is opt-in,
  for a page already settled, and it is not the rejected no-op: `goTo` itself still
  refuses, and a tap followed by a navigation still waits for the tap's arrival. Rejected:
  a no-op same-route `goTo` (hides the hazard), and a required arrival on every call
  (the heading signal held in every case probed).
- **Persistence: `reload` waits on a barrier, never 400 ms.** An empty readwrite
  transaction over every store, opened outside the app, completes only after every
  earlier readwrite transaction (scheduling across connections). Proven in both
  engines by `delayStorageMs`, which holds the app's own writes open N real ms. It
  captures `performance.now` before `page.clock` fakes it, and it disables Dexie's
  explicit `commit()` on held transactions, which otherwise ended the hold. The
  barrier cannot see a write not yet ISSUED. The effect-claimed `signalledThrough`
  marker is therefore read through `persistedUntil` until it is exact: the Gate's
  `{"ctorThrows":true}: expected undefined to be 1`. That one did not reproduce
  locally under slow storage or 20x CPU; the wait is right regardless. The two local
  `until` pollers now go through `persistedUntil` and keep their timeouts. A test
  that writes the store directly while sync is connected first lets the reload's
  on-open sync finish (`syncNow`), or that sync writes the valid database back
  over the bytes (seen under slow storage once a racy branch read was ordered).
- **Waits are events, by construction.** `tests/journey-waits.test.ts` parses every
  `tests/*.ts` (the journeys and the harness) with TypeScript, so quoted `//`, `)` and regex text
  cannot hide or end code; a regex scan let both through. Every rule is
  deny-by-default: any timer reference (page scripts included), any loop that
  awaits, a state read (`count`, `is*`) asserted at one instant unless the
  assertion passes only when the thing is absent, the same read outside an
  assertion, every absence wait, and raw hash `page.goto`. One evaluation decides
  both directions: the matcher is run on what each read returns when the thing is
  absent (`isHidden` true). A pattern list missed `isHidden` polls, `[false,
  false]` and `toBe(undefined)`; a swallowed wait is a timer when the thing never
  comes (daily-practice's one now fails loudly). The guard holds a FINITE
  recognition contract, written once in its header: the files it scans, the name
  spellings it reads (members and keys whose name is static text: escapes
  cooked, `+` and `${}` folded from literals; timer names and hash URLs by a
  string's runtime text), the judgements it makes, and an `EXCLUDED` list of
  classes it does not check (a name piece held in a binding, a computed call
  outside an assertion, reflection, an aliased `expect`, an imported helper's
  meaning…), which are unchecked, not proved safe. An unknown name fails closed
  in an assertion, a poll, a destructuring key and wait options. So does an
  expected object's `__proto__` key in any spelling: JS makes it the prototype in
  one spelling and an own key in another, and assigning it as a key dropped its
  leaf silently. Every cell it leaves unchecked names its excluded class. Its test derives every spelling ×
  position cell's verdict from that policy alone; breaking a shared reader (member
  keys, destructuring keys, `+` folding, page-script escapes, option keys) fails
  its whole column. Why a contract: closing one more spelling per review kept
  leaving siblings open, and "every spelling" has no end. The stopping rule: a
  counterexample blocks only if it is in a supported class and gets another
  verdict, or it is a real journey that is unreliable; an excluded spelling
  alone is a possible extension.
  Its ledger says why each exception
  stands and how many sites it covers. 44 positive reads
  became `expect.poll` with the same matcher. Two polled negatives that followed a
  positive arrival became point-in-time reads. Element disappearances became
  `waitFor({ state: 'detached' })`: the slow-storage run showed a 1 s default poll
  is a timer, not an event, wherever a write precedes the change. The three polled
  value changes left are ledgered as disappearances after presence. A sync is
  awaited to completion (`syncNow`, Sync now enabled again) before its message is
  read. No wait now allows longer than the harness's existing event waits:
  `connectSync` already gives the same Sync-now-enabled signal 20 s. The 1 s was a
  poll default that raced writes, not a chosen bound, and `waitFor` throws when
  its bound runs out, so no assertion was dropped. A negative claim first waits
  for a positive "finished" signal (a failed
  restore's "Import failed:", the tab bar after Save). The one left with no such
  signal uses the bounded `quietWindow`.
- **Runner: bounded, aligned, once per ref.** Jobs are bounded at 20 min and the
  browser install at 10. Node 24 everywhere. CI runs on branch pushes and dispatch
  only, so the Gate is the one pull-request run. Superseded runs cancel, grouped by
  workflow (deploy: one at a time). Deploy's check is CI's steps exactly. A
  dispatch-only drill points the Azure mirror at 10.255.255.1, an address that drops
  packets so the connection hangs as the dead mirror did.
- **Mirror failover: apt's own was disproved, so apt never meets a dead mirror.**
  The first drill (on 6102560) ran with `Acquire::http(s)::Timeout 10` and
  `Acquire::Retries 3`. apt skipped Azure's InRelease, took it from
  archive.ubuntu.com, skipped a burst of noble-updates indexes, then printed nothing
  until the 10-minute bound. The 2026-10-07 incident (Gate run 37683025060
  attempts 1-2, CI 37683025087 attempt 1, apt defaults) shows the same sequence and
  the same silence, cancelled by hand at 39 and 55 min. So the timeouts neither
  caused the hang nor cured it, and they are gone. Before the install, each mirror
  in the image's mirror+file list must serve its suite's InRelease within 5 s
  (curl's own bound), or it is left out of the list. If none answers, the list
  stays and the step bound is the guarantee. `ci-browser-setup.test.ts` runs that
  step against a hung, a refused, a suite-less and a live local mirror.
  Rejected: a longer bound or more apt tuning, because the hang has no end to wait
  for. Known limit: a mirror that is alive but slow passes the probe. On
  2026-10-01, Azure served 125 MB at 129 kB/s in 17 min, which would now end at
  the 10-minute bound.
- **Measured locally** (Mac, 12 cores, Node 24, the Gate's `vitest run
  --reporter=json`). Before: 145 s in parallel, 723 s single-threaded (a lower
  bound: that copy had no git checkout, so the 4 rollback journeys failed fast).
  After: 122-127 s in parallel, 566-569 s single-threaded, 516/516 every time.
  Also green: 3 shuffle seeds, 12 busy loops of host load, slow storage
  everywhere (341 s), Chromium at 20x CPU (the 80 tests in tests/), and those
  80 tests 10 times over. The GitHub step timings and the drill on the fixed head
  are observed after ship, never recorded here.

## Setar review and archive lines, visible choices, and Repertoire search typing (2026-10-07)

Five reports, one heavy lane (contract 20261007-…-039e, issue #47).

- **A line embedding values is ONE isolate.** Review Setar setup and Refresh
  Setar archive built "Kind: before → after" and "composer — yours: X · archive:
  Y" as sibling isolates. Each resolved its own direction correctly — all the
  ledgers checked — but beside a Farsi title the group is RTL, and an RTL
  paragraph lays sibling isolates out right to left: label at the far end, arrow
  pointing at the old value. Chosen: one inline `dir="ltr"` isolate per line,
  each value nested in its own `dir="auto"`, start-aligned in its group. The
  attention list was a flex-row `<li dir="auto">`; flex order follows the row's
  direction, so it is one LTR line too. Proof is geometric (the order on screen,
  both engines), never computed direction; the static shape is banned in
  `direction.test.ts`. A list of whole metadata pieces with separators OUTSIDE
  the isolates is not a line and keeps its group's reading order.
- **`aria-pressed` alone was invisible.** No rule styles a pressed `.btn`, so
  Keep my value / Use archive value flipped the attribute and nothing on screen.
  Rejected: a global `.btn[aria-pressed='true']` rule (at 0,2,0 it overrides
  `.btn-primary` on existing pressed buttons). Chosen: opt in by class — the
  existing `.option.selected` (weight as well as colour), `btn-primary` for
  SourceChoice — and a source guard pairing every `aria-pressed` with a class.
- **An answered archive question stays on screen** (agreed while planning). The
  plan reports `answered` beside the open `questions`, so preview, re-preview and
  commit read one source; "N to decide" still counts only open ones; a link whose
  target no longer qualifies is stale and the question opens again. `questions`
  kept its meaning because the store's rebase check reads it. Review found an
  answer vanishing when its candidates moved (a rename via sync) while Apply
  still executed it; every ACTED-ON decision is now reported, flagged
  `ambiguous: false` when it would no longer be asked. Rejected: calling such
  a decision stale — its target still qualifies, and the archive decision
  semantics (what is stale) were not this lane's to change. Clearing such a
  row first dropped the decision, so the refresh took its unasked default
  (added the piece, adopted the one class left) — a write after "a cleared one
  writes nothing" (ac-4; review). Chosen: Clear sends `clear-item` /
  `clear-lesson`, which keeps the question open with its live candidates and
  writes nothing; it can never be stale. Rejected: narrowing the guarantee in
  copy (the contract was not amended).
- **A difference row was read, not misapplied** (owner testing). The writes were
  right; "gusheh — yours: — · archive: X" used one dash as separator and empty
  value, and a choice changed no count ("will update 0" either way). Chosen: the
  setup review's grammar ("Field: none → X", item-form field names), intros
  saying Apply writes only rows set to Use archive value, the summary saying
  "will set N fields to the archive's value" before Apply and "set" after
  (component-side, by `decisionMatchesSuggestion`; a zero "update" count gives
  way beside it), and the rows start-aligned like the rest of the section
  (`.list-row` had centred them). Rejected: relabelling the buttons (the
  contract names Keep my value).
- **A gusheh name is offered only to a gusheh.** Every one of the owner's
  standing differences was a legacy درامد/چهارپاره item, imported as a composed
  piece, offered the registry's gusheh name. Taken, it left a composed piece
  with a name the item form hides ("Gusheh (radif only)") and cannot clear. The
  registry derives that name from its kind reading, and the kind is Review Setar
  setup's question, which writes kind and name together (each of those items
  has that row). So the plan offers `gusheh` only where the item IS a gusheh,
  standing or fresh; other fields are offered as before, and nothing already
  written is touched. Rejected: Use archive value also changing the kind (a
  second door to setup's decision) or showing the field on composed pieces.
- **Repertoire search was a real, rare defect.** The box showed the URL's query;
  the router renders a URL change in a transition, and while one is pending React
  restores a controlled input to its last rendered value — "pishdaramad" became
  "phdrmad" at 20x CPU slowdown. Rejected: router-wide `useTransitions={false}`
  (changes Suspense for every lazy route). Chosen: the box holds what was typed;
  it follows the URL only when the rendered query has caught up with a live URL
  that says something else (back/forward, Clear filters), never from an effect.
- **The facet select lags the URL, by design** (post-seal, PR #48 Gate). The
  search proof read the Composer select straight after a URL-only wait; on a
  slow runner the render was still pending, so React held the select at its
  last rendered value (`''`) while the URL and the box were right. Nothing is
  lost — every write reads the live URL (c4506c6) — so the test now polls the
  select, as every other rendered read does. Rejected: a typed-value mirror for
  selects like the box's (no lost input to fix; a stale choice is replaced on
  commit). The same Gate's practice-sound failure is a separate, out-of-scope
  race (a persisted read before the effect-driven marker lands), for its own lane.
- **The line-441 failure was a test race, not a product bug:** after a pathway
  card click the stage locator could resolve to the OUTGOING card's caption until
  the lazy page committed. Journeys now `arrive` at the destination's own heading;
  `delayPagesMs` holds each page module's first load to make the window visible.
- **No CI change.** Node 20 actions already run forced on Node 24 and pass;
  `prismatica-gate.yml` is generated; Playwright 1.63 supports Ubuntu 26.04.
  Revisit only if a run on the new image fails.

## Setar archive recovery, owner metadata authority, portable terms and a gesture-primed cue (2026-10-05)

Seven owner reports, one lane (contract 20261005-…-e964; proof map in
`docs/setar-practice-reliability.md`).

- **Session 40 was a declaration gap, and it exposed a real attribution defect.**
  The two scores name pieces PIECES.csv does not declare, so they are excluded —
  intended. But the scanner checked roster trust only against files that SURVIVED
  the registry and type filters, so an unregistered named file vanished before the
  check and an unnamed demonstration could spread over a roster the folder plainly
  disagreed with. Every role-named piece now counts against the roster first.
  Deleting Class 40 had persisted a session suppression; nothing could lift it
  except a test. **Restore lifts one exact `{kind, ref, itemId}` tuple** — matching
  kind and ref alone also lifted sibling item-scoped hides.
- **Session 1 was not a resolver defect.** RENAME-LOG.csv stops at `ضبط-کلاس-N`; the
  files are now `نمونه-N`. Without the owner's three continuations the old names
  stay "not described" by design. Nothing pairs files by number, size or similarity.
- **Ongoing intake stays source declaration, never code.** Rejected: a per-session
  worksheet, a registry editor, a persistent attention ledger. Chosen: a read-only
  `--attention` mode of the SAME scanner that drafts against the registry's actual
  header (the real file has ten columns; an eight-column positional append would
  misplace `sessions`) and amends one cell of an existing row, every draft
  UNCONFIRMED. The registry stays the identity and roster authority.
- **The accepted graph is the metadata baseline.** Every unequal field was
  offered on every refresh, so `بسته‌نگار` and `ضربی` were challenged forever.
  Rejected: a ledger of answers. Chosen: offer only fields the registry CHANGED
  since the last accepted graph; accepting a graph settles the offer; standing
  differences are opt-in (Review differences). `(قطعه)` never improves a named
  form; a gusheh spelling is never normalised. **A label was being used as a
  premise** (the UI passed the displayed name) — decisions now carry the typed
  value, its term meaning and the exact proposal; the test that endorsed label
  fallback was corrected.
- **`studySource` is the only new saved shape (schema 16).** Optional, absent =
  unknown legacy evidence, `''` = none declared, wrong types refused at every door;
  index `version` stays 1 because the field is additive and the old decoder ignores
  it. v15 readers refuse v16; deploy the app before the NAS scripts.
- **The cue was structurally silent where autoplay is enforced.** Each boundary
  built a NEW AudioContext inside an effect, never resumed it, and leaked it; a
  StrictMode remount cued twice because the marker setter wrote unconditionally.
  Recorded before any change. Chosen: one page-lifetime context primed only inside
  Start/Resume/Test/recovery taps (the store's start and resume actions, called
  synchronously by every door), a compare-and-set marker claim keyed by the clock's
  own start, and routine cards that start the run inside the tap — a bare routine
  URL now asks for Start. Rejected without new evidence: forcing an audio-session
  category, silent background audio, louder gain as a permission fix, push or
  notifications. Two pulses replace one 0.3 s tone; audibility is OWNER.
- **Native `<datalist>` is not a portable suggestion surface** (WebKit bug 305719
  motivates, does not prove, the iPhone report). One in-flow button list, no UA
  branch, no dependency.
- **Removal was always safe, just hidden** in the row menu; it now follows Add on
  screen. Deletion is never offered as the inverse.
- **Setar organisation is a selected review, not a migration.** Archive presence
  proves no learning, so Keeping fresh is never pre-selected; a declared radif
  source never decides kind (`چهارپاره-مرادخانی`); the partial radif catalogue
  proposes no reference — only explicit choices.

## AGENTS.md is a 32 KiB rulebook again; how its rules were found moved out (2026-10-01)

**Diagnosis.** Every Claude session loaded CLAUDE.md plus `@AGENTS.md` whole (245,482 bytes at
56789a8; Claude Code warns above its per-file threshold but does not truncate), and Codex reads
only the first 32 KiB of AGENTS.md by default, so it never reached the hard do-nots at byte
~42,700. The file grew from 10,838 bytes (2026-07-10) because most lanes listed AGENTS.md as a
required doc and appended how each rule was found. Prismatica's instruction-budget check (32,768
bytes per provider profile) was present and correctly wired, but it is a ratchet against each
lane's own baseline, not a ceiling: it arrived on 2026-09-27 with the file at ~246 KB, so it
grandfathered the debt and let a lane regrow up to its baseline; `prismatica doctor` only warns;
and a direct push to main is never checked. Nothing was missing or misconfigured. Landing under
32 KiB turns the same ratchet into a ceiling for every later lane, and `tests/agent-context.test.ts`
puts the same cap (plus the core loop, the hard do-nots, every `r-*` id, every restored
prohibition and every named path) on `npm test`, which deploy.yml runs on every push to main.

**Authoring rule.** AGENTS.md holds current rules only, each once, as an imperative plus where it
is enforced; a lane edits it only when a current rule changes. The why goes here, dated;
mechanism goes to the subsystem's `docs/*.md` or the enforcing code's comment. Review findings,
counterexamples, measurements and rejected attempts were deleted, not relocated: the full text is
`git show 56789a8:AGENTS.md`. No rule changed meaning and every dated owner decision kept its force.

**Prohibitions stay loaded.** The first pass left some agent-facing prohibitions only in a runbook
or a code comment, and review rejected that: a session that never opens the doc never sees the
ban. A sweep of all 25 baseline sections restored 83; a second review found six more, each a
rule whose main clause survived while a second negated qualifier did not (`nor`, `never merely`,
`never while`, `or ... by hand`), so the second sweep read the baseline for exactly that shape.
`tests/agent-context.test.ts` anchors all 89 phrases. The cost is headroom: the Claude profile is
now 31,926 of 32,768 bytes (842 free, down from 2 KiB), with each rule on one line. The cap still
holds in `npm test`; the next lane makes room by condensing in place.

**Disposition.** Lines are 56789a8's AGENTS.md. "A:" is a heading in the new AGENTS.md, which
holds every agent-facing prohibition of that section; the other homes hold only mechanism. Every
row also dropped its review narrative, which the dated entries below already record.

| Baseline section (lines) | Rules now live | Dropped as stale |
| --- | --- | --- |
| The one rule above all (6-18) | A: The core loop | - |
| One canonical home, v13 (19-160) | A: Practice information has one home per kind (incl. never a ref an effect mirrors); `practiceInformation.ts`, `ItemNotes.tsx` (editor), `backup.ts` and `io.ts` (attachment doors) comments | - |
| Keep admin overhead low (161-167) | A: Quick start, low admin | - |
| Prioritise the quick-start flow (168-183) | A: Quick start, low admin | - |
| Today is a session workspace (184-217) | A: Today is a session workspace (owner decisions 2026-08-28, 2026-09-11) | - |
| Review actions (218-300) | A: Closing a block and review actions; `CloseBlock.tsx`, `format.ts` comments; due-review row in `Today.tsx` | - |
| Nothing replaces an unfinished session (301-424) | A: Unfinished practice is never replaced; `practiceSession.ts`, `backup.ts`, `githubSync.ts`, `App.tsx` (deferred retry), `useStore.ts` (`installDatabase`) comments | - |
| Practice totals (425-455) | A: Practice totals; `selectors.ts` comments (balance denominator) | - |
| Hands-free practice (456-573) | A: Hands-free practice (incl. audio never unlocked on the practice screen); `screenAwake.ts`, `useScreenAwake.ts` (audio, gesture unlock), `practiceSignal.ts`; secure-context table in docs/setar-archive.md §5 | - |
| Hard "do nots" (574-603) | A: Hard do-nots; A: Device, sync (Sync); transport steps in `syncEngine.ts`, `gitRemote.ts` | - |
| The Pathway is a trust anchor (604-811) | A: Pathways, routines and repertoire; docs/repertoire-experience.md (reader/writer matrix, source kinds, the three views, URL state, grouping); seed list in `pathwaySeed.ts`; `routines.ts`, `useStore.ts`, `RoutineRunner.tsx`, `musicTerms.ts`, `pathwaySeed.ts` comments | - |
| Lessons and the deadline exception (812-846) | A: Lessons, the agenda and NAS references; `recordings.ts` (resolver); `Lessons.tsx` (class number, video-first order) | The one-tap Setar class import and `npm run scan:setar` regenerating `SETAR_CLASS_SESSIONS`: replaced by Refresh Setar archive; `setarClasses.ts` is a frozen ledger (docs/setar-archive.md §6) |
| Lesson commitments and questions, v12 (847-998) | A: Lessons, the agenda and NAS references; A: Architecture and tests (hydration); `lessonAgenda.ts`, `migrations.ts`, `useStore.ts`, `App.tsx` comments; `ClassQuestions.tsx` (exports, refused clipboard) | - |
| Persian text, direction-aware (999-1636) | A: Direction-aware text (incl. `dir` written literally, never computed); A: Architecture and tests (WebKit harness); `direction.test.ts` ledgers and comments (headings, lone titles, label-first rows, the two `UNEXEMPTED_PHRASE_ALLOWLIST` exceptions with reasons); `farsi.ts`; `tests/practiceBrowser.ts` | Eleven findings' narratives and the scanner's own bug history (fixed in `direction.test.ts`) |
| Everything the app already knows (1637-1747) | A: Material reaches you where you are (incl. never a panel, viewer or dashboard; nothing touches a minute, the wake lock or an announcement); composition order in `itemFiles.ts`; `recordings.ts`, `selectors.ts` comments; Files list in `ItemDetail.tsx` | - |
| The Setar archive is a SOURCE (1748-2225) | A: The Setar archive is a source (incl. the scanner's symlink, read-failure and rename-loop bans, roster, alias and blob bans); docs/setar-archive.md §2, §5, §6; `scan-setar-classes.mjs`, `sourceArchive.ts`, `sourceReconcile.ts` comments | - |
| A COURSE is reference data in code (2226-2638) | A: Courses are reference data in code (incl. scanner never reachable from runtime; contrast cards never a viewer, flashcard player or deck list; a preserved key never goes merely to the lower ordinal); docs/cgs-course.md §2-§6 (routine proportions §4); `courseSeed.ts`, `pathwaySeed.ts` (offered defaults), `routines.ts` (`fitRoutineToMinutes`) comments | - |
| The Khonyagar Tar course (2639-2717) | A: Courses are reference data in code; docs/khonyagar-course.md | - |
| Review scheduling (2718-2881) | A: Review scheduling stays explainable; docs/scheduling-evidence.md §6-§7; `scheduling.ts`, `format.ts` comments | - |
| The Session Plan (2882-2994) | A: The Session Plan is a view over real blocks (incl. no "optimal" claims; the running plan never in `PracticeDB`, sync or a backup); docs/scheduling-evidence.md §1-§5; `plan.ts`, `SessionPlan.tsx` (day staleness) | - |
| Device & infrastructure (2995-3072) | A: Device, sync and infrastructure (incl. no viewport restore while short or zoomed); docs/nas-topology.md; `viewport.ts`; `vite.config.ts` (CSP, base, prompt-mode worker, build stamp); `Layout.tsx` (equal tabs, scroll to top, per-route widths with `global.css`, which also holds the fonts); `App.tsx` (sync triggers); `Settings.tsx` (sync status, restore); catalogue row grid in `global.css` (`.stage-unit`) with its one status line in `StageDetail.tsx`, detach under Connected to in `ItemDetail.tsx` | - |
| Colour is checked by a test (3073-3092) | A: Architecture and tests; `contrast.test.ts` comments | - |
| Architecture rules (3093-3138) | A: Architecture and tests (incl. components never rebuild domain objects by hand); per-version detail in `migrations.ts` | - |
| Tests are not optional (3139-3180) | A: Architecture and tests; `vite.config.ts` (journeys run inside Vitest); `tests/practiceBrowser.ts`; fixture roles in the journeys' own comments | - |
| Roadmap items are allowed (3181-3186) | A: Architecture and tests | - |

## NAS tooling changes only what it can prove it wrote (2026-10-01)

On 2026-09-30 `scripts/deploy-nas.sh` ran `rsync --delete` into `/Volumes/web/practice-compass`,
which reached the owner's media tree; Synology Drive carried the deletions to `/Volumes/Sandisk`.
The cause was not one bad default but a family: every tool near the media trusted a path's NAME,
and on this setup SMB shows a server-side link as an ordinary folder, so no check on the Mac can
see one. `docs/nas-topology.md` is the measured map.

- **One invariant for every writer near the media.** A repository tool changes only what it can
  prove it wrote — by content it wrote, never by a path — never deletes, never writes inside what
  it reads, and never reports success without having run. Only the owner writes media.
- **The mirror is kept, not retired.** It is the only HTTPS route that puts an unmerged build on
  the phone. `scripts/nas-mirror.mjs` replaces `deploy-nas.sh`, and `npm run deploy` is gone on
  purpose. OWNERSHIP IS POSITIVE: a folder the tool created, or one holding its marker whose claims
  journal lists every path it ever created there. An existing folder without that marker is
  refused even when empty, because "empty" proves nothing — the empty `session-40` folder is
  exactly that shape. `realpath` and the media-marker check are defence in depth, never the proof.
- **No deletion at all; every write an atomic replacement of a claimed path.** Deletion and
  write-through are the only ways a tool here can destroy something. An exclusively created
  (`wx`) temp, folders checked with `lstat`, then a rename that replaces the ENTRY, so neither a
  symlink nor a hard link standing there is written through. Stale hashed assets cost nothing,
  so old files simply stay; the owner deletes the folder they created to start over. Temps are
  journaled BEFORE they are created, which is what lets an interrupted publish finish on a re-run
  instead of locking the owner out. An identical publish writes nothing at all.
- **Scanner guards stay inline.** The NAS job is installed by copying exactly three files, so no
  shared module. Each scanner refuses, before reading the source and again before writing, an
  output that real paths (NFC-normalised; `realpathSync.native`, which alone canonicalises case on
  macOS) place inside its root, an existing file it did not generate, and a link. The course
  scanners resolve their default output from the script, never the CWD, and no longer run on
  import.
- **Direct-run detection by REAL path.** `import.meta.url === pathToFileURL(argv[1])` fails through
  a symlinked folder (DSM's `/var/services/homes` and `/web` are links), so the unattended indexer
  would exit 0 having done nothing. In `publish-setar-index.mjs` only that line and the two import
  specifiers it needs changed. `run-setar-index.sh` no longer creates its work directory: a
  guessed directory could land anywhere a mount resolves.
- **App flows get proofs, not changes.** The injected CSP gives the app no channel to a NAS origin,
  and a narrower index from a partial restore is reversible without touching an owner record.
  Both are now pinned by tests.

Residue review of the previous lane:

- **Kept**: More → Keyboard trace (the fallback diagnostic if the installed-app keyboard check
  fails), the viewport guard, the standalone `100vh` shell and the `interactive-widget` meta —
  together the configuration the owner passed (ac-24). Removing any of them would re-open a
  question only the owner's device can answer.
- **Removed**: `removeCatalogItem`, a non-deleting alias with no production caller; its two test
  callers use `removeFromPathway`, the action the UI actually calls.
- **Replaced** by `docs/nas-topology.md`: every recommendation of, and warning about,
  `deploy-nas.sh`, and the stale topology and filename-normalisation claims.
- **Left out**, as different families with no new evidence of owner impact: Sync's raw error over
  plain http, QuickAdd/`insights.ts` instrument-name direction, and the unwired `readIndexFile`.

## Repertoire v15: shared terms, reference identity, calmer browsing (2026-09-29)

One lane, one end state: find music, understand it, take a suggestion into owned practice ONCE,
and return to practising. The shared structural causes were text used as identity, catalogue
identity coupled to editable placement, and browsing state held in three unrelated component
states. `docs/repertoire-experience.md` holds the before/after screens, the reader/writer matrix
and the proof route.

- **Terms are an overlay, not a seeded table.** Built-in Dastgāh/Form/Composer terms live in code
  under namespaced ids; `PracticeDB.musicTerms` holds only custom terms and edits of built-ins by
  the same id. So an empty list means "the shipped vocabulary, untouched", nothing is ever
  reseeded, and a shipped term added later simply appears. A field is ONE value — `{termId}` or
  literal text — never a label beside an id. Legacy text is never converted: "Shur" stays
  "Shur" and groups under شور through the resolver. The old `DASTGAH_RANK`, the form/dastgāh
  suggestion arrays and the term half of the transliteration table were folded into it.
- **Identity is exact; search is broad.** A curated alias is identity only when exactly ONE term
  claims it. Composites ("دشتی/شور"), substrings ("درآمد شور") and ambiguous spellings stay
  literal. `groupByDastgah` no longer strips an āvāz/dastgāh prefix or ranks by substring — that
  was fuzzy assignment; the prefixed spellings are curated aliases instead.
- **Reference ids are formed, not stored on entries.** The Guitar/Honarestān fingerprint
  (`khonyagarCourse.test.ts`) serialises every `CatalogEntry`, so ids come from
  `catalogReferenceId(stageId, key)`. The module order avoids a cycle: `referenceCatalog.ts`
  (types only) ← `courseSeed.ts` ← `pathwaySeed.ts` ← `pathways.ts`; `courseSeed` must never import
  `pathwaySeed`, whose top-level evaluation calls into it.
- **The binding lives on the item** (`catalogRefs`), because it must survive the item leaving its
  stage and a stage or pathway being deleted, and because several references may name one item.
  PRESENT means decided (an empty list is a deliberate "no"); ABSENT means legacy, resolved only
  from UNIQUE `stageId`+`catalogKey` evidence. The v15 migration persists exactly the unique ones,
  so a later move cannot lose them.
- **Remove from pathway hides; it never unbinds.** Built first as an unbind, it would have made
  the named Setar pathway offer عراق as untaken after the owner tidied the old mixed pathway — Add
  there would mint a duplicate. Hiding in that one pathway keeps the owner's intent and the
  shared identity.
- **Placing is not linking, and Add beside an unlinked placement asks.** Moving an owned item
  into a stage changes `stageId` only, so the suggestion beside it stayed untaken and Add minted a
  second copy of the same music. Merging the two rows on a matching title or gusheh was rejected:
  it would make text act as identity (progress, Play and Add would all follow a guess). Instead
  ONE list (`unlinkedInStage`) marks the placed row and holds Add (`planStageAddition`) until the
  owner links an item or chooses Add as a new item. Until then the two rows are honestly two units.
- **The native keyboard defect is measured on the device, not guessed at in the guard.** More →
  Keyboard trace (memory only) records what the device reports. The first installed-app trace
  showed a HEIGHT flip (`innerHeight`/`100dvh` 852↔793, all scroll offsets 0), so the guard's
  scroll restore cannot be the fix. The standalone-only shell height `calc(100vh +
  env(safe-area-inset-top))` was a candidate built on UNMEASURED readings, and the next trace
  refuted it (911, bar cut off). With every unit measured, `100vh` was the full screen on every
  installed-app line while `dvh` flipped, so standalone uses `100vh`; tabs keep `dvh`, which
  traced correctly. One change per trace, guard and `interactive-widget` untouched.
- **The Undo that deleted a "fresh" item is gone.** "Not practised yet" never proved an item was
  empty — notes, files, class links and commitments all arrive before a first block.
  `removeCatalogItem` stays only because an out-of-scope test calls it; it no longer deletes.
- **New installs start Setar on «سه‌تار · ردیف میرزا عبدالله»**; the old mixed pathway stays on
  upgraded devices and is offered on new ones. `seedPathways` (the pre-v3 legacy seed) is
  unchanged except for a fixed `LEGACY_SEED_TIME` — the migration chain may read no clock.
- **The radif reference is partial and unaudited against a printed edition.** It carries the
  Setar pathway's existing selections unchanged; entries the owner should confirm are listed in
  docs/repertoire-experience.md. Nothing was added or reordered on a guess.
- **Course sources are keyed only on proof.** A `course:<id>` key backfills only where exactly one
  source has the course's title AND kind; an unproven same-titled source is asked about, never
  adopted and never duplicated beside.
- **The keyboard guard decides from geometry.** The old guard returned while any field was
  focused, so "Done" with focus retained never restored the lifted shell, and it scrolled with
  timers. `viewport.ts` restores the document scroll only once the visual viewport is full height
  at scale 1, never touches `<main>`, and has no timers. It is proved against scripted geometry
  in both engines. The native iPhone fix (standalone shell `100vh`) PASSED the owner's ac-24
  check on build b5ec595, installed PWA and Safari, 2026-09-30 (docs/repertoire-experience.md).
- **"Practice list" keeps its name.** The plan spoke of "All practice items"; three existing
  journeys and AGENTS.md's canonical names use "Practice list", so the view kept it.

**After the first sealed review (same day).** Five families came back; each was closed at its
shared choke point rather than per counterexample.

- **Stored-binding validity no longer reads an instrument's name.** `validateReferences` refused
  a binding whose ref's shipped instrument KIND differed from the item's, with the kind derived
  from the instrument NAME (`seedInstrumentIds`). Settings renames on every keystroke and is out
  of this lane's scope, so a refusal there could only ever be silent — and renaming Setar to
  "Guitar" turned a valid database into one reload refused. The per-instrument ONE-holder rule
  stays; which instrument a suggestion is offered on is decided where a binding is MADE, against
  the pathway's own `instrumentId`. The ac-2 case that asserted the name-derived refusal was
  replaced by one asserting a rename leaves the database valid.
- **Every local identity write is checked against the reload rules first** (`identityRefusal`:
  friendly `bindingClash`/`sourceKeyClash`, then the validators themselves). A second keyed
  source for one course is REFUSED, never made room for by un-keying the other.
- **Undecided legacy evidence is settled, never dropped** (`settleLegacyEvidence`). Once an
  undecided item is decided it leaves the legacy candidates, so linking, moving or unplacing one
  of two candidates silently handed the suggestion to the other. The unique answer is decided
  before it moves; one of several REFUSES until the owner chooses (the existing candidate
  picker). Refusing — rather than a new "pending" field — keeps the schema as it is and adds no
  provenance layer. The mirror case is refused too: a link or an instrument move may not make an item
  the answer to a suggestion another item answers (or disputes) through legacy evidence. The migration binds only evidence in a stage of a pathway on the item's own
  instrument: a Setar item in a Guitar stage never showed as that stage's answer, and binding it
  is what made a baseline-accepted v14 file refuse.
- **Registry editors share one acknowledged-save hook** (`useAcknowledgedSaves`, `ui.tsx`), on
  the notebook's rules: Saved only for the carried draft, newer text re-written, outcomes keyed by
  record (a row moved by archive or removed by delete keeps its Try again), close only after
  acknowledgement, and Done resets. Deleting an already-deleted custom term rewrites rather than
  refuses, so its Try again is never a silent no-op.
- **Missing shipped stages are offered, not reseeded** (`offeredDefaultStages`), for every shipped
  pathway that is present; a course's levels stay the course action's. Their routines are not
  recreated — deleting a stage keeps them, so an absent one was deleted by the owner.
- **Pathway and stage return to the browse that opened them**, else to their own instrument's
  Pathways view (`pathwaysReturnPath`).

## The WebKit teardown race: six excuses, and why none could be proved (history, moved from AGENTS.md 2026-09-29)

AGENTS.md keeps the rules; this is the record of how they were found.

A THIRD, of the same kind, AND IT IS A RACE THE HARNESS CREATES RATHER THAN A BUG TO
EXCUSE. WebKit refuses a `fetch()` issued while the document is being destroyed and — on
GitHub's LINUX WebKit — reports it as an uncaught page error reading `"Fetch API cannot load …
due to access control checks"`, which reads exactly like a CORS problem and is not one. The
failing case arrives with NO `request`, NO route hit and NO `requestfailed` at all. It cannot
be reproduced on the Mac: macOS WebKit reports the same teardown as `requestfailed: cancelled`
with no page error, and a torn-down CORS PREFLIGHT as nothing whatsoever (measured, both). What
tears a document down is NOT every navigation: the app is hash-routed, and `page.goto` to a
different `#/route` is a same-document navigation in BOTH engines (a `window` marker survives).
Only a `goto` to the URL the page is ALREADY on differs — Chromium keeps it same-document
(firing `popstate`, so the router re-renders), WebKit performs a full document load. A journey
therefore never calls `goTo` for the route it is already on: ac-18 reaches Settings through
`openSettings` (More → Settings, the owner's own tap) and only `reload` loads a document. Making
`goTo` a no-op for that case was tried and REVERTED: Chromium's `popstate` navigation is slack
another journey's route wait relies on after an in-app navigation, and removing it made that
journey race under a full-suite run. The trap is documented on `goTo` itself.

**THE ANSWER IS TO REMOVE THE RACE, AND THE HISTORY OF TRYING TO EXCUSE IT IS WHY.** Six
versions of an excuse were built and every one of them could withhold a genuine failure:
a permanent set of cancelled URLs; a consuming time window (an unconsumed cancellation stayed
a live credit any later genuine failure to that URL could spend); a rule reading the page
error's `message` alone, which never contains the diagnosis — Playwright splits a page error
at its first colon, the URL's own scheme colon, so the wording lands in `name` and the excuse
was dead code; a backwards-only search, while WebKit delivers the page error 74–359µs BEFORE
the request's own `requestfailed` (six of six, measured); a nearest-wins ranking on host+path,
which threw away the QUERY and rested safety on a proximity that reads as 0ms or 1ms at
`Date.now()` granularity; and finally full-URL identity plus a veto on genuine evidence, which
STILL dropped a genuine diagnosis carrying no `requestfailed` of its own — exactly the CI
failure's own shape — whenever an earlier unconsumed cancellation to that URL was the only
thing in the log. That is the sealed finding that ended the attempt.

**THE PREMISE WAS NEVER OBSERVED, SO NO RULE COULD EVER PROVE IT — AND WHAT A CANCELLATION
LOOKS LIKE IS NOT EVEN PORTABLE.** Five cancellation shapes driven through macOS WebKit —
navigating away mid-flight, reloading mid-flight, `AbortController`, a same-tick
`location.href`, a cancelled CORS preflight — each produced a `requestfailed` with
`errorText: 'cancelled'` and NO page error. GitHub's Linux WebKit reports the same teardown as
the access-control page error with no `requestfailed`, and does not reliably emit `cancelled`
for a fetch reloaded across at all: two harness tests that asserted the macOS shape as a WebKit
invariant failed on every Linux run and were removed (the genuine-refusal measurement and the
end-to-end "kept and annotated" wiring check stay; neither needs a cancellation). A `pageerror`
hands a test an `Error` and no request identity. So there is no positive evidence available to
bind a specific error to a specific cancellation at any window or resolution, on either port,
and an unprovable correlation is resolved the only safe way: `openPracticeApp` KEEPS every page
error.
`excusedCancellation` is gone. What survives is `requestFailureEvidence`
(`tests/practiceBrowser.ts`), which only ANNOTATES a kept error with the browser's own
`errorText` for every tracked request to that resource and how far each sat from it — because
one bare CORS-shaped message with nothing to distinguish a cancellation from a real refusal is
what made the original CI-only failure unreadable. It consumes nothing and withholds nothing,
its full-URL identity (host, path and query; the fragment ignored, since a fragment never
reaches the network while the message keeps it verbatim) only decides whether a row is labelled
as the resource the error named, and `FAILURE_EVIDENCE_MS` bounds a REPORT rather than a
suppression.

**THERE WERE TWO RACES, AND FIXING THE FIRST WAS MISREAD AS FIXING BOTH.** Vite's default
`cacheDir` is `node_modules/.vite`, ten test files each start their own dev server on one
checkout, and the rollback journeys' baseline worktree SYMLINKS that same `node_modules` — so
every server ran the dependency optimizer against one directory and raced to commit it
(`ENOTEMPTY: rename '…/.vite/deps_temp_xxxx' -> '…/.vite/deps'`). A loser cannot serve its
modules, so its page never paints and the cold-start wait fires. Each server gets a PRIVATE
`cacheDir` now, and that race is gone. It was recorded as the cause of the access-control
diagnosis too, and GitHub disproved that: with the private cache in place ac-18 still failed on
Linux WebKit naming `README.md`. THE SECOND RACE IS A SYNC LEFT IN FLIGHT BY THE HARNESS.
Settings' `connectAndSync` stores the config — which renders "Sync now" at once — and only then
awaits `syncNow()`, holding the button DISABLED until that sync resolves. `connectSync` waited
for the button to APPEAR, so every journey drove on while the repo bootstrap
(`PUT contents/README.md`, behind a CORS preflight) was still running; ac-18's very next step is
`goTo('/settings')` from `#/settings`, which in WebKit alone was a full document load (above).
README is the only request the journey ever had in flight at a document load, which is why the
failure never named anything else. `connectSync` now waits for the ENABLED button — the sync's
own completion, read through the real control — and ac-18 no longer `goTo`s a route it is on.
A journey may only drive on from a document with nothing in flight; that is the rule, and it is
enforced by ordering, never by hiding what a torn-down request reports.

**A COLD-START TIMEOUT IS A QUESTION, NOT A NUMBER TO RAISE**, and this lane proved it: three
full-suite failures landed on that wait, in three DIFFERENT tests, and raising 60s to 120s
bought exactly one more run before the next. The ceiling is back at its original 60s.

The fake GitHub repo also now retains the fact that `main` EXISTS after its own bootstrap.
`initialize()` writes `PUT contents/README.md` through the Contents API and real GitHub then
resolves `git/ref/heads/main`; the fake answered 404 there until a SNAPSHOT existed, so
`getHead()` kept returning null and EVERY later sync re-entered `initialize()` and issued
another README PUT — measured at one every one to three seconds for a whole journey. Gating
that route on the REF alone fixes it without touching what `decideSync` sees: `manifest.json`
and `state.json` still 404 until something publishes a snapshot, so `readRemoteMeta` still
returns null, the decision is still `first-push`, and the pull/conflict journeys are unchanged.
Making the fake REMEMBER THE PUSH is deliberately NOT done — it was built and reverted once
because it changes `decideSync`'s input and `setarInbound`'s pull journey then reads "Already
in sync" instead of pulling. ac-18 asserts the bootstrap happens exactly once. This is a
correctness fix for the fake, and it removes a stream of needless writes; it is NOT what closed
the flake, and it was measured not to: with the bootstrap loop gone and the shared cache still
in place, the failure simply moved from `README.md` to `contents/manifest.json`.

**AND A HELPER THAT WAITS FOR THE SYMPTOM WAS BUILT HERE, MEASURED, AND DELETED.** `goTo` and
`reload` were given a `settleSync` that waited for the app's GitHub traffic to fall quiet before
navigating. It could not be shown to do anything on the Mac — where, as above, the failure is
unreproducible by construction — and it was dead in the two journeys that call `page.reload()`
directly anyway. It is still not the answer: waiting for traffic to go quiet before EVERY
navigation treats the symptom everywhere, where the cause was one helper returning mid-sync and
one engine-specific hidden reload, each fixed at its own line. Keeping harness code whose effect
cannot be measured, and a normative claim that it is what fixed this, is how the next reader
inherits a false cause — which is exactly what the private-cache claim above became for one
round. Six clean local runs are not evidence about a Linux-only report shape; the CI log is.

## A raw NUL byte in a source file made the merge gate unpassable (2026-09-19)

`suppressionKey` (`sourceReconcile.ts`) joined its parts with a LITERAL NUL byte typed into the
source rather than the escape `\u0000`. Git calls any file carrying a NUL in its first 8000 bytes
BINARY, so the diff shipped `Binary files /dev/null and b/src/domain/sourceReconcile.ts differ` in
place of that file's 43KB of text — and `git patch-id --stable` hashes such an entry differently
across git versions. Measured here: the two gits produce BYTE-IDENTICAL diffs (one sha1), then
disagree on the patch-id — `d058de3c` under git 2.28.0 (the one first on the owner's PATH,
`/usr/local/bin/git`), `529ef9cf` under 2.54.0 — and agree the instant that one file is excluded.
The GitHub runner uses 2.55.0.

Prismatica binds the sealed review and the signed owner decision to that patch-id, so every gate
run on GitHub read BOTH as stale ("re-review", "re-accept") while the identical published CLI
passed locally on the same commit. Re-accepting could not have fixed it: the owner's git was
recording a number the runner would never compute. Nothing about the app was wrong, and nothing
about `npx --yes prismatica@0.7.2` versus the `prismatica` on PATH was the cause.

The escape is byte-identical at runtime — `suppressionKey` is module-private and only feeds a
`Set`, so no stored key and no behaviour changes. The lesson is the general one: never type a
control byte into source, and `git patch-id --stable` is stable across ORDERINGS, not across git
VERSIONS, once a diff carries a binary entry.

## Correction: the private Vite cache was one race, not the cure; the remaining one was a sync left in flight (2026-09-19)

GitHub disproved the previous entry's "one cause, both shapes" claim: with a private `cacheDir`
in place, ac-18 still failed intermittently on Linux WebKit with the same
`…/contents/README.md due to access control checks` page error and no tracked request failure —
and two new harness tests failed on every Linux run. Treated as authoritative evidence and
re-derived from first principles, measured in both engines:

- **`connectSync` returned while the first sync was still running.** Settings' `connectAndSync`
  stores the config — which renders "Sync now" immediately — and only then awaits `syncNow()`,
  holding the button DISABLED until it resolves. The helper waited for the button to APPEAR, so
  every journey drove on with the repo bootstrap (`PUT contents/README.md`, behind a CORS
  preflight) still in flight. That is the only place the journey ever has README in flight, which
  is why the failure only ever named README. `connectSync` now waits for the ENABLED button —
  the sync's own completion, read through the real control.
- **A `goTo` to the URL the page is already on was a full document load in WebKit only.** The app
  is hash-routed; `page.goto` to a different `#/route` is a same-document navigation in BOTH
  engines (a `window` marker survives), and Chromium keeps it same-document even for the
  identical URL. WebKit performs a full load for the identical URL. ac-18's `refresh()` calls
  `goTo('/settings')` straight after `connectSync` — already on `#/settings` — so in WebKit, and
  nowhere else, that call tore the document down around the bootstrap. ac-18 now reaches Settings
  through `openSettings` (More → Settings, the owner's own tap): an owner already on a screen does
  not reload it to "go" there, and a journey that needs a fresh document calls `reload`. Making
  `goTo` itself a no-op for the same-URL case was built and REVERTED the same day: Chromium's
  same-document `goto` fires `popstate`, a real navigation Playwright waits on, and the notes
  journey relies on that slack after its own in-app navigation to `/active` — two full-suite
  runs failed there, and restoring the old `goTo` was green. The trap is documented on `goTo`.
- **Why GitHub differed from the local measurements.** On macOS WebKit a request torn down by
  navigation produces `requestfailed: cancelled` and no page error, and a torn-down CORS PREFLIGHT
  produces no event at all — so the failure is unreproducible on the Mac by construction. On
  GitHub's Linux WebKit the same teardown is reported as the access-control page error with no
  `requestfailed` (matching "no tracked request failure" in every CI log), and a plain in-flight
  fetch reloaded across does not reliably emit `cancelled` either. Two WebKit ports, two event
  shapes. Nothing about one port's cancellation reporting is a WebKit invariant.

**Tests removed or corrected.** The "measures what a REAL WebKit reports" test loses its second
half (stall a fetch, reload, expect `requestfailed: cancelled` and no page error) and its
delivery-order assertion; it keeps the genuine-refusal measurement (real server, no CORS headers →
the name/message split, query kept, fragment kept, `errorText`), which passed on Linux. "The
wiring keeps a diagnosed page error with no request failure of its own" no longer stages a real
cancellation first: it raises the diagnosis in the real page and asserts the real resolve path
KEEPS it and annotates it with "no tracked request failure" — the CI failure's own shape, end to
end. How a logged cancellation is annotated is already proved on a synthetic log.

Why the private cache was insufficient: it removed a real, measured race (`ENOTEMPTY` on a shared
`node_modules/.vite`, which blanked pages and forced reloads) and the runs that followed happened
to be clean, so the second race was read as closed. It was a different race with the same
symptom, and it needed a WebKit port this machine does not have to show itself. Nothing is
suppressed and no error filtering is widened: every page error is still kept, ac-18 still asserts
`pageErrors` is empty and that README is PUT exactly once.

## Rejection: the cancellation excuse is removed, and the race is fixed instead (2026-09-18)

A sixth sealed review found the excuse still able to hide a genuine WebKit access-control page
error: full-URL identity plus a veto on genuine evidence STILL dropped a diagnosis that emitted
no `requestfailed` of its own — exactly the CI failure's own shape — whenever an earlier
unconsumed cancellation to that URL was the only thing in the log.

The excuse is DELETED rather than narrowed a seventh time. Its premise was never observed: five
cancellation shapes driven through a real WebKit each produce a `requestfailed` with
`errorText: 'cancelled'` and NO page error at all, and a `pageerror` hands a test an `Error`
carrying no request identity — so no rule over that log can prove a specific error belongs to a
cancellation, at any window or resolution. An unprovable correlation is resolved by KEEPING the
error. `requestFailureEvidence` survives as annotation only: it consumes nothing, withholds
nothing, and exists so a kept CORS-shaped message says what the browser actually reported.

The same review required the ac-18 WebKit archive journey to stop failing intermittently, which
the excuse had been masking. Two harness causes, both measured:

- **The fake GitHub repo forgot that `main` existed after its own bootstrap.** `git/ref/heads/main`
  was gated on a SNAPSHOT existing, so `getHead()` kept returning null and every later sync
  re-entered `initialize()` and issued another `PUT contents/README.md`. Gating that route on the
  REF alone is faithful to GitHub (a Contents-API bootstrap creates the branch; `manifest.json`
  and `state.json` are still absent) and changes nothing `decideSync` sees, so the pull/conflict
  journeys are untouched. Making the fake REMEMBER THE PUSH is deliberately still not done — it
  was built and reverted once because it changes `decideSync`'s input and `setarInbound`'s pull
  journey then reads "Already in sync" instead of pulling.
- **That alone was measured to leave the failure reproducible** (1 of 3 runs; it simply moved to
  `contents/manifest.json?ref=head-1`), so it is a correctness fix for the fake and not the cure.
  **The cure was a shared Vite dependency cache.** `cacheDir` defaults to `node_modules/.vite`,
  ten test files each start their own dev server on one checkout, and the rollback journeys'
  baseline worktree SYMLINKS that same `node_modules`; they all ran the optimizer against one
  directory and raced to commit it (`ENOTEMPTY: rename '…/.vite/deps_temp_xxxx' -> '…/.vite/deps'`).
  A loser cannot serve its modules — its page never paints, which failed the cold-start wait —
  and a committing winner forces a page reload, which tears a document down around an in-flight
  sync and produces exactly this access-control diagnosis. One cause, both shapes. Each server
  gets a private `cacheDir` now.

A `settleSync` helper that made `goTo`/`reload` wait for GitHub traffic to fall quiet was built
for the second symptom, then DELETED: with the cache fixed it could not be shown to do anything
(six consecutive clean full-suite runs without it) and it was dead in the two journeys that call
`page.reload()` directly. Its `PracticeApp` member, listeners and docstrings went with it.
Separately, the cold-start ceiling was raised 60s → 120s and REVERTED: it bought exactly one more
run before the next failure, which is what forced the search for the real cause.

A timeout that fires is a question about what is blocking, not a number to raise.

Evidence: ac-18 passed 4 of 4 sequential runs (both engines, both viewports) and every full
concurrent suite run after the cache fix — nine of them, the last six with `settleSync` already
removed — clean in every test, with no rename error and no access-control diagnosis. The
pull/conflict journeys in `setarInbound`, `practice-information-inbound` and `review-ownership`
are unchanged and green. No production code changed.

## Rejection: a window can never tell a cancellation from a real failure (2026-09-17)

A fifth sealed review rejected the harness's cancellation excuse again. The previous round
(below) made it CONSUMING and bounded by a generous ceiling, but the ceiling was still the
whole bound, matched by host+path alone — and a cancellation that never produced its own page
error stayed a live, unconsumed "credit" for the full ceiling, spendable by ANY later error to
the same URL, including a genuine one that had nothing to do with it. Wording and URL cannot
tell a cancellation's spurious error apart from a real access-control failure — they read
identically by design (that is the whole diagnosis) — so no window, however short, can be the
thing that distinguishes them. Only ORDER can: `excusedCancellation` now tracks EVERY
`requestfailed`, not only cancelled ones, and excuses a page error only when the temporally
NEAREST tracked request to the exact host+path it names is itself a cancellation. A genuine
failure to that URL always fires its own `requestfailed` first, so it automatically becomes the
nearer candidate the instant it happens — a stale cancellation with no error of its own is
never reachable by anything but the error it was actually waiting for. The ceiling
(`CANCELLED_EXCUSE_MS`, shrunk from 30s to 2s) is now purely DEFENSIVE headroom against
delivery lag under contention, not the correlation itself.

A second, independent hole in the same function was found and closed in the same pass:
`message.includes(url.host)` and `message.includes(url.pathname)` are substring tests, and a
crafted host (`evil-api.github.com`, `api.github.com.evil.test`) or path (`state.json.bak`)
that merely CONTAINS the genuine value as a substring passed them. The message is now parsed
into a real `URL` (stripping the space WebKit inserts after the scheme) and compared to each
candidate by `host`/`pathname` EQUALITY, which removes the ambiguity structurally instead of
trying to add more boundary characters to a string test.

Six mutations were run and all six fail their named acceptance test: nearest-event selection
reverted to first-match, the consuming `splice` removed, host/path equality loosened back to
substring `includes`, the diagnosed-wording anchor dropped, the cancelled-type requirement
dropped (any nearest match excuses), and the ceiling check removed outright.

## Rejection: two rules that held for one shape of the same defect (2026-09-17)

A fourth sealed review rejected the reworked Setar-archive diff with two findings. Both are
the previous fix covering one shape of a defect and not the shape beside it, so each fix
here is the rule the shapes share — and the narrower mechanism is subsumed rather than left
next to the new one.

- **A rename source with two destinations still published its first one.** The loop rule
  ("a log that loops names no file") had been closed at every consumer, and the fork sitting
  beside it — `A→B` and `A→C` in the same log — was diagnosed as "not applied" while `A→B`
  was published and used as exact identity: Refresh repaired an authored reference onto B and
  re-keyed an owner's item-scoped hide onto B, although the log never established which file
  A became. A fork and a loop are ONE defect said two ways, so the scanner now publishes a
  replacement name only where the log determines it UNIQUELY and TERMINALLY — a fork
  publishes nothing, a loop publishes nothing, and a chain walking into either publishes
  nothing. The conflicted sources are removed from the map BEFORE the reachability walk, or
  a chain ending at one would still publish a name on the strength of a mapping that was
  meant to be gone. Its diagnostic names every destination seen, once and sorted, because
  `diagnostics` is inside `contentHash` and ac-4's own claim is that a shuffled source yields
  the same semantic index. Refusing the whole index was rejected for the reason the loop case
  already records: an unimportable archive is a worse answer than an unrepaired path. No app
  change was needed — `checkSourceGraph` already refuses a second row for one `from` at the
  decoder and at the persisted door — and ac-12's named test now drives the downstream
  reference and suppression transitions from the scanner's ACTUAL output for a forked log.
  It changes nothing the operator publishes TODAY, and that is checked rather than assumed:
  the corpus baseline records 257 rows in RENAME-LOG.csv and the index carries 257 mappings,
  so no row of the real log is dropped for any reason — there is no fork in it to drop.
- **The harness's excuse for a cancelled request was permanent.** The WebKit
  cancelled-request diagnosis recorded in the previous round was implemented as a permanent
  set of cancelled URLs, with any later page error whose message merely CONTAINED that
  pathname discarded — so a genuine failure at the same path, later in the same journey, was
  swallowed and the journey's `pageErrors` assertion passed over it. A check that can hide
  the failure it exists to catch is worse than no check. `excusedCancellation` is consuming
  (one cancellation, one error) and additionally requires the diagnosed wording and the
  request's host as well as its path, inside a generous ceiling on how long an unconsumed
  cancellation may stand. The ceiling is not a timing correlation: the spurious error arrives
  in the same tick, and a tight window would trade an over-broad filter for a flaky one under
  the contention five concurrent dev servers already create. Matching the request's METHOD
  was considered and is not possible — the page error carries no method.

Four mutations were run and all four fail their named acceptance test: the fork's first
destination published again, the walks-into-a-fork extension removed, the cancellation excuse
made permanent (non-consuming), and the diagnosed-wording requirement dropped.

## Rejection: five rules that closed their own counterexample and not its family (2026-09-17)

A third sealed review rejected the reworked Setar-archive diff. Each finding was the
PREVIOUS fix holding for exactly the case it was written against, so each fix here is the
rule the whole family shares — and the previous narrower mechanism is subsumed rather than
left beside it.

- **A read failure was valid empty source data.** The two-read consistency check was
  extended to every input, and `catch { renameLogText = '' }` then made an unreadable
  RENAME-LOG.csv agree with itself: both readings held `''`, the check passed, and the scan
  published an index with no renames — so a file that moved in that window is flagged
  unavailable and its saved references can never be repaired. Absence is an OBSERVATION now
  (`{present:false}`, ENOENT only) and travels in the compared reading; anything else fails
  the scan. The walk had the deeper version of the same gap: two readings agree about a file
  neither looked at, so a skipped symlink or a session-named non-directory is a published
  diagnostic instead of a silent omission. The compared reading also carries `mtimeMs`,
  which `buildIndex` never reads, so an in-place edit at the same byte length is visible to
  the check and invisible to the index.
- **The absent/present rule reached the lists and the scalars, not the strings.**
  `str(raw.form ?? '')` still read absent and present-and-null alike, so a `title: null`
  decoded to an untitled row behind a correct digest. `text()` is that rule for strings.
  Separately, a grammar of FIELD TYPES says every value is readable and nothing about
  whether the graph agrees with itself: a resource in class 2's folder listed under class 1
  passed every door. `checkSourceGraph` now also checks path ownership, resource-to-member
  agreement by role, demo-group coherence and `hasClassRecording` — over rows the source
  still DESCRIBES, because holding retained `unavailable` provenance to the current
  source's internal agreement would refuse every refresh after a removal.
- **A decision named its piece, not its record.** Both reconciliation loops open with
  "already bound? nothing to decide", so a decision about a record bound between the preview
  and the commit was never examined: no adoption, no question, an EMPTY `staleDecisions`,
  and a commit reporting success for an action it had not performed. `apply-field` was worse
  than ignored — keyed by piece and value alone, it was redirected onto whichever record held
  that piece by commit time. It carries `itemId` now, and `planArchiveImport` marks every
  decision it acts on and sweeps the rest: unmarked is either already realised (loop
  prevention — the screen drops a stale decision and re-previews) or stale. The `from`
  premise rule is an outcome of that sweep rather than a second mechanism beside it.
- **"A cycle is reported" was reported in a value callers could ignore.** `followRenames`
  returned `{ path, cycle: true }` and only adoption read the flag; the suppression re-key
  and `retainMissing` walked past it, so A→B plus B→A moved the owner's hide onto B and the
  wrong file went dark. It returns `string | null`, so dropping the verdict and keeping a
  path is unrepresentable. The scanner drops every row in a loop — and every row walking into
  one — with a diagnostic, per ac-12's own "cycles diagnose, never guess"; refusing the whole
  index was rejected, because a name swap is a legitimate archive operation and an
  unimportable archive is a worse answer than an unrepaired path.
- **One lesson file had two sections.** `lessonFiles` composed the lesson's own references
  and attachments as well as the archive's, and the lesson page renders both in the sections
  that can edit and remove them — so an authored file appeared twice, once where nothing
  could be done with it. `lessonFiles` is the ARCHIVE's contribution alone; an ITEM keeps the
  whole composition, because its material comes from records its own page has no section for.
  And "has a recording" is read through that composition, not `lesson.recordings`, so an
  imported class is no longer invited to add the video already playing above the prompt.

A separate, reproduced HARNESS diagnosis came out of the same round and is recorded here
because a flaky heavy check is worse than a missing one: WebKit reports a request the browser
CANCELLED (because the test navigated away mid-flight) as "Fetch API cannot load … due to
access control checks", which reads as a CORS failure and is not one. Instrumenting the
journey showed the only difference between a passing and a failing run was one `requestfailed`
with `errorText: 'cancelled'` against a request fulfilled with correct CORS headers every
other time. `openPracticeApp` no longer counts such an error, narrowly and by URL. Filtering
the wording alone, or seeding the fake remote so the bootstrap PUT never happens, were both
rejected: the first excuses a real CORS bug, the second changes what the other journeys mean
by an empty remote.

Eight mutations were run and all eight fail their named acceptance test: the optional-read
swallow restored, the folder-ownership check, the demo-group check, the decision sweep,
`itemId` dropped from the suggestion predicate, the cyclic suppression re-key, the lesson
composition's authored half (in the real browser, both engines), and the empty-recording
prompt's guard.

## Rejection: five checks that each held for one caller, one input or one hop (2026-09-17)

A second sealed review rejected the reworked Setar-archive diff with five findings. Every
one of them was a rule that genuinely existed and covered LESS than it read as covering, so
each fix is the boundary all the callers share rather than the caller the counterexample
named.

- **One scan was one consistent view of the registry only.** PIECES.csv was re-read after
  the walk; the rename log and the media inventory were read once and compared against
  nothing — and the media is what a non-atomic NAS copy actually perturbs. A resource moved
  out before its folder is enumerated and restored while later folders are walked produces a
  valid index that omits it, and the next Refresh marks still-present material unavailable.
  `readSource` is now every input in one place, read twice and compared. It is a CONSISTENCY
  check and the comment says so: a perturbation stable across both readings is
  indistinguishable, from here, from the archive genuinely being in that state.
- **The decoder normalised before the grammar ran.** `checkSourceGraph` was made the one
  grammar in the previous rework — but the decoder hands it the decoder's OWN output, so
  `resources: null` became a valid empty list before the grammar ever saw it, and six files
  became zero behind a correct digest. The scalars had the same shape (`part: "3"` → `null`,
  a wrong-typed `size` dropped, `rosterTrusted: 'yes'` → a boolean). `list`/`num`/`bool`
  replace every absent-tolerant read: absent is a default, present-and-wrong is a refusal
  naming the record. Separately, `acceptedAt` was the one persisted field with no check at
  all while Settings renders it — validated at the door, never guarded in the component.
- **A decision was matched to its target, not to its premise.** The rebase refused only on a
  NEW question, so choosing the archive's composer over an empty field and then typing your
  own before Apply raised nothing to ask about and overwrote the new words. An `apply-field`
  decision carries `from` now, `decisionMatchesSuggestion` is the one test the summary and
  the write share, and a link may only adopt a record that is still unbound and still this
  instrument's. Both land in `plan.staleDecisions` — ONE channel — and the commit refuses on
  either, whether or not `rev` moved. Silently creating a record instead of linking one was
  rejected as an answer: it is not the action the owner chose.
- **The rename chain had three readings.** Repair followed the whole chain, adoption took one
  hop, a suppression took none. A→B→C with B in session 1 and C in session 2 adopted a class
  as session 1 and then repaired its reference into session 2. `followRenames` is the one
  reading; a resource suppression is re-keyed through it (the same decision about the same
  bytes, in the archive's current words), and a renamed row is dropped from the retained
  graph rather than flagged `unavailable` — the log says where the bytes went. Dropping is
  safe for a RESOURCE specifically: only pieces and sessions carry bindings.
- **A media base was validated as a URL, not as a base.** Everything appends a path after it,
  so `https://user:pass@nas/media?token=secret` put a password in every device URL and
  addressed no file. `normalizeBaseUrl` refuses credentials, query and fragment — refuses,
  not strips, because a rewritten base names a different server — and every caller,
  `verifiedBase` included, already passes through it.

Fifteen mutations were run and all fifteen fail their named acceptance test: each decoder
site reverted INDIVIDUALLY (a single-site test would have passed a partial fix), the
scanner's second reading, the `acceptedAt` and rename-log checks, the one-hop evidence, the
un-migrated suppression ref, the re-flagged renamed row, `from` dropped from the predicate,
the staleness detector disabled, the bound-target link guard, and the base-URL refusal.

## Rejection: four invariants that were stated in one place and enforced in none (2026-09-17)

A sealed review rejected the first Setar-archive diff with four findings. Each was reported
as one counterexample; each was really a FAMILY, and the fixes are family-shaped.

- **The nested graph had two grammars.** `decodeSourceIndex` stated the shape of a session;
  `validateArchiveSources` stated LESS of it and was the one every inbound door ran. So
  `members[0].roles: null` was accepted, persisted, and thrown on by `repeatChains` while
  rendering material — and `piece.aliases` had the identical exposure through
  `planArchiveImport`'s own spread. `checkSourceGraph` is now that grammar in ONE place,
  run by both callers. The alternative — guarding the reader — was rejected outright: a
  reader written against a validated graph is the whole point of validating it, and a guard
  in `ItemMaterial` would leave the invalid data on disk for the next reader.
- **The reference repair had no production caller.** The 67-path mapping was proved against
  the real rename log and then never wired in, so a uniquely adoptable legacy class was
  adopted and left pointing at names the archive renamed. The repair runs inside
  `planArchiveImport` now, in ONE pass whose output is both what the preview shows and what
  the commit installs. Scope is the lessons the archive owns; `not-described` is deliberately
  NOT reported, because the index omits 125 of 258 files by construction and "I have never
  heard of this path" is not "this file is gone".
- **Owner answers were transient.** Skip lived only in the preview's argument list; Create
  separately was honoured for items and dropped for lessons; and any decision taken against
  an already-current index was reported "Already current" and discarded. Skip writes a
  suppression, the lesson branch exists, and `commitArchiveImport` asks `applyArchiveImport`
  itself — which returns the same object when a plan changes nothing — instead of keeping a
  second opinion about what "unchanged" means.
- **The digest was format-checked, never verified.** `contentHash` is the refresh IDENTITY,
  so altered content under a retained hash was reported unchanged and its facts ignored.
  `parseSourceIndex` recomputes the scanner's own digest at the one boundary both readers
  share. It is async because the platform's SHA-256 is; a hand-rolled synchronous one to
  avoid two `await`s would be a second implementation of a primitive the app already has.

Each fix was mutation-checked: the roles check, the `create-lesson` branch, the suppression
write and the digest comparison were each reverted in turn and confirmed to fail the named
acceptance test — the suppression one failing specifically AFTER a reload, which is where
the defect actually lived.

## The archive describes; it never testifies (2026-09-17)

The Setar archive is thirty-nine class folders, 258 files and a 94-row canonical registry,
normalised so that every filename parses. Turning that into lessons, repertoire items and
material raised one question over and over, and the answer is always the same shape:
**archive evidence may establish membership, provenance and material. It may never
establish practice.**

**The scanner is on the NAS, and the app reads a published index.** Four architectures were
weighed. Browser filesystem access is Mac-only and useless on the phone. A bundled
TypeScript array (what the old `scan:setar` produced) needs a rebuild and a deploy for every
new class. Browser crawling of a NAS directory listing means dozens of requests, fragile
HTML, a CORS refusal, a CSP change and a certificate problem — and `no-cors` cannot produce
readable data at all. A live scan service is a new authenticated runtime nobody asked for.
So: a read-only Node scanner on the NAS emits a deterministic JSON index; the publisher
commits it to a SEPARATE branch of the existing private data repo; the app GETs it with the
GitHub connection it already has. Both devices get the same small file with no NAS fetch
permission, no new service and no large-file storage, and media still opens directly from
each device's own base.

**A separate branch, not a sidecar.** `gitRemote.createTree` builds `main`'s whole tree with
no `base_tree`, so anything placed beside `state.json` is deleted by the next sync. That is a
fact about the sync engine, and the answer is to stay out of its way — not to change the one
part of this app whose job is never losing data.

**The token is repository-scoped, and saying otherwise would be a lie.** GitHub does not
issue branch-scoped tokens. `publish-setar-index.mjs` refuses every target but
`source-index`/`setar/index.json`, and that is a property of the CODE. The docs say so in
those words, because "the credential can only touch the index branch" is exactly the kind of
comfortable sentence that turns into a breach.

**Identity is byte-exact and archive-relative.** `canonical_fa` is the join key, unfolded and
untransliterated; `aliases_seen` is literal SEARCH data and is never consulted to decide
which piece a record is. App ids are deterministic hashes of the source identity, so two
devices importing the same index independently agree on which record is which. Paths are
stored relative to the archive root, so changing the transport — LAN today, Tailscale on the
phone, something else later — rewrites no stored record.

**Weak equivalences ask; they do not merge.** A legacy class is auto-adopted only on
instrument + date + number + exact source-path evidence. The owner's real upcoming class 38
(2026‑09‑27) and archive session 38 (2026‑08‑04) are a live counterexample to merging on a
number. An exact title or alias match produces Link / Create separately / Skip; a catalogue
slug (`iraq`) is never equated with a canonical Farsi key (عراق), however obviously they
"mean" the same thing.

**Imported pieces arrive resting.** Ninety-four live candidates would flood every
recommendation and every session plan on the day of the import. Resting is an administrative
import policy, stated before the import — the items stay searchable, stay in My repertoire,
and start directly whenever the owner wants.

**History is history, whatever the clock says.** The archive runs to September 2026, so on a
device whose clock is behind it an imported class is dated in the FUTURE. `date >= today`
would turn thirty-nine records of classes that already happened into thirty-nine deadlines.
`isUpcomingLesson` checks `origin === 'archive'` FIRST, and all four next-class selectors
plus every Lessons badge go through it.

**The bug that was not in the editor.** Lesson notes could not be cleared. The editor was
blameless: `updateLesson` read `patch.notes ?? l.notes`, which cannot tell an omitted field
from a deliberately empty one, so deleting the text wrote the old text straight back. Fixed
at the patch boundary, on the PRESENCE of the key — the same distinction `resolveReviewDate`
already makes for a date — and the lesson editor now shares `ItemNotes`' durability model
(explicit Done, tagged draft, acknowledged persistence, retry) through one extracted
component rather than a second copy of it.

## A check that lives in one door is a check with five doors missing (2026-09-16)

Two more sealed findings, and the same shape underneath both: a rule that was genuinely
correct, sitting somewhere only one caller reaches.

**Attachment identity.** "Two attachments may not share an id" lived in
`decodeBackupFiles` — which returns on its FIRST line when a file carries no `files` key.
So it ran for a full backup and for nothing else: a state-only import, a sync pull, an
archive restore and both halves of hydration all installed duplicates unchecked. Not
cosmetic, because the export emits one file per describing row: the device's own next
backup then carried two files sharing an id and was refused by its own importer, here and
on every device a sync published it to. The check moved to `validateDB`, the one function
every inbound door already runs, and `decodeBackupFiles` keeps none of its own. Bounded to
attachment ids on purpose — an id is what the bytes are KEYED by — and not widened into a
duplicate-id sweep over every collection, which this change's own non-goals rule out.

**The review-date draft.** `seeded` held "the item's date, or today when it had none", so
"no date" and "a date that is today" were the same value. That forced an exemption —
skip the whole comparison when the item has no date — and the exemption is what a live
update CLEARING the date fell into: the box went on showing, and Save date went on
writing, a schedule the item no longer had. Fixed by separating the two facts rather than
special-casing the symptom: `seeded` is the item's own date (empty when absent), `offered`
is what the box was filled with, and untouched is `text === offered`. All three
transitions — to a different date, to none, from none — are now one rule. Proved in the
browser through a real sync pull, the only thing that changes an item's date while that
panel stays mounted.

## A draft belongs to what it was typed for, not to whatever is on screen (2026-09-16)

Two sealed findings, one rule, in two editors.

**Working notes.** `ItemNotes` cleared its draft and showed "Saved." whenever the
IndexedDB write it had issued settled — but the textarea stays live while that write is
acknowledged, so anything typed in that window is NEWER than what was written. Pressing
Done, typing one more word, and letting the write land threw that word away and put a
success message over the older text. A settling write now speaks only for the text it
actually CARRIED: same text ⇒ clear the draft and say saved; different ⇒ re-issue the
write for what is on screen, which is what pressing Done asked for and is what keeps the
words when the screen is LEFT mid-write. Switching ITEM is the opposite case and stays as
it was: `saveSeq` is bumped, the write says nothing, and the draft is abandoned — those
words were typed for a notebook that is no longer on screen. Try again does the same as
Done on the failure path.
Only the latest save may act (`saveSeq`, bumped by a retry and by switching item), and the
draft is read through a ref: `storageSettled()` resolves in a microtask that can land
between a keystroke and React's next render, so neither the issuing closure nor an
effect-mirrored ref is sound.

**The review date.** `ScheduleAgain` kept `open`/`date` in plain state, and `/items/A` →
`/items/B` is a route PARAMETER change — same component instance, new props — so an open
draft survived it and "Save date" wrote A's date through B's callback. The draft now
carries the item it was opened for and that item's own pending date, and
`reviewDateDraftFor` (pure, tested) reconciles it on every render: another item drops it;
an untouched seed follows a date that moved beneath it, rather than silently reverting a
change the owner never saw; text the owner typed survives, because that is intent, not a
stale capture. Deliberately NOT an effect that resets state — a derivation cannot leave a
paint in which the box shows one item's date while Save points at another.

Both are the same sentence: an editor's draft is bound to what it was typed for, and
neither time nor a route change may re-point it.

## The export is derived from the metadata, so the app cannot write a backup it refuses (2026-09-16)

Amends "A strict “metadata without bytes” refusal needs the same rule at the other door" below, which closed one mouth of that trap and left the other open. A
sealed review found the mirror case: with a blob stored locally, a valid STATE-ONLY import
whose `data` describes no attachments is accepted and — correctly, by that door's own
contract — preserves the bytes. The database now names nothing, but
`buildFullBackupWithRev` derived `files` from the blobs actually STORED, so the next full
export carried orphan bytes and `decodeBackupFiles` refused its own device's backup
("belongs to nothing this file describes"). Not exotic either: `deleteItem`,
`deleteLesson` and `resetDemo` remove metadata synchronously while their
`void deleteBlob(...)` cleanup can fail on its own.

`files` is now built from `db.attachments` ∩ the blobs held, carrying the METADATA's
`ownerId` — the field the importer validates against and writes back onto the blob row, so
the round trip is idempotent rather than a second opinion about ownership. Unreferenced
bytes stay on the device UNTOUCHED; deleting them to make the two agree is exactly what the
state-only contract forbids, and they are simply not part of the database the backup is OF.

Fixing it at the export rather than at the state-only door was the point: the door must
preserve those bytes, so the inconsistency is legitimate and it is the EXPORT that has to
be honest about which of them the backup is for.

## One canonical home per kind of practice information — schema v13 (2026-09-16)

Four things the musician writes, four homes: **Working notes** (`item.notes`) belong to the
item and last as long as it does; an **observation** and a **next action** belong to one
recorded block; a **question** belongs to a class, in the lesson agenda. Nothing copies one
into another automatically. The problem was never that any of these were missing — it was
that nineteen other persisted fields competed with them, so the same fact could be written
in two places and disagree, and the notebook that should have been in front of you while
practising was not reachable from the practice screen at all.

**The waiver, stated exactly.** `currentProblem`, `bestStrategy`, `tags`, the item's cached
`lastObservation`, the block's `bodyNote`, and fourteen Persian/Guitar WORKING-DETAIL
fields (`shahed`, `ist`, `foroud`, `phraseLabel`, `importantNote`, `ornamentIssue`,
`mezrabIssue`, `rightHandIssue`, `leftHandIssue`, `toneIssue`, `fingering`, `tempo`,
`stringNoiseIssue`, `bodyTensionNote`) are REMOVED by the v12 → v13 migration, not merged
into `notes`. The owner established that their current content is dummy test data and
waived lossless preservation for these enumerated fields only. Merging dummy text into the
one real notebook is the failure mode, not the fix — and this app's own rule is that
nothing silently loses meaningful practice, which is why the exception had to be named,
bounded and signed rather than assumed. The Persian/Guitar IDENTITY fields (`dastgahAvaz`,
`gusheh`, `form`, `composer`, `lessonNumber`, `barRange`) are kept: they say what the piece
IS and they group the repertoire.

**What makes it safe to re-run.** `retirePracticeText` is DELETION ONLY — it never writes a
value — so a second pass over its own output is a no-op and it is structurally incapable of
resetting canonical text. It reads no clock, so two devices migrate the same database
identically on different days. It runs on EVERY inbound database rather than only one
declaring `fromVersion < 13`, for the reason `migrateToV12` already records: a database
claiming the current schema can still carry a stray retired key from a partial conversion
or a hand-edited file.

**`lastObservation` was deleted rather than replaced** because the fact is derivable:
`latestObservation(blocks)` reads the most recent block observation and returns its DATE
with it, so the teacher sheet and the question list say *when* the observation was made
instead of presenting a stale line as current. A cached copy of a derivable fact is two
facts that can disagree.

**The surviving text is checked, never coerced.** `validatePracticeText` (the four homes'
own string fields — the block's legacy `constraint` included — and nothing else) joins
`validateDB`, so every inbound door refuses the same
thing. `null` reads as ABSENT — it is what a serialiser writes for "no value" and every
reader already treats it as missing — and empty is legitimate, because emptying a notebook
is a deliberate act. A present value of the wrong type is refused with the record named:
`String({})` is how a note becomes the literal text "[object Object]". The unfinished
block's scratch observation lives outside `PracticeDB`, on the store's ephemeral `active`,
so it gets the same rule from `validateUnfinishedText` at the same hydration boundary.

**Rollback is by restoring the backup you kept, never by a down-migration**, and the check
proves it against the app that actually wrote the file: a disposable `git worktree` at the
baseline commit, served by its own Vite server, refuses the v13 export by version with its
stored bytes unchanged, and then restores the retained v12 export with its attachment
intact and readable. A block recorded after the upgrade exists only in the v13 export —
that limitation is stated rather than papered over.

## A strict "metadata without bytes" refusal needs the same rule at the other door (2026-09-16)

`decodeBackupFiles` now refuses a full backup that describes an attachment it does not
carry (it used to `continue` past unreadable entries and install metadata for bytes that
never arrived, reporting "Imported (3 files)"). Tightening that alone creates a ONE-WAY
TRAP, which is the part worth recording: an export can only carry bytes it actually holds,
so a device holding metadata for a blob it does not have exports a file it will then refuse
on import — and publishes a sync snapshot every other device refuses too. Permanent, with
no owner-visible way out.

The state-only import (`files` absent) was the one door that could create it. So the same
invariant is enforced there: **after any install, every attachment the database describes
has bytes on this device.** A state-only file naming an attachment this device does not
hold is refused, naming the file, with the local bytes and the local database untouched —
at the one moment the owner can still do something about it. `heldBlobIds()` answers that
question from the key index rather than loading every blob to ask it.

The alternative — dropping the metadata for absent bytes — was rejected: that is silent
loss of the owner's own record, which is exactly what the refusal exists to prevent.

## Handing a review date back to the engine is administration, not evidence (2026-09-16)

`transferToAutomaticReview` moves an item to `reviewMode: 'auto'` with
`nextReviewSource: 'auto'` and KEEPS the pending date byte-for-byte. Together those two
fields mean the engine now has AUTHORITY over that date — not that the date was calculated
and not that a review happened. `srReps`/`srEase`/`srIntervalDays`/`srLastProgressDay`,
every statistic, every status and every completed row are untouched, so the next eligible
close resumes from the rung the item was already on. The button's explanation must never
call the retained date a new engine calculation; that sentence is the whole point.

It REFUSES rather than guesses on an ambiguous schedule — open rows disagreeing with the
item or with each other, or rows pending with no item date — because that is a decision the
owner makes with "Change review date". `updateItem` refuses such a save WHOLE rather than
applying the other fields and dropping the transfer. An ordinary save never releases a
protected date: only this explicit control transfers ownership, and only an explicit date
change, a snooze or "Schedule again" re-establishes the owner's.

Building the rendered control surfaced a real defect: "Review today" wrote the day the
panel had been RENDERED with (`useDecisionNow` polls every 30s), so a device left open
across local midnight saved yesterday. It now resolves the day at the moment of the tap —
the same action-time guard `CloseBlock`'s Save already uses.

## `text-align: start` is not portable, and Chromium cannot show you that (2026-09-16)

The owner had reported a Safari-only question-alignment symptom that nine rounds of
Chromium checking never reproduced, and the source left several plausible causes. Driving
the same page in WebKit reproduced it immediately and it was none of them: `ClassQuestions`'
`<li dir="auto">` inherits `text-align` from an LTR ancestor, and **WebKit inherits the
RESOLVED PHYSICAL value (`left`) where Chromium inherits the LOGICAL keyword (`start`)** and
re-resolves it against the `<li>`'s own direction. Identical DOM, identical CSS, two
different pictures: a Farsi question rendered hard against the English edge while its
ordinal — a direction-aware flex child, correct on its own terms — sat on the right.

The fix is one declaration: a block whose own direction is resolved by its content must
RE-DECLARE `textAlign: 'start'` on itself. An inherited `start` is not the same thing as an
own `start`. This generalises past `ClassQuestions` and past this lane.

The durable lesson is the other half: **a direction fix verified in one engine is verified
in one engine.** `tests/practice-information-layout.browser.test.ts` now drives the changed
surfaces in Chromium AND WebKit, at 390×844 and desktop, asserting measured bounding
positions. A missing WebKit binary fails with the install command; it never skips. Two
WebKit-only environment facts encountered on the way, neither an app bug: it cannot store a
`Blob` in IndexedDB under the automation driver (so that journey seeds state-only), and it
reports `"Importing a module script failed"` for a `React.lazy` chunk whose navigation was
aborted.

## Two deliberate limits recorded rather than quietly worked around (2026-09-16)

**The iPhone keyboard/shell symptom stays an OWNER diagnostic, with zero code.** The
reported displacement is a device-and-shell interaction the browser checks above cannot
reproduce, and `useViewportGuard.ts`, the shell height, `visualViewport` scrolling and nav
positioning are all deliberately untouched here. Guessing a timeout to make a symptom go
away is exactly the change this repo's own rules forbid, and no timeout increase is
authorised. The Farsi half of that report WAS reproduced and fixed (the WebKit entry
above); the keyboard half needs the specified capture first, on the deployed revision:

- device / iOS / app version, and standalone PWA versus Safari;
- repeat focus, keyboard dismissed with the field still focused, blur, field-to-field
  focus, route exit and orientation change — on item notes, Close, and lesson questions;
- at each transition (before / during / after), timestamped: `innerHeight`,
  `visualViewport.height` / `offsetTop` / `pageTop` / `scale`, `window.scrollY`,
  `document`/`body`/`main` `scrollTop`, `document.activeElement`'s tag, and the rectangles
  of the app shell, `main`, the tab bar and the focused field.

That set is what distinguishes layout scrolling from visual-viewport displacement from
residual internal scrolling from keyboard timing from focus scroll — five different fixes.
Prescribing one before the capture would be guessing.

**A DST assertion that only runs in some timezones is not an assertion.** The report's
local-day boundary check originally ran `if (the machine's offset changes this year)`,
which never executes on a UTC CI runner and would have reported as passing having proved
nothing. It now forces `TZ=Europe/London` around that one assertion (Node re-reads `TZ` per
call) and restores it immediately, so the case genuinely runs everywhere.

## Tenth rejection: a resolved direction that never reaches the alignment, and lines that share one (2026-09-13)

Two counterexamples, one family — and both were invisible to the guard, which is the third
thing this entry fixes.

**A user-authored title under a forced physical alignment.** Repertoire's `PathwayCard`
rendered `pathway.name` inside `<button style={{ textAlign: 'left' }}>` with no
direction-resolving group between them. The browser shaped a Farsi pathway name correctly
(bidi needs no help for that) and then pinned it to the English edge, split from its own
instrument/stage caption. The inline `<span dir="auto">` already on that caption could
never have fixed it: `text-align` is a BLOCK concept, and this repo's own "an isolate must
be inline" rule exists precisely because a `<span>` never participates in one. Fixed by
wrapping the name and its caption in ONE `dir="auto"` group that also re-declares
`textAlign: 'start'` — both halves, because either alone leaves the name where it was. The
group sits INSIDE the button rather than on it (the Balance-row precedent: the progress bar
and its counter below are layout, not text). Measured against the live page: before,
the Farsi name occupied x 41–184 of a 1068px card; after, 884–1027, with its caption on the
same edge. The English card is byte-identical in layout (`start` === `left` under LTR).

Auditing the same shape across the app found two more real instances, fixed with it:
Insights' per-instrument `<th style={CELL} dir="auto">{r.instrumentName}</th>`, where
`CELL` pinned `textAlign: 'left'` over an instrument name the owner can rename to Farsi
(CELL now uses `'start'`), and RoutineRunner's "Recorded" rows, whose `dir="auto"` row sat
under a card pinning `'left'`. `center` is deliberately NOT treated as forcing: centred text
points at no edge, so it cannot misalign an RTL run — which is also what keeps this from
demanding an unrequested layout change on the deliberately centred practice screens.

**Lines of one field that are not one language.** The bulleted multi-line renderer added
for `teacherQuestion`/`currentProblem`/`lastObservation` left every bullet bare, arguing
that lines typed into one box share one direction. They do not: a musician who types a
Farsi question and an English one into the same field gets two lines whose languages
genuinely differ, and bare lines all inherit the FIRST line's direction — an English line
dragged RTL with its bullet on the wrong side, or the reverse.

The catch that argument was right about is real, though, and is why this is not simply
"isolate every line": `dir="auto"` skips any descendant carrying its own `dir`, and the
enclosing `<li dir="auto">` (and the Problem/Last-time value wrapper) has nothing else left
to hunt, since the Ninth rejection above already isolated the title. Isolating every line
would leave the whole item with no resolution source and a silent LTR fallback — the Ninth
rejection, back again. Both hold one way only: the FIRST line is the ANCHOR and stays bare
(it still follows its own language, because the direction it inherits is the one it
produced), and every line AFTER it carries its own `dir="auto"` on the row, so its text and
its bullet both follow that line alone. The two branches are written out literally rather
than as `dir={i === 0 ? undefined : 'auto'}`, because `direction.test.ts` is a source
scanner and a computed attribute is invisible to every guard in it.

Verified against the real running Teacher Report page with DELIBERATELY MISMATCHED data in
both directions (Farsi question line followed by an English one, and the reverse; an English
item title over a Farsi question, and the reverse), at a 350px forced width: each bullet's
computed `direction` and its bullet dot's measured x-position follow that line alone, while
the item's ordinal still tracks the question's first line. In the Farsi-titled item, the
bare Farsi first line computes `rtl` with its dot at x 327–333 (the right edge) and the
isolated English second line computes `ltr` with its dot at 0–6; in the English-titled item
the mirror holds — bare English line `ltr`, dot at 19–25, isolated Farsi line `rtl`, dot at
344–350 — with the ordinal at 0–11 rather than 341–350. The `direction.test.ts` checks are
shape checks over the source, so these measured figures are the only evidence that what the
shape encodes actually renders; the discovery set behind the alignment check spans four
files (Repertoire ×2, RoutineRunner, StartBlock, Today), not the counterexample's own file
alone, so it cannot pass by having quietly emptied.

**The guard.** The sealed finding was right that the existing ac-5 check only required one
direction-aware group SOMEWHERE per file, which neither counterexample could fail.
`direction.test.ts` adds two checks that assert the invariants themselves. The first
discovers, mechanically, every element carrying a title class whose body renders an opaque
data expression, and — when anything above it forces `textAlign: 'left'`/`'right'`, inline
OR through a module-level style constant it names (which is how the Insights counterexample
was written) — requires a `dir="auto"` group below that forcing element which re-declares
`textAlign: 'start'`; it also fails any `dir="auto"` group that pins a physical alignment on
itself. The second asserts the anchor shape of the multi-line renderer: exactly one bare
line branch, exactly one `dir="auto"` branch, and the isolate on the branch chosen for lines
AFTER the first. Seven mutations were confirmed to fail the suite before this was committed
— dropping the group's `textAlign: 'start'`, dropping its `dir`, making both bullets bare,
making both bullets isolated, moving the anchor to the last line, reverting `CELL` to
`'left'`, and dropping RoutineRunner's `'start'`.

## Ninth rejection: the `<li>` anchored on the optional title, not the guaranteed question (2026-09-13)

The Eighth review below concluded no further structural change was needed, using seed data
where the item's title and its `teacherQuestion` share a language (both Farsi). An OWNER
pass reported the marker was STILL not attached to the question on the real, current build
— and, tested directly against the real running app (the actual Teacher Report page, not a
synthetic clone), with a title and question set to DIFFERENT languages, this was true and
was a genuinely different, previously undiagnosed bug: the Eighth review's own conclusion
does not extend past the one language combination its evidence used.

Root cause: `<li dir="auto">`'s hunt for a first strong character skips any descendant that
carries its own `dir`. The question and the Problem/Last-time rows all already carried
their own `dir="auto"` isolates, so the hunt could only ever land on the bare TITLE —
meaning the ordinal's side was decided by the TITLE's language alone, regardless of the
QUESTION's. With matching languages this is invisible (title and question agree on which
side to hug); with an English title and a Farsi question (or the reverse), the ordinal and
title land on one side while the question — correctly right- or left-aligned by its own
independent isolate — lands on the OTHER, unattached from the marker entirely. Reproduced
both ways by temporarily setting an English title on the real seeded Farsi item via the
live store (`useStore.getState().updateItem(...)`) against the actual running page, at both
a 390px-forced real DOM width and the full desktop width.

Fixed by reversing which field is left bare: `questionsForNextClass` guarantees
`q.question` is non-empty on every row this component renders (that is its filter); `q.title`
carries no such guarantee. The title now carries its own `dir="auto"` isolate (out of the
`<li>`'s hunt, rendering in its own correct direction independently); the question is left
bare, so the `<li>`'s `dir="auto"` — and therefore the ordinal's side — always tracks it.
Verified at both widths, both mismatch directions, and confirmed the original
matching-language case is unaffected. `direction.test.ts` adds a dedicated, mutation-tested
shape check (`"the question anchors ClassQuestions' <li>..."`) asserting the title's tag
carries `dir="auto"` and the question's does not; both reverting the title and re-marking
the question were confirmed to fail it (and, independently, `GROUP_SITE_INVENTORY`'s exact
count) before this was committed. The stale `ISOLATED_VALUE_SITES` entry for the question's
old isolate was removed; no new entry was needed for the title's new one since it is a
plain `GROUP_SITE_INVENTORY` site (same tag/class the old entry already tracked).

The general lesson, restated because this is the second time this file has learned it: a
verification built entirely from matching-language seed data proves a fix holds when the
two sides AGREE and says nothing about what happens when they DISAGREE. The Seventh
rejection's row-direction fix and this Ninth rejection are the same shape of gap, closed
twice because the same seed data was trusted twice.

## Eighth review: the ragged left edge is measured, not assumed, and needed no further fix (2026-09-13)

**Scope note (superseded in part by the Ninth rejection above):** this review's conclusion
— that no further structural change was warranted — was correct only for the ragged-edge
question it actually measured, using seed data with a Farsi title AND a Farsi question. It
was not, and should not have been read as, a claim that every marker-attachment complaint
on this screenshot was closed; a real, different bug (title/question language mismatch)
was still open and is fixed above.

A follow-up OWNER pass on the same `ClassQuestions` finding read as a further complaint:
the "1." marker looked detached from the Farsi question because the Problem/Last-time
lines sat at the opposite (left) edge from the title and question — a visible asymmetry a
screenshot reads as "not attached" even where the title itself was correctly positioned.
Rather than trust that reading, both edges were measured directly against the live DOM:
the real seeded Farsi item, cloned into a fixed-width harness at 340px, with each line's
actual rendered text extent read via `Range.getClientRects()` (glyph bounds, not
`getBoundingClientRect()` on the containing boxes). Result: all four lines — title,
question, Problem, Last time — right-align flush at 330px, an 8px gap from the ordinal's
own right edge at 338px, matching the authored `gap: 8` exactly. The LEFT edges spread
across 62px-205px (143px), because the four lines differ in length and each is
right-aligned inside a box whose right edge is pinned to the ordinal regardless of the
box's own width.

A specific fix was proposed and tested before being rejected: swap the value wrapper's
`flex: 1` (`.grow`) for shrink-to-fit sizing, on the theory that a narrower box would pull
the ragged edges together. Patched live and re-measured, the result was byte-for-byte
identical — same 143px spread, same individual line positions — because for right-aligned
text, `left edge = box_right − line_width`, and `box_right` never moves: it stays flush
against the ordinal no matter how the box itself is sized. There is no flex-sizing change
that touches this, because the sizing was never the defect.

Conclusion: a ragged left edge on right-aligned lines of differing length is ordinary
typography (the same shape any right-aligned paragraph or an address block has), not a
resolvable structural defect. The actual defect the owner was reacting to was fixed by the
Seventh rejection below, before this measurement was taken: Problem/Last-time used to sit
at the FAR left (~25px, the opposite edge entirely) while title/question sat at ~330px — a
hard two-line/two-line split, not mere length variance. Once the row-direction fix made
all four lines agree on which edge they hug, what's left is ordinary variance in line
length, and no further structural or padding change is warranted. No source change
accompanies this entry; it exists so a future review does not reopen the same screenshot
and re-diagnose an already-closed gap as a new one.

## Seventh rejection: the ROW's own alignment must come from the value, not an inherited direction (2026-09-13)

A seventh sealed finding, checked on the owner's own iPhone, found the sixth rejection's
`display: 'inline-block'` fix for `ClassQuestions`' `Problem:`/`Last time:` rows still
wrong — not merely incomplete. That fix gave the VALUE its own bidi character order and
its own wrap-line alignment, but left the ROW that positions "Label: value" as a unit
BARE, so the row inherited whichever direction the TITLE above it resolved to — right for
a Farsi title, left for an English one — regardless of what script the value was actually
written in. For the common case (title and value the same language) this looked correct
by coincidence; for an English-titled item with a Farsi problem note, the whole row
stayed pinned left, exactly where the inherited direction put it, with the value's
internal shaping correct but its POSITION wrong. This is the same root cause the
"A GROUP CARRYING DIRECTION IS NOT THE SAME CLAIM AS EVERY CHILD IN IT HAVING ITS OWN"
section already named for other files, just not yet applied to a LABEL-plus-VALUE row.

Fixed by moving `dir="auto"` from the value to the ROW itself, and marking the LABEL —
never the value — with its own `dir="ltr"`. This is not because the label's text ever
changes; `dir="auto"` skips a descendant that carries its own `dir` when hunting for a
first strong character, so marking the label takes it OUT of that hunt and leaves the
(deliberately bare) value as the row's only resolution source. Marking the value too
would take BOTH out, leaving the row with nothing to resolve from and a silent fallback
to LTR regardless of the value's own script — confirmed to fail the new test when tried.
Verified across all four combinations (Farsi/English title × Farsi/English value) at both
a narrow (350px, iPhone-card-width) and a wide (700px, desktop) container: a value's own
language now determines its row's alignment independently of the title, in both
directions, at both widths. This also resolved the number/title "detachment" the same
finding reported: with all four lines (title, question, Problem, Last time) correctly
right-aligning together, the block reads as one coherent unit against the marker instead
of two aligned lines and two stray ones.

`direction.test.ts` replaces the `ISOLATED_VALUE_SITES` ledger entries for these rows
with a shape check, `isLabelFirstAutoRow` / "a label-first auto row's value stays bare":
any `dir="auto"` group whose body opens with a `<span dir="ltr">…</span>` must have no
other `dir=` anywhere else in its body, or the row has nothing left to resolve from. It is
a SHAPE check, not a ClassQuestions-specific one, so it would catch the same regression in
any future file using this pattern. Two mutations were confirmed to fail before this was
committed: marking the value `dir="auto"` too (caught by the new check and by
`GROUP_SITE_INVENTORY`'s exact-order equality), and removing the label's `dir="ltr"`
entirely — reverting to the original bug — which the PRE-EXISTING `unexemptedPhrase` check
also catches on its own (the bare "Problem" label plus the value's opaque expression reads
as a 2-word exposed phrase), giving this shape two independent guards.

## Sixth rejection: a native marker is removed, not accommodated; a value's alignment is its own (2026-09-13)

A sixth sealed finding, checked on the owner's own iPhone, found `ClassQuestions.tsx`'s
question number still escaping the card despite the third rejection's symmetric
`paddingInline` fix — proof that an outside `::marker`'s exact position for a
direction-variable `<li>` is a browser implementation detail no gutter measurement can
guarantee (jsdom cannot compute it either, which is why a padding proxy was ever trusted
to stand in for it). Fixed by removing the native marker mechanism entirely rather than
reserving room for it: `listStyle: 'none'` on the `<ol>`, with the ordinal rendered as a
real element, the FIRST child of a flex `<li dir="auto">` — flexbox's row axis is
direction-aware by specification, so the number leads on the correct side and sits inside
the content box it can never escape. The wrapper around title/question/details carries no
`dir` of its own, deliberately: `dir="auto"` skips a descendant that has its own `dir`
when hunting for a first strong character, so giving the wrapper one would leave the
`<li>` with no resolution source at all. `direction.test.ts`'s list-marker check
(`disablesNativeMarker`/`isDirectionAwareContainer`, replacing `reservesRoomOnBothSides`)
now asserts the mechanism directly — no native marker, and the `<li>` is itself a
flex/grid container — rather than measuring a proxy for it; each half was confirmed to
fail on its own when reverted. `role="list"` on the `<ol>` pays back the one accessibility
cost of removing the marker: WebKit drops an `<ol>`'s list semantics from the
accessibility tree once `list-style: none` takes its marker away, which would have gone
unnoticed here — VoiceOver on the owner's own iPhone is exactly where it would have
surfaced.

The same finding also covered `ClassQuestions`' `Problem:`/`Last time:` lines, diagnosed at
the time as a wrap-alignment gap and fixed with `display: 'inline-block'` on the value's
own isolate. A seventh sealed finding (below) found that diagnosis incomplete — the value
having its own bidi order was never the same claim as the ROW having the right
alignment — and replaced it with a different fix entirely. See "Seventh rejection" above
for what actually shipped.

## Fifth rejection: the instrument-name check had to become positive, not just a ban (2026-09-12)

A fifth sealed review found the fourth rejection's fix was still a negative check —
banning `dir="ltr"`/`"rtl"` around an instrument name — which cannot detect a name with
NO direction treatment at all, an alias beyond the two literal anchors the check knew
(`instrumentName`, `{inst}`), or a name fused into a template string before anything
renders. Real, live instances of all three: Repertoire's `PathwayCard`, Session Plan's
two page titles, wide Lessons' sidebar heading and detail-pane header, Today's
cross-instrument "in progress"/"plan"/"routine" rows (built as pre-joined template
strings), Today's instrument switcher and `EmptyState` title and "Before your … class"
heading, and ActiveBlock's/CloseBlock's own eyebrow (mis-classifying the instrument's own
name as fixed English in their own comments). Fixed by replacing the ban with a positive,
mechanically-discovering check in `direction.test.ts`: `instrumentNameOccurrences` finds
every current renderer from the SHAPES this codebase uses to produce one (the helper call,
a property read, a local alias of either via destructure-rename/const-binding/find-and-name,
or a per-item `.name` read inside an `instruments` iteration) rather than a location list,
and `resolvesOwnDirection` asserts the invariant itself — the nearest ancestor `dir` must
be `"auto"` AND nothing else may render before the name within that ancestor's body, or
the ancestor's resolution belongs to whatever precedes it, not to the name riding along
beside it. Two sites deliberately stay bare because they are already the first strong
content of their own dir="auto" ancestor (Insights.tsx's `<th>`, Today.tsx's
cross-instrument `{inst.name}` row) — isolating either would break, not fix, them, the
same reasoning that earlier reverted isolating `stage.title`. Two gaps are named rather
than silently left: `QuickAdd.tsx`'s instrument-picker button has the identical bare-name
defect but sits in a file this lane's own contract puts out of scope, so the check
explicitly excludes it instead of failing on a bug this lane cannot fix; and
`src/domain/insights.ts` fuses an instrument name into a generated sentence one layer
below where a presentation-only lane can reach, left open for its own lane. See the "A FIFTH
REJECTION..." section of AGENTS.md at 56789a8 (`git show 56789a8:AGENTS.md`) for the full account.

## Fourth rejection: an instrument name is user text, not generated copy (2026-09-12)

A sealed review found four sites (`ItemCard.tsx`, `ItemDetail.tsx`,
`PathwayDetail.tsx`, `Repertoire.tsx`) forcing an item's or work's instrument name under
`dir="ltr"` as if it were generated metadata like `ITEM_TYPE_LABELS` sitting next to
it — but an instrument is renameable in Settings, Farsi included, so it is the owner's
own editable text and needed its own `dir="auto"` isolate instead. Auditing every
remaining `LTR_ISOLATE_SITES` entry against its real source (not just the four named)
found a fifth of the identical shape (`Today.tsx`'s "routine running" row, bundling the
instrument name and a fixed English suffix into one `dir="ltr"` span) and two with no
direction treatment at all — invisible to that audit because it can only see spans that
already carry a `dir`: the Plan doorway's mismatched-instrument row (the exact twin of
the routine row) and the weekly Balance row's instrument name, bare inside a
`.truncate` title span whose row is a CSS grid (isolating the row itself, rather than
the name, would have reversed its three columns for a Farsi instrument). All seven now
carry their own `dir="auto"`, and `direction.test.ts` bans the SHAPE going forward — any
`dir="ltr"`/`"rtl"` isolate whose body references `instrumentName` (a call, a bare
identifier, or a property access like `b.instrumentName`) fails — rather than
re-closing whichever locations a reviewer happened to enumerate.

## Third rejection: an isolate must be inline, a marker needs room on both sides, and the scanner's own blind spot (2026-09-12)

A third sealed review of the direction lane found the SAME family — mixed-content
groups, alignment, list markers, completeness — still open in `ItemMaterial.tsx`,
`Materials.tsx`, `ItemCard.tsx`, `RoutineRunner.tsx`, `Lessons.tsx`, `Repertoire.tsx` and
`ClassQuestions.tsx`, closed as three root causes rather than as seven counterexamples.

1. **A block-level isolate resolves its own alignment, independently of the group.**
   `ItemMaterial.tsx`'s detail line carried `<div className="tiny faint" dir="ltr">…
   </div>` — the isolate fixed the sentence's own bidi ordering but, because
   `text-align: start` is a per-box computed value resolved against that box's OWN
   `direction`, gave the div's `text-align` a LEFT resolution regardless of the group's
   (possibly RTL) one — the detail split from a right-aligned Farsi title exactly as
   before, one level down. Fixed by moving every such isolate to an inline `<span>`
   nested inside a `dir`-less block (the shape already used everywhere else in the
   file), and closed for good with a mechanical rule in `direction.test.ts`: no
   `dir="ltr"`/`dir="rtl"` may sit on anything but `span`/`bdi`. One rejected review
   found one file doing this; a structural ban is what stops a second file doing it
   next lane.

2. **A native list marker follows its OWN list item's direction, not the list's.**
   `ClassQuestions.tsx`'s `<ol>` reserved gutter space with `paddingInlineStart` alone
   while each `<li>` resolves its own direction via `dir="auto"` — the browser positions
   the outside `::marker` on that li's OWN start edge, so a Farsi item's marker lands on
   the right, the side the list reserved no room for, and gets pressed against or past
   the content border. Fixed with symmetric `paddingInline`. `direction.test.ts` scans
   every `<ol>`/`<ul>` for this shape now, not just this one list.

3. **The scanner itself skipped every `{…}` expression as opaque, contributing zero
   words — hiding a run built ENTIRELY from expressions.** `Materials.tsx`'s
   `{MATERIAL_SOURCE_LABELS[...]} · {MATERIAL_STATUS_LABELS[...]} ·{' '} {itemCount(...)}
   item{...}` reads as zero literal words to a scanner counting only literal text, while
   rendering three always-English fragments in a row, unisolated, next to a title that
   could resolve RTL. `unexemptedPhrase` now counts an opaque, non-JSX-bearing
   expression as ONE token (its content stays invisible from source, but its
   unisolated PRESENCE next to other content is the shape being caught); an expression
   containing its own nested JSX stays fully opaque, since its children are already
   reachable by the outer whole-file scan. That one change, plus re-auditing every
   recorded group by hand, surfaced the five named sites and further, unnamed ones of
   the identical shape: `Repertoire.tsx`'s second, near-duplicate work-count span (the
   non-Persian branch mirrors the fixed one and had simply been missed), `ActiveBlock`'s
   own mode/focus chips, `Attachments`'/`ItemDetail`'s file kind/size line,
   `StartBlock`'s/`Today`'s item-type/status labels, `StageDetail`'s strand/status
   line, `PathwayDetail`'s "Current"/"Done"/item-count badges and piece-count fallback,
   `Today`'s "routine running" indicator and its cross-instrument Overview row (a fixed
   sentence embedding the next item's own possibly-Farsi title, isolated the way
   `StageDetail`'s undo banner already does), and `Insights`' generated observation
   sentences. Two sites needed `dir="auto"` rather than `dir="ltr"` — a value authored
   independently of its neighbour, not generated copy: `RoutineRunner`'s upcoming
   segment label and `PathwayDetail`'s pathway `source`. A stage's own `title` was
   tried the same way and REVERTED: `stage.title` is not authored independently of
   `stage.code` — it is the SAME stage's fuller name, rendered only when it differs
   from the code — and a prior lane already settled that the two should AGREE on
   whichever direction the group resolves rather than one overriding the other
   (`PathwayDetail`'s stage rows, 2026-09-11 entry below: "even where a group DOES
   resolve LTR from its code, that is the point"). Isolating `stage.title` in its own
   `dir="auto"` would have pulled it OUT of the button's own auto-detection (a nested
   `dir` attribute is skipped by the HTML algorithm), which can flip the group's OWN
   resolved direction whenever `stage.code` itself has no strong character — the
   opposite of "agree." It stays a bare `<span>`, exactly like `stage.code`. Two
   flagged sites were genuine exceptions, recorded visibly in a new
   `UNEXEMPTED_PHRASE_ALLOWLIST` rather than isolated: a numeric progress counter
   (`{sp.done}/{sp.total}` — digits carry no bidi risk) and a compound "Pathway — Stage"
   breadcrumb built from two fields (one continuous label, not a title split from a
   foreign caption).

4. **`elementBody`'s depth counter did not recognise React's Fragment shorthand as an
   opening tag, only as a closing one — silently truncating the body several checks
   scan.** `</>` starts with `/`, so it matched the ordinary CLOSING-tag branch and
   decremented depth; `<>` starts with neither `/` nor a letter, so it matched nothing
   and never incremented it. Every `<>…</>` pair inside a group's body therefore
   decremented depth once more than it was ever incremented — and this codebase's own
   established shape for a conditional detail (`{stage && (<><span>…</span>
   <Link>…</Link></>)}`, `ItemDetail.tsx`'s header) uses exactly that shorthand. On
   that header, depth hit zero several tags before the `</header>` actually closes,
   so `unexemptedPhrase` silently stopped scanning before ever reaching
   `<span className="tiny faint">difficulty {item.difficulty}/5</span>` — a real,
   unisolated generated-English phrase that had been sitting in the group the whole
   time, invisible to a scanner whose whole claim is "detectable, not enumerated."
   Fixed by giving `<>` the same weight as any other opening tag; the fix surfaced
   this one concrete violation across every file the suite scans (no others were
   hiding behind it), now fixed with the same `dir="ltr"`/`dir="auto"` split as its
   sibling `row-wrap` (`instrumentName`/`ITEM_TYPE_LABELS` generated, `stage.code`/
   the material label left bare since both can be Farsi themselves) and its
   importance/difficulty/saturated row. A structural bug in the TEST's own tag
   traversal is exactly the kind of gap a purely example-driven fix cannot close —
   only re-deriving the traversal from first principles (does this construct open or
   close a nesting level?) finds it.

**A restructure, not a pure direction-only edit, in `Repertoire.tsx`'s `WorkRow`.**
Its metadata line was `[form, composer, gusheh, instrumentName, lastPractised]
.filter(Boolean).join(' · ')` — a single STRING assembled from fields in two
different authorships (Persian identity fields, genuinely Farsi; instrument name and
the last-practised phrase, generated English). A joined string has no seam to hang a
`dir=` on partway through, so isolating it correctly required rebuilding the array as
JSX nodes (`<span dir="auto">`/`<span dir="ltr">` per fragment) joined with an
explicit separator, rather than adding an attribute to existing markup. This is more
than the "direction wiring only" the contract asks of a non-loop file, but there was
no lighter way to give each fragment its own bidi base — flagged here rather than
left for a reviewer to have to notice on their own.

**The scanner's own comment-stripping had a latent bug this work exposed, not
introduced.** `stripComments` treated any `'`/`"` as a real string delimiter and
scanned forward, unbounded, for its match. Plain JSX text containing an apostrophe
(`StageDetail.tsx`: "That stage doesn't exist.") is not a string at all; hitting that
apostrophe put the scanner into a phantom "inside a string" state that swallowed
everything after it — including real comments — until an unrelated quote later
happened to close it, cascading through the rest of the file. This had been silently
true all along and only surfaced because a new comment inside the corrupted span
happened to quote `dir="ltr"` in its own prose, which the (no longer stripped) comment
then exposed to the new block-isolate scan as a phantom real attribute. Fixed at the
root: a `'`/`"` now starts a real string only if its match appears before the next
newline (every real string/attribute value here is single-line); otherwise it passes
through as ordinary text. Backtick template literals keep their unbounded, multi-line
scan. This makes every check in the file more trustworthy, not just the new ones.

## The content leads: direction on the group, and a colour list that is bounded on purpose (2026-09-11)

**Direction lives on the GROUP, never on the title.** `dir="auto"` was on 47 title
elements and on no container anywhere, so a Farsi title resolved RTL and hugged the right
edge of its cell while its own English caption hugged the left. The fix is not a new
mechanism — it is moving the SAME native attribute up one level, to the element that
holds a title together with the details belonging to it. Two consequences are worth
recording because they are not obvious:

1. `dir="auto"` resolves from the FIRST STRONG CHARACTER in the subtree, so where an
   English eyebrow precedes the title in the DOM (Today's Practise-now card, the close
   screen's header, Session Plan's minutes/bucket line) the group is drawn around
   title + details and the eyebrow is deliberately left OUTSIDE it. Wrapping the whole
   card would pin the group LTR and change nothing.
2. Direction alone does not move text. Several groups sit under an ancestor pinning
   `text-align: left` (a picker row button, the practice screen's centred column), and
   `left` is inherited as a COMPUTED value — it does not re-resolve per element. Those
   groups set `text-align: start` on themselves.

The sweep is held closed by `src/components/direction.test.ts` rather than by care, and
its exception allowlist came out EMPTY: every title on every surface had a group it could
join. `PathwayDetail`'s stage rows were the candidate exception (an ascii-looking code
like "2A" leading a Farsi title) — but the Setar and Tar seeds author stage codes in
Farsi (`نشست`, `شور`, `ماهور`), so grouping code + title is both correct and what the
owner actually sees. Even where a group DOES resolve LTR from its code, that is the point:
the code and the title then agree instead of pointing at opposite edges.

**The colour list is bounded, and the planner's "six failing tokens" was an undercount.**
The plan measured each foreground token against `--bg` only. Two tokens fail there and
were missed (`--tone-progress` 4.41, `--tone-rest` 4.26), and more importantly `--bg` is
not where several of them RENDER: `--tone-rest` only ever appears as `.badge`/`.chip`
text over its own translucent `--tone-rest-soft` fill. `src/styles/contrast.test.ts`
therefore lists the pairs each token is ACTUALLY rendered on, compositing a translucent
fill over the card it sits in, and asserts them in all three palette blocks.

That honest list moves EIGHT light tokens (`--text-faint`, `--accent`, `--gold`,
`--tone-alert`, `--tone-warn`, `--tone-progress`, `--tone-good`, `--tone-rest`) and FOUR
dark ones (`--text-faint`, `--tone-alert`, `--tone-progress`, `--tone-rest`) rather than
the six + one the plan predicted. The list was NOT trimmed to make that arithmetic come
out right: an uncovered token is supposed to be a visible omission, and dropping badges
would have left two of the five tone tokens with no coverage at all. Three of the four
dark moves are 1–7 units and imperceptible. `--accent-contrast` (white on the primary
Start button, 3.95 at HEAD) needed no move of its own — darkening `--accent` to clear AA
against the page took that pair to 5.94. Every `-soft` fill, `--text`, `--text-dim` and
`--accent-dim` are untouched, because they pass.

**Both light blocks, every time.** `global.css` declares the light palette twice — at
`:root[data-theme='light']` and again inside `@media (prefers-color-scheme: light)
{ :root:not([data-theme]) }`. The duplicate is what an owner who never picked a theme
sees, so the test asserts both blocks AND that they agree token for token.

**Reading the stylesheet needed a workaround, not a config change.** `src` is typechecked
by `tsconfig.app.json`, which does not enable node types, and Vitest blanks every `.css`
module — `?raw` included — unless `test.css` is on in `vite.config.ts`. Both files are
outside this lane's scope. So the contrast test reads the real file through a dynamic
import whose specifier the compiler cannot resolve statically. Reading the REAL file is
the whole point: a table of colours copied into the test would keep passing while the app
shipped something else. The direction test needs no such trick — `import.meta.glob` with
`?raw` works for `.tsx`, and a glob also means a NEW page is swept in automatically.

**One ReviewPlan on the close screen.** The collapsed summary line and the expanded date
field are two renderings of ONE value, with a manual correction folded into it rather
than held beside it. The guarantee had to be structural: `CloseBlock` previously called
`planNextReview` twice (once for the preview hint, once inside `pickResult` to seed the
field), which is exactly the drift r-explainable-scheduling exists to prevent. A pure
formatter (`reviewSummaryLine`) renders the line and computes nothing, so a divergent
date is unrepresentable rather than merely remembered about.

**Today's order was built the other way round, tried, and REVERTED — by design.** The
lane built Practise now directly under the instrument switcher with Plan and Routines as
two compact peer doorways beneath it, on the argument that orchestrating a session is a
choice you make INSTEAD of taking the suggestion. It shipped as one ordering change with
no data or state implication precisely so the owner's own device could settle it. It did:
on 2026-09-11 the owner judged the original order better — Plan and Routines read as
belonging at the top of the page, and recommendation-first felt less natural — so the
order went back. That reversal is a PASSING outcome of the check, not a failure of the
lane, and everything else the lane built stands.

Worth recording for whoever reads the code next: BOTH orders keep the recommendation
above the fold at 390×844, so nothing about this ordering follows from the phone
constraint or from any other rule in AGENTS.md. It is a taste judgement that only the
owner can make, and the argument for recommendation-first is genuinely available to
re-derive — which is exactly why `Today.tsx` and AGENTS.md now say, in so many words,
not to act on it without asking.

**Rejection findings, addressed (fresh review, 2026-09-11).** A sealed fresh review of
this lane's diff returned `request_changes` against two families, fixed comprehensively
rather than by patching the two cited examples:

1. **Mixed-content groups and completeness.** Grouping a Farsi title with an
   ALWAYS-ENGLISH generated detail (`buildReason`, `planSegmentReason`) under one
   `dir="auto"` fixed the ALIGNMENT but broke the detail's own bidi ordering: the Farsi
   title's resolved RTL base became the detail's base too, and FriBidi renders a trailing
   neutral character (the sentence's own full stop) using that base when nothing more
   specific claims it — so it visually jumped to the start. Fixed by nesting a
   `dir="ltr"` isolate around each such detail (Today's Practise-now card and secondary
   recommendations, ItemDetail's "practise this part now", Session Plan's segment
   list and runner) — grouping and alignment are unchanged, only the isolate's own
   internal ordering is fixed. A structurally identical bug existed the other way round
   for FREE TEXT the owner typed after a fixed English label (ActiveBlock's
   `constraint`/`problem`, "last time you decided to try"): the label was the subtree's
   first strong text, so `dir="auto"` on the whole line resolved from the label and never
   saw the owner's own (possibly Farsi) words — fixed the same way the codebase already
   excludes an eyebrow, by giving the VALUE its own nested `dir="auto"` and leaving the
   label outside it. Today's Routines doorway had the same eyebrow-first bug at the
   button level ("Resume your routine"/"Routines" decided the direction, not the routine's
   own name) — fixed by moving `dir="auto"` off the button and onto a block wrapper
   around just the name, mirroring the shape `ElsewhereSessions` already used a few lines
   above it (an inline `<span>` there would silently break `.truncate`'s ellipsis, since
   `overflow`/`text-overflow` do nothing on a non-replaced inline box). ActiveBlock's
   header stayed CENTRED despite the contract requiring Farsi right / English left on that
   screen — the page's own `text-align: center` (correct for the timer ring and buttons)
   was never overridden for the title group; it now sets `text-align: start` on itself,
   which is a deliberate LAYOUT CHANGE for English on that one screen and is documented in
   AGENTS.md as not conflicting with "English keeps its layout" elsewhere (that non-goal
   guards against a Farsi-style right-align, not against ac-6's explicit left-for-English
   requirement on Active).

   The COMPLETENESS gap: `direction.test.ts`'s "every surface has a group" check passed
   as long as ONE group survived anywhere in the file, so deleting the Practise-now card's
   own `dir="auto"` still passed because Today.tsx has several unrelated groups. Fixed
   with `GROUP_SITE_INVENTORY` — every group-level site recorded in order, duplicates
   included, asserted with `toEqual` against the live scan, so removing any ONE recorded
   site anywhere fails regardless of what else survives in the same file. Building that
   inventory surfaced a second, unrelated defect in the scanner itself: this file's own
   prose repeatedly writes the literal string `dir="auto"` in comments, and the naive
   regex scan matched those too — usually producing a site with no real enclosing tag, but
   at least once walking backward out of a long comment and mis-attributing an unrelated
   component tag from elsewhere in the file as if it were the match's real element. The
   scanner now strips `//` and `/* */` comments (copying string/template literals through
   verbatim, since that is where a REAL `dir="auto"` attribute value lives) before
   matching.

2. **CloseBlock manual-date preservation.** `pickResult` cleared the manual `override` on
   every result change — correct when the engine actually re-plans (a fresh judgement
   deserves a fresh plan, not a stale correction pinned to the old one), wrong when it
   doesn't: a manual-mode item (`item.reviewMode === 'manual'`) has no automatic plan for
   ANY result, so a date the owner had just typed in was never tied to a particular
   judgement, and clearing it turned a deliberate "come back on this date" into an
   accidental decline the moment they picked a different result. Fixed by gating the
   clear on `reviewOverrideSurvivesResultChange(item.reviewMode)`
   (`src/components/format.ts`) rather than calling `planNextReview` a second time inside
   `pickResult` — CloseBlock's single `ReviewPlan` derivation is unchanged; this is a
   boolean read of the item's own mode, not a second value that could disagree with it.
   The predicate is tested against the real engine across all six results for both a
   manual- and an auto-mode item, not asserted in prose alone.

**Second rejection, closed as a family rather than as four counterexamples
(2026-09-11).** A second sealed review found the FIRST fix's isolate pattern had not
been applied everywhere it was needed: `CloseBlock`'s own "A few seconds to capture
what happened." sat bare in the item-title group (the identical defect the first
rejection fixed elsewhere in the same file's neighbours), and `ClassQuestions`'
question/problem/last-observation carried no isolate of any kind, unlike the
`ActiveBlock` shape the first fix established. Rather than patching just those two
call sites, the whole surface list was re-audited for the same two shapes:

- **Fixed English copy/metadata bare in a group** — beyond the two named sites, the
  same "N segments · M min" phrase existed identically in THREE places
  (`Today.tsx`'s `TodayRoutineRow`, `PathwayDetail.tsx`'s `RoutineRow`,
  `StageDetail.tsx`'s `RoutineCard` — one component per surface a routine can be
  started from, never refactored into one shared component), `StaleNote`'s "Running
  far past its target…" (rendered inside two different title groups), Today's due-review
  caption ("due `relativeDay(...)`"), the NAS-reference warning sentences
  (`Lessons.tsx`, `ItemMaterial.tsx`), `ItemDetail.tsx`'s "Study source:" label and
  `StageDetail.tsx`'s "Added "…" — not practised yet." undo banner. Every one now
  carries the same nested `dir="ltr"` isolate as the first fix's `reason` spans.
- **Independently-authored values bare in a group** — `PathwayDetail.tsx`'s
  `pathway.description`/`pathway.note`, editable independently of the pathway's own
  name, needed the same `dir="auto"` isolate `ActiveBlock`'s `constraint`/`problem`
  already carry.

**The test itself was the real gap, not just the four sites.** `direction.test.ts`
proved a GROUP carries direction; it never proved a CHILD inside it does. A generic
"no bare Latin text in a group" rule would have forced changes to the already-correct
`ActiveBlock` label shape (`Constraint: ` stays bare on purpose, immediately followed
by its own isolate), so the new check (`unexemptedPhrase`) walks a group's body in
source order, judges an accumulated run of exposed text at each TAG boundary (never at
an expression boundary, or `{n} segments · {m} min` fragments into single innocent
words), and exempts a run — regardless of its length — the moment it is immediately
followed by an element carrying its own `dir=`. Two recorded ledgers
(`ISOLATED_VALUE_SITES`, `LTR_ISOLATE_SITES`) cover what no source scan can prove:
an expression's own content (`{q.currentProblem}`) is opaque from source, and a
component like `StaleNote` renders its isolate from its OWN definition, invisible from
any of its call sites. Both carry the same visibility contract as
`GROUP_SITE_INVENTORY` — a new site must be added, visibly, never inferred silently.

## Serving NAS class recordings over HTTPS (Task 3, 2026-07; CORRECTED 2026-09-10)

**Problem.** The app runs on an HTTPS origin (GitHub Pages). Class videos and scores
live on the Synology NAS under `homes/ethan/SNDK/video-courses` (on disk:
`/volume1/homes/ethan/SNDK/video-courses`). A lesson reference stores a *relative*
path (e.g. `setar-classes/session-1-…/video.mp4`); the app joins it under a **NAS
base URL** set in Settings. Two things must be true for playback:

1. The base URL must be a real `https://` origin. (A scheme-less value like
   `ds220plus.taild1d1f7.ts.net` was previously concatenated raw and treated as a
   *relative* URL against the Pages origin — so every recording opened the same
   in-app 404. Fixed in `normalizeBaseUrl` / `resolveRecording`,
   `src/domain/recordings.ts`.)
2. The folder must be served over HTTPS. DSM on `:5000` does **not** serve raw
   files, and plain `http://` links are mixed content that iOS blocks.

**What is ACTUALLY running (probed 2026-09-10, and this corrects what this record
used to claim).** This file previously recorded *Tailscale Serve on the Synology* as
the chosen mechanism, with a runbook. That is **not** what is in place, and an agent
following that runbook would have configured the wrong thing:

- There is **no Tailscale CLI and no Tailscale.app on this Mac**.
- `https://192.168.0.20:5010/` answers **HTTP 200 from nginx** and already serves
  **real browsable directory listings** (mod_autoindex-style "Index of /"), whose
  document root IS the `video-courses` folder — it lists `setar-classes/`,
  `tar-classes/` and `classical-guitar/`, and `/setar-classes/` answers 200. So the
  existing relative references already resolve against it, and a **Browse** link
  needs no server change whatsoever; the capability was already there and unused.
- The certificate is Synology's own default (`CN=synology`, issuer
  `Synology Inc. CA`) and does **not** match `192.168.0.20`. That is why this works
  on the MacBook, where the exception has been accepted, and why **each new device
  must accept the certificate once** before NAS links open there. A certificate
  prompt on the iPhone is INFRASTRUCTURE, not an app defect.

**Current base URL:** `https://192.168.0.20:5010` (LAN only).

**The app is deliberately TRANSPORT-AGNOSTIC, and that is now enforced rather than
hoped for.** A reference pasted from the NAS listing is stored **relative** to the
configured base (`relativizeReference`, `recordings.ts`, tested) instead of as the
absolute URL the browser gave you. An absolute URL would pin that reference to one
route to the NAS — dead on a phone away from home, and dead everywhere the day the
base URL changes. Because only the path is stored, **choosing the transport is a
decision that can be changed later without rewriting a single stored reference.**

**That choice is deliberately left OPEN.** Staying on the LAN address, moving to
Tailscale (`ts.net` gives a valid certificate and tailnet-only access; Go's file
server supports Range requests, so video seeking works), or putting a reverse proxy
in front are all still available. Whichever is chosen, only the Settings base URL
changes.

**Rejected alternatives.** WebDAV (auth prompts break iOS inline video); per-file
File Station share links (unmaintainable — one link per file). Also deliberately NOT
built: a `scan:nas` index feeding an in-app file picker — the NAS already renders
browsable listings, so browse → copy → paste closes most of the gap without adding a
build script, a generated reference module, a staleness story and a Mac-only
dependency. Revisit only if browsing and pasting proves insufficient in real use.

**Never modify the recordings themselves** — the app only stores references, and
removing a reference never touches the NAS file.

---

## Session Plan — algorithm & evidence (2026-07-18)

The Session Plan (`src/domain/plan.ts`) lays out a time-budgeted session as ordered
segments in five buckets (warm-up · lesson · review · deep · cool-down). It reuses the
recommendation engine's `scoreItems` — no second ranking — and is pure and deterministic.

**Decisions.**
- **Minutes always sum to the budget.** A largest-remainder split by bucket weight, each
  segment ≥ 2 min; when the budget can't seat every segment, the lowest-priority ones are
  dropped before allocation. This is the one load-bearing invariant and is tested across
  15/20/30/45/60 and the edge cases.
- **The plan runs REAL blocks, not a countdown.** The runner drives the existing
  start→active→close flow; `closeSession` advances the plan only when the closed block was
  the current segment. `RoutineRunner` (the warm-up timer) is deliberately left untouched.
- **The running plan is ephemeral** (store-only, never in `PracticeDB`) so it never syncs
  or lands in a backup as data.
- **Shares are sane defaults, adjustable, never "optimal".** Bucket minute shares come from
  `SchedulingParams` (Settings) — the app makes no claim of an ideal ratio.

**Evidence (used as rationale for the SHAPE, not as precise prescriptions).**
- Spacing effect → short, spaced segments + SM-2 (Cepeda et al. 2006; Simmons 2012).
- Contextual interference / interleaving → the no-adjacent-same-item mix and the "it feels
  harder; that's the point" framing (Shea & Morgan 1979; Carter & Grahn 2016; Stambaugh 2011).
- Retrieval practice → short review slots (Roediger & Karpicke 2006).
- Deliberate, goal-directed practice → one focus per segment (Ericsson et al. 1993;
  Duke, Simmons & Cash 2009).
- Sleep consolidation → cool-down / end-on-stability (Simmons & Duke 2006).

No claim of an optimal minute ratio is made; the shares are defaults the user can adjust.

## 2026-11-30 · Chosen class references use schema v18

The owner approved v18 because Combine and archive renames depend on the recorded class. The upgrade preserves v17 records verbatim and sets the version. It infers no class from dates, names or paths. A v17 client refuses the newer snapshot.
