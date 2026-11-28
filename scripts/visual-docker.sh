#!/usr/bin/env bash
# Runs the visual tests inside the official Playwright Linux image, so screenshots
# are rendered exactly like in CI (fonts and anti-aliasing differ between macOS, Windows and Linux).
#
#   bash scripts/visual-docker.sh                       # compare against baselines
#   bash scripts/visual-docker.sh --update-snapshots    # write new baselines
#
# The app under test is the pinned image from package.json "appUnderTest" (override with APP_IMAGE).
# Both containers share a private Docker network; the tests reach the app at http://qa-playground:8080.
# (Not "app": .app is a real TLD on Chrome's HSTS preload list, so http://app would be forced to HTTPS.)
# With BASE_URL set, no app container is started and the tests use that URL instead.
set -euo pipefail

TESTS_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$TESTS_ROOT"

# Load .env like playwright.config.ts does: variables already set in the shell win.
if [ -f .env ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in ''|'#'*) continue ;; esac
    key="${line%%=*}"; value="${line#*=}"
    value="${value%\"}"; value="${value#\"}"
    # only if the shell hasn't set it at all — an explicitly empty value (BASE_URL=) also wins
    [ -z "${!key+set}" ] && [ -n "$value" ] && export "$key=$value"
  done < .env
fi

PW_VERSION="$(node -p "require('@playwright/test/package.json').version")"
PW_IMAGE="mcr.microsoft.com/playwright:v${PW_VERSION}-noble"
APP_IMAGE="${APP_IMAGE:-$(node -p "const a=require('./package.json').appUnderTest; a.image + ':' + a.version")}"
NETWORK="qa-visual-$$"
APP_CONTAINER="qa-visual-app-$$"

cleanup() {
  docker rm -f "$APP_CONTAINER" >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker network create "$NETWORK" >/dev/null

if [ -z "${BASE_URL:-}" ]; then
  echo "▶ App under test: ${APP_IMAGE}"
  docker run -d --rm --name "$APP_CONTAINER" --network "$NETWORK" --network-alias qa-playground "$APP_IMAGE" >/dev/null
  # Wait for the image's own HEALTHCHECK to report healthy
  for _ in $(seq 1 30); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' "$APP_CONTAINER" 2>/dev/null)" = "healthy" ] && break
    sleep 1
  done
  BASE_URL="http://qa-playground:8080"
fi

echo "▶ Tests in ${PW_IMAGE} against ${BASE_URL}"
docker run --rm --ipc=host \
  --network "$NETWORK" \
  -v "$TESTS_ROOT":/work \
  -v qa-pw-tests-modules:/work/node_modules \
  -w /work \
  -e VISUAL=1 \
  -e BASE_URL="$BASE_URL" \
  ${NODE_TLS_REJECT_UNAUTHORIZED:+-e NODE_TLS_REJECT_UNAUTHORIZED} \
  "$PW_IMAGE" \
  bash -c 'npm ci --no-audit --no-fund --loglevel=error && npx playwright test "$@"' _ "$@"
