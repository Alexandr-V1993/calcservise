'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { CalcArt } from './CalcArt';
import { useIndex } from '@/lib/useIndex';
import { categoryTitle } from '@/lib/categories';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

export function SearchPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const items = useIndex(open);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('open-search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('open-search', onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const tokens = norm(q).split(/\s+/).filter(Boolean);
    if (!tokens.length) return items.slice(0, 8);
    return items
      .map((it) => {
        const title = norm(it.title);
        const kw = it.keywords.map(norm).join(' ');
        let score = 0;
        for (const t of tokens) {
          if (title.startsWith(t)) score += 6;
          else if (title.includes(t)) score += 4;
          else if (kw.includes(t)) score += 2;
          else return { it, score: 0 };
        }
        return { it, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.it)
      .slice(0, 10);
  }, [q, items]);

  const go = (slug: string) => {
    setOpen(false);
    router.push(`/c/${slug}`);
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/50 p-4 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div
        className="card w-full max-w-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Поиск калькуляторов"
      >
        <div className="flex items-center gap-3 border-b border-stone-200 px-4 dark:border-white/10">
          <Search className="h-5 w-5 text-stone-400" />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIdx((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIdx((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && results[idx]) go(results[idx].slug);
            }}
            placeholder="Найти калькулятор: ипотека, ИМТ, НДС…"
            className="w-full bg-transparent py-4 text-base outline-none placeholder:text-stone-400"
          />
          <kbd className="rounded border border-stone-200 px-1.5 py-0.5 text-xs text-stone-400 dark:border-white/10">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-stone-500">Ничего не найдено</li>}
          {results.map((r, i) => (
            <li key={r.slug}>
              <button
                onClick={() => go(r.slug)}
                onMouseEnter={() => setIdx(i)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${i === idx ? 'bg-emerald-50 dark:bg-emerald-500/15' : ''}`}
              >
                <CalcArt slug={r.slug} icon={r.icon} className="h-9 w-9" iconClass="h-4 w-4" />
                <span className="flex-1">
                  <span className="block text-sm font-medium">{r.title}</span>
                  <span className="block text-xs text-stone-500">{categoryTitle(r.category)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function SearchButton({ className = '' }: { className?: string }) {
  return (
    <button onClick={() => window.dispatchEvent(new Event('open-search'))} className={`btn gap-3 ${className}`} aria-label="Поиск">
      <Search className="h-4 w-4" />
      <span className="hidden text-stone-500 sm:inline">Поиск</span>
      <kbd className="hidden rounded border border-stone-200 px-1.5 text-xs text-stone-400 dark:border-white/10 md:inline">⌘K</kbd>
    </button>
  );
}
