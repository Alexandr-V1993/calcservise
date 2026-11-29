'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { fmt, num } from '@/lib/format';
import { useRates, ratesDate, isCbr } from '@/lib/useRates';


export function CurrencyConverter() {
  const d = useRates();
  const [amount, setAmount] = useState('1000');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('RUB');

  const codes = useMemo(() => {
    if (!d) return [];
    const all = Object.keys(d.rates);
    const top = ['RUB', 'USD', 'EUR', 'CNY'];
    return [...top.filter((c) => all.includes(c)), ...all.filter((c) => !top.includes(c)).sort()];
  }, [d]);

  if (!d) return <div className="card h-64 animate-pulse" />;

  const a = num(amount);
  const conv = (x: number, f: string, t: string) => (x * d.rates[f].rate) / d.rates[t].rate;
  const result = conv(a, from, to);
  const one = conv(1, from, to);

  const Sel = ({ v, set }: { v: string; set: (s: string) => void }) => (
    <select className="input" value={v} onChange={(e) => set(e.target.value)}>
      {codes.map((c) => (
        <option key={c} value={c}>{c} — {d.rates[c].name}</option>
      ))}
    </select>
  );

  return (
    <div className="space-y-6">
      <div className="card space-y-4 p-5">
        <div>
          <label className="label">Сумма</label>
          <input className="input text-lg" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <div><label className="label">Из</label><Sel v={from} set={setFrom} /></div>
          <button className="btn !p-3" onClick={() => { setFrom(to); setTo(from); }} aria-label="Поменять местами">
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <div><label className="label">В</label><Sel v={to} set={setTo} /></div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 p-5 text-white">
          <p className="text-sm text-white/75">{Number.isFinite(a) ? `${fmt(a)} ${from} =` : 'Введите сумму'}</p>
          <p className="break-words text-3xl font-bold">{Number.isFinite(result) ? `${fmt(result, 4)} ${to}` : '—'}</p>
          <p className="mt-1 text-sm text-white/75">1 {from} = {fmt(one, 4)} {to}</p>
        </div>
        <p className="text-xs text-stone-400">
          {isCbr(d.source) && d.date
            ? `Курс ЦБ РФ на ${ratesDate(d.date)}.`
            : 'Живые курсы сейчас недоступны — показаны резервные значения, они могут отличаться от актуальных.'}
        </p>
      </div>
      <div className="card overflow-hidden">
        <h3 className="px-5 py-3 font-semibold">Все курсы к рублю</h3>
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-sm">
            <tbody>
              {codes.filter((c) => c !== 'RUB').map((c) => (
                <tr key={c} className="border-t border-stone-100 dark:border-white/5">
                  <td className="px-5 py-2 font-medium">{c}</td>
                  <td className="px-2 py-2 text-stone-500">{d.rates[c].name}</td>
                  <td className="px-5 py-2 text-right tabular-nums">{fmt(d.rates[c].rate, 4)} ₽</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
