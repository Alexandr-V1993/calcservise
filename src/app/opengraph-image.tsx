import { ogImage, OG_SIZE } from '@/lib/og';
import { CALCS } from '@/lib/calculators';
import { SITE } from '@/lib/site';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = `${SITE.name} — ${SITE.tagline}`;

export default function Image() {
  return ogImage({ title: 'Любой расчёт — за секунду', subtitle: 'Кредиты, налоги, здоровье, ремонт, авто и многое другое', badge: `${CALCS.length} калькуляторов` });
}
