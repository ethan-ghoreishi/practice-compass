---
id: 20261208-offer-real-updates-between-practice-sess-b9c6
contractId: 20261208-offer-real-updates-between-practice-sess-b9c6
contractHash: d60202698a10f655f65fdfd7e56bf74360694deda63aaef8743c0422d2952cd1
createdAt: 2026-12-09T00:25:10.523Z
skills:
  - ui-work
  - build
---

# Build brief: Offer real updates between practice sessions and simplify Setar archive Refresh

> This brief is scoped and self-contained. A fresh session can resume from it
> alone. Prismatica will check your work deterministically — it never reads this
> chat, only Git and your tests.

- **Linked issue:** https://github.com/ethan-ghoreishi/practice-compass/issues/66
- **Risk tier:** normal — a feature or bug — full checks plus a sealed fresh-eyes review
- **Work in the lane:** /Users/Ehsan/workspace/active/practice-compass-lanes/20261208-offer-real-updates-between-practice-sess-b9c6

## The plan the owner approved

This is the complete approved proposal, verbatim. `assumptions` and
`possibleConflicts` are the Planner's advisory reading — treat them as leads to
verify against the code, never as established fact.

````yaml
# Approved intent: Offer real updates between practice sessions and simplify Setar archive Refresh

The owner imported this plan and confirmed the change. Its approved meaning is
recorded here verbatim; the transport snapshot is deliberately omitted.

- **Kind:** existing-flow
- **Risk tier:** normal
- **Builder:** claude

## What the owner asked for

This is the wording the owner and the planning agent settled on together, taken
from the plan itself — not a description reconstructed afterwards.

> Known issues and priorities:
> - Since yesterday, “A new version is ready” appears repeatedly, even after reloading. Investigate the underlying cause and ensure updates are reliable, effortless and do not interrupt practice or endanger saved data.
> - Setar archive Refresh remains somewhat verbose and confusing despite the previous improvements. Assess whether further simplification would deliver meaningful value.
> - Identify other material functional, reliability, usability, performance or architectural defects, including AI-generated logic errors and unnecessary complexity.
> Practice Compass is a personal, single-user application. Prioritise genuine everyday value, effortless interaction, data integrity and long-term maintainability. Apply a proportionate security model: address realistic threats to my data, credentials, NAS or connected services, but avoid speculative security hardening and enterprise-grade complexity.
> 
> Exercise full autonomy. Challenge existing assumptions and choose the narrowest effective solutions. Give the builder equivalent freedom over implementation. Prefer deletion, consolidation and reuse over additional mechanisms.
> 
> Learn from the previous prolonged builder-reviewer cycles:
> - Resolve material architectural uncertainties during planning.
> - Define clear, realistic and testable acceptance boundaries around complete behaviour families rather than individual symptoms.
> - Require shared-cause fixes and proportionate verification across affected consumers.
> - Reuse valid evidence and avoid reopening settled functionality without demonstrated cause.
> - Distinguish release-blocking defects from acceptable limitations and optional improvements.
> Preserve existing data, scheduling intelligence and established functionality. Do not compromise genuine data safety to simplify implementation or verification.
> 
> Determine the optimal scope and tier based on repository evidence, rather than assuming a large lane is necessary.
> 
> Installed Mac app. I clicked on the Reload button that appeared on the app

## Why

One normal lane. The update defect is reproducible with the published app and belongs in the existing update path. The secondary archive change is worthwhile because even a successful everyday check currently asks the musician what to do next. PR #65 already settled archive reconciliation, storage and scheduling behaviour. Keep those decisions and the passing 30 November deploy run 46538947034 as baseline evidence. Claude chooses the smallest implementation that passes the behavioural checks. Release blockers are a false or lost genuine offer, surprise reload, interruption or loss of practice, and an archive result that masks an outstanding choice or failed save. Exact wording, placement, and WebKit’s internal reinstall trigger are outside the release gate.

## Today

On 8 December the installed Mac app displayed Reload on Today while Settings showed the live build 2026-11-30·c1b85b3. The deployed and locally cached shell named assets/index-DaQOht5_.js, and the stored worker’s SHA-256 matched Pages. During that launch native WebKit loaded the active registration and installed another waiting worker. No Pages deployment followed 30 November. On the controlled path appUpdate.ts classifies every other worker object as newer. With the public production files, changing only a worker comment reproduced the false offer in Chromium and WebKit. The uncontrolled path reads the current network URL for every candidate and counts unreadable or nonmatching text as newer. A superseded tap leaves a controllerchange listener armed. The ordinary offer is hidden only for the literal /close, although going Back from Close keeps its draft in memory. Separately, the build stamp includes co-located tests. On the connected Mac, a current archive with advisory diagnostics displayed an Already current status, an Already current primary button, Cancel and instructions for Apply. Technical details also uses local acceptedAt as the time the index last changed.

