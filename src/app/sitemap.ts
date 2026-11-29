import type { MetadataRoute } from 'next';
import { CALCS } from '@/lib/calculators';
import { CATEGORIES } from '@/lib/categories';
import { SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE.url, lastModified: now, priority: 1 },
    ...CATEGORIES.map((c) => ({ url: `${SITE.url}/category/${c.slug}`, lastModified: now, priority: 0.7 })),
    ...CALCS.map((c) => ({ url: `${SITE.url}/c/${c.slug}`, lastModified: now, priority: c.popular ? 0.9 : 0.8 })),
  ];
}
