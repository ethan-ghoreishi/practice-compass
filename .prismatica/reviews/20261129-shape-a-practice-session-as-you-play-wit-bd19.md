---
id: 20261129-shape-a-practice-session-as-you-play-wit-bd19
contractId: 20261129-shape-a-practice-session-as-you-play-wit-bd19
patchId: 43ad38b770f5e91bdbd431f7659fdc7465c75adb
reviewer: claude
state: sealed
verdict: request_changes
findings:
  - family: sync-retry-is-bounded
    summary: A sync that ends in 'moved' must compare again, but never loop without
      a bound. The rework returns rerun whenever the in-memory rev differs from
      the durable envelope's, and syncNow reruns with no limit.
    counterexample: "A persist write fails without a stale window (quota or abort,
      as ac-12 injects), so the in-memory rev stays ahead of the stored
      envelope. buildFullBackupWithRev swallows the rejected storageSettled()
      and snapshots the durable rev. local.current() is false, so runSync
      returns MOVED: from the in-sync branch, or from push after publish has
      already uploaded blobs, a tree and a commit. applyOutcome sets
      rerunWanted, and the do/while loop in syncNow repeats at once and never
      stops. Every lap re-reads, base64-encodes and SHA-1s every attachment and
      calls GitHub, and the status stays 'Comparing again.', never an error. The
      githubSync comment 'It cannot spin' is false. syncEngine tests assert only
      that one run returns rerun; nothing tests that the loop ends."
  - family: rollback-route-after-storage-upgrade
    summary: At heavy tier, the rollback route must be stated truthfully and tested
      on a device that has run this build. The decision record must not claim
      the opposite.
    counterexample: The Dexie v3/v4 upgrade puts a version-18 envelope under the old
      kv table name (keyPath retiredKey), so the prior build 4c7f610 on the same
      origin would read data it treats as too new, with no recovery door, and
      its writes are refused (asserted in
      practice-session-inbound.browser.test.ts). That test restores the retained
      v17 backup only BEFORE the origin is upgraded, and never cold-loads
      4c7f610 after the upgrade. DECISIONS.md still says 'an older build reads
      past it, so there is no schema bump' and 'Rollback is reinstalling the
      previous build… hydrates this build's persisted state… imports its full
      export'. Both contradict the v18 entry, io.ts validating lessonId, and the
      test's /newer version/ refusal. docs/product-spec.md's 'an older build can
      only restore a backup taken before the upgrade' no longer holds on an
      upgraded origin. The only route that might still work (export, clear site
      data, restore in the old build) is neither stated nor tested.
  - family: operator-compatible-release
    summary: An outstanding operator request must keep a usable recovery path when
      the installed release stops answering its handshake. Today the two
      refusals point at each other.
    counterexample: A pending note exists, from a lost reply or a publication still
      unconfirmed. The installed pair's version then fails with a non-255 exit,
      for example after PC_REMOTE_NODE moves in a DSM Node update (exit 127), or
      when a release module changes. Resume and apply then refuse with 'not the
      one this Mac app was installed with… Install again or roll back', and the
      Swift app keeps the note. Install and rollback refuse while that note
      exists ('Finish the pending change in the installed app before switching
      releases'), so the only way out is deleting ~/Library/Application
      Support/PracticeCompass/setar-operator-pending.json by hand. The 30
      November native rehearsal also records 'The first reinstall returned an
      error' without saying why or what it left switched.
createdAt: 2026-11-30T12:38:59.892Z
sealedAt: 2026-11-30T13:53:38.594Z
---

# Review: Shape a practice session as you play, with simpler feedback and class material

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261129-shape-a-practice-session-as-you-play-wit-bd19
- **Issue:** https://github.com/ethan-ghoreishi/practice-compass/issues/64
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Diff patch-id:** `43ad38b770f5e91bdbd431f7659fdc7465c75adb`
- **Computed by:** prismatica 0.13.0 · build sha256:20755b1b381377fd · installed package, not registry-verified

## The plan the owner approved

Verbatim. `assumptions` and `possibleConflicts` are the Planner's advisory
reading — check them against the diff rather than accepting them.

````yaml
# Approved intent: Shape a practice session as you play, with simpler feedback and class material

The owner imported this plan and confirmed the change. Its approved meaning is
recorded here verbatim; the transport snapshot is deliberately omitted.

- **Kind:** existing-flow
- **Risk tier:** heavy
- **Builder:** claude

## What the owner asked for

This is the wording the owner and the planning agent settled on together, taken
from the plan itself — not a description reconstructed afterwards.

> Make daily practice flexible and effortless. Let me give released minutes to the item I choose, rearrange unfinished work and see the time spent and left in plans and routines. Simplify creation, practice feedback and later item management while preserving equivalent musical decisions and history. Let me add the first NAS reference or choose existing class material. Make future lessons, archive refresh and genuine piece or roster decisions understandable without Terminal or CSV editing. Bound the Mac sound investigation. Audit the whole product for material UX, reliability, accessibility and security failures and fix evidenced problems within these boundaries. One HEAVY lane, built by Claude, with independent review and minimal owner work. Reassess authentication, publication and future upgrades of the Mac workflow. Protect saved data and files through overlapping work and interruptions. Bind session progress to the block actually started. Align whole-app audit repair scope and give each acceptance family a distinct proof boundary. Keep the contract builder-neutral with Claude selected by default.

## Why

Keep the musician in control of time, preserve the meaning of recorded feedback and retain one archive authority. Fix demonstrated attachment loss and plan misattribution in their shared boundaries. Reuse the deployed writer and publisher. The whole app is open for inspection; only requested behaviour or a demonstrated material defect earns a patch.

## Today

Baseline is the snapshot of GitHub main. Evidence below uses the attachment filenames (1.png is Image #8).
• 1.png: Lessons → ArchiveRefresh fetches a published index through archiveIndex, compares it with the accepted graph via planArchiveImport, then stages decisions until commitArchiveImport re-plans, checks revision and waits for storage. Refresh, Open archive root, details/help, dates, digests, commit, zero counts and diagnostics compete with the Class 42 Link/Create separately/Skip/Clear answer choice. Summary counts outstanding answers while answered rows remain editable, explaining “0 to decide” beside “Needs a decision”. A weak candidate is correctly a question.
• 2.png: Hide differences opens already-reviewed discrepancies. DifferenceRow presents each local and registry value. Keep my value removes a pending apply-field choice, Use archive value stages exactly one field. Apply commits, Cancel abandons staged choices. Unchanged disagreements are already distinct from a newly changed registry field. Rework the prominence, preserve revisiting a decision.
• 3.png: ItemNotes owns show/hide, Edit and the item notebook. Study ideas can seed a separate study item. Files → Add file stores an attachment blob and owner metadata. Details renders identity values. MaterialSection in ItemDetail returns null for an unbound empty item before mounting ReferenceEditor, contradicting its comment. addItemReference and itemFiles already support the first reference. itemFiles combines scoped archive resources, course media, direct links, eligible lesson references and item attachments. lessonFiles alone omits authored lesson recordings by design. ReferenceEditor clears immediately after a store call; same path can be appended twice although the rendered list deduplicates it.
• 4.png: Next practice uses nextPractice/effectiveReturnDate plus live class commitments. Working on this / Keep fresh edits returnIntent. Change review date sets an item-owned date and open review row; Review scheduling explains standing mode/ownership and transfer. Status edits the item. The example prints the same stored date twice, but a class opportunity and a protected review can legitimately differ.
• 5.png: ItemForm serves kind-first creation and editing; QuickAdd takes a title. Status drives fragility, eligibility including resting, mode defaults and legacy intention. Primary focus seeds the block from item, strand or other. Personal priority (importance) and current effort (difficulty) weight ranking and review intervals; effort also affects easy-work candidates. The five-point controls are subjective inputs. Neither is evidence of playing ability.
• 6.png: CloseBlock defaults scope to focused, permits whole-item check, and accepts one of six block results or deliberate no result. Scope and result feed decideReview/status suggestions and block history. A focused stable result is valuable evidence about that work and cannot establish retention of the whole work. Routine feedback has different write semantics.
• 7.png: Expanded Change/Done edits staged status, primary focus, difficulty and return intention. Done collapses; Save closes the block and applyCloseEdits writes explicit edits. Status ‘Keeping fresh’ and intent ‘Keep fresh’ look interchangeable; explicit intent can differ from readiness and absent legacy intent derives from status. The screenshots show expanded controls, not four mandatory questions on every close.
• 8.png: Expanded review editor shows comeBack, date, type, explanation and Done before selecting a result. Retention can be a display fallback; an empty native date affordance is not evidence of a scheduled date. reviewTypeFor suggests the review row's purpose, not a second quality score. CloseBlock derives a ReviewPlan; computeReviewOutcome decides row completion and date together, then closeSession writes. Why this date opens the explanation in place. Manual, fixed and automatic modes also appear in the item form/Settings.
• SessionPlan filters Give to one by freedRoom; reuseFreedMinutes uses the same 25-minute limit or warm-up/cool-down share for explicit and automatic grants. Preview reorder exists; PlanRunner exposes Skip/Remove but no pending reorder. planRunTime knows saved minutes and pending targets; active elapsed comes from sessionElapsedSeconds. Routine preview already reuses or spreads time via fitRoutineToMinutes. RoutineRunner pairs frozen authoredSegments with effective segs by index; locateClock and segmentBoundaries own its timeline. Run contents hides totals.
• Sound: startMetronome reuses a running context. Test sound primes a fresh shared context; onContextReplaced stops outstanding beats. A test cue and a restarted metronome are distinct actions. Frozen currentTime, OS output and audibility after long idle are hypotheses.
• Safety audit: importFullBackup awaits replaceAllBlobs (clear plus bulkPut), then may refuse based on unfinished practice or revision. The unchanged local metadata can now reference absent or different bytes. importDB also precedes confirmation that its persisted state landed. A later retry cannot promise recovery of displaced local bytes. Reproduced on main using real IndexedDB in a disposable Chromium profile: export an empty baseline, add one synthetic PDF, start importing that baseline, then immediately startItemSession before the import settles. The import refused, the block and attachment metadata survived, getBlob returned no bytes and the next full export omitted the file. No personal data was used.
• Baseline audit: disposable route sweep at 390×844 Chromium/WebKit and 1280×900 Chromium; 30 light/dark captures of Today, repertoire, item, close and settings. All seven UI/Setar checks and twelve live/session family checks passed. Those checks cover geometry, names, direction or specific state, not task comprehension or every focus transition. Today has one visible first recommendation; the phone close capture devotes almost a viewport to an optional item editor. npm registry audit found 27 affected package entries (11 high) including two high production entries in one React Router chain; the listed advisory concerns RSC action handling, while this app mounts a static HashRouter. Counts alone do not establish deployed exposure.
The four additional material, contrast and replacement-decision suites passed 46 tests. Repo-wide performance and physical assistive technology were not independently benchmarked. Shared-path audit targets include whole-state subscription/derived material recomputation, base64 attachment memory during export and snapshot publishing; require a measured delay or reachable failure before optimising.
Reassessment at the same HEAD: beginPlanSegment and ordinary startItemSession both call startSession. closeSession credits the plan pointer by itemId; skipPlanBlockUnsaved and active-screen controls also use item equality. In disposable Chromium an ordinary start of the pending item and a three-minute close, without any plan Begin, saved one block and marked the plan row done with three minutes. Routine ownership differs: authored/effective arrays are paired by occurrence and the clock can advance while its list is open.
Zustand writes the entire device envelope to kv. Attachment add/delete straddle metadata and blob writes. Owner deletion and reset issue async cleanup. Export captures db/rev ahead of an async blob read. Sync normally treats attachment ids as immutable: both normal push and conflict archival reuse a prior SHA by id, and in-sync detection hashes the database. A full import can supply different bytes under the same id. An import-only lock or transaction cannot by itself protect later stale writes or outgoing copies.

## Instead

Start with three feasibility checks: the synthetic attachment refusal, same-item ordinary close, and launching a read-only operator connection from Finder with its normal environment. Resolve the boundaries they expose before building downstream controls.

Session. Preview Remove leaves unused time. Spread, regeneration and automatic selection retain their ceilings. Explicit Give to one can spend all released time on any remaining row, repeatedly, including warm-up or cool-down. Budget 5–120, useful floors, class omission consent and stale-preview refusal still apply. Update both recipient visibility and execution. Allow touch and keyboard reordering in the plan and routine preview and after Start. Between plan blocks the next unstarted row can move. Running, paused or closing work stays attached to the exact occurrence begun through the plan. A direct start of the same item remains ordinary. Reorder/Skip/Remove/End, Active/Close/Back/Resume and Today must agree about ownership; late taps never operate on a new row at an old position. Ending a plan leaves a live block recoverable and unable to advance another plan. An older run with ambiguous block origin remains playable and closable: save the practice, leave disputed plan credit unassigned and keep pending work reachable. Choose the smallest local representation that proves attribution. For an active plan segment, Begin/Skip from a second view must resume, refuse, or deliberately skip that very block with the stated effect; the pointer must never move away while its clock is still recording against it. A routine moves the authored/effective occurrence together, preserving repeated item bindings, unbound segments, cues and the template.

Time. One quiet session line beside the active timer, also available between blocks. Spent means session clock time including time later skipped, excluding pauses and gaps between blocks. Remaining means the current target still to play plus future selected targets; an overrun never consumes a future row. Recorded practice is separately labelled where needed, can differ from elapsed after edits/skip, and uses existing rules. Reuse elapsed functions, frozen segments and run-local bookkeeping only where the plan would otherwise discard measured elapsed. No independent ticking clock. Older runs with incomplete evidence label a partial total or use a labelled recorded figure. Off-plan time never enters a plan total. A started occurrence deliberately discarded contributes its elapsed clock time once, with zero recorded practice; retain its existing pending/skip semantics. Preserve routine automatic boundary progression; after its effective timeline ends, remaining is zero, displayed clock time is labelled honestly and waiting for Finish adds no bound-item credit. Reordering changes neither time figure at the instant of the move.

Feedback. Title alone creates; put recurring item preferences behind one optional entry on create/edit. Let the start screen suggest mode and focus and allow a per-block override. Practising shows the last next action, timer and optional notes/material. On ordinary close let the musician choose a result and save, two actions from the close screen; words and a next action stay available. Show focused scope as the readable default with one accessible whole-item override. Keep the no-result route explicit. Show one next-practice answer with exceptional ownership/date information only when relevant. One disclosure can reach adjustments, including type, decline and date. Never show a selected-looking synthetic date/type before evidence supports a plan. Item detail is the durable home for readiness, focus, priority, effort, intention and date ownership. Keep a convenient intentional item edit at close without duplicating two settings panels. Distinguish present readiness from how soon to return in the musician's language. Keep global formula controls in Settings. No scheduler coefficient, default, history rewrite or schema migration is proposed. Count the two actions after arrival on ordinary Close. A type-only override never acquires ownership of the date.

Class and archive. Keep the registry as the canonical declaration. Exact registered keys follow the scanner automatically. One role-parsed unknown name grouped with its files is a candidate; offer new piece, correction to a chosen existing identity where applicable, or leave unresolved. Literal registry match is evidence; an alias, similar spelling, title, personal take or repeated filename is never identity authority. Register with minimal identity; ask whether taught in this class only when needed for an unnamed demo, with an independent leave-with-class choice. Never treat ‘register’ as consent to the roster. Show a named existing item/lesson candidate when the reconciler needs a link. The owner can defer ambiguous work without losing already usable class material. Preserve boundaries on all-or-nothing apply and unanswered questions; do not silently apply a partially answered preview. Show the actual resulting roster before confirmation. Independent choices can share one preview when the writer supports that effect; no invented bulk transaction. Lessons clearly offers creating a future class before any files exist. Refresh presents musical changes, unresolved questions and a truthful principal action. Group technical details, path-level notices, hashes, access and reviewed differences behind an optional disclosure. Group issues sharing a cause by class and decision. Keep owner values by default, without asking again for settled unchanged differences. New registry changes are inspectable. Bound lessons re-use identity, weak links ask once, answers can be changed before Apply. No automatic duplicate or auto-adoption by date alone.

Mac workflow. Deliver one installed, clearly named Finder/Spotlight action, identifiable from Refresh, opening directly at outstanding classes. Known files take the ordinary drop-and-Refresh route. For exceptions prefill the candidate, class, files and proposed effects. Selecting the musical answer and confirming is enough. A later visit shows the remaining decision or offers recovery for a pending publication. No per-file login, typing paths, terminal, CSV, copying payloads or AI. Phone Refresh and practice continue independently.

Use existing host-verified SSH with normal OS-protected authentication. No automatic host-key acceptance. The existing stored login is usable on this Mac; do not assume the same keychain item is available on another machine or share it with the publisher. A fresh install can prompt once through the OS. Use private, owner-controlled local connection configuration. A locked/changed credential may require OS sign-in or Cancel, without a partial write; changed host identity fails safely. Never store a reusable secret in the launcher, argv, logs, transferred payload, repository or browser. Ensure the release can locate the existing private journal/configuration or explicitly establish its approved location before the first write. Never silently start a parallel recovery journal for the same pending operation. Keep one fixed operator entry and pass untrusted filenames, keys and choices as data. The browser, imported index and synced content cannot initiate writes. Execute the reviewed maintenance code AND its imported scanner/publisher modules from a verified owner-controlled release location, or an equivalent trusted execution path. A digest check followed by running a service-writable file is insufficient. No separate catalogue or logic fork. The existing publisher runs as its service user through the fixed, validated-hash/holder handoff. Private journal and rollback stay outside Drive, served media and shared executable paths. Reuse the existing writer’s stale checks, rollback and retry. Distinguish filed locally on NAS, publication pending/unknown, confirmed at the intended digest, and accepted on this device after Refresh. Disconnection after Apply calls for inspection before retry. A scheduled run or zero exit alone cannot prove that the expected index was published.

Install and updates are technical work owned by the builder, including packaging and configuring one launch action. Use a repeatable install of reviewed release artifacts with known provenance, compatible Mac and NAS components, actual ACL/path checks and rollback to the prior compatible version. Keep local credentials, settings and maintenance state across upgrades. If an operation is outstanding preserve a compatible recovery path. An unavailable or incompatible installation must fail before mutation and give a clear next action. No new service, permanent elevated key, updater, sudo expansion or production test declaration.

Material. One Material entry on item detail works empty or populated. Offer add a link, choose a known class file, or add an eligible small attachment. Select a single file within a named class on this instrument, with role and provenance visible, including authored recordings and accepted archive material. An explicitly chosen class recording stays recognisable as whole-class context; no implicit piece membership, no attachment copy, NAS directory crawler or automatic assignment to siblings. Reuse PracticeItem.references for deliberately pinned files, itemFiles for rendering and the resolver for opening. Normalise same-base paths, preserve root identity and unavailable states, handle reselection and removal. Existing automatic archive provenance and hides still win on automatically composed rows. A direct link is an owner-managed reference; explain moves/unavailable paths honestly. Whole-course links retain their own media root. Missing NAS leaves practice usable. Refuse newly entered credential-bearing URLs across item and lesson input paths before durable save; legacy authored records survive untouched without printing credentials in new screens or evidence. Preserve the selection on a failed save. A malformed or credential-bearing new link never receives successful new-reference feedback.

Storage. Every accepted operation must be explainable in a single order. An install commits a recoverable database envelope and its matching files. A refused/aborted install leaves prior bytes (including old-only and same-id/different-byte cases), records, drafts and subsequently acknowledged local work intact. If the process closes after commit and before the UI hears back, reopen yields the committed version; reconcile unknown outcomes before retry. Success, sync bookkeeping and draft cleanup belong to the write that landed. An explicitly accepted full backup with files:[] restores the declared empty set. A state-only file leaves bytes in place and requires compatible locally available files for every referenced attachment. Do not demand proof of historical byte equality from a format that never recorded a digest. No orphan sweeps. Preserve deliberate erasure, migration, too-new refusal, pending-practice deferral and legacy recovery rules.

For overlapping requests, preparing/validating the candidate is non-destructive. Serialising or declining a competing action with a clear retry is sufficient. A stale-window safeguard must cover later ordinary saves too; it needs no live collaborative merge. Verify what actually landed after reopening rather than relying on an in-memory revision or toast. Map normal persist and pending saves, add/remove attachment, item/lesson deletion, demo/reset, repeat installs, export/pre-sync archive, pull and Keep remote against the shared commit boundary. Include two same-origin windows sharing IndexedDB: a stale writer after a committed replacement cannot resurrect obsolete metadata or clear new bytes. A module mutex and an in-memory rev cannot alone establish authority across windows. Either commit in order, re-read/retry from current state or refuse visibly and retain the input. Test real overlap at the shared boundary and a representative caller, not a Cartesian product. No general multi-device lock or new merge strategy. A complete export, published snapshot and archived losing copy must each carry matching content. The same attachment id/size/metadata does not establish equal bytes across imports or devices. Respect existing export/recovery policy for pre-existing damage; never label incomplete data fully backed up or in sync. Preserve selected bytes end to end or visibly refuse an unsupported collision before it can displace data. Prefer existing transactions, acknowledgement and format-compatible Git object identity. Preserve valid legacy reads and both sides of a real conflict.

Sound. Spend at most one focused investigation (about 45 minutes) on SoundNote, shared context, start/stop, hide/resume and Test followed by Start on long-idle macOS. Fix only a demonstrated cause or a testably misleading action with a narrow change. No watchdog, automatic playback or app reload. Document result or defer if no evidence. Audit high-frequency re-renders and file composition only on representative real-size synthetic sessions; change if measured cost affects the task.

Whole-app audit. Walk all routes, including More, Music terms, Routine edit, Pathway/Stage detail, Insights, teacher report, Settings, offline/update and cold recovery. Inspect shared UI and trust boundaries, dependency advisories by actual deployment/build/local use, sensitive data exposure and measured cost under representative load. Cover phone and desktop, both themes, mixed Farsi/English, keyboard focus, AA contrast, 44px targets, empty, busy, saving, error and retry. Fix other issues only for an evidenced material effect, at the shared cause, with a bounded regression. Keep a brief disposition for checked-clean surfaces, advisory reachability and deferrals. A broad audit does not require edits to every allowed file.

Proof and lifecycle. Each acceptance anchor below owns one question. The first single-app/disposable-host probes establish behaviour, not production privileges. Use exact existing titles where possible; add only the four new named cases without equivalent coverage. No obligation to fit all evidence into one test body: identify existing companion assertions once. Reuse existing companion tests, independently written expected data and the exact-patch Check. Use small fixtures of identifiable occurrences, times, rows and unequal byte strings. Portable CI covers shared application and command boundaries with a controlled publisher. Builder separately proves the real Mac GUI cold launch, host/auth cancellation, NAS read-only attention and policy preflight, a staged synthetic apply, disconnect/reopen/retry and update/rollback with settings/state retained. Reuse the production writer, runner and publisher with isolated inputs and a fake remote in rehearsal. Record which hops used substitutes; compare the live published index via read-only readback. Production installation occurs only at the authorised rollout boundary. Verify first genuine authorised production Apply through published digest and device Refresh then; no invented live musical decision, production write, physical sound reproduction or future class is a pre-seal prerequisite. Supply a single short owner walkthrough, using synthetic choices if necessary. Normal ongoing owner involvement is musical choice or OS authorisation only.

Independent review binds one exact patch. Each finding names trigger, observed violation, cause, affected consumers and the contracted invariant. Group counterexamples by cause. Recheck that family including adjacent changed consumers; a bound Check plus a targeted probe suffices where it reaches the risk. No repeated generic audits, test-title-only proof, per-route duplication, speculative maintenance lock redesign, or claims that a fake remote/engine proves physical production behaviour. Record a genuine missing authority or residual risk explicitly.

## Advisory — the planning agent's reading, not established fact

The two lists below are the planning agent's interpretation. Deterministic code
checked that this plan is complete, in scope, correctly bound, and correctly
tiered; it did not and cannot check whether this reading of the app is right.
Verify them against the code.

**Assumptions**

- Live read-only checks: the trusted Mac connected to the known NAS host using an existing OS-protected login. Key-only login previously failed. DSM 7.4.1, Node 22.23.4 at its absolute path; four deployed scripts match main. Operator write access to the archive and registry was checked. The passwordless named publisher grant is listed and a non-executing sudo policy query matches its runner with hash and holder arguments. Published index digest d68de49ee088 matches the live scanner: 42 sessions, 107 pieces, one unknown score and two unnamed demos in Class 42. This establishes an existing publication, not a new apply.
- The publisher can modify the maintenance module in the shared runtime. ACLs on the operator home and its parent support a separate owner-controlled install outside the writable Drive pair and served media bind. The home inherits read rights: verify actual private-state, parent and installed-code access under DSM ACLs. Direct service-user effective-permission lookup was unavailable; the actual location/permissions of a future install must be measured. The prior automatic review declined a live registration preview; no registration, install, ACL change or publication was made during planning.
- Operational model: one musician, same-origin windows on a device, a second device using whole-snapshot sync, one intentional archive operator, an independent scheduled publisher and Drive. Model normal overlap, app termination and unavailable storage/network. No distributed editor, malicious administrator model or general-purpose privileged interface.

**Possible conflicts**

- Amend the current AGENTS.md rule that limits warm-up/cool-down and named grants: shares govern automatic allocation, an explicit named grant may override them. Clarify frozen routine means snapshot of template plus explicit pending-run edits. Preserve all other floors and start checks.
- Revise Files/Material placement, close-form disclosure and direct class-recording rules only as needed for explicit selection. Keep automatic membership unchanged. Update the full-backup install sequence rule to require coherent durability at refusal as well as success. Record these owner-visible decisions once.
- Use the existing operator and publisher privileges. If secure installation is disproved, report the specific failed operation and seek an owner decision before any broader authority. Keep the runbook’s deployed facts current.

## The complete approved plan

```json
{
  "format": "prismatica/start@1",
  "request": "Make daily practice flexible and effortless. Let me give released minutes to the item I choose, rearrange unfinished work and see the time spent and left in plans and routines. Simplify creation, practice feedback and later item management while preserving equivalent musical decisions and history. Let me add the first NAS reference or choose existing class material. Make future lessons, archive refresh and genuine piece or roster decisions understandable without Terminal or CSV editing. Bound the Mac sound investigation. Audit the whole product for material UX, reliability, accessibility and security failures and fix evidenced problems within these boundaries. One HEAVY lane, built by Claude, with independent review and minimal owner work. Reassess authentication, publication and future upgrades of the Mac workflow. Protect saved data and files through overlapping work and interruptions. Bind session progress to the block actually started. Align whole-app audit repair scope and give each acceptance family a distinct proof boundary. Keep the contract builder-neutral with Claude selected by default.",
  "builder": "claude",
  "summary": "Shape a practice session as you play, with simpler feedback and class material",
  "rationale": "Keep the musician in control of time, preserve the meaning of recorded feedback and retain one archive authority. Fix demonstrated attachment loss and plan misattribution in their shared boundaries. Reuse the deployed writer and publisher. The whole app is open for inspection; only requested behaviour or a demonstrated material defect earns a patch.",
  "kind": "existing-flow",
  "flowId": "run-a-session-plan",
  "currentBehaviour": "Baseline is the snapshot of GitHub main. Evidence below uses the attachment filenames (1.png is Image #8).\n• 1.png: Lessons → ArchiveRefresh fetches a published index through archiveIndex, compares it with the accepted graph via planArchiveImport, then stages decisions until commitArchiveImport re-plans, checks revision and waits for storage. Refresh, Open archive root, details/help, dates, digests, commit, zero counts and diagnostics compete with the Class 42 Link/Create separately/Skip/Clear answer choice. Summary counts outstanding answers while answered rows remain editable, explaining “0 to decide” beside “Needs a decision”. A weak candidate is correctly a question.\n• 2.png: Hide differences opens already-reviewed discrepancies. DifferenceRow presents each local and registry value. Keep my value removes a pending apply-field choice, Use archive value stages exactly one field. Apply commits, Cancel abandons staged choices. Unchanged disagreements are already distinct from a newly changed registry field. Rework the prominence, preserve revisiting a decision.\n• 3.png: ItemNotes owns show/hide, Edit and the item notebook. Study ideas can seed a separate study item. Files → Add file stores an attachment blob and owner metadata. Details renders identity values. MaterialSection in ItemDetail returns null for an unbound empty item before mounting ReferenceEditor, contradicting its comment. addItemReference and itemFiles already support the first reference. itemFiles combines scoped archive resources, course media, direct links, eligible lesson references and item attachments. lessonFiles alone omits authored lesson recordings by design. ReferenceEditor clears immediately after a store call; same path can be appended twice although the rendered list deduplicates it.\n• 4.png: Next practice uses nextPractice/effectiveReturnDate plus live class commitments. Working on this / Keep fresh edits returnIntent. Change review date sets an item-owned date and open review row; Review scheduling explains standing mode/ownership and transfer. Status edits the item. The example prints the same stored date twice, but a class opportunity and a protected review can legitimately differ.\n• 5.png: ItemForm serves kind-first creation and editing; QuickAdd takes a title. Status drives fragility, eligibility including resting, mode defaults and legacy intention. Primary focus seeds the block from item, strand or other. Personal priority (importance) and current effort (difficulty) weight ranking and review intervals; effort also affects easy-work candidates. The five-point controls are subjective inputs. Neither is evidence of playing ability.\n• 6.png: CloseBlock defaults scope to focused, permits whole-item check, and accepts one of six block results or deliberate no result. Scope and result feed decideReview/status suggestions and block history. A focused stable result is valuable evidence about that work and cannot establish retention of the whole work. Routine feedback has different write semantics.\n• 7.png: Expanded Change/Done edits staged status, primary focus, difficulty and return intention. Done collapses; Save closes the block and applyCloseEdits writes explicit edits. Status ‘Keeping fresh’ and intent ‘Keep fresh’ look interchangeable; explicit intent can differ from readiness and absent legacy intent derives from status. The screenshots show expanded controls, not four mandatory questions on every close.\n• 8.png: Expanded review editor shows comeBack, date, type, explanation and Done before selecting a result. Retention can be a display fallback; an empty native date affordance is not evidence of a scheduled date. reviewTypeFor suggests the review row's purpose, not a second quality score. CloseBlock derives a ReviewPlan; computeReviewOutcome decides row completion and date together, then closeSession writes. Why this date opens the explanation in place. Manual, fixed and automatic modes also appear in the item form/Settings.\n• SessionPlan filters Give to one by freedRoom; reuseFreedMinutes uses the same 25-minute limit or warm-up/cool-down share for explicit and automatic grants. Preview reorder exists; PlanRunner exposes Skip/Remove but no pending reorder. planRunTime knows saved minutes and pending targets; active elapsed comes from sessionElapsedSeconds. Routine preview already reuses or spreads time via fitRoutineToMinutes. RoutineRunner pairs frozen authoredSegments with effective segs by index; locateClock and segmentBoundaries own its timeline. Run contents hides totals.\n• Sound: startMetronome reuses a running context. Test sound primes a fresh shared context; onContextReplaced stops outstanding beats. A test cue and a restarted metronome are distinct actions. Frozen currentTime, OS output and audibility after long idle are hypotheses.\n• Safety audit: importFullBackup awaits replaceAllBlobs (clear plus bulkPut), then may refuse based on unfinished practice or revision. The unchanged local metadata can now reference absent or different bytes. importDB also precedes confirmation that its persisted state landed. A later retry cannot promise recovery of displaced local bytes. Reproduced on main using real IndexedDB in a disposable Chromium profile: export an empty baseline, add one synthetic PDF, start importing that baseline, then immediately startItemSession before the import settles. The import refused, the block and attachment metadata survived, getBlob returned no bytes and the next full export omitted the file. No personal data was used.\n• Baseline audit: disposable route sweep at 390×844 Chromium/WebKit and 1280×900 Chromium; 30 light/dark captures of Today, repertoire, item, close and settings. All seven UI/Setar checks and twelve live/session family checks passed. Those checks cover geometry, names, direction or specific state, not task comprehension or every focus transition. Today has one visible first recommendation; the phone close capture devotes almost a viewport to an optional item editor. npm registry audit found 27 affected package entries (11 high) including two high production entries in one React Router chain; the listed advisory concerns RSC action handling, while this app mounts a static HashRouter. Counts alone do not establish deployed exposure.\nThe four additional material, contrast and replacement-decision suites passed 46 tests. Repo-wide performance and physical assistive technology were not independently benchmarked. Shared-path audit targets include whole-state subscription/derived material recomputation, base64 attachment memory during export and snapshot publishing; require a measured delay or reachable failure before optimising.\nReassessment at the same HEAD: beginPlanSegment and ordinary startItemSession both call startSession. closeSession credits the plan pointer by itemId; skipPlanBlockUnsaved and active-screen controls also use item equality. In disposable Chromium an ordinary start of the pending item and a three-minute close, without any plan Begin, saved one block and marked the plan row done with three minutes. Routine ownership differs: authored/effective arrays are paired by occurrence and the clock can advance while its list is open.\nZustand writes the entire device envelope to kv. Attachment add/delete straddle metadata and blob writes. Owner deletion and reset issue async cleanup. Export captures db/rev ahead of an async blob read. Sync normally treats attachment ids as immutable: both normal push and conflict archival reuse a prior SHA by id, and in-sync detection hashes the database. A full import can supply different bytes under the same id. An import-only lock or transaction cannot by itself protect later stale writes or outgoing copies.",
  "desiredBehaviour": "Start with three feasibility checks: the synthetic attachment refusal, same-item ordinary close, and launching a read-only operator connection from Finder with its normal environment. Resolve the boundaries they expose before building downstream controls.\n\nSession. Preview Remove leaves unused time. Spread, regeneration and automatic selection retain their ceilings. Explicit Give to one can spend all released time on any remaining row, repeatedly, including warm-up or cool-down. Budget 5–120, useful floors, class omission consent and stale-preview refusal still apply. Update both recipient visibility and execution. Allow touch and keyboard reordering in the plan and routine preview and after Start. Between plan blocks the next unstarted row can move. Running, paused or closing work stays attached to the exact occurrence begun through the plan. A direct start of the same item remains ordinary. Reorder/Skip/Remove/End, Active/Close/Back/Resume and Today must agree about ownership; late taps never operate on a new row at an old position. Ending a plan leaves a live block recoverable and unable to advance another plan. An older run with ambiguous block origin remains playable and closable: save the practice, leave disputed plan credit unassigned and keep pending work reachable. Choose the smallest local representation that proves attribution. For an active plan segment, Begin/Skip from a second view must resume, refuse, or deliberately skip that very block with the stated effect; the pointer must never move away while its clock is still recording against it. A routine moves the authored/effective occurrence together, preserving repeated item bindings, unbound segments, cues and the template.\n\nTime. One quiet session line beside the active timer, also available between blocks. Spent means session clock time including time later skipped, excluding pauses and gaps between blocks. Remaining means the current target still to play plus future selected targets; an overrun never consumes a future row. Recorded practice is separately labelled where needed, can differ from elapsed after edits/skip, and uses existing rules. Reuse elapsed functions, frozen segments and run-local bookkeeping only where the plan would otherwise discard measured elapsed. No independent ticking clock. Older runs with incomplete evidence label a partial total or use a labelled recorded figure. Off-plan time never enters a plan total. A started occurrence deliberately discarded contributes its elapsed clock time once, with zero recorded practice; retain its existing pending/skip semantics. Preserve routine automatic boundary progression; after its effective timeline ends, remaining is zero, displayed clock time is labelled honestly and waiting for Finish adds no bound-item credit. Reordering changes neither time figure at the instant of the move.\n\nFeedback. Title alone creates; put recurring item preferences behind one optional entry on create/edit. Let the start screen suggest mode and focus and allow a per-block override. Practising shows the last next action, timer and optional notes/material. On ordinary close let the musician choose a result and save, two actions from the close screen; words and a next action stay available. Show focused scope as the readable default with one accessible whole-item override. Keep the no-result route explicit. Show one next-practice answer with exceptional ownership/date information only when relevant. One disclosure can reach adjustments, including type, decline and date. Never show a selected-looking synthetic date/type before evidence supports a plan. Item detail is the durable home for readiness, focus, priority, effort, intention and date ownership. Keep a convenient intentional item edit at close without duplicating two settings panels. Distinguish present readiness from how soon to return in the musician's language. Keep global formula controls in Settings. No scheduler coefficient, default, history rewrite or schema migration is proposed. Count the two actions after arrival on ordinary Close. A type-only override never acquires ownership of the date.\n\nClass and archive. Keep the registry as the canonical declaration. Exact registered keys follow the scanner automatically. One role-parsed unknown name grouped with its files is a candidate; offer new piece, correction to a chosen existing identity where applicable, or leave unresolved. Literal registry match is evidence; an alias, similar spelling, title, personal take or repeated filename is never identity authority. Register with minimal identity; ask whether taught in this class only when needed for an unnamed demo, with an independent leave-with-class choice. Never treat ‘register’ as consent to the roster. Show a named existing item/lesson candidate when the reconciler needs a link. The owner can defer ambiguous work without losing already usable class material. Preserve boundaries on all-or-nothing apply and unanswered questions; do not silently apply a partially answered preview. Show the actual resulting roster before confirmation. Independent choices can share one preview when the writer supports that effect; no invented bulk transaction. Lessons clearly offers creating a future class before any files exist. Refresh presents musical changes, unresolved questions and a truthful principal action. Group technical details, path-level notices, hashes, access and reviewed differences behind an optional disclosure. Group issues sharing a cause by class and decision. Keep owner values by default, without asking again for settled unchanged differences. New registry changes are inspectable. Bound lessons re-use identity, weak links ask once, answers can be changed before Apply. No automatic duplicate or auto-adoption by date alone.\n\nMac workflow. Deliver one installed, clearly named Finder/Spotlight action, identifiable from Refresh, opening directly at outstanding classes. Known files take the ordinary drop-and-Refresh route. For exceptions prefill the candidate, class, files and proposed effects. Selecting the musical answer and confirming is enough. A later visit shows the remaining decision or offers recovery for a pending publication. No per-file login, typing paths, terminal, CSV, copying payloads or AI. Phone Refresh and practice continue independently.\n\nUse existing host-verified SSH with normal OS-protected authentication. No automatic host-key acceptance. The existing stored login is usable on this Mac; do not assume the same keychain item is available on another machine or share it with the publisher. A fresh install can prompt once through the OS. Use private, owner-controlled local connection configuration. A locked/changed credential may require OS sign-in or Cancel, without a partial write; changed host identity fails safely. Never store a reusable secret in the launcher, argv, logs, transferred payload, repository or browser. Ensure the release can locate the existing private journal/configuration or explicitly establish its approved location before the first write. Never silently start a parallel recovery journal for the same pending operation. Keep one fixed operator entry and pass untrusted filenames, keys and choices as data. The browser, imported index and synced content cannot initiate writes. Execute the reviewed maintenance code AND its imported scanner/publisher modules from a verified owner-controlled release location, or an equivalent trusted execution path. A digest check followed by running a service-writable file is insufficient. No separate catalogue or logic fork. The existing publisher runs as its service user through the fixed, validated-hash/holder handoff. Private journal and rollback stay outside Drive, served media and shared executable paths. Reuse the existing writer’s stale checks, rollback and retry. Distinguish filed locally on NAS, publication pending/unknown, confirmed at the intended digest, and accepted on this device after Refresh. Disconnection after Apply calls for inspection before retry. A scheduled run or zero exit alone cannot prove that the expected index was published.\n\nInstall and updates are technical work owned by the builder, including packaging and configuring one launch action. Use a repeatable install of reviewed release artifacts with known provenance, compatible Mac and NAS components, actual ACL/path checks and rollback to the prior compatible version. Keep local credentials, settings and maintenance state across upgrades. If an operation is outstanding preserve a compatible recovery path. An unavailable or incompatible installation must fail before mutation and give a clear next action. No new service, permanent elevated key, updater, sudo expansion or production test declaration.\n\nMaterial. One Material entry on item detail works empty or populated. Offer add a link, choose a known class file, or add an eligible small attachment. Select a single file within a named class on this instrument, with role and provenance visible, including authored recordings and accepted archive material. An explicitly chosen class recording stays recognisable as whole-class context; no implicit piece membership, no attachment copy, NAS directory crawler or automatic assignment to siblings. Reuse PracticeItem.references for deliberately pinned files, itemFiles for rendering and the resolver for opening. Normalise same-base paths, preserve root identity and unavailable states, handle reselection and removal. Existing automatic archive provenance and hides still win on automatically composed rows. A direct link is an owner-managed reference; explain moves/unavailable paths honestly. Whole-course links retain their own media root. Missing NAS leaves practice usable. Refuse newly entered credential-bearing URLs across item and lesson input paths before durable save; legacy authored records survive untouched without printing credentials in new screens or evidence. Preserve the selection on a failed save. A malformed or credential-bearing new link never receives successful new-reference feedback.\n\nStorage. Every accepted operation must be explainable in a single order. An install commits a recoverable database envelope and its matching files. A refused/aborted install leaves prior bytes (including old-only and same-id/different-byte cases), records, drafts and subsequently acknowledged local work intact. If the process closes after commit and before the UI hears back, reopen yields the committed version; reconcile unknown outcomes before retry. Success, sync bookkeeping and draft cleanup belong to the write that landed. An explicitly accepted full backup with files:[] restores the declared empty set. A state-only file leaves bytes in place and requires compatible locally available files for every referenced attachment. Do not demand proof of historical byte equality from a format that never recorded a digest. No orphan sweeps. Preserve deliberate erasure, migration, too-new refusal, pending-practice deferral and legacy recovery rules.\n\nFor overlapping requests, preparing/validating the candidate is non-destructive. Serialising or declining a competing action with a clear retry is sufficient. A stale-window safeguard must cover later ordinary saves too; it needs no live collaborative merge. Verify what actually landed after reopening rather than relying on an in-memory revision or toast. Map normal persist and pending saves, add/remove attachment, item/lesson deletion, demo/reset, repeat installs, export/pre-sync archive, pull and Keep remote against the shared commit boundary. Include two same-origin windows sharing IndexedDB: a stale writer after a committed replacement cannot resurrect obsolete metadata or clear new bytes. A module mutex and an in-memory rev cannot alone establish authority across windows. Either commit in order, re-read/retry from current state or refuse visibly and retain the input. Test real overlap at the shared boundary and a representative caller, not a Cartesian product. No general multi-device lock or new merge strategy. A complete export, published snapshot and archived losing copy must each carry matching content. The same attachment id/size/metadata does not establish equal bytes across imports or devices. Respect existing export/recovery policy for pre-existing damage; never label incomplete data fully backed up or in sync. Preserve selected bytes end to end or visibly refuse an unsupported collision before it can displace data. Prefer existing transactions, acknowledgement and format-compatible Git object identity. Preserve valid legacy reads and both sides of a real conflict.\n\nSound. Spend at most one focused investigation (about 45 minutes) on SoundNote, shared context, start/stop, hide/resume and Test followed by Start on long-idle macOS. Fix only a demonstrated cause or a testably misleading action with a narrow change. No watchdog, automatic playback or app reload. Document result or defer if no evidence. Audit high-frequency re-renders and file composition only on representative real-size synthetic sessions; change if measured cost affects the task.\n\nWhole-app audit. Walk all routes, including More, Music terms, Routine edit, Pathway/Stage detail, Insights, teacher report, Settings, offline/update and cold recovery. Inspect shared UI and trust boundaries, dependency advisories by actual deployment/build/local use, sensitive data exposure and measured cost under representative load. Cover phone and desktop, both themes, mixed Farsi/English, keyboard focus, AA contrast, 44px targets, empty, busy, saving, error and retry. Fix other issues only for an evidenced material effect, at the shared cause, with a bounded regression. Keep a brief disposition for checked-clean surfaces, advisory reachability and deferrals. A broad audit does not require edits to every allowed file.\n\nProof and lifecycle. Each acceptance anchor below owns one question. The first single-app/disposable-host probes establish behaviour, not production privileges. Use exact existing titles where possible; add only the four new named cases without equivalent coverage. No obligation to fit all evidence into one test body: identify existing companion assertions once. Reuse existing companion tests, independently written expected data and the exact-patch Check. Use small fixtures of identifiable occurrences, times, rows and unequal byte strings. Portable CI covers shared application and command boundaries with a controlled publisher. Builder separately proves the real Mac GUI cold launch, host/auth cancellation, NAS read-only attention and policy preflight, a staged synthetic apply, disconnect/reopen/retry and update/rollback with settings/state retained. Reuse the production writer, runner and publisher with isolated inputs and a fake remote in rehearsal. Record which hops used substitutes; compare the live published index via read-only readback. Production installation occurs only at the authorised rollout boundary. Verify first genuine authorised production Apply through published digest and device Refresh then; no invented live musical decision, production write, physical sound reproduction or future class is a pre-seal prerequisite. Supply a single short owner walkthrough, using synthetic choices if necessary. Normal ongoing owner involvement is musical choice or OS authorisation only.\n\nIndependent review binds one exact patch. Each finding names trigger, observed violation, cause, affected consumers and the contracted invariant. Group counterexamples by cause. Recheck that family including adjacent changed consumers; a bound Check plus a targeted probe suffices where it reaches the risk. No repeated generic audits, test-title-only proof, per-route duplication, speculative maintenance lock redesign, or claims that a fake remote/engine proves physical production behaviour. Record a genuine missing authority or residual risk explicitly.",
  "mustNotChange": [
    "One item, mode, focus, result and next action. One practice clock. Routine Finish aggregates bound elapsed by item; Skip logs nothing; no routine feedback advances a review.",
    "Existing schedule decisions for equivalent inputs, legacy unknowns, manual/unknown provenance, fixed cadence, due-only eligible whole checks, local day rollover, deferred retries and class commitments. No inferred result/readiness or target minutes presented as played.",
    "Device-local session recovery, review history, working notes, attachment ownership, private settings, backup compatibility and independent NAS media bytes. No whole snapshot on archive refresh.",
    "Registry and rename log remain declarations. Index is descriptive, personal takes excluded; automatic class media stays scoped. The app remains offline-first and keeps its CSP. Never copy actual credentials, private archive roots, owner backups or live screenshots into issues, examples or commits."
  ],
  "assumptions": [
    "Live read-only checks: the trusted Mac connected to the known NAS host using an existing OS-protected login. Key-only login previously failed. DSM 7.4.1, Node 22.23.4 at its absolute path; four deployed scripts match main. Operator write access to the archive and registry was checked. The passwordless named publisher grant is listed and a non-executing sudo policy query matches its runner with hash and holder arguments. Published index digest d68de49ee088 matches the live scanner: 42 sessions, 107 pieces, one unknown score and two unnamed demos in Class 42. This establishes an existing publication, not a new apply.",
    "The publisher can modify the maintenance module in the shared runtime. ACLs on the operator home and its parent support a separate owner-controlled install outside the writable Drive pair and served media bind. The home inherits read rights: verify actual private-state, parent and installed-code access under DSM ACLs. Direct service-user effective-permission lookup was unavailable; the actual location/permissions of a future install must be measured. The prior automatic review declined a live registration preview; no registration, install, ACL change or publication was made during planning.",
    "Operational model: one musician, same-origin windows on a device, a second device using whole-snapshot sync, one intentional archive operator, an independent scheduled publisher and Drive. Model normal overlap, app termination and unavailable storage/network. No distributed editor, malicious administrator model or general-purpose privileged interface."
  ],
  "possibleConflicts": [
    "Amend the current AGENTS.md rule that limits warm-up/cool-down and named grants: shares govern automatic allocation, an explicit named grant may override them. Clarify frozen routine means snapshot of template plus explicit pending-run edits. Preserve all other floors and start checks.",
    "Revise Files/Material placement, close-form disclosure and direct class-recording rules only as needed for explicit selection. Keep automatic membership unchanged. Update the full-backup install sequence rule to require coherent durability at refusal as well as success. Record these owner-visible decisions once.",
    "Use the existing operator and publisher privileges. If secure installation is disproved, report the specific failed operation and seek an owner decision before any broader authority. Keep the runbook’s deployed facts current."
  ],
  "scope": {
    "allow": [
      "src/pages/SessionPlan.tsx",
      "src/pages/RoutineRunner.tsx",
      "src/pages/ActiveBlock.tsx",
      "src/pages/CloseBlock.tsx",
      "src/pages/ItemDetail.tsx",
      "src/pages/NewItem.tsx",
      "src/pages/StartBlock.tsx",
      "src/pages/Lessons.tsx",
      "src/pages/Today.tsx",
      "src/pages/Settings.tsx",
      "src/pages/Materials.tsx",
      "src/pages/Repertoire.tsx",
      "src/components/ArchiveRefresh.tsx",
      "src/components/Attachments.tsx",
      "src/components/ItemForm.tsx",
      "src/components/ItemMaterial.tsx",
      "src/components/ItemNotes.tsx",
      "src/components/ReferenceEditor.tsx",
      "src/components/LessonReconcile.tsx",
      "src/components/QuickAdd.tsx",
      "src/components/RoutineDuration.tsx",
      "src/components/SchedulingExplanation.tsx",
      "src/components/ui.tsx",
      "src/domain/plan.ts",
      "src/domain/plan.test.ts",
      "src/domain/routines.ts",
      "src/domain/routines.test.ts",
      "src/domain/practiceSession.ts",
      "src/domain/practiceSession.test.ts",
      "src/domain/practiceSessionModel.ts",
      "src/domain/practiceSignal.ts",
      "src/domain/practiceSignal.test.ts",
      "src/domain/blocks.ts",
      "src/domain/blocks.test.ts",
      "src/domain/scheduling.ts",
      "src/domain/scheduling.test.ts",
      "src/domain/scoring.ts",
      "src/domain/scoring.test.ts",
      "src/domain/defaults.ts",
      "src/domain/itemFiles.ts",
      "src/domain/itemFiles.test.ts",
      "src/domain/recordings.ts",
      "src/domain/recordings.test.ts",
      "src/domain/sourceArchive.ts",
      "src/domain/sourceReconcile.ts",
      "src/domain/sourceReconcile.test.ts",
      "src/domain/lessonReconcile.ts",
      "src/domain/types.ts",
      "src/domain/io.ts",
      "src/domain/io.test.ts",
      "src/domain/mediaRoots.ts",
      "src/domain/mediaRoots.test.ts",
      "src/store/useStore.ts",
      "src/store/sessionHelpers.ts",
      "src/store/idb.ts",
      "src/store/backup.ts",
      "src/store/syncEngine.ts",
      "src/store/syncEngine.test.ts",
      "src/store/githubSync.ts",
      "src/store/archiveIndex.ts",
      "src/store/archiveIndex.test.ts",
      "src/store/attachments.ts",
      "tests/live-practice-families.test.ts",
      "tests/practice-session-families.test.ts",
      "tests/live-practice.browser.test.ts",
      "tests/practice-session.browser.test.ts",
      "tests/practice-session-inbound.browser.test.ts",
      "tests/practice-information.browser.test.ts",
      "tests/practice-information-layout.browser.test.ts",
      "tests/practice-information-inbound.browser.test.ts",
      "tests/review-ownership.browser.test.ts",
      "tests/post-practice.browser.test.ts",
      "tests/setar-lifecycle.test.ts",
      "tests/setar-lifecycle.browser.test.ts",
      "tests/setar-review-ui.browser.test.ts",
      "tests/setar-maintenance.test.ts",
      "tests/setarArchive.browser.test.ts",
      "tests/setarInbound.browser.test.ts",
      "tests/ui-conformance.browser.test.ts",
      "tests/practice-cues.browser.test.ts",
      "tests/daily-practice.browser.test.ts",
      "tests/ui-refresh-store.test.ts",
      "tests/owned-writes.test.ts",
      "src/App.tsx",
      "src/components/format.ts",
      "src/components/itemFormValues.ts",
      "src/components/closeDraft.ts",
      "src/components/practiceCue.ts",
      "src/components/metronome.ts",
      "src/components/format.test.ts",
      "src/components/itemFormValues.test.ts",
      "src/components/closeDraft.test.ts",
      "src/components/practiceCue.test.ts",
      "src/components/direction.test.ts",
      "src/components/pressedState.test.ts",
      "src/components/SessionTime.tsx",
      "src/domain/setarClasses.ts",
      "src/domain/scanSetarClasses.test.ts",
      "tests/fixtures/practice-session-expectations.json",
      "tests/fixtures/setar-lifecycle-expected.json",
      "scripts/setar-operator.mjs",
      "scripts/setar-operator.applescript",
      "scripts/setar-operator.sh",
      "scripts/setar-operator.swift",
      "src/styles/global.css",
      "src/styles/contrast.test.ts",
      "scripts/scan-setar-classes.mjs",
      "scripts/setar-archive-maintenance.mjs",
      "package.json",
      "package-lock.json",
      "AGENTS.md",
      "DECISIONS.md",
      "docs/practice-session-model.md",
      "docs/setar-lesson-lifecycle.md",
      "docs/setar-archive.md",
      "docs/nas-topology.md",
      "docs/setar-practice-reliability.md",
      "docs/scheduling-evidence.md",
      "docs/product-spec.md",
      "src/components/options.ts",
      "tests/fixtures/practice-session-v16.json",
      "tests/fixtures/setar-review-ui.json",
      "src/components/ClassQuestions.tsx",
      "src/components/InstallHint.tsx",
      "src/components/ItemCard.tsx",
      "src/components/Layout.tsx",
      "src/components/LessonAgenda.tsx",
      "src/components/LessonNotes.tsx",
      "src/components/MusicalTermField.tsx",
      "src/components/ReferenceChoices.tsx",
      "src/components/SetarSetupReview.tsx",
      "src/components/TeacherQuestionCapture.tsx",
      "src/components/appUpdate.test.ts",
      "src/components/appUpdate.ts",
      "src/components/icons.tsx",
      "src/components/itemFields.ts",
      "src/components/itemKinds.test.ts",
      "src/components/itemKinds.ts",
      "src/components/screenAwake.test.ts",
      "src/components/screenAwake.ts",
      "src/components/useDecisionNow.ts",
      "src/components/useScreenAwake.ts",
      "src/components/useViewportGuard.ts",
      "src/components/viewport.test.ts",
      "src/components/viewport.ts",
      "src/domain/canonical.ts",
      "src/domain/courseSeed.test.ts",
      "src/domain/courseSeed.ts",
      "src/domain/factories.ts",
      "src/domain/farsi.test.ts",
      "src/domain/farsi.ts",
      "src/domain/files.test.ts",
      "src/domain/files.ts",
      "src/domain/index.ts",
      "src/domain/insights.test.ts",
      "src/domain/insights.ts",
      "src/domain/khonyagarCourse.test.ts",
      "src/domain/labels.ts",
      "src/domain/lessonAgenda.test.ts",
      "src/domain/lessonAgenda.ts",
      "src/domain/migrations.test.ts",
      "src/domain/migrations.ts",
      "src/domain/musicTerms.test.ts",
      "src/domain/musicTerms.ts",
      "src/domain/pathwaySeed.ts",
      "src/domain/pathways.test.ts",
      "src/domain/pathways.ts",
      "src/domain/persian.test.ts",
      "src/domain/persian.ts",
      "src/domain/practiceInformation.test.ts",
      "src/domain/practiceInformation.ts",
      "src/domain/questions.test.ts",
      "src/domain/questions.ts",
      "src/domain/recommend.test.ts",
      "src/domain/recommend.ts",
      "src/domain/referenceCatalog.test.ts",
      "src/domain/referenceCatalog.ts",
      "src/domain/repertoire.test.ts",
      "src/domain/repertoire.ts",
      "src/domain/report.test.ts",
      "src/domain/report.ts",
      "src/domain/seed.ts",
      "src/domain/seedMigration.test.ts",
      "src/domain/selectors.test.ts",
      "src/domain/selectors.ts",
      "src/domain/setarClasses.test.ts",
      "src/domain/setarSetup.test.ts",
      "src/domain/setarSetup.ts",
      "src/domain/studySources.test.ts",
      "src/domain/studySources.ts",
      "src/domain/sync.test.ts",
      "src/domain/sync.ts",
      "src/domain/util.ts",
      "src/main.tsx",
      "src/pages/Insights.tsx",
      "src/pages/More.tsx",
      "src/pages/MusicTerms.tsx",
      "src/pages/PathwayDetail.tsx",
      "src/pages/RoutineEdit.tsx",
      "src/pages/StageDetail.tsx",
      "src/pages/TeacherReport.tsx",
      "src/store/gitRemote.ts",
      "src/store/lookups.ts",
      "src/store/notesDrafts.ts",
      "src/store/revision.test.ts",
      "src/store/revision.ts",
      "src/vite-env.d.ts",
      "tests/agent-context.test.ts",
      "tests/app-update.browser.test.ts",
      "tests/app-version.test.ts",
      "tests/ci-browser-setup.test.ts",
      "tests/fixtures/live-practice-expectations.json",
      "tests/fixtures/practice-decisions-v11.json",
      "tests/fixtures/practice-decisions-v12.json",
      "tests/fixtures/practice-information-v12.json",
      "tests/fixtures/practice-information-v13.json",
      "tests/fixtures/repertoire-current-v15.json",
      "tests/fixtures/repertoire-family-expectations.json",
      "tests/fixtures/repertoire-legacy-v14.json",
      "tests/fixtures/setar-archive.json",
      "tests/fixtures/setar-legacy-v13.json",
      "tests/fixtures/setar-lifecycle-owner.json",
      "tests/fixtures/setar-lifecycle-source.json",
      "tests/fixtures/setar-practice-owner-v15.json",
      "tests/fixtures/setar-practice-owner-v16.json",
      "tests/fixtures/setar-practice-setup-expectations.json",
      "tests/fixtures/setar-practice-source-expectations.json",
      "tests/fixtures/setar-practice-source-v1.json",
      "tests/fixtures/ui-refresh.json",
      "tests/journey-harness.browser.test.ts",
      "tests/journey-waits.test.ts",
      "tests/lesson-agenda.browser.test.ts",
      "tests/lessonNotes.browser.test.ts",
      "tests/musical-term-suggestions.browser.test.ts",
      "tests/practiceBrowser.ts",
      "tests/repertoire-experience.browser.test.ts",
      "tests/repertoire-families.test.ts",
      "tests/repertoire-inbound.browser.test.ts",
      "tests/repertoire-viewport.browser.test.ts",
      "tests/setar-practice-inbound.browser.test.ts",
      "tests/setar-practice-proof.test.ts",
      "tests/setar-practice-relations.test.ts",
      "tests/setar-practice-source.test.ts",
      "tests/setar-practice.browser.test.ts",
      "tests/ui-date-refresh.browser.test.ts",
      "tests/ui-guidance.test.ts",
      "vite.config.ts",
      "index.html",
      "scripts/publish-setar-index.mjs",
      "scripts/run-setar-index.sh",
      "docs/repertoire-experience.md",
      "tests/session-ownership.browser.test.ts",
      "tests/snapshot-integrity.browser.test.ts",
      "tests/setar-operator.test.ts",
      "src/store/snapshotInstall.ts",
      "src/domain/sessionTime.ts"
    ],
    "forbid": [
      "src/domain/courseData.ts",
      "src/domain/khonyagarData.ts",
      ".github/workflows/**"
    ]
  },
  "exclusions": [
    "No broad restyle, schema redesign, historical reclassification, rehearsal model merger, second catalogue, in-browser NAS writer, inbox/poller, new backend, additional publisher, custom auth, credential copied to the app or generic command runner. No routine sound or CI overhaul.",
    "No destructive mirroring, bulk renames, writes via web/Drive alias, changes to unrelated services or permissions expansion. Never use the production archive as a fixture. Rehearse modifications on a synthetic isolated archive; deploy only owned operator artifacts after path/ACL verification, retained rollback and hash verification. Do not settle real musical questions on the owner’s behalf.",
    "Current first-party product sources and tests are listed so a real cross-app issue can be repaired in its actual owner. Optional filenames are implementation latitude. Production data, generated catalogues, governance, unrelated infrastructure and workflow permissions stay outside the repair surface. For an evidenced issue outside it, report the exact necessary scope change."
  ],
  "acceptance": [
    {
      "description": "Owns preview allocation only. In a 60-minute 25/20/15 plan grant both successive removals to the same 25-minute row → 60, zero unused. Check automatic spread still capped, explicit optional-role grant, cancel/repeat, total, preview order and unchanged class omission consent. Preserve routine preview allocation via its existing companion cases.",
      "test": "preview time choices preserve identity order capacity and unused remainders"
    },
    {
      "description": "Owns plan execution, attribution and elapsed arithmetic. Through normal Begin vs ordinary item start of the same piece, verify only the former advances the exact occurrence. Reorder between blocks and during pause/close, attempt stale skip or move, close, discard or end, then reload. Compare pointer/order, clock, saved records and class start guard. Two actual minutes completed plus three of five active plus four pending → five spent, six left. At seven of five → nine spent, four left. Edited saved minutes, off-plan time and ambiguous legacy origin never become exact measured time.",
      "test": "session plan reordering preserves segment identity allocation and execution order"
    },
    {
      "description": "Owns routine preview/live order, clock and record identity. Reorder two future occurrences across changing boundaries, including repeated bindings of unequal durations, an unbound occurrence and a removed row. Check paused/reloaded order, next cue, zero remaining at end, Move on/Skip and per-item aggregate at Finish, unchanged template and review rows.",
      "test": "routine controls distinguish skipped time from partial practice across run transitions"
    },
    {
      "description": "Owns rendered run controls only. Reach pending reorder on phone/touch and keyboard, retain sensible focus, show one compact spent/remaining line in plan and routine without leaving practice. A simple observed pause/continue journey verifies the UI uses the right run. Domain/store anchors own boundary arithmetic and records.",
      "test": "live practice tools preserve clocks notes records and mobile controls"
    },
    {
      "description": "Owns feedback task and displayed controls. Title-only start; ordinary focused close by result and Save. Whole-item and deliberate no-result are reachable. Readiness, priority, difficulty, default focus and return intent can be changed intentionally in the right home; closing a disclosure alone schedules nothing. Back retains only this block’s draft.",
      "test": "clarified practice choices preserve existing defaults and decision inputs"
    },
    {
      "description": "Owns musical evidence parity against prior hand-written fixtures: focused stable vs whole eligible due, same-day second check, same/worse/no result. Compare block, review row, date, SR and explicit-only readiness. Routine feedback preserves its distinct meaning.",
      "test": "scoped evidence separates focused progress from whole item retention and readiness"
    },
    {
      "description": "Owns review date authority and preview/save agreement. Protected/unknown/manual/fixed dates, typed/cleared versus type-only override, ownership transfer, local day rollover; a separate class opportunity alongside a retained date only when they differ. Verify after reopen.",
      "test": "review ownership controls distinguish explicit transfer from ordinary item edits"
    },
    {
      "description": "Portable operator boundary, distinct from GUI deployment. Real selection/preview/apply adapter + existing maintenance + isolated publisher. Exact name, ambiguous candidate, new with/without explicit roster, named correction, cancel/stale, untrusted punctuation, pending/unknown→retry, duplicate request. Inspect declaration bytes, media preservation, resulting scope and publication evidence. Existing maintenance tests own filesystem recovery internals. Builder’s separate native rehearsal owns the installed UI and actual SSH path. Before owner handoff the separate native proof must include real host-verified SSH from the installed Mac entry to a disposable restricted NAS destination, plus read-only checks of the actual production hand-off. If staged publishing uses a substitute, label it. If disconnected after publication, recognise success on reopen; if still pending, retry publication only.",
      "test": "the operator submits only the confirmed archive decision and reports its publication state"
    },
    {
      "description": "Owns Refresh preview/Apply. One class with a shared diagnostic cause has one understandable group; answer/clear/cancel affect only staged app choices. Fresh vs reviewed metadata, retained owner values, durable save/refusal, no repeat unchanged prompt, diagnostics on demand. No NAS declaration from Refresh.",
      "test": "answered archive questions stay visible and apply only the final answer"
    },
    {
      "description": "Owns future class identity and use. From planned lesson through later Refresh, exact/weak candidates and repeated linking preserve id, questions, commitments, notes and origin. Remaining unattributed demo stays on the class. Do not rerun every maintenance or picker case here.",
      "test": "setar future class preparation and later media use one lesson across every visible consumer"
    },
    {
      "description": "Owns selection and composition. Empty → first link → remove last → add again. Pick one same-instrument authored or indexed class resource; verify root/path, duplicate selection, sibling isolation, class provenance, counts after reload and active/routine display. Save failure, missing base, malformed or new credential-bearing URL, legacy preservation. No copied media.",
      "test": "an empty practice item can use a direct link or one chosen class file"
    },
    {
      "description": "Owns local durable writes and coherent export. Real Chromium IndexedDB: distinguish old-only bytes and same-id unequal bytes. Exercise refusal when practice starts or an edit lands, overlapping file mutation and export, competing installs and a stale second window. Inject storage abort/quota at the durable boundary, close/reopen before commit and after commit before acknowledgement; inspect actual bytes, metadata, unfinished work and next export, retry once. Use true independent windows for the stale writer. Extend existing inbound tests as wiring evidence for import, restore, recovery, pull/Keep remote and state-only WebKit; avoid repeating the failure matrix at each door.",
      "test": "a refused or interrupted snapshot install preserves the matching database and attachment bytes"
    },
    {
      "description": "Owns transport only. With the existing fake Git and two synthetic device snapshots, verify actual fetched bytes after push/pull and on the losing archive branch. Same id and equal metadata with differing bytes cannot result in false in-sync, stale SHA reuse or false success; preserve both copies or visibly refuse before any loss. An interrupted publication never advances the success book. Reuse normal immutable/legacy cases already in syncEngine tests.",
      "test": "sync and conflict archives preserve attachment content across snapshot replacement"
    },
    {
      "description": "Owns whole-app layout and accessibility. Existing route sweep plus direction/contrast companions cover phone/desktop, both themes, mixed text and touch floor. Target keyboard-only open/choose/cancel, focus return, truthful feedback and screen-reader name/state on newly changed controls. Record concrete audit dispositions, compatible dependency remediation or applicability and measured performance findings in the existing evidence; no UI test asserts advisory safety.",
      "test": "every route reflows, names its controls and meets the touch floor"
    },
    {
      "description": "Owns bounded sound regression only. Existing cue and metronome test remains the portable baseline. Extend only for a demonstrated cause or misleading recovery action. Record the investigation outcome; simulated beats cannot establish long-idle physical audibility.",
      "test": "metronome scheduling and cue priority survive sound lifecycle changes"
    },
    {
      "description": "Owner judges the short prepared journey: direct remaining time, move an upcoming item, find a class file and close ordinary practice without administering the scheduler. On the Mac recognise the archive question/choice; a staged example suffices. Technical deployment, authentication, publication and durability are builder evidence. Optional idle-audio observation is not a pass condition.",
      "test": "manual:OWNER"
    }
  ],
  "risk": {
    "touchesAuth": true,
    "touchesPayments": false,
    "touchesSavedData": true,
    "copyOnly": false,
    "rationale": "HEAVY. The lane crosses an existing authenticated operator boundary, durable database/file replacement and session attribution. It grants no new authority."
  },
  "delta": {
    "step": 2,
    "today": "Giving time to one row stops at the allocator ceiling; order and useful totals are primarily preview or runner controls.",
    "instead": "A chosen row can receive the released time. The musician can change the order of unstarted work and see session time while practising.",
    "keep": [
      "Only genuinely practised blocks enter history. Class coverage, clock ownership and budget remain explicit."
    ],
    "assumptions": [],
    "showMe": "Remove two rows, give both releases to the same row, start it, reorder the tail while paused, reload and finish in that order."
  },
  "desiredRules": [
    "r-quick-start",
    "r-practice-completes-reviews",
    "r-explainable-scheduling",
    "r-no-silent-data-loss",
    "r-large-files-stay-on-nas",
    "r-direction-aware-text",
    "r-local-first-offline",
    "r-secrets-stay-on-device",
    "r-one-instrument-per-session"
  ],
  "docsDelta": [
    "AGENTS.md",
    "DECISIONS.md",
    "docs/practice-session-model.md",
    "docs/setar-lesson-lifecycle.md",
    "docs/setar-archive.md",
    "docs/scheduling-evidence.md",
    "docs/nas-topology.md"
  ]
}
```
````

## The Delta this change was framed from

# A chosen row can receive the released time. The musician can change the order of unstarted work and see session time while practising.

_approved · about "run-a-session-plan" step 2_

## Today

Giving time to one row stops at the allocator ceiling; order and useful totals are primarily preview or runner controls.

## Instead

A chosen row can receive the released time. The musician can change the order of unstarted work and see session time while practising.

## Keep

- Only genuinely practised blocks enter history. Class coverage, clock ownership and budget remain explicit.

## New assumptions

_none_

## Show me

Remove two rows, give both releases to the same row, start it, reorder the tail while paused, reload and finish in that order.



## Findings from the previous review

```json
[
  {
    "family": "sync-compares-complete-snapshots",
    "summary": "Bind comparison, archive, install, publication and bookkeeping to the local copy, agreed base and remote head actually checked.",
    "counterexample": "Automatic pull and Keep GitHub both install SHOWN and book it after GitHub advances to LATER during archival. Push and Keep this device also save the book after asynchronous publication without checking whether a later run advanced it."
  },
  {
    "family": "snapshot-write-authority",
    "summary": "Fence every writer that can share the device store, including an open tab running the previous build, and fence the pre-sync archive at its write boundary.",
    "counterexample": "An old tab saves an unfinished block without a writer marker. An open new tab accepts the unchanged markers and overwrites the acknowledged envelope. First-load migration also copies malformed legacy state before validation, and the pre-sync slot write is unchecked after its durable read."
  },
  {
    "family": "snapshot-content-and-completeness",
    "summary": "Require held bytes to belong to the incoming attachment and derive archive restore claims from actual completeness.",
    "counterexample": "A state-only import accepts a same-id, same-size blob held for another class, then the next export labels it as the incoming class's file. Older incomplete archive slots still offer Restore, and pull or Keep GitHub says an incomplete saved slot is restorable."
  },
  {
    "family": "operator-outcome-and-recovery",
    "summary": "Durably bind each pending request and recovery action to its archive and journal until that operation has a definite answer.",
    "counterexample": "An unwritable Mac pending-note location still allows Apply. A JSON error after a committed change clears the note. A rollback dialog for interrupted A can undo B if another session settles A and files B before confirmation."
  },
  {
    "family": "operator-compatible-release",
    "summary": "Prove publisher and private state compatibility before binding or switching a release, and preserve a usable installed pair across failure.",
    "counterexample": "Preflight returns present for a nonexistent bare publisher command. Install establishes state before publisher preflight, and app rename and config replacement can fail separately. Resume does not restrict its input to the two request identifiers."
  },
  {
    "family": "archive-decisions-reachable-and-preserving",
    "summary": "Refresh the outstanding premise and publication status after each confirmed change, including grouped corrections, and ask roster questions only as approved.",
    "counterexample": "After the first of two corrections files but fails publication, Finder still offers confirmation of the second from the old list. Register always asks whether the class taught the piece, even when there is no unnamed demonstration."
  },
  {
    "family": "material-write-acknowledgement",
    "summary": "Let each acknowledgement settle only its original material, owner and editor state.",
    "counterexample": "A delayed class-file save closes the chooser after the musician has selected another class. Item-link success can clear a new draft with the same words after its kind changed. The lesson-add store method returns a fresh id even if the lesson no longer exists."
  },
  {
    "family": "class-file-identity-and-provenance",
    "summary": "Use the same root/path and class identity at selection, composition and archive refresh.",
    "counterexample": "The chooser enables an archive file already composed on the item and saves a pin that the earlier archive row hides. An indexed rename updates the lesson resource but leaves the chosen reference opening the old path."
  },
  {
    "family": "legacy-reference-display",
    "summary": "Keep legacy sign-ins out of visible and accessible reference text without rewriting saved links.",
    "counterexample": "A URL with a raw space in its password is accepted by the URL parser and passes the display regex unchanged. Refresh Technical details also prints a retained recording URL verbatim when no NAS base is configured."
  },
  {
    "family": "review-date-provenance",
    "summary": "Explain the existing date using recorded provenance and keep the preview consistent with the explicit saved choice.",
    "counterexample": "An owner-entered fixed-cadence date reads as fixed cadence, and a source-unknown manual date reads as yours. Explicitly re-entering the displayed date can save it as user-owned while retaining the automatic preview rationale."
  },
  {
    "family": "session-time-discloses-missing-evidence",
    "summary": "Keep measured clock time, saved block records and durable completion separate in both runners.",
    "counterexample": "If the final write of an unbound or fully skipped routine fails, Routine complete hides the failure and retry because there are zero blocks, and reload resumes the unfinished run. Plan Close also drops its draft and shows recorded credit without awaiting the write."
  },
  {
    "family": "flow-truth-follows-owner-visible-changes",
    "summary": "Update canonical Flow claims when the patch changes what a musician can do or what the app promises.",
    "counterexample": "The Session Plan Flow still caps Give to one at the old ceiling, Log a class still groups by action, and Sync still offers the archived copy as restorable. The report treats all three as mechanics-only."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.
Review the whole current patch, including behaviour outside those findings.

## Files in this diff

- AGENTS.md
- DECISIONS.md
- docs/nas-topology.md
- docs/practice-session-model.md
- docs/scheduling-evidence.md
- docs/setar-archive.md
- docs/setar-lesson-lifecycle.md
- package-lock.json
- scripts/scan-setar-classes.mjs
- scripts/setar-archive-maintenance.mjs
- scripts/setar-operator.mjs
- scripts/setar-operator.sh
- scripts/setar-operator.swift
- src/components/ArchiveRefresh.tsx
- src/components/Attachments.tsx
- src/components/ItemForm.tsx
- src/components/ItemMaterial.tsx
- src/components/Layout.tsx
- src/components/ReferenceEditor.tsx
- src/components/SessionTime.tsx
- src/components/direction.test.ts
- src/components/ui.tsx
- src/domain/courseSeed.test.ts
- src/domain/io.ts
- src/domain/itemFiles.test.ts
- src/domain/itemFiles.ts
- src/domain/lessonReconcile.ts
- src/domain/migrations.ts
- src/domain/plan.test.ts
- src/domain/plan.ts
- src/domain/practiceSessionModel.ts
- src/domain/recordings.ts
- src/domain/routines.ts
- src/domain/scheduling.ts
- src/domain/sourceReconcile.test.ts
- src/domain/sourceReconcile.ts
- src/domain/types.ts
- src/pages/ActiveBlock.tsx
- src/pages/CloseBlock.tsx
- src/pages/ItemDetail.tsx
- src/pages/Lessons.tsx
- src/pages/RoutineRunner.tsx
- src/pages/SessionPlan.tsx
- src/pages/Settings.tsx
- src/store/archiveIndex.test.ts
- src/store/attachments.ts
- src/store/backup.ts
- src/store/githubSync.ts
- src/store/idb.ts
- src/store/sessionHelpers.ts
- src/store/syncEngine.test.ts
- src/store/syncEngine.ts
- src/store/useStore.ts
- tests/agent-context.test.ts
- tests/fixtures/live-practice-expectations.json
- tests/fixtures/practice-session-expectations.json
- tests/fixtures/practice-session-v16.json
- tests/live-practice-families.test.ts
- tests/live-practice.browser.test.ts
- tests/practice-information-inbound.browser.test.ts
- tests/practice-information.browser.test.ts
- tests/practice-session-families.test.ts
- tests/practice-session-inbound.browser.test.ts
- tests/practice-session.browser.test.ts
- tests/practiceBrowser.ts
- tests/repertoire-experience.browser.test.ts
- tests/review-ownership.browser.test.ts
- tests/setar-lifecycle.browser.test.ts
- tests/setar-lifecycle.test.ts
- tests/setar-operator.test.ts
- tests/setar-practice.browser.test.ts
- tests/setar-review-ui.browser.test.ts
- tests/setarArchive.browser.test.ts
- tests/snapshot-integrity.browser.test.ts

## Check against the contract

- [ ] **ac-1** — Owns preview allocation only. In a 60-minute 25/20/15 plan grant both successive removals to the same 25-minute row → 60, zero unused. Check automatic spread still capped, explicit optional-role grant, cancel/repeat, total, preview order and unchanged class omission consent. Preserve routine preview allocation via its existing companion cases. _(proof: preview time choices preserve identity order capacity and unused remainders)_
- [ ] **ac-2** — Owns plan execution, attribution and elapsed arithmetic. Through normal Begin vs ordinary item start of the same piece, verify only the former advances the exact occurrence. Reorder between blocks and during pause/close, attempt stale skip or move, close, discard or end, then reload. Compare pointer/order, clock, saved records and class start guard. Two actual minutes completed plus three of five active plus four pending → five spent, six left. At seven of five → nine spent, four left. Edited saved minutes, off-plan time and ambiguous legacy origin never become exact measured time. _(proof: session plan reordering preserves segment identity allocation and execution order)_
- [ ] **ac-3** — Owns routine preview/live order, clock and record identity. Reorder two future occurrences across changing boundaries, including repeated bindings of unequal durations, an unbound occurrence and a removed row. Check paused/reloaded order, next cue, zero remaining at end, Move on/Skip and per-item aggregate at Finish, unchanged template and review rows. _(proof: routine controls distinguish skipped time from partial practice across run transitions)_
- [ ] **ac-4** — Owns rendered run controls only. Reach pending reorder on phone/touch and keyboard, retain sensible focus, show one compact spent/remaining line in plan and routine without leaving practice. A simple observed pause/continue journey verifies the UI uses the right run. Domain/store anchors own boundary arithmetic and records. _(proof: live practice tools preserve clocks notes records and mobile controls)_
- [ ] **ac-5** — Owns feedback task and displayed controls. Title-only start; ordinary focused close by result and Save. Whole-item and deliberate no-result are reachable. Readiness, priority, difficulty, default focus and return intent can be changed intentionally in the right home; closing a disclosure alone schedules nothing. Back retains only this block’s draft. _(proof: clarified practice choices preserve existing defaults and decision inputs)_
- [ ] **ac-6** — Owns musical evidence parity against prior hand-written fixtures: focused stable vs whole eligible due, same-day second check, same/worse/no result. Compare block, review row, date, SR and explicit-only readiness. Routine feedback preserves its distinct meaning. _(proof: scoped evidence separates focused progress from whole item retention and readiness)_
- [ ] **ac-7** — Owns review date authority and preview/save agreement. Protected/unknown/manual/fixed dates, typed/cleared versus type-only override, ownership transfer, local day rollover; a separate class opportunity alongside a retained date only when they differ. Verify after reopen. _(proof: review ownership controls distinguish explicit transfer from ordinary item edits)_
- [ ] **ac-8** — Portable operator boundary, distinct from GUI deployment. Real selection/preview/apply adapter + existing maintenance + isolated publisher. Exact name, ambiguous candidate, new with/without explicit roster, named correction, cancel/stale, untrusted punctuation, pending/unknown→retry, duplicate request. Inspect declaration bytes, media preservation, resulting scope and publication evidence. Existing maintenance tests own filesystem recovery internals. Builder’s separate native rehearsal owns the installed UI and actual SSH path. Before owner handoff the separate native proof must include real host-verified SSH from the installed Mac entry to a disposable restricted NAS destination, plus read-only checks of the actual production hand-off. If staged publishing uses a substitute, label it. If disconnected after publication, recognise success on reopen; if still pending, retry publication only. _(proof: the operator submits only the confirmed archive decision and reports its publication state)_
- [ ] **ac-9** — Owns Refresh preview/Apply. One class with a shared diagnostic cause has one understandable group; answer/clear/cancel affect only staged app choices. Fresh vs reviewed metadata, retained owner values, durable save/refusal, no repeat unchanged prompt, diagnostics on demand. No NAS declaration from Refresh. _(proof: answered archive questions stay visible and apply only the final answer)_
- [ ] **ac-10** — Owns future class identity and use. From planned lesson through later Refresh, exact/weak candidates and repeated linking preserve id, questions, commitments, notes and origin. Remaining unattributed demo stays on the class. Do not rerun every maintenance or picker case here. _(proof: setar future class preparation and later media use one lesson across every visible consumer)_
- [ ] **ac-11** — Owns selection and composition. Empty → first link → remove last → add again. Pick one same-instrument authored or indexed class resource; verify root/path, duplicate selection, sibling isolation, class provenance, counts after reload and active/routine display. Save failure, missing base, malformed or new credential-bearing URL, legacy preservation. No copied media. _(proof: an empty practice item can use a direct link or one chosen class file)_
- [ ] **ac-12** — Owns local durable writes and coherent export. Real Chromium IndexedDB: distinguish old-only bytes and same-id unequal bytes. Exercise refusal when practice starts or an edit lands, overlapping file mutation and export, competing installs and a stale second window. Inject storage abort/quota at the durable boundary, close/reopen before commit and after commit before acknowledgement; inspect actual bytes, metadata, unfinished work and next export, retry once. Use true independent windows for the stale writer. Extend existing inbound tests as wiring evidence for import, restore, recovery, pull/Keep remote and state-only WebKit; avoid repeating the failure matrix at each door. _(proof: a refused or interrupted snapshot install preserves the matching database and attachment bytes)_
- [ ] **ac-13** — Owns transport only. With the existing fake Git and two synthetic device snapshots, verify actual fetched bytes after push/pull and on the losing archive branch. Same id and equal metadata with differing bytes cannot result in false in-sync, stale SHA reuse or false success; preserve both copies or visibly refuse before any loss. An interrupted publication never advances the success book. Reuse normal immutable/legacy cases already in syncEngine tests. _(proof: sync and conflict archives preserve attachment content across snapshot replacement)_
- [ ] **ac-14** — Owns whole-app layout and accessibility. Existing route sweep plus direction/contrast companions cover phone/desktop, both themes, mixed text and touch floor. Target keyboard-only open/choose/cancel, focus return, truthful feedback and screen-reader name/state on newly changed controls. Record concrete audit dispositions, compatible dependency remediation or applicability and measured performance findings in the existing evidence; no UI test asserts advisory safety. _(proof: every route reflows, names its controls and meets the touch floor)_
- [ ] **ac-15** — Owns bounded sound regression only. Existing cue and metronome test remains the portable baseline. Extend only for a demonstrated cause or misleading recovery action. Record the investigation outcome; simulated beats cannot establish long-idle physical audibility. _(proof: metronome scheduling and cue priority survive sound lifecycle changes)_
- [ ] **ac-16** — Owner judges the short prepared journey: direct remaining time, move an upcoming item, find a class file and close ordinary practice without administering the scheduler. On the Mac recognise the archive question/choice; a staged example suffices. Technical deployment, authentication, publication and durability are builder evidence. Optional idle-audio observation is not a pass condition. _(proof: manual:OWNER)_

## Flow impact — detected vs reported

**Detected from the diff:**

- **adjust-how-scheduling-works** — touched via src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/scheduling.ts, src/domain/plan.ts, src/domain/types.ts, src/store/useStore.ts
- **back-up-and-restore** — touched via src/store/backup.ts, src/store/idb.ts, src/domain/io.ts, src/pages/Settings.tsx, src/store/useStore.ts
- **browse-my-repertoire** — touched via src/pages/ItemDetail.tsx
- **capture-a-practice-item** — touched via src/components/ItemForm.tsx, src/pages/ItemDetail.tsx, src/store/useStore.ts
- **clear-a-due-review** — touched via src/store/useStore.ts, src/domain/scheduling.ts
- **install-the-app-and-keep-it-current** — touched via src/components/Layout.tsx, src/pages/Settings.tsx
- **log-a-class** — touched via src/pages/Lessons.tsx, src/components/Attachments.tsx, src/components/ArchiveRefresh.tsx, src/domain/recordings.ts, src/domain/sourceReconcile.ts, src/domain/lessonReconcile.ts, src/store/useStore.ts
- **point-this-device-at-the-nas** — touched via src/pages/Settings.tsx, src/pages/Lessons.tsx, src/domain/recordings.ts, src/store/backup.ts
- **practise-todays-recommendation** — touched via src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts, src/domain/scheduling.ts, src/domain/practiceSessionModel.ts
- **prepare-for-the-next-class** — touched via src/pages/Lessons.tsx, src/pages/CloseBlock.tsx, src/pages/ActiveBlock.tsx, src/pages/RoutineRunner.tsx
- **run-a-session-plan** — touched via src/pages/SessionPlan.tsx, src/pages/ActiveBlock.tsx, src/domain/plan.ts, src/store/useStore.ts, src/components/ui.tsx
- **see-practice-patterns** — touched via src/domain/io.ts
- **sync-devices-via-github** — touched via src/store/syncEngine.ts, src/store/githubSync.ts, src/pages/Settings.tsx
- **work-a-pathway-stage** — touched via src/pages/RoutineRunner.tsx, src/domain/routines.ts, src/store/useStore.ts

**Possibly affected (shares a mechanic with a detected flow):**

_none_

**What the agent reported:**

## adjust-how-scheduling-works — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/plan.ts, src/store/useStore.ts matched changed file(s) src/domain/plan.ts, src/pages/CloseBlock.tsx, src/pages/Settings.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## browse-my-repertoire — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/ItemDetail.tsx matched changed file(s) src/pages/ItemDetail.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## clear-a-due-review — mechanics-updated

Mapped implementation touched: touchpoint(s) src/store/useStore.ts matched changed file(s) src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## install-the-app-and-keep-it-current — mechanics-updated

Mapped implementation touched: touchpoint(s) src/components/Layout.tsx, src/pages/Settings.tsx matched changed file(s) src/components/Layout.tsx, src/pages/Settings.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## point-this-device-at-the-nas — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/Settings.tsx, src/pages/Lessons.tsx, src/domain/recordings.ts, src/store/backup.ts matched changed file(s) src/domain/recordings.ts, src/pages/Lessons.tsx, src/pages/Settings.tsx, src/store/backup.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## practise-todays-recommendation — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts, src/domain/practiceSessionModel.ts matched changed file(s) src/domain/practiceSessionModel.ts, src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## prepare-for-the-next-class — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/Lessons.tsx, src/pages/CloseBlock.tsx, src/pages/ActiveBlock.tsx, src/pages/RoutineRunner.tsx matched changed file(s) src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/pages/Lessons.tsx, src/pages/RoutineRunner.tsx. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## work-a-pathway-stage — mechanics-updated

Mapped implementation touched: touchpoint(s) src/pages/RoutineRunner.tsx, src/domain/routines.ts, src/store/useStore.ts matched changed file(s) src/domain/routines.ts, src/pages/RoutineRunner.tsx, src/store/useStore.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## see-practice-patterns — unchanged

Insights read blocks and items exactly as before; this change adds no field to PracticeItem's history and changes no count, total or insight (practiceTotals, generateInsights untouched).

## capture-a-practice-item — truth-proposed

Mapped implementation touched, and the one stale step (the form's ending) is proposed in this lane: recurring preferences behind one optional entry; title-only creation and every default unchanged (ac-5).

## back-up-and-restore — truth-proposed

Mapped implementation touched, and two truth changes are proposed in this lane: step 4 (files and data install in ONE transaction after the last check, memory only after commit; bytes contradicting their record's size are refused) and a new 'Incomplete copy' variation (an export or pre-sync archive lacking a file says so and is never offered as restorable) — ac-12.

## run-a-session-plan — truth-proposed

Explicit grants, live reorder, durable credit and elapsed time change what the runner shows.

Steps: 2, 3, 5, 6

## log-a-class — truth-proposed

Class-level decisions and a chosen class file have visible scope and provenance.

Steps: 3, 7

## sync-devices-via-github — truth-proposed

Restore depends on a complete archive and a conflict choice belongs to the copies shown.

Steps: 4, 5


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### adjust-how-scheduling-works — Works now

Touchpoints: src/pages/Settings.tsx, src/pages/CloseBlock.tsx, src/domain/scheduling.ts, src/domain/plan.ts, src/domain/types.ts, src/store/useStore.ts

Evidence: 4 steps: 4 manually verified

### back-up-and-restore — Works now (update proposed)

Proposed step changes:
  The musician Taps 'Export backup'.
    Shows: A single downloaded file named for this device and today's date, and 'Backup exported (data + files)'.
    Changes: One JSON file holding the whole database plus every attachment, stamped with the device name and the latest change; the export time is remembered locally.
  The musician Saves it wherever they keep backups — NAS, iCloud, anywhere.
    Shows: Settings shows the last export from this device and the latest change made here.
  The musician Taps 'Import backup' on any device and picks a file.
    Shows: A confirmation naming the device the backup came from — and an explicit warning if the backup is older than what is on this device.
− Practice Compass Decodes every attachment before touching anything.
−   Shows: A corrupt file aborts the whole import with a clear message and nothing changed.
−   Changes: Only once everything decodes do the files get replaced in one transaction, and only then the data — attachment records can never end up pointing at missing files.
+ Practice Compass Decodes every attachment before touching anything.
+   Shows: A corrupt file, or one whose bytes contradict its record's size, aborts the whole import with a clear message and nothing changed.
+   Changes: Only once everything decodes, and practice and edits are checked again, are the files AND the data installed together in one transaction — the app changes only after it commits, so attachment records can never end up pointing at missing or different files, and a refused or interrupted install changes nothing.
  Practice Compass Leaves existing files alone when the file has no attachments section at all.
    Changes: A state-only export is never mistaken for 'zero attachments' and never wipes the device's files.

Touchpoints: src/store/backup.ts, src/store/idb.ts, src/domain/io.ts, src/pages/Settings.tsx, src/store/useStore.ts

Evidence: 5 steps: 5 manually verified

### browse-my-repertoire — Works now

Touchpoints: src/pages/Repertoire.tsx, src/pages/ItemDetail.tsx, src/pages/Materials.tsx, src/domain/repertoire.ts, src/domain/persian.ts, src/domain/farsi.ts

Evidence: 5 steps: 5 code inferred

### capture-a-practice-item — Works now (update proposed)

Proposed step changes:
  The musician Types a title into the quick-add box and presses Add.
    Shows: 'Added ✓' with an 'add details' link.
    Changes: A practice item exists, with the instrument taken from context (stage's pathway, lesson, or the current session instrument) and sensible defaults for everything else. From a lesson it is linked to that lesson at the same time.
− The musician Or chooses 'Add practice item' for the full one-step form.
−   Shows: A kind-first form: what you are adding (gusheh / composed piece / piece / étude / passage / technique / theory or listening study), then only that kind's identity fields, then 'Connect it (optional)', then the first practice setup.
+ The musician Or chooses 'Add practice item' for the full one-step form.
+   Shows: A kind-first form: what you are adding (gusheh / composed piece / piece / étude / passage / technique / theory or listening study), then only that kind's identity fields, then 'Connect it (optional)', then one optional 'Practice preferences' entry (status, focus, priority, effort, reminders) showing the defaults it will use.
  The musician Fills in identity, and optionally connects a study source (creatable inline), a pathway stage, a lesson and a parent work — all at creation.
    Shows: Persian instruments are asked for dastgāh, gusheh, form and composer. While typing in dastgāh, form or composer, up to eight matching terms appear below the box as buttons — found from Farsi, Latin, an alias or a transliteration — beside an ‘All’ list and a clear control; a tap, click or Enter stores the shared term and returns focus to the box. A partial match is never accepted on its own, and free text always wins.
  The musician Saves.
    Shows: The item's own page, with a 'Connected to' summary near the top.
    Changes: One item, linked to whatever it belongs to — links never duplicate the item.

Touchpoints: src/components/QuickAdd.tsx, src/components/ItemForm.tsx, src/components/itemKinds.ts, src/pages/NewItem.tsx, src/pages/ItemDetail.tsx, src/store/useStore.ts, src/domain/factories.ts

Evidence: 4 steps: 4 manually verified

### clear-a-due-review — Works now

Touchpoints: src/pages/Today.tsx, src/store/useStore.ts, src/domain/scheduling.ts, src/domain/selectors.ts

Evidence: 4 steps: 4 manually verified

### install-the-app-and-keep-it-current — Works now

Touchpoints: src/components/Layout.tsx, src/pages/Settings.tsx, vite.config.ts

Evidence: 4 steps: 4 manually verified

### log-a-class — Works now (update proposed)

Proposed step changes:
  The musician Accepts the pre-filled class number and picks the date.
    Shows: The class appears as 'Class N · date', newest first, with 'upcoming' while it is still ahead.
    Changes: A Lesson is stored for that instrument; the number is optional and editable.
  The musician Rewatches the class and types the notes, in Farsi or English.
    Shows: A direction-aware notes field; the list shows 'notes ✓' once there is text, and 'Saved.' only once the device has stored them.
    Changes: Notes save themselves after a short pause and whenever the musician leaves the class — never merely because the field loses focus; Done is optional. Words still unsaved when the page reloads are written to that class afterwards, and a class whose notes changed meanwhile keeps both texts.
− The musician Adds a link to the class recording and to any scores — a NAS path or a full https link.
−   Shows: The links listed video-first, then PDFs and documents, each with its kind icon and 'Stored on NAS'.
−   Changes: Only a reference (title, path, kind, notes) is stored — never the file itself.
+ The musician Adds a link to the class recording and to any scores — a NAS path or a full https link.
+   Shows: The links listed video-first, then PDFs and documents, each with its kind icon and 'Stored on NAS'. An item can also use one chosen class file. It keeps its class identity through Combine and a published archive rename.
+   Changes: Only a reference (title, path, kind, notes) is stored — never the file itself.
  The musician Taps 'Open' on a link.
    Shows: The file opens in a new tab, resolved against the NAS base URL from Settings.
    Changes: Nothing is stored or downloaded into the app; removing a link never touches the NAS file.
    Only if: A NAS base URL is set in Settings and the NAS is reachable from this device
  The musician Links or quick-adds the practice items that came out of the class, and commits the ones to be ready for a class with 'Prepare for Class N · date'.
    Shows: Each linked item with its status; a piece the class’s Setar archive lists appears too, labelled '· in this class’s archive'; the item’s own page names the same classes.
    Changes: The lesson keeps a link to the item (never ownership — unlinking keeps the item); unlinking an archive-listed piece records only that one decision; a preparation names that one class, whose date is the deadline that raises the item’s priority as it nears.
  The musician Optionally attaches small hand-outs (a PDF, a photo, a short audio).
    Shows: Files over 10 MB and any video are warned about; over 40 MB is refused with a clear message.
    Changes: Small blobs are stored on the device and travel with backups and sync.
− The musician After the class, puts its recording and material in the ordinary session-N-DD-MM-YYYY folder on the NAS; the scheduled job publishes the index; Refresh Setar archive asks whether that session is the class planned in Compass.
−   Shows: 'Is this the class you planned in Compass?' with Link / Create separately / Skip, and anything the archive could not read grouped by the one action it needs (register, roster, rename, file type).
−   Changes: Link binds the session to the SAME lesson: its id, commitments, questions and notes stay; the archive’s files are composed onto it; it stays upcoming until its date. Repeating Refresh changes nothing.
−   Only if: The NAS job has published the session
+ The musician After the class, puts its recording and material in the ordinary session-N-DD-MM-YYYY folder on the NAS; the scheduled job publishes the index; Refresh Setar archive asks whether that session is the class planned in Compass.
+   Shows: 'Is this the class you planned in Compass?' offers Link, Create separately or Skip. Each class lists its outstanding decisions. Technical details shows the file-level evidence.
+   Changes: Link binds the session to the SAME lesson: its id, commitments, questions and notes stay; the archive’s files are composed onto it; it stays upcoming until its date. Repeating Refresh changes nothing.
+   Only if: The NAS job has published the session

Touchpoints: src/pages/Lessons.tsx, src/components/Attachments.tsx, src/domain/setarClasses.ts, src/components/ArchiveRefresh.tsx, src/components/LessonReconcile.tsx, src/domain/recordings.ts, src/domain/sourceReconcile.ts, src/domain/lessonReconcile.ts, src/domain/files.ts, src/domain/selectors.ts, src/store/useStore.ts

Evidence: 7 steps: 7 manually verified

### point-this-device-at-the-nas — Works now

Touchpoints: src/pages/Settings.tsx, src/pages/Lessons.tsx, src/domain/recordings.ts, src/store/backup.ts

Evidence: 3 steps: 3 manually verified

### practise-todays-recommendation — Works now

Touchpoints: src/pages/Today.tsx, src/pages/StartBlock.tsx, src/pages/ActiveBlock.tsx, src/pages/CloseBlock.tsx, src/store/useStore.ts, src/domain/recommend.ts, src/domain/scoring.ts, src/domain/scheduling.ts, src/domain/blocks.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/domain/practiceSessionModel.ts, src/components/ItemNotes.tsx, src/store/notesDrafts.ts, src/components/practiceCue.ts, src/components/metronome.ts, src/components/TeacherQuestionCapture.tsx

Evidence: 7 steps: 7 manually verified

### prepare-for-the-next-class — Works now

Touchpoints: src/pages/TeacherReport.tsx, src/components/ClassQuestions.tsx, src/domain/questions.ts, src/domain/report.ts, src/pages/Lessons.tsx, src/pages/CloseBlock.tsx, src/components/TeacherQuestionCapture.tsx, src/pages/ActiveBlock.tsx, src/pages/RoutineRunner.tsx, src/domain/lessonAgenda.ts

Evidence: 4 steps: 4 manually verified

### run-a-session-plan — Works now (update proposed)

Proposed step changes:
  Practice Compass Builds a plan from the same priority numbers the recommendation uses, laid out as warm-up, class work, review, focus and cool-down segments; a whole work (gusheh, piece, anything with dastgāh/form/composer) gets at least the 10-minute standard block beside other work, drills at least 2, and a segment is seated only while every seated segment can still reach its floor. Before anything optional it seats every item prepared for the nearest upcoming class — practised earlier today included — at its floor; when they cannot all fit it seats the subset that does by ranking, holds class work only, and names the rest.
    Shows: The plan preview: each segment with its minutes, bucket, item and a one-sentence reason. The total equals the chosen budget unless every segment that may take minutes is at its 25-minute ceiling; the warm-up and cool-down never exceed their shares or take leftover minutes. A class-coverage card says how much of the next class's work is in, names anything left out and why (does not fit, or removed or swapped by the musician), offers the length that holds it all ('Use N min', never past 120), and lists resting class work as resting.
− The musician Reorders (Move earlier / Move later, by keyboard or touch), swaps, removes or regenerates segments until the shape looks right.
−   Shows: A move carries the whole segment — item, minutes, role, reason — and nothing else changes. A removal leaves every other segment's minutes as they were and shows the freed minutes as unused, offering 'Spread over the rest' or 'Give to one…' — each entry only up to its own ceiling, a cancelled choice changing nothing, leaving them needing no tap; Regenerate or a new length reallocates. A swap keeps the slot's minutes and offers only material whose floor fits it — the next class's work too, even in a one-row plan.
−   Changes: Only a local copy of the plan — nothing is saved yet.
− The musician Taps 'Start plan' — or, when class work is left out, 'Start without N class items', a choice bound to exactly that coverage.
−   Shows: The runner: the whole list in the musician's order, the current segment highlighted, with time left, unused and recorded shown separately. Start refuses visibly when the day, the data or the class coverage moved since the preview, and never starts a class item below its useful minutes.
−   Changes: The running plan is held in app state (never in the database, never synced), and the chosen length is remembered for this instrument.
+ The musician Reorders (Move earlier / Move later, by keyboard or touch), swaps, removes or regenerates segments until the shape looks right.
+   Shows: A move carries the whole segment — item, minutes, role, reason — and nothing else changes. A removal leaves every other segment's minutes as they were and shows the freed minutes as unused, offering 'Spread over the rest' or 'Give to one…'. Spread respects the automatic ceilings. Give to one adds the chosen minutes to that row, including a warm-up or cool-down, a cancelled choice changing nothing, leaving them needing no tap; Regenerate or a new length reallocates. A swap keeps the slot's minutes and offers only material whose floor fits it — the next class's work too, even in a one-row plan.
+   Changes: Only a local copy of the plan — nothing is saved yet.
+ The musician Taps 'Start plan' — or, when class work is left out, 'Start without N class items', a choice bound to exactly that coverage.
+   Shows: The runner: the whole list in the musician's order, the current segment highlighted, with time left, unused and recorded shown separately. Start refuses visibly when the day, the data or the class coverage moved since the preview, and never starts a class item below its useful minutes. Upcoming rows can move while practising. The open row keeps its identity and its clock.
+   Changes: The running plan is held in app state (never in the database, never synced), and the chosen length is remembered for this instrument.
  The musician Taps 'Start' on the current segment.
    Shows: The ordinary active-block screen, with the segment's minutes as the target — identical behaviour to an unplanned block, including the screen staying awake while it runs and is visible, and a durable 'Target reached' state with a growing overtime figure if the segment runs past its minutes without the musician tapping Finish.
    Changes: A real practice block opens for that segment's item.
− The musician Finishes and saves the block as usual.
−   Shows: Back on the plan, that segment reads 'done' with the minutes actually recorded, and the pointer moves to the next one; overtime is recorded as practised and charged to no other segment.
−   Changes: The block, item stats and review schedule update exactly as in an unplanned block.
− The musician Skips any segment not yet started, skips the running one with 'Skip this one — save nothing', or ends the plan at any time; Finish (then Save, with or without a result) is how a shortened segment keeps what was practised.
−   Shows: 'Session complete' once the last segment is passed — saying so plainly when nothing was practised.
−   Changes: A skipped segment logs nothing at all, even after time passed in it, and lengthens nothing else; ending the plan discards it and leaves every logged block untouched.
+ The musician Finishes and saves the block as usual.
+   Shows: Back on the plan, that segment reads 'done' with the minutes actually recorded, and the pointer moves to the next one; overtime is recorded as practised and charged to no other segment. A failed save keeps the close inputs and offers a retry before the plan shows credit.
+   Changes: The block, item stats and review schedule update exactly as in an unplanned block.
+ The musician Skips any segment not yet started, skips the running one with 'Skip this one — save nothing', or ends the plan at any time; Finish (then Save, with or without a result) is how a shortened segment keeps what was practised.
+   Shows: Session complete separates measured session time from recorded blocks and identifies incomplete timing evidence.
+   Changes: A skipped segment logs nothing at all, even after time passed in it, and lengthens nothing else; ending the plan discards it and leaves every logged block untouched.

Touchpoints: src/pages/SessionPlan.tsx, src/pages/Today.tsx, src/pages/ActiveBlock.tsx, src/domain/plan.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/store/useStore.ts, src/domain/lessonAgenda.ts, src/components/ui.tsx, src/components/metronome.ts

Evidence: 6 steps: 6 manually verified

### see-practice-patterns — Works now

Touchpoints: src/pages/Insights.tsx, src/pages/Today.tsx, src/domain/insights.ts, src/domain/io.ts

Evidence: 3 steps: 3 manually verified

### sync-devices-via-github — Works now (update proposed)

Proposed step changes:
  The musician Enters owner/name and a token scoped to that one repo with Contents read/write.
    Shows: The connection state, with the token kept in this browser only — never in backups or synced data.
    Changes: The configuration is written to this device's local storage.
  Practice Compass Builds a whole snapshot of the device's data and files, hashes it, and compares it three ways against the repo and the last synced hash.
    Shows: Plain status: in sync, pushed, pulled, or a conflict — with the device name, last sync time and short content hash.
  Practice Compass Publishes the snapshot atomically when this device is ahead — blobs, then tree, then commit, then a fast-forward-only reference update.
    Shows: A brand-new empty repo is bootstrapped first; a failed bootstrap says so and leaves no partial snapshot.
    Changes: One commit holds the manifest, the state and the attachments; a race is reported as a conflict rather than overwriting anyone.
    Only if: The device is online and the token is valid for that repo
− Practice Compass Archives the current copy on this device before applying an incoming snapshot.
−   Changes: Local data is replaced only after everything has been fetched and validated.
− The musician Chooses a side when both copies changed.
−   Shows: A two-button choice; which side is newer is shown only as a hint, never applied automatically.
−   Changes: Keeping this device pushes with the GitHub copy as the parent commit, so it stays in history; taking the GitHub copy archives this device's copy both in the app and on an archive branch first.
+ Practice Compass Archives the current copy on this device before applying an incoming snapshot.
+   Shows: Settings offers Restore it when the archived records and files can be restored together. An incomplete copy identifies its problem.
+   Changes: Local data is replaced only after everything has been fetched and validated.
+ The musician Chooses a side when both copies changed.
+   Shows: A two-button choice; which side is newer is shown only as a hint, never applied automatically. A choice applies to the copies shown. If either copy or their agreed base moves, compare again.
+   Changes: Keeping this device pushes with the GitHub copy as the parent commit, so it stays in history; taking the GitHub copy archives this device's copy both in the app and on an archive branch first.
  Practice Compass Syncs again on its own when the app opens, 30 quiet seconds after changes, and when the device comes back online.
    Shows: Unconfigured or offline, every trigger is simply a no-op.

Touchpoints: src/store/syncEngine.ts, src/store/githubSync.ts, src/store/gitRemote.ts, src/domain/sync.ts, src/domain/canonical.ts, src/store/revision.ts, src/pages/Settings.tsx, src/App.tsx

Evidence: 6 steps: 6 manually verified

### work-a-pathway-stage — Works now

Touchpoints: src/pages/PathwayDetail.tsx, src/pages/StageDetail.tsx, src/pages/RoutineRunner.tsx, src/domain/pathways.ts, src/domain/pathwaySeed.ts, src/domain/routines.ts, src/domain/practiceSignal.ts, src/components/useScreenAwake.ts, src/components/screenAwake.ts, src/store/useStore.ts, src/pages/Repertoire.tsx, src/components/metronome.ts, src/components/TeacherQuestionCapture.tsx

Evidence: 5 steps: 5 manually verified

## Also look for

- Anything outside the contract's scope or non-goals.
- Silent failures, swallowed errors, missing edge cases.
- Secrets, unsafe defaults, and anything risky for the tier.

## The builder's family proof plan

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Close each family in this round

Independently probe the user-visible result on this patch. For subtle work,
derive a sibling case the builder's test could miss, including after a redesign.
A bound Check tells you which configured checks passed. Judge the current
behaviour even when the builder and the earlier reviewer agree.
Missing or inadequate material evidence is a finding.
Accept equivalent usable evidence from any committed location.

A counterexample is one instance of an invariant. For every finding: name the
invariant it breaks (its family), sweep the repository for every instance of
that invariant — each consumer, sibling function and caller, not only this
diff — and list every instance you found plus the consumers you checked and
found clean. One round that names the whole family saves a round per instance.

## How to finish

Review only — change no files, run no fixes, write no records. Verify builder
claims and earlier findings on the current patch.

End your reply with exactly `SAFE TO SEAL` or `DO NOT SEAL` on its own
final line, and say why. That is a recommendation to the owner, who records
the outcome — sealing is never the reviewer's to do.

If your verdict is `DO NOT SEAL`, make the hand-off self-contained: save your findings as ONE JSON array to EXACTLY this reserved file — if you are a Claude Code session, this lane's own scope hook allows writing only this one path outside the lane, so it is also the only place you CAN write it (a reviewer on a different provider's own sandbox is not covered by this):

`/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-d8c8e126e0997c57-20261129-shape-a-practice-session-as-you-play-wit-bd19/findings.json`

with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Then report two things verbatim: the exact temporary file path, and the exact command, using this change's own contract id (shown above as **Contract**): `prismatica seal <id> --request-changes --findings <that path>`. The owner should never have to reconstruct that JSON from your prose by hand.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
