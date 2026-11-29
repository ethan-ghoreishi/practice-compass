#!/bin/sh
# The Mac half of the "Setar classes" action.
#
#   setar-operator.sh outstanding|preview|apply|status|retry   JSON on stdin → JSON on stdout
#   setar-operator.sh install    build and install "Setar classes.app" (the one it replaces is kept, renamed)
#   setar-operator.sh rollback   put the most recent kept app back (the current one is kept, renamed)
#
# Nothing is ever deleted: every replaced app is renamed aside with its time.
#
# It runs ONE fixed command on the NAS — setar-operator.mjs, beside the
# maintenance tool — over SSH that must already know the NAS's host key
# (StrictHostKeyChecking=yes: a new or changed key fails, never accepted). The
# login is the one this Mac already keeps in its Keychain: ssh asks this same
# script for it (SSH_ASKPASS), and the script asks the Keychain, so the
# secret travels only through ssh's own pipe — never into a file, an argument,
# the environment or a log. macOS may ask the owner once to allow that.
#
# Everything untrusted (a filename, a piece key, a choice) goes over stdin as
# JSON; the remote command line is built only from the private configuration
# and a fixed command word.
#
# Private configuration (owner-controlled, never committed), one KEY=value per line:
#   ~/Library/Application Support/PracticeCompass/setar-operator.conf
#   PC_NAS_HOST  PC_NAS_ACCOUNT  PC_KEYCHAIN_ACCOUNT  PC_REMOTE_NODE  PC_REMOTE_DIR  PC_ARCHIVE_ROOT  PC_STATE_DIR
#   PC_REMOTE_PUBLISH (optional: the publish command, e.g. the one-command sudo rule; absent = the runner beside the scripts)
set -eu

CONF="${PC_OPERATOR_CONF:-$HOME/Library/Application Support/PracticeCompass/setar-operator.conf}"
refuse() { printf '{"refused":true,"error":"%s"}\n' "$1"; exit 2; }

# KEY=value lines only, known keys only — the configuration is read, never executed.
load_conf() {
  [ -f "$CONF" ] || refuse "This Mac has no Setar operator configuration yet. Install it first (setar-operator.sh install)."
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in
      ''|'#'*) ;;
      PC_NAS_HOST=*|PC_NAS_ACCOUNT=*|PC_KEYCHAIN_ACCOUNT=*|PC_REMOTE_NODE=*|PC_REMOTE_DIR=*|PC_ARCHIVE_ROOT=*|PC_STATE_DIR=*|PC_REMOTE_PUBLISH=*)
        key=${line%%=*}; value=${line#*=}; export "$key=$value" ;;
      *) refuse "The operator configuration has a line it does not understand." ;;
    esac
  done < "$CONF"
  for k in PC_NAS_HOST PC_NAS_ACCOUNT PC_KEYCHAIN_ACCOUNT PC_REMOTE_NODE PC_REMOTE_DIR PC_ARCHIVE_ROOT PC_STATE_DIR; do
    eval "[ -n \"\${$k:-}\" ]" || refuse "The operator configuration lacks $k."
  done
}

# Single-quote one value for the remote shell.
q() { printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")"; }

# ssh asks for the password: answer from the Keychain, on ssh's pipe only.
if [ "${PC_OPERATOR_ASKPASS:-}" = 1 ]; then
  exec /usr/bin/security find-internet-password -s "$PC_NAS_HOST" -a "$PC_KEYCHAIN_ACCOUNT" -w
fi

cmd="${1:-}"
case "$cmd" in
  outstanding|preview|apply|status|retry)
    load_conf
    remote="$(q "$PC_REMOTE_NODE") $(q "$PC_REMOTE_DIR/setar-operator.mjs") --root $(q "$PC_ARCHIVE_ROOT") --state $(q "$PC_STATE_DIR") $cmd"
    # Production publishes through the job's own account by the fixed sudo rule (docs/nas-topology.md).
    if [ -n "${PC_REMOTE_PUBLISH:-}" ]; then remote="PC_MAINT_PUBLISH=$(q "$PC_REMOTE_PUBLISH") $remote"; fi
    PC_OPERATOR_ASKPASS=1 SSH_ASKPASS="$0" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}" \
      exec /usr/bin/ssh -T -o StrictHostKeyChecking=yes -o BatchMode=no -o ConnectTimeout=15 \
        -o PreferredAuthentications=keyboard-interactive,password -o NumberOfPasswordPrompts=1 \
        "$PC_NAS_ACCOUNT@$PC_NAS_HOST" "$remote"
    ;;
  install)
    here=$(cd "$(dirname "$0")" && pwd)
    apps="$HOME/Applications"; app="$apps/Setar classes.app"; stamp=$(date +%Y%m%d-%H%M%S)
    work=$(mktemp -d)
    mkdir -p "$work/Setar classes.app/Contents/MacOS" "$work/Setar classes.app/Contents/Resources"
    /usr/bin/swiftc -O -o "$work/Setar classes.app/Contents/MacOS/Setar classes" "$here/setar-operator.swift"
    cp "$here/setar-operator.sh" "$work/Setar classes.app/Contents/Resources/setar-operator.sh"
    chmod 755 "$work/Setar classes.app/Contents/Resources/setar-operator.sh"
    cat > "$work/Setar classes.app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Setar classes</string>
  <key>CFBundleDisplayName</key><string>Setar classes</string>
  <key>CFBundleIdentifier</key><string>local.practice-compass.setar-classes</string>
  <key>CFBundleExecutable</key><string>Setar classes</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
    mkdir -p "$apps"
    # The app it replaces is kept, whole, for `rollback` — and only when it is provably THIS action
    # (its bundle identifier), never because of its name; the configuration and the NAS state are never touched.
    if [ -d "$app" ]; then
      [ "$(/usr/bin/defaults read "$app/Contents/Info" CFBundleIdentifier 2>/dev/null)" = local.practice-compass.setar-classes ] ||
        refuse "Something else is installed as Setar classes.app; it was left as it is."
      mv -n "$app" "$apps/Setar classes (kept $stamp).app"
    fi
    mv -n "$work/Setar classes.app" "$app"
    printf '{"installed":"%s"}\n' "$app"
    ;;
  rollback)
    apps="$HOME/Applications"; app="$apps/Setar classes.app"; stamp=$(date +%Y%m%d-%H%M%S)
    kept=$(ls -d "$apps"/"Setar classes (kept "*").app" 2>/dev/null | sort | tail -n 1)
    [ -n "$kept" ] || refuse "There is no kept Setar classes app to put back."
    ours() { [ "$(/usr/bin/defaults read "$1/Contents/Info" CFBundleIdentifier 2>/dev/null)" = local.practice-compass.setar-classes ]; }
    ours "$kept" || refuse "The kept copy is not this action; nothing was changed."
    if [ -d "$app" ]; then
      ours "$app" || refuse "Something else is installed as Setar classes.app; it was left as it is."
      mv -n "$app" "$apps/Setar classes (rolled back $stamp).app"
    fi
    mv -n "$kept" "$app"
    printf '{"restored":"%s"}\n' "$app"
    ;;
  *) refuse "Use outstanding, preview, apply, status, retry, install or rollback." ;;
esac
