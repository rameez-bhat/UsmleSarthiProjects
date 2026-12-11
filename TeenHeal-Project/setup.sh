#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PHP_BIN=${PHP_BIN:-php}
DB_NAME=${DB_NAME:-teenheal}
DB_USER=${DB_USER:-root}
DB_PASSWORD=${DB_PASSWORD:-}
DB_HOST=${DB_HOST:-127.0.0.1:3306}
SITE_URL=${SITE_URL:-http://localhost:8000}
if [ -e wordpress/wp-config.php ]; then echo 'Existing installation detected; refusing to overwrite.'; exit 1; fi
command -v "$PHP_BIN" >/dev/null
if [ ! -f wp-cli.phar ]; then curl -fL https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar -o wp-cli.phar; fi
wp(){ "$PHP_BIN" "$PWD/wp-cli.phar" --path="$PWD/wordpress" "$@"; }
mkdir -p wordpress
wp core download
wp config create --dbname="$DB_NAME" --dbuser="$DB_USER" --dbpass="$DB_PASSWORD" --dbhost="$DB_HOST" --skip-check
wp db create
read -r -p 'WordPress admin email: ' EMAIL
wp core install --url="$SITE_URL" --title='Teen HEAL' --admin_user=teenhealadmin --admin_email="$EMAIL" --prompt=admin_password --skip-email
cp -R teenheal wordpress/wp-content/themes/
wp theme activate teenheal
wp rewrite structure '/%postname%/'
wp eval-file "$PWD/import.php"
wp db export "$PWD/teenheal.sql"
echo 'Database exported to teenheal.sql. Review migration-report.json and every page before launch.'
