import { useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, HandCoins, MapPin, Package, CalendarClock, AlertTriangle } from 'lucide-react';
import type { InventoryItem, Lang, LogEntry, ParseResult } from '@/types';
import { tr } from '@/lib/i18n';
import { MicButton } from '@/components/MicButton';
import { useSpeech } from '@/hooks/useSpeech';
import { daysUntilExpiry, expiryStatus } from '@/data/seed';

interface Props {
  lang: Lang;
  items: InventoryItem[];
  log: LogEntry[];
  onCommand: (raw: string) => ParseResult;
}

export function OwnerView({ lang, items, log, onCommand }: Props) {
  const [text, setText] = useState('');
  const speech = useSpeech(lang);
  const isTe = lang === 'te';

  const submit = (raw: string) => {
    const r = onCommand(raw);
    if (r.ok) speech.speak(isTe ? r.messageTe : r.message);
    setText('');
  };

  const handleMic = () => {
    if (speech.listening) { speech.stop(); return; }
    speech.start((t) => submit(t), () => {});
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Voice + command bar */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <div className="flex flex-col items-center gap-4">
          <MicButton
            listening={speech.listening}
            onClick={handleMic}
            disabled={!speech.supported}
            label={isTe ? 'ట్యాప్ చేసి మాట్లాడండి' : 'Tap & speak'}
          />
          {!speech.supported && (
            <p className="text-xs text-stone-400">{tr('micDenied', lang)}</p>
          )}
          <form
            className="flex w-full items-center gap-2"
            onSubmit={(e) => { e.preventDefault(); if (text.trim()) submit(text.trim()); }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isTe ? 'లేదా టైప్ చేయండి… (ఉదా: 20 oil వచ్చాయి / రమేష్ కి 200 అప్పు)' : 'Or type… (e.g. 5 oil sold / Ramesh ki 200 udhaar)'}
              className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100"
            />
            <button type="submit" className="rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-800 active:scale-95">
              {tr('send', lang)}
            </button>
          </form>
        </div>
      </div>

      {/* Inventory */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-semibold text-stone-900">
            <Package className="h-5 w-5 text-primary-700" /> {tr('inventory', lang)}
          </h3>
          <span className="text-xs text-stone-400">{items.length} {isTe ? 'అంశాలు' : 'items'}</span>
        </div>
        <div className="space-y-2">
          {items.map((it) => {
            const low = it.stock <= it.reorderLevel;
            const out = it.stock === 0;
            const eStatus = expiryStatus(it.expiry);
            const eDays = daysUntilExpiry(it.expiry);
            return (
              <div key={it.id} className="flex items-center gap-3 rounded-xl border border-stone-100 p-3 transition hover:bg-stone-50">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-stone-900">{isTe ? it.nameTe : it.name}</span>
                    {out && <Badge className="bg-error-100 text-error-700">{tr('outOfStock', lang)}</Badge>}
                    {!out && low && <Badge className="bg-warning-100 text-warning-700">{tr('lowStock', lang)}</Badge>}
                    {eStatus === 'expired' && <Badge className="bg-error-600 text-white"><AlertTriangle className="mr-0.5 inline h-2.5 w-2.5" />{tr('expired', lang)}</Badge>}
                    {eStatus === 'nearing' && <Badge className="bg-warning-100 text-warning-700"><CalendarClock className="mr-0.5 inline h-2.5 w-2.5" />{eDays}d</Badge>}
                  </div>
                  <div className="mt-0.5 flex items-center gap-3 text-xs text-stone-500">
                    <span>₹{it.price}/{it.unit}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> <span className="inline-flex items-center gap-1 rounded bg-primary-100 px-1.5 py-0.5 font-medium text-primary-700">{tr('row', lang)} {it.row}, {tr('rack', lang)} {it.rack}</span></span>
                    {it.expiry && <span className="flex items-center gap-1"><CalendarClock className="h-3 w-3" />{it.expiry}</span>}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${out ? 'text-error-500' : low ? 'text-warning-600' : 'text-stone-900'}`}>{it.stock}</div>
                  <div className="text-[10px] uppercase tracking-wide text-stone-400">{it.unit}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent activity */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <h3 className="mb-3 font-semibold text-stone-900">{tr('recent', lang)}</h3>
        {log.filter((l) => l.raw !== 'seed').length === 0 ? (
          <p className="text-sm text-stone-400">{tr('noActivity', lang)}</p>
        ) : (
          <div className="space-y-2">
            {log.filter((l) => l.raw !== 'seed').slice(0, 8).map((l) => (
              <div key={l.id} className="flex items-center gap-3 text-sm">
                {l.action === 'IN' && <ArrowDownCircle className="h-4 w-4 text-accent-600" />}
                {l.action === 'OUT' && <ArrowUpCircle className="h-4 w-4 text-primary-600" />}
                {l.action === 'CREDIT' && <HandCoins className="h-4 w-4 text-warning-600" />}
                <span className="flex-1 text-stone-700">
                  {l.action === 'IN' ? `+${l.qty}` : l.action === 'OUT' ? `−${l.qty}` : '₹'} {l.itemName}
                </span>
                <span className="text-xs text-stone-400">
                  {new Date(l.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Badge({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${className}`}>{children}</span>;
}
