'use client';

import { useState } from 'react';

/** Длинный текст: на узких экранах обрезан с кнопкой «Читать полностью». На десктопе показан целиком. */
export function Collapsible({ children, label = 'Читать полностью' }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className={`relative ${open ? '' : 'max-lg:max-h-36 max-lg:overflow-hidden'}`}>
        {children}
        {!open && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent dark:from-stone-900 lg:hidden" />}
      </div>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 lg:hidden">
          {label} ↓
        </button>
      )}
    </div>
  );
}
