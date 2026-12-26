#!/usr/bin/env bash
set -euo pipefail

# SanpGallery MongoDB Backup & Restore Utility
# Usage:
#   MONGO_URL="mongodb://..." ./server/scripts/backup-restore.sh backup [output_dir]
#   MONGO_URL="mongodb://..." ./server/scripts/backup-restore.sh restore <archive_path>
#   Add --dry-run to preview the command without executing.

COMMAND="${1:-}"
TARGET="${2:-./backups}"
DRY_RUN="false"

for arg in "$@"; do
  if [[ "$arg" == "--dry-run" ]]; then
    DRY_RUN="true"
  fi
done

if [[ -z "${MONGO_URL:-}" ]]; then
  echo "ERROR: MONGO_URL environment variable is required." >&2
  exit 1
fi

case "$COMMAND" in
  backup)
    TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
    ARCHIVE_PATH="${TARGET%/}/sanpgallery-${TIMESTAMP}.archive.gz"
    if [[ "$DRY_RUN" == "true" ]]; then
      echo "[dry-run] mkdir -p \"${TARGET}\" && mongodump --uri=\"<REDACTED>\" --archive=\"${ARCHIVE_PATH}\" --gzip"
      exit 0
    fi
    mkdir -p "$TARGET"
    mongodump --uri="$MONGO_URL" --archive="$ARCHIVE_PATH" --gzip
    echo "Backup written to ${ARCHIVE_PATH}"
    ;;
  restore)
    if [[ ! -f "$TARGET" && "$DRY_RUN" != "true" ]]; then
      echo "ERROR: Backup archive not found: ${TARGET}" >&2
      exit 1
    fi
    if [[ "$DRY_RUN" == "true" ]]; then
      echo "[dry-run] mongorestore --uri=\"<REDACTED>\" --archive=\"${TARGET}\" --gzip --drop"
      exit 0
    fi
    mongorestore --uri="$MONGO_URL" --archive="$TARGET" --gzip --drop
    echo "Restore completed from ${TARGET}"
    ;;
  *)
    echo "Usage: $0 {backup [output_dir]|restore <archive_path>} [--dry-run]" >&2
    exit 1
    ;;
esac
