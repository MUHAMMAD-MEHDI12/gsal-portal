#!/usr/bin/env bash
# One-time setup for the GSAL Portal. Needs the GitHub CLI (https://cli.github.com), logged in as an org owner:
#   gh auth login
# Usage:  bash scripts/setup.sh
set -euo pipefail

ORG="${ORG:-geoscapeanalyticslab}"
APP_REPO="${APP_REPO:-gsal-portal}"
DATA_REPO="${DATA_REPO:-gsal-portal-data}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"

echo "1) Creating PRIVATE data repo $ORG/$DATA_REPO ..."
TMP="$(mktemp -d)"
cp -r "$HERE/data-template/." "$TMP/"
( cd "$TMP" && git init -q -b main && git add -A && git commit -qm "Initialise GSAL portal data" \
  && gh repo create "$ORG/$DATA_REPO" --private --source=. --push --description "GSAL Portal data (private)" )

echo "2) Creating app repo $ORG/$APP_REPO and pushing the portal ..."
( cd "$HERE" && { [ -d .git ] || git init -q -b main; } && git add -A && git commit -qm "GSAL Portal" || true )
( cd "$HERE" && gh repo create "$ORG/$APP_REPO" --public --source=. --push --description "GeoScape Analytics Lab (GSAL) members portal" )

echo "3) Enabling GitHub Pages (built by GitHub Actions) ..."
gh api -X POST "repos/$ORG/$APP_REPO/pages" -f build_type=workflow >/dev/null 2>&1 || \
gh api -X PUT  "repos/$ORG/$APP_REPO/pages" -f build_type=workflow >/dev/null
gh workflow run deploy.yml -R "$ORG/$APP_REPO" || true

echo
echo "Done. Next:"
echo "  • Add each lab member as a collaborator (Write) on $ORG/$DATA_REPO:"
echo "      gh api -X PUT repos/$ORG/$DATA_REPO/collaborators/<github-username> -f permission=push"
echo "  • Portal URL (ready in ~2 minutes): https://$ORG.github.io/$APP_REPO/"
