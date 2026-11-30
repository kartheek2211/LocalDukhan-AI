import type { CreditEntry, InventoryItem, LogEntry, Lang } from '@/types';
import { daysUntilExpiry, expiryStatus } from '@/data/seed';

export interface AdvisorInsight {
  id: string;
  title: string;
  titleTe: string;
  body: string;
  bodyTe: string;
  tone: 'good' | 'warn' | 'action';
}

function salesByItem(log: LogEntry[]): Record<string, { qty: number }> {
  const map: Record<string, { qty: number }> = {};
  for (const l of log) {
    if (l.action !== 'OUT') continue;
    if (!map[l.itemName]) map[l.itemName] = { qty: 0 };
    map[l.itemName].qty += l.qty;
  }
  return map;
}

function priceOf(items: InventoryItem[], name: string): number {
  return items.find((i) => i.name.toLowerCase() === name.toLowerCase())?.price ?? 0;
}

export function todaysReview(items: InventoryItem[], log: LogEntry[], lang: Lang): AdvisorInsight[] {
  void lang;
  const insights: AdvisorInsight[] = [];
  const todayStart = new Date().setHours(0, 0, 0, 0);

  const lowStock = items.filter((i) => i.stock <= i.reorderLevel).sort((a, b) => a.stock - b.stock);
  if (lowStock.length > 0) {
    insights.push({
      id: 'restock',
      title: 'Restock tomorrow morning',
      titleTe: 'రేపు ఉదయం తిరిగి నింపండి',
      body: `Low on ${lowStock.map((i) => `${i.name} (${i.stock} ${i.unit})`).join(', ')}. Order these first thing tomorrow — they are your fast movers.`,
      bodyTe: `${lowStock.map((i) => `${i.nameTe} (${i.stock} ${i.unit})`).join(', ')} తగ్గాయి. రేపు ఉదయం ముందుగా ఇవి తెప్పించండి.`,
      tone: 'action',
    });
  } else {
    insights.push({
      id: 'healthy',
      title: 'Stock looks healthy',
      titleTe: 'స్టాక్ బాగుంది',
      body: 'Every item is above its reorder level. No urgent restock needed tomorrow.',
      bodyTe: 'అన్ని అంశాలు రీఆర్డర్ లెవల్ కంటే ఎక్కువ. రేపు అత్యవసర రీస్టాక్ లేదు.',
      tone: 'good',
    });
  }

  // expiry alert
  const expiringSoon = items.filter((i) => expiryStatus(i.expiry) === 'nearing');
  const expired = items.filter((i) => expiryStatus(i.expiry) === 'expired');
  if (expired.length > 0 || expiringSoon.length > 0) {
    const parts: string[] = [];
    if (expired.length > 0) parts.push(`${expired.map((i) => i.name).join(', ')} already expired`);
    if (expiringSoon.length > 0) parts.push(`${expiringSoon.map((i) => `${i.name} (${daysUntilExpiry(i.expiry)}d)`).join(', ')} expiring soon`);
    insights.push({
      id: 'expiry',
      title: 'Expiry alert — check shelves',
      titleTe: 'గడువు హెచ్చరిక — షెల్ఫ్ చెక్ చేయండి',
      body: `${parts.join('; ')}. Remove expired packets immediately and sell near-expiry items first.`,
      bodyTe: `${parts.join('; ')}. ఎక్స్‌పైర్ అయిన ప్యాకెట్లు తక్షణం తీయండి, గడువు దగ్గరలో ఉన్నవి ముందు అమ్మండి.`,
      tone: 'warn',
    });
  }

  const todayLog = log.filter((l) => l.ts >= todayStart && l.action === 'OUT');
  const soldToday = todayLog.reduce((s, l) => s + l.qty, 0);
  const revenueToday = todayLog.reduce((s, l) => s + l.qty * priceOf(items, l.itemName), 0);
  insights.push({
    id: 'today',
    title: "Today's sales snapshot",
    titleTe: 'నేటి అమ్మకాలు',
    body: `${soldToday} units sold today for ₹${revenueToday}. ${todayLog.length} transactions.`,
    bodyTe: `ఈ రోజు ${soldToday} యూనిట్లు అమ్మాయి — ₹${revenueToday}. ${todayLog.length} లావాదేవీలు.`,
    tone: 'good',
  });

  return insights;
}

