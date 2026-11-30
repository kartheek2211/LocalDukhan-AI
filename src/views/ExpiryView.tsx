import { useEffect, useRef, useState } from 'react';
import { Camera, ScanLine, Zap, CalendarClock, AlertTriangle, ClipboardList, Copy, Share2, Plus, Minus } from 'lucide-react';
import type { InventoryItem, Lang, ScannedPacket } from '@/types';
import { tr } from '@/lib/i18n';
import { daysUntilExpiry, expiryStatus } from '@/data/seed';
import { buildOrderList } from '@/lib/advisor';

interface Props {
  lang: Lang;
  items: InventoryItem[];
  packets: ScannedPacket[];
  addPacket: (itemName: string, expiry: string) => void;
}

export function ExpiryView({ lang, items, packets, addPacket }: Props) {
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState(false);
  const [selItem, setSelItem] = useState(items[0]?.name ?? '');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isTe = lang === 'te';
  const orderList = buildOrderList(items);
  const [copied, setCopied] = useState(false);
  const [orderQtys, setOrderQtys] = useState<Record<string, number>>({});

  const startCamera = async () => {
    setCamError(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      setCamError(true);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamActive(false);
  };

  useEffect(() => () => { stopCamera(); }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      const lower = detail.toLowerCase();
      const item = items.find((it) => lower.includes(it.name.toLowerCase()) || lower.includes(it.nameTe));
      if (!item) return;
      const daysMatch = lower.match(/(\d+)\s*day/);
      const expired = lower.includes('expire') || lower.includes('ఎక్స్');
      let date: string;
      if (expired) {
        const d = new Date(); d.setDate(d.getDate() - 1);
        date = d.toISOString().slice(0, 10);
      } else if (daysMatch) {
        const d = new Date(); d.setDate(d.getDate() + parseInt(daysMatch[1], 10));
        date = d.toISOString().slice(0, 10);
      } else {
        const d = new Date(); d.setDate(d.getDate() + 3);
        date = d.toISOString().slice(0, 10);
      }
      setSelItem(item.name);
      setExpDate(date);
      addPacket(item.name, date);
    };
    window.addEventListener('ssf-scan-sim', handler);
    return () => window.removeEventListener('ssf-scan-sim', handler);
  }, [items, addPacket]);

  const handleAdd = () => {
    if (selItem && expDate) addPacket(selItem, expDate);
  };

  const sortedPackets = [...packets].sort((a, b) => {
    const order = { expired: 0, nearing: 1, fresh: 2 };
    return order[a.status] - order[b.status];
  });

  const getQty = (id: string) => orderQtys[id] ?? 1;
  const adjustQty = (id: string, delta: number) => {
    setOrderQtys((q) => ({ ...q, [id]: Math.max(1, (q[id] ?? 1) + delta) }));
  };

  const copyOrder = () => {
    const lines = orderList.map((o) => `${o.name} — ${getQty(o.id) * o.qty} ${o.unit}`);
    const text = `${isTe ? 'రేపటి ఆర్డర్ లిస్ట్ — Smart Shop Friend' : "Tomorrow's Order List — Smart Shop Friend"}\n${lines.join('\n')}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const shareOrder = async () => {
    const lines = orderList.map((o) => `${o.name} — ${getQty(o.id) * o.qty} ${o.unit}`);
    const text = `${isTe ? 'రేపటి ఆర్డర్ లిస్ట్' : "Tomorrow's Order List"}\n${lines.join('\n')}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Smart Shop Friend Order', text }); } catch { /* noop */ }
    } else {
      copyOrder();
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Scan section */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <h3 className="mb-3 flex items-center gap-2 font-semibold text-stone-900">
          <ScanLine className="h-5 w-5 text-primary-700" /> {tr('scanPacket', lang)}
        </h3>

        {/* Camera preview */}
        {camActive && (
          <div className="relative mb-3 overflow-hidden rounded-xl bg-black ring-1 ring-stone-200">
            <video ref={videoRef} className="h-48 w-full object-cover" playsInline muted />
            <div className="absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-accent-400/80" />
            <div className="absolute inset-4 border-2 border-accent-400/50 rounded-lg" />
            <button
              onClick={stopCamera}
              className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-semibold text-white"
            >
              {tr('stopCamera', lang)}
            </button>
          </div>
        )}
        {camError && (
          <p className="mb-3 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700">{tr('cameraUnavailable', lang)}</p>
        )}

        <div className="flex gap-2">
          {!camActive ? (
            <button
              onClick={startCamera}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-700 py-3 text-sm font-semibold text-white transition hover:bg-primary-800 active:scale-95"
            >
              <Camera className="h-4 w-4" /> {tr('cameraScan', lang)}
            </button>
          ) : (
            <button
              onClick={() => { stopCamera(); handleAdd(); }}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent-600 py-3 text-sm font-semibold text-white transition hover:bg-accent-700 active:scale-95"
            >
              <Zap className="h-4 w-4" /> {tr('addPacket', lang)}
            </button>
          )}
          <button
            onClick={() => { setSelItem(items.find((i) => i.id === 'biscuits')?.name ?? items[0].name); const d = new Date(); d.setDate(d.getDate() + 3); setExpDate(d.toISOString().slice(0, 10)); addPacket(selItem, d.toISOString().slice(0, 10)); }}
            className="flex items-center justify-center gap-2 rounded-xl bg-stone-100 px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-200 active:scale-95"
          >
            <Zap className="h-4 w-4" /> {tr('quickScan', lang)}
          </button>
        </div>

        {/* Manual entry */}
        <div className="mt-3 flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
          <select
            value={selItem}
            onChange={(e) => setSelItem(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-400"
          >
            {items.map((it) => (
              <option key={it.id} value={it.name}>{isTe ? it.nameTe : it.name}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-400"
            />
            <button
              onClick={handleAdd}
              className="flex items-center gap-1 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-800 active:scale-95"
            >
              <Plus className="h-4 w-4" /> {tr('addPacket', lang)}
            </button>
          </div>
        </div>
      </div>

      {/* Expiry reminders */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <h3 className="mb-3 flex items-center gap-2 font-semibold text-stone-900">
          <CalendarClock className="h-5 w-5 text-warning-600" /> {tr('expiryReminders', lang)}
        </h3>
        {sortedPackets.length === 0 ? (
          <p className="text-sm text-stone-400">{tr('noPackets', lang)}</p>
        ) : (
          <div className="space-y-2">
            {sortedPackets.map((p) => {
              const days = daysUntilExpiry(p.expiry);
              const isExpired = p.status === 'expired';
              const isNearing = p.status === 'nearing';
              return (
                <div key={p.id} className={`flex items-center gap-3 rounded-xl p-3 ${
                  isExpired ? 'bg-error-50 ring-1 ring-error-200' : isNearing ? 'bg-warning-50 ring-1 ring-warning-200' : 'bg-stone-50'
                }`}>
                  {isExpired ? <AlertTriangle className="h-5 w-5 text-error-600" /> : <CalendarClock className={`h-5 w-5 ${isNearing ? 'text-warning-600' : 'text-stone-400'}`} />}
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-stone-900">{p.itemName}</p>
                    <p className="text-xs text-stone-500">{tr('expiryDate', lang)}: {p.expiry}</p>
                  </div>
                  <div className="text-right">
                    {isExpired ? (
                      <span className="rounded-full bg-error-600 px-2.5 py-1 text-xs font-bold text-white">{tr('expired', lang)}</span>
                    ) : days === 0 ? (
                      <span className="rounded-full bg-warning-500 px-2.5 py-1 text-xs font-bold text-white">{tr('todayExpires', lang)}</span>
                    ) : (
                      <span className={`text-sm font-bold ${isNearing ? 'text-warning-600' : 'text-stone-500'}`}>{days} {tr('daysLeft', lang)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {sortedPackets.some((p) => p.status === 'expired') && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-error-50 px-4 py-3 text-sm font-semibold text-error-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {isTe ? 'ఎక్స్‌పైర్ అయినవి — షెల్ఫ్ నుండి తీసివేయండి' : 'Expired items — Remove from Shelf'}
          </div>
        )}
      </div>

      {/* Order list */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-semibold text-stone-900">
            <ClipboardList className="h-5 w-5 text-accent-600" /> {tr('orderList', lang)}
          </h3>
          {orderList.length > 0 && (
            <div className="flex gap-1.5">
              <button onClick={copyOrder} className="flex items-center gap-1 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200 active:scale-95">
                <Copy className="h-3.5 w-3.5" /> {tr('copyShare', lang)}
              </button>
              <button onClick={shareOrder} className="flex items-center gap-1 rounded-lg bg-primary-100 px-3 py-1.5 text-xs font-semibold text-primary-700 transition hover:bg-primary-200 active:scale-95">
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
        {copied && <p className="mb-2 rounded-lg bg-accent-50 px-3 py-2 text-xs font-medium text-accent-700 animate-fade-in">{tr('copied', lang)}</p>}
        {orderList.length === 0 ? (
          <p className="text-sm text-stone-400">{tr('noOrders', lang)}</p>
        ) : (
          <div className="space-y-2">
            {orderList.map((o) => (
              <div key={o.id} className="flex items-center gap-3 rounded-xl border border-stone-100 p-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-stone-900">{isTe ? o.nameTe : o.name}</p>
                  <p className="text-xs text-stone-400">{o.qty} {o.unit} {isTe ? 'సూచించబడింది' : 'suggested'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => adjustQty(o.id, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-600 transition hover:bg-stone-200 active:scale-90"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[2.5rem] text-center text-sm font-bold text-accent-700">{getQty(o.id) * o.qty}</span>
                  <span className="text-xs text-stone-400">{o.unit}</span>
                  <button
                    onClick={() => adjustQty(o.id, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-100 text-accent-700 transition hover:bg-accent-200 active:scale-90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
