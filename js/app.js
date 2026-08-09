/* SmartStore AI — vanilla JS SPA (PHP / InfinityFree compatible)
 * Mirrors the React front end: same views, same /api/* calls.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- state
  const state = {
    stats: null,
    items: [],
    categories: [],
    activeTab: 'dashboard',
    selectedStockCardId: null,
  };

  const API = '/api';

  // ---------------------------------------------------------------- icons
  const ICON = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/>',
    package: '<path d="M16.5 9.4 7.5 4.2M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    downleft: '<path d="M17 7 7 17M17 17H7V7"/>',
    upright: '<path d="M7 7h10v10"/><path d="m7 17 10-10"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5L22 3z"/>',
    tag: '<path d="M20.6 13.4 12 22l-9-9V3h10l9.6 9.4a2 2 0 0 1 0 3z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    pin: '<path d="M12 21s-7-6.7-7-12a7 7 0 0 1 14 0c0 5.3-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    sparkles: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14z"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
    arrowleft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  };
  function icon(name, cls) {
    cls = cls || 'w-4 h-4';
    return '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICON[name] || '') + '</svg>';
  }

  // ---------------------------------------------------------------- utils
  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    n = Number(n) || 0;
    return '$' + n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }
  function money2(n) {
    n = Number(n) || 0;
    return '$' + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function dt(s) {
    try { return new Date(s).toLocaleString(); } catch (e) { return s; }
  }

  async function apiGet(url) {
    const r = await fetch(API + url);
    if (!r.ok) throw new Error('Request failed (' + r.status + ')');
    return r.json();
  }
  async function apiPost(url, body) {
    const r = await fetch(API + url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    let data = {};
    try { data = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(data.error || ('Request failed (' + r.status + ')'));
    return data;
  }

  let toastTimer = null;
  function toast(msg, type) {
    type = type || 'info';
    let root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      root.className = 'fixed top-4 right-4 z-[100] space-y-2';
      document.body.appendChild(root);
    }
    const el = document.createElement('div');
    const bg = type === 'error' ? 'bg-red-100 text-red-900 border-red-600' : (type === 'success' ? 'bg-green-100 text-green-900 border-green-600' : 'bg-white text-ink border-ink');
    el.className = 'bento-card px-4 py-2 text-xs font-mono font-bold ' + bg + ' max-w-sm';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 4000);
  }

  // ---------------------------------------------------------------- data
  async function loadAll() {
    try {
      const [health, inv] = await Promise.all([apiGet('/system/health'), apiGet('/inventory')]);
      state.stats = health;
      state.items = inv.items || [];
      state.categories = inv.categories || [];
    } catch (e) {
      toast('Failed to load store data: ' + e.message, 'error');
    }
    render();
  }

  // ---------------------------------------------------------------- shell
  function tabsList() {
    return [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'image-scan', label: 'Scan Receipt (AI)', icon: 'camera' },
      { id: 'voice', label: 'Voice Command', icon: 'mic' },
      { id: 'inventory', label: 'Catalog Stock', icon: 'package' },
      { id: 'workbench', label: 'Matching AI', icon: 'cpu' },
      { id: 'audit', label: 'Audit Trail', icon: 'shield' },
    ];
  }

  function render() {
    const app = document.getElementById('app');
    app.innerHTML =
      renderHeader() +
      renderTabs() +
      '<main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">' +
        renderView() +
      '</main>';
    bindShell();
  }

  function renderHeader() {
    const s = state.stats;
    const metrics = s ? `
      <div class="bg-[#111] border-t border-slate-800 px-4 sm:px-6 lg:px-8 py-1.5 text-xs text-slate-300 font-mono">
        <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-1.5 gap-x-6">
          <div class="flex items-center gap-4 flex-wrap">
            <span class="flex items-center gap-1.5"><span class="text-slate-400 uppercase text-[10px] tracking-wider">Total SKUs:</span><strong class="text-white font-bold">${s.totalItems}</strong></span>
            <span class="text-slate-700">|</span>
            <span class="flex items-center gap-1.5"><span class="text-slate-400 uppercase text-[10px] tracking-wider">Valuation:</span><strong class="text-green-400 font-bold">${money(s.totalValuation)}</strong></span>
            <span class="text-slate-700">|</span>
            <span class="flex items-center gap-1.5"><span class="text-slate-400 uppercase text-[10px] tracking-wider">Low Stock:</span><strong class="font-bold ${s.lowStockCount > 0 ? 'text-red-400' : 'text-green-400'}">${s.lowStockCount} items</strong>${s.lowStockCount > 0 ? icon('alert', 'w-3 h-3 text-red-400 inline') : ''}</span>
          </div>
          <div class="flex items-center gap-4 flex-wrap text-slate-400 text-[11px]">
            <span class="flex items-center gap-1.5">${icon('cpu', 'w-3.5 h-3.5 text-green-400')}<span>AI Confidence:</span><strong class="text-green-400 font-bold">${s.aiMatchAccuracyRate}%</strong></span>
            <span class="text-slate-700">|</span>
            <span class="flex items-center gap-1.5">${icon('shield', 'w-3.5 h-3.5 text-green-400')}<span class="text-green-400 font-mono text-[10px] uppercase">Storage: LOCK_EX (Active)</span></span>
          </div>
        </div>
      </div>` : '';

    return `
    <header class="bg-ink text-white border-b-2 border-ink sticky top-0 z-30 shadow-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div class="flex items-center space-x-3">
          <div class="bg-ink border-2 border-white p-2 rounded-lg text-white font-bold flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">${icon('package', 'w-5 h-5 text-green-400')}</div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-xl font-black tracking-tighter uppercase text-white">SmartStore AI</h1>
              <span class="bg-green-500/20 text-green-400 border border-green-500/40 text-[10px] font-mono px-2 py-0.5 rounded uppercase tracking-wider font-bold">PHP CORE</span>
            </div>
            <p class="text-[11px] font-mono opacity-70">Transactional JSON Engine • Multi-Stage AI Item Matching • Voice & Vision Stock Intake</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button data-action="tab" data-tab="image-scan" class="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition border-2 border-white bg-ink text-white hover:bg-slate-800">${icon('camera', 'w-3.5 h-3.5')}<span>Scan Receipt</span></button>
          <button data-action="tab" data-tab="voice" class="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition border-2 border-white bg-ink text-white hover:bg-slate-800">${icon('mic', 'w-3.5 h-3.5')}<span>Voice Hub</span></button>
          <button data-action="new-item" class="px-3.5 py-1.5 bg-green-500 hover:bg-green-400 text-ink rounded text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border-2 border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition">${icon('plus', 'w-3.5 h-3.5')}<span>New Entry</span></button>
          <button data-action="backup" title="Download JSON Database Backup" class="px-2.5 py-1.5 bg-ink hover:bg-slate-800 text-white rounded text-xs font-mono flex items-center gap-1 border border-slate-700 transition">${icon('download', 'w-3.5 h-3.5')}<span class="hidden sm:inline">JSON Backup</span></button>
          <button data-action="refresh" title="Refresh System Metrics" class="p-1.5 bg-ink hover:bg-slate-800 text-white rounded border border-slate-700 transition">${icon('refresh', 'w-3.5 h-3.5 text-green-400')}</button>
        </div>
      </div>
      ${metrics}
    </header>`;
  }

  function renderTabs() {
    const tabs = tabsList();
    const btns = tabs.map(function (t) {
      const active = state.activeTab === t.id;
      return `<button data-action="tab" data-tab="${t.id}" class="px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap transition border-2 border-ink ${active ? 'bg-ink text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-ink hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,0.3)]'}">
        <div class="w-2 h-2 rounded-full ${active ? 'bg-green-400' : 'bg-slate-400'}"></div>
        ${icon(t.icon, 'w-3.5 h-3.5 ' + (active ? 'text-amber-400' : 'text-slate-600'))}
        <span>${t.label}</span>
      </button>`;
    }).join('');

    const sc = state.selectedStockCardId
      ? `<button data-action="tab" data-tab="stock-card" class="px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap transition ml-auto border-2 border-ink ${state.activeTab === 'stock-card' ? 'bg-amber-400 text-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-amber-50 text-ink hover:bg-amber-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,0.3)]'}">${icon('file', 'w-3.5 h-3.5')}<span>Stock Card Ledger</span></button>`
      : '';

    return `<nav class="bg-white border-b-2 border-ink sticky top-0 z-20 shadow-xs">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto no-scrollbar py-2">${btns}${sc}</div>
    </nav>`;
  }

  function renderView() {
    switch (state.activeTab) {
      case 'dashboard': return viewDashboard();
      case 'image-scan': return viewImageScan();
      case 'voice': return viewVoice();
      case 'inventory': return viewInventory();
      case 'stock-card': return viewStockCard();
      case 'workbench': return viewWorkbench();
      case 'audit': return viewAudit();
      default: return viewDashboard();
    }
  }

  // ---------------------------------------------------------------- dashboard
  function viewDashboard() {
    const items = state.items;
    const low = items.filter(function (i) { return i.currentStock <= i.minStock; });
    const s = state.stats;
    const txns = (window.__recentTxns || []);

    const lowCards = low.length ? `<div class="bento-card p-5 bg-red-50 border-2 border-red-600">
      <div class="flex items-center justify-between mb-3 border-b-2 border-red-200 pb-2">
        <div class="flex items-center gap-2">${icon('alert', 'w-5 h-5 text-red-600')}<h3 class="font-black text-red-900 text-xs uppercase tracking-widest">Critical Low Stock Alerts (${low.length})</h3></div>
        <span class="text-[10px] font-mono font-bold bg-red-600 text-white px-2 py-0.5 rounded">RESTOCK REQUIRED</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        ${low.map(function (i) {
          return `<div class="bg-white p-3 rounded-lg border-2 border-ink flex items-center justify-between gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
            <div><h4 class="font-bold text-ink text-xs">${esc(i.name)}</h4><p class="text-[10px] font-mono text-slate-500">SKU: <code class="font-bold text-ink">${esc(i.code)}</code></p>
            <p class="text-[11px] text-red-600 font-mono font-bold mt-0.5">Current: ${i.currentStock} ${esc(i.unit)} (Min: ${i.minStock})</p></div>
            <button data-action="quick-txn" data-id="${i.id}" data-type="IN" class="px-2.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider rounded border border-ink shadow-xs transition">Receive</button>
          </div>`;
        }).join('')}
      </div>
    </div>` : '';

    const txnRows = txns.slice(0, 6).map(function (t) {
      const isIN = t.type === 'IN';
      return `<tr class="hover:bg-slate-50/80 transition">
        <td class="p-3 font-bold text-ink">${esc(t.referenceNo)}</td>
        <td class="p-3 font-sans font-bold text-ink">${esc(t.itemName)}<span class="block text-[10px] font-mono text-slate-400 font-normal">${esc(t.issuedToReceivedFrom)}</span></td>
        <td class="p-3 uppercase font-bold"><span class="px-2 py-0.5 border border-ink text-[10px] rounded ${isIN ? 'bg-red-100 text-red-700' : 'bg-slate-900 text-white'}">${t.type === 'IN' ? 'RECEIVE' : 'ISSUE'}</span></td>
        <td class="p-3 text-right font-black text-sm ${isIN ? 'text-red-600' : 'text-ink'}">${isIN ? '+' : '-'}${t.quantity}</td>
        <td class="p-3 text-[11px] font-sans text-slate-500">${esc(t.source)}</td>
        <td class="p-3 text-right"><span class="bg-green-100 text-green-800 px-2 py-0.5 border border-green-600 text-[10px] font-bold uppercase rounded">COMMITTED</span></td>
      </tr>`;
    }).join('') || '<tr><td colspan="6" class="p-6 text-center text-slate-400 font-mourier">No transactions recorded yet.</td></tr>';

    return `<div class="space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bento-card p-5 bg-[#f1f5f9]"><h3 class="text-[10px] font-bold uppercase tracking-widest text-slate-600 mb-2">Total SKUs</h3><div class="text-4xl font-black text-ink">${s ? s.totalItems : 0}</div><p class="text-[11px] font-mono text-slate-500 mt-2">${s ? s.totalCategories : 0} Active Categories</p></div>
        <div class="bento-card-dark p-5"><h3 class="text-[10px] font-bold uppercase tracking-widest text-slate-300 mb-2">Current Valuation</h3><div class="text-4xl font-black italic font-serif text-amber-300">${s ? money(s.totalValuation) : '$0'}</div><p class="text-[11px] font-mono opacity-70 mt-2">${s ? s.totalStockCount : 0} Total Units</p></div>
        <div class="md:col-span-2 bento-card p-5">
          <h3 class="text-[10px] font-bold uppercase tracking-widest text-slate-700 mb-3 flex items-center justify-between"><span class="flex items-center gap-1.5">${icon('cpu', 'w-4 h-4 text-purple-600')}<span>AI Matching Engine Confidence</span></span><span class="text-green-600 font-mono font-bold text-xs">${s ? s.aiMatchAccuracyRate : 96.5}%</span></h3>
          <div class="space-y-2.5">
            ${bar('Exact Match (SKU)', '100%', 100)}
            ${bar('Alias Mapping', '98%', 98)}
            ${bar('Fuzzy Distance', '88%', 88)}
            ${bar('Gemini Semantic', '95%', 95, true)}
          </div>
        </div>
      </div>
      ${lowCards}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bento-card overflow-hidden flex flex-col">
          <div class="bg-ink text-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest flex justify-between items-center"><span class="flex items-center gap-2">${icon('package', 'w-3.5 h-3.5 text-amber-400')}<span>Recent Inventory Ledger Transactions</span></span><button data-action="tab" data-tab="inventory" class="text-amber-400 hover:underline text-[10px] uppercase font-mono">View Catalog →</button></div>
          <div class="overflow-x-auto flex-1"><table class="w-full text-left text-xs border-collapse"><thead><tr class="border-b-2 border-ink font-serif italic text-slate-600 bg-slate-50 text-[11px]"><th class="p-3">Ref ID</th><th class="p-3">Item Description</th><th class="p-3">Type</th><th class="p-3 text-right">Qty</th><th class="p-3">Source / Site</th><th class="p-3 text-right">Status</th></tr></thead><tbody class="font-mono text-xs divide-y divide-slate-200">${txnRows}</tbody></table></div>
        </div>
        <div class="space-y-4">
          <div class="bento-card-dark p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3"><h3 class="font-bold text-xs uppercase tracking-widest text-white flex items-center gap-2">${icon('shield', 'w-4 h-4 text-green-400')}<span>Architecture Engine</span></h3><span class="bg-green-500/20 text-green-400 text-[10px] font-mono font-bold px-2 py-0.5 border border-green-500/40 rounded">SYSTEM ONLINE</span></div>
            <div class="space-y-3 text-xs font-mono">
              <div class="bg-slate-900 p-3 rounded-lg border border-slate-800"><span class="text-slate-400 block text-[10px] uppercase">Storage File Path:</span><code class="text-green-400 font-bold block mt-0.5">storage/data/items.json</code><span class="text-[10px] text-slate-500 block mt-1">LOCK_EX Exclusive File Swap</span></div>
              <div class="bg-slate-900 p-3 rounded-lg border border-slate-800"><span class="text-slate-400 block text-[10px] uppercase">Multimodal AI Service:</span><span class="text-amber-300 font-bold block mt-0.5">${s ? s.geminiApiStatus : 'API Key Pending'}</span><span class="text-[10px] text-slate-500 block mt-1">Vision OCR & Natural Voice NLP</span></div>
            </div>
          </div>
          <div class="bento-card p-5 space-y-3">
            <h4 class="font-black text-ink text-xs uppercase tracking-widest border-b-2 border-ink pb-2">Quick Workflows</h4>
            <button data-action="tab" data-tab="image-scan" class="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-ink bento-btn rounded-lg text-xs flex items-center justify-center gap-2">${icon('camera', 'w-4 h-4')} Scan Receipt (AI Vision)</button>
            <button data-action="tab" data-tab="voice" class="w-full py-2.5 px-3 bg-ink hover:bg-slate-800 text-white bento-btn rounded-lg text-xs flex items-center justify-center gap-2">${icon('mic', 'w-4 h-4')} Voice Stock Command</button>
            <button data-action="new-item" class="w-full py-2.5 px-3 bg-white hover:bg-slate-100 text-ink bento-btn rounded-lg text-xs flex items-center justify-center gap-2">${icon('plus', 'w-4 h-4')} Add Catalog SKU</button>
          </div>
        </div>
      </div>
    </div>`;
  }
  function bar(label, pctText, pct, purple) {
    const w = Math.max(0, Math.min(100, pct));
    const bg = purple ? 'bg-purple-600' : 'bg-ink';
    return '<div class="flex items-center justify-between text-xs font-mono"><span class="text-slate-600 font-semibold">' + label + '</span><div class="w-36 h-2.5 bg-gray-100 border border-ink rounded-sm overflow-hidden"><div class="' + bg + '" style="width:' + w + '%"></div></div></div>';
  }

  // ---------------------------------------------------------------- inventory
  const invLocal = { search: '', category: 'ALL', lowOnly: false };

  function viewInventory() {
    const cats = state.categories.map(function (c) {
      return `<option value="${esc(c.name)}">${esc(c.name)}</option>`;
    }).join('');

    const controls = `<div class="bento-card p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
      <div class="relative flex-1">
        ${icon('search', 'w-4 h-4 absolute left-3.5 top-3 text-slate-500')}
        <input id="inv-search" type="text" placeholder="Search by SKU, name, supplier, or registered alias..." value="${esc(invLocal.search)}" class="w-full pl-10 pr-4 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg text-xs font-mono font-bold focus:outline-none focus:bg-white text-ink" />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-1 bg-[#f1f5f9] px-3 py-1.5 border-2 border-ink rounded-lg text-xs font-mono font-bold">
          ${icon('filter', 'w-3.5 h-3.5 text-ink')}
          <select id="inv-cat" class="bg-transparent font-bold text-ink focus:outline-none cursor-pointer">
            <option value="ALL">All Categories (${state.items.length})</option>${cats}
          </select>
        </div>
        <button id="inv-low" class="px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition border-2 border-ink ${invLocal.lowOnly ? 'bg-red-500 text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-ink hover:bg-slate-100'}">${icon('alert', 'w-3.5 h-3.5')}<span>Low Stock (${state.items.filter(function(i){return i.currentStock<=i.minStock;}).length})</span></button>
        <button data-action="new-item" class="px-4 py-2 bg-ink hover:bg-slate-800 text-white rounded-lg text-xs bento-btn flex items-center gap-1.5">${icon('plus', 'w-4 h-4 text-green-400')}<span>Add Item</span></button>
      </div>
    </div>`;

    return `<div class="space-y-6">${controls}<div class="bento-card overflow-hidden">
      <div class="bg-ink text-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest flex items-center justify-between"><span>Physical Inventory SKU Catalog</span><span class="font-mono text-green-400">JSON ENGINE CONNECTED</span></div>
      <div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-slate-100 text-ink font-serif italic border-b-2 border-ink text-[11px]"><th class="py-3 px-4">Item Code & Name</th><th class="py-3 px-4">Category</th><th class="py-3 px-4">Location</th><th class="py-3 px-4">Current Stock</th><th class="py-3 px-4">Unit Price</th><th class="py-3 px-4">Registered Aliases</th><th class="py-3 px-4 text-right">Actions</th></tr></thead><tbody id="inv-body" class="divide-y divide-slate-200 text-ink font-sans"></tbody></table></div>
    </div></div>`;
  }

  function renderInvBody() {
    const q = invLocal.search.toLowerCase();
    const rows = state.items.filter(function (i) {
      const mCat = invLocal.category === 'ALL' || i.category === invLocal.category;
      const mLow = !invLocal.lowOnly || i.currentStock <= i.minStock;
      const mSearch = !q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q) || (i.supplier && i.supplier.toLowerCase().includes(q)) || (i.aliases && i.aliases.some(function (a) { return a.toLowerCase().includes(q); }));
      return mCat && mLow && mSearch;
    });

    const body = document.getElementById('inv-body');
    if (!body) return;
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="7" class="text-center py-8 text-slate-500 font-mono">No items match the current search filters.</td></tr>';
      return;
    }
    body.innerHTML = rows.map(function (i) {
      const lowStock = i.currentStock <= i.minStock;
      const out = i.currentStock <= 0;
      const aliases = (i.aliases && i.aliases.length)
        ? i.aliases.map(function (a) { return `<span class="bg-amber-100 text-ink border border-ink text-[10px] font-mono px-1.5 py-0.2 rounded font-bold">${esc(a)}</span>`; }).join('') + ` <button data-action="add-alias" data-id="${i.id}" class="text-[10px] text-amber-600 font-mono font-bold hover:underline ml-1">+ Alias</button>`
        : `<span class="text-[11px] text-slate-400 font-serif italic">None</span><button data-action="add-alias" data-id="${i.id}" class="text-[10px] text-amber-600 font-mono font-bold hover:underline ml-1">+ Alias</button>`;
      return `<tr class="hover:bg-slate-50 transition">
        <td class="py-3 px-4"><div class="flex items-center gap-2"><code class="bg-ink text-white text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">${esc(i.code)}</code><span class="font-bold text-ink text-sm block">${esc(i.name)}</span></div>${i.supplier ? `<span class="text-[11px] font-mono text-slate-500 block mt-0.5">Supplier: ${esc(i.supplier)}</span>` : ''}</td>
        <td class="py-3 px-4"><span class="bg-[#f1f5f9] border border-ink text-ink text-[10px] font-mono font-bold px-2 py-0.5 rounded">${esc(i.category)}</span></td>
        <td class="py-3 px-4 text-slate-700 font-mono text-[11px]"><div class="flex items-center gap-1">${icon('pin', 'w-3 h-3 text-slate-500')}<span>${esc(i.location)}</span></div></td>
        <td class="py-3 px-4 font-mono"><div class="flex items-center gap-2"><span class="text-sm font-black ${out ? 'text-red-600' : (lowStock ? 'text-amber-600' : 'text-ink')}">${i.currentStock} ${esc(i.unit)}</span>${lowStock ? `<span class="text-[10px] font-bold px-1.5 py-0.2 border border-ink rounded ${out ? 'bg-red-600 text-white' : 'bg-amber-400 text-ink'}">${out ? 'OUT' : 'LOW'}</span>` : ''}</div><span class="text-[10px] text-slate-500">Min: ${i.minStock}</span></td>
        <td class="py-3 px-4 font-mono font-bold text-ink">${money2(i.unitPrice)}</td>
        <td class="py-3 px-4 max-w-xs"><div class="flex flex-wrap items-center gap-1">${aliases}</div></td>
        <td class="py-3 px-4 text-right"><div class="flex items-center justify-end gap-1">
          <button data-action="quick-txn" data-id="${i.id}" data-type="IN" title="Receive Stock (IN)" class="p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded border border-ink font-bold transition">${icon('downleft', 'w-4 h-4')}</button>
          <button data-action="quick-txn" data-id="${i.id}" data-type="OUT" title="Issue Stock (OUT)" class="p-1 bg-ink hover:bg-slate-800 text-white rounded border border-ink font-bold transition">${icon('upright', 'w-4 h-4 text-amber-400')}</button>
          <button data-action="select-stock-card" data-id="${i.id}" title="View Stock Ledger Card" class="p-1 bg-white hover:bg-slate-100 text-ink rounded border border-ink transition">${icon('file', 'w-4 h-4')}</button>
          <button data-action="edit-item" data-id="${i.id}" class="px-2 py-1 bg-white hover:bg-slate-100 text-ink font-mono font-bold rounded border border-ink text-[10px] uppercase transition">Edit</button>
        </div></td>
      </tr>`;
    }).join('');
  }

  // ---------------------------------------------------------------- stock card
  async function viewStockCard() {
    const id = state.selectedStockCardId || (state.items[0] && state.items[0].id) || 'ITEM-2026-0001';
    let item = state.items.find(function (i) { return i.id === id; });
    let txns = [];
    try {
      const d = await apiGet('/inventory/stock-card/' + encodeURIComponent(id));
      item = d.item; txns = d.transactions || [];
    } catch (e) { /* fall back to cached item */ }

    if (!item) {
      return `<div class="bento-card p-8 text-center space-y-3 font-mono"><p class="text-sm text-ink font-black uppercase">Item Not Found</p><button data-action="tab" data-tab="inventory" class="px-3 py-1.5 bg-ink text-white rounded text-xs font-bold">Return to Inventory</button></div>`;
    }

    const rows = txns.length ? txns.map(function (t) {
      const isIN = t.type === 'IN';
      return `<tr class="hover:bg-slate-50 transition font-bold">
        <td class="py-2.5 px-3 text-slate-600 border-r-2 border-ink">${dt(t.timestamp)}</td>
        <td class="py-2.5 px-3 border-r-2 border-ink font-bold text-ink">${esc(t.referenceNo)}</td>
        <td class="py-2.5 px-3 border-r-2 border-ink text-ink"><span class="block font-bold">${esc(t.issuedToReceivedFrom)}</span>${t.notes ? `<span class="text-[11px] font-sans font-normal text-slate-500 block">${esc(t.notes)}</span>` : ''}</td>
        <td class="py-2.5 px-3 border-r-2 border-ink text-right font-black text-sm text-red-600">${isIN ? '+' + t.quantity : '—'}</td>
        <td class="py-2.5 px-3 border-r-2 border-ink text-right font-black text-sm text-ink">${!isIN ? '-' + t.quantity : '—'}</td>
        <td class="py-2.5 px-3 text-right font-black text-sm text-ink bg-[#f1f5f9]">${t.balanceAfter} ${esc(item.unit)}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="6" class="text-center py-6 text-slate-500 font-bold">No stock movement logged for this item yet.</td></tr>';

    const aliases = (item.aliases && item.aliases.length)
      ? item.aliases.map(function (a) { return `<span class="bg-amber-100 text-amber-900 border border-amber-500 text-[10px] px-1.5 py-0.2 rounded font-bold">${esc(a)}</span>`; }).join('')
      : '<span class="text-slate-400">None</span>';

    return `<div class="space-y-6 max-w-5xl mx-auto">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <button data-action="tab" data-tab="inventory" class="px-3.5 py-2 bg-white text-ink bento-btn rounded-lg text-xs font-bold uppercase font-mono flex items-center gap-1.5">${icon('arrowleft', 'w-4 h-4')}<span>Back to Catalog</span></button>
        <div class="flex items-center gap-2">
          <button data-action="quick-txn" data-id="${item.id}" data-type="IN" class="px-3 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold font-mono rounded-lg border-2 border-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center gap-1">${icon('downleft', 'w-4 h-4')}<span>Receive (IN - Red)</span></button>
          <button data-action="quick-txn" data-id="${item.id}" data-type="OUT" class="px-3 py-2 bg-ink hover:bg-slate-800 text-white text-xs font-bold font-mono rounded-lg border-2 border-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center gap-1">${icon('upright', 'w-4 h-4 text-white')}<span>Issue (OUT - Black)</span></button>
          <button data-action="export-csv" data-id="${item.id}" class="px-3 py-2 bg-white text-ink text-xs font-bold font-mono bento-btn rounded-lg flex items-center gap-1">${icon('download', 'w-4 h-4')}<span>Export CSV</span></button>
        </div>
      </div>
      <div class="bento-card p-6 sm:p-8 space-y-6">
        <div class="border-b-2 border-ink pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><div class="flex items-center gap-2"><span class="bg-ink text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">DIGITAL BIN / STOCK CARD</span><span class="text-slate-500 font-mono text-xs font-bold">ID: ${esc(item.id)}</span></div>
          <h1 class="text-2xl font-black text-ink uppercase tracking-tight mt-1">${esc(item.name)}</h1>
          <p class="text-xs font-mono text-slate-600 mt-0.5">Category: <strong class="text-ink">${esc(item.category)}</strong> • Standard Unit: <strong class="text-ink">${esc(item.unit)}</strong></p></div>
          <div class="text-left md:text-right bg-[#f1f5f9] p-3.5 rounded-lg border-2 border-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]"><span class="text-[10px] uppercase font-mono font-bold text-slate-500 block tracking-widest">CURRENT BALANCED STOCK</span><span class="text-2xl font-black text-ink font-mono">${item.currentStock} ${esc(item.unit)}</span><span class="text-xs font-mono text-slate-600 block">Min Threshold: <strong class="text-ink">${item.minStock}</strong></span></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-[#f1f5f9] p-4 rounded-lg border-2 border-ink font-mono">
          <div><span class="text-slate-500 block font-bold text-[10px] uppercase">SKU / Item Code:</span><code class="font-bold text-ink text-xs font-mono">${esc(item.code)}</code></div>
          <div><span class="text-slate-500 block font-bold text-[10px] uppercase">Physical Store Location:</span><span class="font-bold text-ink flex items-center gap-1">${icon('pin', 'w-3.5 h-3.5 text-slate-500')}${esc(item.location)}</span></div>
          <div><span class="text-slate-500 block font-bold text-[10px] uppercase">Registered AI Aliases:</span><div class="flex flex-wrap gap-1 mt-0.5">${aliases}</div></div>
        </div>
        <div>
          <div class="flex items-center justify-between mb-3"><h3 class="font-black text-ink text-sm uppercase tracking-wider flex items-center gap-1.5 font-mono">${icon('file', 'w-4 h-4 text-ink')}<span>Transactional Ledger Records (${txns.length})</span></h3>
          <div class="flex items-center gap-3 text-xs font-mono font-bold"><span class="flex items-center gap-1 text-red-600"><span class="w-2.5 h-2.5 bg-red-600 rounded-full inline-block border border-ink"></span> IN (Received - Red)</span><span class="flex items-center gap-1 text-ink"><span class="w-2.5 h-2.5 bg-ink rounded-full inline-block"></span> OUT (Issued - Black)</span></div></div>
          <div class="border-2 border-ink rounded-lg overflow-hidden"><table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-ink text-white font-mono font-bold text-[10px] uppercase tracking-widest"><th class="py-2.5 px-3 border-r border-slate-700">Date & Time</th><th class="py-2.5 px-3 border-r border-slate-700">Ref / Doc No.</th><th class="py-2.5 px-3 border-r border-slate-700">Issued To / Received From</th><th class="py-2.5 px-3 border-r border-slate-700 text-right text-red-400">IN (Received)</th><th class="py-2.5 px-3 border-r border-slate-700 text-right">OUT (Issued)</th><th class="py-2.5 px-3 text-right bg-slate-800">Running Balance</th></tr></thead><tbody class="divide-y-2 divide-ink text-ink font-mono">${rows}</tbody></table></div>
        </div>
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- image scan
  const scanState = { image: null, loading: false, result: null, error: null, committed: false };

  function viewImageScan() {
    const drop = !scanState.image ? `<label class="border-2 border-dashed border-ink hover:bg-amber-50 bg-[#f1f5f9] rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition text-center shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
      <div class="p-3 bg-white border-2 border-ink rounded-lg text-ink mb-3 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">${icon('camera', 'w-6 h-6 text-amber-500')}</div>
      <span class="text-sm font-bold uppercase tracking-wider text-ink">Click to upload document photo or drag and drop</span>
      <span class="text-xs font-mono text-slate-500 mt-1">PNG, JPG, WEBP receipt photos up to 10MB</span>
      <input type="file" id="scan-file" accept="image/*" class="hidden" /></label>`
      : imageScanResults();

    return `<div class="space-y-6 max-w-5xl mx-auto">
      <div class="bento-card p-6 space-y-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-ink pb-4">
          <div><h2 class="text-lg font-black uppercase tracking-tight text-ink flex items-center gap-2">${icon('camera', 'w-5 h-5 text-amber-500')}<span>AI Image Stock Intake (Receipts & Delivery Notes)</span></h2>
          <p class="text-xs font-mono text-slate-600 mt-1">Upload or snap a photo of any delivery note, invoice, or packing slip. Gemini extracts line items and runs the 5-Stage Matching Engine.</p></div>
          <div class="flex items-center gap-2">
            <button data-action="scan-demo" data-type="cement" class="px-3 py-1.5 bg-white border-2 border-ink text-ink text-xs font-bold font-mono rounded hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition">Demo 1 (Cement)</button>
            <button data-action="scan-demo" data-type="hardware" class="px-3 py-1.5 bg-white border-2 border-ink text-ink text-xs font-bold font-mono rounded hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition">Demo 2 (Hardware)</button>
          </div>
        </div>
        ${drop}
      </div>
    </div>`;
  }

  function imageScanResults() {
    let inner = '';
    if (scanState.loading) {
      inner = `<div class="p-8 bg-amber-50 rounded-xl border-2 border-ink flex flex-col items-center justify-center text-center shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]"><div class="w-8 h-8 border-4 border-ink border-t-amber-400 rounded-full animate-spin mb-3"></div><h4 class="font-black text-ink text-sm uppercase">Processing Document with Gemini...</h4><p class="text-xs font-mono text-slate-600 mt-1">Extracting line items and executing 5-Stage Item Matching Engine</p></div>`;
    } else if (scanState.error) {
      inner = `<div class="p-4 bg-red-100 text-red-900 border-2 border-red-600 rounded-xl text-xs flex items-center gap-2 font-mono font-bold shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">${icon('alert', 'w-5 h-5 flex-shrink-0')}<span>${esc(scanState.error)}</span></div>`;
    } else if (scanState.result) {
      const r = scanState.result;
      const lines = r.lineItems.map(function (l) {
        const m = l.matchingResult;
        const matched = !!m.item;
        return `<div class="p-4 grid grid-cols-12 gap-2 items-center text-xs hover:bg-slate-50">
          <div class="col-span-5"><span class="font-bold text-ink block">${esc(l.rawDescription)}</span><span class="text-[11px] font-mono text-slate-500">${money2(l.unitPrice)} / unit</span></div>
          <div class="col-span-2 font-black font-mono text-ink text-sm">+${l.quantity} ${esc(l.unit)}</div>
          <div class="col-span-5">${matched ? `<div class="space-y-1"><div class="flex items-center gap-1.5"><span class="font-bold text-ink">${esc(m.item.name)}</span><span class="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border border-ink ${m.confidence >= 95 ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}">${m.confidence}% (${m.stage})</span></div><p class="text-[11px] text-slate-500 font-serif italic">${esc(m.reasoning || '')}</p></div>` : `<div class="text-amber-600 font-bold font-mono text-xs flex items-center gap-1">${icon('alert', 'w-3.5 h-3.5')}<span>No match found. Add to catalog first.</span></div>`}</div>
        </div>`;
      }).join('');
      const actions = scanState.committed
        ? `<div class="bg-green-100 border-2 border-ink text-green-900 p-4 rounded-xl text-xs flex items-center justify-between font-mono font-bold shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]"><div class="flex items-center gap-2">${icon('check', 'w-5 h-5 text-green-700')}<span>All stock items successfully committed to store ledger!</span></div><button data-action="tab" data-tab="inventory" class="px-3 py-1.5 bg-ink text-white rounded font-bold hover:bg-slate-800 transition">View Updated Stock →</button></div>`
        : `<div class="flex justify-end gap-3 pt-2"><button data-action="scan-clear" class="px-4 py-2 bg-white text-ink text-xs bento-btn rounded-lg">Cancel</button><button data-action="scan-commit" class="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-ink text-xs bento-btn rounded-lg flex items-center gap-2">${icon('upright', 'w-4 h-4')}<span>Confirm & Commit to Stock Ledger</span></button></div>`;
      inner = `<div class="space-y-4">
        <div class="bento-card-dark p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div><span class="text-slate-400 block text-[10px] uppercase">Doc Type & Reference:</span><strong class="text-amber-300 font-bold text-sm">${esc(r.documentType)} (#${esc(r.documentNumber)})</strong></div>
          <div><span class="text-slate-400 block text-[10px] uppercase">Vendor / Supplier:</span><strong class="text-slate-100 font-semibold">${esc(r.supplierOrCustomer)}</strong></div>
          <div><span class="text-slate-400 block text-[10px] uppercase">Date:</span><strong class="text-slate-100 font-mono">${esc(r.date)}</strong></div>
        </div>
        <div class="bento-card overflow-hidden divide-y-2 divide-ink">
          <div class="bg-ink text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest grid grid-cols-12"><span class="col-span-5">SCANNED LINE ITEM</span><span class="col-span-2">QTY</span><span class="col-span-5">MATCHED CATALOG ITEM</span></div>
          ${lines}
        </div>
        ${actions}
      </div>`;
    }
    return `<div class="flex flex-col md:flex-row gap-6">
      <div class="w-full md:w-1/3 bg-[#f1f5f9] p-3 rounded-xl border-2 border-ink flex flex-col items-center shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
        <img src="${scanState.image}" alt="Scanned Document" class="w-full max-h-80 object-contain rounded border border-ink" />
        <label class="mt-3 text-xs font-mono text-amber-600 hover:underline font-bold cursor-pointer">Upload Different Image<input type="file" id="scan-file" accept="image/*" class="hidden" /></label>
      </div>
      <div class="w-full md:w-2/3 space-y-4">${inner}</div>
    </div>`;
  }

  // ---------------------------------------------------------------- voice
  const voiceState = { transcript: '', loading: false, result: null, error: null, committed: false };
  const voiceSamples = [
    'Issued 20 bags of Portland Cement 32.5 to Site Manager David for floor slab',
    'Received 15 rolls of binding wire from SteelCraft Global',
    'Issued 8 pieces of Y12 Rebar and 4 Yellow Safety Helmets to Plumbing Team',
  ];

  function viewVoice() {
    let inner = '';
    if (voiceState.loading) {
      inner = `<div class="bento-card-dark p-6 flex flex-col items-center justify-center text-center"><div class="w-7 h-7 border-4 border-ink border-t-amber-400 rounded-full animate-spin mb-2"></div><p class="text-xs font-mono font-bold text-slate-200">Gemini AI parsing NLP intent & matching stock catalog...</p></div>`;
    } else if (voiceState.error) {
      inner = `<div class="p-4 bg-red-100 border-2 border-red-600 text-red-900 rounded-lg text-xs font-mono font-bold flex items-center gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">${icon('alert', 'w-4 h-4')}<span>${esc(voiceState.error)}</span></div>`;
    } else if (voiceState.result) {
      const r = voiceState.result;
      const isRecv = r.intent === 'RECEIVE';
      const items = r.extractedItems.map(function (l) {
        const m = l.matchingResult;
        return `<div class="bg-white p-3.5 rounded-lg border-2 border-ink flex items-center justify-between gap-3 text-xs shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
          <div><div class="flex items-center gap-2"><span class="font-bold text-ink">${esc(m.item ? m.item.name : l.rawDescription)}</span><span class="text-[10px] bg-ink text-white font-mono px-1.5 py-0.5 rounded">${esc(m.item ? m.item.code : 'UNMATCHED')}</span></div><p class="text-[11px] text-slate-500 font-serif italic mt-0.5">${esc(m.reasoning || '')}</p></div>
          <div class="text-right flex-shrink-0"><span class="text-sm font-black font-mono text-ink block">${isRecv ? '+' : '-'}${l.quantity} ${esc(l.unit)}</span><span class="text-[10px] text-green-800 font-mono font-bold bg-green-100 border border-green-600 px-1.5 py-0.5 rounded">${m.confidence}% match (${m.stage})</span></div>
        </div>`;
      }).join('');
      const actions = voiceState.committed
        ? `<div class="bg-green-100 border-2 border-ink text-green-900 p-4 rounded-lg text-xs flex items-center justify-between font-mono font-bold shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]"><div class="flex items-center gap-2">${icon('check', 'w-5 h-5 text-green-700')}<span>Transaction logged & stock balances updated!</span></div><button data-action="tab" data-tab="inventory" class="px-3 py-1.5 bg-ink text-white rounded font-bold hover:bg-slate-800 transition">View Catalog →</button></div>`
        : `<div class="flex justify-end gap-3 pt-2"><button data-action="voice-discard" class="px-4 py-2 bg-white text-ink text-xs bento-btn rounded-lg">Discard</button><button data-action="voice-commit" class="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-ink text-xs bento-btn rounded-lg flex items-center gap-2">${icon('sparkles', 'w-4 h-4 text-ink')}<span>Confirm & Post Transaction</span></button></div>`;
      inner = `<div class="bento-card p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-3">
          <div class="flex items-center gap-2"><span class="text-xs font-mono font-bold px-2.5 py-1 rounded border border-ink flex items-center gap-1 ${isRecv ? 'bg-red-100 text-red-800' : 'bg-ink text-white'}">${isRecv ? icon('downleft', 'w-3.5 h-3.5 text-red-600') + '<span>RECEIVE STOCK (IN)</span>' : icon('upright', 'w-3.5 h-3.5 text-white') + '<span>ISSUE STOCK (OUT)</span>'}</span><span class="text-xs font-mono font-bold text-ink">Ref: #${esc(r.referenceNo)}</span></div>
          <span class="text-xs text-slate-700 font-mono">Recipient/Site: <strong class="text-ink">${esc(r.targetRecipientOrSupplier)}</strong></span>
        </div>
        <div class="bg-[#f1f5f9] p-3 rounded-lg border-2 border-ink text-xs font-mono"><span class="font-bold text-slate-600 block text-[10px] uppercase tracking-widest mb-0.5">Parsed AI Summary:</span><p class="font-bold text-ink">${esc(r.summaryNote)}</p></div>
        <div class="space-y-2"><span class="text-xs font-bold text-ink block uppercase tracking-wider font-mono">Matched Catalog Items:</span>${items}</div>
        ${actions}
      </div>`;
    }

    const samples = voiceSamples.map(function (c) {
      return `<button data-action="voice-sample" data-text="${esc(c)}" class="text-[11px] bg-white border border-ink hover:bg-amber-100 text-ink px-2.5 py-1 rounded font-bold transition shadow-xs">"${esc(c)}"</button>`;
    }).join('');

    return `<div class="space-y-6 max-w-4xl mx-auto">
      <div class="bento-card p-6 space-y-5">
        <div class="border-b-2 border-ink pb-4"><h2 class="text-lg font-black uppercase tracking-tight text-ink flex items-center gap-2">${icon('mic', 'w-5 h-5 text-amber-500')}<span>Voice & Natural Language Stock Command</span></h2><p class="text-xs font-mono text-slate-600 mt-1">Speak or type store actions (e.g. "Issued 10 bags cement to David"). Gemini AI identifies action intent, quantities, and catalog item matches.</p></div>
        <div class="space-y-4">
          <div class="flex flex-col sm:flex-row items-stretch gap-3">
            <button data-action="voice-mic" id="voice-mic" class="p-4 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition flex-shrink-0 border-2 border-ink bg-ink text-white hover:bg-slate-800 shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">${icon('mic', 'w-5 h-5 text-amber-400')}<span id="voice-mic-label">Tap to Speak</span></button>
            <div class="flex-1 relative"><input id="voice-input" type="text" placeholder="Or type command: 'Issued 5 bags cement 32.5 to Site B'..." value="${esc(voiceState.transcript)}" class="w-full h-full px-4 py-3 bg-[#f1f5f9] border-2 border-ink rounded-lg text-xs font-mono font-bold focus:outline-none focus:bg-white text-ink pr-12" />
              <button data-action="voice-send" class="absolute right-2 top-2 bottom-2 px-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-ink rounded border-2 border-ink flex items-center justify-center transition font-bold">${icon('send', 'w-4 h-4')}</button></div>
          </div>
          <div class="flex items-center gap-2 flex-wrap font-mono"><span class="text-[11px] font-bold text-slate-500 uppercase">Sample Prompts:</span>${samples}</div>
          ${inner}
        </div>
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- workbench
  const wbState = { query: 'Simba Cement 50kg', loading: false, result: null, error: null, aliasItem: '', aliasText: '', aliasOk: null };

  function viewWorkbench() {
    if (!wbState.aliasItem && state.items[0]) wbState.aliasItem = state.items[0].id;
    const stages = [
      ['Stage 1: Exact SKU / Code', '100% confidence for identical item codes or names', '100%'],
      ['Stage 2: Normalized Title', '99% confidence removing case, punctuation, spacing', '99%'],
      ['Stage 3: Registered Alias', '98% confidence matching slang/trade shorthand', '98%'],
      ['Stage 4: Fuzzy Token Jaccard', '85-95% confidence on word token overlap', '85-95%'],
      ['Stage 5: Gemini Semantic AI', 'Server-side LLM reasoning for novel terms', 'AI'],
    ];
    const presets = ['Cement 32.5', 'Tie Wire', 'Y12 Steel Rod', '2" Plastic Pipe', 'Yellow Hard Hat'];
    const resultHtml = wbState.result ? (() => {
      const r = wbState.result;
      const itemHtml = r.item
        ? `<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-800 p-4 rounded-lg border border-slate-700"><div><span class="text-xs text-slate-400 font-bold block uppercase">Matched Stock Item:</span><h3 class="text-base font-black text-white">${esc(r.item.name)}</h3><p class="text-xs text-slate-300 mt-0.5">Code: <code class="text-amber-300 font-bold">${esc(r.item.code)}</code> • Category: ${esc(r.item.category)}</p></div><div class="text-left sm:text-right"><span class="text-xs text-slate-400 block uppercase">Current Balance:</span><strong class="text-sm font-black text-green-400">${r.item.currentStock} ${esc(r.item.unit)}</strong></div></div>`
        : `<div class="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-lg font-bold">No catalog item matched with sufficient confidence.</div>`;
      return `<div class="bento-card-dark p-5 space-y-4 font-mono"><div class="flex items-center justify-between border-b border-slate-700 pb-3"><span class="text-xs text-slate-300 font-bold uppercase">Pipeline Match Result:</span><span class="text-xs font-bold px-2.5 py-1 rounded border border-ink ${r.confidence >= 95 ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}">${r.confidence}% Confidence (${r.stage})</span></div>${itemHtml}<div class="text-xs text-slate-300 space-y-1"><span class="text-slate-400 font-bold block uppercase">AI Decision Reasoning:</span><p class="font-serif italic bg-black p-3 rounded-lg border border-slate-800">${esc(r.reasoning || '')}</p></div></div>`;
    })() : (wbState.error ? `<div class="p-4 bg-red-100 border-2 border-red-600 text-red-900 rounded-lg text-xs font-mono font-bold">${esc(wbState.error)}</div>` : '');

    const itemOpts = state.items.map(function (i) { return `<option value="${i.id}">${esc(i.name)} [${esc(i.code)}]</option>`; }).join('');
    const stageCards = stages.map(function (st) {
      return `<div class="p-3 bg-[#f1f5f9] rounded-lg border-2 border-ink flex items-start justify-between gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]"><div><h4 class="font-bold text-ink uppercase">${st[0]}</h4><p class="text-slate-600 font-sans text-[11px] mt-0.5">${st[1]}</p></div><span class="bg-purple-100 border border-purple-600 text-purple-900 font-bold px-2 py-0.5 rounded text-[10px] flex-shrink-0">${st[2]}</span></div>`;
    }).join('');
    const presetBtns = presets.map(function (q) { return `<button data-action="wb-preset" data-text="${esc(q)}" class="bg-white border border-ink hover:bg-purple-100 text-ink px-2.5 py-1 rounded text-[11px] font-bold transition shadow-xs">"${esc(q)}"</button>`; }).join('');

    return `<div class="space-y-6 max-w-5xl mx-auto">
      <div class="bento-card p-6 space-y-5">
        <div class="border-b-2 border-ink pb-4"><h2 class="text-lg font-black uppercase tracking-tight text-ink flex items-center gap-2">${icon('cpu', 'w-5 h-5 text-purple-600')}<span>Multi-Stage AI Item Matching Engine Workbench</span></h2><p class="text-xs font-mono text-slate-600 mt-1">Test how messy descriptions from voice commands or scanned receipt lines map to catalog SKUs across the 5 pipeline stages.</p></div>
        <div class="space-y-4">
          <div class="flex flex-col sm:flex-row items-stretch gap-3">
            <div class="relative flex-1">${icon('search', 'w-4 h-4 absolute left-3.5 top-3.5 text-ink')}<input id="wb-query" type="text" value="${esc(wbState.query)}" class="w-full pl-10 pr-4 py-3 bg-[#f1f5f9] border-2 border-ink rounded-lg text-xs font-mono font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <button data-action="wb-run" class="px-5 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold font-mono text-xs rounded-lg border-2 border-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center justify-center gap-2 uppercase tracking-wider">${icon('sparkles', 'w-4 h-4')}<span>Run Matching Engine</span></button>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs font-mono"><span class="text-slate-500 font-bold text-[11px] uppercase">Quick test inputs:</span>${presetBtns}</div>
          ${resultHtml}
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="bento-card p-6 space-y-4"><h3 class="font-black text-ink text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 border-ink pb-3 font-mono">${icon('cpu', 'w-4 h-4 text-purple-600')}<span>5-Stage Matching Architecture</span></h3><div class="space-y-3 text-xs font-mono">${stageCards}</div></div>
        <div class="bento-card p-6 space-y-4"><h3 class="font-black text-ink text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 border-ink pb-3 font-mono">${icon('file', 'w-4 h-4 text-amber-500')}<span>Train Engine (Add Alias Mapping)</span></h3>
          <p class="text-xs font-mono text-slate-600">Teach the system new local shorthand terms, brand synonyms, or supplier names.</p>
          <form id="wb-alias-form" class="space-y-3 font-mono">
            <div><label class="text-xs font-bold text-ink block mb-1 uppercase">Select Target Catalog Item:</label><select id="wb-alias-item" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg text-xs font-bold text-ink">${itemOpts}</select></div>
            <div><label class="text-xs font-bold text-ink block mb-1 uppercase">New Alias / Trade Shorthand:</label><input id="wb-alias-text" type="text" placeholder="e.g. 'Simba Cement', 'Tie Wire'" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg text-xs font-bold text-ink focus:outline-none focus:bg-white" /></div>
            ${wbState.aliasOk ? `<div class="p-2.5 bg-green-100 text-green-900 border-2 border-ink text-xs font-bold rounded-lg flex items-center gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">${icon('check', 'w-4 h-4 text-green-700')}<span>${esc(wbState.aliasOk)}</span></div>` : ''}
            <button type="submit" class="w-full py-2.5 bg-ink hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-lg border-2 border-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center justify-center gap-2">${icon('plus', 'w-4 h-4 text-amber-400')}<span>Register Alias Mapping</span></button>
          </form>
        </div>
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- audit
  async function viewAudit() {
    let logs = [];
    try { const d = await apiGet('/audit-logs'); logs = d.logs || []; } catch (e) {}
    const aiLogs = logs.filter(function (l) { return l.source !== 'MANUAL'; });
    const tp = aiLogs.filter(function (l) { return l.aiMatchAccuracy === 'TRUE_POSITIVE'; }).length;
    const acc = aiLogs.length ? Math.round(tp / aiLogs.length * 1000) / 10 : 96.5;

    const rows = logs.map(function (l) {
      const cls = l.source === 'AI_IMAGE' ? 'bg-amber-100 text-amber-900' : (l.source === 'AI_VOICE' ? 'bg-purple-100 text-purple-900' : 'bg-slate-100 text-ink');
      return `<div class="p-4 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1"><div class="flex items-center gap-2 flex-wrap"><span class="font-mono text-[11px] text-slate-500 font-bold">${esc(l.id)}</span><span class="font-bold text-ink uppercase">${esc(l.action)}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-ink ${cls}">${esc(l.source)}</span></div><p class="text-slate-800 font-medium text-xs font-sans">${esc(l.details)}</p></div>
        <div class="text-left sm:text-right flex-shrink-0"><span class="text-[11px] text-slate-500 font-mono block">${dt(l.timestamp)}</span><span class="text-[10px] text-green-900 font-bold bg-green-100 border border-green-600 px-1.5 py-0.5 rounded inline-block mt-1">Confirmed & Verified</span></div>
      </div>`;
    }).join('') || '<div class="p-8 text-center text-slate-400 font-mono">No audit logs yet.</div>';

    return `<div class="space-y-6 max-w-5xl mx-auto font-mono">
      <div class="bento-card-dark p-6 space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700 pb-4">
          <div><h2 class="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">${icon('shield', 'w-5 h-5 text-emerald-400')}<span>Audit Trail & AI Performance Reporting</span></h2><p class="text-xs text-slate-300 mt-1">Complete transactional audit log for all manual and AI-assisted inventory updates.</p></div>
          <button data-action="backup" class="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-ink text-xs font-bold rounded border-2 border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition flex items-center gap-2 self-start sm:self-auto uppercase tracking-wider">${icon('download', 'w-4 h-4 text-ink')}<span>Download Full JSON Backup</span></button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div class="bg-slate-800 p-4 rounded-lg border border-slate-700"><span class="text-slate-400 block font-bold text-[10px] uppercase">AI Match Accuracy Rate:</span><span class="text-2xl font-black text-amber-300 mt-1 block">${acc}%</span><p class="text-[10px] text-slate-400 font-sans mt-1">Verified true positive matches vs user edits</p></div>
          <div class="bg-slate-800 p-4 rounded-lg border border-slate-700"><span class="text-slate-400 block font-bold text-[10px] uppercase">AI Transactions Processed:</span><span class="text-2xl font-black text-emerald-400 mt-1 block">${aiLogs.length}</span><p class="text-[10px] text-slate-400 font-sans mt-1">Vision receipts & Voice NLP commands</p></div>
          <div class="bg-slate-800 p-4 rounded-lg border border-slate-700"><span class="text-slate-400 block font-bold text-[10px] uppercase">Storage Safeguards:</span><span class="text-xs font-bold text-slate-200 mt-1 block">LOCK_EX Atomic JSON Storage</span><p class="text-[10px] text-slate-400 font-sans mt-1">Exclusive lock & .tmp file swap strategy</p></div>
        </div>
      </div>
      <div class="bento-card overflow-hidden"><div class="p-4 border-b-2 border-ink bg-[#f1f5f9] flex items-center justify-between"><h3 class="font-black text-ink text-sm uppercase tracking-wider flex items-center gap-2">${icon('shield', 'w-4 h-4 text-ink')}<span>Audit Log Activity Stream (${logs.length})</span></h3></div><div class="divide-y-2 divide-ink text-xs">${rows}</div></div>
    </div>`;
  }

  // ---------------------------------------------------------------- modals
  function openItemModal(itemId) {
    const item = itemId ? state.items.find(function (i) { return i.id === itemId; }) : null;
    const cats = state.categories.map(function (c) {
      const sel = item && item.category === c.name ? 'selected' : '';
      return `<option value="${esc(c.name)}" ${sel}>${esc(c.name)}</option>`;
    }).join('');
    const aliases = item && item.aliases ? item.aliases.join('\n') : '';
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="bento-card max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b-2 border-ink pb-3"><h3 class="font-black text-ink text-base uppercase tracking-tight font-mono">${item ? 'Edit Catalog Item' : 'Add New Inventory Item'}</h3><button data-action="modal-close" class="p-1 text-ink hover:bg-slate-200 rounded border border-ink">${icon('x', 'w-5 h-5')}</button></div>
        <div id="item-error" class="p-3 bg-red-100 text-red-900 text-xs rounded-lg border-2 border-red-600 font-mono font-bold shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]" hidden></div>
        <form id="item-form" class="space-y-4 text-xs font-mono">
          <input type="hidden" id="item-id" value="${item ? esc(item.id) : ''}" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2"><label class="font-bold text-ink block mb-1 uppercase">Item Title / Description *</label><input id="f-name" type="text" placeholder="e.g. Portland Cement 32.5N (50kg)" value="${item ? esc(item.name) : ''}" required class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">SKU / Item Code</label><input id="f-code" type="text" placeholder="Auto-generated if blank" value="${item ? esc(item.code) : ''}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-mono font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Category *</label><select id="f-cat" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white">${cats}</select></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Unit of Measure *</label><input id="f-unit" type="text" placeholder="Bags, Rolls, Pieces" value="${item ? esc(item.unit) : 'Bags'}" required class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Unit Price ($)</label><input id="f-price" type="number" step="0.01" value="${item ? item.unitPrice : 0}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-mono font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Initial / Current Stock</label><input id="f-stock" type="number" value="${item ? item.currentStock : 0}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-mono font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Low Stock Warning Threshold</label><input id="f-min" type="number" value="${item ? item.minStock : 10}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-mono font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Physical Location</label><input id="f-loc" type="text" placeholder="e.g. Warehouse A - Bay 2" value="${item ? esc(item.location) : ''}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white" /></div>
            <div><label class="font-bold text-ink block mb-1 uppercase">Default Supplier</label><input id="f-supplier" type="text" placeholder="e.g. Apex Cement Industries" value="${item ? esc(item.supplier || '') : ''}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white" /></div>
          </div>
          <div class="border-t-2 border-ink pt-3 space-y-2"><label class="font-bold text-ink block uppercase">Registered AI Aliases (one per line, trade shorthand)</label><textarea id="f-aliases" rows="3" placeholder="Simba Cement&#10;50kg Cement" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white">${esc(aliases)}</textarea></div>
          <div class="flex justify-end gap-2 border-t-2 border-ink pt-4">
            <button type="button" data-action="modal-close" class="px-4 py-2 bg-white text-ink font-bold rounded-lg bento-btn">Cancel</button>
            <button type="submit" class="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-ink font-bold rounded-lg bento-btn flex items-center gap-2">${icon('package', 'w-4 h-4 text-ink')}<span>${item ? 'Save Changes' : 'Create Item'}</span></button>
          </div>
        </form>
      </div>
    </div>`;
    document.getElementById('item-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const errBox = document.getElementById('item-error');
      errBox.hidden = true;
      const payload = {
        id: document.getElementById('item-id').value || undefined,
        name: document.getElementById('f-name').value,
        code: document.getElementById('f-code').value,
        category: document.getElementById('f-cat').value,
        unit: document.getElementById('f-unit').value,
        unitPrice: parseFloat(document.getElementById('f-price').value) || 0,
        currentStock: parseFloat(document.getElementById('f-stock').value) || 0,
        minStock: parseFloat(document.getElementById('f-min').value) || 0,
        location: document.getElementById('f-loc').value,
        supplier: document.getElementById('f-supplier').value,
        aliases: document.getElementById('f-aliases').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
      };
      try {
        await apiPost('/inventory/item', payload);
        closeModal();
        toast('Item saved.', 'success');
        await loadAll();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });
  }

  function openQuickTxn(itemId, type) {
    const item = state.items.find(function (i) { return i.id === itemId; });
    if (!item) return;
    const isIn = type === 'IN';
    const defRef = isIn ? ('REC-' + String(Date.now()).slice(-5)) : ('ISSUE-' + String(Date.now()).slice(-5));
    const defParty = isIn ? (item.supplier || 'Vendor') : 'Site Manager';
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4 font-mono">
      <div class="bento-card max-w-md w-full p-6 space-y-4 text-xs">
        <div class="flex items-center justify-between border-b-2 border-ink pb-3"><h3 class="font-black text-ink text-sm uppercase">Record Transaction: <span class="text-amber-600">${esc(item.name)}</span></h3><button data-action="modal-close" class="p-1 text-ink hover:bg-slate-200 rounded border border-ink">${icon('x', 'w-5 h-5')}</button></div>
        <div id="txn-error" class="p-3 bg-red-100 text-red-900 rounded-lg border-2 border-red-600 font-bold shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]" hidden></div>
        <form id="txn-form" class="space-y-3 font-mono">
          <div class="flex gap-2 p-1.5 bg-[#f1f5f9] border-2 border-ink rounded-lg">
            <button type="button" data-txn-type="IN" class="flex-1 py-2 rounded font-bold flex items-center justify-center gap-1.5 transition border border-ink ${isIn ? 'bg-red-600 text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-ink'}">${icon('downleft', 'w-4 h-4')}<span>Receive (IN)</span></button>
            <button type="button" data-txn-type="OUT" class="flex-1 py-2 rounded font-bold flex items-center justify-center gap-1.5 transition border border-ink ${!isIn ? 'bg-ink text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-ink'}">${icon('upright', 'w-4 h-4')}<span>Issue (OUT)</span></button>
          </div>
          <input type="hidden" id="txn-type" value="${type}" />
          <div><label class="font-bold text-ink block mb-1 uppercase">Quantity (${esc(item.unit)}) *</label><input id="txn-qty" type="number" min="1" value="10" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-mono text-sm font-black text-ink focus:outline-none focus:bg-white" required /></div>
          <div><label class="font-bold text-ink block mb-1 uppercase">Document / Reference No.</label><input id="txn-ref" type="text" value="${defRef}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-mono font-bold text-ink focus:outline-none focus:bg-white" /></div>
          <div><label class="font-bold text-ink block mb-1 uppercase" id="txn-party-label">${isIn ? 'Received From (Supplier/Vendor)' : 'Issued To (Person/Site Engineer)'}</label><input id="txn-party" type="text" value="${esc(defParty)}" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg font-bold text-ink focus:outline-none focus:bg-white" /></div>
          <div><label class="font-bold text-ink block mb-1 uppercase">Notes / Purpose</label><textarea id="txn-notes" rows="2" placeholder="e.g. Ground floor slab casting" class="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-ink rounded-lg text-ink focus:outline-none focus:bg-white"></textarea></div>
          <div class="flex justify-end gap-2 border-t-2 border-ink pt-3"><button type="button" data-action="modal-close" class="px-4 py-2 bg-white text-ink font-bold rounded-lg bento-btn">Cancel</button><button type="submit" class="px-5 py-2 text-white font-bold rounded-lg border-2 border-ink shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition ${isIn ? 'bg-red-600 hover:bg-red-500' : 'bg-ink hover:bg-slate-800'}">Post Transaction</button></div>
        </form>
      </div>
    </div>`;

    root.querySelectorAll('[data-txn-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const t = btn.getAttribute('data-txn-type');
        document.getElementById('txn-type').value = t;
        const inBtn = root.querySelector('[data-txn-type="IN"]');
        const outBtn = root.querySelector('[data-txn-type="OUT"]');
        inBtn.className = 'flex-1 py-2 rounded font-bold flex items-center justify-center gap-1.5 transition border border-ink ' + (t === 'IN' ? 'bg-red-600 text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-ink');
        outBtn.className = 'flex-1 py-2 rounded font-bold flex items-center justify-center gap-1.5 transition border border-ink ' + (t === 'OUT' ? 'bg-ink text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-ink');
        document.getElementById('txn-party-label').textContent = t === 'IN' ? 'Received From (Supplier/Vendor)' : 'Issued To (Person/Site Engineer)';
      });
    });

    document.getElementById('txn-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const errBox = document.getElementById('txn-error');
      errBox.hidden = true;
      const qty = parseFloat(document.getElementById('txn-qty').value);
      if (!qty || qty <= 0) { errBox.textContent = 'Please enter a valid positive quantity.'; errBox.hidden = false; return; }
      try {
        await apiPost('/inventory/transaction', {
          itemId: item.id,
          type: document.getElementById('txn-type').value,
          quantity: qty,
          unitPrice: item.unitPrice,
          referenceNo: document.getElementById('txn-ref').value,
          issuedToReceivedFrom: document.getElementById('txn-party').value,
          notes: document.getElementById('txn-notes').value,
          source: 'MANUAL',
        });
        closeModal();
        toast('Transaction posted.', 'success');
        await loadAll();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });
  }

  function openAliasModal(itemId) {
    // Jump to workbench and prefill the alias item select + focus the input
    state.activeTab = 'workbench';
    if (!wbState.aliasItem) wbState.aliasItem = itemId;
    render();
    setTimeout(function () {
      const sel = document.getElementById('wb-alias-item');
      const inp = document.getElementById('wb-alias-text');
      if (sel) sel.value = itemId;
      if (inp) inp.focus();
    }, 30);
  }

  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

  // ---------------------------------------------------------------- actions
  async function handleAction(action, el) {
    switch (action) {
      case 'tab': {
        const t = el.dataset.tab;
        state.activeTab = t;
        if (t !== 'stock-card' && t !== 'image-scan' && t !== 'voice' && t !== 'workbench' && t !== 'audit') {
          // reset transient view state on leaving
        }
        await loadAll();
        // scroll top
        window.scrollTo(0, 0);
        break;
      }
      case 'new-item': openItemModal(null); break;
      case 'edit-item': openItemModal(el.dataset.id); break;
      case 'quick-txn': openQuickTxn(el.dataset.id, el.dataset.type); break;
      case 'select-stock-card':
        state.selectedStockCardId = el.dataset.id;
        state.activeTab = 'stock-card';
        await loadAll();
        window.scrollTo(0, 0);
        break;
      case 'add-alias': openAliasModal(el.dataset.id); break;
      case 'backup': window.open(API + '/backup', '_blank'); break;
      case 'refresh': await loadAll(); toast('Refreshed.', 'success'); break;

      case 'scan-demo': await runScanDemo(el.dataset.type); break;
      case 'scan-clear': scanState.image = null; scanState.result = null; scanState.error = null; scanState.committed = false; render(); break;
      case 'scan-commit': await commitScan(); break;

      case 'voice-mic': startVoiceDictation(); break;
      case 'voice-send': await runVoice(); break;
      case 'voice-sample': await runVoice(el.dataset.text); break;
      case 'voice-discard': voiceState.result = null; voiceState.error = null; render(); break;
      case 'voice-commit': await commitVoice(); break;

      case 'wb-run': await runMatch(); break;
      case 'wb-preset': await runMatch(el.dataset.text); break;

      case 'export-csv': exportStockCardCsv(el.dataset.id); break;
      case 'modal-close': closeModal(); break;
    }
  }

  // ---- scan
  async function processScan(base64) {
    scanState.loading = true; scanState.image = base64; scanState.error = null; scanState.result = null; scanState.committed = false;
    render();
    try {
      const d = await apiPost('/ai/scan-image', { imageBase64: base64 });
      scanState.result = d;
    } catch (e) {
      scanState.error = e.message || 'Error communicating with Gemini Vision API.';
    } finally {
      scanState.loading = false;
      render();
    }
  }
  async function runScanDemo(type) {
    const dataUrl = buildSampleReceipt(type);
    await processScan(dataUrl);
  }
  function buildSampleReceipt(type) {
    const c = document.createElement('canvas');
    c.width = 600; c.height = 750;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 600, 750);
    ctx.fillStyle = '#1a1a1a'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText(type === 'cement' ? 'APEX CEMENT INDUSTRIES' : 'STEELCRAFT GLOBAL HARDWARE', 40, 60);
    ctx.fillStyle = '#475569'; ctx.font = '14px sans-serif';
    ctx.fillText('DELIVERY NOTE & RECEIPT STATEMENT', 40, 90);
    ctx.fillText('Doc No: ' + (type === 'cement' ? 'PO-9041' : 'DEL-8812'), 40, 115);
    ctx.fillText('Date: ' + new Date().toISOString().split('T')[0], 400, 115);
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, 140); ctx.lineTo(560, 140); ctx.stroke();
    ctx.fillStyle = '#1a1a1a'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('ITEM DESCRIPTION', 40, 170); ctx.fillText('QTY', 360, 170); ctx.fillText('UNIT PRICE', 450, 170);
    ctx.font = '14px sans-serif';
    if (type === 'cement') {
      ctx.fillText('1. Simba Portland Cement 32.5 (50kg)', 40, 210); ctx.fillText('200 Bags', 360, 210); ctx.fillText('$12.50', 450, 210);
      ctx.fillText('2. Galvanized Tie Wire 1.6mm', 40, 250); ctx.fillText('15 Rolls', 360, 250); ctx.fillText('$28.00', 450, 250);
    } else {
      ctx.fillText('1. Steel Rebar Y12 (6m Lengths)', 40, 210); ctx.fillText('50 Pcs', 360, 210); ctx.fillText('$14.20', 450, 210);
      ctx.fillText('2. 2 inch PVC Pipe Class D', 40, 250); ctx.fillText('25 Lengths', 360, 250); ctx.fillText('$18.75', 450, 250);
    }
    ctx.fillStyle = '#64748b'; ctx.font = 'italic 12px sans-serif';
    ctx.fillText('Received in good condition by Store Manager', 40, 700);
    return c.toDataURL('image/png');
  }
  async function commitScan() {
    if (!scanState.result) return;
    const r = scanState.result;
    let okCount = 0;
    for (const line of r.lineItems) {
      if (line.matchingResult && line.matchingResult.item) {
        try {
          await apiPost('/inventory/transaction', {
            itemId: line.matchingResult.item.id,
            type: 'IN',
            quantity: line.quantity,
            unitPrice: line.unitPrice || line.matchingResult.item.unitPrice,
            referenceNo: r.documentNumber || 'REC-AI',
            issuedToReceivedFrom: r.supplierOrCustomer || 'Scanned Supplier',
            notes: 'AI Image Scan from ' + r.documentType + '. Matched via ' + line.matchingResult.stage + ' (' + line.matchingResult.confidence + '%).',
            source: 'AI_IMAGE',
          });
          okCount++;
        } catch (e) { toast('Line "' + line.rawDescription + '": ' + e.message, 'error'); }
      }
    }
    scanState.committed = true;
    toast(okCount + ' stock item(s) committed to ledger.', 'success');
    render();
    await loadAll();
  }

  // ---- voice
  async function runVoice(text) {
    const input = document.getElementById('voice-input');
    const txt = text !== undefined ? text : (input ? input.value : '');
    if (!txt || !txt.trim()) return;
    voiceState.transcript = txt;
    voiceState.loading = true; voiceState.error = null; voiceState.result = null; voiceState.committed = false;
    render();
    try {
      voiceState.result = await apiPost('/ai/process-voice', { transcript: txt });
    } catch (e) {
      voiceState.error = e.message || 'Error communicating with Gemini NLP service.';
    } finally {
      voiceState.loading = false;
      render();
    }
  }
  async function commitVoice() {
    if (!voiceState.result) return;
    const r = voiceState.result;
    const type = r.intent === 'RECEIVE' ? 'IN' : 'OUT';
    let okCount = 0;
    for (const line of r.extractedItems) {
      if (line.matchingResult && line.matchingResult.item) {
        try {
          await apiPost('/inventory/transaction', {
            itemId: line.matchingResult.item.id,
            type: type,
            quantity: line.quantity,
            unitPrice: line.matchingResult.item.unitPrice,
            referenceNo: r.referenceNo || ('VOICE-' + String(Date.now()).slice(-4)),
            issuedToReceivedFrom: r.targetRecipientOrSupplier || 'Storekeeper',
            notes: 'Voice Command NLP: "' + r.transcript + '". Matched ' + line.matchingResult.item.name + ' (' + line.matchingResult.confidence + '% confidence).',
            source: 'AI_VOICE',
          });
          okCount++;
        } catch (e) { toast('Line "' + line.rawDescription + '": ' + e.message, 'error'); }
      }
    }
    voiceState.committed = true;
    toast(okCount + ' transaction(s) posted.', 'success');
    render();
    await loadAll();
  }
  function startVoiceDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const label = document.getElementById('voice-mic-label');
    if (!SR) { toast('Speech recognition not supported in this browser. Type the command instead.', 'error'); return; }
    const rec = new SR();
    rec.continuous = false; rec.interimResults = false; rec.lang = 'en-US';
    rec.onstart = function () { if (label) label.textContent = 'Listening...'; };
    rec.onend = function () { if (label) label.textContent = 'Tap to Speak'; };
    rec.onerror = function (e) { if (label) label.textContent = 'Tap to Speak'; toast('Voice error: ' + e.error, 'error'); };
    rec.onresult = function (e) {
      const t = e.results[0][0].transcript;
      const input = document.getElementById('voice-input');
      if (input) input.value = t;
      runVoice(t);
    };
    rec.start();
  }

  // ---- match
  async function runMatch(text) {
    const input = document.getElementById('wb-query');
    const q = text !== undefined ? text : (input ? input.value : '');
    if (!q || !q.trim()) return;
    wbState.query = q;
    wbState.loading = true; wbState.error = null; wbState.result = null;
    render();
    try {
      wbState.result = await apiPost('/ai/match', { query: q });
    } catch (e) {
      wbState.error = e.message || 'Error running match test.';
    } finally {
      wbState.loading = false;
      render();
    }
  }

  // ---- csv
  async function exportStockCardCsv(itemId) {
    let item = state.items.find(function (i) { return i.id === itemId; });
    let txns = [];
    try {
      const d = await apiGet('/inventory/stock-card/' + encodeURIComponent(itemId));
      item = d.item; txns = d.transactions || [];
    } catch (e) {}
    if (!item) return;
    const headers = ['Date', 'Type', 'Ref No', 'Issued To / Received From', 'Quantity', 'Balance After', 'Source', 'Notes'];
    const rows = txns.map(function (t) {
      return [dt(t.timestamp), t.type, t.referenceNo, '"' + (t.issuedToReceivedFrom || '') + '"', t.quantity, t.balanceAfter, t.source, '"' + (t.notes || '') + '"'];
    });
    const csv = [headers.join(',')].concat(rows.map(function (r) { return r.join(','); })).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'StockCard_' + item.code + '_' + Date.now() + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------------------------------------------------------------- binding
  function bindShell() {
    // inventory live filters
    const search = document.getElementById('inv-search');
    if (search) {
      search.value = invLocal.search;
      search.addEventListener('input', function () { invLocal.search = search.value; renderInvBody(); });
    }
    const cat = document.getElementById('inv-cat');
    if (cat) {
      cat.value = invLocal.category;
      cat.addEventListener('change', function () { invLocal.category = cat.value; renderInvBody(); });
    }
    const low = document.getElementById('inv-low');
    if (low) low.addEventListener('click', function () { invLocal.lowOnly = !invLocal.lowOnly; render(); });

    // scan file upload
    const sf = document.getElementById('scan-file');
    if (sf) sf.addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) { toast('File size must be under 10MB.', 'error'); return; }
      const reader = new FileReader();
      reader.onload = function () { processScan(reader.result); };
      reader.readAsDataURL(file);
    });

    // workbench alias form
    const wf = document.getElementById('wb-alias-form');
    if (wf) wf.addEventListener('submit', async function (e) {
      e.preventDefault();
      const itemId = document.getElementById('wb-alias-item').value;
      const alias = document.getElementById('wb-alias-text').value.trim();
      if (!itemId || !alias) return;
      try {
        await apiPost('/inventory/alias', { itemId: itemId, alias: alias });
        wbState.aliasOk = 'Registered alias "' + alias + '" for item!';
        wbState.aliasText = '';
        document.getElementById('wb-alias-text').value = '';
        toast('Alias registered.', 'success');
        await loadAll();
        setTimeout(function () { wbState.aliasOk = null; }, 3000);
      } catch (err) { toast(err.message, 'error'); }
    });

    // wb query enter
    const wq = document.getElementById('wb-query');
    if (wq) wq.addEventListener('keydown', function (e) { if (e.key === 'Enter') runMatch(); });

    // voice enter
    const vi = document.getElementById('voice-input');
    if (vi) vi.addEventListener('keydown', function (e) { if (e.key === 'Enter') runVoice(); });

    renderInvBody();
  }

  // Global delegated click handler
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const action = t.getAttribute('data-action');
    handleAction(action, t);
  });

  // Boot
  loadAll();
})();
