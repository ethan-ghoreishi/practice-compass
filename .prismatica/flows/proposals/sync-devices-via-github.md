---
id: sync-devices-via-github
proposalType: update
reason: The restore offer depends on the actual saved state and matching file
  bytes. A changed comparison requires another decision.
proposedBy: agent
createdAt: 2026-11-30T05:28:19.500Z
status: works
presentation:
  title: Keep the MacBook and iPhone in step
  journey: Your data
  order: 11
truth:
  goal: Practise on either device and have both hold the same data, without a
    server or an account.
  startsWhen: In Settings → Sync the musician enters a private GitHub repo they
    own and a fine-grained token, and taps 'Connect & sync'.
  needs:
    - A private GitHub repo dedicated to this app's data
    - A fine-grained token with Contents read/write on that repo
  steps:
    - actor: The musician
      action: Enters owner/name and a token scoped to that one repo with Contents
        read/write.
      shows: The connection state, with the token kept in this browser only — never in
        backups or synced data.
      changes: The configuration is written to this device's local storage.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:48:18.109Z
        commit: a8bbae210e29b6c4faa043e03b7d3831805b6566
    - actor: Practice Compass
      action: Builds a whole snapshot of the device's data and files, hashes it, and
        compares it three ways against the repo and the last synced hash.
      shows: "Plain status: in sync, pushed, pulled, or a conflict — with the device
        name, last sync time and short content hash."
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:48:18.109Z
        commit: a8bbae210e29b6c4faa043e03b7d3831805b6566
    - actor: Practice Compass
      action: Publishes the snapshot atomically when this device is ahead — blobs,
        then tree, then commit, then a fast-forward-only reference update.
      shows: A brand-new empty repo is bootstrapped first; a failed bootstrap says so
        and leaves no partial snapshot.
      changes: One commit holds the manifest, the state and the attachments; a race is
        reported as a conflict rather than overwriting anyone.
      assumes:
        - The device is online and the token is valid for that repo
      evidence:
        method: manual
        at: 2026-11-01T19:48:18.109Z
        commit: a8bbae210e29b6c4faa043e03b7d3831805b6566
    - actor: Practice Compass
      action: Archives the current copy on this device before applying an incoming
        snapshot.
      shows: Settings offers Restore it when the archived records and files can be
        restored together. An incomplete copy identifies its problem.
      changes: Local data is replaced only after everything has been fetched and
        validated.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-30T05:28:19.304Z
        note: The restore offer depends on the actual saved state and matching file
          bytes. A changed comparison requires another decision.
    - actor: The musician
      action: Chooses a side when both copies changed.
      shows: A two-button choice; which side is newer is shown only as a hint, never
        applied automatically. A choice applies to the copies shown. If either
        copy or their agreed base moves, compare again.
      changes: Keeping this device pushes with the GitHub copy as the parent commit,
        so it stays in history; taking the GitHub copy archives this device's
        copy both in the app and on an archive branch first.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-30T05:28:19.304Z
        note: The restore offer depends on the actual saved state and matching file
          bytes. A changed comparison requires another decision.
    - actor: Practice Compass
      action: Syncs again on its own when the app opens, 30 quiet seconds after
        changes, and when the device comes back online.
      shows: Unconfigured or offline, every trigger is simply a no-op.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:48:18.109Z
        commit: a8bbae210e29b6c4faa043e03b7d3831805b6566
  endsWith: Both devices hold the same practice data, every replacement was
    explicit, and no copy was ever destroyed.
  variations:
    - name: Restore the archived copy
      differs: Settings offers to restore a complete saved copy. An incomplete archive
        describes the problem and keeps the current copy.
      status: works
    - name: Legacy remote
      differs: An older state.json + files/ remote still pulls losslessly; the next
        push migrates the format, keeping the old snapshot in git history.
      status: works
    - name: Sync off
      differs: Without sync the app is fully usable offline and data moves by manual
        export and import.
      status: works
  rules:
    - Decisions compare content hashes, never timestamps — newest never silently
      wins.
    - Both copies are preserved before anything is replaced.
    - The token lives only in this browser's local storage.
    - No backend, no auth server, no paid service.
  involves:
    - The musician
    - The user's own GitHub repo
    - Two devices
