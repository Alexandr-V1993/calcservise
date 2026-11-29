'use client';

import { Search } from 'lucide-react';

export function SearchTrigger() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('open-search'))}
      className="group flex w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-4 text-left text-lg shadow-lg shadow-emerald-900/5 transition hover:border-emerald-400 hover:shadow-xl dark:border-white/10 dark:bg-stone-900"
    >
      <Search className="h-5 w-5 text-stone-400 group-hover:text-emerald-500" />
      <span className="flex-1 text-stone-400">Найти калькулятор: ипотека, ИМТ, НДС, плитка…</span>
      <kbd className="hidden rounded-md border border-stone-200 px-2 py-0.5 text-xs text-stone-400 sm:block dark:border-white/10">⌘ K</kbd>
    </button>
  );
}
