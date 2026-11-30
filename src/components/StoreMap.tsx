import { MAX_RACKS, MAX_ROWS } from '@/data/seed';
import type { Lang } from '@/types';
import { tr } from '@/lib/i18n';

interface Highlight {
  row: number;
  rack: number;
  step?: number;
}

interface Props {
  highlights?: Highlight[];
  lang: Lang;
}

export function StoreMap({ highlights = [], lang }: Props) {
  const rows = Array.from({ length: MAX_ROWS }, (_, i) => i + 1);
  const racks = Array.from({ length: MAX_RACKS }, (_, i) => i + 1);

  const match = (r: number, rk: number): Highlight | undefined =>
    highlights.find((h) => h.row === r && h.rack === rk);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-stone-700">{tr('storeMap', lang)}</h3>
        {highlights.length > 1 && (
          <span className="text-xs font-medium text-accent-600">{highlights.length} stops</span>
        )}
      </div>
      <div className="mb-2 flex justify-center">
        <div className="rounded-md bg-stone-100 px-3 py-1 text-xs font-medium text-stone-500">
          ⬆ Entrance
        </div>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-right text-xs font-semibold text-stone-500">
              {tr('row', lang)} {r}
            </span>
            <div className="flex flex-1 gap-2">
              {racks.map((rk) => {
                const h = match(r, rk);
                const active = !!h;
                return (
                  <div
                    key={rk}
                    className={`relative flex h-12 flex-1 items-center justify-center rounded-lg border text-xs font-medium transition-all duration-300 ${
                      active
                        ? 'border-accent-500 bg-accent-500 text-white scale-[1.04] shadow-lg shadow-accent-500/30'
                        : 'border-stone-200 bg-stone-50 text-stone-400'
                    }`}
                  >
                    {active && h?.step != null ? `${h.step}` : `${tr('rack', lang)} ${rk}`}
                    {active && <span className="absolute inset-0 rounded-lg ring-2 ring-accent-300 animate-pulse" />}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
