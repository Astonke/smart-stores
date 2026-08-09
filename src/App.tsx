import React, { useEffect, useState } from 'react';
import { Category, InventoryItem, StockTransaction, SystemStats } from './types';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ImageScanView } from './components/ImageScanView';
import { VoiceCommandView } from './components/VoiceCommandView';
import { InventoryView } from './components/InventoryView';
import { StockCardView } from './components/StockCardView';
import { MatchingWorkbench } from './components/MatchingWorkbench';
import { AuditView } from './components/AuditView';
import { ItemModal, QuickTxnModal } from './components/ItemModal';
import { LayoutDashboard, Camera, Mic, Package, FileText, Cpu, ShieldCheck } from 'lucide-react';

export default function App() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Stock Card Selected Item ID
  const [selectedStockCardId, setSelectedStockCardId] = useState<string | null>(null);

  // Item Modal State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);

  // Quick Transaction Modal State
  const [isQuickTxnModalOpen, setIsQuickTxnModalOpen] = useState(false);
  const [quickTxnItem, setQuickTxnItem] = useState<InventoryItem | null>(null);
  const [quickTxnDefaultType, setQuickTxnDefaultType] = useState<'IN' | 'OUT'>('IN');

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      const [healthRes, invRes] = await Promise.all([
        fetch('/api/system/health'),
        fetch('/api/inventory'),
      ]);

      if (healthRes.ok) {
        const statsData = await healthRes.json();
        setStats(statsData);
      }

      if (invRes.ok) {
        const invData = await invRes.json();
        setItems(invData.items || []);
        setCategories(invData.categories || []);
      }

      // Also fetch stock transactions for recent activity
      const auditRes = await fetch('/api/audit-logs');
      if (auditRes.ok) {
        // Stock card transactions can be fetched per item or derived
      }
    } catch (err) {
      console.error('Error fetching store data:', err);
    }
  };

  const handleOpenNewItem = () => {
    setItemToEdit(null);
    setIsItemModalOpen(true);
  };

  const handleEditItem = (item: InventoryItem) => {
    setItemToEdit(item);
    setIsItemModalOpen(true);
  };

  const handleSelectStockCard = (itemId: string) => {
    setSelectedStockCardId(itemId);
    setActiveTab('stock-card');
  };

  const handleOpenQuickTxn = (item?: InventoryItem, defaultType: 'IN' | 'OUT' = 'IN') => {
    setQuickTxnItem(item || items[0] || null);
    setQuickTxnDefaultType(defaultType);
    setIsQuickTxnModalOpen(true);
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'image-scan', label: 'Scan Receipt (AI)', icon: Camera },
    { id: 'voice', label: 'Voice Command', icon: Mic },
    { id: 'inventory', label: 'Catalog Stock', icon: Package },
    { id: 'workbench', label: 'Matching AI', icon: Cpu },
    { id: 'audit', label: 'Audit Trail', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#fdfdfd] text-[#1a1a1a] flex flex-col font-sans">
      {/* Top Header & System Metrics Bar */}
      <Header
        stats={stats}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewItem={handleOpenNewItem}
        onRefreshStats={fetchAllData}
      />

      {/* Navigation Tabs Sub-Bar with Bento styling */}
      <nav className="bg-white border-b-2 border-[#1a1a1a] sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto no-scrollbar py-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'stock-card' && !selectedStockCardId && items[0]) {
                    setSelectedStockCardId(items[0].id);
                  }
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap transition border-2 border-[#1a1a1a] ${
                  isActive
                    ? 'bg-[#1a1a1a] text-white shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]'
                    : 'bg-white text-[#1a1a1a] hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,0.3)]'
                }`}
              >
                <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400' : 'bg-slate-400'}`} />
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-600'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          {selectedStockCardId && (
            <button
              onClick={() => setActiveTab('stock-card')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap transition ml-auto border-2 border-[#1a1a1a] ${
                activeTab === 'stock-card'
                  ? 'bg-amber-400 text-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]'
                  : 'bg-amber-50 text-[#1a1a1a] hover:bg-amber-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,0.3)]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Stock Card Ledger</span>
            </button>
          )}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            stats={stats}
            items={items}
            transactions={transactions}
            onSelectStockCard={handleSelectStockCard}
            onOpenNewItem={handleOpenNewItem}
            onOpenQuickTxn={handleOpenQuickTxn}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'image-scan' && (
          <ImageScanView items={items} onRefreshData={fetchAllData} setActiveTab={setActiveTab} />
        )}

        {activeTab === 'voice' && (
          <VoiceCommandView items={items} onRefreshData={fetchAllData} setActiveTab={setActiveTab} />
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            items={items}
            categories={categories}
            onOpenNewItem={handleOpenNewItem}
            onEditItem={handleEditItem}
            onSelectStockCard={handleSelectStockCard}
            onOpenQuickTxn={handleOpenQuickTxn}
            onAddAlias={(id) => {
              const item = items.find((i) => i.id === id);
              if (item) handleEditItem(item);
            }}
          />
        )}

        {activeTab === 'stock-card' && (
          <StockCardView
            itemId={selectedStockCardId || items[0]?.id || 'ITEM-2026-0001'}
            items={items}
            onBack={() => setActiveTab('inventory')}
            onOpenQuickTxn={handleOpenQuickTxn}
          />
        )}

        {activeTab === 'workbench' && (
          <MatchingWorkbench items={items} onRefreshData={fetchAllData} />
        )}

        {activeTab === 'audit' && <AuditView />}
      </main>

      {/* Modals */}
      <ItemModal
        isOpen={isItemModalOpen}
        itemToEdit={itemToEdit}
        categories={categories}
        onClose={() => setIsItemModalOpen(false)}
        onSave={fetchAllData}
      />

      <QuickTxnModal
        isOpen={isQuickTxnModalOpen}
        item={quickTxnItem}
        defaultType={quickTxnDefaultType}
        onClose={() => setIsQuickTxnModalOpen(false)}
        onSuccess={fetchAllData}
      />
    </div>
  );
}
