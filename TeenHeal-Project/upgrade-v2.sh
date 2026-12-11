#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
wp(){ php wp-cli.phar --path=wordpress "$@"; }
wp core is-installed
stamp=$(date +%Y%m%d-%H%M%S)
wp db export "$PWD/teenheal-before-v2-$stamp.sql"
mkdir -p wordpress/wp-content/themes/teenheal
cp -R wordpress/wp-content/themes/teenheal "teenheal-theme-backup-$stamp"
cp -R teenheal/. wordpress/wp-content/themes/teenheal/
wp theme activate teenheal
status=0
wp eval-file import-v2.php || status=$?
wp db export "$PWD/teenheal.sql.tmp"
mv teenheal.sql.tmp teenheal.sql
wp post list --post_type=page --fields=ID,post_title,post_status
if [ "$status" -ne 0 ]; then echo 'Import incomplete; see migration-report.json'; exit "$status"; fi
echo 'Review migration-report.json and all pages before changing DNS.'
