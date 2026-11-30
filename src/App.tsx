import { useCallback, useMemo, useState } from 'react';
import { KeyRound, Mic, Users, ScanLine, Sparkles, Languages, Calculator, HelpCircle } from 'lucide-react';
import type { BusinessType, Lang, Screen, ParseResult } from '@/types';
import { tr } from '@/lib/i18n';
import { useStore } from '@/hooks/useStore';
import { parseCommand } from '@/lib/parser';
import { BUSINESS_FILTERS } from '@/data/seed';
import { OwnerView } from '@/views/OwnerView';
import { CustomerView } from '@/views/CustomerView';
import { ExpiryView } from '@/views/ExpiryView';
import { AdvisorView } from '@/views/AdvisorView';
import { SmartCalculator } from '@/components/SmartCalculator';

const STOCK_DEMOS: Record<BusinessType, { en: string; te: string }[]> = {
  all: [
    { en: '20 sunflower oil packets came, Row 3 Rack 2', te: '20 sunflower oil ప్యాకెట్లు వచ్చాయి, Row 3 Rack 2' },
    { en: '10 biscuits sold', te: '10 బిస్కెట్లు అమ్మాయి' },
    { en: 'Ramesh ki 200 rupees sugar udhaar', te: 'రమేష్ కి 200 రూపాయలు పంచదర అప్పు' },
    { en: '15 water cans sold', te: '15 నీళ్ల క్యాన్లు అమ్మాయి' },
  ],
  kirana: [
    { en: '20 sunflower oil packets came, Row 3 Rack 2', te: '20 sunflower oil ప్యాకెట్లు వచ్చాయి, Row 3 Rack 2' },
    { en: '10 biscuits sold', te: '10 బిస్కెట్లు అమ్మాయి' },
    { en: 'Ramesh ki 200 rupees sugar udhaar', te: 'రమేష్ కి 200 రూపాయలు పంచదర అప్పు' },
  ],
  water: [
    { en: '40 water cans came, Bay 1', te: '40 నీళ్ల క్యాన్లు వచ్చాయి, Bay 1' },
    { en: '15 water cans sold', te: '15 నీళ్ల క్యాన్లు అమ్మాయి' },
    { en: 'Ramesh ki 200 rupees cool drink udhaar', te: 'రమేష్ కి 200 రూపాయలు కూల్ డ్రింక్ అప్పు' },
  ],
  biryani: [
    { en: '20 biryani plates sold', te: '20 బిర్యానీ ప్లేట్లు అమ్మాయి' },
    { en: '10 kg basmati rice stock in', te: '10 kg బాస్మతి బియ్యం స్టాక్ ఇన్' },
    { en: 'Lakshmi ki 300 rupees biryani udhaar', te: 'లక్ష్మి కి 300 రూపాయలు బిర్యానీ అప్పు' },
  ],
  other: [
    { en: '20 sunflower oil packets came, Row 3 Rack 2', te: '20 sunflower oil ప్యాకెట్లు వచ్చాయి, Row 3 Rack 2' },
    { en: '10 biscuits sold', te: '10 బిస్కెట్లు అమ్మాయి' },
  ],
};

const SCREENS: { id: Screen; icon: typeof Mic; labelKey: 'screenStock' | 'screenCustomer' | 'screenExpiry' | 'screenAdvisor' }[] = [
  { id: 'stock', icon: Mic, labelKey: 'screenStock' },
  { id: 'customer', icon: Users, labelKey: 'screenCustomer' },
  { id: 'expiry', icon: ScanLine, labelKey: 'screenExpiry' },
  { id: 'advisor', icon: Sparkles, labelKey: 'screenAdvisor' },
];

const CUSTOMER_DEMOS: { en: string; te: string }[] = [
  { en: 'Coconut oil, Sugar, Bath Soap', te: 'కొబ్బరి నూనె, పంచదర, సబ్బు' },
  { en: 'Rice, Tea Powder, Biscuits', te: 'బియ్యం, టీ పొడి, బిస్కెట్లు' },
  { en: 'Milk Packets, Bread, Curd', te: 'పాలు, బ్రెడ్, పెరుగు' },
  { en: '20L Water Can, Cool Drink', te: '20L నీళ్ల క్యాన్, కూల్ డ్రింక్' },
  { en: 'Biryani Plate, Chicken, Packaging Box', te: 'బిర్యానీ, చికెన్, ప్యాకేజింగ్ బాక్స్' },
];
const ADVISOR_DEMOS: { en: string; te: string }[] = [
  { en: 'What to restock tomorrow?', te: 'రేపు ఏం తెప్పించాలి?' },
  { en: 'How to grow profit this week?', te: 'ఈ వారం లాభం ఎలా పెంచాలి?' },
  { en: 'Any expired items?', te: 'ఎక్స్‌పైర్ అయినవి ఉన్నాయా?' },
  { en: 'How much udhaar outstanding?', te: 'ఎంత అరువు బాకీ ఉంది?' },
];
const EXPIRY_DEMOS: { en: string; te: string }[] = [
  { en: 'Simulate: Milk expired', te: 'సిమ్యులేట్: పాలు ఎక్స్‌పైర్' },
  { en: 'Simulate: Biscuits 3 days', te: 'సిమ్యులేట్: బిస్కెట్లు 3 రోజులు' },
];

