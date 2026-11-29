import type { Metadata } from 'next';
import { SavedList } from '@/components/HomeLists';
import { buildMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';

export const metadata: Metadata = buildMetadata({
  title: `Избранные калькуляторы и недавно открытые | ${SITE.name}`,
  description: 'Ваши избранные и недавно открытые калькуляторы: быстрый доступ к нужным расчётам. Список хранится только в вашем браузере.',
  keywords: ['избранные калькуляторы', 'недавние калькуляторы'],
  path: '/favorites',
  index: false,
});

export default function FavoritesPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Избранные калькуляторы</h1>
      <SavedList kind="fav" empty="Пока пусто. Нажмите «В избранное» на странице любого калькулятора." />
      <SavedList kind="recent" title="Недавно открывали" />
    </div>
  );
}
