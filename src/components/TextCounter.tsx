'use client';

import { useState } from 'react';
import { fmt } from '@/lib/format';

export function TextCounter() {
  const [t, setT] = useState('');
  const words = (t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
  const sentences = (t.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || []).filter((s) => s.trim()).length;
  const paragraphs = t.split(/\n\s*\n/).filter((s) => s.trim()).length;
  const stats: [string, string][] = [
    ['Символов', fmt(t.length, 0)],
    ['Без пробелов', fmt(t.replace(/\s/g, '').length, 0)],
    ['Слов', fmt(words, 0)],
    ['Предложений', fmt(sentences, 0)],
    ['Абзацев', fmt(paragraphs, 0)],
    ['Время чтения', words ? `${Math.max(1, Math.round(words / 180))} мин` : '0 мин'],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="card p-4">
            <p className="text-xs text-stone-400">{k}</p>
            <p className="text-2xl font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </div>
      <textarea className="input min-h-[240px]" placeholder="Вставьте или введите текст…" value={t} onChange={(e) => setT(e.target.value)} />
    </div>
  );
}
