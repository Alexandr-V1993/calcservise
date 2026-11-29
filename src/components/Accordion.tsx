'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Раскрывающийся блок: на широких экранах открыт, на узких свёрнут (контент остаётся в HTML). */
export function Accordion({ title, children, id, className = '' }: { title: React.ReactNode; children: React.ReactNode; id?: string; className?: string }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (window.matchMedia('(max-width: 1023px)').matches) setOpen(false);
  }, []);
  const toggle = () => {
    if (window.matchMedia('(max-width: 1023px)').matches) setOpen((o) => !o);
  };
  return (
    <section className={className}>
      <div
        className="flex w-full cursor-pointer items-center justify-between gap-3 py-1 lg:cursor-default"
        onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) toggle(); }}
      >
        <div id={id} className="min-w-0 flex-1">{title}</div>
        <button type="button" aria-expanded={open} aria-controls={id ? `${id}-body` : undefined} aria-label={open ? 'Свернуть' : 'Развернуть'} className="shrink-0 rounded-lg p-1 text-stone-400 lg:hidden" onClick={(e) => { e.stopPropagation(); toggle(); }}>
          <ChevronDown className={`h-5 w-5 transition ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div id={id ? `${id}-body` : undefined} className={open ? 'mt-3 block' : 'hidden'}>{children}</div>
    </section>
  );
}
