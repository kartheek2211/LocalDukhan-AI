import { useCallback, useEffect, useState } from 'react';
import type { CreditEntry, InventoryItem, LogEntry, ScannedPacket, ShopStatus, ShopStatusState, LocalShop } from '@/types';
import { SEED_ITEMS, expiryStatus, uid } from '@/data/seed';

const ITEMS_KEY = 'ssf_items_v2';
const LOG_KEY = 'ssf_log_v2';
const CREDIT_KEY = 'ssf_credit_v1';
const PACKET_KEY = 'ssf_packets_v1';
const STATUS_KEY = 'ssf_status_v1';
const SHOPS_KEY = 'ssf_shops_v1';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch { /* noop */ }
  return fallback;
}

function loadItems(): InventoryItem[] {
  const parsed = load<InventoryItem[] | null>(ITEMS_KEY, null);
  if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  return structuredClone(SEED_ITEMS);
}

function defaultStatus(): ShopStatusState {
  return { status: 'open', closingTime: null, note: '', updatedAt: Date.now() };
}

function seedLocalShops(): LocalShop[] {
  return [
    { id: 'my-shop', name: 'My Shop', nameTe: 'నా షాప్', type: 'kirana', status: defaultStatus() },
    { id: 'sri-lakshmi', name: 'Sri Lakshmi Kirana', nameTe: 'శ్రీ లక్ష్మి కిరాణా', type: 'kirana', status: { status: 'open', closingTime: null, note: '', updatedAt: Date.now() } },
    { id: 'ganga-water', name: 'Ganga Water Plant', nameTe: 'గంగా వాటర్ ప్లాంట్', type: 'water', status: { status: 'closing_early', closingTime: '19:00', note: 'Generator repair', updatedAt: Date.now() } },
    { id: 'royal-biryani', name: 'Royal Biryani Point', nameTe: 'రాయల్ బిర్యానీ పాయింట్', type: 'biryani', status: { status: 'open', closingTime: null, note: 'Special today', updatedAt: Date.now() } },
    { id: 'sai-bakery', name: 'Sai Bakery', nameTe: 'సాయి బేకరీ', type: 'other', status: { status: 'closed', closingTime: null, note: 'Family function', updatedAt: Date.now() } },
  ];
}

function seedHistory(): LogEntry[] {
  const now = Date.now();
  const day = 86400000;
  const mk = (action: LogEntry['action'], name: string, qty: number, daysAgo: number): LogEntry => ({
    id: uid(), ts: now - daysAgo * day, action, itemName: name, qty, raw: 'seed',
  });
  return [
    mk('OUT', 'Milk Packets', 12, 0),
    mk('OUT', 'Biscuits', 8, 0),
    mk('OUT', 'Bath Soap', 5, 0),
    mk('OUT', 'Rice', 6, 0),
    mk('OUT', 'Sunflower Oil', 4, 0),
    mk('OUT', 'Bread', 5, 0),
    mk('OUT', 'Curd', 8, 0),
    mk('OUT', 'Milk Packets', 18, 1),
    mk('OUT', 'Biscuits', 15, 1),
    mk('OUT', 'Sugar', 5, 1),
    mk('OUT', 'Rice', 10, 1),
    mk('OUT', 'Toor Dal', 3, 1),
    mk('OUT', 'Milk Packets', 20, 2),
    mk('OUT', 'Biscuits', 10, 2),
    mk('OUT', 'Bath Soap', 8, 2),
    mk('OUT', 'Sugar', 7, 2),
    mk('OUT', 'Tea Powder', 2, 2),
    mk('OUT', 'Coconut Oil', 2, 3),
    mk('OUT', 'Toothpaste', 1, 5),
    mk('IN', 'Rice', 30, 6),
    mk('IN', 'Milk Packets', 48, 6),
  ];
}

function seedCredits(): CreditEntry[] {
  const now = Date.now();
  const day = 86400000;
  return [
    { id: uid(), ts: now - 1 * day, person: 'Ramesh', amount: 200, item: 'Sugar', settled: false, raw: 'seed' },
    { id: uid(), ts: now - 3 * day, person: 'Lakshmi', amount: 350, item: 'Rice', settled: false, raw: 'seed' },
  ];
}

function seedPackets(): ScannedPacket[] {
  const now = Date.now();
  const mk = (name: string, expiry: string, daysOffset: number): ScannedPacket => {
    const status = expiryStatus(expiry);
    return { id: uid(), ts: now - daysOffset * 86400000, itemName: name, expiry, status };
  };
  const soon = new Date(); soon.setDate(soon.getDate() + 3);
  const expired = new Date(); expired.setDate(expired.getDate() - 1);
  return [
    mk('Milk Packets', soon.toISOString().slice(0, 10), 1),
    mk('Biscuits', soon.toISOString().slice(0, 10), 2),
    mk('Bread', expired.toISOString().slice(0, 10), 0),
  ];
}

