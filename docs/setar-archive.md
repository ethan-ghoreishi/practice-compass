# The Setar archive: scanner, index and refresh

How the normalised Setar class archive becomes historical lessons, canonical
repertoire items and useful practice material — and exactly how the unattended
part of it is installed, run and rolled back.

The scanner, the publisher and the app never write to the archive. The one
writer is the guided maintenance route (§7), and only on an owner-confirmed
preview.

---

## 1. The shape of it

```
NAS (read-only)                     GitHub (private data repo)        App
┌────────────────────────┐          ┌───────────────────────┐        ┌──────────────┐
│ setar-classes/         │  scan    │ branch: source-index  │  GET   │ Refresh      │
│   session-N-DD-MM-YYYY │ ───────▶ │   setar/index.json    │ ─────▶ │ Setar archive│
│   PIECES.csv           │ publish  └───────────────────────┘        └──────────────┘
│   RENAME-LOG.csv       │                     ▲                            │
└────────────────────────┘                     │                            ▼
         ▲                            branch: main (app data)     one validated
         │ media, opened directly              UNTOUCHED           store mutation
         └──────────────────────────────────────────────────────────────┘
```

Three separations do the work:

- **The app never parses a filename.** The grammar lives once, in the scanner.
- **The index is on its OWN branch.** The app's sync writes `main`'s whole tree
  with no `base_tree`, so a sidecar next to `state.json` would disappear on the
  next sync. `source-index` is outside that, and outside `archive/…` recovery
  branches too.
- **Media never travels.** Only paths do. Each device resolves them through its
  own base URL, so changing the transport rewrites no stored record.

---

## 2. The scanner

`scripts/scan-setar-classes.mjs` — Node stdlib only, no dependencies, read-only
over the archive.

```sh
node scripts/scan-setar-classes.mjs --root /volume1/media/setar-classes --out /volume1/practice-compass-index/setar-index.json
node scripts/scan-setar-classes.mjs --root <archive>            # to stdout
```

It reads `PIECES.csv` (the canonical registry) with a real quoting-aware CSV
parser, walks the `session-N-DD-MM-YYYY` folders, applies the filename grammar
from the archive's own `CRAWLER-BRIEF.md`, and emits a **clock-free** JSON index
with a `contentHash` over its semantic body. The same archive always produces
byte-identical output: no mtimes, no directory-order luck, no `generatedAt`.

What it refuses outright (and produces no index for): a malformed or ambiguous
registry, a duplicate canonical key, two folders claiming one session number, an
unsafe path, more than 5000 files, **any input that changed during the scan** —
the registry, the rename log or the media inventory, all three read twice and
compared, sizes included, so a file still being copied is caught too. That is a
CONSISTENCY check, not atomicity: a perturbation that is stable across both
readings agrees with itself, and from here is indistinguishable from the archive
genuinely being in that state. What it removes is the transient — which is what a
copy in flight looks like, and what would otherwise publish an index missing a
file that is still there.

A READ FAILURE IS NOT AN OBSERVATION. `PIECES.csv` is required, so anything that
stops it being read — missing, unreadable, a directory where a file should be —
refuses the scan. `RENAME-LOG.csv` is optional, and "absent" means ENOENT and
nothing else: it travels in the compared reading as `{present:false}`, never as
empty text, because `catch { text = '' }` made a permission change or an I/O
error agree with itself across both readings and publish an index with no
renames at all. A present but EMPTY log is refused like an empty registry — a
zero-byte file is what a copy in flight looks like.

Each file's `mtimeMs` is part of the compared reading and is never read by the
index builder, so a file edited IN PLACE at the same byte length fails the scan
while altered mtimes still produce a byte-identical index.

What it reports and skips: a file with no known role, an unknown piece, an
unsupported extension, a class recording claiming a piece, an unnamed demo in a
session whose roster and filenames disagree, a symbolic link (never followed —
but never silently dropped either, since two readings agree about a file neither
of them looked at), a session-named entry that is not a real directory, and
every rename row whose destination this log does not determine. That is ONE
rule, not two: a replacement name is published only where the log names it
UNIQUELY and TERMINALLY. A loop names no file; a path the log gives TWO
destinations names no file either; and a chain walking into either of those
cannot say where it ended. Every such row is dropped with a diagnostic rather
than published — the fork case used to publish its FIRST destination and
diagnose the second as "not applied", which handed the app an identity this log
cannot support. An ordinary chain beside a loop or a fork still publishes.
Dotfiles, `@eaDir` and out-of-scope root folders stay silent: they are not
archive content.

**A roster is trusted only where EVERY named file agrees with it.** Each piece a
filename names — registered or not, of a supported type or not — counts against
the registry's roster for that session BEFORE any file is dropped. The check used
to see only the files that survived the registry and type filters, so Session 40's
two unregistered scores vanished first and the unnamed demonstration beside them
would have spread over whatever the registry listed. An unnamed demonstration in a
session whose roster is empty, or disagrees with its filenames, stays with the
lesson, and the diagnostic says which of the two it is. Nothing is ever inferred
from a filename to fill a roster.

**`PIECES.csv`'s optional `source` column travels as `studySource`** — verbatim,
and only when the column exists, so an older registry publishes a byte-identical
index. The app reads it as declared provenance (schema v16), never as a kind, a
stage or an identity. Index format stays `version: 1`: the field is additive, and a
pre-v16 app ignores it (its digest covers the raw file, so the index still
verifies).

**Every diagnostic carries a `code`** (`DIAGNOSTIC_CODES` in the scanner):
`no-role`, `unsupported-type`, `class-names-piece`, `not-session-folder`,
`outside-session` (naming), `unregistered` (identity), `roster`,
`demo-unattributed` (roster), `rename-log`, `symlink`, `not-file`,
`not-directory`. Additive: the index stays `version: 1`, an older app ignores
the field and its digest still verifies. Refresh groups attention by CLASS (the
published folder), one line per class naming each kind of decision it holds
(`diagnosticAction`) and the one way to answer them, and keeps the archive's
own sentence and path in the details. Supported files
are exactly `.mp4`, `.pdf`, `.jpg` (any case): the real inventory on
2026-10-30 held 235 `.mp4`, 28 `.pdf` and 4 `.jpg` in session folders and
nothing else; anything else is surfaced, never dropped silently.

### `--attention`: what needs the owner, and the smallest safe step

