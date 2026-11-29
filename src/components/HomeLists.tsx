'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { clearRecent, getFavorites, getRecent, removeRecent, toggleFavorite } from '@/lib/storage';
import { useIndex } from '@/lib/useIndex';
import { CalcCard } from './CalcCard';

export function SavedList({ kind, title, empty, limit }: { kind: 'fav' | 'recent'; title?: string; empty?: string; limit?: number }) {
  const [slugs, setSlugs] = useState<string[] | null>(null);
  useEffect(() => {
    const sync = () => setSlugs(kind === 'fav' ? getFavorites() : getRecent());
    sync();
    window.addEventListener('calc-storage', sync);
    return () => window.removeEventListener('calc-storage', sync);
  }, [kind]);
  const index = useIndex(!!slugs?.length);
  if (slugs === null) return null;
  const calcs = slugs.map((s) => index.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => !!c).slice(0, limit ?? 100);
  if (!calcs.length) return empty ? <p className="text-stone-500">{empty}</p> : null;
  return (
    <section>
      {(title || kind === 'recent') && (
        <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
          <h2 className="text-xl font-bold">{title}</h2>
          {kind === 'recent' && (
            <button type="button" onClick={clearRecent} className="text-sm font-medium text-stone-500 hover:text-rose-600 dark:hover:text-rose-400">
              Очистить
            </button>
          )}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {calcs.map((c) => (
          <div key={c.slug} className="flex flex-col gap-1">
            {kind === 'fav' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => toggleFavorite(c.slug)}
                  aria-label={`Убрать «${c.title}» из избранного`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" /> Убрать
                </button>
              </div>
            )}
            <CalcCard calc={c} />
          </div>
        ))}
      </div>
    </section>
  );
}
