import React from 'react';
import { InventoryItem, StockTransaction, SystemStats } from '../types';
import { Package, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownLeft, FileText, CheckCircle2, ShieldCheck, Cpu } from 'lucide-react';

interface DashboardViewProps {
  stats: SystemStats | null;
  items: InventoryItem[];
  transactions: StockTransaction[];
  onSelectStockCard: (itemId: string) => void;
  onOpenNewItem: () => void;
  onOpenQuickTxn: (item?: InventoryItem, defaultType?: 'IN' | 'OUT') => void;
  setActiveTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  items,
  transactions,
  onSelectStockCard,
  onOpenNewItem,
  onOpenQuickTxn,
  setActiveTab,
}) => {
  const lowStockItems = items.filter((i) => i.currentStock <= i.minStock);

  return (
    <div className="space-y-6">
      {/* Bento Grid Metrics Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total SKUs Bento Card */}
        <div className="bento-card p-5 bg-[#f1f5f9]">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-600 mb-2">Total SKUs</h3>
          <div className="text-4xl font-black text-[#1a1a1a]">{stats?.totalItems ?? 0}</div>
          <p className="text-[11px] font-mono text-slate-500 mt-2">{stats?.totalCategories ?? 0} Active Categories</p>
        </div>

        {/* Valuation Bento Card */}
        <div className="bento-card-dark p-5">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-300 mb-2">Current Valuation</h3>
          <div className="text-4xl font-black italic font-serif text-amber-300">
            ${stats?.totalValuation.toLocaleString() ?? '0'}
          </div>
          <p className="text-[11px] font-mono opacity-70 mt-2">{stats?.totalStockCount ?? 0} Total Units</p>
        </div>

        {/* AI Confidence Progress Bento Card (Spans 2 cols on md+) */}
        <div className="md:col-span-2 bento-card p-5">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-700 mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-purple-600" />
              <span>AI Matching Engine Confidence</span>
            </span>
            <span className="text-green-600 font-mono font-bold text-xs">{stats?.aiMatchAccuracyRate ?? 96.5}%</span>
          </h3>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-semibold">Exact Match (SKU)</span>
              <div className="w-36 h-2.5 bg-gray-100 border border-[#1a1a1a] rounded-sm overflow-hidden">
                <div className="w-full h-full bg-[#1a1a1a]"></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-semibold">Alias Mapping</span>
              <div className="w-36 h-2.5 bg-gray-100 border border-[#1a1a1a] rounded-sm overflow-hidden">
                <div className="w-[98%] h-full bg-[#1a1a1a]"></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-semibold">Fuzzy Distance</span>
              <div className="w-36 h-2.5 bg-gray-100 border border-[#1a1a1a] rounded-sm overflow-hidden">
                <div className="w-[88%] h-full bg-[#1a1a1a]"></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 font-semibold">Gemini 3.6 Semantic</span>
              <div className="w-36 h-2.5 bg-gray-100 border border-[#1a1a1a] rounded-sm overflow-hidden">
                <div className="w-[95%] h-full bg-purple-600"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Alert Bento Banner */}
      {lowStockItems.length > 0 && (
        <div className="bento-card p-5 bg-red-50 border-2 border-red-600">
          <div className="flex items-center justify-between mb-3 border-b-2 border-red-200 pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h3 className="font-black text-red-900 text-xs uppercase tracking-widest">
                Critical Low Stock Alerts ({lowStockItems.length})
              </h3>
            </div>
            <span className="text-[10px] font-mono font-bold bg-red-600 text-white px-2 py-0.5 rounded">
              RESTOCK REQUIRED
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStockItems.map((item) => (
              <div key={item.id} className="bg-white p-3 rounded-lg border-2 border-[#1a1a1a] flex items-center justify-between gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
                <div>
                  <h4 className="font-bold text-[#1a1a1a] text-xs">{item.name}</h4>
                  <p className="text-[10px] font-mono text-slate-500">
                    SKU: <code className="font-bold text-[#1a1a1a]">{item.code}</code>
                  </p>
                  <p className="text-[11px] text-red-600 font-mono font-bold mt-0.5">
                    Current: {item.currentStock} {item.unit} (Min: {item.minStock})
                  </p>
                </div>
                <button
                  onClick={() => onOpenQuickTxn(item, 'IN')}
                  className="px-2.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider rounded border border-[#1a1a1a] shadow-xs transition"
                >
                  Receive
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Two Column Layout: Recent Transactions Table & Engine Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions Bento Card (2 Cols) */}
        <div className="lg:col-span-2 bento-card overflow-hidden flex flex-col">
          <div className="bg-[#1a1a1a] text-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest flex justify-between items-center">
            <span className="flex items-center gap-2">
              <Package className="w-3.5 h-3.5 text-amber-400" />
              <span>Recent Inventory Ledger Transactions</span>
            </span>
            <button
              onClick={() => setActiveTab('inventory')}
              className="text-amber-400 hover:underline text-[10px] uppercase font-mono"
            >
              View Catalog →
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-[#1a1a1a] font-serif italic text-slate-600 bg-slate-50 text-[11px]">
                  <th className="p-3">Ref ID</th>
                  <th className="p-3">Item Description</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Qty</th>
                  <th className="p-3">Source / Site</th>
                  <th className="p-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs divide-y divide-slate-200">
                {transactions.slice(0, 6).map((txn) => {
                  const isIN = txn.type === 'IN';
                  return (
                    <tr key={txn.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 font-bold text-[#1a1a1a]">{txn.referenceNo}</td>
                      <td className="p-3 font-sans font-bold text-[#1a1a1a]">
                        {txn.itemName}
                        <span className="block text-[10px] font-mono text-slate-400 font-normal">
                          {txn.issuedToReceivedFrom}
                        </span>
                      </td>
                      <td className="p-3 uppercase font-bold">
                        <span
                          className={`px-2 py-0.5 border border-[#1a1a1a] text-[10px] rounded ${
                            isIN ? 'bg-red-100 text-red-700' : 'bg-slate-900 text-white'
                          }`}
                        >
                          {txn.type === 'IN' ? 'RECEIVE' : 'ISSUE'}
                        </span>
                      </td>
                      <td className={`p-3 text-right font-black text-sm ${isIN ? 'text-red-600' : 'text-[#1a1a1a]'}`}>
                        {isIN ? '+' : '-'}{txn.quantity}
                      </td>
                      <td className="p-3 text-[11px] font-sans text-slate-500">
                        {txn.source}
                      </td>
                      <td className="p-3 text-right">
                        <span className="bg-green-100 text-green-800 px-2 py-0.5 border border-green-600 text-[10px] font-bold uppercase rounded">
                          COMMITTED
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Engine Specs & Quick Actions (1 Col) */}
        <div className="space-y-4">
          <div className="bento-card-dark p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-xs uppercase tracking-widest text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-green-400" />
                <span>Architecture Engine</span>
              </h3>
              <span className="bg-green-500/20 text-green-400 text-[10px] font-mono font-bold px-2 py-0.5 border border-green-500/40 rounded">
                SYSTEM ONLINE
              </span>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase">Storage File Path:</span>
                <code className="text-green-400 font-bold block mt-0.5">storage/data/items.json</code>
                <span className="text-[10px] text-slate-500 block mt-1">LOCK_EX Exclusive File Swap</span>
              </div>

              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase">Multimodal AI Service:</span>
                <span className="text-amber-300 font-bold block mt-0.5">Gemini 3.6 Flash API</span>
                <span className="text-[10px] text-slate-500 block mt-1">Vision OCR & Natural Voice NLP</span>
              </div>
            </div>
          </div>

          {/* Quick Action Bento Card */}
          <div className="bento-card p-5 space-y-3">
            <h4 className="font-black text-[#1a1a1a] text-xs uppercase tracking-widest border-b-2 border-[#1a1a1a] pb-2">
              Quick Workflows
            </h4>

            <button
              onClick={() => setActiveTab('image-scan')}
              className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-[#1a1a1a] bento-btn rounded-lg text-xs flex items-center justify-center gap-2"
            >
              Scan Receipt (AI Vision)
            </button>

            <button
              onClick={() => setActiveTab('voice')}
              className="w-full py-2.5 px-3 bg-[#1a1a1a] hover:bg-slate-800 text-white bento-btn rounded-lg text-xs flex items-center justify-center gap-2"
            >
              Voice Stock Command
            </button>

            <button
              onClick={onOpenNewItem}
              className="w-full py-2.5 px-3 bg-white hover:bg-slate-100 text-[#1a1a1a] bento-btn rounded-lg text-xs flex items-center justify-center gap-2"
            >
              Add Catalog SKU
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