## Instead

A normal update is offered only when a different deployable app release is ready and the musician can safely take it. A single deliberate tap applies it in that window. The current release stays quiet on subsequent loads and checks. A routine archive check ends with a clear result, any action needed in Compass, and any work belonging in Setar classes on the Mac. Detail and deliberate choices remain available on demand.

## Advisory — the planning agent's reading, not established fact

The two lists below are the planning agent's interpretation. Deterministic code
checked that this plan is complete, in scope, correctly bound, and correctly
tiered; it did not and cannot check whether this reading of the app is right.
Verify them against the code.

**Assumptions**

- Native WebKit installed a waiting worker behind a page already on the published release. Its reason for that installation, and the first trigger on 7 December, are unknown. The app must handle that legitimate lifecycle state regardless of its cause.
- Before dependent changes, exercise the comparison on the existing production host fixture: start on V2, serve its V3 worker-only variant, then a genuinely different app. Use known build outputs and visible Settings stamps as the oracle. A candidate-specific release ID carried by the built worker is one viable design. A fetch of the shared sw.js URL describes whatever the host serves now. Reconsider any design that conflates two simultaneously available builds, stalls a genuine successor behind a same-release worker, or requires a pre-fix worker to answer a new protocol.
- Configured Vitest includes real Chromium and WebKit. The installed Mac observation and the two-engine reproduction serve different purposes. Retain a short sanitised reproduction and its limits beside the changed checks or in existing documentation. After deployment verify the original Dock app across reopen and foreground as a field check. No live deployment or personal practice data is required to seal.

**Possible conflicts**

- Suppressing every offer while a session exists can strand a musician when the active or close route itself was removed. Keep explicit recovery available where it is needed, and protect recoverable practice and any usable draft. Cold-start schema refusal and the stale-data window warning have distinct purposes. Use the same route matching as the router, including supported equivalent spellings. A literal /close check misses /close/.
- An unchanged archive index can still have a selectable difference, a restored suppression, a stale answer, or a previously failed local save. Decide from existing preview and durability facts. A failed write must remain visibly retryable after leaving and returning to Settings. A routine check alone must never apply a choice.

## The complete approved plan