export function useStore() {
  const [items, setItems] = useState<InventoryItem[]>(loadItems);
  const [log, setLog] = useState<LogEntry[]>(() => load(LOG_KEY, seedHistory()));
  const [credits, setCredits] = useState<CreditEntry[]>(() => load(CREDIT_KEY, seedCredits()));
  const [packets, setPackets] = useState<ScannedPacket[]>(() => load(PACKET_KEY, seedPackets()));
  const [shopStatus, setShopStatus] = useState<ShopStatusState>(() => load(STATUS_KEY, defaultStatus()));
  const [localShops, setLocalShops] = useState<LocalShop[]>(() => load(SHOPS_KEY, seedLocalShops()));

  useEffect(() => { localStorage.setItem(ITEMS_KEY, JSON.stringify(items)); }, [items]);
  useEffect(() => { localStorage.setItem(LOG_KEY, JSON.stringify(log)); }, [log]);
  useEffect(() => { localStorage.setItem(CREDIT_KEY, JSON.stringify(credits)); }, [credits]);
  useEffect(() => { localStorage.setItem(PACKET_KEY, JSON.stringify(packets)); }, [packets]);
  useEffect(() => { localStorage.setItem(STATUS_KEY, JSON.stringify(shopStatus)); }, [shopStatus]);
  useEffect(() => {
    setLocalShops((prev) => prev.map((s) => s.id === 'my-shop' ? { ...s, status: shopStatus } : s));
  }, [shopStatus]);
  useEffect(() => { localStorage.setItem(SHOPS_KEY, JSON.stringify(localShops)); }, [localShops]);

  const updateShopStatus = useCallback((status: ShopStatus, closingTime?: string, note?: string) => {
    setShopStatus({ status, closingTime: closingTime ?? null, note: note ?? '', updatedAt: Date.now() });
  }, []);

  const applyCommand = useCallback((parsed: {
    action: 'IN' | 'OUT' | 'CREDIT' | 'STATUS'; itemName: string; qty: number; row?: number; rack?: number;
    person?: string; amount?: number;
    status?: ShopStatus; statusNote?: string; statusTime?: string;
  }, raw: string) => {
    if (parsed.action === 'STATUS') {
      if (parsed.status) {
        updateShopStatus(parsed.status, parsed.statusTime, parsed.statusNote);
      }
      return true;
    }
    if (parsed.action === 'CREDIT') {
      setCredits((prev) => [
        { id: uid(), ts: Date.now(), person: parsed.person ?? 'Customer', amount: parsed.amount ?? 0, item: parsed.itemName !== 'General' ? parsed.itemName : undefined, settled: false, raw },
        ...prev,
      ].slice(0, 100));
      return true;
    }
    let ok = false;
    setItems((prev) =>
      prev.map((it) => {
        if (it.name.toLowerCase() === parsed.itemName.toLowerCase()) {
          ok = true;
          const stock = parsed.action === 'IN' ? it.stock + parsed.qty : Math.max(0, it.stock - parsed.qty);
          const lastSoldDays = parsed.action === 'OUT' ? 0 : it.lastSoldDays;
          const row = parsed.row ?? it.row;
          const rack = parsed.rack ?? it.rack;
          return { ...it, stock, lastSoldDays, row, rack };
        }
        return it;
      })
    );
    setLog((prev) => [
      { id: uid(), ts: Date.now(), action: parsed.action, itemName: parsed.itemName, qty: parsed.qty, row: parsed.row, rack: parsed.rack, raw },
      ...prev,
    ].slice(0, 200));
    return ok;
  }, [updateShopStatus]);

  const addPacket = useCallback((itemName: string, expiry: string) => {
    const status = expiryStatus(expiry);
    setPackets((prev) => [
      { id: uid(), ts: Date.now(), itemName, expiry, status },
      ...prev,
    ].slice(0, 100));
  }, []);

  const settleCredit = useCallback((id: string) => {
    setCredits((prev) => prev.map((c) => c.id === id ? { ...c, settled: true } : c));
  }, []);

  const reset = useCallback(() => {
    setItems(structuredClone(SEED_ITEMS));
    setLog(seedHistory());
    setCredits(seedCredits());
    setPackets(seedPackets());
    setShopStatus(defaultStatus());
    setLocalShops(seedLocalShops());
  }, []);

  return { items, log, credits, packets, shopStatus, localShops, applyCommand, addPacket, settleCredit, updateShopStatus, reset };
}
