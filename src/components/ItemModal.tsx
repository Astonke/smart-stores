import React, { useState, useEffect } from 'react';
import { Category, InventoryItem } from '../types';
import { X, Save, Plus, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

interface ItemModalProps {
  isOpen: boolean;
  itemToEdit: InventoryItem | null;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

export const ItemModal: React.FC<ItemModalProps> = ({
  isOpen,
  itemToEdit,
  categories,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('Bags');
  const [minStock, setMinStock] = useState<number>(10);
  const [currentStock, setCurrentStock] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [location, setLocation] = useState('Warehouse A');
  const [supplier, setSupplier] = useState('');
  const [aliases, setAliases] = useState<string[]>([]);
  const [aliasInput, setAliasInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (itemToEdit) {
      setName(itemToEdit.name);
      setCode(itemToEdit.code);
      setCategory(itemToEdit.category);
      setUnit(itemToEdit.unit);
      setMinStock(itemToEdit.minStock);
      setCurrentStock(itemToEdit.currentStock);
      setUnitPrice(itemToEdit.unitPrice);
      setLocation(itemToEdit.location);
      setSupplier(itemToEdit.supplier || '');
      setAliases(itemToEdit.aliases || []);
    } else {
      setName('');
      setCode('');
      setCategory(categories[0]?.name || 'Building & Masonry');
      setUnit('Bags');
      setMinStock(10);
      setCurrentStock(0);
      setUnitPrice(0);
      setLocation('Warehouse A');
      setSupplier('');
      setAliases([]);
    }
    setError(null);
  }, [itemToEdit, categories, isOpen]);

  if (!isOpen) return null;

  const handleAddAlias = () => {
    if (aliasInput.trim() && !aliases.includes(aliasInput.trim())) {
      setAliases([...aliases, aliasInput.trim()]);
      setAliasInput('');
    }
  };

  const handleRemoveAlias = (alToRemove: string) => {
    setAliases(aliases.filter((al) => al !== alToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !category || !unit) {
      setError('Please fill in Name, Category, and Unit.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/inventory/item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: itemToEdit?.id,
          code,
          name,
          category,
          unit,
          minStock: Number(minStock),
          currentStock: Number(currentStock),
          unitPrice: Number(unitPrice),
          location,
          supplier,
          aliases,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save item.');
      }

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error saving item');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bento-card max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-[#1a1a1a] pb-3">
          <h3 className="font-black text-[#1a1a1a] text-base uppercase tracking-tight font-mono">
            {itemToEdit ? 'Edit Catalog Item' : 'Add New Inventory Item'}
          </h3>
          <button onClick={onClose} className="p-1 text-[#1a1a1a] hover:bg-slate-200 rounded border border-[#1a1a1a]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-100 text-red-900 text-xs rounded-lg border-2 border-red-600 font-mono font-bold shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Item Title / Description *</label>
              <input
                type="text"
                placeholder="e.g. Portland Cement 32.5N (50kg)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">SKU / Item Code</label>
              <input
                type="text"
                placeholder="Auto-generated if blank (e.g. CEM-325-50)"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-mono font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Unit of Measure *</label>
              <input
                type="text"
                placeholder="Bags, Rolls, Pieces, Meters, Buckets"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Unit Price ($)</label>
              <input
                type="number"
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-mono font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Initial / Current Stock</label>
              <input
                type="number"
                value={currentStock}
                onChange={(e) => setCurrentStock(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-mono font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Low Stock Warning Threshold</label>
              <input
                type="number"
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-mono font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Physical Location</label>
              <input
                type="text"
                placeholder="e.g. Warehouse A - Bay 2, Yard 1"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Default Supplier</label>
              <input
                type="text"
                placeholder="e.g. Apex Cement Industries"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>
          </div>

          {/* AI Aliases Trainer Section */}
          <div className="border-t-2 border-[#1a1a1a] pt-3 space-y-2">
            <label className="font-bold text-[#1a1a1a] block uppercase">Registered AI Aliases (Trade Shorthand)</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add slang/shorthand e.g. 'Tie Wire'..."
                value={aliasInput}
                onChange={(e) => setAliasInput(e.target.value)}
                className="flex-1 px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
              <button
                type="button"
                onClick={handleAddAlias}
                className="px-3 py-2 bg-[#1a1a1a] text-white rounded-lg font-bold hover:bg-slate-800 transition"
              >
                + Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {aliases.map((al, idx) => (
                <span key={idx} className="bg-amber-100 text-amber-900 border border-[#1a1a1a] px-2 py-1 rounded flex items-center gap-1 font-bold">
                  <span>{al}</span>
                  <button type="button" onClick={() => handleRemoveAlias(al)} className="hover:text-red-600 font-bold ml-1">
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t-2 border-[#1a1a1a] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white text-[#1a1a1a] font-bold rounded-lg bento-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-[#1a1a1a] font-bold rounded-lg bento-btn flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-[#1a1a1a]" />
              <span>{itemToEdit ? 'Save Changes' : 'Create Item'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Quick Stock Transaction Modal (IN / OUT)
interface QuickTxnModalProps {
  isOpen: boolean;
  item: InventoryItem | null;
  defaultType: 'IN' | 'OUT';
  onClose: () => void;
  onSuccess: () => void;
}

export const QuickTxnModal: React.FC<QuickTxnModalProps> = ({
  isOpen,
  item,
  defaultType,
  onClose,
  onSuccess,
}) => {
  const [type, setType] = useState<'IN' | 'OUT'>(defaultType);
  const [quantity, setQuantity] = useState<number>(10);
  const [referenceNo, setReferenceNo] = useState('');
  const [personOrSupplier, setPersonOrSupplier] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setType(defaultType);
    setQuantity(10);
    setReferenceNo(defaultType === 'IN' ? `REC-${Date.now().toString().slice(-5)}` : `ISSUE-${Date.now().toString().slice(-5)}`);
    setPersonOrSupplier(defaultType === 'IN' ? item?.supplier || 'Vendor' : 'Site Manager');
    setNotes('');
    setError(null);
  }, [defaultType, item, isOpen]);

  if (!isOpen || !item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity <= 0) {
      setError('Please enter a valid positive quantity.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/inventory/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: item.id,
          type,
          quantity: Number(quantity),
          unitPrice: item.unitPrice,
          referenceNo,
          issuedToReceivedFrom: personOrSupplier,
          notes,
          source: 'MANUAL',
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to record transaction.');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Transaction error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a]/60 backdrop-blur-xs flex items-center justify-center p-4 font-mono">
      <div className="bento-card max-w-md w-full p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b-2 border-[#1a1a1a] pb-3">
          <h3 className="font-black text-[#1a1a1a] text-sm uppercase">
            Record Transaction: <span className="text-amber-600">{item.name}</span>
          </h3>
          <button onClick={onClose} className="p-1 text-[#1a1a1a] hover:bg-slate-200 rounded border border-[#1a1a1a]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <div className="p-3 bg-red-100 text-red-900 rounded-lg border-2 border-red-600 font-bold shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3 font-mono">
          <div className="flex gap-2 p-1.5 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg">
            <button
              type="button"
              onClick={() => setType('IN')}
              className={`flex-1 py-2 rounded font-bold flex items-center justify-center gap-1.5 transition border border-[#1a1a1a] ${
                type === 'IN' ? 'bg-red-600 text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-[#1a1a1a]'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>Receive (IN)</span>
            </button>
            <button
              type="button"
              onClick={() => setType('OUT')}
              className={`flex-1 py-2 rounded font-bold flex items-center justify-center gap-1.5 transition border border-[#1a1a1a] ${
                type === 'OUT' ? 'bg-[#1a1a1a] text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]' : 'bg-white text-[#1a1a1a]'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Issue (OUT)</span>
            </button>
          </div>

          <div>
            <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Quantity ({item.unit}) *</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-mono text-sm font-black text-[#1a1a1a] focus:outline-none focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Document / Reference No.</label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-mono font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">
              {type === 'IN' ? 'Received From (Supplier/Vendor)' : 'Issued To (Person/Site Engineer)'}
            </label>
            <input
              type="text"
              value={personOrSupplier}
              onChange={(e) => setPersonOrSupplier(e.target.value)}
              className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <label className="font-bold text-[#1a1a1a] block mb-1 uppercase">Notes / Purpose</label>
            <textarea
              rows={2}
              placeholder="e.g. Ground floor slab casting, urgent restock"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg text-[#1a1a1a] focus:outline-none focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 border-t-2 border-[#1a1a1a] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white text-[#1a1a1a] font-bold rounded-lg bento-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2 text-white font-bold rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition ${
                type === 'IN' ? 'bg-red-600 hover:bg-red-500' : 'bg-[#1a1a1a] hover:bg-slate-800'
              }`}
            >
              Post Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
