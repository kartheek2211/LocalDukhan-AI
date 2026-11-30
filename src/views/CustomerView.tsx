import { useEffect, useMemo, useState } from 'react';
import { MapPin, Search, Volume2, ListChecks, X, Footprints, AlertTriangle } from 'lucide-react';
import type { InventoryItem, Lang } from '@/types';
import { tr } from '@/lib/i18n';
import { StoreMap } from '@/components/StoreMap';
import { MicButton } from '@/components/MicButton';
import { useSpeech } from '@/hooks/useSpeech';
import { expiryStatus } from '@/data/seed';

interface Props {
  lang: Lang;
  items: InventoryItem[];
}

export function CustomerView({ lang, items }: Props) {
  const [query, setQuery] = useState('');
  const [listMode, setListMode] = useState(false);
  const [results, setResults] = useState<InventoryItem[]>([]);
  const [notFound, setNotFound] = useState<string[]>([]);
  const [searched, setSearched] = useState(false);
  const [qrMode, setQrMode] = useState(false);
  const speech = useSpeech(lang);
  const isTe = lang === 'te';

  const findItems = (q: string): { found: InventoryItem[]; missing: string[] } => {
    const terms = q.split(/[,،;]/).map((t) => t.trim()).filter(Boolean);
    const found: InventoryItem[] = [];
    const missing: string[] = [];
    for (const term of terms) {
      const lower = term.toLowerCase();
      const item = items.find((it) =>
        it.name.toLowerCase().includes(lower) ||
        it.nameTe.includes(term) ||
        lower.includes(it.name.toLowerCase()) ||
        term.includes(it.nameTe)
      );
      if (item) found.push(item);
      else missing.push(term);
    }
    return { found, missing };
  };

  const doSearch = (q: string) => {
    const lower = q.toLowerCase().trim();
    if (!lower) return;
    const isMulti = /[,،;]/.test(q);
    if (isMulti || listMode) {
      const { found, missing } = findItems(q);
      setResults(found);
      setNotFound(missing);
      setSearched(true);
      if (found.length > 0) {
        const names = found.map((f) => isTe ? f.nameTe : f.name).join(', ');
        speech.speak(isTe ? `${names} — షాప్ లో ఉన్నాయి` : `${names} available in store`);
      }
    } else {
      const { found, missing } = findItems(q);
      setResults(found);
      setNotFound(missing);
      setSearched(true);
      if (found[0]) {
        const f = found[0];
        speech.speak(isTe
          ? `${f.nameTe} ${tr('row', lang)} ${f.row}, ${tr('rack', lang)} ${f.rack} లో ఉంది. ధర ₹${f.price}.`
          : `${f.name} at Row ${f.row}, Rack ${f.rack}. Price ₹${f.price}.`);
      }
    }
  };

  const handleMic = () => {
    if (speech.listening) { speech.stop(); return; }
    speech.start((t) => { setQuery(t); doSearch(t); }, () => {});
  };

  const walkingOrder = useMemo(() => {
    return [...results].sort((a, b) => a.row - b.row || a.rack - b.rack);
  }, [results]);

  const highlights = useMemo(() =>
    walkingOrder.map((it, i) => ({ row: it.row, rack: it.rack, step: i + 1 })),
  [walkingOrder]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setQuery(detail);
      setListMode(/[,،;]/.test(detail));
      doSearch(detail);
    };
    window.addEventListener('ssf-search', handler);
    return () => window.removeEventListener('ssf-search', handler);
  }, [items, lang]);

  const suggestions = useMemo(() => items.slice(0, 6), [items]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold text-stone-900">
            <Search className="h-5 w-5 text-primary-700" /> {tr('customerGuide', lang)}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setListMode((v) => !v)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                listMode ? 'bg-primary-700 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" /> {tr('shoppingList', lang)}
            </button>
            <button
              onClick={() => setQrMode((v) => !v)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                qrMode ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {tr('qrView', lang)}
            </button>
          </div>
        </div>

        {qrMode && (
          <div className="mt-3 mb-2 flex justify-center">
            <div className="grid grid-cols-8 gap-0.5 rounded-xl bg-white p-3 ring-1 ring-stone-200">
              {Array.from({ length: 64 }).map((_, i) => (
                <div key={i} className={`h-3 w-3 ${(i * 7) % 3 === 0 ? 'bg-stone-900' : 'bg-white'}`} />
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-col items-center gap-4">
          {!qrMode && (
            <MicButton
              listening={speech.listening}
              onClick={handleMic}
              disabled={!speech.supported}
              label={isTe ? 'అంశం చెప్పండి' : 'Speak item name'}
            />
          )}
          <form
            className="flex w-full items-center gap-2"
            onSubmit={(e) => { e.preventDefault(); doSearch(query); }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={listMode
                  ? (isTe ? 'అంశాలు కామాతో… (ఉదా: బియ్యం, నూనె, సబ్బు)' : 'Items separated by commas… (e.g. Rice, Oil, Soap)')
                  : (isTe ? 'అంశం వెతకండి… (ఉదా: కొబ్బరి నూనె)' : 'Search item… (e.g. Coconut Oil)')}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <button type="submit" className="rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-800 active:scale-95">
              {listMode ? <ListChecks className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>
          </form>

          {!searched && (
            <div className="flex w-full flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setQuery(isTe ? s.nameTe : s.name); doSearch(isTe ? s.nameTe : s.name); }}
                  className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-primary-100 hover:text-primary-700"
                >
                  {isTe ? s.nameTe : s.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      {searched && (
        <div className="animate-slide-up space-y-4">
          {results.length > 0 ? (
            <>
              {/* Walking order for multi-item */}
              {results.length > 1 && (
                <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-700">
                    <Footprints className="h-4 w-4 text-primary-700" /> {tr('walkingOrder', lang)}
                  </h4>
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                    {walkingOrder.map((it, i) => (
                      <div key={it.id} className="flex items-center gap-1 shrink-0">
                        <div className="flex flex-col items-center gap-1">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-700 text-xs font-bold text-white">{i + 1}</span>
                          <span className="text-[10px] font-medium text-stone-600 max-w-[60px] truncate">{isTe ? it.nameTe : it.name}</span>
                          <span className="rounded bg-primary-100 px-1 py-0.5 text-[9px] font-medium text-primary-700">R{it.row}·{it.rack}</span>
                        </div>
                        {i < walkingOrder.length - 1 && <span className="text-stone-300">→</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Item cards */}
              {results.map((it) => {
                const eStatus = expiryStatus(it.expiry);
                const blocked = it.stock === 0 || eStatus === 'expired';
                return (
                  <div key={it.id} className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-100 ${blocked ? 'opacity-75' : ''}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-stone-900">{isTe ? it.nameTe : it.name}</h3>
                        <p className="mt-1 text-2xl font-bold text-primary-800">₹{it.price}<span className="text-sm font-normal text-stone-400">/{it.unit}</span></p>
                      </div>
                      <button
                        onClick={() => speech.speak(isTe
                          ? `${it.nameTe} ${tr('row', lang)} ${it.row}, ${tr('rack', lang)} ${it.rack} లో ఉంది.`
                          : `${it.name} at Row ${it.row}, Rack ${it.rack}.`)}
                        className="rounded-full bg-primary-50 p-2.5 text-primary-700 transition hover:bg-primary-100"
                        aria-label="Speak location"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>
                    </div>
                    {blocked && (
                      <div className={`mt-3 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
                        eStatus === 'expired' ? 'bg-error-50 text-error-700' : 'bg-warning-50 text-warning-700'
                      }`}>
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {eStatus === 'expired' ? tr('doNotSell', lang) : tr('outOfStock', lang)}
                      </div>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className={`rounded-xl p-4 text-center ${it.stock === 0 ? 'bg-error-50' : 'bg-accent-50'}`}>
                        <p className="text-xs font-medium text-stone-500">{it.stock === 0 ? tr('outOfStock', lang) : tr('inStock', lang)}</p>
                        <p className={`mt-1 text-lg font-bold ${it.stock === 0 ? 'text-error-600' : 'text-accent-700'}`}>{it.stock} {it.unit}</p>
                      </div>
                      <div className="rounded-xl bg-primary-50 p-4 text-center">
                        <p className="flex items-center justify-center gap-1 text-xs font-medium text-stone-500"><MapPin className="h-3 w-3" /> {tr('location', lang)}</p>
                        <p className="mt-1 text-lg font-bold text-primary-800">{tr('row', lang)} {it.row} · {tr('rack', lang)} {it.rack}</p>
                      </div>
                    </div>
                  </div>
                );
              })}

              <StoreMap highlights={highlights} lang={lang} />
            </>
          ) : (
            <div className="rounded-2xl bg-error-50 p-6 text-center ring-1 ring-error-100">
              <p className="font-semibold text-error-700">{tr('notFound', lang)}</p>
            </div>
          )}

          {notFound.length > 0 && (
            <div className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700">
              {isTe ? 'కనిపించని అంశాలు: ' : 'Not found: '}{notFound.join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
