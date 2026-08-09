<?php
/**
 * SmartStore AI — Multi-Stage Matching Engine (PHP port of matchingEngine.ts)
 * Stages 1-4 are local (exact / normalized / alias / fuzzy Jaccard).
 * Stage 5 (Gemini semantic) is attempted only when an API key is configured.
 */

require_once __DIR__ . '/storage.php';
require_once __DIR__ . '/gemini.php';

function _ss_normalize(string $s): string {
    $s = strtolower($s);
    $s = preg_replace('/[^a-z0-9\s]/', '', $s);
    return trim($s);
}

/** Levenshtein-based Jaccard token similarity, 0.0 - 1.0 */
function _ss_tokenSim(string $a, string $b): float {
    $ta = array_filter(explode(' ', _ss_normalize($a)), 'strlen');
    $tb = array_filter(explode(' ', _ss_normalize($b)), 'strlen');
    $setA = array_fill_keys($ta, true);
    $setB = array_fill_keys($tb, true);
    if (empty($setA) || empty($setB)) return 0.0;
    $inter = 0;
    foreach ($setA as $k => $v) { if (isset($setB[$k])) $inter++; }
    $union = count($setA) + count($setB) - $inter;
    return $union === 0 ? 0.0 : $inter / $union;
}

/**
 * Run the matching pipeline for a free-text query.
 * Returns an associative array shaped like the TS MatchingResult.
 */
function ss_matchItem(string $query): array {
    $raw = trim($query);
    if ($raw === '') {
        return ['confidence' => 0, 'stage' => 'NO_MATCH', 'item' => null];
    }

    $items = ss_getItems();
    $normQuery = _ss_normalize($raw);

    // STAGE 1: Exact code / name
    foreach ($items as $item) {
        if (strcasecmp($item['code'], $raw) === 0 || strcasecmp($item['name'], $raw) === 0) {
            return [
                'confidence' => 100, 'stage' => 'EXACT', 'item' => $item,
                'matchedField' => strcasecmp($item['code'], $raw) === 0 ? 'Item Code' : 'Item Name',
                'reasoning' => 'Exact match found for "' . $item['name'] . '" [' . $item['code'] . '].',
            ];
        }
    }

    // STAGE 2: Normalized
    foreach ($items as $item) {
        if (_ss_normalize($item['name']) === $normQuery || _ss_normalize($item['code']) === $normQuery) {
            return [
                'confidence' => 99, 'stage' => 'NORMALIZED', 'item' => $item,
                'matchedField' => 'Normalized Title',
                'reasoning' => 'Normalized match found comparing "' . $raw . '" against "' . $item['name'] . '".',
            ];
        }
    }

    // STAGE 3: Alias
    foreach ($items as $item) {
        if (!empty($item['aliases']) && is_array($item['aliases'])) {
            foreach ($item['aliases'] as $alias) {
                if (_ss_normalize($alias) === $normQuery || strcasecmp($alias, $raw) === 0) {
                    return [
                        'confidence' => 98, 'stage' => 'ALIAS', 'item' => $item,
                        'matchedField' => 'Alias (' . $alias . ')',
                        'reasoning' => 'Matched registered item alias "' . $alias . '" to "' . $item['name'] . '".',
                    ];
                }
            }
        }
    }

    // STAGE 4: Fuzzy token Jaccard
    $best = null; // ['item'=>, 'score'=>]
    foreach ($items as $item) {
        $j = _ss_tokenSim($normQuery, $item['name']);
        $maxAlias = 0.0;
        if (!empty($item['aliases']) && is_array($item['aliases'])) {
            foreach ($item['aliases'] as $al) {
                $s = _ss_tokenSim($normQuery, $al);
                if ($s > $maxAlias) $maxAlias = $s;
            }
        }
        $eff = max($j, $maxAlias);
        $pct = (int) round($eff * 100);
        if ($pct >= 60 && ($best === null || $pct > $best['score'])) {
            $best = ['item' => $item, 'score' => $pct];
        }
    }

    if ($best !== null && $best['score'] >= 85) {
        return [
            'confidence' => $best['score'], 'stage' => 'FUZZY', 'item' => $best['item'],
            'matchedField' => 'Fuzzy Token Overlap',
            'reasoning' => 'High token overlap (' . $best['score'] . '%) with "' . $best['item']['name'] . '".',
        ];
    }

    // STAGE 5: Gemini semantic
    if (geminiConfigured()) {
        try {
            $catalog = array_map(function ($i) {
                return [
                    'id' => $i['id'], 'code' => $i['code'], 'name' => $i['name'],
                    'category' => $i['category'], 'unit' => $i['unit'], 'aliases' => $i['aliases'] ?? [],
                ];
            }, $items);

            $prompt = 'You are the AI Item Matching Engine for SmartStore AI. ' .
                'Find the best matching stock inventory item for the user input: "' . $raw . '". ' .
                'Store Catalog Items: ' . json_encode($catalog) . ' ' .
                'Evaluate semantic equivalence (industry shorthand, brand names, slang, abbreviations, size variations). ' .
                'Select the single best matching item ID, provide a confidence percentage (0-100), and state clear reasoning. ' .
                'If no item matches well (confidence < 40), set itemId to null. Respond ONLY with JSON.';

            $schema = [
                'type' => 'OBJECT',
                'properties' => [
                    'itemId'     => ['type' => 'STRING'],
                    'confidence' => ['type' => 'NUMBER'],
                    'reasoning'  => ['type' => 'STRING'],
                ],
                'required' => ['confidence', 'reasoning'],
            ];

            $parsed = ss_geminiJson($prompt, $schema);
            if ($parsed && !empty($parsed['itemId'])) {
                foreach ($items as $it) {
                    if ($it['id'] === $parsed['itemId']) {
                        return [
                            'confidence' => (int) round($parsed['confidence'] ?? 80),
                            'stage' => 'GEMINI_SEMANTIC', 'item' => $it,
                            'matchedField' => 'Gemini Semantic Engine',
                            'reasoning' => $parsed['reasoning'] ?? ('Gemini AI identified "' . $raw . '" as semantically matching "' . $it['name'] . '".'),
                        ];
                    }
                }
            }
        } catch (Exception $e) {
            // fall through to fuzzy/NO_MATCH
            error_log('Gemini semantic match error: ' . $e->getMessage());
        }
    }

    if ($best !== null && $best['score'] >= 50) {
        return [
            'confidence' => $best['score'], 'stage' => 'FUZZY', 'item' => $best['item'],
            'matchedField' => 'Partial Token Match',
            'reasoning' => 'Partial match score of ' . $best['score'] . '% for "' . $best['item']['name'] . '". Verification recommended.',
        ];
    }

    return [
        'confidence' => 0, 'stage' => 'NO_MATCH', 'item' => null,
        'reasoning' => 'No inventory item matches "' . $raw . '". You can add it as a new item or register an alias.',
    ];
}
