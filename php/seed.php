<?php
/**
 * SmartStore AI — Seed data (PHP port of src/data/seedData.ts)
 * Functions return fresh arrays so each call is independent.
 */

function _ss_seed_categories(): array {
    return [
        ['id' => 'CAT-01', 'name' => 'Building & Masonry',     'description' => 'Cement, sand, aggregates, and masonry supplies'],
        ['id' => 'CAT-02', 'name' => 'Metals & Hardware',       'description' => 'Rebars, binding wire, nails, screws, and structural steel'],
        ['id' => 'CAT-03', 'name' => 'Plumbing & Pipes',        'description' => 'PVC pipes, fittings, valves, and water storage'],
        ['id' => 'CAT-04', 'name' => 'Electrical & Power Tools','description' => 'Cables, power drills, switches, and lighting'],
        ['id' => 'CAT-05', 'name' => 'Paints & Finishes',       'description' => 'Wall paints, primers, sealants, and rollers'],
        ['id' => 'CAT-06', 'name' => 'Timber & Roofing',        'description' => 'Structural timber, corrugated sheets, and joists'],
        ['id' => 'CAT-07', 'name' => 'Safety Equipment',        'description' => 'Helmets, safety boots, gloves, and harnesses'],
    ];
}

function _ss_seed_items(): array {
    $now = time();
    return [
        [
            'id' => 'ITEM-2026-0001', 'code' => 'CEM-325-50', 'name' => 'Portland Cement 32.5N (50kg)',
            'category' => 'Building & Masonry', 'unit' => 'Bags', 'minStock' => 50, 'currentStock' => 180,
            'unitPrice' => 12.50, 'location' => 'Warehouse A - Bay 1', 'supplier' => 'Apex Cement Industries',
            'aliases' => ['Cement 32.5', 'Portland Cement', '50kg Cement', 'Simba Cement'],
            'updatedAt' => gmdate('c', $now - 3600 * 5),
        ],
        [
            'id' => 'ITEM-2026-0002', 'code' => 'WIR-16-ROL', 'name' => 'Galvanized Binding Wire 1.6mm',
            'category' => 'Metals & Hardware', 'unit' => 'Rolls', 'minStock' => 15, 'currentStock' => 42,
            'unitPrice' => 28.00, 'location' => 'Rack B2 - Shelf 3', 'supplier' => 'SteelCraft Global',
            'aliases' => ['Binding Wire', 'Tie Wire', '1.6mm Wire', 'Galv Wire'],
            'updatedAt' => gmdate('c', $now - 3600 * 8),
        ],
        [
            'id' => 'ITEM-2026-0003', 'code' => 'REB-12-6M', 'name' => 'High Yield Steel Rebar Y12 (6m)',
            'category' => 'Metals & Hardware', 'unit' => 'Pieces', 'minStock' => 100, 'currentStock' => 240,
            'unitPrice' => 14.20, 'location' => 'Outdoor Yard 1', 'supplier' => 'Metro Steel Mills',
            'aliases' => ['Rebar 12mm', 'Y12 Steel', '12mm Steel Rod', 'Deformed Bar 12mm'],
            'updatedAt' => gmdate('c', $now - 3600 * 12),
        ],
        [
            'id' => 'ITEM-2026-0004', 'code' => 'PVC-050-6M', 'name' => 'PVC Pressure Pipe 2-Inch (6m Class D)',
            'category' => 'Plumbing & Pipes', 'unit' => 'Lengths', 'minStock' => 20, 'currentStock' => 12,
            'unitPrice' => 18.75, 'location' => 'Plumbing Rack C1', 'supplier' => 'FlowTech Piping Systems',
            'aliases' => ['2 inch PVC Pipe', '50mm PVC', '2" Plastic Pipe'],
            'updatedAt' => gmdate('c', $now - 3600 * 24),
        ],
        [
            'id' => 'ITEM-2026-0005', 'code' => 'PNT-WHT-20L', 'name' => 'Weatherguard Exterior White Paint (20L)',
            'category' => 'Paints & Finishes', 'unit' => 'Buckets', 'minStock' => 10, 'currentStock' => 25,
            'unitPrice' => 65.00, 'location' => 'Paint Room P1', 'supplier' => 'Crown Paints Ltd',
            'aliases' => ['White Paint 20L', 'Exterior Paint White', '20L White Bucket'],
            'updatedAt' => gmdate('c', $now - 3600 * 30),
        ],
        [
            'id' => 'ITEM-2026-0006', 'code' => 'SAF-HLM-YEL', 'name' => 'Heavy Duty V-Gard Safety Helmet (Yellow)',
            'category' => 'Safety Equipment', 'unit' => 'Pieces', 'minStock' => 15, 'currentStock' => 8,
            'unitPrice' => 9.50, 'location' => 'Safety Cabinet S2', 'supplier' => 'ProShield PPE',
            'aliases' => ['Yellow Helmet', 'Hard Hat Yellow', 'Site Helmet'],
            'updatedAt' => gmdate('c', $now - 3600 * 48),
        ],
        [
            'id' => 'ITEM-2026-0007', 'code' => 'TMB-2X4-12F', 'name' => 'Treated Cypress Timber 2x4 Inch (12ft)',
            'category' => 'Timber & Roofing', 'unit' => 'Pieces', 'minStock' => 40, 'currentStock' => 110,
            'unitPrice' => 8.90, 'location' => 'Timber Yard West', 'supplier' => 'Highland Timber Supplies',
            'aliases' => ['2x4 Timber', '2x4 Wood 12ft', 'Cypress 2x4'],
            'updatedAt' => gmdate('c', $now - 3600 * 2),
        ],
        [
            'id' => 'ITEM-2026-0008', 'code' => 'DRL-750-IMP', 'name' => 'Impact Power Drill 750W Heavy Duty',
            'category' => 'Electrical & Power Tools', 'unit' => 'Units', 'minStock' => 4, 'currentStock' => 9,
            'unitPrice' => 85.00, 'location' => 'Tool Cage T1', 'supplier' => 'Makita Authorized Dealer',
            'aliases' => ['Impact Drill 750W', 'Power Drill', 'Electric Drill'],
            'updatedAt' => gmdate('c', $now - 3600 * 18),
        ],
    ];
}

