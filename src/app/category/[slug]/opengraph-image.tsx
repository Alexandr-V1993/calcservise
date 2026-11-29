import { ogImage, OG_SIZE } from '@/lib/og';
import { CATEGORIES, getCategory } from '@/lib/categories';
import { byCategory } from '@/lib/calculators';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Раздел калькуляторов';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export default function Image({ params }: { params: { slug: string } }) {
  const c = getCategory(params.slug);
  if (!c) return ogImage({ title: 'Калькуляторы' });
  return ogImage({ title: `${c.title}: калькуляторы онлайн`, subtitle: c.description, badge: `${byCategory(c.slug).length} калькуляторов` });
}
