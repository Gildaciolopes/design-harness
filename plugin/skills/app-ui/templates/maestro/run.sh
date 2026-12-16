#!/bin/bash
# usage: run.sh <stack> [flow.yaml ...]
#   stack:    swiftui | uikit | compose | flutter | expo | rn   (edit the case below)
#   PLATFORM: ios (default) | android
#   DEVICE:   simulator UDID or adb serial (optional; one booted device is used otherwise)
# Flows default to <this dir>/0*.yaml. PNGs end up in <project>/design/shots/maestro/<stack>-<platform>/.
# Project root = git toplevel, else two levels above this dir (shared/maestro -> root). Override with ROOT=.
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="${ROOT:-$(git -C "$HERE" rev-parse --show-toplevel 2>/dev/null || echo "$HERE/../..")}"
cd "$ROOT" || exit 1

# Maestro needs JDK 17.
if [ -z "$JAVA_HOME" ] || ! "$JAVA_HOME/bin/java" -version 2>&1 | grep -q '"17'; then
  for c in /opt/homebrew/opt/openjdk@17 /usr/local/opt/openjdk@17 "$(/usr/libexec/java_home -v 17 2>/dev/null)" /usr/lib/jvm/java-17-openjdk*; do
    [ -x "$c/bin/java" ] && { export JAVA_HOME="$c"; break; }
  done
fi
export PATH="${JAVA_HOME:+$JAVA_HOME/bin:}$PATH:$HOME/Library/Android/sdk/platform-tools"

PLATFORM=${PLATFORM:-ios}
STACK=$1; shift
# PLACEHOLDER: one app id per stack (they often differ when each stack is a separate project)
case $STACK in
  swiftui|uikit)  APP_ID=com.example.app ;;
  compose)        APP_ID=com.example.app ;;
  flutter)        APP_ID=com.example.app ;;
  expo|rn)        APP_ID=com.example.app ;;
  *) echo "usage: run.sh <stack> [flows]  (edit the stack list in run.sh)"; exit 2 ;;
esac

SHOTS="$ROOT/design/shots/maestro/${STACK}-${PLATFORM}"; mkdir -p "$SHOTS"
TMP=$(mktemp -d "${TMPDIR:-/tmp}/maestro-${STACK}-XXXXXX")   # unique per run: parallel agents collide on shared paths
trap 'rm -rf "$TMP"' EXIT

# Work on a copy of the flows so per-platform patches never touch the source.
mkdir -p "$TMP/flows/lib"
cp "$HERE"/0*.yaml "$TMP/flows/"; cp "$HERE"/lib/*.yaml "$TMP/flows/lib/"

A="adb ${DEVICE:+-s $DEVICE}"
if [ "$PLATFORM" = android ]; then
  # Wait-only start: the app is launched and seeded by seed_and_launch below.
  cat > "$TMP/flows/lib/start.yaml" <<'YAML'
appId: ${APP_ID}
---
- extendedWaitUntil:
    visible: "Home title.*"          # PLACEHOLDER: same as lib/start.yaml
    timeout: 60000
- extendedWaitUntil:
    visible: "(?s)Add item.*"        # (?s): Flutter/Android merges a field hint with a sibling button label across newline
    timeout: 20000
YAML
  # Back label differs per platform (iOS "Back to X", Android "Navigate up"/"Back"): use a regex
  # alternation in flows, e.g. tapOn: "(Back|Navigate up)". Per-stack label patches go here
  # (sed on "$TMP"/flows/0*.yaml) instead of forking the flows.
fi

seed_and_launch() {   # Android only: seed outside Maestro (clearState would wipe flag files)
  $A shell am force-stop "$APP_ID"
  case $STACK in
    compose)  # intent extra read in MainActivity; values with spaces need double quoting: --es k "'a b'"
      $A shell pm clear "$APP_ID" >/dev/null
      $A shell am start -n "$APP_ID/.MainActivity" --ez seed true >/dev/null ;;
    flutter)  # flags file in the app data dir, read at startup (debug builds only: run-as)
      $A shell pm clear "$APP_ID" >/dev/null
      $A shell am start -n "$APP_ID/.MainActivity" >/dev/null
      for _ in $(seq 1 60); do $A shell run-as "$APP_ID" ls app_flutter 2>/dev/null | grep -q . && break; sleep 3; done
      $A shell am force-stop "$APP_ID"
      printf 'SEED=true\n' | $A shell "run-as $APP_ID sh -c 'cat > app_flutter/flags.txt'"
      $A shell am start -n "$APP_ID/.MainActivity" >/dev/null ;;
    expo|rn)  # prefer a Release build with EXPO_PUBLIC_SEED=1 baked in; then just launch.
      # Dev client alternative: Metro with the env + adb reverse + deep link:
      #   $A reverse tcp:8081 tcp:8081
      #   $A shell am start -a android.intent.action.VIEW -d "exp+<slug>://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"
      $A shell pm clear "$APP_ID" >/dev/null
      $A shell am start -n "$APP_ID/.MainActivity" >/dev/null ;;
    *) $A shell pm clear "$APP_ID" >/dev/null; $A shell monkey -p "$APP_ID" 1 >/dev/null ;;
  esac
}

flows=("$@"); [ ${#flows[@]} -eq 0 ] && flows=("$TMP"/flows/0*.yaml)
rc=0
for f in "${flows[@]}"; do
  [ -f "$TMP/flows/$(basename "$f")" ] && f="$TMP/flows/$(basename "$f")"
  name=$(basename "$f" .yaml); echo "== $STACK/$PLATFORM $name"
  [ "$PLATFORM" = android ] && seed_and_launch
  out="$TMP/out-$name"   # unique --test-output-dir per run (default ~/.maestro/tests collides)
  maestro ${DEVICE:+--device "$DEVICE"} test --test-output-dir "$out" \
    -e APP_ID="$APP_ID" -e STACK="$STACK" -e PLATFORM="$PLATFORM" "$f" || rc=1
  # takeScreenshot is sandboxed to the output dir: collect the PNGs.
  find "$out" -path '*takeScreenshot*' -name '*.png' -exec cp {} "$SHOTS/" \; 2>/dev/null
done
echo "shots: $SHOTS"; exit $rc
