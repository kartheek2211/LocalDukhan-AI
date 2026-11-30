import type { Action, InventoryItem, ParseResult, ShopStatus } from '@/types';
import { ITEM_KEYWORDS, SEED_ITEMS } from '@/data/seed';

const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30,
  fifty: 50, hundred: 100, twohundred: 200,
  'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6,
  'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10, 'పధ్నెన్న': 15, 'ఇరవై': 20,
};

const OUT_WORDS = ['sold', 'sell', 'sale', 'ammudu', 'ammesa', 'ammipoya', 'అమ్ము', 'అమ్మాడు', 'అమ్మి', 'అయిపోయి', 'గిచాయి', 'పోయిన'];
const IN_WORDS = ['added', 'add', 'received', 'came', 'vachayi', 'vachesayi', 'techhayi', 'stock in', 'restock', 'వచ్చాయి', 'వచ్చింది', 'తెచ్చాను', 'తెచ్చాయి', 'కలపండి', 'జోడించు'];
const CREDIT_WORDS = ['credit', 'udhaar', 'udhar', 'appu', 'aruvu', 'karza', 'అప్పు', 'అరువు', 'ఆపు', 'కడగండ్ల'];
const STATUS_WORDS = ['close', 'closed', 'closing', 'open', 'shop status', 'మూసి', 'మూస్తు', 'తెరిచి', 'తెరువు', 'షాప్ స్టేటస్', 'chesthunnam', 'చేస్తున్నాం'];

