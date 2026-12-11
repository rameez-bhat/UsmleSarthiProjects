<?php
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
if ($path !== '/' && is_file(__DIR__.'/wordpress'.$path)) return false;
require __DIR__.'/wordpress/index.php';
