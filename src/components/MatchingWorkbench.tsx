import React, { useState } from 'react';
import { InventoryItem, MatchingResult } from '../types';
import { Cpu, Search, Sparkles, Plus, CheckCircle2, AlertCircle, ArrowRight, BookOpen, Layers } from 'lucide-react';

interface MatchingWorkbenchProps {
  items: InventoryItem[];
  onRefreshData: () => void;
}

export const MatchingWorkbench: React.FC<MatchingWorkbenchProps> = ({ items, onRefreshData }) => {
  const [query, setQuery] = useState<string>('Simba Cement 50kg');
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<MatchingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Alias Trainer Form
  const [selectedItemId, setSelectedItemId] = useState<string>(items[0]?.id || '');
  const [newAliasInput, setNewAliasInput] = useState<string>('');
  const [aliasSuccess, setAliasSuccess] = useState<string | null>(null);

  const handleTestMatch = async (textToTest: string) => {
    if (!textToTest.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: textToTest }),
      });

      if (!res.ok) {
        throw new Error('Failed to run matching engine test.');
      }

      const data: MatchingResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Error running match test');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterAlias = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || !newAliasInput.trim()) return;

    try {
      const res = await fetch('/api/inventory/alias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: selectedItemId, alias: newAliasInput.trim() }),
      });

      if (res.ok) {
        setAliasSuccess(`Registered alias "${newAliasInput.trim()}" for item!`);
        setNewAliasInput('');
        onRefreshData();
        setTimeout(() => setAliasSuccess(null), 3000);
      }
    } catch (err) {
      console.error('Error adding alias:', err);
    }
  };

  const stagesInfo = [
    { name: 'Stage 1: Exact SKU / Code', desc: '100% confidence for identical item codes or names', score: '100%' },
    { name: 'Stage 2: Normalized Title', desc: '99% confidence removing case, punctuation, and extra spaces', score: '99%' },
    { name: 'Stage 3: Registered Alias', desc: '98% confidence matching registered slang/trade shorthand', score: '98%' },
    { name: 'Stage 4: Fuzzy Token Jaccard', desc: '85-95% confidence on word token overlap & string distance', score: '85-95%' },
    { name: 'Stage 5: Gemini 3.6 Flash Semantic AI', desc: 'Server-side LLM reasoning for novel terms or foreign brands', score: 'AI Evaluated' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Overview Banner */}
      <div className="bento-card p-6 space-y-5">
        <div className="border-b-2 border-[#1a1a1a] pb-4">
          <h2 className="text-lg font-black uppercase tracking-tight text-[#1a1a1a] flex items-center gap-2">
            <Cpu className="w-5 h-5 text-purple-600" />
            <span>Multi-Stage AI Item Matching Engine Workbench</span>
          </h2>
          <p className="text-xs font-mono text-slate-600 mt-1">
            Test how messy descriptions from voice commands or scanned receipt lines map to catalog SKUs across the 5 pipeline stages.
          </p>
        </div>

        {/* Search Test Form */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[#1a1a1a]" />
              <input
                type="text"
                placeholder="Enter item description e.g. 'Tie Wire', 'Simba Cement', 'Y12 Steel'..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTestMatch(query)}
                className="w-full pl-10 pr-4 py-3 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg text-xs font-mono font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>
            <button
              onClick={() => handleTestMatch(query)}
              disabled={loading}
              className="px-5 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold font-mono text-xs rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <Sparkles className="w-4 h-4" />
              <span>Run Matching Engine</span>
            </button>
          </div>

          {/* Preset Test Strings */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-slate-500 font-bold text-[11px] uppercase">Quick test inputs:</span>
            {['Cement 32.5', 'Tie Wire', 'Y12 Steel Rod', '2" Plastic Pipe', 'Yellow Hard Hat'].map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setQuery(q);
                  handleTestMatch(q);
                }}
                className="bg-white border border-[#1a1a1a] hover:bg-purple-100 text-[#1a1a1a] px-2.5 py-1 rounded text-[11px] font-bold transition shadow-xs"
              >
                "{q}"
              </button>
            ))}
          </div>

          {/* Test Match Result Box */}
          {result && (
            <div className="bento-card-dark p-5 space-y-4 font-mono">
              <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                <span className="text-xs text-slate-300 font-bold uppercase">Pipeline Match Result:</span>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded border border-[#1a1a1a] ${
                    result.confidence >= 95
                      ? 'bg-green-100 text-green-900'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {result.confidence}% Confidence ({result.stage})
                </span>
              </div>

              {result.item ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-800 p-4 rounded-lg border border-slate-700">
                  <div>
                    <span className="text-xs text-slate-400 font-bold block uppercase">Matched Stock Item:</span>
                    <h3 className="text-base font-black text-white">{result.item.name}</h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Code: <code className="text-amber-300 font-bold">{result.item.code}</code> • Category: {result.item.category}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-slate-400 block uppercase">Current Balance:</span>
                    <strong className="text-sm font-black text-green-400">
                      {result.item.currentStock} {result.item.unit}
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-lg font-bold">
                  No catalog item matched with sufficient confidence.
                </div>
              )}

              <div className="text-xs text-slate-300 space-y-1">
                <span className="text-slate-400 font-bold block uppercase">AI Decision Reasoning:</span>
                <p className="font-serif italic bg-black p-3 rounded-lg border border-slate-800">{result.reasoning}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Two Column Grid: Pipeline Architecture & Alias Registration Trainer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Pipeline Architecture Reference */}
        <div className="bento-card p-6 space-y-4">
          <h3 className="font-black text-[#1a1a1a] text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 border-[#1a1a1a] pb-3 font-mono">
            <Layers className="w-4 h-4 text-purple-600" />
            <span>5-Stage Matching Architecture</span>
          </h3>

          <div className="space-y-3 text-xs font-mono">
            {stagesInfo.map((st, idx) => (
              <div key={idx} className="p-3 bg-[#f1f5f9] rounded-lg border-2 border-[#1a1a1a] flex items-start justify-between gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
                <div>
                  <h4 className="font-bold text-[#1a1a1a] uppercase">{st.name}</h4>
                  <p className="text-slate-600 font-sans text-[11px] mt-0.5">{st.desc}</p>
                </div>
                <span className="bg-purple-100 border border-purple-600 text-purple-900 font-bold px-2 py-0.5 rounded text-[10px] flex-shrink-0">
                  {st.score}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Alias Registration Trainer */}
        <div className="bento-card p-6 space-y-4">
          <h3 className="font-black text-[#1a1a1a] text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 border-[#1a1a1a] pb-3 font-mono">
            <BookOpen className="w-4 h-4 text-amber-500" />
            <span>Train Engine (Add Alias Mapping)</span>
          </h3>
          <p className="text-xs font-mono text-slate-600">
            Teach the system new local shorthand terms, brand synonyms, or supplier names.
          </p>

          <form onSubmit={handleRegisterAlias} className="space-y-3 font-mono">
            <div>
              <label className="text-xs font-bold text-[#1a1a1a] block mb-1 uppercase">Select Target Catalog Item:</label>
              <select
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg text-xs font-bold text-[#1a1a1a]"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} [{i.code}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1a1a1a] block mb-1 uppercase">New Alias / Trade Shorthand:</label>
              <input
                type="text"
                placeholder="e.g. 'Simba Cement', 'Tie Wire', '12mm Steel'"
                value={newAliasInput}
                onChange={(e) => setNewAliasInput(e.target.value)}
                className="w-full px-3 py-2 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg text-xs font-bold text-[#1a1a1a] focus:outline-none focus:bg-white"
              />
            </div>

            {aliasSuccess && (
              <div className="p-2.5 bg-green-100 text-green-900 border-2 border-[#1a1a1a] text-xs font-bold rounded-lg flex items-center gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
                <CheckCircle2 className="w-4 h-4 text-green-700" />
                <span>{aliasSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!newAliasInput.trim()}
              className="w-full py-2.5 bg-[#1a1a1a] hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Register Alias Mapping</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
