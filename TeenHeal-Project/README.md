# TeenHeal local project bootstrap
This is a setup package, not a pre-populated WordPress installation. Internet access is needed on your Mac for WordPress, WP-CLI and original Weebly content. Requires PHP 8.2+ with DOM, mysqli, curl, image support and a running MySQL/MariaDB server with mysql/mysqldump on PATH. Use a fresh database name. Never use the local development server publicly.

## XAMPP on macOS
Start MySQL in XAMPP. In Terminal, from this extracted directory:

    export PATH="/Applications/XAMPP/xamppfiles/bin:$PATH"
    bash setup.sh
    bash start.sh

Default database: teenheal; root with blank password, localhost TCP port 3306. Override DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, PHP_BIN before setup if needed. Use a strong unique admin password at the prompt. Open http://localhost:8000 and /wp-admin/.

## Outputs after successful setup
wordpress/ (core, theme, uploads), teenheal.sql (actual database export, includes admin hash and site data), migration-report.json. Keep SQL private. Import script publishes successfully retrieved pages for local preview only. Review all pages before deployment. To retry failed pages: php wp-cli.phar --path=wordpress eval-file import.php ; then php wp-cli.phar --path=wordpress db export teenheal.sql . Existing pages are not overwritten. Failed images on existing pages require manual repair or deleting the affected local page and reimporting it. Forms/iframes/background images may be missing; original contact submissions/private content are not available. Configure mail and verify forms. No runtime or speed testing has been performed. Keep Weebly live until verification. For production use a real web server and migrate URLs with WP-CLI search-replace, not raw SQL replacement.
