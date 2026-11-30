import type { InventoryItem, BusinessType } from '@/types';

function inDays(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export const SEED_ITEMS: InventoryItem[] = [
  // Kirana / Grocery
  { id: 'rice', name: 'Rice', nameTe: 'బియ్యం', unit: 'kg', price: 60, stock: 45, reorderLevel: 20, row: 1, rack: 1, velocity: 8, lastSoldDays: 0, expiry: null, business: 'kirana' },
  { id: 'sunflower-oil', name: 'Sunflower Oil', nameTe: 'సూర్యకాంతి నూనె', unit: 'packet', price: 140, stock: 6, reorderLevel: 10, row: 3, rack: 2, velocity: 5, lastSoldDays: 0, expiry: inDays(120), business: 'kirana' },
  { id: 'coconut-oil', name: 'Coconut Oil', nameTe: 'కొబ్బరి నూనె', unit: 'bottle', price: 180, stock: 14, reorderLevel: 6, row: 2, rack: 1, velocity: 2, lastSoldDays: 1, expiry: inDays(200), business: 'kirana' },
  { id: 'sugar', name: 'Sugar', nameTe: 'పంచదర', unit: 'kg', price: 45, stock: 30, reorderLevel: 15, row: 1, rack: 2, velocity: 6, lastSoldDays: 0, expiry: null, business: 'kirana' },
  { id: 'toor-dal', name: 'Toor Dal', nameTe: 'కంది పప్పు', unit: 'kg', price: 120, stock: 18, reorderLevel: 10, row: 2, rack: 2, velocity: 3, lastSoldDays: 0, expiry: inDays(90), business: 'kirana' },
  { id: 'milk', name: 'Milk Packets', nameTe: 'పాల ప్యాకెట్లు', unit: 'packet', price: 27, stock: 48, reorderLevel: 20, row: 4, rack: 1, velocity: 20, lastSoldDays: 0, expiry: inDays(2), business: 'kirana' },
  { id: 'tea-powder', name: 'Tea Powder', nameTe: 'టీ పొడి', unit: 'pack', price: 90, stock: 12, reorderLevel: 8, row: 3, rack: 1, velocity: 2, lastSoldDays: 2, expiry: inDays(60), business: 'kirana' },
  { id: 'bath-soap', name: 'Bath Soap', nameTe: 'సబ్బు', unit: 'bar', price: 35, stock: 40, reorderLevel: 15, row: 4, rack: 2, velocity: 7, lastSoldDays: 0, expiry: inDays(365), business: 'kirana' },
  { id: 'biscuits', name: 'Biscuits', nameTe: 'బిస్కెట్లు', unit: 'packet', price: 20, stock: 60, reorderLevel: 25, row: 5, rack: 1, velocity: 12, lastSoldDays: 0, expiry: inDays(5), business: 'kirana' },
  { id: 'toothpaste', name: 'Toothpaste', nameTe: 'టూత్‌పేస్ట్', unit: 'tube', price: 55, stock: 9, reorderLevel: 10, row: 5, rack: 2, velocity: 1, lastSoldDays: 5, expiry: inDays(300), business: 'kirana' },
  { id: 'bread', name: 'Bread', nameTe: 'బ్రెడ్', unit: 'loaf', price: 40, stock: 8, reorderLevel: 6, row: 4, rack: 1, velocity: 10, lastSoldDays: 0, expiry: inDays(1), business: 'kirana' },
  { id: 'curd', name: 'Curd', nameTe: 'పెరుగు', unit: 'cup', price: 25, stock: 15, reorderLevel: 8, row: 4, rack: 1, velocity: 9, lastSoldDays: 0, expiry: inDays(0), business: 'kirana' },
  // Water Plant
  { id: 'water-can-20l', name: '20L Water Can', nameTe: '20L నీళ్ల క్యాన్', unit: 'can', price: 40, stock: 35, reorderLevel: 15, row: 1, rack: 1, velocity: 25, lastSoldDays: 0, expiry: null, business: 'water' },
  { id: 'water-bottle-1l', name: '1L Water Bottle', nameTe: '1L నీళ్ల బాటిల్', unit: 'bottle', price: 20, stock: 80, reorderLevel: 30, row: 2, rack: 1, velocity: 15, lastSoldDays: 0, expiry: inDays(180), business: 'water' },
  { id: 'water-bottle-500ml', name: '500ml Water Bottle', nameTe: '500ml నీళ్ల బాటిల్', unit: 'bottle', price: 10, stock: 120, reorderLevel: 50, row: 2, rack: 2, velocity: 30, lastSoldDays: 0, expiry: inDays(180), business: 'water' },
  { id: 'cool-drink', name: 'Cool Drink', nameTe: 'కూల్ డ్రింక్', unit: 'bottle', price: 25, stock: 28, reorderLevel: 12, row: 3, rack: 1, velocity: 8, lastSoldDays: 1, expiry: inDays(90), business: 'water' },
  // Biryani Point
  { id: 'biryani-plate', name: 'Biryani Plate', nameTe: 'బిర్యానీ ప్లేట్', unit: 'plate', price: 150, stock: 50, reorderLevel: 20, row: 1, rack: 1, velocity: 40, lastSoldDays: 0, expiry: inDays(1), business: 'biryani' },
  { id: 'basmati-rice', name: 'Basmati Rice', nameTe: 'బాస్మతి బియ్యం', unit: 'kg', price: 110, stock: 20, reorderLevel: 10, row: 2, rack: 1, velocity: 6, lastSoldDays: 0, expiry: null, business: 'biryani' },
  { id: 'biryani-spice', name: 'Biryani Spice Mix', nameTe: 'బిర్యానీ స్పైస్', unit: 'pack', price: 45, stock: 15, reorderLevel: 8, row: 3, rack: 1, velocity: 5, lastSoldDays: 1, expiry: inDays(120), business: 'biryani' },
  { id: 'packaging-box', name: 'Packaging Box', nameTe: 'ప్యాకేజింగ్ బాక్స్', unit: 'box', price: 8, stock: 100, reorderLevel: 40, row: 4, rack: 1, velocity: 35, lastSoldDays: 0, expiry: null, business: 'biryani' },
  { id: 'chicken', name: 'Chicken', nameTe: 'చికెన్', unit: 'kg', price: 220, stock: 12, reorderLevel: 8, row: 5, rack: 1, velocity: 18, lastSoldDays: 0, expiry: inDays(2), business: 'biryani' },
];

export const ITEM_KEYWORDS: { id: string; words: string[] }[] = [
  { id: 'sunflower-oil', words: ['sunflower oil', 'sunflower', 'సూర్యకాంతి నూనె', 'సూర్యకాంతి'] },
  { id: 'coconut-oil', words: ['coconut oil', 'coconut', 'కొబ్బరి నూనె', 'కొబ్బరి'] },
  { id: 'toor-dal', words: ['toor dal', 'toor', 'dal', 'కంది పప్పు', 'పప్పు'] },
  { id: 'tea-powder', words: ['tea powder', 'tea', 'టీ పొడి', 'టీ'] },
  { id: 'milk', words: ['milk packets', 'milk packet', 'milk', 'పాల ప్యాకెట్లు', 'పాలు', 'పాల'] },
  { id: 'bath-soap', words: ['bath soap', 'soap bar', 'soap', 'సబ్బు'] },
  { id: 'biscuits', words: ['biscuits', 'biscuit', 'బిస్కెట్లు', 'బిస్కెట్'] },
  { id: 'toothpaste', words: ['toothpaste', 'tooth paste', 'టూత్‌పేస్ట్', 'టూత్ పేస్ట్'] },
  { id: 'bread', words: ['bread', 'బ్రెడ్'] },
  { id: 'curd', words: ['curd', 'yogurt', 'పెరుగు'] },
  { id: 'rice', words: ['rice', 'బియ్యం'] },
  { id: 'sugar', words: ['sugar', 'పంచదర'] },
  { id: 'water-can-20l', words: ['water can', '20l can', 'water can 20l', 'నీళ్ల క్యాన్', 'క్యాన్', '20l క్యాన్'] },
  { id: 'water-bottle-1l', words: ['1l water bottle', '1l bottle', 'water bottle 1l', '1l బాటిల్', '1 లీటర్ బాటిల్'] },
  { id: 'water-bottle-500ml', words: ['500ml water bottle', '500ml bottle', 'water bottle 500ml', '500ml బాటిల్', 'చిన్న బాటిల్'] },
  { id: 'cool-drink', words: ['cool drink', 'cooldrink', 'cool', 'కూల్ డ్రింక్', 'కూల్'] },
  { id: 'biryani-plate', words: ['biryani plate', 'biryani', 'plate', 'బిర్యానీ ప్లేట్', 'బిర్యానీ'] },
  { id: 'basmati-rice', words: ['basmati rice', 'basmati', 'బాస్మతి బియ్యం', 'బాస్మతి'] },
  { id: 'biryani-spice', words: ['biryani spice', 'spice mix', 'spice', 'బిర్యానీ స్పైస్', 'స్పైస్'] },
  { id: 'packaging-box', words: ['packaging box', 'packaging', 'box', 'ప్యాకేజింగ్ బాక్స్', 'ప్యాకేజింగ్', 'బాక్స్'] },
  { id: 'chicken', words: ['chicken', 'చికెన్', 'కోడి'] },
];

export const MAX_ROWS = 5;
export const MAX_RACKS = 2;

export const BUSINESS_FILTERS: { id: BusinessType; label: string; labelTe: string }[] = [
  { id: 'all', label: 'All', labelTe: 'అన్నీ' },
  { id: 'kirana', label: 'Kirana', labelTe: 'కిరాణా' },
  { id: 'water', label: 'Water Plant', labelTe: 'వాటర్ ప్లాంట్' },
  { id: 'biryani', label: 'Biryani Point', labelTe: 'బిర్యానీ పాయింట్' },
  { id: 'other', label: 'Other', labelTe: 'ఇతర' },
];

export const uid = (): string => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const DAY_MS = 86400000;

export function daysUntilExpiry(expiry: string | null | undefined): number | null {
  if (!expiry) return null;
  const diff = new Date(expiry).getTime() - Date.now();
  return Math.ceil(diff / DAY_MS);
}

export type ExpiryStatus = 'fresh' | 'nearing' | 'expired';

export function expiryStatus(expiry: string | null | undefined): ExpiryStatus {
  const d = daysUntilExpiry(expiry);
  if (d === null) return 'fresh';
  if (d <= 0) return 'expired';
  if (d <= 7) return 'nearing';
  return 'fresh';
}
