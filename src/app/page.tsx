import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, ShieldCheck, Zap, Smartphone } from 'lucide-react';
import { SearchTrigger } from '@/components/SearchTrigger';
import { CATEGORIES } from '@/lib/categories';
import { CALCS, byCategory, popularCalcs } from '@/lib/calculators';
import { CalcCard } from '@/components/CalcCard';
import { CalcArt } from '@/components/CalcArt';
import { RatesTicker } from '@/components/RatesTicker';
import { SavedList } from '@/components/HomeLists';
import { Accordion } from '@/components/Accordion';
import { Collapsible } from '@/components/Collapsible';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: `Онлайн-калькуляторы: кредит, ипотека, налоги, ИМТ, ремонт | ${SITE.name}`,
  description: `${CALCS.length} бесплатных онлайн-калькуляторов: кредитный и ипотечный, НДФЛ и зарплата на руки, ИМТ и калории, расчёт материалов, конвертер валют и единиц.`,
  keywords: ['онлайн калькулятор', 'калькуляторы онлайн', 'кредитный калькулятор', 'ипотечный калькулятор', 'калькулятор ндфл', 'калькулятор имт', 'конвертер валют', 'строительный калькулятор'],
  path: '/',
});

const FEATURES = [
  { icon: Zap, t: 'Мгновенный расчёт', d: 'Результат обновляется при каждом вводе — без кнопки «Рассчитать».' },
  { icon: ShieldCheck, t: 'Приватно', d: 'Все вычисления выполняются в вашем браузере, данные не отправляются.' },
  { icon: Smartphone, t: 'Везде удобно', d: 'Адаптивный интерфейс, тёмная тема и ссылка на ваш расчёт одним кликом.' },
];

