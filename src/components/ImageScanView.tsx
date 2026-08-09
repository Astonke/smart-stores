import React, { useState } from 'react';
import { AIScanResult, InventoryItem } from '../types';
import { Camera, Upload, CheckCircle2, AlertCircle, FileText, ArrowRight, Loader2, RefreshCw } from 'lucide-react';

interface ImageScanViewProps {
  items: InventoryItem[];
  onRefreshData: () => void;
  setActiveTab: (tab: string) => void;
}

export const ImageScanView: React.FC<ImageScanViewProps> = ({ items, onRefreshData, setActiveTab }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<AIScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [committed, setCommitted] = useState<boolean>(false);

  // Sample delivery note receipt base64 placeholder or file upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be under 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setSelectedImage(base64);
      processImage(base64);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64Data: string) => {
    setLoading(true);
    setError(null);
    setScanResult(null);
    setCommitted(false);

    try {
      const res = await fetch('/api/ai/scan-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to analyze image with AI.');
      }

      const data: AIScanResult = await res.json();
      setScanResult(data);
    } catch (err: any) {
      setError(err.message || 'Error communicating with Gemini Vision API.');
    } finally {
      setLoading(false);
    }
  };

  // Preset sample delivery notes for quick demo testing
  const loadSampleReceipt = (type: 'cement' | 'hardware') => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 750;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 600, 750);

      // Header
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(type === 'cement' ? 'APEX CEMENT INDUSTRIES' : 'STEELCRAFT GLOBAL HARDWARE', 40, 60);

      ctx.fillStyle = '#475569';
      ctx.font = '14px sans-serif';
      ctx.fillText('DELIVERY NOTE & RECEIPT STATEMENT', 40, 90);
      ctx.fillText(`Doc No: ${type === 'cement' ? 'PO-9041' : 'DEL-8812'}`, 40, 115);
      ctx.fillText(`Date: ${new Date().toISOString().split('T')[0]}`, 400, 115);

      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, 140);
      ctx.lineTo(560, 140);
      ctx.stroke();

      // Table Headers
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('ITEM DESCRIPTION', 40, 170);
      ctx.fillText('QTY', 360, 170);
      ctx.fillText('UNIT PRICE', 450, 170);

      ctx.font = '14px sans-serif';
      if (type === 'cement') {
        ctx.fillText('1. Simba Portland Cement 32.5 (50kg)', 40, 210);
        ctx.fillText('200 Bags', 360, 210);
        ctx.fillText('$12.50', 450, 210);

        ctx.fillText('2. Galvanized Tie Wire 1.6mm', 40, 250);
        ctx.fillText('15 Rolls', 360, 250);
        ctx.fillText('$28.00', 450, 250);
      } else {
        ctx.fillText('1. Steel Rebar Y12 (6m Lengths)', 40, 210);
        ctx.fillText('50 Pcs', 360, 210);
        ctx.fillText('$14.20', 450, 210);

        ctx.fillText('2. 2 inch PVC Pipe Class D', 40, 250);
        ctx.fillText('25 Lengths', 360, 250);
        ctx.fillText('$18.75', 450, 250);
      }

      ctx.fillStyle = '#64748b';
      ctx.font = 'italic 12px sans-serif';
      ctx.fillText('Received in good condition by Store Manager', 40, 700);
    }

    const dataUrl = canvas.toDataURL('image/png');
    setSelectedImage(dataUrl);
    processImage(dataUrl);
  };

  const handleCommitTransactions = async () => {
    if (!scanResult) return;
    setLoading(true);

    try {
      for (const line of scanResult.lineItems) {
        if (line.matchingResult.item) {
          await fetch('/api/inventory/transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              itemId: line.matchingResult.item.id,
              type: 'IN',
              quantity: line.quantity,
              unitPrice: line.unitPrice || line.matchingResult.item.unitPrice,
              referenceNo: scanResult.documentNumber || 'REC-AI',
              issuedToReceivedFrom: scanResult.supplierOrCustomer || 'Scanned Supplier',
              notes: `AI Image Scan from ${scanResult.documentType}. Matched via ${line.matchingResult.stage} (${line.matchingResult.confidence}%).`,
              source: 'AI_IMAGE',
            }),
          });
        }
      }

      setCommitted(true);
      onRefreshData();
    } catch (err: any) {
      setError(err.message || 'Error saving transactions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="bento-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[#1a1a1a] pb-4">
          <div>
            <h2 className="text-lg font-black uppercase tracking-tight text-[#1a1a1a] flex items-center gap-2">
              <Camera className="w-5 h-5 text-amber-500" />
              <span>AI Image Stock Intake (Receipts & Delivery Notes)</span>
            </h2>
            <p className="text-xs font-mono text-slate-600 mt-1">
              Upload or snap a photo of any delivery note, invoice, or packing slip. Gemini 3.6 Flash extracts line items and runs the 5-Stage Matching Engine.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadSampleReceipt('cement')}
              className="px-3 py-1.5 bg-white border-2 border-[#1a1a1a] text-[#1a1a1a] text-xs font-bold font-mono rounded hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition"
            >
              Demo 1 (Cement)
            </button>
            <button
              onClick={() => loadSampleReceipt('hardware')}
              className="px-3 py-1.5 bg-white border-2 border-[#1a1a1a] text-[#1a1a1a] text-xs font-bold font-mono rounded hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] transition"
            >
              Demo 2 (Hardware)
            </button>
          </div>
        </div>

        {/* Image Dropzone / Upload area */}
        <div>
          {!selectedImage ? (
            <label className="border-2 border-dashed border-[#1a1a1a] hover:bg-amber-50 bg-[#f1f5f9] rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition text-center shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
              <div className="p-3 bg-white border-2 border-[#1a1a1a] rounded-lg text-[#1a1a1a] mb-3 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]">
                <Upload className="w-6 h-6 text-amber-500" />
              </div>
              <span className="text-sm font-bold uppercase tracking-wider text-[#1a1a1a]">Click to upload document photo or drag and drop</span>
              <span className="text-xs font-mono text-slate-500 mt-1">PNG, JPG, WEBP receipt photos up to 10MB</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          ) : (
            <div className="flex flex-col md:flex-row gap-6">
              {/* Image Preview Box */}
              <div className="w-full md:w-1/3 bg-[#f1f5f9] p-3 rounded-xl border-2 border-[#1a1a1a] flex flex-col items-center shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
                <img src={selectedImage} alt="Scanned Document" className="w-full max-h-80 object-contain rounded border border-[#1a1a1a]" />
                <label className="mt-3 text-xs font-mono text-amber-600 hover:underline font-bold cursor-pointer">
                  Upload Different Image
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              {/* Extraction Results */}
              <div className="w-full md:w-2/3 space-y-4">
                {loading && (
                  <div className="p-8 bg-amber-50 rounded-xl border-2 border-[#1a1a1a] flex flex-col items-center justify-center text-center shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
                    <Loader2 className="w-8 h-8 text-amber-500 animate-spin mb-3" />
                    <h4 className="font-black text-[#1a1a1a] text-sm uppercase">Processing Document with Gemini 3.6 Flash...</h4>
                    <p className="text-xs font-mono text-slate-600 mt-1">Extracting line items and executing 5-Stage Item Matching Engine</p>
                  </div>
                )}

                {error && (
                  <div className="p-4 bg-red-100 text-red-900 border-2 border-red-600 rounded-xl text-xs flex items-center gap-2 font-mono font-bold shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {scanResult && !loading && (
                  <div className="space-y-4">
                    {/* Metadata Header */}
                    <div className="bento-card-dark p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Doc Type & Reference:</span>
                        <strong className="text-amber-300 font-bold text-sm">
                          {scanResult.documentType} (#{scanResult.documentNumber})
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Vendor / Supplier:</span>
                        <strong className="text-slate-100 font-semibold">{scanResult.supplierOrCustomer}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Date:</span>
                        <strong className="text-slate-100 font-mono">{scanResult.date}</strong>
                      </div>
                    </div>

                    {/* Extracted Line Items List */}
                    <div className="bento-card overflow-hidden divide-y-2 divide-[#1a1a1a]">
                      <div className="bg-[#1a1a1a] text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest grid grid-cols-12">
                        <span className="col-span-5">SCANNED LINE ITEM</span>
                        <span className="col-span-2">QTY</span>
                        <span className="col-span-5">MATCHED CATALOG ITEM</span>
                      </div>

                      {scanResult.lineItems.map((line, idx) => {
                        const match = line.matchingResult;
                        const isMatched = !!match.item;

                        return (
                          <div key={idx} className="p-4 grid grid-cols-12 gap-2 items-center text-xs hover:bg-slate-50">
                            {/* Raw extracted text */}
                            <div className="col-span-5">
                              <span className="font-bold text-[#1a1a1a] block">{line.rawDescription}</span>
                              <span className="text-[11px] font-mono text-slate-500">${line.unitPrice} / unit</span>
                            </div>

                            {/* Quantity */}
                            <div className="col-span-2 font-black font-mono text-[#1a1a1a] text-sm">
                              +{line.quantity} {line.unit}
                            </div>

                            {/* Matched catalog item */}
                            <div className="col-span-5">
                              {isMatched ? (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-[#1a1a1a]">{match.item!.name}</span>
                                    <span
                                      className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border border-[#1a1a1a] ${
                                        match.confidence >= 95
                                          ? 'bg-green-100 text-green-900'
                                          : 'bg-amber-100 text-amber-900'
                                      }`}
                                    >
                                      {match.confidence}% ({match.stage})
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 font-serif italic">{match.reasoning}</p>
                                </div>
                              ) : (
                                <div className="text-amber-600 font-bold font-mono text-xs flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  <span>No match found. Add to catalog first.</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Action Bar */}
                    {committed ? (
                      <div className="bg-green-100 border-2 border-[#1a1a1a] text-green-900 p-4 rounded-xl text-xs flex items-center justify-between font-mono font-bold shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-green-700" />
                          <span>All stock items successfully committed to store ledger!</span>
                        </div>
                        <button
                          onClick={() => setActiveTab('inventory')}
                          className="px-3 py-1.5 bg-[#1a1a1a] text-white rounded font-bold hover:bg-slate-800 transition"
                        >
                          View Updated Stock →
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          onClick={() => setSelectedImage(null)}
                          className="px-4 py-2 bg-white text-[#1a1a1a] text-xs bento-btn rounded-lg"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleCommitTransactions}
                          disabled={loading}
                          className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-[#1a1a1a] text-xs bento-btn rounded-lg flex items-center gap-2"
                        >
                          <span>Confirm & Commit to Stock Ledger</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