mechanics:
  touchpoints:
    - src/store/syncEngine.ts
    - src/store/githubSync.ts
    - src/store/gitRemote.ts
    - src/domain/sync.ts
    - src/domain/canonical.ts
    - src/store/revision.ts
    - src/pages/Settings.tsx
    - src/App.tsx
  routes:
    - /settings
  components:
    - Settings
    - App
  entities:
    - PracticeDB
    - AttachmentMeta
    - SyncConfig
  tests:
    - file: src/domain/sync.test.ts
      steps:
        - 2
        - 5
    - file: src/store/syncEngine.test.ts
      steps:
        - 3
        - 4
        - 5
    - file: src/store/revision.test.ts
      steps:
        - 2
---

# Proposed update: Keep the MacBook and iPhone in step

_Proposed by agent · Works now_

**Reason:** The restore offer depends on the actual saved state and matching file bytes. A changed comparison requires another decision.

## Goal

Practise on either device and have both hold the same data, without a server or an account.

## Starts when

In Settings → Sync the musician enters a private GitHub repo they own and a fine-grained token, and taps 'Connect & sync'.

## Needs first

- A private GitHub repo dedicated to this app's data
- A fine-grained token with Contents read/write on that repo

## Steps

1. **The musician** Enters owner/name and a token scoped to that one repo with Contents read/write.
   - Shows: The connection state, with the token kept in this browser only — never in backups or synced data.
   - Changes: The configuration is written to this device's local storage.

2. **Practice Compass** Builds a whole snapshot of the device's data and files, hashes it, and compares it three ways against the repo and the last synced hash.
   - Shows: Plain status: in sync, pushed, pulled, or a conflict — with the device name, last sync time and short content hash.

3. **Practice Compass** Publishes the snapshot atomically when this device is ahead — blobs, then tree, then commit, then a fast-forward-only reference update.
   - Shows: A brand-new empty repo is bootstrapped first; a failed bootstrap says so and leaves no partial snapshot.
   - Changes: One commit holds the manifest, the state and the attachments; a race is reported as a conflict rather than overwriting anyone.
   - Only if: The device is online and the token is valid for that repo

4. **Practice Compass** Archives the current copy on this device before applying an incoming snapshot.
   - Shows: Settings offers Restore it when the archived records and files can be restored together. An incomplete copy identifies its problem.
   - Changes: Local data is replaced only after everything has been fetched and validated.

5. **The musician** Chooses a side when both copies changed.
   - Shows: A two-button choice; which side is newer is shown only as a hint, never applied automatically. A choice applies to the copies shown. If either copy or their agreed base moves, compare again.
   - Changes: Keeping this device pushes with the GitHub copy as the parent commit, so it stays in history; taking the GitHub copy archives this device's copy both in the app and on an archive branch first.

6. **Practice Compass** Syncs again on its own when the app opens, 30 quiet seconds after changes, and when the device comes back online.
   - Shows: Unconfigured or offline, every trigger is simply a no-op.

## Ends with

Both devices hold the same practice data, every replacement was explicit, and no copy was ever destroyed.

## Variations

- **Restore the archived copy** — Settings offers to restore a complete saved copy. An incomplete archive describes the problem and keeps the current copy. _(Works now)_
- **Legacy remote** — An older state.json + files/ remote still pulls losslessly; the next push migrates the format, keeping the old snapshot in git history. _(Works now)_
- **Sync off** — Without sync the app is fully usable offline and data moves by manual export and import. _(Works now)_

## Rules

- Decisions compare content hashes, never timestamps — newest never silently wins.
- Both copies are preserved before anything is replaced.
- The token lives only in this browser's local storage.
- No backend, no auth server, no paid service.

## Involves

- The musician
- The user's own GitHub repo
- Two devices

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities, mechanics.tests

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=fb0439ffc119277f truth.goal=914ba30cf612d07b truth.startsWhen=576f1834652a51a6 truth.needs=b785ff821222659c truth.steps=6390bcdf82d09d75 truth.endsWith=7bb936626c2dced8 truth.variations=f3b1e7933051ece8 truth.rules=2b984b1b98644fa4 truth.involves=44738b27d4c54248 mechanics.touchpoints=d771853ab96dc685 mechanics.routes=e83df46ca29f5a8f mechanics.components=7134855a28db74d2 mechanics.entities=a6f1d2c6c31f5b0c mechanics.tests=ba997f9d0ad70419 -->