```json
{
  "format": "prismatica/start@1",
  "request": "Known issues and priorities:\n- Since yesterday, “A new version is ready” appears repeatedly, even after reloading. Investigate the underlying cause and ensure updates are reliable, effortless and do not interrupt practice or endanger saved data.\n- Setar archive Refresh remains somewhat verbose and confusing despite the previous improvements. Assess whether further simplification would deliver meaningful value.\n- Identify other material functional, reliability, usability, performance or architectural defects, including AI-generated logic errors and unnecessary complexity.\nPractice Compass is a personal, single-user application. Prioritise genuine everyday value, effortless interaction, data integrity and long-term maintainability. Apply a proportionate security model: address realistic threats to my data, credentials, NAS or connected services, but avoid speculative security hardening and enterprise-grade complexity.\n\nExercise full autonomy. Challenge existing assumptions and choose the narrowest effective solutions. Give the builder equivalent freedom over implementation. Prefer deletion, consolidation and reuse over additional mechanisms.\n\nLearn from the previous prolonged builder-reviewer cycles:\n- Resolve material architectural uncertainties during planning.\n- Define clear, realistic and testable acceptance boundaries around complete behaviour families rather than individual symptoms.\n- Require shared-cause fixes and proportionate verification across affected consumers.\n- Reuse valid evidence and avoid reopening settled functionality without demonstrated cause.\n- Distinguish release-blocking defects from acceptable limitations and optional improvements.\nPreserve existing data, scheduling intelligence and established functionality. Do not compromise genuine data safety to simplify implementation or verification.\n\nDetermine the optimal scope and tier based on repository evidence, rather than assuming a large lane is necessary.\n\nInstalled Mac app. I clicked on the Reload button that appeared on the app",
  "builder": "claude",
  "summary": "Offer real updates between practice sessions and simplify Setar archive Refresh",
  "rationale": "One normal lane. The update defect is reproducible with the published app and belongs in the existing update path. The secondary archive change is worthwhile because even a successful everyday check currently asks the musician what to do next. PR #65 already settled archive reconciliation, storage and scheduling behaviour. Keep those decisions and the passing 30 November deploy run 46538947034 as baseline evidence. Claude chooses the smallest implementation that passes the behavioural checks. Release blockers are a false or lost genuine offer, surprise reload, interruption or loss of practice, and an archive result that masks an outstanding choice or failed save. Exact wording, placement, and WebKit’s internal reinstall trigger are outside the release gate.",
  "kind": "existing-flow",
  "flowId": "install-the-app-and-keep-it-current",
  "currentBehaviour": "On 8 December the installed Mac app displayed Reload on Today while Settings showed the live build 2026-11-30·c1b85b3. The deployed and locally cached shell named assets/index-DaQOht5_.js, and the stored worker’s SHA-256 matched Pages. During that launch native WebKit loaded the active registration and installed another waiting worker. No Pages deployment followed 30 November. On the controlled path appUpdate.ts classifies every other worker object as newer. With the public production files, changing only a worker comment reproduced the false offer in Chromium and WebKit. The uncontrolled path reads the current network URL for every candidate and counts unreadable or nonmatching text as newer. A superseded tap leaves a controllerchange listener armed. The ordinary offer is hidden only for the literal /close, although going Back from Close keeps its draft in memory. Separately, the build stamp includes co-located tests. On the connected Mac, a current archive with advisory diagnostics displayed an Already current status, an Already current primary button, Cancel and instructions for Apply. Technical details also uses local acceptedAt as the time the index last changed.",
  "desiredBehaviour": "A normal update is offered only when a different deployable app release is ready and the musician can safely take it. A single deliberate tap applies it in that window. The current release stays quiet on subsequent loads and checks. A routine archive check ends with a clear result, any action needed in Compass, and any work belonging in Setar classes on the Mac. Detail and deliberate choices remain available on demand.",
  "mustNotChange": [
    "Keep the app origin, scope, start URL and offline precache compatible with the shipped install. Preserve practice, schedules, attachments, device settings and credentials, plus existing storage, sync, backup and stale-writer protections.",
    "Archive Refresh reads the published index. Reconciliation, stale-premise refusal, unanswered choices, standing differences, Restore, field ownership and durable write/retry keep their present semantics. Musical declarations stay with the Mac operator."
  ],
  "assumptions": [
    "Native WebKit installed a waiting worker behind a page already on the published release. Its reason for that installation, and the first trigger on 7 December, are unknown. The app must handle that legitimate lifecycle state regardless of its cause.",
    "Before dependent changes, exercise the comparison on the existing production host fixture: start on V2, serve its V3 worker-only variant, then a genuinely different app. Use known build outputs and visible Settings stamps as the oracle. A candidate-specific release ID carried by the built worker is one viable design. A fetch of the shared sw.js URL describes whatever the host serves now. Reconsider any design that conflates two simultaneously available builds, stalls a genuine successor behind a same-release worker, or requires a pre-fix worker to answer a new protocol.",
    "Configured Vitest includes real Chromium and WebKit. The installed Mac observation and the two-engine reproduction serve different purposes. Retain a short sanitised reproduction and its limits beside the changed checks or in existing documentation. After deployment verify the original Dock app across reopen and foreground as a field check. No live deployment or personal practice data is required to seal."
  ],
  "possibleConflicts": [
    "Suppressing every offer while a session exists can strand a musician when the active or close route itself was removed. Keep explicit recovery available where it is needed, and protect recoverable practice and any usable draft. Cold-start schema refusal and the stale-data window warning have distinct purposes. Use the same route matching as the router, including supported equivalent spellings. A literal /close check misses /close/.",
    "An unchanged archive index can still have a selectable difference, a restored suppression, a stale answer, or a previously failed local save. Decide from existing preview and durability facts. A failed write must remain visibly retryable after leaving and returning to Settings. A routine check alone must never apply a choice."
  ],
  "scope": {
    "allow": [
      "src/components/appUpdate.ts",
      "src/components/appUpdate.test.ts",
      "src/components/appUpdateWorker.ts",
      "src/components/Layout.tsx",
      "src/main.tsx",
      "src/App.tsx",
      "src/pages/Today.tsx",
      "src/pages/ActiveBlock.tsx",
      "src/pages/CloseBlock.tsx",
      "src/pages/RoutineRunner.tsx",
      "src/pages/SessionPlan.tsx",
      "src/components/closeDraft.ts",
      "src/sw.ts",
      "public/app-update-worker.js",
      "public/sw.js",
      "vite.config.ts",
      "scripts/app-version.mjs",
      "src/vite-env.d.ts",
      "src/components/ArchiveRefresh.tsx",
      "src/domain/recordings.ts",
      "src/domain/recordings.test.ts",
      "src/store/useStore.ts",
      "src/store/archiveIndex.test.ts",
      "src/components/direction.test.ts",
      "tests/app-update.browser.test.ts",
      "tests/app-update-practice.browser.test.ts",
      "tests/app-version.test.ts",
      "tests/setarArchive.browser.test.ts",
      "tests/setar-review-ui.browser.test.ts",
      "tests/setar-lifecycle.browser.test.ts",
      "tests/setar-practice.browser.test.ts",
      "tests/setar-practice-inbound.browser.test.ts",
      "tests/practiceBrowser.ts",
      "docs/setar-archive.md",
      "README.md",
      "tests/fixtures/setar-review-ui.json"
    ],
    "forbid": [
      "src/store/idb.ts",
      "src/store/backup.ts",
      "src/store/syncEngine.ts",
      "src/store/githubSync.ts",
      "src/domain/sourceReconcile.ts",
      "src/domain/scheduling.ts",
      "src/domain/scoring.ts",
      ".github/workflows/**"
    ]
  },
  "exclusions": [
    "Scope paths give implementation latitude. In useStore.ts only expose existing practice/preview or failed-save facts read-only if necessary. No change to persistence, write authority, save/retry semantics, schema, NAS operator/publisher or credential handling. If inspection demonstrates such a change is needed, report the specific dependency for re-framing.",
    "Defer a Settings redesign, archive maintenance dashboard, telemetry, forced updates, cache resets, reinstall procedures and unrelated performance or dependency work. Reuse the existing tests of settled behaviour. The configured Check runs as normal."
  ],
  "acceptance": [
    {
      "description": "Release identity. Use the production host in both engines: controlled V2 → worker with the same app payload → genuinely different release. Keep the first transition quiet across reload, reopen and repeated checks, then discover the genuine change. Also exercise first/uncontrolled launch, unknown or failed identity (including offline/non-OK), candidate supersession, and late results in the cheapest suitable harness. Unknown is retryable. Include a genuine asset-only change as a positive control if the proposed identity could miss it. Check what code the page can actually run, independently of the detector.",
      "test": "a replacement worker for the running release stays quiet and the next real release is offered"
    },
    {
      "description": "Tap ownership. Extend the existing controller test with a waiting worker becoming redundant after a tap, followed by an unrelated controller change, then a fresh authorised tap. The expired attempt produces zero navigations, the fresh one at most one. A stale response, a double tap, an offline identity check or another window cannot leave a latent reload or make a valid retry impossible.",
      "test": "the update offer follows the live registration and only the tapping window reloads"
    },
    {
      "description": "Real upgrade and compatibility. Reuse the production two-window journey for the shipped worker contract → new release, actual activation, one navigation in the tapping window, quiet foreground/reconnect, offline reopen and a genuinely removed route. A runtime error or simple network failure on the current release must still surface as itself. Cover a pre-fix page/worker transition without teaching the old worker the new protocol. Keep existing cold-start refusal and regular route-error evidence. A known synthetic record, its review date and device setting survive; verify attachment bytes on the supported Chromium route and retain state-only WebKit coverage.",
      "test": "a published update installs on the first reload in both engines without loops or surprise reloads"
    },
    {
      "description": "Practice owns the window. Through normal screens, offer a real update during an ordinary or plan block, a routine, paused/away practice and an unsaved close. Type an observation, go Back from Close, return and save it. Hold and fail a completion acknowledgement, then retry. Include the plan between blocks and the routine completion screen, where the running object may already be cleared. While practice, its recoverable draft or an unresolved completion needs the window, routine update UI does not intrude and a delayed prior tap cannot navigate it away. At the safe break the genuine offer is reachable. Prove the expected minutes, text, row count and review decision after reload using a seeded case. Reuse existing session proofs rather than re-testing the scheduling algorithm.",
      "test": "unfinished practice and pending completion survive an update arriving in the same window"
    },
    {
      "description": "Build provenance. Extend the existing stamp test with independently named co-located src tests, root tests and governance-only commits, plus a real shipped module or asset. The test and record commits hold the stamp steady and the shipped change advances it in a full checkout. Commit 21c420b is a real test-only example. Keep the existing byte-identical build checks and supported explicit override/shallow-checkout behaviour.",
      "test": "the build stamp names the last commit that changed what ships"
    },
    {
      "description": "Archive result. On a current, durably saved graph with ordinary diagnostics, Refresh gives one result, identifies each relevant class and gives a shared Mac instruction once, and requires no Apply/Already current/Cancel decision. Keep technical and previously hidden details available. Label fetched/accepted facts truthfully, including idle and done states. A new published change, an unanswered question or a deliberately selected standing field still leads to the appropriate preview and explicit Apply. Extend the existing synthetic phone/desktop journey and update its sibling selectors only where the UI genuinely changed. Assert record/revision stability on a no-op, then the exact chosen change after Apply.",
      "test": "setar archive journey works on phone and desktop in Chromium and WebKit"
    },
    {
      "description": "Archive failure is a different result from an up-to-date archive. Drive the existing failed-save condition through the user-facing Refresh route, leave and return, then use a clear retry action. The unchanged hash must not claim success while only memory holds the change. Prove the old durable copy before retry and one correct change after acknowledgement and reload. Preserve cancellation, partial answers and the existing store refusal/rollback tests.",
      "test": "archive Refresh keeps a failed local save retryable when the published index is unchanged"
    }
  ],
  "risk": {
    "touchesAuth": false,
    "touchesPayments": false,
    "touchesSavedData": false,
    "copyOnly": false,
    "rationale": "Product code changes release detection, reload eligibility and the archive presentation. Persisted records, the data model, write paths and credentials stay under existing owners. The danger is losing work through navigation or hiding an existing retry. Explicitly verify both in synthetic profiles. A storage or reconciliation change would need a new risk assessment."
  },
  "delta": {
    "step": 3,
    "today": "The musician can be offered the build already on the Mac and can see Reload while playing or holding a close draft.",
    "instead": "Check in the background. Offer a proven release change at a safe break, with one Reload for this window. Keep a deliberate way forward when the current route cannot load.",
    "keep": [
      "Offline launch and practice, existing install and scope, hourly, foreground and reconnect discovery, and an explicit per-window reload."
    ],
    "assumptions": [],
    "showMe": "With a current app open, replace its worker with one serving the identical release, then publish a different release while practising. Finish the practice, take the new version once, and reopen offline with the same saved work."
  },
  "desiredRules": [],
  "docsDelta": [
    "docs/setar-archive.md"
  ]
}
```
````

