<?php
/**
 * SmartStore AI — JSON Storage Engine (PHP port)
 *
 * Replicates the Node JsonStorageEngine behaviour:
 *  - Atomic writes using a .tmp file + rename (the "LOCK_EX" swap strategy)
 *  - In-memory cache for the request lifetime
 *  - Auto-seeding from the bundled seed data on first run
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/seed.php';

// Ensure data directory exists and is writable
if (!is_dir(DATA_DIR)) {
    @mkdir(DATA_DIR, 0755, true);
}

// Request-life cache so we don't re-read the same file many times per request
$GLOBALS['_ss_cache'] = [
    'items'       => null,
    'categories'  => null,
    'transactions'=> null,
    'audit_logs'  => null,
];

function _ss_file(string $name): string {
    return DATA_DIR . '/' . $name . '.json';
}

function _ss_read(string $name, $fallback) {
    if ($GLOBALS['_ss_cache'][$name] !== null) {
        return $GLOBALS['_ss_cache'][$name];
    }
    $path = _ss_file($name);
    if (is_file($path)) {
        $raw = file_get_contents($path);
        if ($raw !== false) {
            $decoded = json_decode($raw, true);
            if (json_last_error() === JSON_ERROR_NONE && $decoded !== null) {
                $GLOBALS['_ss_cache'][$name] = $decoded;
                return $decoded;
            }
        }
    }
    // First run: seed from bundled seed data
    if (function_exists('_ss_seed_' . $name)) {
        $seed = call_user_func('_ss_seed_' . $name);
        $GLOBALS['_ss_cache'][$name] = $seed;
        _ss_write($name, $seed); // materialise seed to disk
        return $seed;
    }
    $GLOBALS['_ss_cache'][$name] = $fallback;
    return $fallback;
}

function _ss_write(string $name, $data): bool {
    $path = _ss_file($name);
    $tmp  = $path . '.tmp';
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        return false;
    }
    $ok = file_put_contents($tmp, $json, LOCK_EX);
    if ($ok === false) {
        return false;
    }
    // Verify integrity before promoting
    $check = json_decode(file_get_contents($tmp), true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        @unlink($tmp);
        return false;
    }
    if (!rename($tmp, $path)) {
        // Fallback: copy + unlink if rename is blocked (rare on some hosts)
        if (!copy($tmp, $path)) {
            @unlink($tmp);
            return false;
        }
        @unlink($tmp);
    }
    $GLOBALS['_ss_cache'][$name] = $data;
    return true;
}

// ---- Public getters / setters -----------------------------------------
function ss_getItems(): array        { return _ss_read('items', []); }
function ss_getCategories(): array  { return _ss_read('categories', []); }
function ss_getTransactions(): array { return _ss_read('transactions', []); }
function ss_getAuditLogs(): array    { return _ss_read('audit_logs', []); }

function ss_saveItems(array $v): bool        { return _ss_write('items', $v); }
function ss_saveCategories(array $v): bool    { return _ss_write('categories', $v); }
function ss_saveTransactions(array $v): bool  { return _ss_write('transactions', $v); }
function ss_saveAuditLogs(array $v): bool      { return _ss_write('audit_logs', $v); }

/**
 * Record a stock transaction, update the item balance, and append an audit log.
 * Mirrors JsonStorageEngine::addTransaction().
 *
 * @throws Exception on missing item or insufficient stock
 */
function ss_addTransaction(array $input): array {
    $itemId   = $input['itemId']   ?? null;
    $itemCode = $input['itemCode'] ?? null;
    $type     = strtoupper($input['type'] ?? '');
    $qty      = (float)($input['quantity'] ?? 0);
    $unitPrice= (float)($input['unitPrice'] ?? 0);
    $refNo    = $input['referenceNo'] ?? ('REF-' . substr((string)time(), -6));
    $party    = $input['issuedToReceivedFrom'] ?? 'General Storekeeper';
    $notes    = $input['notes'] ?? '';
    $source   = $input['source'] ?? 'MANUAL';

    if (($type !== 'IN' && $type !== 'OUT' && $type !== 'ADJUST') || $qty <= 0) {
        throw new Exception('Valid transaction type (IN/OUT/ADJUST) and positive quantity are required.');
    }

    $items = ss_getItems();
    $idx = -1;
    foreach ($items as $i => $it) {
        if (($itemId && $it['id'] === $itemId) || ($itemCode && $it['code'] === $itemCode)) {
            $idx = $i;
            break;
        }
    }
    if ($idx === -1) {
        throw new Exception('Item not found with ID ' . ($itemId ?? 'null') . ' or Code ' . ($itemCode ?? 'null'));
    }

    $item = $items[$idx];
    $newStock = $item['currentStock'];

    if ($type === 'IN') {
        $newStock += $qty;
    } elseif ($type === 'OUT') {
        if ($newStock < $qty) {
            throw new Exception('Insufficient stock for "' . $item['name'] . '". Available: ' . $newStock . ', Requested: ' . $qty);
        }
        $newStock -= $qty;
    } elseif ($type === 'ADJUST') {
        $newStock = $qty;
    }

    $item['currentStock'] = $newStock;
    $item['updatedAt'] = gmdate('c');
    $items[$idx] = $item;
    ss_saveItems($items);

    $txnId = 'TXN-2026-' . substr((string)time(), -6);
    $fullTxn = [
        'id'                    => $txnId,
        'itemId'                => $item['id'],
        'itemCode'              => $item['code'],
        'itemName'              => $item['name'],
        'type'                  => $type,
        'quantity'              => $qty,
        'unitPrice'             => $unitPrice,
        'balanceAfter'          => $newStock,
        'referenceNo'           => $refNo,
        'issuedToReceivedFrom'  => $party,
        'notes'                 => $notes,
        'source'                => $source,
        'timestamp'             => gmdate('c'),
    ];
    if (isset($input['confidenceScore'])) $fullTxn['confidenceScore'] = $input['confidenceScore'];
    if (isset($input['aiExplanation']))   $fullTxn['aiExplanation']   = $input['aiExplanation'];

    $txns = ss_getTransactions();
    array_unshift($txns, $fullTxn);
    ss_saveTransactions($txns);

    $action = $type === 'IN' ? 'STOCK_RECEIVE' : ($type === 'OUT' ? 'STOCK_ISSUE' : 'STOCK_ADJUST');
    $audit = [
        'id'            => 'AUD-2026-' . substr((string)time(), -5),
        'timestamp'     => gmdate('c'),
        'action'        => $action,
        'source'        => $source,
        'details'       => $source . ' Transaction: ' . $type . ' ' . $qty . ' ' . $item['unit'] .
                            ' of "' . $item['name'] . '" (Ref: ' . ($refNo ?: 'N/A') . '). New balance: ' . $newStock,
        'aiMatchAccuracy'=> $source !== 'MANUAL' ? 'TRUE_POSITIVE' : null,
        'userConfirmed' => true,
    ];
    $logs = ss_getAuditLogs();
    array_unshift($logs, $audit);
    ss_saveAuditLogs($logs);

    return $fullTxn;
}
