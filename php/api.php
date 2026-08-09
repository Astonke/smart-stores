<?php
/**
 * SmartStore AI — API Router (PHP port of server.ts Express endpoints)
 *
 * Reached by .htaccess: every /api/... request is rewritten to /php/api.php.
 * The PATH_INFO (after /api) is used to dispatch, mirroring the original routes.
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/storage.php';
require_once __DIR__ . '/match.php';
require_once __DIR__ . '/gemini.php';

// ---- Response helpers ----------------------------------------------------
function ss_send(int $code, $data): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES);
    exit;
}

function ss_ok($data): void   { ss_send(200, $data); }
function ss_err(int $code, string $msg): void { ss_send($code, ['error' => $msg]); }

function ss_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '') return [];
    $dec = json_decode($raw, true);
    return is_array($dec) ? $dec : [];
}

// ---- Routing -------------------------------------------------------------
// Derive the route robustly: prefer PATH_INFO (from /php/api.php/<route>),
// fall back to ORIG_PATH_INFO, then to parsing REQUEST_URI (for hosts where
// PATH_INFO is empty, e.g. when reached via the /api/<route> rewrite).
$path = '';
if (!empty($_SERVER['PATH_INFO'])) {
    $path = $_SERVER['PATH_INFO'];
} elseif (!empty($_SERVER['ORIG_PATH_INFO'])) {
    $path = $_SERVER['ORIG_PATH_INFO'];
} else {
    $uri = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
    $script = $_SERVER['SCRIPT_NAME'] ?? '';
    if ($script !== '' && strpos($uri, $script) === 0) {
        $path = substr($uri, strlen($script));
    } else {
        $path = $uri;
    }
    // Some configs route /api/<route> here without a PATH_INFO prefix
    $path = preg_replace('#^/api/#', '', $path);
}
$path = trim($path, '/');
$method = $_SERVER['REQUEST_METHOD'];

// Map PATH_INFO to the original Express route names
switch ($path) {
    case 'system/health':
        if ($method !== 'GET') { ss_err(405, 'Method not allowed'); }
        handleHealth();
        break;

    case 'inventory':
        if ($method !== 'GET') { ss_err(405, 'Method not allowed'); }
        ss_ok(['items' => ss_getItems(), 'categories' => ss_getCategories()]);
        break;

    case 'inventory/item':
        if ($method !== 'POST') { ss_err(405, 'Method not allowed'); }
        handleSaveItem();
        break;

    case 'inventory/alias':
        if ($method !== 'POST') { ss_err(405, 'Method not allowed'); }
        handleAlias();
        break;

    case 'inventory/transaction':
        if ($method !== 'POST') { ss_err(405, 'Method not allowed'); }
        handleTransaction();
        break;

    case 'ai/match':
        if ($method !== 'POST') { ss_err(405, 'Method not allowed'); }
        handleMatch();
        break;

    case 'ai/scan-image':
        if ($method !== 'POST') { ss_err(405, 'Method not allowed'); }
        handleScanImage();
        break;

    case 'ai/process-voice':
        if ($method !== 'POST') { ss_err(405, 'Method not allowed'); }
        handleVoice();
        break;

    case 'audit-logs':
        if ($method !== 'GET') { ss_err(405, 'Method not allowed'); }
        ss_ok(['logs' => ss_getAuditLogs()]);
        break;

    case 'backup':
        if ($method !== 'GET') { ss_err(405, 'Method not allowed'); }
        handleBackup();
        break;

    default:
        // /api/inventory/stock-card/{id}
        if (preg_match('#^inventory/stock-card/(.+)$#', $path, $m)) {
            if ($method !== 'GET') { ss_err(405, 'Method not allowed'); }
            handleStockCard($m[1]);
            break;
        }
        ss_err(404, 'Endpoint not found: ' . $path);
}

// ---- Handlers -------------------------------------------------------------
function handleHealth(): void {
    $items = ss_getItems();
    $categories = ss_getCategories();
    $txns = ss_getTransactions();
    $logs = ss_getAuditLogs();

    $valuation = 0.0;
    $stockCount = 0;
    $lowStock = 0;
    foreach ($items as $i) {
        $valuation += ($i['currentStock'] ?? 0) * ($i['unitPrice'] ?? 0);
        $stockCount += ($i['currentStock'] ?? 0);
        if (($i['currentStock'] ?? 0) <= ($i['minStock'] ?? 0)) $lowStock++;
    }

    $aiLogs = array_filter($logs, fn($l) => ($l['source'] ?? 'MANUAL') !== 'MANUAL');
    $tp = 0;
    foreach ($aiLogs as $l) { if (($l['aiMatchAccuracy'] ?? '') === 'TRUE_POSITIVE') $tp++; }
    $accuracy = count($aiLogs) > 0 ? round($tp / count($aiLogs) * 1000) / 10 : 96.5;

    ss_ok([
        'totalItems'            => count($items),
        'totalCategories'       => count($categories),
        'totalValuation'        => round($valuation * 100) / 100,
        'totalStockCount'       => $stockCount,
        'lowStockCount'         => $lowStock,
        'aiMatchAccuracyRate'   => $accuracy,
        'totalTransactions'     => count($txns),
        'storageEngineStatus'   => 'JSON Atomic Engine (LOCK_EX Active)',
        'geminiApiStatus'       => geminiConfigured() ? 'Connected (Gemini 2.0 Flash)' : 'API Key Pending',
    ]);
}

function handleSaveItem(): void {
    $b = ss_body();
    if (empty($b['name']) || empty($b['category']) || empty($b['unit'])) {
        ss_err(400, 'Name, category, and unit are required fields.');
    }
    $items = ss_getItems();
    $updated = null;

    if (!empty($b['id'])) {
        foreach ($items as &$it) {
            if ($it['id'] === $b['id']) {
                $it['code']        = $b['code'] ?: $it['code'];
                $it['name']        = $b['name'];
                $it['category']    = $b['category'];
                $it['unit']        = $b['unit'];
                $it['minStock']    = is_numeric($b['minStock']) ? (float)$b['minStock'] : 0;
                $it['currentStock']= is_numeric($b['currentStock']) && (float)$b['currentStock'] >= 0 ? (float)$b['currentStock'] : $it['currentStock'];
                $it['unitPrice']   = is_numeric($b['unitPrice']) ? (float)$b['unitPrice'] : 0;
                $it['location']    = $b['location'] ?: ($it['location'] ?? 'Main Store');
                $it['supplier']    = $b['supplier'] ?: ($it['supplier'] ?? '');
                $it['aliases']     = is_array($b['aliases']) ? $b['aliases'] : ($it['aliases'] ?? []);
                $it['updatedAt']   = gmdate('c');
                $updated = &$it;
                break;
            }
        }
        unset($it);
    }

    if ($updated === null) {
        $code = $b['code'] ?: ('ITEM-2026-' . str_pad((string)(count($items) + 1), 4, '0', STR_PAD_LEFT));
        $updated = [
            'id'          => 'ITEM-2026-' . substr((string)time(), -6),
            'code'        => $code,
            'name'        => $b['name'],
            'category'    => $b['category'],
            'unit'        => $b['unit'],
            'minStock'    => is_numeric($b['minStock']) ? (float)$b['minStock'] : 10,
            'currentStock'=> is_numeric($b['currentStock']) ? (float)$b['currentStock'] : 0,
            'unitPrice'   => is_numeric($b['unitPrice']) ? (float)$b['unitPrice'] : 0,
            'location'    => $b['location'] ?: 'Main Store',
            'supplier'    => $b['supplier'] ?: '',
            'aliases'     => is_array($b['aliases']) ? $b['aliases'] : [],
            'updatedAt'   => gmdate('c'),
        ];
        array_unshift($items, $updated);
    }

    ss_saveItems($items);
    ss_ok(['success' => true, 'item' => $updated]);
}

function handleAlias(): void {
    $b = ss_body();
    if (empty($b['itemId']) || empty($b['alias'])) {
        ss_err(400, 'itemId and alias are required.');
    }
    $items = ss_getItems();
    $found = false;
    foreach ($items as &$it) {
        if ($it['id'] === $b['itemId']) {
            $clean = trim($b['alias']);
            if (!isset($it['aliases']) || !is_array($it['aliases'])) $it['aliases'] = [];
            if (!in_array($clean, $it['aliases'], true)) {
                $it['aliases'][] = $clean;
                $it['updatedAt'] = gmdate('c');
                ss_saveItems($items);
            }
            $found = &$it;
            break;
        }
    }
    unset($it);
    if (!$found) { ss_err(404, 'Item not found.'); }
    ss_ok(['success' => true, 'item' => $found]);
}

function handleTransaction(): void {
    $b = ss_body();
    try {
        $txn = ss_addTransaction([
            'itemId'              => $b['itemId'] ?? null,
            'itemCode'            => $b['itemCode'] ?? null,
            'type'                => $b['type'] ?? '',
            'quantity'            => $b['quantity'] ?? 0,
            'unitPrice'           => $b['unitPrice'] ?? 0,
            'referenceNo'         => $b['referenceNo'] ?? ('REF-' . substr((string)time(), -6)),
            'issuedToReceivedFrom'=> $b['issuedToReceivedFrom'] ?? 'General Storekeeper',
            'notes'               => $b['notes'] ?? '',
            'source'              => $b['source'] ?? 'MANUAL',
        ]);
        ss_ok(['success' => true, 'transaction' => $txn]);
    } catch (Exception $e) {
        ss_err(400, $e->getMessage());
    }
}

function handleMatch(): void {
    $b = ss_body();
    if (empty($b['query'])) { ss_err(400, 'Query string required'); }
    ss_ok(ss_matchItem($b['query']));
}

function handleScanImage(): void {
    $b = ss_body();
    if (empty($b['imageBase64'])) { ss_err(400, 'imageBase64 payload is required.'); }

    $mime = $b['mimeType'] ?? 'image/jpeg';
    $clean = preg_replace('#^data:image/\w+;base64,#', '', $b['imageBase64']);
    $clean = preg_replace('#^data:image/[^;]+;base64,#', '', $clean);

    $prompt = 'You are the expert SmartStore AI Document & Image Stock Scanner. ' .
        'Analyze this image (delivery note, receipt, invoice, packing list, or stock photo). ' .
        'Extract document metadata and all line items listed. ' .
        'Return a clean JSON object following this exact schema: ' .
        '{"documentType":"Delivery Note"|"Invoice"|"Receipt"|"Hand-written Slip"|"Stock Photo",' .
        '"documentNumber":string or null,"date":string or null,"supplierOrCustomer":string or null,' .
        '"lineItems":[{"rawDescription":string,"quantity":number,"unit":string,"unitPrice":number or null}],' .
        '"rawText":string}.';

    $schema = [
        'type' => 'OBJECT',
        'properties' => [
            'documentType'       => ['type' => 'STRING'],
            'documentNumber'     => ['type' => 'STRING'],
            'date'               => ['type' => 'STRING'],
            'supplierOrCustomer' => ['type' => 'STRING'],
            'rawText'            => ['type' => 'STRING'],
            'lineItems'          => [
                'type' => 'ARRAY',
                'items' => [
                    'type' => 'OBJECT',
                    'properties' => [
                        'rawDescription' => ['type' => 'STRING'],
                        'quantity'       => ['type' => 'NUMBER'],
                        'unit'           => ['type' => 'STRING'],
                        'unitPrice'      => ['type' => 'NUMBER'],
                    ],
                    'required' => ['rawDescription', 'quantity'],
                ],
            ],
        ],
        'required' => ['documentType', 'lineItems'],
    ];

    try {
        $parsed = ss_geminiJsonImage($prompt, $mime, $clean, $schema);
    } catch (Exception $e) {
        ss_err(500, $e->getMessage());
    }
    if ($parsed === null) { ss_err(500, 'Error processing document with AI'); }

    $rawItems = $parsed['lineItems'] ?? [];
    $enriched = [];
    foreach ($rawItems as $li) {
        $match = ss_matchItem($li['rawDescription'] ?? '');
        $matchItem = $match['item'] ?? null;
        $enriched[] = [
            'rawDescription'  => $li['rawDescription'] ?? '',
            'quantity'        => (float)($li['quantity'] ?? 1),
            'unit'            => $li['unit'] ?? ($matchItem['unit'] ?? 'Units'),
            'unitPrice'       => isset($li['unitPrice']) ? (float)$li['unitPrice'] : ($matchItem['unitPrice'] ?? 0),
            'totalPrice'      => (float)($li['quantity'] ?? 1) * (isset($li['unitPrice']) ? (float)$li['unitPrice'] : ($matchItem['unitPrice'] ?? 0)),
            'matchingResult'  => $match,
        ];
    }

    ss_ok([
        'documentType'       => $parsed['documentType'] ?? 'Scanned Document',
        'documentNumber'     => $parsed['documentNumber'] ?? ('DOC-' . substr((string)time(), -5)),
        'date'               => $parsed['date'] ?? gmdate('Y-m-d'),
        'supplierOrCustomer' => $parsed['supplierOrCustomer'] ?? 'Vendor',
        'lineItems'          => $enriched,
        'rawText'            => $parsed['rawText'] ?? '',
    ]);
}

function handleVoice(): void {
    $b = ss_body();
    if (empty($b['transcript']) || !is_string($b['transcript'])) {
        ss_err(400, 'transcript string is required.');
    }
    $transcript = $b['transcript'];

    $prompt = 'You are SmartStore AI Voice & Text Stock Assistant. ' .
        'Analyze this voice command / request from the storekeeper: "' . $transcript . '". ' .
        'Understand whether the user wants to RECEIVE (IN) or ISSUE (OUT) stock, or QUERY item status. ' .
        'Extract all requested items, quantities, units, reference numbers, and recipient/supplier names. ' .
        'Return a JSON object matching this schema: ' .
        '{"intent":"RECEIVE"|"ISSUE"|"QUERY"|"UNKNOWN","targetRecipientOrSupplier":string or null,' .
        '"referenceNo":string or null,"summaryNote":string,"items":[{"rawDescription":string,"quantity":number,"unit":string}]}.';

    $schema = [
        'type' => 'OBJECT',
        'properties' => [
            'intent'                   => ['type' => 'STRING'],
            'targetRecipientOrSupplier'=> ['type' => 'STRING'],
            'referenceNo'              => ['type' => 'STRING'],
            'summaryNote'              => ['type' => 'STRING'],
            'items'                    => [
                'type' => 'ARRAY',
                'items' => [
                    'type' => 'OBJECT',
                    'properties' => [
                        'rawDescription' => ['type' => 'STRING'],
                        'quantity'       => ['type' => 'NUMBER'],
                        'unit'           => ['type' => 'STRING'],
                    ],
                    'required' => ['rawDescription', 'quantity'],
                ],
            ],
        ],
        'required' => ['intent', 'items', 'summaryNote'],
    ];

    try {
        $parsed = ss_geminiJson($prompt, $schema);
    } catch (Exception $e) {
        ss_err(500, $e->getMessage());
    }
    if ($parsed === null) { ss_err(500, 'Error parsing voice prompt'); }

    $rawItems = $parsed['items'] ?? [];
    $enriched = [];
    foreach ($rawItems as $it) {
        $match = ss_matchItem($it['rawDescription'] ?? '');
        $matchItem = $match['item'] ?? null;
        $enriched[] = [
            'rawDescription' => $it['rawDescription'] ?? '',
            'quantity'       => (float)($it['quantity'] ?? 1),
            'unit'           => $it['unit'] ?? ($matchItem['unit'] ?? 'Units'),
            'unitPrice'      => $matchItem['unitPrice'] ?? 0,
            'totalPrice'     => (float)($it['quantity'] ?? 1) * ($matchItem['unitPrice'] ?? 0),
            'matchingResult' => $match,
        ];
    }

    ss_ok([
        'transcript'                  => $transcript,
        'intent'                      => $parsed['intent'] ?? 'ISSUE',
        'targetRecipientOrSupplier'   => $parsed['targetRecipientOrSupplier'] ?? 'Store Receiver',
        'referenceNo'                 => $parsed['referenceNo'] ?? ('VOICE-' . substr((string)time(), -5)),
        'extractedItems'              => $enriched,
        'summaryNote'                 => $parsed['summaryNote'] ?? 'Voice prompt parsed successfully.',
    ]);
}

function handleStockCard(string $id): void {
    $items = ss_getItems();
    $item = null;
    foreach ($items as $it) {
        if ($it['id'] === $id || $it['code'] === $id) { $item = $it; break; }
    }
    if ($item === null) { ss_err(404, 'Item not found.'); }

    $txns = ss_getTransactions();
    $itemTxns = array_filter($txns, fn($t) => ($t['itemId'] ?? null) === $item['id'] || ($t['itemCode'] ?? null) === $item['code']);
    usort($itemTxns, fn($a, $b) => strtotime($a['timestamp']) - strtotime($b['timestamp']));

    ss_ok(['item' => $item, 'transactions' => array_values($itemTxns)]);
}

function handleBackup(): void {
    $data = [
        'app'         => APP_NAME,
        'exportedAt'  => gmdate('c'),
        'version'     => APP_VERSION,
        'data'        => [
            'items'        => ss_getItems(),
            'categories'   => ss_getCategories(),
            'transactions' => ss_getTransactions(),
            'auditLogs'    => ss_getAuditLogs(),
        ],
    ];
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename=smartstore-backup-' . time() . '.json');
    echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}
