import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CALCS, getCalc, related } from '@/lib/calculators';
import { CATEGORIES, getCategory } from '@/lib/categories';
import { CalcRunner } from '@/components/CalcRunner';
import { Collapsible } from '@/components/Collapsible';
import { CalcCard } from '@/components/CalcCard';
import { FavoriteButton } from '@/components/FavoriteButton';
import { RecordView } from '@/components/RecordView';
import { SITE } from '@/lib/site';
import { buildMetadata, calcTitle } from '@/lib/seo';
import { buildExample } from '@/lib/example';
import { AdSlot } from '@/components/AdSlot';
import { CalcArt } from '@/components/CalcArt';

type Props = { params: { slug: string } };

export const dynamicParams = false;
export function generateStaticParams() {
  return CALCS.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const c = getCalc(params.slug);
  if (!c) return {};
  const cat = getCategory(c.category);
  const kw = Array.from(new Set([...c.keywords, c.title.toLowerCase(), `${c.title.toLowerCase()} онлайн`, cat?.short.toLowerCase() ?? '']))
    .filter(Boolean)
    .slice(0, 14);
  return buildMetadata({ title: calcTitle(c.title, c.metaTitle), description: c.description, keywords: kw, path: `/c/${c.slug}` });
}

export default function CalcPage({ params }: Props) {
  const calc = getCalc(params.slug);
  if (!calc) notFound();
  const cat = getCategory(calc.category)!;
  const url = `${SITE.url}/c/${calc.slug}`;
  const inputs = calc.fields.filter((f) => f.type !== 'select' || (f.options?.length ?? 0) > 0);

  const faq = calc.faq ?? [];
  const ex = buildExample(calc);
  const ld: object[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: calc.title,
      description: calc.description,
      url,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      inLanguage: 'ru',
      isAccessibleForFree: true,
      keywords: calc.keywords.join(', '),
      author: { '@type': 'Organization', name: SITE.name, url: SITE.url },
      publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Главная', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: cat.title, item: `${SITE.url}/category/${cat.slug}` },
        { '@type': 'ListItem', position: 3, name: calc.title, item: url },
      ],
    },
  ];
  if (faq.length)
    ld.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });

  return (
    <div className="space-y-8 sm:space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <RecordView slug={calc.slug} />

      <div>
        <nav className="mb-2 truncate text-xs text-stone-500 sm:mb-3 sm:text-sm" aria-label="Хлебные крошки">
          <Link href="/" className="hover:text-emerald-600">Главная</Link> <span>/</span>{' '}
          <Link href={`/category/${cat.slug}`} className="hover:text-emerald-600">{cat.title}</Link>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <CalcArt slug={calc.slug} icon={calc.icon} className="h-12 w-12 sm:h-16 sm:w-16" iconClass="h-6 w-6 sm:h-8 sm:w-8" />
            <h1 className="max-w-3xl text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">{calc.h1}</h1>
          </div>
          <FavoriteButton slug={calc.slug} />
        </div>
        <p className="mt-2 max-w-3xl text-sm text-stone-600 dark:text-stone-400 sm:mt-3 sm:text-lg">{calc.description}</p>
      </div>

      <CalcRunner slug={calc.slug} kind={calc.kind} category={calc.category} />

      {/* Реклама: под калькулятором, перед текстом */}
      <AdSlot />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="space-y-4 sm:space-y-8">
          <section className="card prose-calc p-4 sm:p-8">
            <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:text-2xl">О калькуляторе «{calc.title}»</h2>
            <Collapsible>
              <p>{calc.about}</p>
              {calc.article?.map((p, i) => <p key={i}>{p}</p>)}
            </Collapsible>
          </section>

          {calc.formula && (
            <section className="card p-4 sm:p-8">
              <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:text-2xl">Формула и метод расчёта</h2>
              <p className="rounded-xl bg-stone-100 p-4 font-mono text-sm leading-relaxed dark:bg-white/5">{calc.formula}</p>
            </section>
          )}

          {inputs.length > 0 && (
            <section className="card prose-calc p-4 sm:p-8">
              <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:text-2xl">Как пользоваться</h2>
              <Collapsible label="Показать подробнее">
              <p>
                Введите значения в поля слева — результат пересчитывается сразу, кнопку «Рассчитать» нажимать не нужно. Вот что означает каждое поле:
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-stone-600 dark:text-stone-300">
                {inputs.map((f) => (
                  <li key={f.id}>
                    <strong className="text-stone-900 dark:text-stone-100">{f.label}</strong>
                    {f.suffix ? ` (${f.suffix})` : ''}
                    {f.hint ? ` — ${f.hint}` : f.type === 'select' && f.options ? ` — на выбор: ${f.options.map((o) => o.label).join(', ')}` : ''}
                  </li>
                ))}
              </ul>
              <p className="mt-3">
                Чтобы сохранить или отправить расчёт, нажмите «Поделиться»: введённые значения запишутся в адрес страницы. Результат можно скопировать, а таблицы — выгрузить в CSV.
              </p>
              </Collapsible>
            </section>
          )}

          {ex && (
            <section className="card prose-calc p-4 sm:p-8">
              <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:text-2xl">Пример расчёта</h2>
              <Collapsible label="Показать пример">
                <p>
                  Возьмём значения, с которых калькулятор «{calc.title}» открывается по умолчанию. Исходные данные:
                </p>
                <ul className="list-disc space-y-1 pl-5 text-stone-600 dark:text-stone-300">
                  {ex.inputs.map((i) => (
                    <li key={i.label}>
                      {i.label}: <strong className="text-stone-900 dark:text-stone-100">{i.value}</strong>
                    </li>
                  ))}
                </ul>
                <p className="mt-3">При этих данных получаем:</p>
                <ul className="list-disc space-y-1 pl-5 text-stone-600 dark:text-stone-300">
                  {ex.items.map((i) => (
                    <li key={i.label}>
                      {i.label}: <strong className="text-stone-900 dark:text-stone-100">{i.value}</strong>
                    </li>
                  ))}
                </ul>
                <p className="mt-3">
                  Измените любое поле выше, и результат пересчитается сразу.
                  {ex.extras.length > 0 && ` Под результатом калькулятор показывает также ${ex.extras.join(', ')}.`}
                </p>
              </Collapsible>
            </section>
          )}

          {faq.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:mb-4 sm:text-2xl">Частые вопросы</h2>
              <div className="space-y-2 sm:space-y-3">
                {faq.map((f) => (
                  <details key={f.q} className="card group p-3 sm:p-4">
                    <summary className="cursor-pointer font-semibold">{f.q}</summary>
                    <p className="mt-2 text-stone-600 dark:text-stone-300">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <h2 className="text-lg font-bold">Похожие калькуляторы</h2>
          {related(calc, 5).map((c, i) => (
            <div key={c.slug} className={i >= 3 ? 'max-sm:hidden' : ''}>
              <CalcCard calc={c} />
            </div>
          ))}
          <Link href={`/category/${cat.slug}`} className="block text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400">
            Все калькуляторы раздела →
          </Link>
        </aside>
      </div>
      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Другие разделы</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.slug !== cat.slug).map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="chip">
              <CalcArt slug={`cat-${c.slug}`} icon={c.icon} className="h-5 w-5" iconClass="h-3 w-3" rounded="rounded-md" />
              {c.title}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