function App() {
  const [lang, setLang] = useState<Lang>('te');
  const [screen, setScreen] = useState<Screen>('stock');
  const [bizType, setBizType] = useState<BusinessType>('all');
  const [toast, setToast] = useState<string | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const { items, log, credits, packets, applyCommand, addPacket, settleCredit, reset } = useStore();
  const isTe = lang === 'te';

  const filteredItems = useMemo(
    () => bizType === 'all' ? items : items.filter((i) => i.business === bizType || i.business === 'other'),
    [items, bizType],
  );

  const apiKeySet = useMemo(() => {
    const k = import.meta.env.VITE_OPENAI_API_KEY;
    return !!k && k !== 'your_api_key_here';
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const onCommand = useCallback((raw: string): ParseResult => {
    const r = parseCommand(raw);
    if (r.ok) {
      applyCommand(r, raw);
      flash('✓ ' + (isTe ? r.messageTe : r.message));
    } else {
      flash(isTe ? r.messageTe : r.message);
    }
    return r;
  }, [applyCommand, isTe, flash]);

  const demos = screen === 'stock' ? STOCK_DEMOS[bizType] : screen === 'customer' ? CUSTOMER_DEMOS : screen === 'expiry' ? EXPIRY_DEMOS : ADVISOR_DEMOS;

  const handleDemo = (d: { en: string; te: string }) => {
    const text = isTe ? d.te : d.en;
    if (screen === 'stock') {
      onCommand(text);
    } else if (screen === 'customer') {
      window.dispatchEvent(new CustomEvent('ssf-search', { detail: text }));
    } else if (screen === 'expiry') {
      window.dispatchEvent(new CustomEvent('ssf-scan-sim', { detail: text }));
    } else {
      window.dispatchEvent(new CustomEvent('ssf-ask', { detail: text }));
    }
  };

  const confirmSale = useCallback((lines: { itemName: string; qty: number }[]) => {
    for (const l of lines) {
      applyCommand({ action: 'OUT', itemName: l.itemName, qty: l.qty }, `calc sale: ${l.qty} ${l.itemName}`);
    }
    flash(isTe ? '✓ అమ్మకం పూర్తయింది! స్టాక్ అప్డేట్ అయింది.' : '✓ Sale confirmed! Stock updated.');
  }, [applyCommand, isTe, flash]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-stone-100/60">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/60 bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-900 text-white shadow-md shadow-primary-900/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className={`text-base font-bold leading-tight text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
                  {tr('appName', lang)}
                </h1>
                <p className={`text-[11px] text-stone-500 ${isTe ? 'font-telugu' : ''}`}>{tr('tagline', lang)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                apiKeySet ? 'bg-accent-100 text-accent-700' : 'bg-stone-100 text-stone-500'
              }`}>
                <KeyRound className="h-3 w-3" />
                {apiKeySet ? tr('poweredBy', lang) : tr('keyNotSet', lang)}
              </span>
              <button
                onClick={() => setShowHelp(true)}
                className="flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-1 text-[10px] font-semibold text-primary-700 transition hover:bg-primary-200 active:scale-95"
                aria-label="Help"
              >
                <HelpCircle className="h-3 w-3" />
                {tr('helpDemo', lang)}
              </button>
              <button
                onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
                className="flex items-center gap-1 rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-700 active:scale-95"
                aria-label="Toggle language"
              >
                <Languages className="h-3.5 w-3.5" />
                {isTe ? 'EN' : 'తె'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Business type switcher */}
      <div className="mx-auto max-w-2xl px-4 pt-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          {BUSINESS_FILTERS.map((b) => (
            <button
              key={b.id}
              onClick={() => setBizType(b.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${isTe ? 'font-telugu' : ''} ${
                bizType === b.id
                  ? 'bg-primary-900 text-white shadow-sm'
                  : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              {isTe ? b.labelTe : b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Demo pills */}
      <div className="mx-auto max-w-2xl px-4 pt-2">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
          <span className={`shrink-0 text-xs font-medium text-stone-400 ${isTe ? 'font-telugu' : ''}`}>
            {tr('tryDemo', lang)}:
          </span>
          {demos.map((d, i) => (
            <button
              key={i}
              onClick={() => handleDemo(d)}
              className={`shrink-0 rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700 transition hover:bg-primary-100 active:scale-95 ${isTe ? 'font-telugu' : ''}`}
            >
              {isTe ? d.te : d.en}
            </button>
          ))}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="mx-auto max-w-2xl px-4 pt-2">
          <div className={`rounded-xl px-4 py-3 text-sm font-medium animate-fade-in ${
            toast.startsWith('✓') ? 'bg-accent-50 text-accent-700 ring-1 ring-accent-200' : 'bg-error-50 text-error-700 ring-1 ring-error-200'
          }`}>
            {toast}
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="px-4 py-4 pb-24">
        {screen === 'stock' && (
          <OwnerView lang={lang} items={filteredItems} log={log} onCommand={onCommand} />
        )}
        {screen === 'customer' && (
          <CustomerView lang={lang} items={filteredItems} />
        )}
        {screen === 'expiry' && (
          <ExpiryView lang={lang} items={filteredItems} packets={packets} addPacket={addPacket} />
        )}
        {screen === 'advisor' && (
          <AdvisorView lang={lang} items={filteredItems} log={log} credits={credits} settleCredit={settleCredit} onReset={reset} />
        )}
      </main>

      {/* Floating Calculator button — deep professional blue */}
      <button
        onClick={() => setCalcOpen(true)}
        className="fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary-900 text-white shadow-xl shadow-primary-900/30 transition hover:bg-primary-800 active:scale-90"
        style={{ bottom: '76px' }}
        aria-label="Smart Calculator"
      >
        <Calculator className="h-6 w-6" />
        <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-400 opacity-75" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-accent-500" />
        </span>
      </button>

      {/* Smart Calculator drawer */}
      <SmartCalculator
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
        lang={lang}
        items={filteredItems}
        onConfirmSale={confirmSale}
      />

      {/* Help / Demo modal */}
      {showHelp && (
        <>
          <div className="fixed inset-0 z-40 bg-stone-900/50 backdrop-blur-sm animate-fade-in" onClick={() => setShowHelp(false)} />
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[70vh] overflow-y-auto rounded-t-[2rem] bg-white shadow-2xl animate-slide-up scrollbar-hide">
            <div className="sticky top-0 bg-white/95 pt-3">
              <div className="mx-auto h-1.5 w-12 rounded-full bg-stone-200" />
              <div className="flex items-center justify-between px-5 pb-3 pt-3">
                <h2 className={`flex items-center gap-2 text-base font-bold text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
                  <HelpCircle className="h-5 w-5 text-primary-700" /> {tr('helpDemo', lang)}
                </h2>
                <button onClick={() => setShowHelp(false)} className="rounded-full bg-stone-100 p-2 text-stone-500 transition hover:bg-stone-200" aria-label="Close">
                  <HelpCircle className="h-5 w-5" />
                </button>
              </div>
              <div className="h-px bg-stone-100" />
            </div>
            <div className="space-y-4 px-5 pb-8 pt-4">
              <div className={`rounded-xl bg-stone-50 p-4 text-sm text-stone-700 leading-relaxed ${isTe ? 'font-telugu' : ''}`}>
                {isTe
                  ? 'స్మార్ట్ షాప్ ఫ్రెండ్ మీ షాప్‌కి AI వాయిస్ అసిస్టెంట్. వాయిస్‌తో స్టాక్ నమోదు, కస్టమర్ గైడ్, ఎక్స్‌పైరీ ట్రాకింగ్, స్మార్ట్ బిల్లింగ్ — అంతా ఒకే యాప్‌లో. ఇంటర్నెట్ లేకుండా కూడా పని చేస్తుంది!'
                  : 'Smart Shop Friend is your AI voice assistant for your shop. Voice stock entry, customer guide, expiry tracking, smart billing — all in one app. Works fully offline, no internet needed!'}
              </div>
              <div className={`text-sm font-semibold text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
                {isTe ? 'టిప్స్:' : 'Quick tips:'}
              </div>
              <ul className={`space-y-2 text-sm text-stone-600 ${isTe ? 'font-telugu' : ''}`}>
                <li className="flex items-start gap-2"><span className="mt-0.5 text-accent-600">●</span> {isTe ? 'మైక్ బటన్ నొక్కి తెలుగులో లేదా ఇంగ్లీష్‌లో మాట్లాడండి' : 'Tap the mic and speak in Telugu or English'}</li>
                <li className="flex items-start gap-2"><span className="mt-0.5 text-accent-600">●</span> {isTe ? 'డెమో చిప్స్ నొక్కి తక్షణం టెస్ట్ చేయండి' : 'Tap demo chips for instant testing'}</li>
                <li className="flex items-start gap-2"><span className="mt-0.5 text-accent-600">●</span> {isTe ? 'బిజినెస్ టైప్ మార్చి కిరాణా, వాటర్, బిర్యానీ ఐటమ్స్ చూడండి' : 'Switch business type to see Kirana, Water, Biryani items'}</li>
                <li className="flex items-start gap-2"><span className="mt-0.5 text-accent-600">●</span> {isTe ? 'ఫ్లోటింగ్ కాలిక్యులేటర్‌తో వాయిస్ బిల్ చేయండి' : 'Use the floating calculator for voice billing'}</li>
              </ul>
            </div>
          </div>
        </>
      )}

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-stone-200/60 bg-white/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {SCREENS.map((s) => {
            const Icon = s.icon;
            const active = screen === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setScreen(s.id)}
                className={`flex flex-col items-center gap-0.5 py-2.5 transition-all ${isTe ? 'font-telugu' : ''} ${
                  active ? 'text-primary-700' : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                <div className={`flex h-7 w-12 items-center justify-center rounded-full transition-all ${
                  active ? 'bg-primary-100' : ''
                }`}>
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                </div>
                <span className="text-[10px] font-semibold">{tr(s.labelKey, lang)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
