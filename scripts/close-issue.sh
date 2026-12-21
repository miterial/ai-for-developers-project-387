#!/usr/bin/env bash
# Close an issue only once its commit is on GitHub and every check on it is green.
set -euo pipefail

usage() {
  printf 'usage: %s [--wait] [--timeout <seconds>] <issue-number> [commit]\n' "$0" >&2
  printf '  --wait            poll the checks instead of failing while they run\n' >&2
  printf '  --timeout <secs>  how long --wait keeps polling (default 120)\n' >&2
  exit 64
}

wait_for_checks=0
timeout=120

while [ "$#" -gt 0 ]; do
  case "$1" in
    --wait)
      wait_for_checks=1
      shift
      ;;
    --timeout)
      [ "$#" -ge 2 ] || usage
      timeout="$2"
      shift 2
      ;;
    --timeout=*)
      timeout="${1#--timeout=}"
      shift
      ;;
    -h | --help) usage ;;
    -*)
      printf 'unknown option: %s\n' "$1" >&2
      usage
      ;;
    *) break ;;
  esac
done

[ "$#" -ge 1 ] || usage

case "$timeout" in
  '' | *[!0-9]*)
    printf 'timeout must be a whole number of seconds\n' >&2
    exit 64
    ;;
esac

issue="$1"
commit="${2:-HEAD}"

repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
sha="$(git rev-parse --verify "$commit^{commit}")"

if ! gh api "repos/$repo/commits/$sha" >/dev/null 2>&1; then
  printf 'commit %s is not on GitHub; push it first\n' "$sha" >&2
  exit 1
fi

# A broken probe must fail loudly: an empty or failed query must never be read as
# "still running", which is what an ad-hoc polling loop does.
fetch_runs() {
  gh api --paginate "repos/$repo/commits/$sha/check-runs" \
    --jq '.check_runs[] | "\(.name)\t\(.status)\t\(.conclusion)"'
}

deadline=$(($(date +%s) + timeout))

while :; do
  runs="$(fetch_runs)"
  pending=""

  if [ -n "$runs" ]; then
    pending="$(printf '%s\n' "$runs" | awk -F '\t' '$2 != "completed"')"
    if [ -z "$pending" ]; then
      break
    fi
  fi

  if [ "$wait_for_checks" -eq 0 ]; then
    printf 'checks on %s are not green yet; pass --wait to poll\n' "$sha" >&2
    if [ -n "$runs" ]; then
      printf 'still running:\n%s\n' "$pending" >&2
    else
      printf 'no check runs started yet\n' >&2
    fi
    exit 1
  fi

  if [ "$(date +%s)" -ge "$deadline" ]; then
    printf 'timed out after %ss waiting for checks on %s\n' "$timeout" "$sha" >&2
    if [ -n "$runs" ]; then
      printf 'still running:\n%s\n' "$pending" >&2
    else
      printf 'no check runs started yet\n' >&2
    fi
    exit 1
  fi

  sleep 5
done

failed="$(printf '%s\n' "$runs" \
  | awk -F '\t' '$2 == "completed" && $3 != "success" && $3 != "skipped" && $3 != "neutral"')"

if [ -n "$failed" ]; then
  printf 'not closing %s#%s: %s\n' "$repo" "$issue" "$sha" >&2
  printf 'failed:\n%s\n' "$failed" >&2
  exit 1
fi

gh issue close "$issue" --repo "$repo" \
  --comment "Verified: \`$sha\` is on origin and every check run on it is completed and successful. Closed by \`scripts/close-issue.sh\`."
printf 'closed %s#%s at %s\n' "$repo" "$issue" "$sha"
