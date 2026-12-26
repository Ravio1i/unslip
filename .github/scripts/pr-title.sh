#!/usr/bin/env bash
# Ist der Titel eines Pull Requests ein Conventional Commit? Beim Squash-Merge wird er zur Commit-Nachricht, und daraus
# entsteht die Version. Liest den Titel aus $TITLE (fremder Text, deshalb nie direkt in den Workflow einsetzen).
set -euo pipefail
export LC_ALL=C
types='feat|fix|perf|revert|docs|chore|ci|test|refactor|style|build|deploy|infra'
pattern="^($types)(\\([a-z0-9._-]+\\))?!?: .+"
if [[ ! "${TITLE:-}" =~ $pattern ]]; then
  echo "::error title=PR-Titel::Erwartet \"typ: Text\", mit ! vor dem Doppelpunkt bei einem Bruch. Typen: ${types//|/, }"
  exit 1
fi
