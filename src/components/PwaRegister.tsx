'use client';

import { useEffect } from 'react';

/** Регистрирует сервис-воркер (только в боевой сборке), чтобы сайт устанавливался и работал офлайн. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
