'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { ANALYTICS_ENABLED, YM_ID, isProdHost } from '@/lib/analytics';

type YmWindow = Window & { ym?: (id: number, action: string, ...args: unknown[]) => void };

/** Яндекс.Метрика и загрузчик Яндекс.РСЯ. Настройки — в src/lib/analytics.ts. Подключается один раз в layout. */
export function Analytics() {
  const pathname = usePathname();
  const first = useRef(true);
  const [on, setOn] = useState(false);

  // Включаем только на боевом домене
  useEffect(() => setOn(ANALYTICS_ENABLED && isProdHost(window.location.hostname)), []);

  // Первый просмотр отправляет сам init; дальше — каждый переход между страницами без перезагрузки
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    (window as YmWindow).ym?.(YM_ID, 'hit', window.location.href, { title: document.title });
  }, [pathname]);

  return (
    <>
      {on && (
        <>
          <Script id="yandex-metrika" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            (function(m,e,t,r,i,k,a){
              m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
              m[i].l=1*new Date();
              for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
              k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
            })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=${YM_ID}', 'ym');
            ym(${YM_ID}, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
          `}</Script>
          <Script id="yandex-ads-init" strategy="afterInteractive">{`window.yaContextCb = window.yaContextCb || [];`}</Script>
          <Script id="yandex-ads" src="https://yandex.ru/ads/system/context.js" strategy="afterInteractive" async />
        </>
      )}
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://mc.yandex.ru/watch/${YM_ID}`} style={{ position: 'absolute', left: '-9999px' }} alt="" />
        </div>
      </noscript>
    </>
  );
}