export default function Home() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE.name,
      url: SITE.url,
      inLanguage: 'ru',
      publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
      potentialAction: { '@type': 'SearchAction', target: `${SITE.url}/?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
    },
  ];
  return (
    <div className="space-y-10 sm:space-y-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="pt-1 text-center sm:pt-10">
        <p className="mx-auto mb-3 inline-flex max-w-full text-xs sm:mb-5 sm:text-sm items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-medium text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {CALCS.length} калькуляторов · бесплатно · без регистрации
        </p>
        <h1 className="mx-auto max-w-3xl text-balance text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
          Любой расчёт — <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">за секунду</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-stone-600 dark:text-stone-400 sm:mt-5 sm:text-lg">
          Кредиты и ипотека, налоги, здоровье, ремонт, даты, единицы измерения и десятки других инструментов в одном месте.
        </p>
        <div className="mx-auto mt-5 max-w-2xl sm:mt-8"><SearchTrigger /></div>
        <div className="-mx-4 mt-4 flex max-w-none gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-auto sm:mt-5 sm:max-w-2xl sm:flex-wrap sm:justify-center sm:gap-2 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          {popularCalcs().slice(0, 6).map((c) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="chip shrink-0 whitespace-nowrap">
              <CalcArt slug={c.slug} icon={c.icon} className="h-6 w-6" iconClass="h-3.5 w-3.5" rounded="rounded-lg" />
              {c.title}
            </Link>
          ))}
        </div>
      </section>

      <div className="hidden sm:block"><RatesTicker /></div>

      <section id="catalog" className="hidden scroll-mt-24 sm:block">
        <div className="hidden grid-cols-2 gap-2.5 sm:grid sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="card group relative flex items-center gap-2.5 overflow-hidden p-3 transition hover:-translate-y-0.5 hover:shadow-xl sm:block sm:p-5"
            >
              <CalcArt slug={`cat-${cat.slug}`} icon={cat.icon} className="h-9 w-9 sm:mb-4 sm:h-12 sm:w-12" iconClass="h-5 w-5 sm:h-6 sm:w-6" rounded="rounded-xl sm:rounded-2xl" />
              <span className="min-w-0">
                <h2 className="break-words text-[13px] font-bold leading-tight sm:text-lg">{cat.short}</h2>
                <p className="mt-1 hidden line-clamp-2 text-sm text-stone-500 sm:block">{cat.description}</p>
                <p className="text-xs text-stone-500 sm:mt-3 sm:flex sm:items-center sm:gap-1 sm:text-sm sm:font-medium sm:text-emerald-600 sm:dark:text-emerald-400">
                  {byCategory(cat.slug).length} <span className="hidden sm:inline">калькуляторов</span> <ArrowRight className="hidden h-4 w-4 transition group-hover:translate-x-1 sm:block" />
                </p>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <SavedList kind="recent" title="Вы недавно открывали" limit={6} />

      <section>
        <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:mb-5 sm:text-2xl">Популярные калькуляторы</h2>
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {popularCalcs().slice(0, 6).map((c) => (
            <CalcCard key={c.slug} calc={c} />
          ))}
        </div>
      </section>

      <section className="hidden gap-4 sm:grid sm:grid-cols-3">
        {FEATURES.map(({ icon: I, t, d }) => (
          <div key={t} className="card p-5">
            <I className="mb-3 h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold">{t}</h3>
            <p className="mt-1 text-sm text-stone-500">{d}</p>
          </div>
        ))}
      </section>

      <div className="space-y-4 sm:space-y-8">
        {CATEGORIES.map((cat) => (
          <Accordion
            key={cat.slug}
            id={`cat-${cat.slug}`}
            className="max-lg:card max-lg:p-3"
            title={
              <div className="flex items-center justify-between gap-4">
                <h2 className="flex items-center gap-3 text-base font-bold sm:text-xl">
                  <CalcArt slug={`cat-${cat.slug}`} icon={cat.icon} className="h-9 w-9 sm:h-10 sm:w-10" />
                  {cat.title}
                </h2>
                <Link href={`/category/${cat.slug}`} className="hidden text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400 lg:block">
                  Все →
                </Link>
              </div>
            }
          >
            <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
              {byCategory(cat.slug).slice(0, 6).map((c) => (
                <CalcCard key={c.slug} calc={c} />
              ))}
            </div>
            <Link href={`/category/${cat.slug}`} className="mt-3 block text-sm font-medium text-emerald-600 dark:text-emerald-400 lg:hidden">
              Все калькуляторы раздела ({byCategory(cat.slug).length}) →
            </Link>
          </Accordion>
        ))}
      </div>

      <section className="card prose-calc p-4 sm:p-8">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight sm:mb-4 sm:text-2xl">Онлайн-калькуляторы на каждый день: быстро, точно и бесплатно</h2>
        <Collapsible>
          <p>
            На сайте собрано {CALCS.length} бесплатных онлайн-калькуляторов в {CATEGORIES.length} тематических разделах. Они помогают быстро ответить на практические вопросы: сколько платить по кредиту, какая зарплата придёт на руки, сколько плитки купить на ремонт, какой у вас индекс массы тела, когда ждать родов или сколько стоит владение автомобилем. Не нужно ничего устанавливать и регистрироваться — результат появляется сразу, пока вы вводите данные.
          </p>

          <h3 className="mb-2 mt-6 text-lg font-bold text-stone-900 dark:text-stone-100">Что можно посчитать</h3>
          <p>
            Раздел <Link href="/category/finance">«Финансы»</Link> включает <Link href="/c/kreditnyj-kalkulyator">кредитный</Link> и <Link href="/c/ipotechnyj-kalkulyator">ипотечный калькуляторы</Link> с графиком платежей и досрочным погашением, <Link href="/c/kalkulyator-vkladov">расчёт вклада</Link> с капитализацией, <Link href="/c/kalkulyator-procentov">калькулятор процентов</Link>, накопления на пенсию и конвертер валют. В <Link href="/category/taxes">налогах и зарплате</Link> — НДФЛ, зарплата на руки, <Link href="/c/raschet-otpusknyh">отпускные</Link>, больничные, алименты, налоги самозанятых и ИП. Для предпринимателей есть раздел <Link href="/category/business">«Бизнес»</Link>: наценка, точка безубыточности, <Link href="/c/usn-6-ili-15">сравнение УСН 6% и 15%</Link>, юнит-экономика и ROMI.
          </p>
          <p>
            В разделе <Link href="/category/health">«Здоровье»</Link> — <Link href="/c/kalkulyator-imt">индекс массы тела</Link>, норма калорий, БЖУ, пульсовые зоны; для будущих родителей — <Link href="/category/kids">калькуляторы беременности и детей</Link>. Строителям и тем, кто делает ремонт, пригодятся расчёты <Link href="/c/raschet-plitki">плитки</Link>, обоев, краски, бетона и кровли в разделе <Link href="/category/construction">«Ремонт»</Link>. Автомобилистам — <Link href="/category/auto">расход топлива, транспортный налог, тормозной путь и стоимость владения</Link>. Есть также <Link href="/category/realty">недвижимость</Link>, <Link href="/category/crypto">криптовалюта</Link>, <Link href="/category/cooking">кулинария</Link>, <Link href="/category/sport">спорт</Link>, <Link href="/category/pets">питомцы</Link>, <Link href="/category/travel">путешествия</Link>, <Link href="/category/dates">даты</Link>, <Link href="/category/math">математика</Link>, <Link href="/category/science">физика и химия</Link> и <Link href="/category/units">конвертеры единиц измерения</Link>.
          </p>

          <h3 className="mb-2 mt-6 text-lg font-bold text-stone-900 dark:text-stone-100">Как устроены расчёты</h3>
          <p>
            Каждый калькулятор опирается на понятную формулу, которую мы показываем на странице вместе с примером расчёта. Вы видите не только итоговое число, но и промежуточные значения, таблицы и диаграммы — это помогает понять, из чего складывается результат. Все вычисления выполняются прямо в вашем браузере, поэтому введённые данные не передаются на сервер и остаются приватными. Любой расчёт можно сохранить: значения полей записываются в адрес страницы, так что ссылкой удобно поделиться с коллегой, банком или родственником.
          </p>
          <p>
            Для налогов, взносов и социальных выплат мы используем актуальные параметры и указываем год, на который они действуют. Размеры ставок, лимитов и пособий меняются, поэтому важные значения — например, предельную базу для больничного или ставку налога в вашем регионе — можно поменять вручную. Результат носит справочный характер: для юридически значимых решений сверяйтесь с официальными источниками и консультируйтесь со специалистом.
          </p>

          <h3 className="mb-2 mt-6 text-lg font-bold text-stone-900 dark:text-stone-100">Кому это полезно</h3>
          <p>
            Школьникам и студентам — для проверки домашних заданий и подготовки к экзаменам; бухгалтерам и ИП — для быстрой оценки налогов и взносов; предпринимателям — для планирования цен, рекламы и запасов; владельцам автомобилей и квартир — чтобы понимать реальную стоимость владения; родителям — чтобы спланировать беременность, декрет и развитие ребёнка; путешественникам — чтобы не ошибиться с часовыми поясами, бюджетом и правилом 90/180 для Шенгена.
          </p>

          <h3 className="mb-2 mt-6 text-lg font-bold text-stone-900 dark:text-stone-100">Как получить точный результат</h3>
          <p>
            Вводите данные в тех единицах, которые указаны рядом с полем, и проверяйте значения по умолчанию — они даны для примера. Если параметр зависит от региона, договора или тарифа, возьмите его из документа. Сравнивайте варианты: поменяйте ставку, срок или сумму и посмотрите, как изменится результат — многие расчёты становятся понятнее именно в сравнении. Часто нужные калькуляторы добавляйте в избранное — они будут на странице «Избранное», а недавно открытые отображаются на главной.
          </p>

          <h3 className="mb-2 mt-6 text-lg font-bold text-stone-900 dark:text-stone-100">Частые вопросы</h3>
          <p>
            <strong>Нужно ли платить или регистрироваться?</strong> Нет, все калькуляторы работают бесплатно и без регистрации. <strong>Работает ли сайт на телефоне?</strong> Да, интерфейс адаптирован под небольшие экраны, есть тёмная тема и быстрый поиск по калькуляторам. <strong>Можно ли доверять результатам?</strong> Формулы приведены на каждой странице, а расчёты проверены на примерах; тем не менее итог — ориентир, а не официальный документ. <strong>Как предложить новый калькулятор?</strong> Расширяем каталог постоянно — самые востребованные расчёты появляются в первую очередь.
          </p>
        </Collapsible>
      </section>
    </div>
  );
}
