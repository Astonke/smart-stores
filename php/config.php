<?php
/**
 * SmartStore AI — PHP Configuration (InfinityFree compatible)
 *
 * InfinityFree does NOT support environment variables the same way Node does,
 * so we read the Gemini API key from a local config file. Copy
 * config.sample.php to config.local.php and paste your key.
 */

// ---- Paths -------------------------------------------------------------
// __DIR__ is /smartstore-ai/php. The storage folder lives at /smartstore-ai/storage/data/
define('APP_ROOT', dirname(__DIR__));
define('DATA_DIR', APP_ROOT . '/storage/data');

// ---- App metadata ------------------------------------------------------
define('APP_NAME', 'SmartStore AI');
define('APP_VERSION', '1.0.0');

// ---- Gemini AI ---------------------------------------------------------
// Model used by the original Node build. InfinityFree's PHP can reach
// Google's REST endpoint via curl (enabled on InfinityFree).
define('GEMINI_API_KEY', getenv('GEMINI_API_KEY') ?: '');
define('GEMINI_MODEL', 'gemini-2.0-flash'); // fast + cheap; change to gemini-1.5-flash if preferred
define('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta/models/' . GEMINI_MODEL . ':generateContent');

// Override config with a local file if it exists (keeps key out of version control)
$localConfig = __DIR__ . '/config.local.php';
if (file_exists($localConfig)) {
    require_once $localConfig;
}

/**
 * Helper: is the Gemini API key present?
 */
function geminiConfigured(): bool {
    return trim(GEMINI_API_KEY) !== '';
}
