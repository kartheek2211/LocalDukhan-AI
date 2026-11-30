import { useRef, useState, useEffect } from 'react';
import { Send, Sparkles, Volume2, Wallet, HandCoins, CheckCircle2, RotateCcw, TrendingUp, AlertTriangle, Lightbulb, ArrowRight, BookOpen, Zap } from 'lucide-react';
import type { ChatMessage, CreditEntry, InventoryItem, Lang, LogEntry } from '@/types';
import { tr } from '@/lib/i18n';
import { todaysReview, weeklyTrends, localAnswer, askOpenAI, buildContext, cashSalesToday, totalUdhaar } from '@/lib/advisor';
import { useSpeech } from '@/hooks/useSpeech';

interface Props {
  lang: Lang;
  items: InventoryItem[];
  log: LogEntry[];
  credits: CreditEntry[];
  settleCredit: (id: string) => void;
  onReset: () => void;
}

export function AdvisorView({ lang, items, log, credits, settleCredit, onReset }: Props) {
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const speech = useSpeech(lang);
  const isTe = lang === 'te';

  const reviews = todaysReview(items, log, lang);
  const trends = weeklyTrends(items, log, lang);
  const cashToday = cashSalesToday(log, items);
  const udhaarTotal = totalUdhaar(credits);
  const unsettled = credits.filter((c) => !c.settled);
  const usingAI = (() => {
    const k = import.meta.env.VITE_OPENAI_API_KEY;
    return !!k && k !== 'your_api_key_here';
  })();

  const sendRef = useRef<(text: string) => void>(() => {});

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [chat]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const userMsg: ChatMessage = { id: Math.random().toString(36).slice(2), role: 'user', text: q, ts: Date.now() };
    setChat((c) => [...c, userMsg]);
    setInput('');
    setBusy(true);
    let answer = '';
    if (usingAI) {
      const ai = await askOpenAI(q, buildContext(items, log, credits));
      answer = ai ?? localAnswer(q, items, log, credits, lang);
      if (!ai) answer = '⚠️ ' + answer;
    } else {
      await new Promise((r) => setTimeout(r, 450));
      answer = localAnswer(q, items, log, credits, lang);
    }
    setChat((c) => [...c, { id: Math.random().toString(36).slice(2), role: 'friend', text: answer, ts: Date.now() }]);
    setBusy(false);
  };
  sendRef.current = send;

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      sendRef.current(detail);
    };
    window.addEventListener('ssf-ask', handler);
    return () => window.removeEventListener('ssf-ask', handler);
  }, []);

  const quickQs = isTe
    ? ['రేపు ఏం తెప్పించాలి?', 'ఈ వారం లాభం ఎలా పెంచాలి?', 'ఎక్కువ అమ్ముడైనది ఏంటి?', 'ఎంత అరువు బాకీ?']
    : ['What to restock tomorrow?', 'How to grow profit?', 'Top seller?', 'Udhaar outstanding?'];

  const beforePoints = ['before1', 'before2', 'before3', 'before4'] as const;
  const afterPoints = ['after1', 'after2', 'after3', 'after4'] as const;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* status */}
      <div className="flex items-center justify-center gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${usingAI ? 'bg-primary-100 text-primary-700' : 'bg-stone-100 text-stone-500'}`}>
          <Sparkles className="h-3.5 w-3.5" />
          {usingAI ? tr('poweredBy', lang) : tr('localAdvisor', lang)}
        </span>
      </div>

      {/* Cash vs Udhaar summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-accent-50 p-4 ring-1 ring-accent-200 shadow-sm">
          <div className="flex items-center gap-2 text-accent-700">
            <Wallet className="h-5 w-5" />
            <span className={`text-xs font-semibold ${isTe ? 'font-telugu' : ''}`}>{tr('todaySales', lang)}</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-accent-700">₹{cashToday}</p>
        </div>
        <div className="rounded-2xl bg-warning-50 p-4 ring-1 ring-warning-200 shadow-sm">
          <div className="flex items-center gap-2 text-warning-700">
            <HandCoins className="h-5 w-5" />
            <span className={`text-xs font-semibold ${isTe ? 'font-telugu' : ''}`}>{tr('totalUdhaar', lang)}</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-warning-700">₹{udhaarTotal}</p>
        </div>
      </div>

      {/* Before vs After Impact Card */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <h3 className={`mb-4 flex items-center gap-2 font-bold text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
          <Sparkles className="h-5 w-5 text-primary-700" /> {tr('beforeAfter', lang)}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {/* Before */}
          <div className="rounded-2xl bg-stone-100 p-4">
            <div className="mb-3 flex items-center gap-1.5 text-stone-500">
              <BookOpen className="h-4 w-4" />
              <span className={`text-xs font-bold ${isTe ? 'font-telugu' : ''}`}>{tr('before', lang)}</span>
            </div>
            <ul className="space-y-2">
              {beforePoints.map((key) => (
                <li key={key} className={`flex items-start gap-1.5 text-xs text-stone-500 ${isTe ? 'font-telugu' : ''}`}>
                  <span className="mt-0.5 text-stone-400">✗</span>
                  <span>{tr(key, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* After */}
          <div className="rounded-2xl bg-accent-50 p-4 ring-1 ring-accent-200">
            <div className="mb-3 flex items-center gap-1.5 text-accent-700">
              <Zap className="h-4 w-4" />
              <span className={`text-xs font-bold ${isTe ? 'font-telugu' : ''}`}>{tr('after', lang)}</span>
            </div>
            <ul className="space-y-2">
              {afterPoints.map((key) => (
                <li key={key} className={`flex items-start gap-1.5 text-xs text-accent-700 ${isTe ? 'font-telugu' : ''}`}>
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{tr(key, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Today's review */}
      <div className="space-y-3">
        <h3 className={`px-1 text-sm font-bold uppercase tracking-wide text-stone-500 ${isTe ? 'font-telugu' : ''}`}>{tr('todaysReview', lang)}</h3>
        {reviews.map((i) => <InsightRow key={i.id} insight={i} lang={lang} />)}
      </div>

      {/* Trends */}
      <div className="space-y-3">
        <h3 className={`px-1 text-sm font-bold uppercase tracking-wide text-stone-500 ${isTe ? 'font-telugu' : ''}`}>{tr('weeklyTrends', lang)}</h3>
        {trends.map((i) => <InsightRow key={i.id} insight={i} lang={lang} />)}
      </div>

      {/* Udhaar entries */}
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-100">
        <h3 className={`mb-3 flex items-center gap-2 font-semibold text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
          <HandCoins className="h-5 w-5 text-warning-600" /> {tr('udhaarList', lang)}
        </h3>
        {unsettled.length === 0 ? (
          <p className={`text-sm text-stone-400 ${isTe ? 'font-telugu' : ''}`}>{tr('noUdhaar', lang)}</p>
        ) : (
          <div className="space-y-2">
            {unsettled.map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border border-stone-100 p-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-stone-900">{c.person}</p>
                  <p className="text-xs text-stone-500">
                    ₹{c.amount}{c.item ? ` · ${c.item}` : ''} · {new Date(c.ts).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => settleCredit(c.id)}
                  className="flex items-center gap-1 rounded-lg bg-accent-100 px-3 py-1.5 text-xs font-semibold text-accent-700 transition hover:bg-accent-200 active:scale-95"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> {tr('markPaid', lang)}
                </button>
              </div>
            ))}
          </div>
        )}
        {credits.some((c) => c.settled) && (
          <p className={`mt-2 text-xs text-stone-400 ${isTe ? 'font-telugu' : ''}`}>
            {credits.filter((c) => c.settled).length} {tr('settled', lang)}
          </p>
        )}
      </div>

      {/* Chat */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-100">
        <h3 className={`mb-3 flex items-center gap-2 font-semibold text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
          <Sparkles className="h-5 w-5 text-accent-600" /> {tr('askFriend', lang)}
        </h3>

        <div ref={scrollRef} className="mb-3 max-h-72 space-y-3 overflow-y-auto scrollbar-hide">
          {chat.length === 0 && (
            <div className={`rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500 ${isTe ? 'font-telugu' : ''}`}>
              {isTe ? 'నేను మీ బిజినెస్ ఫ్రెండ్. ఏదైనా అడగండి!' : "I'm your business friend. Ask me anything!"}
            </div>
          )}
          {chat.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`group max-w-[85%] rounded-2xl px-4 py-2.5 text-sm animate-fade-in ${
                m.role === 'user' ? 'bg-primary-700 text-white' : 'bg-stone-100 text-stone-800'
              }`}>
                <div className="flex items-start gap-2">
                  <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                  {m.role === 'friend' && (
                    <button
                      onClick={() => speech.speak(m.text)}
                      className="mt-0.5 shrink-0 text-stone-400 transition hover:text-primary-700"
                      aria-label="Read aloud"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-400">
                <span className="inline-flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-stone-400 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-stone-400 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-stone-400" />
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="mb-2 flex flex-wrap gap-2">
          {quickQs.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              disabled={busy}
              className={`rounded-full bg-accent-50 px-3 py-1.5 text-xs font-medium text-accent-700 transition hover:bg-accent-100 disabled:opacity-50 ${isTe ? 'font-telugu' : ''}`}
            >
              {q}
            </button>
          ))}
        </div>

        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isTe ? 'మీ షాప్ గురించి అడగండి…' : 'Ask anything about your shop…'}
            className={`flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100 ${isTe ? 'font-telugu' : ''}`}
          />
          <button type="submit" disabled={busy} className="rounded-xl bg-accent-600 px-5 py-3 text-white transition hover:bg-accent-700 active:scale-95 disabled:opacity-50">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Reset */}
      <div className="flex justify-center pb-2">
        <button
          onClick={onReset}
          className={`flex items-center gap-1.5 rounded-lg bg-stone-100 px-4 py-2 text-xs font-medium text-stone-500 transition hover:bg-stone-200 hover:text-stone-700 ${isTe ? 'font-telugu' : ''}`}
        >
          <RotateCcw className="h-3.5 w-3.5" /> {tr('reset', lang)}
        </button>
      </div>
    </div>
  );
}

function InsightRow({ insight, lang }: { insight: { id: string; title: string; titleTe: string; body: string; bodyTe: string; tone: 'good' | 'warn' | 'action' }; lang: Lang }) {
  const styles = {
    good: { bg: 'bg-accent-50', ring: 'ring-accent-200', Icon: TrendingUp, iconColor: 'text-accent-600' },
    warn: { bg: 'bg-warning-50', ring: 'ring-warning-200', Icon: AlertTriangle, iconColor: 'text-warning-600' },
    action: { bg: 'bg-primary-50', ring: 'ring-primary-200', Icon: Lightbulb, iconColor: 'text-primary-700' },
  } as const;
  const s = styles[insight.tone];
  return (
    <div className={`rounded-2xl ${s.bg} p-4 ring-1 ${s.ring} animate-fade-in shadow-sm`}>
      <div className="flex items-start gap-3">
        <s.Icon className={`h-5 w-5 shrink-0 mt-0.5 ${s.iconColor}`} />
        <div className="min-w-0">
          <h4 className="font-semibold text-stone-900 leading-snug">{lang === 'te' ? insight.titleTe : insight.title}</h4>
          <p className="mt-1 text-sm text-stone-700 leading-relaxed">{lang === 'te' ? insight.bodyTe : insight.body}</p>
        </div>
      </div>
    </div>
  );
}
