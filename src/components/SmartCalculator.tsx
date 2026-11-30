import { useEffect, useMemo, useState } from 'react';
import { X, Calculator, Receipt, Banknote, Percent, CheckCircle2, AlertTriangle, Volume2 } from 'lucide-react';
import type { InventoryItem, Lang } from '@/types';
import { tr } from '@/lib/i18n';
import { MicButton } from '@/components/MicButton';
import { useSpeech } from '@/hooks/useSpeech';
import { parseBill, parseChangeMath, type BillResult, type ChangeResult } from '@/lib/billing';

interface Props {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  items: InventoryItem[];
  onConfirmSale: (lines: { itemName: string; qty: number }[]) => void;
}

type Tab = 'bill' | 'change';

function safeEval(expr: string): number {
  const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/[^0-9+\-*/.\s]/g, '');
  if (!sanitized.trim()) return 0;
  const tokens = sanitized.match(/(\d+\.?\d*|[+\-*/])/g);
  if (!tokens) return 0;
  const nums: number[] = [];
  const ops: string[] = [];
  const prec: Record<string, number> = { '*': 2, '/': 2, '+': 1, '-': 1 };
  const apply = (a: number, b: number, op: string) =>
    op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : b === 0 ? NaN : a / b;
  for (const t of tokens) {
    if (/^\d/.test(t)) nums.push(parseFloat(t));
    else {
      while (ops.length && prec[ops[ops.length - 1]] >= prec[t]) {
        const b = nums.pop()!, a = nums.pop()!;
        nums.push(apply(a, b, ops.pop()!));
      }
      ops.push(t);
    }
  }
  while (ops.length) {
    const b = nums.pop()!, a = nums.pop()!;
    nums.push(apply(a, b, ops.pop()!));
  }
  return nums[0] ?? 0;
}

