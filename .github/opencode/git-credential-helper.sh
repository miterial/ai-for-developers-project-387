#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${GH_TOKEN:-}" ]]; then
  exit 1
fi

case "${1:-}" in
  get)
    printf '%s\n' 'username=x-access-token'
    printf 'password=%s\n' "$GH_TOKEN"
    ;;
  store | erase)
    ;;
  *)
    exit 1
    ;;
esac