export function weeklyTrends(items: InventoryItem[], log: LogEntry[], lang: Lang): AdvisorInsight[] {
  void lang;
  const insights: AdvisorInsight[] = [];
  const sales = salesByItem(log);
  const ranked = Object.entries(sales).sort((a, b) => b[1].qty - a[1].qty);
  const top = ranked.slice(0, 3);
  if (top.length > 0) {
    insights.push({
      id: 'top',
      title: 'Top selling items',
      titleTe: 'ఎక్కువ అమ్ముడైన అంశాలు',
      body: top.map(([n, d]) => `${n}: ${d.qty} units`).join(' • '),
      bodyTe: top.map(([n, d]) => `${n}: ${d.qty} యూనిట్లు`).join(' • '),
      tone: 'good',
    });
  }

  const peak = [...items].sort((a, b) => b.velocity - a.velocity)[0];
  if (peak) {
    insights.push({
      id: 'peak',
      title: 'Peak demand',
      titleTe: 'పీక్ డిమాండ్',
      body: `${peak.name} moves ~${peak.velocity} ${peak.unit}s/day — keep it always stocked and near the counter.`,
      bodyTe: `${peak.nameTe} రోజుకు ~${peak.velocity} ${peak.unit}s అమ్ముతుంది — ఎప్పటికప్పుడు స్టాక్ ఉంచండి.`,
      tone: 'good',
    });
  }

  const slow = items.filter((i) => i.lastSoldDays >= 3 && i.stock > 0).sort((a, b) => b.lastSoldDays - a.lastSoldDays);
  if (slow.length > 0) {
    insights.push({
      id: 'slow',
      title: 'Slow moving stock — bundle idea',
      titleTe: 'నెమ్మది స్టాక్ — బండిల్ ఐడియా',
      body: `${slow[0].name} hasn't sold in ${slow[0].lastSoldDays} days with ${slow[0].stock} in stock. Try a combo: ${slow[0].name} + a fast mover at 10% off to clear it.`,
      bodyTe: `${slow[0].nameTe} ${slow[0].lastSoldDays} రోజులు అమ్మలేదు, ${slow[0].stock} ఉన్నాయి. ఫాస్ట్ మూవర్‌తో కాంబో 10% తగ్గింపు ఇవ్వండి.`,
      tone: 'warn',
    });
  }

  return insights;
}

export function cashSalesToday(log: LogEntry[], items: InventoryItem[]): number {
  const todayStart = new Date().setHours(0, 0, 0, 0);
  return log
    .filter((l) => l.ts >= todayStart && l.action === 'OUT')
    .reduce((s, l) => s + l.qty * priceOf(items, l.itemName), 0);
}

export function totalUdhaar(credits: CreditEntry[]): number {
  return credits.filter((c) => !c.settled).reduce((s, c) => s + c.amount, 0);
}

