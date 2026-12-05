import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { popularCalcs } from "@/lib/calculators";
import { SITE } from "@/lib/site";

const linkCls =
  "inline-block py-1 text-sm text-stone-600 transition hover:text-emerald-600 dark:text-stone-400 dark:hover:text-emerald-400";

/** Подвал: на телефоне колонки списков в две строки, на планшете и ПК — до четырёх колонок; всегда прижат к низу страницы. */
export function Footer() {
  const pop = popularCalcs().slice(0, 7);
  const cats = CATEGORIES.slice(0, 10);
  return (
    <footer className="mt-auto shrink-0 border-t border-stone-200 bg-white/70 pb-[env(safe-area-inset-bottom)] dark:border-white/10 dark:bg-stone-950">
      <div className="mx-auto grid max-w-6xl gap-x-6 gap-y-8 px-4 py-8 sm:py-10 lg:grid-cols-[1.3fr_1fr_1fr_0.8fr]">
        <div className="max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-extrabold tracking-tight"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-stone-900 text-lg leading-none text-emerald-400 dark:bg-emerald-500 dark:text-stone-950">
              ∑
            </span>
            <span className="text-lg">{SITE.name}</span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-stone-500">
            {SITE.tagline}. Бесплатно, без регистрации: расчёты выполняются
            прямо в вашем браузере.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:col-span-3 lg:grid-cols-[1fr_1fr_0.8fr]">
          <nav aria-label="Разделы" className="min-w-0">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
              Разделы
            </p>
            <ul>
              {cats.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className={linkCls}>
                    {c.short}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/#catalog"
                  className={`${linkCls} font-medium !text-emerald-600 dark:!text-emerald-400`}
                >
                  Все разделы →
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Популярные калькуляторы" className="min-w-0">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
              Популярные
            </p>
            <ul>
              {pop.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/c/${c.slug}`}
                    className={`${linkCls} break-words`}
                  >
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      <div className="border-t border-stone-200 dark:border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-4 text-center text-xs leading-relaxed text-stone-500 sm:text-left">
          © {new Date().getFullYear()} {SITE.name}. Результаты носят справочный
          характер и не являются финансовой, налоговой, юридической или
          медицинской консультацией.
        </p>
      </div>
    </footer>
  );
}
