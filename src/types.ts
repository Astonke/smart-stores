export type TransactionType = 'IN' | 'OUT' | 'ADJUST';

export interface ItemAlias {
  alias: string;
  normalized: string;
}

export interface InventoryItem {
  id: string;
  code: string; // e.g. ITEM-2026-0001
  name: string;
  category: string;
  unit: string; // e.g. Bags, Rolls, Pieces, Liters, Meters
  minStock: number;
  currentStock: number;
  unitPrice: number;
  location: string; // e.g. Shelf A1, Yard B, Warehouse 2
  supplier?: string;
  aliases: string[];
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  iconName?: string;
}

export interface StockTransaction {
  id: string; // TXN-2026-XXXX
  itemId: string;
  itemCode: string;
  itemName: string;
  type: TransactionType;
  quantity: number;
  unitPrice?: number;
  balanceAfter: number;
  referenceNo: string; // e.g. PO-8821, REC-102, ISSUE-409
  issuedToReceivedFrom: string; // e.g. Site Manager John, Acme Hardware Ltd
  notes?: string;
  source: 'MANUAL' | 'AI_IMAGE' | 'AI_VOICE';
  timestamp: string;
  confidenceScore?: number;
  aiExplanation?: string;
}

export interface MatchingResult {
  confidence: number; // 0 to 100
  stage: 'EXACT' | 'NORMALIZED' | 'ALIAS' | 'FUZZY' | 'GEMINI_SEMANTIC' | 'NO_MATCH';
  item: InventoryItem | null;
  matchedField?: string;
  reasoning?: string;
  suggestedItems?: Array<{ item: InventoryItem; score: number; reason: string }>;
}

export interface ExtractedLineItem {
  rawDescription: string;
  quantity: number;
  unit: string;
  unitPrice?: number;
  totalPrice?: number;
  matchingResult: MatchingResult;
}

export interface AIScanResult {
  documentType: string; // Delivery Note, Invoice, Receipt, Hand-written Slip
  documentNumber?: string;
  date?: string;
  supplierOrCustomer?: string;
  lineItems: ExtractedLineItem[];
  rawText?: string;
}

export interface AIVoiceResult {
  transcript: string;
  intent: 'RECEIVE' | 'ISSUE' | 'QUERY' | 'UNKNOWN';
  targetRecipientOrSupplier?: string;
  referenceNo?: string;
  extractedItems: ExtractedLineItem[];
  summaryNote: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  source: 'MANUAL' | 'AI_IMAGE' | 'AI_VOICE';
  details: string;
  aiMatchAccuracy?: 'TRUE_POSITIVE' | 'ASSISTED_MATCH' | 'USER_CORRECTED';
  userConfirmed: boolean;
}

export interface SystemStats {
  totalItems: number;
  totalCategories: number;
  totalValuation: number;
  totalStockCount: number;
  lowStockCount: number;
  aiMatchAccuracyRate: number; // percentage e.g. 96.5
  totalTransactions: number;
  storageEngineStatus: string;
  geminiApiStatus: string;
}