## The approved Delta this change must deliver

# Check in the background. Offer a proven release change at a safe break, with one Reload for this window. Keep a deliberate way forward when the current route cannot load.

_approved · about "install-the-app-and-keep-it-current" step 3_

## Today

The musician can be offered the build already on the Mac and can see Reload while playing or holding a close draft.

## Instead

Check in the background. Offer a proven release change at a safe break, with one Reload for this window. Keep a deliberate way forward when the current route cannot load.

## Keep

- Offline launch and practice, existing install and scope, hourly, foreground and reconnect discovery, and an explicit per-window reload.

## New assumptions

_none_

## Show me

With a current app open, replace its worker with one serving the identical release, then publish a different release while practising. Finish the practice, take the new version once, and reopen offline with the same saved work.


## Flows near this scope (understand before you change them)

Compact cards — read a Flow's canonical file when your change touches it.

- **See and adjust the scheduling engine** (`adjust-how-scheduling-works`) — Understand exactly why an item was recommended and a date chosen — and change the numbers if they do not suit you.
  touchpoints: `src/pages/Settings.tsx`, `src/pages/CloseBlock.tsx`, `src/domain/scheduling.ts`, `src/domain/plan.ts`, `src/domain/types.ts`, `src/store/useStore.ts` · canonical: `.prismatica/flows/adjust-how-scheduling-works.md`
