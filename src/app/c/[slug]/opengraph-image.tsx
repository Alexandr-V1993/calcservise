import { ogImage, OG_SIZE } from '@/lib/og';
import { CALCS, getCalc } from '@/lib/calculators';
import { getCategory } from '@/lib/categories';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Онлайн-калькулятор';

export function generateStaticParams() {
  return CALCS.map((c) => ({ slug: c.slug }));
}

export default function Image({ params }: { params: { slug: string } }) {
  const c = getCalc(params.slug);
  if (!c) return ogImage({ title: 'Калькулятор' });
  return ogImage({ title: c.h1.length > 80 ? c.title : c.h1, subtitle: c.description.length > 130 ? c.description.slice(0, 127).replace(/\s+\S*$/, '') + '…' : c.description, badge: getCategory(c.category)?.short });
}
