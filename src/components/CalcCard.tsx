import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CalcArt } from './CalcArt';
import type { SearchItem } from '@/lib/calculators';

type Item = Pick<SearchItem, 'slug' | 'title' | 'category' | 'icon'> & { description?: string };

export function CalcCard({ calc }: { calc: Item }) {
  return (
    <Link
      href={`/c/${calc.slug}`}
      className="card group relative flex items-center gap-3 p-3 sm:gap-3.5 sm:p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-900/5 dark:hover:border-emerald-400/40"
    >
      <CalcArt slug={calc.slug} icon={calc.icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-snug sm:text-base">{calc.title}</span>
        {calc.description && <span className="mt-0.5 line-clamp-2 text-sm text-stone-500 max-sm:hidden">{calc.description}</span>}
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-300 transition group-hover:text-emerald-500" />
    </Link>
  );
}
