<?php
/**
 * SmartStore AI — Gemini REST helper (PHP / curl)
 *
 * InfinityFree supports outbound HTTPS via curl on most plans. This helper
 * calls generateContent with a JSON response schema and returns the decoded
 * object. Used by the image-scan, voice, and semantic-match endpoints.
 */

require_once __DIR__ . '/config.php';

/**
 * Send a text-only prompt and return the parsed JSON object, or null on failure.
 */
function ss_geminiJson(string $prompt, array $schema = null): ?array {
    $parts = [['text' => $prompt]];
    return _ss_geminiCall($parts, $schema);
}

/**
 * Send a prompt with inline image data (base64) and return parsed JSON object.
 */
function ss_geminiJsonImage(string $prompt, string $mimeType, string $base64, array $schema = null): ?array {
    $parts = [
        ['inline_data' => ['mime_type' => $mimeType, 'data' => $base64]],
        ['text' => $prompt],
    ];
    return _ss_geminiCall($parts, $schema);
}

function _ss_geminiCall(array $parts, ?array $schema): ?array {
    if (!geminiConfigured()) {
        throw new Exception('GEMINI_API_KEY is not configured.');
    }

    $contents = [['role' => 'user', 'parts' => $parts]];
    $payload = ['contents' => $contents];
    if ($schema !== null) {
        $payload['generationConfig'] = [
            'responseMimeType' => 'application/json',
            'responseSchema'    => $schema,
        ];
    } else {
        $payload['generationConfig'] = ['responseMimeType' => 'application/json'];
    }

    $ch = curl_init(GEMINI_BASE_URL . '?key=' . GEMINI_API_KEY);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json', 'User-Agent: smartstore-ai-php'],
        CURLOPT_POSTFIELDS     => json_encode($payload),
        CURLOPT_TIMEOUT        => 60,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);
    $resp = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($resp === false) {
        throw new Exception('Gemini request failed: ' . $curlErr);
    }
    if ($httpCode !== 200) {
        throw new Exception('Gemini API error (HTTP ' . $httpCode . '): ' . $resp);
    }

    $data = json_decode($resp, true);
    if (!isset($data['candidates'][0]['content']['parts'][0]['text'])) {
        throw new Exception('Gemini returned an unexpected response shape.');
    }
    $text = $data['candidates'][0]['content']['parts'][0]['text'];
    $decoded = json_decode($text, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        // Some responses wrap JSON in markdown fences
        $clean = preg_replace('/^```(?:json)?\s*|\s*```$/', '', trim($text));
        $decoded = json_decode($clean, true);
    }
    return is_array($decoded) ? $decoded : null;
}
