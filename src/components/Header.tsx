import Link from "next/link";
import { Star } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { InstallButton } from "./InstallButton";
import { SearchButton } from "./SearchPalette";
import { MobileMenu } from "./MobileMenu";
import { DesktopMenu } from "./DesktopMenu";
import { CATEGORIES } from "@/lib/categories";
import { byCategory } from "@/lib/calculators";
import { SITE } from "@/lib/site";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-stone-50/90 backdrop-blur-xl dark:border-white/10 dark:bg-stone-950/90">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-4">
        <MobileMenu
          cats={CATEGORIES.map((c) => ({
            slug: c.slug,
            short: c.short,
            icon: c.icon,
            tone: c.tone,
            count: byCategory(c.slug).length,
          }))}
        />
        <Link
          href="/"
          className="flex items-center gap-2.5 font-extrabold tracking-tight"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-stone-900 text-emerald-400 dark:bg-emerald-500 dark:text-stone-950">
            <span className="text-lg leading-none">∑</span>
          </span>
          <span className="text-lg">{SITE.name}</span>
        </Link>

        <nav
          className="ml-4 hidden items-center gap-0.5 lg:flex"
          aria-label="Разделы"
        >
          <DesktopMenu
            cats={CATEGORIES.map((c) => ({
              slug: c.slug,
              short: c.short,
              icon: c.icon,
              tone: c.tone,
              count: byCategory(c.slug).length,
            }))}
          />
          {CATEGORIES.slice(0, 4).map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="rounded-lg px-3 py-2 text-sm text-stone-600 transition hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-white/5"
            >
              {c.short}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchButton />
          <Link href="/favorites" className="btn !p-2.5" aria-label="Избранное">
            <Star className="h-4 w-4" />
          </Link>
          {/* <InstallButton /> */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
