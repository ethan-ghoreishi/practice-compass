---
id: back-up-and-restore
proposalType: update
reason: Files and data now install in ONE transaction after the last check,
  memory only after commit; bytes that contradict their record's size are not
  that file, and an incomplete copy says so (lane bd19, ac-12).
proposedBy: agent
createdAt: 2026-11-29T09:55:04.670Z
status: works
presentation:
  title: Back up and restore everything
  journey: Your data
  order: 12
truth:
  goal: Keep an independent copy of all practice data and files, and put it back
    on any device.
  startsWhen: In Settings → Data & backup the musician taps 'Export backup'.
  needs: []
  steps:
    - actor: The musician
      action: Taps 'Export backup'.
      shows: A single downloaded file named for this device and today's date, and
        'Backup exported (data + files)'.
      changes: One JSON file holding the whole database plus every attachment, stamped
        with the device name and the latest change; the export time is
        remembered locally.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:44:36.538Z
        commit: 56755a11b1e9a30d9e427d5a0a924025a6737d84
    - actor: The musician
      action: Saves it wherever they keep backups — NAS, iCloud, anywhere.
      shows: Settings shows the last export from this device and the latest change
        made here.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:44:36.538Z
        commit: 56755a11b1e9a30d9e427d5a0a924025a6737d84
    - actor: The musician
      action: Taps 'Import backup' on any device and picks a file.
      shows: A confirmation naming the device the backup came from — and an explicit
        warning if the backup is older than what is on this device.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:44:36.538Z
        commit: 56755a11b1e9a30d9e427d5a0a924025a6737d84
    - actor: Practice Compass
      action: Decodes every attachment before touching anything.
      shows: A corrupt file, or one whose bytes contradict its record's size,
        aborts the whole import with a clear message and nothing changed.
      changes: Only once everything decodes, and practice and edits are checked again,
        are the files AND the data installed together in one transaction — the
        app changes only after it commits, so attachment records can never end
        up pointing at missing or different files, and a refused or interrupted
        install changes nothing.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-29T09:55:04.466Z
        note: Restated by the builder of lane 20261129-…-bd19 from the code it changed;
          only this step differs.
    - actor: Practice Compass
      action: Leaves existing files alone when the file has no attachments section at
        all.
      changes: A state-only export is never mistaken for 'zero attachments' and never
        wipes the device's files.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-01T19:44:36.538Z
        commit: 56755a11b1e9a30d9e427d5a0a924025a6737d84
  endsWith: There is an independent full copy of everything, and restoring it is a
    single, clearly-confirmed step.
  variations:
    - name: Older backup
      differs: Importing a backup older than the local data requires confirming a
        spelled-out warning that shows both dates.
      status: works
    - name: Legacy backups
      differs: Older exports import unchanged; legacy attachment records are
        normalised to the current shape on the way in.
      status: works
    - name: Start over
      differs: "'Reset demo data' and 'Clear all data' both replace everything and
        both ask first."
      status: works
    - name: Incomplete copy
      differs: When a file the data describes has no matching contents on this
        device, the export still downloads but says INCOMPLETE and names it; a
        copy archived before sync that lacks a file is kept but never offered
        as restorable.
      status: works
  rules:
    - The NAS backup is the user's own independent copy — sync history is never
      treated as the only backup.
    - Nothing is replaced without an explicit confirmation.
    - Large videos never enter a backup.
  involves:
    - The musician
    - The NAS or other storage
mechanics:
  touchpoints:
    - src/store/backup.ts
    - src/store/idb.ts
    - src/domain/io.ts
    - src/pages/Settings.tsx
    - src/store/useStore.ts
  routes:
    - /settings
  components:
    - Settings
  entities:
    - PracticeDB
    - AttachmentMeta
  tests:
    - file: src/domain/io.test.ts
      steps:
        - 4
---

# Proposed update: Back up and restore everything

_Proposed by agent · Works now_

**Reason:** Files and data now install in ONE transaction after the last check, memory only after commit; bytes that contradict their record's size are not that file, and an incomplete copy says so (lane bd19, ac-12).

## Goal

Keep an independent copy of all practice data and files, and put it back on any device.

## Starts when

In Settings → Data & backup the musician taps 'Export backup'.

## Needs first

_nothing extra required_

## Steps

1. **The musician** Taps 'Export backup'.
   - Shows: A single downloaded file named for this device and today's date, and 'Backup exported (data + files)'.
   - Changes: One JSON file holding the whole database plus every attachment, stamped with the device name and the latest change; the export time is remembered locally.

2. **The musician** Saves it wherever they keep backups — NAS, iCloud, anywhere.
   - Shows: Settings shows the last export from this device and the latest change made here.

3. **The musician** Taps 'Import backup' on any device and picks a file.
   - Shows: A confirmation naming the device the backup came from — and an explicit warning if the backup is older than what is on this device.

4. **Practice Compass** Decodes every attachment before touching anything.
   - Shows: A corrupt file, or one whose bytes contradict its record's size, aborts the whole import with a clear message and nothing changed.
   - Changes: Only once everything decodes, and practice and edits are checked again, are the files AND the data installed together in one transaction — the app changes only after it commits, so attachment records can never end up pointing at missing or different files, and a refused or interrupted install changes nothing.

5. **Practice Compass** Leaves existing files alone when the file has no attachments section at all.
   - Changes: A state-only export is never mistaken for 'zero attachments' and never wipes the device's files.

## Ends with

There is an independent full copy of everything, and restoring it is a single, clearly-confirmed step.

## Variations

- **Older backup** — Importing a backup older than the local data requires confirming a spelled-out warning that shows both dates. _(Works now)_
- **Legacy backups** — Older exports import unchanged; legacy attachment records are normalised to the current shape on the way in. _(Works now)_
- **Start over** — 'Reset demo data' and 'Clear all data' both replace everything and both ask first. _(Works now)_
- **Incomplete copy** — When a file the data describes has no matching contents on this device, the export still downloads but says INCOMPLETE and names it; a copy archived before sync that lacks a file is kept but never offered as restorable. _(Works now)_

## Rules

- The NAS backup is the user's own independent copy — sync history is never treated as the only backup.
- Nothing is replaced without an explicit confirmation.
- Large videos never enter a backup.

## Involves

- The musician
- The NAS or other storage

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities, mechanics.tests

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=dca285448dedaba5 truth.goal=9382f11b43be44a8 truth.startsWhen=41a91d999dad3df6 truth.needs=4f53cda18c2baa0c truth.steps=46e7d9118670f4b2 truth.endsWith=f1b4d42ab085e3a9 truth.variations=ab2b4887d2ce1e7b truth.rules=2eae5c3da8db4997 truth.involves=c5838c3da3c635ad mechanics.touchpoints=4a64c198c9034cf7 mechanics.routes=e83df46ca29f5a8f mechanics.components=736508c4f46ba788 mechanics.entities=5e05cf4dbb658427 mechanics.tests=a5f9c4733551aed2 -->
