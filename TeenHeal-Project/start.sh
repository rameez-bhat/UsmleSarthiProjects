#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
exec "${PHP_BIN:-php}" -S localhost:8000 -t wordpress router.php
