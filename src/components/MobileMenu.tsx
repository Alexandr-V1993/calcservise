'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, X } from 'lucide-react';
import { CalcArt } from './CalcArt';

type Cat = { slug: string; short: string; icon: string; tone: string; count: number };

export function MobileMenu({ cats }: { cats: Cat[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" className="btn !p-2.5" aria-label="Все калькуляторы" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="h-4 w-4" />
      </button>
      {open && mounted && createPortal(
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-white p-4 dark:bg-stone-950" role="dialog" aria-modal="true" aria-label="Разделы">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-lg font-extrabold">Все калькуляторы</p>
            <button type="button" className="btn !p-2.5" aria-label="Закрыть" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {cats.map((c) => (
              <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-2.5 dark:border-white/10 dark:bg-stone-900">
                <CalcArt slug={`cat-${c.slug}`} icon={c.icon} className="h-8 w-8" iconClass="h-4 w-4" rounded="rounded-lg" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{c.short}</span>
                  <span className="block text-xs text-stone-500">{c.count}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
