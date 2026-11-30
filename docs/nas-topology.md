# NAS topology: what reaches what

The one map of the owner's devices, shares, links and the tools that write near
the media. Read it before any repository tool is pointed at a NAS path.

**The lesson it exists for.** On 2026‑09‑30 `scripts/deploy-nas.sh` ran
`rsync --delete` into `/Volumes/web/practice-compass`. That path's name says
"app folder"; what it reached was the owner's media tree, and Synology Drive then
carried the deletions to the other copy. On this setup **a path's name says
nothing about what it reaches**: SMB shows a server-side link as an ordinary
folder, so nothing on the Mac can see one. Every repository tool therefore changes
only what it can prove it wrote — proven by content it wrote, never by a path —
never deletes, and never fails silently. Only the owner writes media — and,
since 2026‑10‑30, the guided maintenance route, which renames one file the owner
confirmed and nothing else.

Every fact below carries its date and source. "Planning" means the read-only
measurements taken while planning the 2026‑10‑01 lane at `25d6767`. A DSM-side
fact that could not be measured from the Mac is marked **owner to confirm
(ac‑11)** and is not asserted. No credential appears here, ever.

## Devices, copies and links

| What | Where | Source |
|---|---|---|
| NAS | Synology DSM at `192.168.0.20` | measured 2026‑09‑18 |
| Media, Mac copy | `/Volumes/Sandisk/video-courses/{setar-classes,tar-classes,classical-guitar}` | planning 2026‑10‑01 |
| Media, NAS copy | `homes/ethan/SNDK/video-courses/…` | owner report 2026‑09‑30 |
| Drive pairing | Synology Drive pairs `/Volumes/Sandisk` with NAS `homes/ethan/SNDK`, both ways; `.SynologyWorkingDirectory` sits at the drive root | measured 2026‑10‑31 in the Mac client's session table: share `home`, remote `/SNDK/` ↔ `/Volumes/Sandisk/`, bidirectional, local removals propagate. The only other pair (`/Image Warehouse/` ↔ `/Volumes/Warehouse/`) touches nothing here |
| `web` share | mounted on the Mac at `/Volumes/web` (DSM `/volume1/web`) | planning 2026‑10‑01 |
| `/Volumes/web/practice-compass` | a btrfs **bind mount** of `homes/ethan/SNDK/video-courses` (same inode; `/proc/mounts`), so writing through it writes the media. Left exactly as it is. | measured 2026‑10‑31 |
| Media over HTTPS | `https://192.168.0.20:5010/setar-classes/` is the Mac's media base (self-signed, a secure context) | measured 2026‑09‑18 |
| `https://192.168.0.20/practice-compass/` | answers **403** — no mirror is being served there | measured 2026‑09‑18 and planning 2026‑10‑01 |
| Web Station roots (what `:443` and `:5010` serve) | `:443`/`:80` serve `/volume1/web`; `:5010` proxies to Apache on `127.0.0.1:915`, `DocumentRoot /volume1/web/practice-compass` (the bind mount above) | measured 2026‑10‑31 |

## Who writes where

| Writer | Reads | May write | Propagates to |
|---|---|---|---|
| The owner | — | the media, either copy | the other copy, through Drive — deletions and renames included |
| Synology Drive | both copies | both copies | — it IS the propagation |
| NAS indexer (`run-setar-index.sh`, DSM task id 3, as `setar-indexer`; every 15 min 00:00–23:45 since 2026‑10‑31 — before that its repetition ended at 00:45; it runs only while the NAS is powered, and DSM's power schedule is on 09:00, off 20:00) | `PC_ARCHIVE_ROOT` | `setar-index.json` in its own work directory, which it never creates; one file on the `source-index` branch | GitHub only. The runtime folder `/volume1/practice-compass-index` is its own SMB share (ACL-only), outside every Drive pair and Web Station root; since 2026‑10‑31 only `ethan`, `setar-indexer`, `administrators` and the built-in `admin` hold ACEs on it, and `setar-indexer` only READS the archive |
| Setar scanner by hand on the Mac | an archive root | its own previous index, or a new file, outside that root | nothing |
| Setar scanner `--attention` (Mac or NAS, by hand) | an archive root, read twice and compared | nothing — a report on stdout only, archive-relative paths; `--out` is refused before anything is read | nothing |
| `setar-archive-maintenance.mjs` (NAS, by hand, as `ethan`, who owns the archive; publishes through the job as `setar-indexer`, `PC_MAINT_PUBLISH`, by the one-command sudo rule of 2026‑10‑31) | the archive root; its own `--state` folder | after an owner-confirmed preview only: `PIECES.csv`, `RENAME-LOG.csv` (temp + rename, never through a link), one renamed media file (bytes checked), and its private `--state` folder (outside the archive) | GitHub, through `run-setar-index.sh`; the archive edits travel to the Mac copy through Drive |
| Course scanners (Mac, by hand) | `/Volumes/Sandisk/…` | `src/domain/courseData.ts` / `khonyagarData.ts` (default resolved from the script, never the CWD) | a commit, if the owner makes one |
| `scripts/nas-mirror.mjs` | the repo's `dist/` | only inside a folder it created, or one holding its marker | the mirror's own origin |
| The app | GitHub API; media only by opening a link | its own IndexedDB; the GitHub data repo through sync | other devices, through sync |
| GitHub Actions | `main` | GitHub Pages | everyone's installed PWA |

The app has **no write channel to the NAS**. The CSP the build injects allows
network access only to its own origin and `https://api.github.com`
(`tests/owned-writes.test.ts` holds this). Media is opened by link, never fetched
or stored.

Every scanner refuses an output it cannot prove is its own. It checks the output
before reading the source and again before writing. An output reached inside its
own root, through any real path, is refused. So is an existing file it did not
generate, and so is a link. Each scanner replaces only its own output, by an
exclusive temp and a rename. The operator scripts detect a direct run by REAL
path, so DSM's symlinked `/var/services/…` paths still run them. They never
report success without having run.

GitHub: the app repository's `main` deploys Pages. The private data repository
holds sync snapshots on `main`, recovery copies on `archive/…` branches, and the
Setar index on `source-index` (`setar/index.json`, written only by the NAS
publisher).

## Things sitting inside a served, synced media tree

Recorded, never acted on by any tool; each is the owner's call (planning
2026‑10‑01):

