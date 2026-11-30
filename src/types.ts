export type Lang = 'en' | 'te';

export type Screen = 'stock' | 'customer' | 'expiry' | 'advisor';

export type Action = 'IN' | 'OUT' | 'CREDIT' | 'STATUS';

export type BusinessType = 'all' | 'kirana' | 'water' | 'biryani' | 'other';

export type ShopStatus = 'open' | 'closing_early' | 'closed';

export interface ShopStatusState {
  status: ShopStatus;
  closingTime: string | null;
  note: string;
  updatedAt: number;
}

export interface LocalShop {
  id: string;
  name: string;
  nameTe: string;
  type: BusinessType;
  status: ShopStatusState;
}

export interface InventoryItem {
  id: string;
  name: string;
  nameTe: string;
  unit: string;
  price: number;
  stock: number;
  reorderLevel: number;
  row: number;
  rack: number;
  velocity: number;
  lastSoldDays: number;
  expiry?: string | null;
  business: BusinessType;
}

export interface LogEntry {
  id: string;
  ts: number;
  action: Action;
  itemName: string;
  qty: number;
  row?: number;
  rack?: number;
  raw: string;
}

export interface CreditEntry {
  id: string;
  ts: number;
  person: string;
  amount: number;
  item?: string;
  settled: boolean;
  raw: string;
}

export interface ParseResult {
  ok: boolean;
  action: Action;
  itemName: string;
  qty: number;
  row?: number;
  rack?: number;
  unit?: string;
  person?: string;
  amount?: number;
  status?: ShopStatus;
  statusNote?: string;
  statusTime?: string;
  message: string;
  messageTe: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'friend';
  text: string;
  ts: number;
}

export interface ScannedPacket {
  id: string;
  ts: number;
  itemName: string;
  expiry: string;
  status: 'fresh' | 'nearing' | 'expired';
}
