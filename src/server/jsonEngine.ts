import fs from 'fs';
import path from 'path';
import { InventoryItem, Category, StockTransaction, AuditLog } from '../types';
import { INITIAL_CATEGORIES, INITIAL_ITEMS, INITIAL_TRANSACTIONS, INITIAL_AUDIT_LOGS } from '../data/seedData';

const DATA_DIR = path.join(process.cwd(), 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch (err) {
    console.warn('Could not create data directory, using memory fallback:', err);
  }
}

// Memory fallback cache in case file system write is blocked
const memoryCache: {
  items: InventoryItem[];
  categories: Category[];
  transactions: StockTransaction[];
  auditLogs: AuditLog[];
} = {
  items: [...INITIAL_ITEMS],
  categories: [...INITIAL_CATEGORIES],
  transactions: [...INITIAL_TRANSACTIONS],
  auditLogs: [...INITIAL_AUDIT_LOGS],
};

function getFilePath(filename: string): string {
  return path.join(DATA_DIR, `${filename}.json`);
}

function readJsonFile<T>(filename: string, fallback: T): T {
  const filePath = getFilePath(filename);
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed) return parsed as T;
    }
  } catch (err) {
    console.warn(`Error reading ${filename}.json, using memory/initial fallback:`, err);
  }
  return fallback;
}

function writeJsonFile<T>(filename: string, data: T): boolean {
  const filePath = getFilePath(filename);
  const tempPath = `${filePath}.tmp`;
  try {
    const jsonStr = JSON.stringify(data, null, 2);
    fs.writeFileSync(tempPath, jsonStr, { flag: 'w' });
    // Verify JSON integrity before renaming
    JSON.parse(fs.readFileSync(tempPath, 'utf-8'));
    fs.renameSync(tempPath, filePath);
    return true;
  } catch (err) {
    console.warn(`Failed writing ${filename}.json to disk, updating memory cache:`, err);
    return false;
  }
}

export class JsonStorageEngine {
  public static getItems(): InventoryItem[] {
    const items = readJsonFile<InventoryItem[]>('items', memoryCache.items);
    memoryCache.items = items;
    return items;
  }

  public static saveItems(items: InventoryItem[]): boolean {
    memoryCache.items = items;
    return writeJsonFile('items', items);
  }

  public static getCategories(): Category[] {
    const cats = readJsonFile<Category[]>('categories', memoryCache.categories);
    memoryCache.categories = cats;
    return cats;
  }

  public static saveCategories(cats: Category[]): boolean {
    memoryCache.categories = cats;
    return writeJsonFile('categories', cats);
  }

  public static getTransactions(): StockTransaction[] {
    const txns = readJsonFile<StockTransaction[]>('transactions', memoryCache.transactions);
    memoryCache.transactions = txns;
    return txns;
  }

  public static saveTransactions(txns: StockTransaction[]): boolean {
    memoryCache.transactions = txns;
    return writeJsonFile('transactions', txns);
  }

  public static getAuditLogs(): AuditLog[] {
    const logs = readJsonFile<AuditLog[]>('audit_logs', memoryCache.auditLogs);
    memoryCache.auditLogs = logs;
    return logs;
  }

  public static saveAuditLogs(logs: AuditLog[]): boolean {
    memoryCache.auditLogs = logs;
    return writeJsonFile('audit_logs', logs);
  }

  public static addTransaction(txn: Omit<StockTransaction, 'id' | 'timestamp' | 'balanceAfter'>): StockTransaction {
    const items = this.getItems();
    const itemIndex = items.findIndex((i) => i.id === txn.itemId || i.code === txn.itemCode);

    if (itemIndex === -1) {
      throw new Error(`Item not found with ID ${txn.itemId} or Code ${txn.itemCode}`);
    }

    const item = items[itemIndex];
    let newStock = item.currentStock;

    if (txn.type === 'IN') {
      newStock += txn.quantity;
    } else if (txn.type === 'OUT') {
      if (item.currentStock < txn.quantity) {
        throw new Error(`Insufficient stock for "${item.name}". Available: ${item.currentStock}, Requested: ${txn.quantity}`);
      }
      newStock -= txn.quantity;
    } else if (txn.type === 'ADJUST') {
      newStock = txn.quantity;
    }

    item.currentStock = newStock;
    item.updatedAt = new Date().toISOString();
    items[itemIndex] = item;
    this.saveItems(items);

    const fullTxn: StockTransaction = {
      ...txn,
      id: `TXN-2026-${String(Date.now()).slice(-6)}`,
      itemId: item.id,
      itemCode: item.code,
      itemName: item.name,
      balanceAfter: newStock,
      timestamp: new Date().toISOString(),
    };

    const txns = this.getTransactions();
    txns.unshift(fullTxn);
    this.saveTransactions(txns);

    // Record Audit Log
    const auditLog: AuditLog = {
      id: `AUD-2026-${String(Date.now()).slice(-5)}`,
      timestamp: new Date().toISOString(),
      action: txn.type === 'IN' ? 'STOCK_RECEIVE' : txn.type === 'OUT' ? 'STOCK_ISSUE' : 'STOCK_ADJUST',
      source: txn.source,
      details: `${txn.source} Transaction: ${txn.type} ${txn.quantity} ${item.unit} of "${item.name}" (Ref: ${txn.referenceNo || 'N/A'}). New balance: ${newStock}`,
      aiMatchAccuracy: txn.source !== 'MANUAL' ? 'TRUE_POSITIVE' : undefined,
      userConfirmed: true,
    };
    const logs = this.getAuditLogs();
    logs.unshift(auditLog);
    this.saveAuditLogs(logs);

    return fullTxn;
  }
}

// Initialize seed data on module start
JsonStorageEngine.getItems();
JsonStorageEngine.getCategories();
JsonStorageEngine.getTransactions();
JsonStorageEngine.getAuditLogs();
