/**
 * ВСЕ НАСТРОЙКИ МЕТРИКИ И РЕКЛАМЫ — В ЭТОМ ФАЙЛЕ.
 * Поменял значение здесь — оно подхватится на всём сайте (layout, Analytics, AdSlot).
 */
import { SITE } from "./site";

/* ---------- Яндекс.Метрика ---------- */
export const YM_ID = 114893750;

/* ---------- Коды подтверждения сайта (мета-теги в <head> всех страниц) ---------- */
export const YANDEX_VERIFICATION = "d067f75fa631c0e8";
export const GOOGLE_VERIFICATION =
  "qV3T2i9rz90yU9i3JS37fAWLhrNOukktTqnnpapGaX0";

/* ---------- Яндекс.РСЯ: форматы поверх страницы (нижняя панель и полноэкранная реклама) ---------- */
export const AD_BLOCKS = [
  { blockId: "R-A-15294868-5", type: "floorAd", platform: "desktop" },
  { blockId: "R-A-15294868-4", type: "floorAd", platform: "touch" },
  { blockId: "R-A-15294868-3", type: "fullscreen", platform: "desktop" },
  { blockId: "R-A-15294868-2", type: "fullscreen", platform: "touch" },
];

/**
 * Баннер В СТРАНИЦЕ: на странице калькулятора он стоит под калькулятором и перед текстом.
 * Создайте в кабинете РСЯ блок (например «Адаптивный баннер»), впишите его номер сюда — баннер появится сам.
 * Пока пусто — место под баннер не занимается. Пример: 'R-A-15294868-1'
 */
export const INLINE_AD_BLOCK_ID = "";

/* ---------- Где включать счётчик и рекламу ---------- */
// Только на боевом домене (не на localhost и тестовых адресах): иначе Яндекс отвечает PAGE_DISABLED,
// а статистика засоряется тестовыми визитами. Нужен ещё один адрес для проверки — добавьте в EXTRA_HOSTS.
const SITE_HOST = (() => {
  try {
    return new URL(SITE.url).hostname.replace(/^www\./, "");
  } catch {
    return "calcservice.ru";
  }
})();
export const EXTRA_HOSTS: string[] = [];
export const isProdHost = (h?: string): boolean =>
  !!h &&
  (h === SITE_HOST || h === "www." + SITE_HOST || EXTRA_HOSTS.includes(h));

/** Аварийный выключатель: NEXT_PUBLIC_ADS=off в .env — отключает и рекламу, и Метрику */
export const ANALYTICS_ENABLED = process.env.NEXT_PUBLIC_ADS !== "off";
