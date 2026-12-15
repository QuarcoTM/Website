#!/usr/bin/env bash
# Run only on a trusted host. Backup SiteLab tables (not the whole shared Nesti project).
# Requires compatible pg_dump, age, a trusted off-site backup directory and configured credentials.
set -euo pipefail
umask 077
test -n "$SITELAB_DB_URL"
test -n "$SITELAB_BACKUP_RECIPIENT"
test -n "$SITELAB_BACKUP_DIR"
command -v pg_dump >/dev/null
command -v age >/dev/null
mkdir -p "$SITELAB_BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
dest="$SITELAB_BACKUP_DIR/sitelab-$stamp.dump.age"
tmp="$(mktemp "$SITELAB_BACKUP_DIR/.sitelab-XXXXXX")"
trap 'rm -f -- "$tmp"' EXIT
# Encrypt the stream: never write an unencrypted dump to disk.
pg_dump --dbname="$SITELAB_DB_URL" --format=custom --no-owner --no-acl --table='public.sitelab_*' | age -r "$SITELAB_BACKUP_RECIPIENT" -o "$tmp"
test -s "$tmp"
mv -- "$tmp" "$dest"
printf 'Encrypted SiteLab table backup: %s\n' "$dest"
# Do not auto-delete backups until retention is approved. Verify decryption and restore in isolation.
