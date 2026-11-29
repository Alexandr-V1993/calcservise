'use client';

import { useEffect, useState } from 'react';

export type RatesData = { source: string; date: string | null; updated?: string; rates: Record<string, { name: string; rate: number }> };

/** Всегда свежие курсы: без кеша, обновление каждые 5 минут и при возврате на вкладку. */
export function useRates(): RatesData | null {
  const [d, setD] = useState<RatesData | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch(`/api/rates?t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((x) => alive && setD(x))
        .catch(() => {});
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    const vis = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return d;
}

/** «2026-11-23» → «23.11.2026» без сдвига часовых поясов */
export const ratesDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');
export const isCbr = (s: string) => s === 'cbr' || s === 'cbr-json';
