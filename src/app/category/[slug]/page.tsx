import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CATEGORIES, getCategory } from '@/lib/categories';
import { byCategory } from '@/lib/calculators';
import { Collapsible } from '@/components/Collapsible';
import { CalcCard } from '@/components/CalcCard';
import { CalcArt } from '@/components/CalcArt';
import { buildMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';

type Props = { params: { slug: string } };

export const dynamicParams = false;
export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const c = getCategory(params.slug);
  if (!c) return {};
  return buildMetadata({ title: c.metaTitle, description: c.metaDescription, keywords: c.keywords, path: `/category/${c.slug}` });
}

export default function CategoryPage({ params }: Props) {
  const cat = getCategory(params.slug);
  if (!cat) notFound();
  const calcs = byCategory(cat.slug);
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: cat.metaTitle,
      description: cat.metaDescription,
      url: `${SITE.url}/category/${cat.slug}`,
      inLanguage: 'ru',
      publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
      mainEntity: { '@type': 'ItemList', itemListElement: calcs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE.url}/c/${c.slug}`, name: c.title })) },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: cat.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];
  return (
    <div className="space-y-8 sm:space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div>
        <nav className="mb-4 text-sm text-stone-500" aria-label="Хлебные крошки">
          <Link href="/" className="hover:text-emerald-600">Главная</Link> <span>/</span> <span>{cat.title}</span>
        </nav>
        <div className="flex items-center gap-4">
          <CalcArt slug={`cat-${cat.slug}`} icon={cat.icon} className="h-14 w-14" iconClass="h-7 w-7" rounded="rounded-2xl" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{cat.title}: калькуляторы онлайн</h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400 sm:text-base">{cat.description}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
        {calcs.map((c) => (
          <CalcCard key={c.slug} calc={c} />
        ))}
      </div>

      <section className="card prose-calc p-4 sm:p-8">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:mb-4 sm:text-2xl">{cat.title}: что здесь есть</h2>
        <Collapsible>
          {cat.article.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </Collapsible>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Частые вопросы</h2>
        <div className="space-y-3">
          {cat.faq.map((f) => (
            <details key={f.q} className="card group p-3 sm:p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-stone-600 dark:text-stone-300">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
      <section>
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
