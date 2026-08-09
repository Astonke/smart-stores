<?php
/**
 * SmartStore AI — LOCAL config override (copy to config.local.php)
 *
 * InfinityFree does not expose Node-style environment variables, so the
 * Gemini API key is supplied through this file. Copy this file to
 * php/config.local.php, paste your key, and it will be auto-loaded by
 * php/config.php. Keep config.local.php OUT of version control.
 */

// Get a free key at https://aistudio.google.com/app/apikey
define('GEMINI_API_KEY', 'PASTE_YOUR_GEMINI_API_KEY_HERE');

// Optional: change the model (e.g. 'gemini-1.5-flash', 'gemini-2.0-flash')
// define('GEMINI_MODEL', 'gemini-2.0-flash');