- `setar-classes/undo-rename.sh` is an executable `mv` script. Run, it would
  rename about 180 media files and break stored references.
- `tar-classes/_recovered-2026-09-30-unnamed/` is left over from the recovery.
- `setar-classes/session-40-29-09-2026` exists and is **empty** on both sides.
- Six fixture-era Setar resource names, in sessions 23, 28 and 38, resolve
  through no logged rename. Fuller names sit beside them on disk, so they look
  like unlogged manual renames, not losses.

## The mirror

`node scripts/nas-mirror.mjs --dest <folder> [--base /<path>/] [--apply]`

Without `--apply` it is a dry run. It still builds into the repo's own `dist/`,
then prints the destination, its parent's entries and what it would create or
replace. It writes nothing at the destination.

- **Use a NEW folder.** For example `/Volumes/web/pc-mirror`, served at
  `https://192.168.0.20/pc-mirror/`: Web Station's `:443` root is `/volume1/web`
  (measured 2026‑10‑31). The base is derived from the folder name
  (`/pc-mirror/`); `--base` overrides it.
- **It refuses** a folder it did not create, even an empty one. It also refuses
  a destination that is itself a link, anything it finds there that it never
  claimed, and creating a folder beside `setar-classes`, `tar-classes`,
  `classical-guitar`, `PIECES.csv` or `.SynologyWorkingDirectory`.
  `--dest /Volumes/web/practice-compass` is refused, and the refusal names the
  media it holds.
- **It never deletes.** Files from older builds stay. To clear them, delete the
  folder you created yourself and publish again. The same applies to a first
  publish interrupted before its marker existed. An interruption after that
  finishes on a re-run.
- **It is a separate origin with its own IndexedDB.** Practice entered there
  stays there. **Never connect it to the real data repository while it runs an
  unmerged branch**: a newer schema would publish a snapshot production refuses.

## Which testing route proves what

