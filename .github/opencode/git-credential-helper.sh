#!/usr/bin/env bash
set -euo pipefail

token="${AGENT_GITHUB_TOKEN:-}"
if [[ -z "$token" ]]; then
  exit 1
fi

case "${1:-}" in
  get)
    printf '%s\n' 'username=x-access-token'
    printf 'password=%s\n' "$token"
    ;;
  store | erase)
    ;;
  *)
    exit 1
    ;;
esac