export function localAnswer(question: string, items: InventoryItem[], log: LogEntry[], credits: CreditEntry[], lang: Lang): string {
  const q = question.toLowerCase();
  const sales = salesByItem(log);
  const lowStock = items.filter((i) => i.stock <= i.reorderLevel);
  const top = Object.entries(sales).sort((a, b) => b[1].qty - a[1].qty)[0];
  const slow = items.filter((i) => i.lastSoldDays >= 3).sort((a, b) => b.lastSoldDays - a.lastSoldDays)[0];
  const revenue = log.filter((l) => l.action === 'OUT').reduce((s, l) => s + l.qty * priceOf(items, l.itemName), 0);
  const udhaar = totalUdhaar(credits);
  const expired = items.filter((i) => expiryStatus(i.expiry) === 'expired');
  const isTe = lang === 'te';

  // udhaar / credit question
  if (/(udhaar|udhar|credit|అరువు|అప్పు|aruvu|appu|khata|ఖాతా|settle|paid)/.test(q)) {
    const unsettled = credits.filter((c) => !c.settled);
    if (unsettled.length === 0) {
      return isTe ? 'అరువు బాకీ ఏమీ లేదు. అంతా క్లియర్!' : 'No udhaar outstanding. Everything is settled!';
    }
    return isTe
      ? `మీకు ₹${udhaar} అరువు బాకీ ఉంది — ${unsettled.length} మంది వద్ద. ${unsettled[0].person} వద్ద ₹${unsettled[0].amount}. వీలైనప్పుడు వసూల్ చేయండి, లేదా SMS చేయండి.`
      : `You have ₹${udhaar} udhaar outstanding across ${unsettled.length} people. ${unsettled[0].person} owes ₹${unsettled[0].amount}. Collect when possible or send a reminder.`;
  }

  // expiry question
  if (/(expir|గడువు|expire|packet|ప్యాకెట్|scan|shelf|షెల్ఫ్)/.test(q)) {
    if (expired.length > 0) {
      return isTe
        ? `${expired.map((i) => i.nameTe).join(', ')} ఎక్స్‌పైర్ అయింది! వెంటనే షెల్ఫ్ నుండి తీయండి. కస్టమర్‌కి అమ్మకండి.`
        : `${expired.map((i) => i.name).join(', ')} haexpired! Remove them from the shelf right now. Never sell expired goods to customers.`;
    }
    const soon = items.filter((i) => expiryStatus(i.expiry) === 'nearing');
    if (soon.length > 0) {
      return isTe
        ? `${soon.map((i) => `${i.nameTe} (${daysUntilExpiry(i.expiry)} రోజులు)`).join(', ')} త్వరలో గడువు ముగుస్తున్నాయి. ఇవి ముందు అమ్మండి లేదా ఆఫర్ ఇవ్వండి.`
        : `${soon.map((i) => `${i.name} (${daysUntilExpiry(i.expiry)}d)`).join(', ')} expire soon. Sell these first or run a small offer.`;
    }
    return isTe ? 'గడువు సమస్య లేదు. అన్నీ ఫ్రెష్!' : 'No expiry issues. Everything is fresh!';
  }

  // restock question
  if (/(restock|teppin|తెప్పించ|రేపు|tomorrow|reppu|order|ఆర్డర్)/.test(q)) {
    if (lowStock.length === 0) {
      return isTe
        ? 'అంతా బాగుంది! రేపు అత్యవసరంగా ఏమీ తెప్పించాల్సిన అవసరం లేదు. Milk, Bread, Curd మాత్రం రోజూ తిరిగి నింపుకోవడం మంచిది.'
        : 'You are in good shape! Nothing urgent to restock tomorrow. Just keep Milk, Bread, and Curd topped up daily since they are your fastest movers.';
    }
    const list = lowStock.map((i) => isTe ? `${i.nameTe} (${i.stock} ${i.unit})` : `${i.name} (${i.stock} ${i.unit})`).join(', ');
    return isTe
      ? `రేపు ఉదయం ఇవి తెప్పించండి: ${list}. ఇవి త్వరగా అమ్ముడయ్యేవి కాబట్టి రిస్క్ తీసేయకండి.`
      : `Tomorrow morning, bring these in first: ${list}. They sell fast, so don't risk a stockout.`;
  }

  // profit question
  if (/(profit|లాభం|penchali|పెంచ|earn|money|డబ్బు|income)/.test(q)) {
    const advice = slow
      ? (isTe
        ? `${slow.nameTe} ${slow.lastSoldDays} రోజులుగా అమ్మడం లేదు. దీన్ని ఫాస్ట్ అంశంతో కలిపి 10% ఆఫర్ ఇవ్వండి — స్టాక్ క్లియర్ అవుతుంది, లాభం పెరుగుతుంది.`
        : `${slow.name} hasn't sold in ${slow.lastSoldDays} days. Bundle it with a fast mover at 10% off — it clears dead stock and lifts profit.`)
      : (isTe ? 'నెమ్మది స్టాక్ లేదు, బాగుంది! టాప్ అమ్మకాల దగ్గర కొద్ది ధర పెంచి లాభం పెంచండి.' : 'No dead stock — nice. Try a small price bump on your top sellers to lift margin.');
    return isTe
      ? `ఈ వారం మీ అమ్మకాలు ₹${revenue} దాటాయి. అరువు బాకీ ₹${udhaar}. ${advice} పీక్ సమయాల్లో (ఉదయం 8-10, సాయంత్రం 6-8) స్టాక్ పూర్తిగా ఉంచుకోవడం మర్చిపోకండి.`
      : `This week your sales crossed ₹${revenue}. Udhaar outstanding is ₹${udhaar}. ${advice} Also keep stock full during peak hours (8-10am, 6-8pm) — that's when most sales happen.`;
  }

  // top selling
  if (/(top|best|fast|ఎక్కువ|amma|అమ్మ)/.test(q)) {
    if (!top) return isTe ? 'ఇంకా అమ్మకాల డేటా లేదు.' : 'No sales data yet.';
    return isTe
      ? `ఎక్కువ అమ్ముడైన అంశం: ${top[0]} — ${top[1].qty} యూనిట్లు. దీన్ని ఎప్పటికప్పుడు స్టాక్‌లో ఉంచండి.`
      : `Your top seller is ${top[0]} with ${top[1].qty} units sold. Never let it go out of stock — it brings footfall.`;
  }

  // slow / dead stock
  if (/(slow|dead|నెమ్మది|bundle|discount|ఆఫర్|combo)/.test(q)) {
    if (!slow) return isTe ? 'నెమ్మది స్టాక్ లేదు, అంతా బాగా అమ్ముతోంది!' : 'No slow stock — everything is moving well!';
    return isTe
      ? `${slow.nameTe} ${slow.lastSoldDays} రోజులుగా ఆగిపోయింది. ఫాస్ట్ అంశంతో కలిపి "1+1" లేదా 10% ఆఫర్ ఇవ్వండి. షెల్ఫ్ ఖాళీ అవుతుంది, కొత్త స్టాక్ పెట్టవచ్చు.`
      : `${slow.name} has been sitting ${slow.lastSoldDays} days. Run a "1+1" or 10% off combo with a fast mover. It frees shelf space for better stock.`;
  }

  // generic fallback
  return isTe
    ? `మీ షాప్ బాగా నడుస్తోంది. ఈ వారం అమ్మకాలు ₹${revenue}. అరువు బాకీ ₹${udhaar}. ${lowStock.length > 0 ? `${lowStock.length} అంశాలు తక్కువ స్టాక్‌లో ఉన్నాయి.` : 'స్టాక్ అంతా బాగుంది.'} నేను మీ ఫ్రెండ్ — రేపు ఏం తెప్పించాలో లేదా అరువు ఎలా వసూల్ చేయాలో అడగండి!`
    : `Your shop is doing well. This week's sales are ₹${revenue}. Udhaar outstanding is ₹${udhaar}. ${lowStock.length > 0 ? `${lowStock.length} items are low on stock.` : 'Stock levels are healthy.'} I'm your friend — ask me what to restock tomorrow or how to collect udhaar!`;
}