```sh
node scripts/scan-setar-classes.mjs --root <archive> --attention
```

The SAME two-read observation and the same grammar as the index, printed as a
report to stdout. It writes nothing anywhere and refuses `--out`. Every path in it
is archive-relative. It lists:

1. **Pieces named by files but missing from PIECES.csv**: each key, the sessions
   and roles it was seen in, why it is excluded, and an UNCONFIRMED draft row built
   against the registry's ACTUAL header (any order, any extra columns; a header cell
   holding a comma or a quote is printed quoted, as the file writes it). The draft
   carries the identity and nothing else; no form, dastgāh, composer, source or
   session is read off a filename.
2. **Unnamed demonstrations kept with their lesson**, saying whether the roster is
   empty or inconsistent, and what would attribute them.
3. **Registered pieces named in a class their row does not list**: the existing
   row with ONE cell amended — every other cell, its quoting and its extra columns
   exactly as written. A named file needs no such entry; this is only for a class
   that taught it.
4. **Rename-log names that are not on disk**, per folder, beside the files there
   that no log row names, with an `old_path,new_path` template. Nothing pairs them:
   which became which is the owner's to say.
5. Everything else the index already diagnoses.

It also names the content hash an ordinary scan would publish, so a stale
publication is told apart from a declaration problem.

The output is written **outside the archive** via a temp file + rename, and the
scanner refuses an `--out` path inside `--root`.

### Corpus baseline

Verified directly against the real archive on 2026‑09‑17:

| | |
|---|---|
| sessions | 39 |
| files in session folders | 258 |
| parseable | 257 |
| known exception | 1 (`session-16-26-11-2024/video-2024-10-29-15-32-35.mp4`) |
| canonical pieces | 94 |
| personal recordings (`تمرین-من`) | 125 |
| useful resources | 132 (45 class · 57 demo clips · 24 notation · 6 corrections) |
| logical demonstrations | 37 |
| rename-log rows | 257 |

Source hashes (sha256), so a changed input is visible rather than assumed:

```
PIECES.csv        1f68366e32f0f5ddc8b8db0c1027893b724e16d496f0dca0502fa0a0cd133524
RENAME-PLAN.csv   795faf11c1538e69905e245e9c45d0b13ebcd3469a1b18a2db097786e576b39c
RENAME-LOG.csv    0c276d5e50fc93904ecfb76c71b1c78dca1cda2610f1569f28c9828013278373
CRAWLER-BRIEF.md  ee76dbc17351fdcc33662b7c467652f5b90728005ef48071bdb35bcf8843a9bc
sorted path inventory (LF-joined, trailing newline)
                  0286b07549ad55b0f84166dc2c7b8c2d5949f96a282f03ebaa5837ebf5b22ae7
```

These are evidence of one corpus, not a limit: sessions 40+ need no code change.

### Post-recovery observation (2026‑10‑01)

Beside the baseline above, not replacing it: a fresh read-only scan after the owner's manual
recovery from the 2026‑09‑30 deletion (planning measurements, `25d6767`).

| | |
|---|---|
| sessions with files | 39 |
| canonical pieces | 104 |
| useful resources | 133 |
| rename-log rows published | 270 |
| diagnostics | 0 |
| contentHash | `5f303d4db445…` |

Owner follow-ups, recorded and decided by nothing in the repository:

- `session-40-29-09-2026` exists and is **empty** on both sides of the Drive pairing.
- Six fixture-era resource names, in sessions 23, 28 and 38, resolve through no logged
  rename. Fuller names sit beside them on disk, so they look like unlogged manual renames
  rather than losses.
- `setar-classes/undo-rename.sh` is an executable `mv` script inside the served, synced
  archive. Run, it would rename about 180 media files. No tool runs, moves or deletes it.

---

## 3. The publisher

`scripts/publish-setar-index.mjs` writes **one file on one branch**:
`source-index` / `setar/index.json`. Both are fixed in the code, and every other
target is refused before a request is made.

- **Unchanged content makes no commit.** The index is clock-free, so identical
  bytes mean an identical archive.
- The branch ref advances **non-force** from the commit that was read, with
  `expected_head_sha`, so a racing publisher loses the update rather than
  overwriting it; the retry re-reads before deciding anything.
- An interruption before the ref advances means THIS attempt moved nothing — a
  blob and a commit nothing points at are invisible. Such a failure exits 4. It
  proves nothing about the branch: an earlier or scheduled write whose answer
  was lost may still land, so what the branch holds stays unconfirmed until it
  is observed (`retry`). A failure of the ref write itself (a lost response, a
  5xx) may have landed: exit 1, said as unknown, and a rerun makes no commit if
  it did.
- Error messages are built from the HTTP status and the endpoint name only.
  **No token, no repository URL and no archive path ever reaches a log.**

### The credential

A GitHub token scoped to **this one private repository**, with **Contents:
write** and **Metadata: read**, and no workflow or admin permission.

> GitHub does not issue branch-scoped tokens. The branch and path restriction is
> a property of *this code* (and, optionally, of repository rules). It must not
> be described as credential isolation.

It lives in the NAS runtime's own protected configuration file and nowhere
else — never in the archive, the app, a backup, sync, a commit or a log line.
The app's own GitHub connection (Settings → Sync) is a *different* credential and
is used here for **GETs only**.

---

## 4. Installing the unattended job on the NAS

The production host is the Synology NAS, not the Mac. The Mac can run the same
two scripts by hand; that is the development fallback, not the deployment.

1. **Runtime.** Install a supported Node runtime (Package Center → Node.js).
   Record the actual binary path — `which node` under the task's own shell — and
   set `PC_NODE` in `config.env` (on the production NAS `/usr/local/bin/node`): DSM's
   task has it on `PATH`, but `sudo`'s secure path does not, and `PC_MAINT_PUBLISH` runs the job through `sudo`.
2. **Directories.** Create a runtime/output directory *outside* the archive,
   e.g. `/volume1/practice-compass-index/`, owned by a non-admin service user.
   Copy `scripts/scan-setar-classes.mjs`, `scripts/publish-setar-index.mjs` and
   `scripts/run-setar-index.sh` into it, and since 2026‑10‑30
   `scripts/setar-archive-maintenance.mjs` beside them (§7). **When any of them changes, copy
   all four again** — exactly these four files, nothing else. The NAS keeps running its old copies
   until then. Since 2026‑10‑01 the runner creates no directory (a missing
   `PC_INDEX_WORKDIR` fails before anything runs), the scanner refuses an output it did not
   write or one that real paths place inside the archive, and both Node scripts detect a
   direct run by real path, so DSM's symlinked `/var/services/…` paths still run them.