function extractTime(text: string): string | undefined {
  const m = text.match(/(\d{1,2})\s*(?:am|pm|AM|PM)/i);
  if (m) {
    let h = parseInt(m[1], 10);
    const isPM = /pm/i.test(text);
    if (isPM && h < 12) h += 12;
    if (!isPM && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:00`;
  }
  const m2 = text.match(/(\d{1,2})\s*:\s*(\d{2})/);
  if (m2) return `${m2[1].padStart(2, '0')}:${m2[2]}`;
  const telM = text.match(/సాయంత్రం\s*(\d{1,2})/i) || text.match(/(\d{1,2})\s*సాయంత్రం/i);
  if (telM) {
    let h = parseInt(telM[1], 10);
    if (h < 12) h += 12;
    return `${String(h).padStart(2, '0')}:00`;
  }
  return undefined;
}

function extractAmount(text: string): number | undefined {
  const m = text.match(/(?:₹|rs\.?|rupees|rupee|రూపాయలు|రూ)\s*(\d+)/i) || text.match(/\b(\d{2,6})\s*(?:rupees|rs|రూపాయలు|రూ)?/i);
  if (m) return parseInt(m[1], 10);
  return undefined;
}

function extractQty(text: string): number {
  const m = text.match(/\b(\d+)\b/);
  if (m) return Math.max(1, parseInt(m[1], 10));
  const lower = text.toLowerCase();
  for (const [w, n] of Object.entries(NUM_WORDS)) {
    if (new RegExp(`\\b${w}\\b`).test(lower)) return n;
  }
  return 1;
}

function extractLocation(text: string): { row?: number; rack?: number } {
  const res: { row?: number; rack?: number } = {};
  const rowM = text.match(/row\s*(\d+)/i) || text.match(/(?:రో|లైన్)\s*(\d+)/);
  const rackM = text.match(/rack\s*(\d+)/i) || text.match(/(?:ర్యాక్)\s*(\d+)/);
  if (rowM) res.row = parseInt(rowM[1], 10);
  if (rackM) res.rack = parseInt(rackM[1], 10);
  return res;
}

function findItem(text: string): InventoryItem | undefined {
  const lower = text.toLowerCase();
  for (const { id, words } of ITEM_KEYWORDS) {
    for (const w of words) {
      if (lower.includes(w.toLowerCase())) {
        return SEED_ITEMS.find((i) => i.id === id);
      }
    }
  }
  return undefined;
}

function detectAction(text: string): Action {
  const lower = text.toLowerCase();
  if (STATUS_WORDS.some((w) => lower.includes(w.toLowerCase()))) return 'STATUS';
  if (CREDIT_WORDS.some((w) => lower.includes(w))) return 'CREDIT';
  if (OUT_WORDS.some((w) => lower.includes(w))) return 'OUT';
  if (IN_WORDS.some((w) => lower.includes(w))) return 'IN';
  return 'IN';
}

// Extract person name from credit commands like "Ramesh ki 200 rupees"
function extractPerson(text: string): string | undefined {
  // patterns: "X ki/ku/ko/కి ...", "to X", "X కి"
  const m1 = text.match(/(?:^|\s)([A-Z][a-z]+)\s*(?:ki|ku|ko|కి|కు)/);
  const m2 = text.match(/(?:to|కి)\s+([A-Z][a-z]+)/);
  if (m1) return m1[1];
  if (m2) return m2[1];
  // fallback: first capitalized word
  const m3 = text.match(/\b([A-Z][a-z]{2,})\b/);
  return m3 ? m3[1] : undefined;
}

export function parseCommand(raw: string): ParseResult {
  const text = raw.trim();
  if (!text) {
    return fail('Empty command', 'ఖాళీ కమాండ్');
  }
  const action = detectAction(text);

  // Shop status handling
  if (action === 'STATUS') {
    const lower = text.toLowerCase();
    const time = extractTime(text);
    let status: ShopStatus = 'open';
    let note = '';
    if (/\b(closed|close today|మూసి|మూసా|closed today|shop closed)\b/i.test(text) && !lower.includes('closing') && !lower.includes('chesthunnam') && !lower.includes('చేస్తున్నాం')) {
      status = 'closed';
    } else if (/(closing early|close early|ముందస్తు|chesthunnam|చేస్తున్నాం|close at|closing at|మూస్తు)/i.test(text)) {
      status = 'closing_early';
    }
    // Extract note after "note:" or generic trailing text
    const noteM = text.match(/note\s*[:\-]\s*(.+)/i);
    if (noteM) note = noteM[1].trim();

    const statusLabel = status === 'open' ? 'Open' : status === 'closing_early' ? 'Closing Early' : 'Closed Today';
    const statusLabelTe = status === 'open' ? 'తెరిచాం' : status === 'closing_early' ? 'ముందస్తు మూస్తున్నాం' : 'ఈ రోజు మూసివేసాం';
    const timePart = time ? ` at ${time}` : '';
    const timePartTe = time ? ` ${time} కి` : '';
    return {
      ok: true,
      action: 'STATUS',
      itemName: '',
      qty: 0,
      status,
      statusTime: time,
      statusNote: note,
      message: `Shop status updated: ${statusLabel}${timePart}.`,
      messageTe: `షాప్ స్టేటస్ అప్డేట్: ${statusLabelTe}${timePartTe}.`,
    };
  }

  // Credit / Udhaar handling
  if (action === 'CREDIT') {
    const person = extractPerson(text) ?? 'Customer';
    const amount = extractAmount(text) ?? 0;
    const item = findItem(text);
    if (amount <= 0) {
      return fail(`Couldn't read the amount. Try: "Ramesh ki 200 rupees udhaar"`, 'మొత్తం గుర్తించలేకపోయాను. ఉదా: "రమేష్ కి 200 రూపాయలు అప్పు"');
    }
    return {
      ok: true,
      action: 'CREDIT',
      itemName: item?.name ?? 'General',
      qty: 0,
      person,
      amount,
      message: `Udhaar ₹${amount} recorded for ${person}${item ? ` (${item.name})` : ''}.`,
      messageTe: `${person} కి ₹${amount} అరువు నమోదు చేశాను${item ? ` (${item.nameTe})` : ''}.`,
    };
  }

  const item = findItem(text);
  const qty = extractQty(text);
  const loc = extractLocation(text);

  if (!item) {
    return fail(`Couldn't recognise the item. Try: "20 sunflower oil vachayi"`, 'అంశం గుర్తించలేకపోయాను. ఉదా: "20 sunflower oil వచ్చాయి"');
  }

  const loc2 = {
    row: loc.row ?? item.row,
    rack: loc.rack ?? item.rack,
  };

  if (action === 'OUT' && qty > item.stock) {
    return fail(`Only ${item.stock} ${item.unit}${item.stock !== 1 ? 's' : ''} of ${item.name} in stock.`, `${item.nameTe} కేవలం ${item.stock} ${item.unit} ఉన్నాయి.`);
  }

  const verb = action === 'IN' ? 'Added' : 'Sold';
  const verbTe = action === 'IN' ? 'జోడించాను' : 'అమ్మాను';
  return {
    ok: true,
    action,
    itemName: item.name,
    qty,
    row: loc2.row,
    rack: loc2.rack,
    unit: item.unit,
    message: `${verb} ${qty} ${item.unit}${qty > 1 ? 's' : ''} of ${item.name} — Row ${loc2.row}, Rack ${loc2.rack}.`,
    messageTe: `${item.nameTe} ${qty} ${item.unit}${qty > 1 ? 's' : ''} ${verbTe} — లైన్ ${loc2.row}, ర్యాక్ ${loc2.rack}.`,
  };
}

function fail(en: string, te: string): ParseResult {
  return { ok: false, action: 'IN', itemName: '', qty: 0, message: en, messageTe: te };
}
