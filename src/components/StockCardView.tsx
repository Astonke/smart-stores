import React, { useEffect, useState } from 'react';
import { InventoryItem, StockTransaction } from '../types';
import { ArrowLeft, Printer, Download, FileText, ArrowDownLeft, ArrowUpRight, Plus, MapPin, Tag } from 'lucide-react';

interface StockCardViewProps {
  itemId: string;
  items: InventoryItem[];
  onBack: () => void;
  onOpenQuickTxn: (item: InventoryItem, defaultType: 'IN' | 'OUT') => void;
}

export const StockCardView: React.FC<StockCardViewProps> = ({
  itemId,
  items,
  onBack,
  onOpenQuickTxn,
}) => {
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchStockCardData();
  }, [itemId]);

  const fetchStockCardData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/inventory/stock-card/${itemId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedItem(data.item);
        setTransactions(data.transactions || []);
      } else {
        const found = items.find((i) => i.id === itemId);
        if (found) setSelectedItem(found);
      }
    } catch (err) {
      console.error('Error fetching stock card:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!selectedItem) return;
    const headers = ['Date', 'Type', 'Ref No', 'Issued To / Received From', 'Quantity', 'Balance After', 'Source', 'Notes'];
    const rows = transactions.map((t) => [
      new Date(t.timestamp).toLocaleString(),
      t.type,
      t.referenceNo,
      `"${t.issuedToReceivedFrom}"`,
      t.quantity,
      t.balanceAfter,
      t.source,
      `"${t.notes || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StockCard_${selectedItem.code}_${Date.now()}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="bento-card p-8 text-center font-mono text-xs">
        <p className="text-slate-600 font-bold">Loading digital Stock Ledger Bin Card...</p>
      </div>
    );
  }

  if (!selectedItem) {
    return (
      <div className="bento-card p-8 text-center space-y-3 font-mono">
        <p className="text-sm text-[#1a1a1a] font-black uppercase">Item Not Found</p>
        <button onClick={onBack} className="px-3 py-1.5 bg-[#1a1a1a] text-white rounded text-xs font-bold">
          Return to Inventory
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back & Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="px-3.5 py-2 bg-white text-[#1a1a1a] bento-btn rounded-lg text-xs font-bold uppercase font-mono flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenQuickTxn(selectedItem, 'IN')}
            className="px-3 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold font-mono rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center gap-1"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>Receive (IN - Red)</span>
          </button>

          <button
            onClick={() => onOpenQuickTxn(selectedItem, 'OUT')}
            className="px-3 py-2 bg-[#1a1a1a] hover:bg-slate-800 text-white text-xs font-bold font-mono rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center gap-1"
          >
            <ArrowUpRight className="w-4 h-4 text-white" />
            <span>Issue (OUT - Black)</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-white text-[#1a1a1a] text-xs font-bold font-mono bento-btn rounded-lg flex items-center gap-1"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3 py-2 bg-white text-[#1a1a1a] text-xs font-bold font-mono bento-btn rounded-lg flex items-center gap-1"
          >
            <Printer className="w-4 h-4" />
            <span>Print Ledger</span>
          </button>
        </div>
      </div>

      {/* Official Stock Card Ledger Document */}
      <div className="bento-card p-6 sm:p-8 printable-card space-y-6">
        {/* Bin Card Header Banner */}
        <div className="border-b-2 border-[#1a1a1a] pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#1a1a1a] text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded tracking-widest uppercase">
                DIGITAL BIN / STOCK CARD
              </span>
              <span className="text-slate-500 font-mono text-xs font-bold">ID: {selectedItem.id}</span>
            </div>
            <h1 className="text-2xl font-black text-[#1a1a1a] uppercase tracking-tight mt-1">{selectedItem.name}</h1>
            <p className="text-xs font-mono text-slate-600 mt-0.5">
              Category: <strong className="text-[#1a1a1a]">{selectedItem.category}</strong> • Standard Unit:{' '}
              <strong className="text-[#1a1a1a]">{selectedItem.unit}</strong>
            </p>
          </div>

          <div className="text-left md:text-right bg-[#f1f5f9] p-3.5 rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
            <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block tracking-widest">CURRENT BALANCED STOCK</span>
            <span className="text-2xl font-black text-[#1a1a1a] font-mono">
              {selectedItem.currentStock} {selectedItem.unit}
            </span>
            <span className="text-xs font-mono text-slate-600 block">
              Min Threshold: <strong className="text-[#1a1a1a]">{selectedItem.minStock}</strong>
            </span>
          </div>
        </div>

        {/* Item Metadata Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-[#f1f5f9] p-4 rounded-lg border-2 border-[#1a1a1a] font-mono">
          <div>
            <span className="text-slate-500 block font-bold text-[10px] uppercase">SKU / Item Code:</span>
            <code className="font-bold text-[#1a1a1a] text-xs font-mono">{selectedItem.code}</code>
          </div>
          <div>
            <span className="text-slate-500 block font-bold text-[10px] uppercase">Physical Store Location:</span>
            <span className="font-bold text-[#1a1a1a] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              {selectedItem.location}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block font-bold text-[10px] uppercase">Registered AI Aliases:</span>
            <div className="flex flex-wrap gap-1 mt-0.5">
              {selectedItem.aliases && selectedItem.aliases.length > 0 ? (
                selectedItem.aliases.map((al, idx) => (
                  <span key={idx} className="bg-amber-100 text-amber-900 border border-amber-500 text-[10px] px-1.5 py-0.2 rounded font-bold">
                    {al}
                  </span>
                ))
              ) : (
                <span className="text-slate-400">None</span>
              )}
            </div>
          </div>
        </div>

        {/* Transaction Ledger Table */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-black text-[#1a1a1a] text-sm uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <FileText className="w-4 h-4 text-[#1a1a1a]" />
              <span>Transactional Ledger Records ({transactions.length})</span>
            </h3>
            <div className="flex items-center gap-3 text-xs font-mono font-bold">
              <span className="flex items-center gap-1 text-red-600">
                <span className="w-2.5 h-2.5 bg-red-600 rounded-full inline-block border border-[#1a1a1a]"></span> IN (Received - Red)
              </span>
              <span className="flex items-center gap-1 text-[#1a1a1a]">
                <span className="w-2.5 h-2.5 bg-[#1a1a1a] rounded-full inline-block"></span> OUT (Issued - Black)
              </span>
            </div>
          </div>

          <div className="border-2 border-[#1a1a1a] rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#1a1a1a] text-white font-mono font-bold text-[10px] uppercase tracking-widest">
                  <th className="py-2.5 px-3 border-r border-slate-700">Date & Time</th>
                  <th className="py-2.5 px-3 border-r border-slate-700">Ref / Doc No.</th>
                  <th className="py-2.5 px-3 border-r border-slate-700">Issued To / Received From</th>
                  <th className="py-2.5 px-3 border-r border-slate-700 text-right text-red-400">IN (Received)</th>
                  <th className="py-2.5 px-3 border-r border-slate-700 text-right">OUT (Issued)</th>
                  <th className="py-2.5 px-3 text-right bg-slate-800">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#1a1a1a] text-[#1a1a1a] font-mono">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-500 font-bold">
                      No stock movement logged for this item yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => {
                    const isIN = t.type === 'IN';
                    return (
                      <tr key={t.id} className="hover:bg-slate-50 transition font-bold">
                        <td className="py-2.5 px-3 text-slate-600 border-r-2 border-[#1a1a1a]">
                          {new Date(t.timestamp).toLocaleString()}
                        </td>

                        <td className="py-2.5 px-3 border-r-2 border-[#1a1a1a] font-bold text-[#1a1a1a]">
                          {t.referenceNo}
                        </td>

                        <td className="py-2.5 px-3 border-r-2 border-[#1a1a1a] text-[#1a1a1a]">
                          <span className="block font-bold">{t.issuedToReceivedFrom}</span>
                          {t.notes && <span className="text-[11px] font-sans font-normal text-slate-500 block">{t.notes}</span>}
                        </td>

                        {/* IN Quantity (RED TEXT) */}
                        <td className="py-2.5 px-3 border-r-2 border-[#1a1a1a] text-right font-black text-sm text-red-600">
                          {isIN ? `+${t.quantity}` : '—'}
                        </td>

                        {/* OUT Quantity (BLACK TEXT) */}
                        <td className="py-2.5 px-3 border-r-2 border-[#1a1a1a] text-right font-black text-sm text-[#1a1a1a]">
                          {!isIN ? `-${t.quantity}` : '—'}
                        </td>

                        {/* Running Balance */}
                        <td className="py-2.5 px-3 text-right font-black text-sm text-[#1a1a1a] bg-[#f1f5f9]">
                          {t.balanceAfter} {selectedItem.unit}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
