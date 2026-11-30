import type { InventoryItem } from '@/types';
import { ITEM_KEYWORDS, expiryStatus } from '@/data/seed';

const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30,
  'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6,
  'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10,
};

export interface BillLine {
  item: InventoryItem;
  qty: number;
  lineTotal: number;
  blocked: boolean;
  blockReason?: 'expired' | 'out';
}

export interface BillResult {
  lines: BillLine[];
  total: number;
  hasBlocked: boolean;
  unrecognized: string[];
}

function findItemByName(text: string, items: InventoryItem[]): InventoryItem | undefined {
  const lower = text.toLowerCase();
  for (const { id, words } of ITEM_KEYWORDS) {
    for (const w of words) {
      if (lower.includes(w.toLowerCase())) {
        return items.find((i) => i.id === id);
      }
    }
  }
  // also try direct name match
  return items.find((i) => lower.includes(i.name.toLowerCase()) || text.includes(i.nameTe));
}

function extractQty(segment: string): number {
  const m = segment.match(/\b(\d+)\b/);
  if (m) return Math.max(1, parseInt(m[1], 10));
  const lower = segment.toLowerCase();
  for (const [w, n] of Object.entries(NUM_WORDS)) {
    if (new RegExp(`\\b${w}\\b`).test(lower)) return n;
  }
  return 1;
}

/**
 * Parse a natural-language billing command into itemized bill lines.
 * Handles comma/మరియు/and-separated items like "2 kg rice, 1 sunflower oil, 3 bath soaps".
 */
export function parseBill(raw: string, items: InventoryItem[]): BillResult {
  const text = raw.trim();
  if (!text) return { lines: [], total: 0, hasBlocked: false, unrecognized: [] };

  // Remove trailing question words like "motham entha?" / "మొత్తం ఎంత?"
  const cleaned = text.replace(/(?:motham|total|మొత్తం)\s*(?:entha|ఎంత|ఎంతా)?\??/gi, '').trim();

  // Split on commas, "and", "మరియు", "+"
  const segments = cleaned.split(/[,;]|(?:\band\b|\+|మరియు|మరి)/i).map((s) => s.trim()).filter(Boolean);

  const lines: BillLine[] = [];
  const unrecognized: string[] = [];

  for (const seg of segments) {
    const item = findItemByName(seg, items);
    if (!item) {
      unrecognized.push(seg);
      continue;
    }
    const qty = extractQty(seg);
    const eStatus = expiryStatus(item.expiry);
    const blocked = eStatus === 'expired' || item.stock <= 0;
    const blockReason = eStatus === 'expired' ? 'expired' as const : item.stock <= 0 ? 'out' as const : undefined;
    lines.push({
      item,
      qty,
      lineTotal: blocked ? 0 : qty * item.price,
      blocked,
      blockReason,
    });
  }

  const total = lines.reduce((s, l) => s + l.lineTotal, 0);
  const hasBlocked = lines.some((l) => l.blocked);

  return { lines, total, hasBlocked, unrecognized };
}

/**
 * Parse change / discount math commands.
 * Examples: "500 icharu, 345 bill ayithe chillara entha?"
 *           "500 paid, 345 bill, change?"
 *           "10% discount on 500"
 */
export interface ChangeResult {
  type: 'change' | 'discount' | 'none';
  paid?: number;
  bill?: number;
  change?: number;
  discountPct?: number;
  original?: number;
  afterDiscount?: number;
}

export function parseChangeMath(raw: string): ChangeResult {
  const text = raw.trim();
  if (!text) return { type: 'none' };
  const lower = text.toLowerCase();

  // discount: "10% discount on 500" / "500 meeda 10% discount"
  const discMatch = lower.match(/(\d+(?:\.\d+)?)\s*%\s*(?:discount|off|డిస్కౌంట్|ఆఫర్)/);
  if (discMatch) {
    const pct = parseFloat(discMatch[1]);
    const amtMatch = lower.match(/(?:on|meeda|మీద)\s*(\d+)/) || lower.match(/(\d{2,})/);
    if (amtMatch) {
      const original = parseInt(amtMatch[1], 10);
      const after = Math.round(original * (1 - pct / 100));
      return { type: 'discount', discountPct: pct, original, afterDiscount: after };
    }
  }

  // change: extract two numbers — paid and bill
  // patterns: "500 icharu, 345 bill" / "paid 500, bill 345" / "500 ఇచ్చారు 345 బిల్"
  const nums = text.match(/\d{2,}/g);
  if (nums && nums.length >= 2) {
    // figure out which is paid vs bill — "icharu/paid/ఇచ్చారు" comes before paid amount
    const paidMatch = lower.match(/(\d{2,})\s*(?:icharu|paid|ఇచ్చారు|ఇచ్చాను)/);
    const billMatch = lower.match(/(\d{2,})\s*(?:bill|ayithe|బిల్|అయితే)/);
    let paid: number;
    let bill: number;
    if (paidMatch && billMatch) {
      paid = parseInt(paidMatch[1], 10);
      bill = parseInt(billMatch[1], 10);
    } else {
      // fallback: first number = paid, second = bill
      paid = parseInt(nums[0], 10);
      bill = parseInt(nums[1], 10);
    }
    if (paid >= bill) {
      return { type: 'change', paid, bill, change: paid - bill };
    }
    // if bill > paid, maybe it's discount context — return as-is
    return { type: 'change', paid, bill, change: 0 };
  }

  return { type: 'none' };
}
