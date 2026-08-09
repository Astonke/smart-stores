import React, { useState } from 'react';
import { Category, InventoryItem } from '../types';
import { Search, Plus, Filter, FileText, ArrowDownLeft, ArrowUpRight, Tag, MapPin, AlertTriangle } from 'lucide-react';

interface InventoryViewProps {
  items: InventoryItem[];
  categories: Category[];
  onOpenNewItem: () => void;
  onEditItem: (item: InventoryItem) => void;
  onSelectStockCard: (itemId: string) => void;
  onOpenQuickTxn: (item: InventoryItem, defaultType: 'IN' | 'OUT') => void;
  onAddAlias: (itemId: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  categories,
  onOpenNewItem,
  onEditItem,
  onSelectStockCard,
  onOpenQuickTxn,
  onAddAlias,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [filterLowStockOnly, setFilterLowStockOnly] = useState<boolean>(false);

  const filteredItems = items.filter((item) => {
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesLowStock = !filterLowStockOnly || item.currentStock <= item.minStock;

    const queryLower = searchQuery.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(queryLower) ||
      item.code.toLowerCase().includes(queryLower) ||
      (item.supplier && item.supplier.toLowerCase().includes(queryLower)) ||
      (item.aliases && item.aliases.some((a) => a.toLowerCase().includes(queryLower)));

    return matchesCategory && matchesLowStock && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Filter and Controls Bar */}
      <div className="bento-card p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search by SKU, name, supplier, or registered alias..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg text-xs font-mono font-bold focus:outline-none focus:bg-white text-[#1a1a1a]"
          />
        </div>

        {/* Category & Low Stock Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#f1f5f9] px-3 py-1.5 border-2 border-[#1a1a1a] rounded-lg text-xs font-mono font-bold">
            <Filter className="w-3.5 h-3.5 text-[#1a1a1a]" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent font-bold text-[#1a1a1a] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Categories ({items.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
            className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition border-2 border-[#1a1a1a] ${
              filterLowStockOnly
                ? 'bg-red-500 text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]'
                : 'bg-white text-[#1a1a1a] hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Low Stock ({items.filter((i) => i.currentStock <= i.minStock).length})</span>
          </button>

          <button
            onClick={onOpenNewItem}
            className="px-4 py-2 bg-[#1a1a1a] hover:bg-slate-800 text-white rounded-lg text-xs bento-btn flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-green-400" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Inventory Table Card */}
      <div className="bento-card overflow-hidden">
        <div className="bg-[#1a1a1a] text-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest flex items-center justify-between">
          <span>Physical Inventory SKU Catalog ({filteredItems.length} listed)</span>
          <span className="font-mono text-green-400">JSON ENGINE CONNECTED</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-[#1a1a1a] font-serif italic border-b-2 border-[#1a1a1a] text-[11px]">
                <th className="py-3 px-4">Item Code & Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Unit Price</th>
                <th className="py-3 px-4">Registered Aliases</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[#1a1a1a] font-sans">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-500 font-mono">
                    No items match the current search filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLowStock = item.currentStock <= item.minStock;
                  const isOutOfStock = item.currentStock <= 0;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition">
                      {/* Code & Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <code className="bg-[#1a1a1a] text-white text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
                            {item.code}
                          </code>
                          <span className="font-bold text-[#1a1a1a] text-sm block">{item.name}</span>
                        </div>
                        {item.supplier && <span className="text-[11px] font-mono text-slate-500 block mt-0.5">Supplier: {item.supplier}</span>}
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4">
                        <span className="bg-[#f1f5f9] border border-[#1a1a1a] text-[#1a1a1a] text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                          {item.category}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          <span>{item.location}</span>
                        </div>
                      </td>

                      {/* Current Stock */}
                      <td className="py-3 px-4 font-mono">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-black ${
                              isOutOfStock
                                ? 'text-red-600'
                                : isLowStock
                                ? 'text-amber-600'
                                : 'text-[#1a1a1a]'
                            }`}
                          >
                            {item.currentStock} {item.unit}
                          </span>

                          {isLowStock && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 border border-[#1a1a1a] rounded ${
                                isOutOfStock ? 'bg-red-600 text-white' : 'bg-amber-400 text-[#1a1a1a]'
                              }`}
                            >
                              {isOutOfStock ? 'OUT' : 'LOW'}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500">Min: {item.minStock}</span>
                      </td>

                      {/* Unit Price */}
                      <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a]">
                        ${item.unitPrice.toFixed(2)}
                      </td>

                      {/* Registered Aliases */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="flex flex-wrap items-center gap-1">
                          {item.aliases && item.aliases.length > 0 ? (
                            item.aliases.map((al, idx) => (
                              <span key={idx} className="bg-amber-100 text-[#1a1a1a] border border-[#1a1a1a] text-[10px] font-mono px-1.5 py-0.2 rounded font-bold">
                                {al}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-400 font-serif italic">None</span>
                          )}
                          <button
                            onClick={() => onAddAlias(item.id)}
                            title="Add AI Alias mapping"
                            className="text-[10px] text-amber-600 font-mono font-bold hover:underline ml-1"
                          >
                            + Alias
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onOpenQuickTxn(item, 'IN')}
                            title="Receive Stock (IN - Red)"
                            className="p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded border border-[#1a1a1a] font-bold transition"
                          >
                            <ArrowDownLeft className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onOpenQuickTxn(item, 'OUT')}
                            title="Issue Stock (OUT - Black)"
                            className="p-1 bg-[#1a1a1a] hover:bg-slate-800 text-white rounded border border-[#1a1a1a] font-bold transition"
                          >
                            <ArrowUpRight className="w-4 h-4 text-amber-400" />
                          </button>

                          <button
                            onClick={() => onSelectStockCard(item.id)}
                            title="View Stock Ledger Card"
                            className="p-1 bg-white hover:bg-slate-100 text-[#1a1a1a] rounded border border-[#1a1a1a] transition"
                          >
                            <FileText className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onEditItem(item)}
                            title="Edit Item Details"
                            className="px-2 py-1 bg-white hover:bg-slate-100 text-[#1a1a1a] font-mono font-bold rounded border border-[#1a1a1a] text-[10px] uppercase transition"
                          >
                            Edit
                          </button>
                        </div>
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
  );
};
