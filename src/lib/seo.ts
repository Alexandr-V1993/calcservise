import type { Metadata } from 'next';
import { SITE } from './site';

export const AUTHOR = { name: SITE.name, url: SITE.url };

type Opts = {
  title: string;
  description: string;
  keywords: string[];
  path: string;
  index?: boolean;
  type?: 'website' | 'article';
};

/** Единая сборка метаданных: title, description, keywords, robots, author, publisher, lang, canonical, OG, Twitter */
export function buildMetadata({ title, description, keywords, path, index = true, type = 'website' }: Opts): Metadata {
  const url = `${SITE.url}${path}`;
  return {
    title: { absolute: title },
    description,
    keywords,
    authors: [{ name: SITE.name, url: SITE.url }],
    creator: SITE.name,
    publisher: SITE.name,
    applicationName: SITE.name,
    category: 'calculators',
    alternates: { canonical: url, languages: { ru: url, 'x-default': url } },
    robots: index
      ? { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1 } }
      : { index: false, follow: false },
    openGraph: { title, description, url, siteName: SITE.name, locale: SITE.locale, type },
    twitter: { card: 'summary_large_image', title, description },
    other: { 'content-language': 'ru', language: 'ru' },
  };
}

/** Заголовок страницы калькулятора: 45–65 символов, уникален за счёт названия */
export function calcTitle(title: string, metaTitle?: string): string {
  if (metaTitle) return metaTitle;
  const variants = [`${title} онлайн — рассчитать бесплатно | ${SITE.name}`, `${title} онлайн | ${SITE.name}`];
  return variants.find((v) => v.length <= 65) ?? variants[1];
}
