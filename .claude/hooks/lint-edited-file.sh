#!/usr/bin/env bash
# PostToolUse (Edit|Write): formats the edited file with Prettier and lints it with ESLint.
# The edit already happened, so this hook can't undo it. Exit 2 sends stderr back to Claude,
# which then fixes the problem in the same turn — including architecture-boundary violations.
set -uo pipefail

INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // ""' 2>/dev/null)
[ -z "$FILE_PATH" ] && exit 0
[ -f "$FILE_PATH" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

case "$FILE_PATH" in
  *.ts | *.tsx | *.js | *.jsx)
    ;;
  *.json)
    npx --no-install prettier --write --ignore-unknown "$FILE_PATH" >/dev/null 2>&1
    exit 0
    ;;
  *)
    exit 0
    ;;
esac

# Formatting never blocks: it only rewrites whitespace and quotes.
npx --no-install prettier --write --ignore-unknown "$FILE_PATH" >/dev/null 2>&1

if ! OUTPUT=$(npx --no-install eslint --fix --max-warnings=0 "$FILE_PATH" 2>&1); then
  {
    echo "ESLint failed on $FILE_PATH."
    echo "Fix the cause. Do not add eslint-disable comments or change eslint.config.js to silence it."
    echo "An import error here means the code is in the wrong layer (see CLAUDE.md > Architecture)."
    echo
    echo "$OUTPUT"
  } >&2
  exit 2
fi

exit 0
