#!/usr/bin/env bash
# Runs inside reactivecircus/android-emulator-runner after the emulator has booted:
# prepares the device, waits for it to settle, runs the tests and saves device logs on failure.
set -uo pipefail

TEST_TYPE="${TEST_TYPE:-e2e}"
SETTLE_TIMEOUT="${SETTLE_TIMEOUT:-150}"
# Default off: QA Shop works offline, and the confirmation screen embeds a live third-party web page
# whose constant redraws stop Android's UI reader from ever seeing an idle screen on a slow emulator.
export DEVICE_NETWORK="${DEVICE_NETWORK:-off}"
LOG_DIR="test-results/device-logs"
mkdir -p "$LOG_DIR"

set_network() {
  adb shell svc wifi "$1" || true
  adb shell svc data "$1" || true
}

echo "::group::Prepare emulator"
adb wait-for-device
# Keep the screen on and unlocked for the whole run.
adb shell svc power stayon true
adb shell settings put system screen_off_timeout 2147483647
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard || adb shell input keyevent 82

if [ "$DEVICE_NETWORK" = "off" ]; then
  echo "Switching device network off (DEVICE_NETWORK=off); @network tests will be skipped."
  set_network disable
  # Restore it when the script ends, so a local run doesn't leave the emulator offline.
  trap 'set_network enable' EXIT
fi

# Right after boot Android keeps the CPU busy (dex optimisation, background jobs). On a small CI
# runner with software rendering that starves System UI and triggers "System UI isn't responding"
# dialogs, so wait until the load average drops below the number of emulator CPU cores.
cores=$(adb shell nproc | tr -d '\r')
echo "Waiting up to ${SETTLE_TIMEOUT}s for the 1-minute load average to drop below ${cores} (CPU cores)..."
deadline=$((SECONDS + SETTLE_TIMEOUT))
while (( SECONDS < deadline )); do
  load=$(adb shell cat /proc/loadavg | awk '{print $1}')
  echo "  load average: ${load}"
  if awk -v l="$load" -v c="$cores" 'BEGIN { exit !(l < c) }'; then
    echo "Emulator settled."
    break
  fi
  sleep 10
done
adb logcat -c || true
echo "::endgroup::"

npx mobilewright test --grep "@${TEST_TYPE}"
status=$?

if [ "$status" -ne 0 ]; then
  echo "::group::Device diagnostics (saved to ${LOG_DIR})"
  adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' | tee "${LOG_DIR}/focused-window.txt" || true
  adb logcat -d > "${LOG_DIR}/logcat.txt" || true
  grep -E "ANR in|isn't responding" "${LOG_DIR}/logcat.txt" | tee "${LOG_DIR}/anr.txt" || true
  adb exec-out screencap -p > "${LOG_DIR}/final-screen.png" || true
  echo "::endgroup::"
fi
exit "$status"
