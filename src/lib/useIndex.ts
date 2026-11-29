'use client';
import { useEffect, useState } from 'react';
import type { CategorySlug } from './types';

export type IndexItem = { slug: string; title: string; description: string; category: CategorySlug; icon: string; keywords: string[] };
let cache: IndexItem[] | null = null;
let pending: Promise<IndexItem[]> | null = null;

export function loadIndex(): Promise<IndexItem[]> {
  if (cache) return Promise.resolve(cache);
  pending ??= fetch('/search-index.json').then((r) => r.json()).then((d: IndexItem[]) => (cache = d));
  return pending;
}

export function useIndex(enabled = true): IndexItem[] {
  const [items, setItems] = useState<IndexItem[]>(cache ?? []);
  useEffect(() => {
    if (!enabled || cache) { if (cache) setItems(cache); return; }
    let alive = true;
    loadIndex().then((d) => alive && setItems(d)).catch(() => {});
    return () => { alive = false; };
  }, [enabled]);
  return items;
}
