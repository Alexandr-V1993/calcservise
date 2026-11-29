'use client';

import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { Result } from '@/lib/types';
import { fmt } from '@/lib/format';
import { Plot } from './Plot';

const COLORS = ['#10b981', '#f59e0b', '#0ea5e9', '#ec4899'];

function Donut({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!(total > 0)) return null;
  const R = 42;
  const C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 100 100" className="h-36 w-36 -rotate-90" role="img" aria-label="Диаграмма">
        <circle cx="50" cy="50" r={R} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="14" />
        {data.map((d, i) => {
          const len = (d.value / total) * C;
          const el = (
            <circle
              key={d.label}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              stroke={COLORS[i % COLORS.length]}
              strokeWidth="14"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-acc}
            />
          );
          acc += len;
          return el;
        })}
      </svg>
      <ul className="space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="text-stone-600 dark:text-stone-300">{d.label}</span>
            <span className="font-semibold">{fmt((d.value / total) * 100, 1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ResultView({ result }: { result: Result }) {
  const [copied, setCopied] = useState(false);
  const [all, setAll] = useState(false);
  const [copiedPre, setCopiedPre] = useState(false);
  const copyPre = async () => {
    try {
      await navigator.clipboard.writeText(result.pre?.text ?? '');
      setCopiedPre(true);
      setTimeout(() => setCopiedPre(false), 1500);
    } catch {
      /* ignore */
    }
  };
  const rows = result.table?.rows ?? [];
  const shown = all ? rows : rows.slice(0, 12);

  const copy = async () => {
    const text = result.items.map((i) => `${i.label}: ${i.value}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const csv = () => {
    if (!result.table) return;
    const body = [result.table.columns, ...result.table.rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'raschet.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-up space-y-5">
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-600 p-5 text-white">
          {result.items
            .filter((i) => i.big)
            .map((i) => (
              <div key={i.label} className="mb-1 last:mb-0">
                <p className="text-sm text-white/75">{i.label}</p>
                <p className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{i.value}</p>
              </div>
            ))}
          {!result.items.some((i) => i.big) && result.items[0] && (
            <div>
              <p className="text-sm text-white/75">{result.items[0].label}</p>
              <p className="text-2xl font-bold">{result.items[0].value}</p>
            </div>
          )}
        </div>
        <dl className="divide-y divide-stone-100 dark:divide-white/5">
          {result.items
            .filter((i) => (result.items.some((x) => x.big) ? !i.big : i !== result.items[0]))
            .map((i) => (
              <div key={i.label} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
                <dt className="text-stone-500">{i.label}</dt>
                <dd className="text-right font-semibold">{i.value}</dd>
              </div>
            ))}
        </dl>
        <div className="flex gap-2 border-t border-stone-100 p-3 dark:border-white/5">
          <button onClick={copy} className="btn">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Скопировано' : 'Копировать'}
          </button>
        </div>
      </div>

      {result.pre && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <h3 className="font-semibold">{result.pre.title ?? 'Результат'}</h3>
            <button onClick={copyPre} className="btn !py-1.5">
              {copiedPre ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              {copiedPre ? 'Скопировано' : 'Копировать'}
            </button>
          </div>
          <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words border-t border-stone-100 bg-stone-50 p-4 font-mono text-[13px] leading-relaxed dark:border-white/5 dark:bg-stone-900/60">{result.pre.text}</pre>
        </div>
      )}

      {result.note && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">{result.note}</p>}

      {result.swatches && (
        <div className="card grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
          {result.swatches.map((w) => (
            <div key={w.label} className="min-w-0">
              <div className="h-14 rounded-xl border border-stone-200 dark:border-white/10" style={{ background: w.color }} />
              <div className="mt-1.5 truncate text-xs text-stone-500">{w.label}</div>
              <div className="text-sm font-semibold uppercase">{w.color}</div>
            </div>
          ))}
        </div>
      )}

      {result.plot && (
        <div className="card p-4 sm:p-5">
          <Plot plot={result.plot} />
        </div>
      )}

      {result.chart && (
        <div className="card p-5">
          <Donut data={result.chart} />
        </div>
      )}

      {result.table && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <h3 className="font-semibold">{result.table.title ?? 'Таблица'}</h3>
            <button onClick={csv} className="btn !py-1.5">
              <Download className="h-4 w-4" /> CSV
            </button>
          </div>
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="sticky top-0 bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500 dark:bg-stone-900">
                <tr>
                  {result.table.columns.map((c) => (
                    <th key={c} className="px-4 py-2.5 font-medium">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((r, i) => (
                  <tr key={i} className="border-t border-stone-100 dark:border-white/5">
                    {r.map((c, j) => (
                      <td key={j} className="whitespace-nowrap px-4 py-2">{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 12 && (
            <button onClick={() => setAll(!all)} className="w-full border-t border-stone-100 py-3 text-sm font-medium text-emerald-600 hover:bg-stone-50 dark:border-white/5 dark:text-emerald-400 dark:hover:bg-white/5">
              {all ? 'Свернуть' : `Показать все строки (${rows.length})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
