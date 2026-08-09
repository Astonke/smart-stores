import React from 'react';
import { SystemStats } from '../types';
import { Database, Cpu, AlertTriangle, ShieldCheck, Download, Plus, Camera, Mic, RefreshCw } from 'lucide-react';

interface HeaderProps {
  stats: SystemStats | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenNewItem: () => void;
  onRefreshStats: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  stats,
  activeTab,
  setActiveTab,
  onOpenNewItem,
  onRefreshStats,
}) => {
  const handleDownloadBackup = () => {
    window.open('/api/backup', '_blank');
  };

  return (
    <header className="bg-[#1a1a1a] text-white border-b-2 border-[#1a1a1a] sticky top-0 z-30 shadow-md">
      {/* Top Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="bg-[#1a1a1a] border-2 border-white p-2 rounded-lg text-white font-bold flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]">
            <Database className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tighter uppercase text-white">SmartStore AI</h1>
              <span className="bg-green-500/20 text-green-400 border border-green-500/40 text-[10px] font-mono px-2 py-0.5 rounded uppercase tracking-wider font-bold">
                PHASE 2.1 • JSON_CORE
              </span>
            </div>
            <p className="text-[11px] font-mono opacity-70">
              Transactional JSON Engine • Multi-Stage AI Item Matching • Voice & Vision Stock Intake
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('image-scan')}
            className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition border-2 border-white ${
              activeTab === 'image-scan'
                ? 'bg-amber-400 text-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
                : 'bg-[#1a1a1a] text-white hover:bg-slate-800'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Scan Receipt</span>
          </button>

          <button
            onClick={() => setActiveTab('voice')}
            className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition border-2 border-white ${
              activeTab === 'voice'
                ? 'bg-amber-400 text-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]'
                : 'bg-[#1a1a1a] text-white hover:bg-slate-800'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Voice Hub</span>
          </button>

          <button
            onClick={onOpenNewItem}
            className="px-3.5 py-1.5 bg-green-500 hover:bg-green-400 text-[#1a1a1a] rounded text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border-2 border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Entry</span>
          </button>

          <button
            onClick={handleDownloadBackup}
            title="Download JSON Database Backup"
            className="px-2.5 py-1.5 bg-[#1a1a1a] hover:bg-slate-800 text-white rounded text-xs font-mono flex items-center gap-1 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">JSON Backup</span>
          </button>

          <button
            onClick={onRefreshStats}
            title="Refresh System Metrics"
            className="p-1.5 bg-[#1a1a1a] hover:bg-slate-800 text-white rounded border border-slate-700 transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-green-400" />
          </button>
        </div>
      </div>

      {/* Quick Metrics Bar */}
      {stats && (
        <div className="bg-[#111111] border-t border-slate-800 px-4 sm:px-6 lg:px-8 py-1.5 text-xs text-slate-300 font-mono">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-1.5 gap-x-6">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="flex items-center gap-1.5">
                <span className="text-slate-400 uppercase text-[10px] tracking-wider">Total SKUs:</span>
                <strong className="text-white font-bold">{stats.totalItems}</strong>
              </span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1.5">
                <span className="text-slate-400 uppercase text-[10px] tracking-wider">Valuation:</span>
                <strong className="text-green-400 font-bold font-serif italic">${stats.totalValuation.toLocaleString()}</strong>
              </span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1.5">
                <span className="text-slate-400 uppercase text-[10px] tracking-wider">Low Stock:</span>
                <strong className={`font-bold ${stats.lowStockCount > 0 ? 'text-red-400' : 'text-green-400'}`}>
                  {stats.lowStockCount} items
                </strong>
                {stats.lowStockCount > 0 && <AlertTriangle className="w-3 h-3 text-red-400 inline" />}
              </span>
            </div>

            <div className="flex items-center gap-4 flex-wrap text-slate-400 text-[11px]">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-green-400" />
                <span>AI Confidence:</span>
                <strong className="text-green-400 font-bold">{stats.aiMatchAccuracyRate}%</strong>
              </span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-green-400" />
                <span className="text-green-400 font-mono text-[10px] uppercase">Storage: LOCK_EX (Active)</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
