import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

/** Манифест веб-приложения: сайт можно установить в браузере (Chrome, Edge, Яндекс Браузер, Android) и запускать как приложение. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: `${SITE.name} — онлайн-калькуляторы`,
    short_name: 'CalcService',
    description: SITE.description,
    lang: 'ru',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#fafaf9',
    theme_color: '#4f46e5',
    categories: ['utilities', 'productivity', 'finance', 'education'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Ипотечный калькулятор', short_name: 'Ипотека', url: '/c/ipotechnyj-kalkulyator', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Зарплата на руки и НДФЛ', short_name: 'НДФЛ', url: '/c/ndfl-zarplata-na-ruki', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Калькулятор процентов', short_name: 'Проценты', url: '/c/kalkulyator-procentov', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Избранные калькуляторы', short_name: 'Избранное', url: '/favorites', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