3. **Permissions.** Give that user **read-only** access to the archive share and
   read/write to the runtime directory only.
4. **Configuration.** Create `config.env` in the runtime directory, `chmod 600`:

   ```sh
   PC_ARCHIVE_ROOT=/volume1/<share>/setar-classes   # the REAL mount, not /Volumes/…
   PC_INDEX_REPO=<owner>/practice-compass-data
   PC_INDEX_TOKEN=<the publisher token>
   ```

   The real internal mount path is discovered during installation. **Do not
   assume the Mac's `/Volumes/...` path exists on DSM.**
5. **Schedule.** DSM → Control Panel → Task Scheduler → Create → Scheduled Task
   → User-defined script. Run as the service user, every **15 minutes ALL DAY**
   (first run 00:00, last run 23:45 — check the generated schedule's next trigger;
   a repetition that ends at 00:45 runs only four times around midnight, which is
   what the task did until 2026‑10‑30), command:

   ```sh
   sh /volume1/practice-compass-index/run-setar-index.sh
   ```

   Enable "Send run details by email" only on error: the script prints counts and
   a truncated commit id, never a secret.
6. **Verify.** Run the task once by hand and confirm: a commit on `source-index`,
   `main` unchanged (`git log --oneline main` has no new entry), and the app's
   Refresh finding the new index. Then confirm an **unattended** run with the Mac
   off.

### What has been exercised, and what only the owner can

`run-setar-index.sh` was run end to end on the Mac against the real archive with a
deliberately invalid `PC_INDEX_TOKEN` (2026‑09‑17). It scanned the live corpus to the same
content hash as every other run (`924125427f61`), wrote `setar-index.json` into the runtime
directory, failed the publish with `GitHub refused the branch reference (HTTP 401)`, exited
non-zero so a scheduler reports it, and left the archive byte-for-byte untouched. The
output contains **no token, no repository name, no API URL and no archive path** — checked,
not assumed.

What that cannot prove, and what the OWNER has to confirm on the NAS itself: the real
internal mount path, the DSM Node runtime, the service user's read-only permissions, the
scheduled task firing unattended with the Mac off, a real publish landing on `source-index`
with `main` unchanged, and the behaviour when the token is revoked.

### Rollback

Disable the scheduled task. The app keeps the source graph it last accepted and
goes on working offline from it. To go back to an earlier index,
`git push --force-with-lease` an earlier `source-index` commit. Neither touches
the app's own data on `main`. Revoking the token stops every LATER request; a
write already sent may still land, so the branch is whatever GitHub shows, read
there before deciding anything.

---

## 5. What the app does with it

**Refresh Setar archive** (Settings, reachable from Lessons) fetches the branch
ref, then the file **at that commit**, validates it, shows what would change, and
applies the lot in one store mutation.

- **Refresh means "the latest published index", not "rescan the NAS now."**
  Technical details says when THIS device *fetched* the index on screen and
  when it last *accepted* one, both in this device's local time; before any
  fetch on the screen only the acceptance is said (or that none was ever
  accepted). It never says "last scanned" or "last changed", because nothing
  here can know either.
- **A check that finds nothing to decide is the whole answer.** On a current,
  saved graph — Apply would change nothing, no question is open, no field is
  offered — Refresh shows ONE result ("Already current."), each class that
  needs something on the Mac, and each way to answer said once; there is no
  Apply, no "Already current" button and no Cancel. A new published change, an
  open question, or a standing difference chosen under Technical details
  (`changes` from `previewArchiveImport`: whether `applyArchiveImport` returns
  a new database) brings back the preview and an explicit Apply.
- **"Current" is said only of what storage holds.** The archive graph this
  window shows is either the one IndexedDB last acknowledged, on its way
  there, or refused (`archiveDurability`, read-only over the store's own
  writes — whichever screen or action made them). A check that changes
  nothing says "Already current." only of the first; "Saving on this device…"
  while a write carrying it is still landing, even one made by a screen since
  left; and "Not saved on this device" with **Try again** once storage has
  refused it — after leaving Settings and coming back, when the published
  index is the one memory already holds, and when the refused write was a
  Restore. Try again writes what memory holds once more (the store's
  `persistAgain`) and says "Saved on this device." when it lands; any later
  whole-state save that lands carries the graph too. When it carries a
  Restore, the Restore result changes to Saved and the open preview is
  recalculated against that acknowledgement.
- **The fetched index stays inspectable.** Technical details keeps the fetch
  time, index hash, published commit and file-by-file notes together. They
  describe the last successful fetch on this screen through Apply, a save-only
  retry or a failed Refresh. The next successful fetch replaces them together.
- **Exact source binding wins.** A record already bound to a source identity *is*
  that entity, whatever its title or date has since been edited to.