function _ss_seed_transactions(): array {
    $now = time();
    return [
        [
            'id' => 'TXN-2026-0101', 'itemId' => 'ITEM-2026-0001', 'itemCode' => 'CEM-325-50',
            'itemName' => 'Portland Cement 32.5N (50kg)', 'type' => 'IN', 'quantity' => 200, 'unitPrice' => 12.50,
            'balanceAfter' => 200, 'referenceNo' => 'PO-9041', 'issuedToReceivedFrom' => 'Apex Cement Industries',
            'notes' => 'Bulk stock delivery for August operations', 'source' => 'AI_IMAGE',
            'timestamp' => gmdate('c', $now - 3600 * 24 * 3), 'confidenceScore' => 98,
            'aiExplanation' => 'Scanned delivery receipt #PO-9041. Matched line item "Portland Cement 50kg" to CEM-325-50 with 98% confidence.',
        ],
        [
            'id' => 'TXN-2026-0102', 'itemId' => 'ITEM-2026-0001', 'itemCode' => 'CEM-325-50',
            'itemName' => 'Portland Cement 32.5N (50kg)', 'type' => 'OUT', 'quantity' => 20, 'unitPrice' => 12.50,
            'balanceAfter' => 180, 'referenceNo' => 'REQ-4011', 'issuedToReceivedFrom' => 'Site Engineer David - Phase 2 Slab',
            'notes' => 'Issued for ground floor slab casting', 'source' => 'AI_VOICE',
            'timestamp' => gmdate('c', $now - 3600 * 5), 'confidenceScore' => 96,
            'aiExplanation' => 'Parsed voice audio: "Issued 20 bags cement to Site David". Matched alias "Cement" to CEM-325-50.',
        ],
        [
            'id' => 'TXN-2026-0103', 'itemId' => 'ITEM-2026-0002', 'itemCode' => 'WIR-16-ROL',
            'itemName' => 'Galvanized Binding Wire 1.6mm', 'type' => 'IN', 'quantity' => 50, 'unitPrice' => 28.00,
            'balanceAfter' => 50, 'referenceNo' => 'DEL-8812', 'issuedToReceivedFrom' => 'SteelCraft Global',
            'notes' => 'Received initial inventory shipment', 'source' => 'MANUAL',
            'timestamp' => gmdate('c', $now - 3600 * 24 * 2),
        ],
        [
            'id' => 'TXN-2026-0104', 'itemId' => 'ITEM-2026-0002', 'itemCode' => 'WIR-16-ROL',
            'itemName' => 'Galvanized Binding Wire 1.6mm', 'type' => 'OUT', 'quantity' => 8, 'unitPrice' => 28.00,
            'balanceAfter' => 42, 'referenceNo' => 'REQ-4015', 'issuedToReceivedFrom' => 'Steel Fabrication Team',
            'notes' => 'Issued for column rebar tying', 'source' => 'AI_VOICE',
            'timestamp' => gmdate('c', $now - 3600 * 8), 'confidenceScore' => 99,
            'aiExplanation' => 'Parsed voice prompt: "Issued 8 rolls tie wire". Matched alias "Tie Wire" -> Galvanized Binding Wire 1.6mm.',
        ],
    ];
}

function _ss_seed_audit_logs(): array {
    $now = time();
    return [
        [
            'id' => 'AUD-2026-001', 'timestamp' => gmdate('c', $now - 3600 * 5), 'action' => 'STOCK_ISSUE',
            'source' => 'AI_VOICE', 'details' => 'Voice Command processed: "Issued 20 bags cement to Site Engineer David". Stock item CEM-325-50 updated.',
            'aiMatchAccuracy' => 'TRUE_POSITIVE', 'userConfirmed' => true,
        ],
        [
            'id' => 'AUD-2026-002', 'timestamp' => gmdate('c', $now - 3600 * 8), 'action' => 'STOCK_ISSUE',
            'source' => 'AI_VOICE', 'details' => 'Voice Command processed: "Issued 8 rolls tie wire". Matched alias "Tie Wire" to WIR-16-ROL.',
            'aiMatchAccuracy' => 'TRUE_POSITIVE', 'userConfirmed' => true,
        ],
        [
            'id' => 'AUD-2026-003', 'timestamp' => gmdate('c', $now - 3600 * 24 * 3), 'action' => 'STOCK_RECEIVE',
            'source' => 'AI_IMAGE', 'details' => 'Delivery Note Image scanned: "Apex Cement PO-9041". Auto-extracted 200 bags. Matched CEM-325-50.',
            'aiMatchAccuracy' => 'TRUE_POSITIVE', 'userConfirmed' => true,
        ],
    ];
}