- **Back up and restore everything** (`back-up-and-restore`) — Keep an independent copy of all practice data and files, and put it back on any device.
  touchpoints: `src/store/backup.ts`, `src/store/idb.ts`, `src/domain/io.ts`, `src/pages/Settings.tsx`, `src/store/useStore.ts` · canonical: `.prismatica/flows/back-up-and-restore.md`
- **Add a practice item** (`capture-a-practice-item`) — Get a new piece, gusheh, étude, passage or technique into the app without breaking your concentration
  touchpoints: `src/components/QuickAdd.tsx`, `src/components/ItemForm.tsx`, `src/components/itemKinds.ts`, `src/pages/NewItem.tsx`, `src/pages/ItemDetail.tsx`, `src/store/useStore.ts`, `src/domain/factories.ts` · canonical: `.prismatica/flows/capture-a-practice-item.md`
- **Deal with a due review** (`clear-a-due-review`) — Handle material that is due to come back, without ever faking that it was practised.
  touchpoints: `src/pages/Today.tsx`, `src/store/useStore.ts`, `src/domain/scheduling.ts`, `src/domain/selectors.ts` · canonical: `.prismatica/flows/clear-a-due-review.md`
- **Install the app and keep it current** (`install-the-app-and-keep-it-current`) — Run the app installed on each device, practise with no network at all, and take new versions without ever reinstalling.
  touchpoints: `src/components/Layout.tsx`, `src/pages/Settings.tsx`, `vite.config.ts` · canonical: `.prismatica/flows/install-the-app-and-keep-it-current.md`
