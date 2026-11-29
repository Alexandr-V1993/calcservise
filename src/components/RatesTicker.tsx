'use client';

import { TrendingUp } from 'lucide-react';

import { useRates, ratesDate } from '@/lib/useRates';
const SHOW = ['USD', 'EUR', 'CNY', 'GBP', 'KZT'];
const SYM: Record<string, string> = { USD: '$', EUR: '€', CNY: '¥', GBP: '£', KZT: '₸' };

export function RatesTicker() {
  const d = useRates();
  if (!d) return <div className="h-[84px] animate-pulse rounded-2xl bg-stone-200/60 dark:bg-white/5" />;
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center gap-2 text-sm text-stone-500">
        <TrendingUp className="h-4 w-4" />
        Курсы ЦБ РФ{d.date ? ` на ${ratesDate(d.date)}` : ' (резервные значения)'}{d.updated ? ` · обновлено в ${new Date(d.updated).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : ''}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {SHOW.filter((c) => d.rates[c]).map((c) => (
          <div key={c}>
            <p className="text-xs text-stone-400">{SYM[c]} {c}</p>
            <p className="text-lg font-bold tabular-nums">{d.rates[c].rate.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: c === 'KZT' ? 4 : 2 })} ₽</p>
          </div>
        ))}
      </div>
    </div>
  );
}
