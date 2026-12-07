#!/usr/bin/env bash
# Push this repo's full history to https://github.com/gianpaj/github-star-race
# Usage:
#   GITHUB_TOKEN=ghp_xxx ./scripts/publish-to-github.sh
# Token needs `repo` (or Contents + Metadata) on that repository.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${GITHUB_TOKEN:-}" ]]; then
  echo "Set GITHUB_TOKEN to a GitHub PAT that can push to gianpaj/github-star-race" >&2
  exit 1
fi

REMOTE_URL="https://x-access-token:${GITHUB_TOKEN}@github.com/gianpaj/github-star-race.git"

if git remote get-url github >/dev/null 2>&1; then
  git remote set-url github "$REMOTE_URL"
else
  git remote add github "$REMOTE_URL"
fi

git push -u github main

# Set default branch to main
curl -sS -X PATCH \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  https://api.github.com/repos/gianpaj/github-star-race \
  -d '{"default_branch":"main"}' | head -c 400
echo

# Scrub token from remote URL after push
git remote set-url github https://github.com/gianpaj/github-star-race.git
echo "Pushed. Repo: https://github.com/gianpaj/github-star-race"
echo "HEAD: $(git rev-parse HEAD)"