export async function askOpenAI(question: string, context: string): Promise<string | null> {
  const key = import.meta.env.VITE_OPENAI_API_KEY;
  if (!key || key === 'your_api_key_here') return null;
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: `You are a warm, practical business advisor for a small Indian grocery shop. Reply concisely in the user's language (Telugu or English). Use this shop data to ground answers:\n${context}` },
          { role: 'user', content: question },
        ],
        temperature: 0.6,
        max_tokens: 300,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

export function buildContext(items: InventoryItem[], log: LogEntry[], credits: CreditEntry[]): string {
  const sales = salesByItem(log);
  const lines = items.map((i) =>
    `${i.name} (${i.nameTe}): stock ${i.stock} ${i.unit}, price ₹${i.price}, reorder ${i.reorderLevel}, row ${i.row} rack ${i.rack}, velocity ${i.velocity}/day, last sold ${i.lastSoldDays}d ago, expiry ${i.expiry ?? 'n/a'}, sold total ${sales[i.name]?.qty ?? 0}`
  );
  const udhaar = credits.filter((c) => !c.settled).map((c) => `${c.person}: ₹${c.amount} (${c.item ?? 'general'})`).join('; ');
  return lines.join('\n') + `\nUdhaar outstanding: ${udhaar || 'none'}`;
}

// Build the wholesale/supplier order list
export function buildOrderList(items: InventoryItem[]): { id: string; name: string; nameTe: string; qty: number; unit: string }[] {
  return items
    .filter((i) => i.stock <= i.reorderLevel)
    .sort((a, b) => a.stock / a.reorderLevel - b.stock / b.reorderLevel)
    .map((i) => ({
      id: i.id,
      name: i.name,
      nameTe: i.nameTe,
      qty: Math.max(i.reorderLevel * 3 - i.stock, i.reorderLevel),
      unit: i.unit,
    }));
}
