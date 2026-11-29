import { ImageResponse } from 'next/og';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE } from './site';

export const OG_SIZE = { width: 1200, height: 630 };

const font = (w: 500 | 700) => readFileSync(join(process.cwd(), 'src/assets', `onest-${w}.ttf`));

// символы, которых нет в шрифте, заменяем или убираем, чтобы не тянуть шрифт из сети
const clean = (t = '') =>
  t.replace(/₽/g, 'руб.').replace(/[µμ]/g, 'мк').replace(/²/g, '2').replace(/³/g, '3')
    .replace(/[^\u0020-\u007E\u00A0-\u00FF\u0400-\u04FF\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u2022№]/g, '').replace(/\s+/g, ' ').trim();

/** Карточка для соцсетей (Open Graph / Twitter) */
export function ogImage(raw: { title: string; subtitle?: string; badge?: string }) {
  const title = clean(raw.title), subtitle = raw.subtitle ? clean(raw.subtitle) : undefined, badge = raw.badge ? clean(raw.badge) : undefined;
  const size = title.length > 55 ? 52 : title.length > 36 ? 64 : 76;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 70,
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 55%, #0c0a09 100%)', color: '#fff', fontFamily: 'Onest',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: '#34d399', color: '#052e16', fontSize: 44, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="40" height="40" viewBox="0 0 24 24"><path d="M18 5H6l7 7-7 7h12" stroke="#052e16" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div style={{ fontSize: 38, fontWeight: 700 }}>{SITE.name}</div>
          {badge && <div style={{ marginLeft: 'auto', fontSize: 28, fontWeight: 500, padding: '8px 22px', borderRadius: 999, background: 'rgba(255,255,255,0.14)' }}>{badge}</div>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: size, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 32, fontWeight: 500, color: '#a7f3d0', lineHeight: 1.3 }}>{subtitle}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 28, fontWeight: 500, color: '#6ee7b7' }}>Онлайн-калькуляторы · бесплатно · без регистрации</div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Onest', data: font(700), weight: 700, style: 'normal' },
        { name: 'Onest', data: font(500), weight: 500, style: 'normal' },
      ],
    },
  );
}
