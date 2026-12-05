'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Share2 } from 'lucide-react';
import { loadCalc } from '@/lib/calculators/loader';
import type { Calc, CategorySlug, Field, Values } from '@/lib/types';
import { resolveDefault } from '@/lib/format';
import { ResultView } from './ResultView';

function Control({ f, value, onChange }: { f: Field; value: string; onChange: (v: string) => void }) {
  if (f.type === 'select' && f.options) {
    if (f.options.length <= 3 && f.options.every((o) => o.label.length <= 13)) {
      return (
        <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-white/5" role="radiogroup">
          {f.options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={value === o.value}
              onClick={() => onChange(o.value)}
              className={`flex-1 rounded-lg px-2 py-2 text-sm font-medium transition ${
                value === o.value ? 'bg-white text-emerald-700 shadow-sm dark:bg-stone-800 dark:text-emerald-300' : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      );
    }
    return (
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {f.options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  }
  if (f.type === 'textarea')
    return <textarea className="input min-h-[96px]" value={value} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} />;
  if (f.type === 'date') return <input type="date" className="input" value={value} onChange={(e) => onChange(e.target.value)} />;
  return (
    <div>
    <div className="relative">
      <input
        className={`input ${f.suffix ? 'pr-20' : ''}`}
        inputMode={f.type === 'number' ? 'decimal' : 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={f.placeholder}
        autoComplete="off"
      />
      {f.suffix && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-stone-400">{f.suffix}</span>}
    </div>
    {f.slider && f.type === 'number' && (
      <input
        type="range"
        min={f.slider.min}
        max={f.slider.max}
        step={f.slider.step}
        value={Number.isFinite(parseFloat(value.replace(',', '.'))) ? Math.min(f.slider.max, Math.max(f.slider.min, parseFloat(value.replace(',', '.')))) : f.slider.min}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full accent-emerald-600"
        aria-label={f.label}
      />
    )}
    </div>
  );
}

export function CalculatorForm({ slug, category }: { slug: string; category: CategorySlug }) {
  const [calc, setCalc] = useState<Calc | null>(null);
  useEffect(() => {
    let alive = true;
    loadCalc(category, slug).then((c) => alive && setCalc(c ?? null));
    return () => { alive = false; };
  }, [slug, category]);
  if (!calc) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  return <FormInner calc={calc} />;
}

function FormInner({ calc }: { calc: Calc }) {
  const [values, setValues] = useState<Values>(() => Object.fromEntries(calc.fields.map((f) => [f.id, f.default.startsWith('today') || f.default.startsWith('next') || f.default.startsWith('nth:') || f.default === 'newyear' ? '' : f.default])));
  const [ready, setReady] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next: Values = {};
    for (const f of calc.fields) next[f.id] = params.get(f.id) ?? resolveDefault(f.default);
    setValues(next);
    setReady(true);
  }, [calc]);

  const set = (id: string, v: string) => {
    setValues((prev) => {
      const nv = { ...prev, [id]: v };
      try {
        const p = new URLSearchParams();
        calc.fields.forEach((f) => {
          if (nv[f.id] !== resolveDefault(f.default)) p.set(f.id, nv[f.id]);
        });
        const qs = p.toString();
        window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
      } catch {
        /* ignore */
      }
      return nv;
    });
  };

  const reset = () => {
    setValues(Object.fromEntries(calc.fields.map((f) => [f.id, resolveDefault(f.default)])));
    window.history.replaceState(null, '', window.location.pathname);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const out = useMemo(() => {
    if (!ready || !calc.compute) return null;
    try {
      return calc.compute(values);
    } catch {
      return { error: 'Не удалось выполнить расчёт' };
    }
  }, [values, ready, calc]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="card h-fit min-w-0 space-y-4 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {calc.fields
            .filter((f) => !f.showIf || f.showIf(values))
            .map((f) => (
              <div key={f.id} className={`min-w-0 ${f.wide || f.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                <label className="label">{f.label}</label>
                <Control f={f} value={values[f.id] ?? ''} onChange={(v) => set(f.id, v)} />
                {f.hint && <p className="mt-1 text-xs text-stone-400">{f.hint}</p>}
              </div>
            ))}
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={reset} className="btn"><RotateCcw className="h-4 w-4" /> Сбросить</button>
          <button onClick={share} className="btn">
            {shared ? <Check className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
            {shared ? 'Ссылка скопирована' : 'Поделиться'}
          </button>
        </div>
      </div>
      <div aria-live="polite" className="lg:sticky lg:top-24 lg:self-start">
        {out && ('error' in out ? (
          <div className="card border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">{out.error}</div>
        ) : (
          <ResultView result={out} />
        ))}
      </div>
    </div>
  );
}
