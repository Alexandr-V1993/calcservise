'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { CalcArt } from './CalcArt';

type Cat = { slug: string; short: string; icon: string; tone: string; count: number };

/** Выпадающее меню «Все калькуляторы»: открывается по наведению/клику, закрывается при переходе и клике вне меню */
export function DesktopMenu({ cats }: { cats: Cat[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-200/60 dark:text-stone-200 dark:hover:bg-white/5"
      >
        Все калькуляторы <ChevronDown className={`h-4 w-4 opacity-60 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`absolute left-0 top-full w-[760px] pt-2 transition ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}>
        <div className="card grid max-h-[70vh] grid-cols-3 gap-1 overflow-y-auto !bg-white p-3 shadow-2xl ring-1 ring-black/5 dark:!bg-stone-900 dark:ring-white/10">
          {cats.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-stone-100 dark:hover:bg-white/5">
              <CalcArt slug={`cat-${c.slug}`} icon={c.icon} className="h-9 w-9" iconClass="h-4 w-4" rounded="rounded-lg" />
              <span>
                <span className="block text-sm font-semibold">{c.short}</span>
                <span className="block text-xs text-stone-500">{c.count} калькуляторов</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