- **Log a class and its follow-up work** (`log-a-class`) — Record a lesson, write up what was said after rewatching it, and turn it into concrete work before the next one
  touchpoints: `src/pages/Lessons.tsx`, `src/components/Attachments.tsx`, `src/domain/setarClasses.ts`, `src/components/ArchiveRefresh.tsx`, `src/components/LessonReconcile.tsx`, `src/domain/recordings.ts`, `src/domain/sourceReconcile.ts`, `src/domain/lessonReconcile.ts`, `src/domain/files.ts`, `src/domain/selectors.ts`, `src/store/useStore.ts` · canonical: `.prismatica/flows/log-a-class.md`
- **Point this device at the NAS** (`point-this-device-at-the-nas`) — Give this device the address that turns a class recording or score link into a file it can actually open — without any of those files entering the app.
  touchpoints: `src/pages/Settings.tsx`, `src/pages/Lessons.tsx`, `src/domain/recordings.ts`, `src/store/backup.ts` · canonical: `.prismatica/flows/point-this-device-at-the-nas.md`
- **Practise what the app suggests** (`practise-todays-recommendation`) — Practise the one thing the app suggests next and leave an honest record of how it went
  touchpoints: `src/pages/Today.tsx`, `src/pages/StartBlock.tsx`, `src/pages/ActiveBlock.tsx`, `src/pages/CloseBlock.tsx`, `src/store/useStore.ts`, `src/domain/recommend.ts`, `src/domain/scoring.ts`, `src/domain/scheduling.ts`, `src/domain/blocks.ts`, `src/domain/practiceSignal.ts`, `src/components/useScreenAwake.ts`, `src/components/screenAwake.ts`, `src/domain/practiceSessionModel.ts`, `src/components/ItemNotes.tsx`, `src/store/notesDrafts.ts`, `src/components/practiceCue.ts`, `src/components/metronome.ts`, `src/components/TeacherQuestionCapture.tsx` · canonical: `.prismatica/flows/practise-todays-recommendation.md`
- **Take questions and a summary to class** (`prepare-for-the-next-class`) — Arrive at the lesson with the questions that came up while practising, and a short honest account of the period.
  touchpoints: `src/pages/TeacherReport.tsx`, `src/components/ClassQuestions.tsx`, `src/domain/questions.ts`, `src/domain/report.ts`, `src/pages/Lessons.tsx`, `src/pages/CloseBlock.tsx`, `src/components/TeacherQuestionCapture.tsx`, `src/pages/ActiveBlock.tsx`, `src/pages/RoutineRunner.tsx`, `src/domain/lessonAgenda.ts` · canonical: `.prismatica/flows/prepare-for-the-next-class.md`
- **Run a time-budgeted session** (`run-a-session-plan`) — Turn the minutes actually available into an ordered session, then practise it block by block.
  touchpoints: `src/pages/SessionPlan.tsx`, `src/pages/Today.tsx`, `src/pages/ActiveBlock.tsx`, `src/domain/plan.ts`, `src/domain/practiceSignal.ts`, `src/components/useScreenAwake.ts`, `src/components/screenAwake.ts`, `src/store/useStore.ts`, `src/domain/lessonAgenda.ts`, `src/components/ui.tsx`, `src/components/metronome.ts` · canonical: `.prismatica/flows/run-a-session-plan.md`
- **See how practice is actually going** (`see-practice-patterns`) — Get a calm, neutral read on the last week or month across everything you play.
  touchpoints: `src/pages/Insights.tsx`, `src/pages/Today.tsx`, `src/domain/insights.ts`, `src/domain/io.ts` · canonical: `.prismatica/flows/see-practice-patterns.md`
- **Keep the MacBook and iPhone in step** (`sync-devices-via-github`) — Practise on either device and have both hold the same data, without a server or an account.
  touchpoints: `src/store/syncEngine.ts`, `src/store/githubSync.ts`, `src/store/gitRemote.ts`, `src/domain/sync.ts`, `src/domain/canonical.ts`, `src/store/revision.ts`, `src/pages/Settings.tsx`, `src/App.tsx` · canonical: `.prismatica/flows/sync-devices-via-github.md`
- **Work through a pathway stage** (`work-a-pathway-stage`) — Follow a route you trust — see where you are, take the next suggestion into your own items once, and practise it
  touchpoints: `src/pages/PathwayDetail.tsx`, `src/pages/StageDetail.tsx`, `src/pages/RoutineRunner.tsx`, `src/domain/pathways.ts`, `src/domain/pathwaySeed.ts`, `src/domain/routines.ts`, `src/domain/practiceSignal.ts`, `src/components/useScreenAwake.ts`, `src/components/screenAwake.ts`, `src/store/useStore.ts`, `src/pages/Repertoire.tsx`, `src/components/metronome.ts`, `src/components/TeacherQuestionCapture.tsx` · canonical: `.prismatica/flows/work-a-pathway-stage.md`

