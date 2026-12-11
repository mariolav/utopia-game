#!/bin/bash
set -e

cd /Volume1/public/docker/utopia

git_cmd() {
  docker run --rm -it \
    -v /Volume1/public/docker/utopia:/git \
    -w /git \
    alpine/git -c safe.directory=/git "$@"
}

echo "=== Pending changes ==="
git_cmd status -s
echo ""

MSG="$1"
if [ -z "$MSG" ]; then
  read -p "Release / commit message: " MSG
fi

if [ -z "$MSG" ]; then
  echo "Aborted: empty commit message."
  exit 1
fi

read -p "Publish these changes to GitHub & GHCR? (y/N): " CONFIRM
if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 0
fi

git_cmd add -A
git_cmd commit -m "$MSG"
git_cmd push
echo "✅ Published to GitHub. GitHub Actions will now build ghcr.io/mariolav/utopia-game:latest."
