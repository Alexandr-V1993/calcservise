'use client';

import { useEffect } from 'react';
import { ANALYTICS_ENABLED, AD_BLOCKS, INLINE_AD_BLOCK_ID, isProdHost } from '@/lib/analytics';

type AdWindow = Window & {
  yaContextCb?: Array<() => void>;
  Ya?: { Context: { AdvManager: { render: (opts: Record<string, unknown>) => void } } };
};

const CONTAINER = 'ya-inline-ad';
let pageBlocksStarted = false;

/**
 * Рекламное место: стоит под калькулятором, перед текстом страницы.
 * Номера блоков меняются в src/lib/analytics.ts. Работает только на боевом домене.
 */
export function AdSlot() {
  useEffect(() => {
    if (!ANALYTICS_ENABLED || !isProdHost(window.location.hostname)) return;
    const w = window as AdWindow;
    w.yaContextCb = w.yaContextCb || [];
    const render = (opts: Record<string, unknown>) => w.yaContextCb!.push(() => w.Ya?.Context.AdvManager.render(opts));
    if (!pageBlocksStarted) {
      pageBlocksStarted = true; // нижняя панель и полноэкранный формат — один раз за загрузку сайта
      AD_BLOCKS.forEach(render);
    }
    if (INLINE_AD_BLOCK_ID) render({ blockId: INLINE_AD_BLOCK_ID, renderTo: CONTAINER });
  }, []);

  return INLINE_AD_BLOCK_ID ? <div id={CONTAINER} className="min-h-[100px] w-full overflow-hidden" /> : null;
}