## App rules

- **r-direction-aware-text** — Every free-text field is direction-aware so Farsi and English can be mixed anywhere, and built-in Persian data is authored in Farsi behind stable ascii identifiers.
- **r-explainable-scheduling** — Every recommendation and review date comes from deterministic, published formulas that carry a one-sentence reason, and the date shown before saving is exactly the date saved.
- **r-large-files-stay-on-nas** — Class videos and score PDFs are stored as references to the user's NAS and never enter local storage, sync or backups; in-app attachments are warned above 10 MB and refused above 40 MB.
- **r-local-first-offline** — All practice data lives in IndexedDB on the device and every core flow works offline — the app has no backend, account or paid service of its own.
- **r-no-gamification** — Progress is shown only as honest status, results and counts — never streaks, points, badges, XP or a fabricated mastery percentage.
- **r-no-silent-data-loss** — Data is never replaced silently: sync compares content hashes rather than timestamps, both-changed is an explicit choice, and the copy about to be replaced is archived first.
- **r-one-instrument-per-session** — Today is a session workspace scoped to one chosen instrument; the cross-instrument overview is a deliberate secondary choice and no other instrument's work appears inside a session.
- **r-practice-completes-reviews** — Only closing a practice block completes a review and advances spaced repetition; 'Not now' hides a review for the day without changing any schedule, and snooze moves the real date on both the review and the item.
- **r-pure-tested-domain** — Domain logic is free of React and side effects, takes an explicit `now`, and is unit-tested; only the store mutates app data.
- **r-quick-start** — Starting a practice block stays under 30 seconds and closing one under 60; a title is the only required field anywhere, and every other field has a smart default.
- **r-secrets-stay-on-device** — The GitHub token and the NAS base URL live only in this browser's local storage — never in exports, backups or synced data.


## The goal

Offer real updates between practice sessions and simplify Setar archive Refresh

## Stay in scope — you may ONLY change

- src/components/appUpdate.ts
- src/components/appUpdate.test.ts
- src/components/appUpdateWorker.ts
- src/components/Layout.tsx
- src/main.tsx
- src/App.tsx
- src/pages/Today.tsx
- src/pages/ActiveBlock.tsx
- src/pages/CloseBlock.tsx
- src/pages/RoutineRunner.tsx
- src/pages/SessionPlan.tsx
- src/components/closeDraft.ts
- src/sw.ts
- public/app-update-worker.js
- public/sw.js
- vite.config.ts
- scripts/app-version.mjs
- src/vite-env.d.ts
- src/components/ArchiveRefresh.tsx
- src/domain/recordings.ts
- src/domain/recordings.test.ts
- src/store/useStore.ts
- src/store/archiveIndex.test.ts
- src/components/direction.test.ts
- tests/app-update.browser.test.ts
- tests/app-update-practice.browser.test.ts
- tests/app-version.test.ts
- tests/setarArchive.browser.test.ts
- tests/setar-review-ui.browser.test.ts
- tests/setar-lifecycle.browser.test.ts
- tests/setar-practice.browser.test.ts
- tests/setar-practice-inbound.browser.test.ts
- tests/practiceBrowser.ts
- docs/setar-archive.md
- README.md
- tests/fixtures/setar-review-ui.json
- src/components/ItemNotes.tsx

Never touch:

