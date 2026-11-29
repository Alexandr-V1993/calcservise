'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { UNIT_GROUPS, convertUnit } from '@/lib/units';
import { fmtSig, num } from '@/lib/format';

export function UnitConverter() {
  const [gid, setGid] = useState('length');
  const g = UNIT_GROUPS.find((x) => x.id === gid)!;
  const [from, setFrom] = useState('m');
  const [to, setTo] = useState('ft');
  const [val, setVal] = useState('1');

  const pick = (id: string) => {
    const ng = UNIT_GROUPS.find((x) => x.id === id)!;
    setGid(id);
    setFrom(ng.units[0].id);
    setTo(ng.units[Math.min(1, ng.units.length - 1)].id);
  };

  const v = num(val);
  const res = Number.isFinite(v) ? convertUnit(g, v, from, to) : NaN;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {UNIT_GROUPS.map((x) => (
          <button
            key={x.id}
            onClick={() => pick(x.id)}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
              gid === x.id ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-stone-200 bg-white hover:border-emerald-300 dark:border-white/10 dark:bg-stone-900'
            }`}
          >
            {x.title}
          </button>
        ))}
      </div>
      <div className="card space-y-4 p-5">
        <div>
          <label className="label">Значение</label>
          <input className="input text-lg" inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} />
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <div>
            <label className="label">Из</label>
            <select className="input" value={from} onChange={(e) => setFrom(e.target.value)}>
              {g.units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
          <button className="btn !p-3" onClick={() => { setFrom(to); setTo(from); }} aria-label="Поменять местами">
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <div>
            <label className="label">В</label>
            <select className="input" value={to} onChange={(e) => setTo(e.target.value)}>
              {g.units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 p-5 text-white">
          <p className="text-sm text-white/75">Результат</p>
          <p className="break-words text-3xl font-bold">{fmtSig(res)}</p>
        </div>
      </div>
      {g.special !== 'temperature' && (
        <div className="card overflow-hidden">
          <h3 className="px-5 py-3 font-semibold">{val || '1'} во всех единицах</h3>
          <table className="w-full text-sm">
            <tbody>
              {g.units.map((u) => (
                <tr key={u.id} className="border-t border-stone-100 dark:border-white/5">
                  <td className="px-5 py-2 text-stone-500">{u.label}</td>
                  <td className="px-5 py-2 text-right font-medium tabular-nums">{fmtSig(Number.isFinite(v) ? convertUnit(g, v, from, u.id) : NaN)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
