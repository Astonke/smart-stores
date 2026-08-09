import React, { useState } from 'react';
import { AIVoiceResult, InventoryItem } from '../types';
import { Mic, MicOff, Send, CheckCircle2, AlertCircle, ArrowUpRight, ArrowDownLeft, Loader2, Sparkles } from 'lucide-react';

interface VoiceCommandViewProps {
  items: InventoryItem[];
  onRefreshData: () => void;
  setActiveTab: (tab: string) => void;
}

export const VoiceCommandView: React.FC<VoiceCommandViewProps> = ({ items, onRefreshData, setActiveTab }) => {
  const [transcriptInput, setTranscriptInput] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [voiceResult, setVoiceResult] = useState<AIVoiceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [committed, setCommitted] = useState<boolean>(false);

  // Web Speech API Microphone Toggle
  const handleToggleListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Speech recognition browser API not supported. Please type command text below.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (e: any) => {
        setIsListening(false);
        setError('Voice recognition error: ' + e.error);
      };

      recognition.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        setTranscriptInput(text);
        processVoiceCommand(text);
      };

      recognition.start();
    } catch (err: any) {
      setIsListening(false);
      setError(err.message || 'Error starting speech recorder');
    }
  };

  const processVoiceCommand = async (textToProcess: string) => {
    if (!textToProcess.trim()) return;

    setLoading(true);
    setError(null);
    setVoiceResult(null);
    setCommitted(false);

    try {
      const res = await fetch('/api/ai/process-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: textToProcess }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to process voice command.');
      }

      const data: AIVoiceResult = await res.json();
      setVoiceResult(data);
    } catch (err: any) {
      setError(err.message || 'Error communicating with Gemini NLP service.');
    } finally {
      setLoading(false);
    }
  };

  const handleCommitVoiceTxn = async () => {
    if (!voiceResult) return;
    setLoading(true);

    try {
      const type = voiceResult.intent === 'RECEIVE' ? 'IN' : 'OUT';

      for (const line of voiceResult.extractedItems) {
        if (line.matchingResult.item) {
          await fetch('/api/inventory/transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              itemId: line.matchingResult.item.id,
              type,
              quantity: line.quantity,
              unitPrice: line.matchingResult.item.unitPrice,
              referenceNo: voiceResult.referenceNo || `VOICE-${Date.now().toString().slice(-4)}`,
              issuedToReceivedFrom: voiceResult.targetRecipientOrSupplier || 'Storekeeper',
              notes: `Voice Command NLP: "${voiceResult.transcript}". Matched ${line.matchingResult.item.name} (${line.matchingResult.confidence}% confidence).`,
              source: 'AI_VOICE',
            }),
          });
        }
      }

      setCommitted(true);
      onRefreshData();
    } catch (err: any) {
      setError(err.message || 'Error recording voice transaction.');
    } finally {
      setLoading(false);
    }
  };

  const sampleCommands = [
    'Issued 20 bags of Portland Cement 32.5 to Site Manager David for floor slab',
    'Received 15 rolls of binding wire from SteelCraft Global',
    'Issued 8 pieces of Y12 Rebar and 4 Yellow Safety Helmets to Plumbing Team',
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bento-card p-6 space-y-5">
        <div className="border-b-2 border-[#1a1a1a] pb-4">
          <h2 className="text-lg font-black uppercase tracking-tight text-[#1a1a1a] flex items-center gap-2">
            <Mic className="w-5 h-5 text-amber-500" />
            <span>Voice & Natural Language Stock Command</span>
          </h2>
          <p className="text-xs font-mono text-slate-600 mt-1">
            Speak or type store actions (e.g. "Issued 10 bags cement to David"). Gemini AI identifies action intent, quantities, and catalog item matches.
          </p>
        </div>

        {/* Audio Recording & Text Input Box */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <button
              onClick={handleToggleListening}
              className={`p-4 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition flex-shrink-0 border-2 border-[#1a1a1a] ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]'
                  : 'bg-[#1a1a1a] text-white hover:bg-slate-800 shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-amber-400" />}
              <span>{isListening ? 'Listening...' : 'Tap to Speak'}</span>
            </button>

            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Or type command: 'Issued 5 bags cement 32.5 to Site B'..."
                value={transcriptInput}
                onChange={(e) => setTranscriptInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && processVoiceCommand(transcriptInput)}
                className="w-full h-full px-4 py-3 bg-[#f1f5f9] border-2 border-[#1a1a1a] rounded-lg text-xs font-mono font-bold focus:outline-none focus:bg-white text-[#1a1a1a] pr-12"
              />
              <button
                onClick={() => processVoiceCommand(transcriptInput)}
                disabled={loading || !transcriptInput.trim()}
                className="absolute right-2 top-2 bottom-2 px-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#1a1a1a] rounded border-2 border-[#1a1a1a] flex items-center justify-center transition font-bold"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Preset Prompts */}
          <div className="flex items-center gap-2 flex-wrap font-mono">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Sample Prompts:</span>
            {sampleCommands.map((cmd, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setTranscriptInput(cmd);
                  processVoiceCommand(cmd);
                }}
                className="text-[11px] bg-white border border-[#1a1a1a] hover:bg-amber-100 text-[#1a1a1a] px-2.5 py-1 rounded font-bold transition shadow-xs"
              >
                "{cmd}"
              </button>
            ))}
          </div>

          {/* Processing Loading state */}
          {loading && (
            <div className="bento-card-dark p-6 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-7 h-7 text-amber-400 animate-spin mb-2" />
              <p className="text-xs font-mono font-bold text-slate-200">Gemini AI parsing NLP intent & matching stock catalog...</p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-100 border-2 border-red-600 text-red-900 rounded-lg text-xs font-mono font-bold flex items-center gap-2 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {/* Result Card */}
          {voiceResult && !loading && (
            <div className="bento-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1a1a1a] pb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-1 rounded border border-[#1a1a1a] flex items-center gap-1 ${
                      voiceResult.intent === 'RECEIVE'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-[#1a1a1a] text-white'
                    }`}
                  >
                    {voiceResult.intent === 'RECEIVE' ? (
                      <>
                        <ArrowDownLeft className="w-3.5 h-3.5 text-red-600" />
                        <span>RECEIVE STOCK (IN)</span>
                      </>
                    ) : (
                      <>
                        <ArrowUpRight className="w-3.5 h-3.5 text-white" />
                        <span>ISSUE STOCK (OUT)</span>
                      </>
                    )}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#1a1a1a]">
                    Ref: #{voiceResult.referenceNo}
                  </span>
                </div>

                <span className="text-xs text-slate-700 font-mono">
                  Recipient/Site: <strong className="text-[#1a1a1a]">{voiceResult.targetRecipientOrSupplier}</strong>
                </span>
              </div>

              <div className="bg-[#f1f5f9] p-3 rounded-lg border-2 border-[#1a1a1a] text-xs font-mono">
                <span className="font-bold text-slate-600 block text-[10px] uppercase tracking-widest mb-0.5">Parsed AI Summary:</span>
                <p className="font-bold text-[#1a1a1a]">{voiceResult.summaryNote}</p>
              </div>

              {/* Matched Catalog Items */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#1a1a1a] block uppercase tracking-wider font-mono">Matched Catalog Items:</span>
                {voiceResult.extractedItems.map((line, idx) => {
                  const match = line.matchingResult;
                  return (
                    <div key={idx} className="bg-white p-3.5 rounded-lg border-2 border-[#1a1a1a] flex items-center justify-between gap-3 text-xs shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#1a1a1a]">{match.item?.name || line.rawDescription}</span>
                          <span className="text-[10px] bg-[#1a1a1a] text-white font-mono px-1.5 py-0.5 rounded">
                            {match.item?.code || 'UNMATCHED'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-serif italic mt-0.5">{match.reasoning}</p>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="text-sm font-black font-mono text-[#1a1a1a] block">
                          {voiceResult.intent === 'RECEIVE' ? '+' : '-'}{line.quantity} {line.unit}
                        </span>
                        <span className="text-[10px] text-green-800 font-mono font-bold bg-green-100 border border-green-600 px-1.5 py-0.5 rounded">
                          {match.confidence}% match ({match.stage})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              {committed ? (
                <div className="bg-green-100 border-2 border-[#1a1a1a] text-green-900 p-4 rounded-lg text-xs flex items-center justify-between font-mono font-bold shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-700" />
                    <span>Transaction logged & stock balances updated!</span>
                  </div>
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="px-3 py-1.5 bg-[#1a1a1a] text-white rounded font-bold hover:bg-slate-800 transition"
                  >
                    View Catalog →
                  </button>
                </div>
              ) : (
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setVoiceResult(null)}
                    className="px-4 py-2 bg-white text-[#1a1a1a] text-xs bento-btn rounded-lg"
                  >
                    Discard
                  </button>
                  <button
                    onClick={handleCommitVoiceTxn}
                    disabled={loading}
                    className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-[#1a1a1a] text-xs bento-btn rounded-lg flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#1a1a1a]" />
                    <span>Confirm & Post Transaction</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
