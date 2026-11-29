'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';

const SETS = {
  lower: 'abcdefghijkmnopqrstuvwxyz',
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  digits: '23456789',
  symbols: '!@#$%^&*()-_=+?',
};

function rnd(n: number): number {
  const a = new Uint32Array(1);
  const lim = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(a);
  while (a[0] >= lim);
  return a[0] % n;
}

export function PasswordGenerator() {
  const [len, setLen] = useState(16);
  const [opt, setOpt] = useState({ lower: true, upper: true, digits: true, symbols: true });
  const [pwd, setPwd] = useState('');
  const [copied, setCopied] = useState(false);

  const gen = useCallback(() => {
    const active = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => opt[k]);
    if (!active.length) return setPwd('');
    const pool = active.map((k) => SETS[k]).join('');
    const chars = active.map((k) => SETS[k][rnd(SETS[k].length)]);
    while (chars.length < len) chars.push(pool[rnd(pool.length)]);
    for (let i = chars.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    setPwd(chars.slice(0, len).join(''));
  }, [len, opt]);

  useEffect(gen, [gen]);

  const pool = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => opt[k]).reduce((a, k) => a + SETS[k].length, 0);
  const bits = pool ? Math.round(len * Math.log2(pool)) : 0;
  const strength = bits < 50 ? ['Слабый', 'bg-rose-500', 25] : bits < 75 ? ['Средний', 'bg-amber-500', 55] : bits < 100 ? ['Хороший', 'bg-lime-500', 80] : ['Отличный', 'bg-emerald-500', 100];

  const labels: Record<keyof typeof SETS, string> = { lower: 'Строчные a–z', upper: 'Заглавные A–Z', digits: 'Цифры 2–9', symbols: 'Символы !@#' };

  return (
    <div className="card space-y-5 p-5">
      <div className="flex items-center gap-2 rounded-xl bg-stone-100 p-3 dark:bg-white/5">
        <code className="flex-1 break-all text-lg font-semibold tracking-wide">{pwd || '—'}</code>
        <button className="btn !p-2.5" onClick={gen} aria-label="Сгенерировать заново"><RefreshCw className="h-4 w-4" /></button>
        <button
          className="btn !p-2.5"
          aria-label="Копировать"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(pwd);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch { /* ignore */ }
          }}
        >
          {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <div>
        <div className="mb-1 flex justify-between text-sm">
          <span className="font-medium">Надёжность: {strength[0]}</span>
          <span className="text-stone-400">~{bits} бит</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-white/10">
          <div className={`h-full rounded-full transition-all ${strength[1]}`} style={{ width: `${strength[2]}%` }} />
        </div>
      </div>
      <div>
        <label className="label">Длина: {len}</label>
        <input type="range" min={6} max={64} value={len} onChange={(e) => setLen(+e.target.value)} className="w-full accent-emerald-600" />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(SETS) as (keyof typeof SETS)[]).map((k) => (
          <label key={k} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 px-3 py-2.5 text-sm dark:border-white/10">
            <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={opt[k]} onChange={(e) => setOpt({ ...opt, [k]: e.target.checked })} />
            {labels[k]}
          </label>
        ))}
      </div>
    </div>
  );
}