- **One class, one record** (`docs/setar-lesson-lifecycle.md`). A class you
  planned is auto-adopted only on **instrument + date + number + exact
  source-path evidence**, and only when it is the only candidate. The same class
  WITHOUT path evidence (the normal case: you planned it before any media
  existed) is asked: **Link** to your class (its id, commitments, questions and
  notes stay; the archive's files join it), **Create separately**, or **Skip**.
  Date alone, number alone, title alone, another instrument or another date
  never match.
- **A bound session is still checked for a twin**: an unbound class with the
  session's instrument, date and number is offered as **Combine into my class**
  (your lesson survives with its id; the archive copy's notes, links, own
  references, agenda entries and attachments move onto it; nothing is deleted
  or suppressed) or **Keep separate** (remembered as a suppression scoped to
  your lesson; it hides nothing). Unsaved notes or a live question on the
  archive copy refuse the combine, with the words kept.
- An exact title or literal alias match produces **Link / Create separately /
  Skip** — never an automatic merge, and never "pick the first candidate".
  An answered question **stays listed with its answer selected** until Apply,
  and can be switched or cleared there (`plan.answered`); Apply writes exactly
  the answers selected then, an unanswered or cleared one writes nothing, and
  "N to decide" counts only the open ones. **Every decision Apply would execute
  is listed**, even when its candidates moved after it was chosen (a sync
  renamed the only match, two matching classes became one): it stays selected,
  switchable and clearable, says the matches changed (`ambiguous: false`), and
  is never silently executed off screen. Clearing sends its own decision
  (`clear-item` / `clear-lesson`), so a cleared question is asked again with
  its live candidates, whatever they now are, is counted, and writes nothing —
  never the default a refresh with no answer takes (add the piece, adopt the
  one class left), which nobody chose. A later refresh, with no clear in hand,
  decides it as usual.
- **Every choice shows itself.** Keep my value / Use archive value and each
  answer mark the chosen one with the selected treatment (weight as well as
  colour), not only `aria-pressed`. Keep my value is the default.
- **Lines read in order beside a Farsi name.** A difference ("Composer /
  maestro: yours → archive's", an empty value said as "none"), a Review Setar
  setup change ("Kind: before → after") and an
  attention line ("path — reason") are each one left-to-right line with every
  value in its own direction inside it, so the arrow always points from what you
  have to what is proposed.
- New pieces arrive **resting**, by explicit import policy, so ninety-four items
  do not flood Today. They stay searchable and directly startable.
- **Nothing about practice is ever seeded**: no minutes, no result, no review
  date, no SM‑2 state. A class the import CREATES is history even when its date
  is in the future relative to this device's clock; a class YOU planned keeps
  its upcoming status when the archive binds to it, until its date passes.
- Deleting, unlinking or hiding records a narrowly scoped **suppression** in the
  same mutation, so a refresh, a reload and a sync all respect it. A hide follows
  its file through the rename log, so a renamed resource does not reappear —
  including when the rename moves it into a different session's folder, where
  the old row is dropped rather than reported missing. A rename LOOP names no
  file, so a hide stays exactly where you put it and nothing is re-keyed.
- **A decision is about the state you saw, and about the record you saw it on.**
  If the value you chose the archive's over has changed since — or the record you
  chose to link or apply a field to has been deleted, bound elsewhere or moved
  instrument — the commit refuses and re-previews rather than applying an answer
  to a question that no longer stands, or handing it to some other record.
- **Every file on a class has exactly one section.** The archive's own session
  material is composed for you (an imported class keeps no copy of it, so nothing
  else can show it); your own links and attachments stay in the sections that can
  edit and remove them, and are never repeated above. An imported class recording
  counts as a recording, so you are not invited to add the video already playing.
- **Your media base is an address and a folder.** A base carrying a username,
  password, `?query` or `#fragment` is refused, not silently cleaned up: every
  file URL is built by appending a path to it.

The owner's own `تمرین-من` recordings are evidence, not material: their
membership and role survive in the graph, the files themselves never become a
piece's material.

### Set the base to the archive FOLDER — one-off, per device

Every reference the app stores is relative to the **archive root**, so a stored
path starts at the session folder:

    session-39-01-09-2026/ضبط-کلاس.mp4

The base is appended to, whole path and all, so it must name the archive folder
itself:

| Device | Base | Result |
| --- | --- | --- |
| Mac (LAN) | `https://192.168.0.20:5010/setar-classes` | `…:5010/setar-classes/session-39-01-09-2026/ضبط-کلاس.mp4` ✅ |
| Mac (LAN) | `https://192.168.0.20:5010` | `…:5010/session-39-01-09-2026/ضبط-کلاس.mp4` ✗ addresses nothing |
| iPhone (Tailscale) | `https://ds220plus.taild1d1f7.ts.net/media/setar-classes` | `…/media/setar-classes/session-39-…/…` ✅ |

Before this archive existed the base named the NAS **media root** and every
stored path began `setar-classes/`. That is the one setting a device carries
across, and it has to be corrected once — the resolver is not at fault, and there
is deliberately no second archive-specific setting and no fallback. **Browse** is
the check: it opens the base, and if it does not list the `session-…` folders,
the base is one folder too high.

A refresh rewrites every reference on a class the archive owns — including your
own practice takes, which the index does not describe — into that one namespace,
without touching the row, its title or its notes. It writes once: a second
refresh finds nothing to change and does not bump the revision. A reference on a
class the archive does *not* own is never rewritten, so a hand-made lesson still
holding a `setar-classes/…` path needs repointing yourself.

**Order matters, once, on each device: correct the base FIRST, then Refresh.**
Under the old base a legacy `setar-classes/…` path still opens, so refreshing
before correcting the base moves those files into the new namespace while the
base is still one folder too high — the same dead link, from the other side. The
end state is the same either way; the transient is avoidable.

### The SHARED MEDIA ROOT is derived from this base — it is not a second one

The NAS serves one tree with `setar-classes/`, `classical-guitar/` and
`tar-classes/` beside each other, so the base above is exactly
`<media root>/setar-classes`. A COURSE (`docs/cgs-course.md`) stores its files
relative to that shared root, and the root is therefore **derived** — the folder
above the archive base — and shown in Settings with its own **Browse**, rather
than asked for again.

This does not contradict the paragraph above, and must not be read as the
fallback it rules out:

* **The archive base keeps its exact value and its exact meaning.** Nothing
  rewrites it, every Setar and lesson code path reads the same string it always
  did, and every stored reference resolves byte-identically.
* **Nothing resolves against two bases in turn.** Each composed reference
  carries which root it belongs to (`ItemFileReference.root`), and
  `baseForItemFile` picks exactly one. A course file is never retried against
  the archive base, and a class recording is never retried against the root.
* **Nothing is guessed.** The derivation applies only when the base's last
  segment names a folder a shipped source declares
  (`knownSourceFolders()` — `setar-classes`, `classical-guitar`). Anything else
  yields **no root at all**, and a course file then says so and offers no open
  action rather than pointing at a dead link. A device still carrying the legacy
  base — the media root itself, one folder too high — is in exactly that state,
  and correcting the base once fixes the archive and the course together.
* **And "anything else" includes a base that cannot even be read.** A lone `%`
  is a legal URL path and an illegal escape, so decoding the last segment to
  compare it can THROW — and the derivation runs while Settings and every
  material row are drawing, with the archive base read in the same expression,
  so an unreadable base took the screen down with it and archive rows with that.
  A segment that will not decode is left exactly as it is, matches no known
  source, and yields no root: the same honest "no root" every other
  unrecognisable base gets.

The optional **Media root** field in Settings exists for a device whose tree
genuinely is not laid out this way. Leave it blank and the derivation applies.

### Who owns an imported field, and where to correct a wrong one

**Source-proposed** (replaced by the archive, but only when you say so): the
piece's `dastgah`, `form`, `composer` and gusheh name. Under **Archive metadata
differs**, a registry value is offered only when the registry CHANGED that field
since the graph this device last accepted — never because it merely differs from
yours. Each offer is "Keep my value" (the default) or "Use archive value"; Apply
accepts the archive's facts and keeps every value you did not choose. Choosing
writes nothing by itself: the summary counts the fields Apply will take from the
archive ("will set N fields to the archive's value") and, once applied, says so.
A gusheh name is offered only to an item that is a gusheh: on any other kind it
is a kind question, which **Review Setar setup** settles with the name. Accepting
the graph settles the offer, through a reload, a sync and a reinstall alike, with
no separate ledger of answers. Differences you already live with stay out of the
way until you open **Review differences**, where the same two choices apply.

Meaning, not spelling, decides a difference: a literal and a term reference
resolve through the shared vocabulary (`بیات-ترک` IS بیات ترک). A gusheh name is
never a term and never normalised — `بسته‌نگار` (ZWNJ) and `بسته-نگار` are two
spellings and yours wins. The registry's `(قطعه)` names no form, so it never
improves a form you have named (`ضربی`). A choice is bound to the record, your
TYPED value, what it meant, and the exact proposal: if any of them moves before
Apply, the commit refuses and the preview is shown again.

**Yours from the moment of import, and never written again**: the item's **type**
— seeded once by the one kind policy (`classifyPiece`): `گوشه` and the radif
`درامد` a gusheh, `تمرین`/`اتود` an exercise, `بداهه` your improvisation, a clear
composed form a full piece, anything the registry does not decide `other` for you
to say — then title, status, notes, difficulty, parts, pathway placement, and
every practice, review and scheduling field. Edit any of them freely; a refresh,
a reload and a sync all preserve the edit. **Review Setar setup** (Settings) can
PROPOSE kind, placement, study source and class corrections from the archive's
evidence; it writes only the rows you select.

**A bound class is left alone entirely.** Its date, number, notes and links are
yours from the moment it is adopted; the only things a refresh ever rewrites on
it are the *path text* of a reference, only into the namespace above, and — on
your explicit Combine — the archive twin's own records folded onto it.

**Identity is the `canonical_fa` key, byte for byte.** So:

| You want to… | Do it… | Why |
| --- | --- | --- |
| Treat a piece as a full piece rather than a gusheh | **in the app** (item type) | Yours; sticks for good. One tap, no re-import. |
| Fix a wrong `dastgah` / `form` / `composer` for the long run | **in PIECES.csv**, then Refresh and apply the offer | The registry is the source of that fact; every future device gets it too. |
| Fix one of those on this device only | **in the app** | Your value stands; the archive offers its own again only if the registry changes that field. |
| Correct a spelling of the piece's own name | **in the app** (title) | A title edit is yours and binding survives it. |
| Rename `canonical_fa` in PIECES.csv | **avoid** (the maintenance route never does it) | It is a NEW identity: the refresh creates a second item and flags the old piece `unavailable`, with no question linking them. Merge is then yours to do by hand. |
| Rename a file in the archive | **with the maintenance route** (`rename`), which renames and logs it together | Path identity follows the log exactly; your saved references are repaired on the next refresh, titles and notes intact. |

The safe workflow for exact archive renames is the `rename` action (§7): it
refuses a fork, a loop or an overwrite, renames the one file with its bytes
checked unchanged, appends the exact row, validates and publishes. Do not
renumber a session folder and do not edit `canonical_fa` in the same pass as a
rename: one of those changes where a file is, the other changes what a piece *is*.

### Open the app over HTTPS, or Refresh cannot verify anything

Refresh recomputes the index's `contentHash` before trusting a byte of it, and
that needs `crypto.subtle`, which **browsers expose only in a secure context**.
Open the app over plain `http://` at a LAN address and `crypto` is still there
while `crypto.subtle` is not, so Refresh — and **Sync now**, which hashes the
whole database through the same function — both refuse.

Measured on this network, 2026‑09‑18:

| Origin | `isSecureContext` | `crypto.subtle` |
| --- | --- | --- |
| `http://192.168.0.113:4173/` (Mac LAN preview) | `false` | absent |
| `https://192.168.0.20:5010/` (NAS, self-signed) | `true` | present |
| `http://localhost:4173/` | `true` | present |
| GitHub Pages (production) | `true` | present |

So: **production and the installed iPhone PWA are unaffected** — both are HTTPS.
Only a branch build served from a LAN address over plain HTTP hits this, and the
fix is the route, not a setting:

- **On the Mac — verified.** `http://localhost:4173` is already a secure context;
  browsers privilege localhost on purpose, which is also why no automated check
  in this repo can ever see this failure.
- **For a phone — the HTTPS mirror.** Publish the build into a NEW, app-only folder with
  `node scripts/nas-mirror.mjs --dest <folder>` (a dry run), then again with `--apply`, and
  open it over `https://192.168.0.20/<folder>/`. What is measured: an HTTPS origin is a
  secure context even with a self-signed Synology certificate (`:5010`, 2026‑09‑18), and
  Web Station's `:443` root is `/volume1/web` (2026‑10‑31). What is
  not: whether
  iOS runs a service worker from a self-signed origin. `https://192.168.0.20/practice-compass/`
  still answered **403** on 2026‑10‑01, and `/Volumes/web/practice-compass` shows the media
  tree, so the mirror refuses it. `docs/nas-topology.md` has the map and what each testing
  route proves; the mirror is a separate origin, never connected to the real data repo while
  it runs an unmerged branch.

Refresh says this in as many words rather than crashing, and it says it before it
looks at the file at all — on a device that cannot hash, no index can pass, and a
file-shaped error would send you to republish an index that is perfectly good.

### Hidden and removed from the archive

Deleting a class, skipping a piece, unlinking a piece from a class and hiding a
file are owner decisions the archive respects. The collapsed list under Refresh
shows every one with its exact scope — a file hidden on ONE item is listed with
that item — and Restore lifts exactly that decision and nothing else (never a
sibling hide of the same file on another item). The next Refresh brings back what
the archive still describes. Re-importing cannot recover notes, links or files you
deleted with a record: those were never in the archive, so restore them from a
backup.

---

## 6. Notes for whoever changes this next

- **`scripts/setar-index.test.mjs` is deliberately absent.** Vitest's `include`
  is `src/**/*.test.ts` and `tests/**/*.test.ts` (and `vite.config.ts` is a
  forbidden path in the lane that built this), so a test file under `scripts/`
  would never run. The scanner and publisher are tested from
  `src/domain/scanSetarClasses.test.ts` and `src/store/archiveIndex.test.ts`,
  which import the `.mjs` modules directly.
- **`src/domain/sourceArchive.test.ts` is deliberately absent too.** The decoder, the
  deterministic ids, the suppression queries and `validateArchiveSources` are all exercised
  where they are actually used — `scanSetarClasses.test.ts` (the grammar that feeds it),
  `io.test.ts` (the validation boundary every door runs), `sourceReconcile.test.ts` and
  `archiveIndex.test.ts` (the store). A fourth file asserting the same functions in
  isolation would add a place to forget, not a place to look.
- **`src/domain/setarClasses.ts` is frozen.** It is no longer a workflow; it is
  the ledger of the 67 obsolete paths the old bundled importer wrote, and the
  reference-repair check runs against all 67 of them.
- `npm test` must never need the NAS, the Sandisk drive or the network. The
  checked-in fixture `tests/fixtures/setar-archive.json` is the real corpus with
  registry notes trimmed to their first sentence.

---

## 7. When Refresh says something needs attention

Refresh reads what the NAS job last PUBLISHED, and groups what needs you by
class — "Class 42 — a class roster to confirm; a piece the archive does not
know yet." — then names the installed **Setar classes** action for the musical
decisions ONCE, however many classes need it (each diagnostic's `code` says
which kind it is; every other way of answering is likewise said once). Since 2026‑11‑29 it leads with the
musical changes, the questions and one truthful Apply (which names how many it
leaves undecided — those write nothing); access, hashes, the published commit,
the file-by-file notes and the differences you already kept sit behind ONE
**Technical details** disclosure. Counts never read "0 to decide": answered
questions stay listed under "Your answers — change any before Apply". Running the job again changes
nothing until the archive's own declarations change, so first tell which it is:

| Refresh says | It is | Do |
| --- | --- | --- |
| an error, or the accepted hash never moves after you changed the archive | the job has not run yet (every 15 min), failed, or runs old copies of the scripts | `… status` names the hash a scan would publish now; read the task's mail; copy all four runtime files again (§4) |
| **A piece the archive does not know yet** | an unregistered key, or a misspelt filename | `register` it, or `rename` the file |
| **A class roster to confirm** | an unnamed demonstration, or a piece named in a class its row does not list | `roster` — only for what the class taught |
| **A filename the archive cannot read** | no known role, a class recording naming a piece, outside a session folder | `rename` |
| **A file type the archive does not index** | not `.mp4` / `.pdf` / `.jpg` | save it in one of those types in the same folder |
| **A link or non-file in a class folder** | a symlink or special file | put the real file there |
| **The rename log cannot say where a file went** | a fork or a loop | `rename` the one file again, exactly |
| a class or piece you expect is missing | it was deleted or skipped here | "Hidden and removed from the archive" → Restore |

### Deciding from the Mac — the operator (2026-11-29)

The ordinary route needs no command at all: drop the files in the class
folder, wait for the NAS job, Refresh. Only a GENUINE question — a name the
registry does not know, a filename that misnames a registered piece, a class
roster — needs the owner, and the Mac's **Setar classes** action answers it
without Terminal, CSV or a typed path. It runs ONE fixed entry on the NAS over
host-verified SSH, `setar-operator.mjs`, beside the maintenance tool, and
passes every untrusted value as JSON on stdin:

| command | does |
| --- | --- |
| `outstanding` | the scanner's attention report, grouped by class with the class's current roster: new names with their files, roster gaps, unnamed demonstrations with the roster they would be attributed by |
| `preview` | the ONE maintenance action a decision means (`new-piece` → `register`; `correction` → `rename` keeping role, part number and extension, `formatAssetStem`; `roster` → the class's WHOLE resulting roster), its preview id and the class roster as it will stand |
| `apply` | that action, by its preview id, with a request id (a repeat is answered from its record, never applied twice, with the publication of ITS OWN change — never of a later one) |
| `status` | from the writer's journal, read through the writer's own `normalizeJournal`: `not-established`, `nothing-filed`, `filed-unconfirmed` (only `retry` may follow), `interrupted`, `confirmed`, `rolled-back`; given a request id, that request's own change: live while its journal is current, the outcome it settled at once a later change replaced it, else `superseded` |
| `preflight` | the change's publisher is usable here (sudo's non-executing policy query for a `sudo -n` command, or the paths it names) — asked by `install`, and made again before every `apply`, `retry`, `resume` and `rollback`, which refuse before any write without one |
| `retry` | publication only, never a new edit |
| `resume` | after a lost reply: inspects the request first — not applied, interrupted, or filed — and for a filed one does publication only, which RECOGNISES an index that already landed (unchanged, no new commit) |
| `rollback` | the writer's own rollback of an interrupted change |
| `establish` / `version` | the one private state folder this archive's journal lives in (any other is refused) / this release's four module digests, the handshake every change is checked against |

The Mac reads `outstanding` again after every change — an answer can move the
premise of the next (a piece just registered in one class is a roster question
in another, never a second registration) — and keeps a question the owner left
for now left for that visit. It never sends a second change while one's reply
is missing, and its note of that request is cleared only by an answer about
it. It offers every decision the report holds: a new name (a new piece, and
separately whether this class taught it; or a misspelling — each of its files
corrected and confirmed on its own), a registered piece the class's files show
but its roster omits ("Did class N teach it?"), and an unnamed demonstration
(leave it with the class, or name a piece the class taught).

`register` never consents to a roster: a class's roster changes only when the
owner also says the piece was taught in that class (`taughtInClass`). Leaving a
question unresolved writes nothing; the class keeps its usable material.

### The guided maintenance route

`setar-archive-maintenance.mjs` lives beside the other three runtime files on
the NAS and is run there against the archive root as `ethan`, who owns the
archive (the indexer's service user only reads it, since 2026‑10‑31). Its
publish step runs the existing job as the job's own account, so the published
index and its scratch file stay the indexer's:
`PC_MAINT_PUBLISH="sudo -n -u setar-indexer /bin/sh /volume1/practice-compass-index/run-setar-index.sh"`,
allowed by a one-command sudo rule (`docs/nas-topology.md`, live repair). Run it
as `ethan`, never as root: its temp-and-rename writes would leave root-owned
declarations for Drive to carry. It
asks only for what a filename cannot say, shows exactly what it will change,
and does nothing until you repeat the command with that preview's id:

```sh
M="node /volume1/practice-compass-index/setar-archive-maintenance.mjs --root <archive> --state <private folder>"
$M status                                                   # the attention report, and the hash a scan would publish
$M register --piece پیش-درامد-ابوعطا-لطفی --session 41       # a genuinely new piece (musical fields optional)
$M roster --session 40 --pieces <key>,<key>                 # what a class taught: attributes its unnamed demo
$M rename --from session-40-…/old.mp4 --to session-40-…/new.mp4
#   … each prints "Preview <id>"; the same command with --apply <id> then does it all:
#   private copy of both declarations → edit → validate (the scanner's own grammar)
#   → scratch scan → publish through run-setar-index.sh
$M retry      # publication unconfirmed: the archive is valid, the branch unknown (an earlier or scheduled write may land) — publish again
$M rollback   # put the last change back from its private copy and publish that
$M release-lock [--record <id>]   # a lock no run holds: shown, then released by its exact record
```

- **No hand edits.** It appends one row or changes one cell, every other byte,
  quote, extra column and unrelated row exactly as it was; a rename appends
  one log row under the log's own header.
- **It refuses rather than guesses**: a "piece" that starts with a role (a
  filename mistake, shown as such — never a new identity), an already
  registered key, an unregistered key in a new filename, an overwrite, a fork,
  a loop, a link (a declaration, a media file, or a session folder that leads
  outside the archive — checked at preview, apply and rollback), a `--state`
  inside the archive or written for another archive, and a preview the archive
  has moved on from (a concurrent edit). A refusal changes nothing.
- **It never loses a declaration, its own or anyone else's.** Every write
  proves, AT the write, the exact state it expects: a declaration is moved
  aside (atomic), its bytes judged, and the new one linked in, which never
  overwrites; the declaration it replaced is KEPT beside it as
  `.<name>.superseded-<id>` (the scanner skips dotfiles; a fresh id for every
  write), never unlinked, so a program still holding it open writes into a
  kept file whenever it writes. A
  media file gets its new name by link (never over anything), is judged by
  size and SHA-256, and only then loses its old name — and any name is dropped
  only after it is first moved to a private name and judged THERE, so a file
  renamed onto it meanwhile keeps its name (put back, never overwritten). A
  private name (a drop's, or a put-back's) is retired without copying a
  byte: the file first gets a second, hidden name `.<name>.superseded-<id>`
  beside it (in the root or the session folder), then the file's other name
  is judged, and only then is one of the two removed — the private name if
  the other name holds the file, else the hidden one, the file staying at
  the name being dropped or its private name, named in the refusal. A name
  is removed only while another of the tool's names holds the same file, so
  no failure, kill or concurrent write leaves it nameless (killed anywhere,
  the private name is left for the next run to refuse on), and a program
  holding the file open keeps writing into a named file. The hidden names
  are the same file, no extra bytes; the operator may delete them once
  nothing needs them. A
  rename stays inside its session folder. The ARCHIVE itself is bound too:
  each run records the directory `--root` names when it starts (its inode and
  real path) and does every read-then-write with its working directory on that
  directory, by bare names — the lock, the declarations, the session folder a
  move selects, the media — so the archive moved away and another folder (even
  an exact copy, lock and all) put at its path is never written; re-entering
  is proved by inode, else the run refuses and its lock stays in the real
  archive for `release-lock`. The journal records that directory's inode, so
  a later `rollback` or `retry` refuses another folder at the path too. Every media write runs inside its session folder
  bound by inode the same way, so a folder swapped for a link meanwhile cannot
  carry a write outside the archive. An edit, deletion or new file from
  anyone else at that instant is kept and the run refuses. A failure after
  the archive changed, and `rollback`, put back only what THIS change wrote —
  each write recorded the instant it is made, judged first, and proved again
  at each write against what this change wrote, never a fresh read; "put
  back" is said only when it was.
- **A stopped run is finished by hand, never on a guess.** A run killed in
  the middle of a write leaves a file under a private name
  (`.<declaration>.captured-…` in the root, `.<file>.dropping-…` in a session
  folder). Nothing recovers it automatically — a name proves nothing about
  whose file it is — so every run refuses while one exists, naming each with
  the `mv -n` that puts it back (never over anything); then `rollback`
  finishes from the journal (it drops the new name of a move stopped between
  its two names).
- **One owner per archive.** The lock is one dot-folder in the archive's root
  holding one `<run>.json`, shared by every `--state` folder, and every
  publisher checks it; a release removes only that exact record, so it never
  takes a newer run's lock: each entry the operator saw is first moved to a
  private `.releasing-…` name and judged there against what was shown, removed
  only if it is that. Anything else keeps that private name — the tool never
  unlinks it, so its very file survives a cut, a failure or a writer at the
  lock's name — and is linked back as well (never over anything) and named;
  the operator removes the spare name once the lock's name holds that same
  file (`ls -li`; for a link, the same `readlink` target) — a replacement at the same name, legacy lock file or folder entry
  alike, is never removed. Every lock operation addresses objects, never a
  path that could be swapped under it: a run's ownership is the exact folder
  and record file it made (by inode), its record is written and removed only
  inside a folder entered and proved by inode, a release works only inside
  the very folder shown (its id covers that folder), and the lock is read the
  same way — a folder replaced by a link or a copy mid-read reads as held,
  never as absent. A failed take removes only its own record, then its folder
  only if empty. A lock is
  never adopted on a guess about a process: a run that finds one refuses and
  names it. If nothing is running (check `ps`), `release-lock` shows the
  record and `release-lock --record <id>` releases exactly that one, in any
  form (a dead run's, a partial or foreign record). Then the journal decides:
  half-written means `rollback`; applied or restored but not confirmed
  published means `retry`.
- **Publication is of the validated index, on evidence.** The job gets the
  validated contentHash and the run's lock holder (its token and the exact
  lock it made) as its two arguments and
  refuses, before any request (exit 3), a scan that differs. After reading the
  branch and before writing anything, every publisher — the scheduled job
  too — checks the archive's lock (absent, or held by the run that asked) and
  scans again; an archive that moved on or is owned by a maintenance run
  refuses (exit 4). It asks again immediately before the ref write, so a
  newer decision that moved no ref (an `unchanged` publication) is seen too.
  And only ONE publisher runs at a time, from its ref read to its ref write's
  answer: each holds the NAS's publisher seat, a localhost port
  (`PC_INDEX_SEAT_PORT` in `config.env`, default 47391) that the kernel frees
  the instant its holder exits — no file to clean up, no pid to guess. The
  scheduled job finding it taken refuses (exit 4); a maintenance publication
  waits for it (up to two minutes, then exit 4). So every newer decision, an
  `unchanged` one included, is made after the older write was answered. A
  write asked for but never answered (its publisher died, or lost the answer)
  is recorded first in `setar-publish-intent.json` in the job's work folder;
  while the branch is still at that write's parent, every publisher moves the
  ref (a commit even for unchanged content), so it can never land afterwards;
  only the branch observed elsewhere, or a later write's own acceptance,
  retires it — never a refused write (a 422 need not mean the ref moved), and
  a run that ends while one is still guarded — or fails before it could read
  the branch while any record exists — is unconfirmed, never "nothing
  published". A paused or orphaned publisher therefore never puts an older index over a
  newer one. Success needs the publisher's last line
  `published-index <status> <hash>` naming that hash. The runner is the only
  entry point on the NAS: its work folder holds the intent record every
  publisher there shares.
- **Unconfirmed stays unconfirmed.** Before any remote work the journal names
  the attempt's validated hash and marks it open; every unconfirmed attempt's
  hash stays in `unresolved` until a positive observation of the branch.
  A failure is always unconfirmed: "this attempt published nothing" is said
  only when the job proved it (exit 2, 3 or 4), and never "the branch is as
  it was" — a proof covers that attempt, while another publisher's unanswered
  write (the scheduled job's, in a record this run cannot read) may still
  land. Exit 1 or any other code, a signal, a lost response or an exit 0
  without evidence leaves the attempt itself open too. A
  publication the journal then fails to record is reported as published.
  Every case: `retry`, which makes no commit if the branch already holds the
  index.
- **Repeat is a no-op**, and an unchanged archive makes no commit.
- Ordinary, correctly named supported files for registered pieces need
  NOTHING: put them in the session folder; the job publishes; Refresh.

Worked examples: Session 41 is one `register` (the demonstration then scopes to
that piece); Session 40 is one `rename` of
`تمرین-من-نت-چهارمضراب-چهارگاه-عبادی.mp4` to `تمرین-من-چهارمضراب-چهارگاه-عبادی.mp4`
(its key already exists; the extra `نت-` made the roster untrusted, so `نمونه.mp4`
was held back); Session 42 needs only its files. A class you planned in
Compass is then offered as Link on the next Refresh
(`docs/setar-lesson-lifecycle.md`).

**Order when this lane's scanner reaches the NAS:** deploy the app first (it
reads both old and new indexes), then copy all four runtime files (§4), then
run the job and Refresh.

## Rules in full

Moved from `AGENTS.md` on 2026-10-22 to keep the always-loaded rules within
their budget (UI refresh lane, owner amendment). `AGENTS.md` still states every
rule below as a short binding line and points here; this section keeps the
mechanism, identifiers and examples that go with them, in the UI-refresh
lane's condensed wording of the base rules, every clause kept. Both bind;
neither weakens the other. Change a rule in both places. Since 2026-10-30
(issue #60, to hold AGENTS.md at its ceiling) a few clauses are stated ONLY
here — `--attention` only prints, among them — and bind exactly as before.

### The Setar archive is a source: it describes, never testifies

Runbook: `docs/setar-archive.md`; app side `sourceReconcile.ts`.

- The grammar lives once, in the scanner; the app never parses a filename. The scanner never follows a symlink, treats a failed read as empty, splits on token 0 or picks the largest file; a rename loop or fork is diagnosed, never walked. The app refuses a newer index version, recomputes the digest (`parseSourceIndex`), refuses a present but wrong-typed value; `checkSourceGraph` is the one grammar at every door. Fix the grammar or the door, never with a guard in a component.
- Archive evidence may establish repertoire membership, lesson provenance and source material, never practice, a result, exposure, review completion or scheduling progress. The owner's own practice takes are never a resource; a roster is the registry's, never inferred from files; an unnamed demo never spreads over a guessed set; every role-named file, registered or not, counts against the roster. A class the import creates is history even when future-dated: upcoming tests go through `isUpcomingLesson`, never a bare date compare; binding the archive to an owner's lesson keeps that lesson's own `origin`. Imported pieces arrive resting.
- One class, one record: exact bindings win; a unique same-instrument/date/number lesson with exact path evidence adopts; the same without it asks (Link / Create separately / Skip), and a bound session's unbound twin asks (Combine / Keep separate, `consolidateLesson`, never `deleteLesson`); weak equivalences ask, never merge; `aliases_seen` is search only, never identity; a built-in `catalogKey` never equals a canonical key. Decisions, Skips and deletions persist; one whose premise (typed value, meaning, exact proposal, never a label) moved is refused as stale; an unanswered offer writes nothing; a registry field is offered only when changed since the accepted graph. Restore lifts one exact suppression tuple; `--attention` only prints; the declarations change only through `setar-archive-maintenance.mjs`; Review Setar setup writes only selected rows, never on load, import, sync or Refresh. The commit re-plans, validates, waits for IndexedDB, never replaces the database or touches a blob. Moving an archive-bound item to another instrument is refused.
- Repair legacy paths exactly through the rename log or diagnose them, no fuzzy matching by title, size or modification time; `not-described` never means gone; two rows naming one file both survive. A refresh rewrites references only on lessons the archive owns. **Open gap:** a legacy `setar-classes/` reference on a lesson the archive does not own stays in the old namespace for the owner to repoint.
- One media base per device, naming the archive folder: no second archive-specific base, no resolver fallback. The shared media root derives from it (`src/domain/mediaRoots.ts`), never guessed; each reference resolves against exactly one; an undecodable base is unrecognised, never thrown. An unreachable NAS is never called absent (`describeArchiveAccess`).
- The NAS publisher's token is separate and repository-scoped (Contents write, no workflow or admin scope), only in the NAS runtime; the branch restriction is the script's, never called credential isolation. No credential or archive root enters a committed file, app data, a log, sync or a backup.
