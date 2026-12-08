#!/usr/bin/env bash
# Builds the app's .env for a release build or an OTA update.
#
# MOBILE_ENV_PRODUCTION (all the settings) comes in as ENV_FILE. Any of the
# settings below can also be its own GitHub secret: when one is set, it
# replaces that line, so one setting can change without re-pasting the lot.
# Then it checks nothing the app needs is missing, and stops the run if so
# (an update without them would break the app for everyone). Only setting
# names are printed, never values.
set -euo pipefail

printf '%s\n' "${ENV_FILE:-}" > .env

for name in BASE_URL WEB_APP_URL ONESIGNAL_APP_ID GOOGLE_WEB_CLIENT_ID GOOGLE_IOS_CLIENT_ID; do
  value="${!name:-}"
  if [ -n "$value" ]; then
    grep -v "^${name}=" .env > .env.tmp || true
    printf '%s=%s\n' "$name" "$value" >> .env.tmp
    mv .env.tmp .env
    echo "Using the $name secret"
  fi
done

setting() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2- || true; }

# The app's build refuses any setting it imports that isn't in .env at all
# (react-native-dotenv, allowUndefined: false). Every setting declared in
# env.d.ts gets a line: optional ones left out are added blank, with a warning.
# Required ones are still checked below.
for name in $(grep -oE 'export const [A-Z0-9_]+' env.d.ts | awk '{print $3}'); do
  if ! grep -qE "^${name}=" .env; then
    printf '%s=\n' "$name" >> .env
    echo "::warning::$name isn't set: added blank"
  fi
done

missing=0
for name in BASE_URL WEB_APP_URL GOOGLE_WEB_CLIENT_ID USER_AUTH_STORAGE_ID USER_AUTH_STORAGE_KEY; do
  if [ -z "$(setting "$name")" ]; then
    echo "::error::$name is missing: add it to MOBILE_ENV_PRODUCTION (or as its own secret where supported)"
    missing=1
  fi
done
case "$(setting BASE_URL)" in
  https://*) ;;
  "") ;;
  *) echo "::error::BASE_URL must start with https://"; missing=1 ;;
esac
if [ -z "$(setting ONESIGNAL_APP_ID)" ]; then
  echo "::warning::ONESIGNAL_APP_ID is empty: phone notifications stay off"
fi
exit $missing