export function SmartCalculator({ open, onClose, lang, items, onConfirmSale }: Props) {
  const [tab, setTab] = useState<Tab>('bill');
  const [billInput, setBillInput] = useState('');
  const [bill, setBill] = useState<BillResult | null>(null);
  const [changeInput, setChangeInput] = useState('');
  const [change, setChange] = useState<ChangeResult | null>(null);
  const [discountInput, setDiscountInput] = useState('');
  const [discountResult, setDiscountResult] = useState<ChangeResult | null>(null);
  const [keypadDisplay, setKeypadDisplay] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const speech = useSpeech(lang);
  const isTe = lang === 'te';

  // Reset state when drawer closes
  useEffect(() => {
    if (!open) {
      setBillInput(''); setBill(null);
      setChangeInput(''); setChange(null);
      setDiscountInput(''); setDiscountResult(null);
      setKeypadDisplay(''); setConfirmed(false);
    }
  }, [open]);

  const computeBill = (raw: string) => {
    if (!raw.trim()) { setBill(null); return; }
    const result = parseBill(raw, items);
    setBill(result);
  };

  const computeChange = (raw: string) => {
    if (!raw.trim()) { setChange(null); return; }
    setChange(parseChangeMath(raw));
  };

  const computeDiscount = () => {
    if (!discountInput.trim()) { setDiscountResult(null); return; }
    setDiscountResult(parseChangeMath(discountInput));
  };

  const handleMicBill = () => {
    if (speech.listening) { speech.stop(); return; }
    speech.start((t) => { setBillInput(t); computeBill(t); }, () => {});
  };

  const handleMicChange = () => {
    if (speech.listening) { speech.stop(); return; }
    speech.start((t) => { setChangeInput(t); computeChange(t); }, () => {});
  };

  const handleConfirmSale = () => {
    if (!bill || bill.hasBlocked || bill.lines.length === 0) return;
    onConfirmSale(bill.lines.map((l) => ({ itemName: l.item.name, qty: l.qty })));
    setConfirmed(true);
    speech.speak(isTe ? 'అమ్మకం పూర్తయింది!' : 'Sale confirmed!');
    setTimeout(() => { setConfirmed(false); setBill(null); setBillInput(''); }, 2000);
  };

  const keypadPress = (key: string) => {
    if (key === 'C') { setKeypadDisplay(''); return; }
    if (key === '=') {
      setKeypadDisplay((d) => {
        try { return String(safeEval(d)); } catch { return 'Error'; }
      });
      return;
    }
    if (key === '⌫') { setKeypadDisplay((d) => d.slice(0, -1)); return; }
    setKeypadDisplay((d) => d + key);
    };

  const keypadKeys = ['C', '⌫', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='];

  const speakBill = () => {
    if (!bill) return;
    const lines = bill.lines.map((l) => `${l.qty} ${isTe ? l.item.nameTe : l.item.name} ${l.lineTotal}`).join(', ');
    speech.speak(isTe ? `మొత్తం ₹${bill.total}. ${lines}` : `Total ₹${bill.total}. ${lines}`);
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-stone-900/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-[2rem] bg-white shadow-2xl animate-slide-up scrollbar-hide">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm pt-3">
          <div className="mx-auto h-1.5 w-12 rounded-full bg-stone-200" />
          <div className="flex items-center justify-between px-5 pb-3 pt-3">
            <h2 className={`flex items-center gap-2 text-base font-bold text-stone-900 ${isTe ? 'font-telugu' : ''}`}>
              <Calculator className="h-5 w-5 text-primary-700" /> {tr('smartCalc', lang)}
            </h2>
            <button
              onClick={onClose}
              className="rounded-full bg-stone-100 p-2 text-stone-500 transition hover:bg-stone-200 active:scale-90"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex gap-1 px-5 pb-3">
            <TabButton active={tab === 'bill'} onClick={() => setTab('bill')} icon={Receipt} label={tr('billBuilder', lang)} isTe={isTe} />
            <TabButton active={tab === 'change'} onClick={() => setTab('change')} icon={Banknote} label={tr('changeMath', lang)} isTe={isTe} />
          </div>
          <div className="h-px bg-stone-100" />
        </div>

        <div className="px-5 pb-8 pt-4">
          {/* BILL TAB */}
          {tab === 'bill' && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-3">
                <MicButton
                  listening={speech.listening}
                  onClick={handleMicBill}
                  disabled={!speech.supported}
                  label={isTe ? 'అంశాలు చెప్పండి' : 'Speak items'}
                />
                <form
                  className="flex w-full items-center gap-2"
                  onSubmit={(e) => { e.preventDefault(); computeBill(billInput); }}
                >
                  <input
                    value={billInput}
                    onChange={(e) => { setBillInput(e.target.value); computeBill(e.target.value); }}
                    placeholder={isTe ? tr('speakBill', lang) : tr('typeBill', lang)}
                    className={`flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100 ${isTe ? 'font-telugu' : ''}`}
                  />
                  <button type="submit" className="rounded-xl bg-primary-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-800 active:scale-95">
                    {tr('calculateBill', lang)}
                  </button>
                </form>
              </div>

              {/* Bill lines */}
              {bill && bill.lines.length > 0 && (
                <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-100">
                  <div className="space-y-2">
                    {bill.lines.map((l, i) => (
                      <div key={i} className={`flex items-center gap-3 rounded-lg p-2 ${l.blocked ? 'bg-error-50' : 'bg-white'}`}>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-stone-900">{isTe ? l.item.nameTe : l.item.name}</span>
                            {l.blocked && l.blockReason === 'expired' && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-error-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                <AlertTriangle className="h-2.5 w-2.5" />{tr('expiredBlocked', lang)}
                              </span>
                            )}
                            {l.blocked && l.blockReason === 'out' && (
                              <span className="rounded-full bg-warning-500 px-1.5 py-0.5 text-[9px] font-bold text-white">{tr('outOfStockBlocked', lang)}</span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500">
                            {l.qty} × ₹{l.item.price} = ₹{l.lineTotal}
                          </p>
                        </div>
                        <span className={`text-sm font-bold ${l.blocked ? 'text-error-500 line-through' : 'text-stone-900'}`}>
                          ₹{l.lineTotal}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
                    <span className="flex items-center gap-2">
                      <span className={`text-sm font-bold text-stone-700 ${isTe ? 'font-telugu' : ''}`}>{tr('billTotal', lang)}</span>
                      <button onClick={speakBill} className="text-stone-400 transition hover:text-primary-700" aria-label="Read bill">
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </span>
                    <span className="text-xl font-bold text-primary-800">₹{bill.total}</span>
                  </div>
                </div>
              )}

              {/* Unrecognized */}
              {bill && bill.unrecognized.length > 0 && (
                <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700">
                  {tr('notRecognised', lang)}: {bill.unrecognized.join(', ')}
                </p>
              )}

              {(!bill || bill.lines.length === 0) && !bill?.unrecognized.length && (
                <p className="text-center text-sm text-stone-400">{tr('noItems', lang)}</p>
              )}

              {bill && bill.lines.length > 0 && !bill.hasBlocked && (
                <button
                  onClick={handleConfirmSale}
                  disabled={confirmed}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-accent-600/25 transition hover:bg-accent-700 active:scale-95 disabled:opacity-60"
                >
                  {confirmed ? (
                    <><CheckCircle2 className="h-5 w-5" /> {tr('saleConfirmed', lang)}</>
                  ) : (
                    <><CheckCircle2 className="h-5 w-5" /> {tr('confirmSale', lang)} · ₹{bill.total}</>
                  )}
                </button>
              )}
              {bill && bill.hasBlocked && (
                <div className="flex items-center gap-2 rounded-xl bg-error-50 px-4 py-3 text-sm font-medium text-error-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {isTe ? 'ఎక్స్‌పైర్ / స్టాక్ లేని అంశాలు ఉన్నాయి — అమ్మకం చేయకండి' : 'Blocked items present — remove them before sale'}
                </div>
              )}


            </div>
          )}

          {/* CHANGE TAB */}
          {tab === 'change' && (
            <div className="space-y-5">
              {/* Change calculator */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <MicButton
                    listening={speech.listening}
                    onClick={handleMicChange}
                    disabled={!speech.supported}
                    label={isTe ? 'చిల్లర లెక్క' : 'Change math'}
                  />
                </div>
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => { e.preventDefault(); computeChange(changeInput); }}
                >
                  <input
                    value={changeInput}
                    onChange={(e) => { setChangeInput(e.target.value); computeChange(e.target.value); }}
                    placeholder={tr('changeMathHint', lang)}
                    className={`flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100 ${isTe ? 'font-telugu' : ''}`}
                  />
                  <button type="submit" className="rounded-xl bg-primary-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-800 active:scale-95">
                    <Calculator className="h-4 w-4" />
                  </button>
                </form>

                {change && change.type === 'change' && (
                  <div className="grid grid-cols-3 gap-2">
                    <Stat label="Paid" labelTe="ఇచ్చారు" value={`₹${change.paid ?? 0}`} isTe={isTe} />
                    <Stat label="Bill" labelTe="బిల్" value={`₹${change.bill ?? 0}`} isTe={isTe} />
                    <Stat label={tr('changeResult', lang)} labelTe={tr('changeResult', lang)} value={`₹${change.change ?? 0}`} highlight isTe={isTe} />
                  </div>
                )}
              </div>

              <div className="h-px bg-stone-100" />

              <div className="space-y-3">
                <h4 className={`flex items-center gap-2 text-sm font-bold text-stone-700 ${isTe ? 'font-telugu' : ''}`}>
                  <Percent className="h-4 w-4 text-accent-600" /> {tr('discount', lang)}
                </h4>
                <div className="flex items-center gap-2">
                  <input
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); computeDiscount(); } }}
                    placeholder={isTe ? 'ఉదా: 10% discount on 500' : 'e.g. 10% discount on 500'}
                    className={`flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:bg-white focus:ring-2 focus:ring-primary-100 ${isTe ? 'font-telugu' : ''}`}
                  />
                  <button onClick={computeDiscount} className="rounded-xl bg-accent-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-700 active:scale-95">
                    <Percent className="h-4 w-4" />
                  </button>
                </div>
                {discountResult && discountResult.type === 'discount' && (
                  <div className="grid grid-cols-3 gap-2">
                    <Stat label="Original" labelTe="అసలు" value={`₹${discountResult.original ?? 0}`} isTe={isTe} />
                    <Stat label={`${discountResult.discountPct}% off`} labelTe={`${discountResult.discountPct}% తగ్గింపు`} value={`-₹${(discountResult.original ?? 0) - (discountResult.afterDiscount ?? 0)}`} isTe={isTe} />
                    <Stat label={tr('afterDiscount', lang)} labelTe={tr('afterDiscount', lang)} value={`₹${discountResult.afterDiscount ?? 0}`} highlight isTe={isTe} />
                  </div>
                )}
              </div>

              <div className="h-px bg-stone-100" />

              <div className="space-y-3">
                <h4 className={`flex items-center gap-2 text-sm font-bold text-stone-700 ${isTe ? 'font-telugu' : ''}`}>
                  <Calculator className="h-4 w-4 text-stone-500" /> {tr('keypad', lang)}
                </h4>
                {keypadDisplay && (
                  <div className="rounded-xl bg-stone-900 px-4 py-3 text-right text-2xl font-bold text-white">
                    {keypadDisplay}
                  </div>
                )}
                <div className="grid grid-cols-4 gap-2">
                  {keypadKeys.map((k) => (
                    <button
                      key={k}
                      onClick={() => keypadPress(k)}
                      className={`rounded-xl py-3 text-lg font-bold transition active:scale-90 ${
                        k === '=' ? 'bg-primary-700 text-white col-span-1 hover:bg-primary-800' :
                        k === 'C' || k === '⌫' ? 'bg-error-50 text-error-600 hover:bg-error-100' :
                        ['÷', '×', '-', '+'].includes(k) ? 'bg-accent-50 text-accent-600 hover:bg-accent-100' :
                        'bg-stone-100 text-stone-800 hover:bg-stone-200'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function TabButton({ active, onClick, icon: Icon, label, isTe }: { active: boolean; onClick: () => void; icon: typeof Receipt; label: string; isTe: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${isTe ? 'font-telugu' : ''} ${
        active ? 'bg-primary-700 text-white shadow-sm shadow-primary-700/20' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

function Stat({ label, labelTe, value, highlight, isTe }: { label: string; labelTe: string; value: string; highlight?: boolean; isTe: boolean }) {
  return (
    <div className={`rounded-xl p-3 text-center ${highlight ? 'bg-accent-50 ring-1 ring-accent-200' : 'bg-stone-50'}`}>
      <p className={`text-[10px] font-medium text-stone-500 ${isTe ? 'font-telugu' : ''}`}>{isTe ? labelTe : label}</p>
      <p className={`mt-1 text-base font-bold ${highlight ? 'text-accent-700' : 'text-stone-900'}`}>{value}</p>
    </div>
  );
}
