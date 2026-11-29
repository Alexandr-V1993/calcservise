'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

/** Кнопка «Установить»: появляется, когда браузер разрешает установку; на iPhone показывает подсказку. */
export function InstallButton() {
  const [ev, setEv] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    if (standalone) return;
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); };
    const onInstalled = () => { setEv(null); setIos(false); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  if (!ev && !ios) return null;
  const click = async () => {
    if (!ev) return setHint((h) => !h);
    await ev.prompt();
    await ev.userChoice;
    setEv(null);
  };
  return (
    <div className="relative">
      <button type="button" onClick={click} className="btn !px-2.5 sm:!px-3.5" aria-label="Установить приложение" title="Установить как приложение">
        <Download className="h-4 w-4" />
        <span className="hidden lg:inline">Установить</span>
      </button>
      {hint && (
        <div className="card absolute right-0 top-full z-50 mt-2 w-64 p-3 text-sm text-stone-600 shadow-xl dark:text-stone-300">
          Нажмите «Поделиться» в Safari и выберите «На экран “Домой”» — сайт появится как приложение.
        </div>
      )}
    </div>
  );
}