- src/store/idb.ts
- src/store/backup.ts
- src/store/syncEngine.ts
- src/store/githubSync.ts
- src/domain/sourceReconcile.ts
- src/domain/scheduling.ts
- src/domain/scoring.ts
- .github/workflows/**
- Keep the app origin, scope, start URL and offline precache compatible with the shipped install. Preserve practice, schedules, attachments, device settings and credentials, plus existing storage, sync, backup and stale-writer protections.
- Archive Refresh reads the published index. Reconciliation, stale-premise refusal, unanswered choices, standing differences, Restore, field ownership and durable write/retry keep their present semantics. Musical declarations stay with the Mac operator.
- Scope paths give implementation latitude. In useStore.ts only expose existing practice/preview or failed-save facts read-only if necessary. No change to persistence, write authority, save/retry semantics, schema, NAS operator/publisher or credential handling. If inspection demonstrates such a change is needed, report the specific dependency for re-framing.
- Defer a Settings redesign, archive maintenance dashboard, telemetry, forced updates, cache resets, reinstall procedures and unrelated performance or dependency work. Reuse the existing tests of settled behaviour. The configured Check runs as normal.

## Before dependent work

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Definition of done

- **ac-1** — Release identity. Use the production host in both engines: controlled V2 → worker with the same app payload → genuinely different release. Keep the first transition quiet across reload, reopen and repeated checks, then discover the genuine change. Also exercise first/uncontrolled launch, unknown or failed identity (including offline/non-OK), candidate supersession, and late results in the cheapest suitable harness. Unknown is retryable. Include a genuine asset-only change as a positive control if the proposed identity could miss it. Check what code the page can actually run, independently of the detector. → proven by `a replacement worker for the running release stays quiet and the next real release is offered`
- **ac-2** — Tap ownership. Extend the existing controller test with a waiting worker becoming redundant after a tap, followed by an unrelated controller change, then a fresh authorised tap. The expired attempt produces zero navigations, the fresh one at most one. A stale response, a double tap, an offline identity check or another window cannot leave a latent reload or make a valid retry impossible. → proven by `the update offer follows the live registration and only the tapping window reloads`
- **ac-3** — Real upgrade and compatibility. Reuse the production two-window journey for the shipped worker contract → new release, actual activation, one navigation in the tapping window, quiet foreground/reconnect, offline reopen and a genuinely removed route. A runtime error or simple network failure on the current release must still surface as itself. Cover a pre-fix page/worker transition without teaching the old worker the new protocol. Keep existing cold-start refusal and regular route-error evidence. A known synthetic record, its review date and device setting survive; verify attachment bytes on the supported Chromium route and retain state-only WebKit coverage. → proven by `a published update installs on the first reload in both engines without loops or surprise reloads`
- **ac-4** — Practice owns the window. Through normal screens, offer a real update during an ordinary or plan block, a routine, paused/away practice and an unsaved close. Type an observation, go Back from Close, return and save it. Hold and fail a completion acknowledgement, then retry. Include the plan between blocks and the routine completion screen, where the running object may already be cleared. While practice, its recoverable draft or an unresolved completion needs the window, routine update UI does not intrude and a delayed prior tap cannot navigate it away. At the safe break the genuine offer is reachable. Prove the expected minutes, text, row count and review decision after reload using a seeded case. Reuse existing session proofs rather than re-testing the scheduling algorithm. → proven by `unfinished practice and pending completion survive an update arriving in the same window`
- **ac-5** — Build provenance. Extend the existing stamp test with independently named co-located src tests, root tests and governance-only commits, plus a real shipped module or asset. The test and record commits hold the stamp steady and the shipped change advances it in a full checkout. Commit 21c420b is a real test-only example. Keep the existing byte-identical build checks and supported explicit override/shallow-checkout behaviour. → proven by `the build stamp names the last commit that changed what ships`
- **ac-6** — Archive result. On a current, durably saved graph with ordinary diagnostics, Refresh gives one result, identifies each relevant class and gives a shared Mac instruction once, and requires no Apply/Already current/Cancel decision. Keep technical and previously hidden details available. Label fetched/accepted facts truthfully, including idle and done states. A new published change, an unanswered question or a deliberately selected standing field still leads to the appropriate preview and explicit Apply. Extend the existing synthetic phone/desktop journey and update its sibling selectors only where the UI genuinely changed. Assert record/revision stability on a no-op, then the exact chosen change after Apply. → proven by `setar archive journey works on phone and desktop in Chromium and WebKit`
- **ac-7** — Archive failure is a different result from an up-to-date archive. Drive the existing failed-save condition through the user-facing Refresh route, leave and return, then use a clear retry action. The unchanged hash must not claim success while only memory holds the change. Prove the old durable copy before retry and one correct change after acknowledgement and reload. Preserve cancellation, partial answers and the existing store refusal/rollback tests. → proven by `archive Refresh keeps a failed local save retryable when the published index is unchanged`

## Docs to update as part of this change

- docs/setar-archive.md

## Recommended skills (quality only — never gates)

- **ui-work** — visual / front-end work — layout, styling, interaction — _(use your agent’s equivalent)_
- **build** — implementing the change against the contract — _(use your agent’s equivalent)_

## Current progress

Last checks passed (2026-12-09T00:03:24.507Z). Rework loops so far: 1.

## Before you finish

Run `prismatica flow report --auto`. It records the flows your diff provably
touched, and then prints the exact command for every flow it will not decide
for you — a merely possible hit, or a flow nothing maps to files. Answer those
yourself: `--auto` never claims a test passed and never claims behaviour is
unchanged, because no file list can establish either.

File it BEFORE `check` and commit it WITH your work — a report sitting
uncommitted proves nothing, and `check` refuses an uncommitted proof input.

## How your work will be judged

Deterministic checks run on every push and at the merge gate: the diff must stay
inside the allowed files, every acceptance check must trace to a passing test,
docs must be updated, a sealed review must match your exact diff. Nothing merges until they all pass. Default is "not ready".

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.