| Route | Secure context | Proves | Does not prove |
|---|---|---|---|
| `http://<Mac LAN IP>:4173` | no (measured 2026‑09‑18) | phone layout and geometry (ac‑24's traces) | wake lock, `crypto.subtle` (so neither Sync nor archive Refresh), service worker, offline |
| `http://localhost:4173` | yes | every feature, on the Mac | anything about the phone |
| HTTPS mirror (`nas-mirror.mjs`) | yes: HTTPS is a secure context even with a self-signed certificate (measured on `:5010`, 2026‑09‑18) | an unmerged build on the phone over HTTPS | **service worker and installed-app support from a self-signed origin: unverified until observed** |
| GitHub Pages | yes | production and the installed PWA | only `main`; there is no branch preview |

## When something looks wrong: four read-only commands

Each writes only into a fresh temp folder. Compare the results with the dated
values here and in `docs/setar-archive.md`.

```sh
T=$(mktemp -d)

# 1. Regenerate both courses to temp files and compare with what is committed.
node scripts/scan-cgs-course.mjs --write --out "$T/courseData.ts" && cmp "$T/courseData.ts" src/domain/courseData.ts
node scripts/scan-khonyagar-course.mjs --write --out "$T/khonyagarData.ts" && cmp "$T/khonyagarData.ts" src/domain/khonyagarData.ts

# 2. Scan the Setar archive to stdout; read its counts and content hash.
node scripts/scan-setar-classes.mjs --root /Volumes/Sandisk/video-courses/setar-classes > "$T/setar.json"
grep '"contentHash"' "$T/setar.json"

# 2b. What needs the owner: missing registry rows, rosters, unlogged renames
#     (docs/setar-archive.md §7). Prints only; writes nothing.
node scripts/scan-setar-classes.mjs --root /Volumes/Sandisk/video-courses/setar-classes --attention > "$T/attention.txt"

# 3. Fingerprint the media: every file's size and path, sorted, then hashed.
(cd /Volumes/Sandisk/video-courses && find . -type f ! -name .DS_Store ! -path '*/@eaDir/*' -exec stat -f '%z %N' {} + | LC_ALL=C sort) > "$T/media.txt"
wc -l < "$T/media.txt"; shasum -a 256 "$T/media.txt"
```

## Live NAS repair of 2026‑10‑30/31 (issue #60)

Done on the NAS itself on 2026‑10‑31 (00:14–01:00 NAS time, GMT) over SSH as
`ethan` with a root shell. Archive paths below are relative to `PC_ARCHIVE_ROOT`.
No credential appears here. The private rollback copies sit in a root-only
folder on the NAS outside every share; they are not reproduced here.

**Found (pre-state).**

- Task 3 ("Practice Compass Setar Index", run as `setar-indexer`, `sh …/run-setar-index.sh`):
  daily, every 15 min, `last work hour=0`, so it stopped at 00:45. The crontab
  line was `0,15,30,45 0 * * *`. Last run 00:00 Success.
- The runtime held the 2026‑10‑06 scripts, not this lane's.
- `PC_ARCHIVE_ROOT` resolves to itself (no link) under the `homes` share, inside
  the Drive pair above.
- Published head `c23e808`: index `0e268c044106`, 41 sessions, 106 pieces, three
  diagnostics:
  - Session 40's stacked-role take `تمرین-من-نت-چهارمضراب-چهارگاه-عبادی.mp4`
  - its held-back `نمونه.mp4`
  - Session 41's unregistered `نمونه-پیش-درامد-ابوعطا-لطفی.mp4`
- `session-42-24-11-2026` is empty.
- Permissions were broader than the design:
  - `group:http` (Web Station) had full control of the runtime share, token-bearing
    `config.env` included.
  - `setar-indexer` held full control on the `homes` share root, so it could
    WRITE the archive and read every home.
  - It also belongs to `http`, which reads the media.

**Changed, in order.** Each change was checked right after it.

1. **Task 3.** Set through DSM's own API (`SYNO.Core.TaskScheduler` `set`, v4),
   changing only `last_work_hour` 0 → 23, then `synoschedtask --sync`.
   - It now shows "Repeat every 15 min until 23:45".
   - The crontab line is `0,15,30,45 0,1,…,23`.
   - The scheduled 01:00 run fired (Success): the first run past hour 0 since
     the repetition broke.
   - DSM's power schedule (on 09:00, off 20:00) is unchanged, so "all day" means
     while powered.
2. **Runtime share.** Removed the `group:http` ACE. `http` can no longer read
   `config.env`; `setar-indexer` still can.
3. **Archive access.** Added `user:setar-indexer:allow:r-x---a-R-c--:fd--` on
   `PC_ARCHIVE_ROOT`, then removed the indexer's full-control ACE from the `homes`
   root (DSM's share permissions for `homes` ARE that ACL; it has no RW/RO lists).
   - Measured as `setar-indexer`: reads the archive and media; cannot write a
     declaration or the folder; cannot list another home folder; its own home
     still works.
   - `ethan` still writes the archive.
4. **Runtime files.** Copied the four runtime files from lane commit `a4036a9`
   (SHA‑256 prefixes: scanner `e00454df`, publisher `b136e940`, runner `d48f32eb`,
   maintenance `5e297716`).
   - On DSM, `chmod` drops a file's ACL, so the copies were put back under the
     folder's inherited ACL with `synoacltool -enforce-inherit`.
5. **`config.env`.** Appended `PC_NODE=/usr/local/bin/node` in place; the token
   was untouched. Under `sudo` the secure path has no `/usr/local/bin`, so the
   job failed `node: command not found` (exit 127) and published nothing. DSM's
   task environment has it.
6. **Owner-approved hand-off.** Added `/etc/sudoers.d/practice-compass-maint`
   (root, 0440), parsed by `sudo -l` (DSM ships no `visudo`):
   `ethan ALL=(setar-indexer) NOPASSWD: /bin/sh /volume1/practice-compass-index/run-setar-index.sh`.
   Any other command as `setar-indexer` still asks for a password.
   - Maintenance runs as `ethan` (who owns the archive) with
     `PC_MAINT_PUBLISH="sudo -n -u setar-indexer /bin/sh /volume1/practice-compass-index/run-setar-index.sh"`
     and `--state` in a private 0700 folder in ethan's home, outside both Drive
     pairs.

**Publications** (`source-index`, every file read back at its commit and decoded
by this lane's `parseSourceIndex` AND by production's, `main` `7c9e8e4`; both
accepted all three).

| Commit | Index | What | Sessions / pieces / diagnostics |
|---|---|---|---|
| `e1ba1f9` | `8fc585617d09` | intended-account run with the new scanner, archive unchanged (adds `code` to each diagnostic) | 41 / 106 / 3 |
| `dcb9586` | `38413b3c0e9a` | `rename` of Session 40's take to `تمرین-من-چهارمضراب-چهارگاه-عبادی.mp4` (preview `c8c77a84974c2484`) | 41 / 106 / 1 |
| `4d570c6` | `153200303541` | `register --piece پیش-درامد-ابوعطا-لطفی --session 41`, no musical fields (preview `4d119eaafd510e4d`) | 41 / 107 / 0 |

- **Session 40:** roster trusted, `پیش-درامد-چهارگاه-فروتن` and
  `چهارمضراب-چهارگاه-عبادی`; `نمونه.mp4` is attributed to both; each score PDF is
  attributed to its own piece; personal takes are membership roles only, never
  resources.
- **Session 41:** roster is `پیش-درامد-ابوعطا-لطفی`, its demonstration is scoped
  to it, and the class recording is kept.
- **Session 42:** absent. No `نت-…` piece exists.

**Unchanged reruns made no commit:**

- the scheduled 00:45 run (new scripts, before the repair);
- a manual intended-account run after the repair ("Index unchanged — no commit");
- the scheduled 01:00 run (Success; next trigger 01:15).

The head stayed `4d570c6` throughout. The NAS clock ran about ten minutes
behind the Mac's.

**Bytes.**

- All eight Session 40/41 media files hash the same before and after, the
  renamed take included (`0839ec841c82…`).
- The whole-archive size+path fingerprint (296 files) differs only by that one
  name and the two CSVs.
- Both CSVs are append-only: the old bytes are an exact prefix, plus one row
  each.
- The Mac's Drive copy converged: both CSVs are byte-identical, the renamed file
  has the same hash, the old name is gone, and there are no conflict copies.

**Not touched:** the 83 older rename-log names not on disk (§"Things sitting
inside…"), the power schedule, the `web` bind mount, `http`'s read on the media
(Web Station serves it), and the empty Session 42 folder.

**Deployed versus the repository.** The NAS runs the four runtime files of
`a4036a9` (hashes above). The repository's later versions add: the runner's
optional validated-hash and lock-token arguments, the publisher's `--expect`
refusal, `published-index` evidence line and pre-write check (`--root`
rescan, archive lock), the publisher seat (a localhost port, optional `PC_INDEX_SEAT_PORT` in
`config.env`, default 47391; one publisher at a time) and its unanswered-write
record `setar-publish-intent.json` in the work folder; the archive-wide lock (`.setar-maintenance.lock` in
the archive root, released by hand only with `release-lock --record`),
writes proved at the write, open-until-observed publication state, restore
preconditions, archive binding and session-folder link refusal in the
maintenance tool. All four files go together: the new runner passes `--root`,
which the new publisher requires. Until the
owner redeploys them, the NAS route has none of these. Redeploying needs, in
the same step, the sudo rule to allow its arguments (the hash and the lock holder) —
`ethan ALL=(setar-indexer) NOPASSWD: /bin/sh /volume1/practice-compass-index/run-setar-index.sh, /bin/sh /volume1/practice-compass-index/run-setar-index.sh *`
— or every apply ends `publish-failed`, reported as unconfirmed (sudo's
refusal is exit 1, no proof by itself; in fact nothing ran), and `retry`
after fixing the rule. After a
redeploy the journal of 2026‑10‑31 is an earlier version's, so `rollback`
refuses it; undo the Session 41 registration by hand like the Session 40
rename below.

**Rollback manifest** (root shell on the NAS; private copies under
`/volume1/@practice-compass-rollback/20261031/`, root-only):

- **Archive declarations.**
  - **Session 41 registration** (the last change): with the deployed
    `a4036a9` tool, run `… rollback` as `ethan` with the same `--state` and
    `PC_MAINT_PUBLISH`. It restores both CSVs from that apply's private copy
    and publishes. With a later tool, restore by hand (steps 1 and 4 below,
    from that apply's own private copy).
  - **Session 40 rename** (`rollback` only undoes the last journaled change, and
    a reverse `rename` is refused as a loop): as `ethan`, in this order.
    1. Put both CSVs back from the private copy in
       `--state/2026-10-31T00-45-36-512Z-c8c77a84974c2484/` by writing a temp
       file beside each and renaming it, never through the Mac.
    2. `mv` the take back to its old name in the same folder.
    3. Check SHA‑256 `0839ec841c82…`.
    4. Run the job through `PC_MAINT_PUBLISH`.

    The same original CSVs also sit in the root-only rollback folder, under
    `archive/`.
- **Index.** Disable task 3 first, or roll the archive back first. Otherwise
  the next tick republishes what the archive says within 15 minutes. Then
  commit an earlier `setar/index.json` forward on `source-index` (for example
  the blob at `c23e808`); never force-push.
- **Task 3.** The same API `set` with `last_work_hour=0` (saved as
  `task3-api-before.json`), then `synoschedtask --sync`. DSM also keeps
  `3.task` copies in `…/synoschedule.d/root/3.backup/`.
- **ACLs.**
  - `synoacltool -add /volume1/homes user:setar-indexer:allow:rwxpdDaARWc--:fd--`
  - `synoacltool -del <PC_ARCHIVE_ROOT> <index of the indexer's read ACE>`
  - `synoacltool -add /volume1/practice-compass-index group:http:allow:rwxpdDaARWc--:fd--`

  The pre-state of each is in `acl-before.txt`.
- **Runtime.** Copy `runtime/*` from the rollback folder back, keeping
  `config.env` as is unless reverting `PC_NODE` too, then run
  `synoacltool -enforce-inherit` on each file.
- **Sudo.** Delete `/etc/sudoers.d/practice-compass-maint`.
  - A DSM update may remove it too. The failure is safe: the job never runs,
    so that attempt publishes nothing, and an apply ends `publish-failed`
    (reported as unconfirmed — an earlier or scheduled write may still land,
    so the branch is not known to be unchanged). Reinstall the one line and
    run `… retry`.

**Still broader than needed (recorded, not changed):** through the runtime
share's inherited ACE, `setar-indexer` can write its own scripts and
`config.env`; it needs write only on `setar-index.json` and the folder. The
root-only rollback folder holds a second copy of `config.env` (the token):
delete `/volume1/@practice-compass-rollback/20261031/` once this repair is
accepted.

## The Setar operator — native rehearsal and rollout (2026‑11‑29, issue #64)

**The connection.** The Mac reaches the NAS as `ethan` over SSH that must
already know its host key (`StrictHostKeyChecking=yes`; `known_hosts` holds
it). Key-only login is refused by the NAS (measured again 2026‑11‑29); the
login this Mac already keeps is its Keychain internet password for the NAS
(account `Ethan`, protocol SMB). `scripts/setar-operator.sh` is its own
`SSH_ASKPASS`: ssh asks it, it asks the Keychain, and the secret travels only
through ssh's pipe — never a file, argument, environment value or log. macOS
may ask the owner once to allow that; another Mac has its own Keychain and
asks again. The Mac's private settings live in
`~/Library/Application Support/PracticeCompass/setar-operator.conf` (mode 600,
`KEY=value`, read never executed; `check` says whether it is complete without
connecting). No credential appears here or in any commit.

**What was rehearsed, measured 2026‑11‑29**, from the INSTALLED app's own entry
(`~/Applications/Setar classes.app/Contents/Resources/setar-operator.sh`),
against a disposable owner-only folder in the NAS home (Linux mode 700, no
ACL, outside every Drive pair and Web Station root) holding a synthetic
archive (`tests/fixtures/setar-lifecycle-source.json`), a private state folder,
this lane's operator and maintenance scripts, and a **substitute publisher**
(a rehearsal `run-setar-index.sh` that records the validated hash and prints
the job's evidence line — never GitHub):

| step | observed |
| --- | --- |
| host-verified SSH through the Keychain | connected as `ethan`; Node 22.23.4 at `/volume1/@appstore/Node.js_v22/usr/local/bin/node` |
| `outstanding` | class 40 (a misnamed file, an unnamed demo), class 41 (a new name) — content hash identical to the Mac's own scan of the same synthetic archive |
| preview → confirm a new piece taught in class 41 | exactly one registry row; roster shown before confirming; published (substitute) and **confirmed** at the scanned digest |
| the same request again | answered from its record (`duplicate`), nothing re-applied |
| a correction whose publication answer is lost | **filed-unconfirmed**; reopened, `status` still unconfirmed; `retry` (publication only) → confirmed; one file renamed, its bytes unchanged, one log row |
| app update, then rollback | the replaced app kept by rename (never deleted), and only when its bundle identifier is this action's; the Mac configuration and the NAS journal unchanged |
| a CHANGED host key (a scratch `known_hosts` holding another key) | "REMOTE HOST IDENTIFICATION HAS CHANGED … strict checking" — refused before any command ran; nothing written |
| a login the Keychain cannot supply | the askpass finds no item; "Permission denied"; nothing written, the journal unchanged |
| cold launch of the installed app | it starts, makes its read-only `status` / `outstanding` calls over SSH, and waits on its first dialog (closed again by the builder; the owner's walkthrough answers it) |

Substitutes, said plainly: the archive is synthetic, the publisher is the
rehearsal runner (no GitHub, no `setar-indexer`, no sudo), and a "lost
connection" is that runner failing once on purpose. The SSH hop, the Keychain
login, the NAS's Node, the maintenance writer, the scanner, the journal and the
installed app are the real ones.

Read-only checks of the PRODUCTION hand-off, the same day: the four runtime
files in `/volume1/practice-compass-index` hash exactly as on `main`
(`publish-setar-index.mjs` f3f15f9f3517, `scan-setar-classes.mjs` e00454df18c8,
`setar-archive-maintenance.mjs` a60a573597c1, `run-setar-index.sh`
a398054a5d07); the operator is not deployed there; the non-executing sudo
listing shows the one rule `(setar-indexer) NOPASSWD: /bin/sh
<runtime>/run-setar-index.sh`. That runtime folder's ACL grants
`setar-indexer` full write, so **the operator and the maintenance code it
imports are never run from it**: a digest check followed by running a
service-writable file proves nothing.

**One release, Mac and NAS together (after the sealed review, 2026‑11‑29).**
`setar-operator.sh install` now installs BOTH halves: it creates a NEW
owner-only folder inside `PC_REMOTE_RELEASES` (which must exist, not be a
link, and be mode 700), streams the four modules into it over the verified
connection, checks their sha256 against the files it installed from, asks the
new release for its `version` (the four digests), establishes the configured
`--state` folder for the archive (refused when another is already
established, and when it holds no journal of this archive unless the owner
declares it new with `PC_NEW_STATE=1` — an empty folder named by mistake is
never bound beside a pending change), then installs the app — recording that `version` line
(`Contents/Resources/release.json`) and the release folder (`release-dir`) —
and switches the whole bundle in one rename. The installed launcher reads
its release folder from that bundle. The replaced app
is kept whole; every release folder stays. Before EVERY change (apply, retry,
resume, rollback-change) the launcher asks the configured release for its
`version` and sends nothing unless it is exactly the recorded one.
Run `sh scripts/setar-operator.sh rollback` from the current reviewed package,
including after restoring an older app. `install` puts the predecessor record in
the candidate bundle at `Contents/Resources/replaced`. It records the kept name,
the pinned NAS release folder and a SHA-256 fingerprint of the Mac bundle's
relative paths, modes and file contents. The same atomic swap makes the candidate
and its record live.

Rollback follows that record and requires both the recorded Mac payload and the
recorded NAS module digests. It also checks that the NAS release can use the
archive and publisher. A missing fingerprint, a linked or changed bundle, or an
unavailable release causes refusal. This includes two-line predecessor records
from previous installers. A first install and an app installed before `8b0c6a1`
have no predecessor record. The supported command refuses in either case, even
with other `(kept …)` bundles available. A restored app can support a further
rollback when its own record is complete.

The private configuration stays byte-for-byte as it was through either outcome.
A predecessor that reads the shared `PC_REMOTE_DIR` is eligible only when that
setting already names its recorded release. The version of the command shipped
inside older apps may still select by filename. Keep using the current package.

A state folder other than the established one is refused for every journal
command, so an empty one can never read as "nothing filed" beside a pending
change. A lost reply to a change is reported as unknown; the next launch
inspects that request first (`resume`) and does only what is left.

**Recover a pending change after a release or Node failure.** Close Setar
classes. Check the Node executable in the private configuration and restore the
original archive and state settings. Run `sh scripts/setar-operator.sh install`
with the installed release's four NAS modules. With a pending note, the
installer checks its destination, the four digests, the existing journal
location and the publisher. It keeps the note through the switch. Reopen Setar
classes to inspect that request and finish its publication. A different release
can be installed after the request is settled.

**Native rehearsal of this round, measured 2026‑11‑29 by the builder** — the
same disposable folder, synthetic archive and substitute publisher as above
(`PC_REMOTE_PUBLISH` names that substitute, since a release folder holds only
the four modules), a new owner-only `releases` folder in it (mode 700, no
ACL), a staged class 42 holding two new names. Every proof after `install`
runs from the INSTALLED app's own launcher. To repeat it on this Mac:

    ssh <rehearsal host> 'mkdir -m 700 <rehearsal folder>/releases'        # once
    # the rehearsal configuration gains PC_REMOTE_RELEASES=<rehearsal folder>/releases
    # and PC_REMOTE_PUBLISH=/bin/sh <rehearsal folder>/runtime/run-setar-index.sh (the substitute)
    sh scripts/setar-operator.sh install          # release + app together
    shasum -a 256 ~/Applications/Setar\ classes.app/Contents/Resources/setar-operator.sh scripts/setar-operator.sh   # equal
    open ~/Applications/Setar\ classes.app        # status, outstanding, then its first question
    sh scripts/setar-operator.sh install          # a second release, so a rollback has a compatible kept app
    sh scripts/setar-operator.sh rollback         # app and release back together
    sh scripts/setar-operator.sh install          # end on HEAD

| step | observed |
| --- | --- |
| `install` (no `PC_NEW_STATE`) | release folder created and digest-verified; the existing state folder (this archive's journal) established; app installed with `release.json` / `release-dir`; `PC_REMOTE_DIR` switched; installed launcher sha256 = the lane's |
| preview → apply a new piece taught in class 42, publication reply lost | `publish-failed`, **filed-unconfirmed**, `next: retry` — one registry row |
| a configuration naming another release (one that answers `version`, and the older runtime that does not) | both refused, "not the one this Mac app was installed with"; nothing published |
| reopen: `resume` | **recognised** → confirmed at the scanned digest; nothing applied again |
| the same request again | `duplicate`, nothing re-applied or published, publication reported as it is NOW (confirmed) |
| `rollback` when the only kept app predates releases | refused: it records no NAS release |
| `retry` and `rollback` with a configuration naming an unreachable host | both refused, "could not be reached"; nothing switched |
| second `install`, then `rollback` | app and its release back together; that release answers exactly as recorded; configuration names it |
| final `install` from HEAD, cold launch of the installed executable | installed launcher = HEAD's; the app ran its read-only `status` and `outstanding` over SSH, then stayed up on its first question (class 42's second name, left open as the staged question for the owner's walkthrough) until stopped; status and outstanding unchanged |

Faults found and fixed in the same commit: the duplicate answer used to carry
the publication recorded at apply time ("unconfirmed" after a confirmed
resume), and the release probe before a change or a rollback conflated an
unreachable NAS with a release that does not answer as recorded (only ssh's
own exit 255 now reads as unreachable). Production, read-only, the same day: the four runtime files
hash exactly as on `main`, the operator is not deployed there, and the sudo
listing shows only the one `run-setar-index.sh` rule.

**Native rehearsal of the second rework, measured 2026‑11‑29 by the builder**
— the same disposable folder, synthetic archive and substitute publisher
(the substitute named by `PC_REMOTE_PUBLISH`, as before). One synthetic file
was staged into class 41 so a new name appears in two classes, and afterwards
one more into class 42 as the owner walkthrough's question. Every step after
`install` ran from the INSTALLED launcher or app.

| step | observed |
| --- | --- |
| `install` from HEAD | release created, digest-verified, state folder established, **publisher preflight passed** (the substitute's paths exist), app switched; installed launcher sha256 = HEAD's |
| `install` with a configuration naming a publisher that is not there | refused at preflight with the NAS's own reason ("names …/no-such-runner.sh, which is not on this NAS") as one JSON line; configuration and installed app unchanged (a release folder was created and is kept, like every release) |
| `outstanding` | the one new name in classes 41 AND 42 |
| register it, taught in 42 → `outstanding` again | **class 41 now asks a roster question** (the registered piece), not a second registration |
| the same request again | duplicate, its own publication: confirmed |
| a roster answer for class 41 whose publication fails once, then the first request again | the first: still confirmed (its own, settled); the second: filed-unconfirmed |
| `resume` of the first while the second is pending | `already-known`; the publisher was NOT called (its log unchanged) |
| the app launched with a pending note for the second request and a configuration naming an older release | the app showed the handshake refusal ("The NAS release is not the one this Mac app was installed with…"); **the note was kept** |
| the app launched again with the real configuration | it inspected that request first and finished ONLY its publication — "Your last change: Published"; the note cleared; one publisher call, at that request's digest |
| `rollback`, then `install` from HEAD again | app and release back together and answering as recorded; ended on HEAD |
| launch of the installed app | its first question: the staged class 42 name, with A new piece / A misspelling of a piece… / Leave it for now (left open for the owner's walkthrough) |
| after the final install, a roster change whose publication failed once, then the app launched | before any question: "A change is waiting to be published" — Finish publishing / Not now; nothing asked over it (closed by the builder; the publication then finished with `retry`, confirmed) |
| launch from Finder (`open`) of the freshly installed build | macOS asked "Allow “Setar classes” to find devices on local networks?" — an OS authorisation for the owner (the build is ad-hoc signed, so an update asks once again); not answered by the builder |

Read-only checks of the PRODUCTION hand-off, the same day: the four runtime
files hash exactly as on `main` (unchanged from the table above), the operator
is not deployed there, and the exact policy query `publisherReady` makes —
`sudo -n -l -u setar-indexer /bin/sh <runtime>/run-setar-index.sh <64 zeros>
preflight`, which lists and never runs — answers 0 (permitted).

Substitutes, said plainly: synthetic archive, substitute publisher (no GitHub,
no `setar-indexer`, no sudo) and a deliberate one-time publisher failure
standing in for a lost reply. Real: the SSH hop and Keychain login, the NAS's
Node, the writer, scanner and journal, the installed launcher and app.

**Rollout (owner-authorised, not done in the lane).** Point the Mac
configuration at the real archive root, at the EXISTING maintenance `--state`
folder (never a new one beside a pending journal — `install` establishes it
once), at a new owner-only `PC_REMOTE_RELEASES` folder in the NAS home (mode
700, no ACL, outside every Drive pair and Web Station root), with
`PC_REMOTE_PUBLISH="sudo -n -u setar-indexer /bin/sh
/volume1/practice-compass-index/run-setar-index.sh"` — the fixed,
validated-hash/holder hand-off, unchanged — then run `install`. The first
genuine Apply is verified through its published digest and a device Refresh.
Until then the installed app's configuration points at the disposable
rehearsal folder, which is the staged example for the owner's walkthrough.

### 30 November rework rehearsal

The installed Mac launcher reached the NAS over host-verified SSH and the existing Keychain login. The rehearsal parent, private state and release directories were owned by the operator, mode 700, with Linux permissions and no Synology ACL. The production runner still had digest prefix `a398054a5d07`. The read-only sudo policy query permitted the expected command.

A fresh synthetic archive under that parent used a substitute publisher which stored the validated digest and deliberately lost its first reply. Apply filed one registration. Status reported publication unconfirmed. A stale journal token and an extra resume parameter were refused. Reopening the request recognised the published digest, and a duplicate request reported the original confirmation. The original walkthrough still offered its class 42 question.

Rollback restored the prior pair with its original confirmed journal. The first reinstall returned an error. Its diagnostic was not captured, but its bundles were: `Setar classes (kept 20261130-052709-42826).app` holds that attempt's freshly built candidate (release `20261130-052709-dd86…`), not the previous app, so the NAS steps passed and only the final `--switch-app` swap failed, leaving the live pair unchanged. The 30 November native test below reproduced that failure and fixed what it left behind. A subsequent install succeeded and the installed launcher matched the lane byte for byte. Its confirmed journal and digest matched the pre-rollback reading. The app cold-launched. This session could not inspect its dialog through desktop automation. The earlier visual rehearsal above and the manual owner walkthrough remain the evidence for recognising the on-screen choice.

A separate Swift controller test compiled the current `run`, `questions`, `confirmAndApply` and receipt functions with scripted answers at `ask` and `op`. It used a temporary Mac support folder and real file operations. An occupied receipt survived a second write. An unwritable receipt stopped after preview. An error after Apply kept the receipt. Switching archive stopped before resume, and returning to the original archive resumed the request without reapplying. Registration with zero unnamed demos reached confirmation directly. With two files in a correction, the observed calls after choosing the first were preview, apply and status. Pending publication stopped the second question.

#### Named native test: a pending receipt survives a failed release handshake

**Run 2026‑11‑30, 18:48–19:10 UTC, by the builder.** The Mac side used a temporary home in which the Keychain login and the host-verified SSH both worked. The NAS side was a new owner-only family, `pc-operator-rehearsal-20261129/family-native-20261130` (mode 700, no ACL). It held a copy of the synthetic archive with its registry reset to the pre-registration bytes (`c425843c…`), new state and releases folders, and the substitute publisher `publish.sh`. That publisher stores the digest it receives, and a `drop` marker makes it lose its reply once. Every row up to the last three ran launcher `f8bc249f2b70`, as installed from the lane's `scripts/` and as committed in `0459b47`. The last two rows ran the final launcher. Each step was driven through the INSTALLED launcher, with the arguments and stdin the app passes. Substitutes: the GUI dialogs. The receipt was written in `notePending`'s exact format and later removed the way `clearPending` removes it. Each row's values were read after the step, with the journal and request book read directly on the NAS. The comparison values are receipt `4698f7d0bc68`, journal `9ba205f7f897`, request book `1ed5b1e1bb6b` and published digest `29315b2483e2`.

| step | observed |
| --- | --- |
| install, new state | the first attempt was refused, "The NAS copy of this release does not match these files": the four copies were byte-exact, but the NAS closed the read-back connection (`Connection closed by … port 22`, after about 3 minutes), so nothing was switched. The retry installed release `184843-hRmf` |
| preview + receipt + apply (register the class 41 name), reply lost | `publish-failed` / `filed-unconfirmed`, `contentHash 29315b24…`; the publisher holds that digest; `status` of the request reports the same |
| one module in `184843-hRmf` changed, then `resume` | "The NAS release is not the one this Mac app was installed with…"; all comparison values and the binding unchanged |
| `rollback` with the receipt present | "A change is pending. Repair the installed pair…"; unchanged |
| `install` while a process holds the app's lock with `flock(2)`, as the app does | "Setar classes is open. Close it before switching releases."; unchanged |
| `install` with `PC_REMOTE_NODE` naming no Node | "The new NAS release did not answer; the app was not changed."; a new release folder kept, everything else unchanged |
| `install` from a copy whose scanner differs | the first attempt failed on a dropped copy connection ("Copying scan-setar-classes.mjs to the NAS failed…"). The retry refused with "Use the four NAS modules from the installed release to recover this change. The app and recovery note were kept."; unchanged |
| `install` from the matching source with the live app made unswappable (`chflags uchg`) | "The installed app could not be switched…"; binding unchanged; the candidate is now `Setar classes (not installed …).app` (see below) |
| `install` from the matching source | switched to a fresh release, `190703-0rOT`; the previous app kept with `hRmf`; receipt, journal and request book identical to the comparison values |
| `resume` with the receipt's identifiers | `resumed: recognised`, `publication: confirmed` at `29315b24…`; the publisher's stored digest unchanged and its drop marker not re-armed |
| the same `resume` again | `resumed: already-known`, `state: confirmed` |
| receipt cleared, `rollback` while `hRmf`'s module is still changed | "The kept app's NAS release no longer answers as recorded; nothing was changed." |
| that module restored, `rollback` | restored the `hRmf` pair; the `not installed` candidate was not considered |
| `rollback` again | **went forward** to `0rOT`: the swap had left the pair it replaced at the newest kept path |
| with the final launcher (`0d76199e7167`): `rollback` | restored `hRmf`; the replaced `0rOT` app is now `Setar classes (rolled back …).app` |
| `rollback` again | "There is no kept Setar classes app to put back."; nothing changed |

**What it found.** `rollback` takes the newest `kept` path, and two things could put a pair there that was never the prior one. A failed install swap left its never-installed candidate there; that is the 30 November reinstall failure above, still on disk. A rollback's own swap left the pair it had just replaced there, so a second rollback went forward again. That has been true since `7c6a4bc` replaced the earlier `(rolled back …)` rename with the atomic swap. `install` now renames a candidate that never switched to `(not installed …)`, and `rollback` renames the replaced pair to `(rolled back …)`. Both renames were observed above, along with the rollbacks that followed. The NAS also twice closed an SSH connection after a stall of about three minutes, and both times the launcher refused safely, before any switch.

**Recovered earlier attempt.** `family-y45oldps` (16:58–17:17, 30 November) and the Mac home `$TMPDIR/bd19-operator-home-lz6iria1` hold an earlier, unrecorded attempt at this test. It has a changed scanner in its first release, a different-digest release and three matching ones, and its journal is `published`. Its receipt was never cleared, and nothing it observed was recorded, so the run above is the evidence.

**Not covered.** The owner-walkthrough app in the real home still runs the launcher installed at 05:32 on 30 November. Reinstalling it from the lane needs the owner's go-ahead. The real GUI dialogs were not driven here; the Swift controller test above covers the receipt logic. Production was not touched.

Portable proof: "a pending recovery note survives every refused release switch before any connection" (`tests/setar-operator.test.ts`) runs the four pending-note gates of the shell, plus a control that reaches the NAS step. It needs macOS's `lockf` and `plutil`, so it runs in the Mac Check and is skipped on ubuntu CI.

#### Named test and native run: a release rollback restores only the pair the live app replaced

**What was wrong.** Rollback chose the newest `(kept …)` name. Best-effort steps wrote those names, before the swap or after it. An interrupted or failed install, or a relabel after a rollback that failed, could put a pair that was never the prior one at that name. Moving the clock back could rank an older pair first. Matching NAS digests prove nothing, because every release built from the same files answers `version` identically. The rule is now in the rollback paragraph above: the live app's own record, committed by the swap.

**Portable proof.** The named test “a release rollback restores only the pair the live app replaced” (`tests/setar-operator.test.ts`) runs in the Mac Check and is skipped on ubuntu CI. Substitute: the launcher copy's `/usr/bin/ssh` runs each remote command locally, against releases holding the real four modules under the real Node. The swap is the real compiled `--switch-app`. It also writes records naming another release, a path, a gone bundle and a foreign bundle; each is refused with nothing changed. Run against the 7902aa0 launcher, the first rollback activated the never-installed candidate.

**Native run, 2026‑11‑30, 20:19–20:20 UTC, by the builder.**

- **Launcher.** This lane's `scripts/setar-operator.sh` (sha256 `5b7dc68f4234`), with real `/usr/bin/ssh` and the Keychain login.
- **Mac.** A temporary home whose `Library/Keychains` links to the owner's. The first attempt, without that link, waited at the Keychain lookup before any NAS step. It was stopped, and nothing had switched.
- **NAS.** A new owner-only family, `pc-operator-rehearsal-20261129/family-rollback-20261130` (mode 700, no ACL), with a copy of the synthetic archive, new state and releases folders, and the substitute `publish.sh`. No change was applied, so the substitute was only checked, never run.
- **Tree.** The sha256 of every file in a bundle.

| step | observed |
| --- | --- |
| `install` (A, first, `PC_NEW_STATE=1`) | release `201932-SY9QpoWN`; tree `77affae98f2b`; no `replaced` record (nothing before it) |
| `install` (B) | release `201937-WEcdEfT2`. B's record names `Setar classes (kept 20261130-201937-12252).app` and A's release. **The real swap left A there unchanged, tree `77affae98f2b`.** |
| `install` (D) with the live app `chflags uchg` | "The installed app could not be switched…". B stayed live. D's candidate (release `201945-NstImLi1`) was relabelled `(not installed …)`, then moved by hand to `(kept 99991231-235959-1)`, the newest kept name, as an interrupted install leaves it |
| the three releases' `version`, read on the NAS | identical (`2b6998778de4`): D's never-installed release passes every NAS check |
| `rollback` | restored A (`{"release":"…201932-SY9QpoWN"}`), live tree `77affae98f2b`. B was relabelled `(rolled back …)`. D was not considered. |
| `rollback` again | "The installed app records no pair it replaced…; nothing was changed." All three bundles were unchanged. |

**Production**, read-only, the same day: the four runtime files still hash `f3f15f9f3517`, `e00454df18c8`, `a60a573597c1` and `a398054a5d07`, and the operator is not deployed there.

**The owner's real home** was read only. Its live app (installed 05:32) has no `replaced` record, so this launcher's `rollback` there refuses. Neither `(kept 20261130-052709-42826)`, the never-installed bundle, nor any older kept bundle can be reached. Rollback becomes available after the next owner-approved `install`.

**Not repeated:** the clock reversal, an older-launcher predecessor and an undone relabel after a rollback. The named test covers them with the same swap, and the SSH hop does not change which bundle is chosen.

#### Native rollback verification after binding the Mac payload

On 30 November 2026, 22:24–22:27 UTC, the builder ran launcher
`614cea8f12d3` from this lane in a temporary Mac home. Its unmodified
SSH command used strict host-key checking and the existing Keychain login.
The existing authenticated socket was used to stage and independently check
`pc-operator-rehearsal-20261129/rollback-payload-6BOE2E5y`. The stage,
state and release directories were owned by the operator, mode 700, with
Linux permissions and no Synology ACL. The archive was a synthetic copy.
The substitute publisher was checked by preflight and was never invoked.

| Step | Observed |
| --- | --- |
| Install pre-record A from `7902aa0`, then install B from this rework | A was `20261130-222408-dgfXFw6k`, B was `20261130-222547-ld5mPg4U`. Their NAS `version` responses matched (`2b6998778de4`). B's installed launcher reached its release over SSH. A's kept tree matched its original paths, modes and bytes. |
| Change A's kept launcher, leaving its identifier and release files intact | A brief connection failure refused without a switch. On resuming with the same pair, rollback refused the changed Mac payload. Both trees and the config matched the pre-attempt snapshot (`f3c7472fb94c`). |
| Restore A's launcher bytes, then make live B immutable with `chflags uchg` | The real rename failed. Both trees and config matched the pre-attempt snapshot (`dacd5ffa7430`). |
| Clear the flag and roll back | A was restored. The independently measured live tree matched A before the upgrade (`fded85848716`), and A's installed launcher reached its recorded NAS release over SSH. The shared config hash stayed `5ee51d778e60` for the entire run. |
| Put B at a newer `(kept …)` path and invoke rollback from the current package again | The supported entry refused because restored A had no predecessor record. The full shelf matched before and after (`a3a8438510d6`). |

This run exercised the genuine pre-record launcher with an embedded NAS binding.
The named Mac test covers the config-dependent predecessor and linked paths.
The earlier production read-only hand-off and pending-publication rehearsals
remain the evidence for those boundaries. All writes in this run were confined
to the disposable Mac home and NAS stage.
