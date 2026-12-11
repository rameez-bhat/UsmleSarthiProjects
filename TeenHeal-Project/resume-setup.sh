#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PHP_BIN="${PHP_BIN:-php}"
SITE_URL="${SITE_URL:-http://localhost:8000}"
wp() { "$PHP_BIN" wp-cli.phar --path=wordpress "$@"; }
for f in wp-cli.phar wordpress/wp-config.php teenheal/style.css import.php; do
  if [ ! -f "$f" ]; then echo "Missing $f. Place this script in TeenHeal-Project."; exit 1; fi
done
echo '[1/7] Checking database'
wp db query 'SELECT 1;'
echo '[2/7] Checking WordPress'
if ! wp core is-installed; then
  read -r -p 'Admin email: ' ADMIN_EMAIL
  read -r -s -p 'Admin password: ' ADMIN_PASSWORD
  echo
  wp core install --url="$SITE_URL" --title=TeenHeal --admin_user=teenhealadmin --admin_password="$ADMIN_PASSWORD" --admin_email="$ADMIN_EMAIL" --skip-email
fi
echo '[3/7] Installing theme'
mkdir -p wordpress/wp-content/themes/teenheal
cp -R teenheal/. wordpress/wp-content/themes/teenheal/
wp theme activate teenheal
echo '[4/7] Configuring local URL'
wp option update siteurl "$SITE_URL"
wp option update home "$SITE_URL"
wp rewrite structure '/%postname%/'
wp rewrite flush
echo '[5/7] Backing up database before import'
wp db export "$PWD/teenheal-before-import-$(date +%Y%m%d-%H%M%S).sql"
echo '[6/7] Importing content'
IMPORT_STATUS=0
wp eval-file import.php || IMPORT_STATUS=$?
echo '[7/7] Exporting database'
wp db export "$PWD/teenheal.sql.tmp"
mv teenheal.sql.tmp teenheal.sql
ls -lh teenheal.sql
wp post list --post_type=page --fields=ID,post_title,post_status
if [ "$IMPORT_STATUS" -ne 0 ]; then echo 'Import failed; database backup saved. Review errors above.'; exit "$IMPORT_STATUS"; fi
echo 'Import command completed. Verify all pages and media before deployment.'
echo 'Run: bash start.sh'
