import type { Calc, CategorySlug } from '../types';

// Клиентская подгрузка: на странице калькулятора грузится только модуль его категории.
/** Калькуляторы из more10–more19, разложенные по категориям */
const ext = async (c: CategorySlug) => [...(await import('./more10')).MORE10_ALL, ...(await import('./more11')).MORE11_ALL, ...(await import('./more12')).MORE12_ALL, ...(await import('./more13')).MORE13_ALL, ...(await import('./more14')).MORE14_ALL, ...(await import('./more15')).MORE15_ALL, ...(await import('./more16')).MORE16_ALL, ...(await import('./more17')).MORE17_ALL, ...(await import('./more18')).MORE18_ALL, ...(await import('./more19')).MORE19_ALL].filter((x) => x.category === c);

const L: Record<CategorySlug, () => Promise<Calc[]>> = {
  finance: async () => [...(await import('./finance')).FINANCE, ...(await import('./more')).MORE_FINANCE, ...(await import('./more2')).MORE2_FINANCE, ...(await import('./finance3')).FINANCE3, ...(await import('./more5')).MORE5_FINANCE, ...(await import('./more8')).MORE8_FIN, ...(await ext('finance'))],
  taxes: async () => [...(await import('./taxes')).TAXES, ...(await import('./taxes2')).TAXES2, ...(await import('./more3')).MORE3_TAXES, ...(await import('./more8')).MORE8_TAXES, ...(await ext('taxes'))],
  health: async () => [...(await import('./health')).HEALTH, ...(await import('./more')).MORE_HEALTH, ...(await import('./more2')).MORE2_HEALTH, ...(await import('./more5')).MORE5_HEALTH, ...(await import('./more8')).MORE8_HEALTH, ...(await ext('health'))],
  math: async () => [...(await import('./math')).MATH, ...(await import('./more2')).MORE2_MATH, ...(await import('./student')).STUDENT_MATH, ...(await import('./more3')).MORE3_MATH, ...(await import('./more4')).MORE4_MATH, ...(await import('./more6')).MORE6_MATH, ...(await import('./more9')).MORE9_ALL.filter((c) => c.category === 'math'), ...(await ext('math'))],
  dates: async () => [...((await import('./dates')).DATES), ...(await import('./more8')).MORE8_DATES, ...(await ext('dates'))],
  construction: async () => [...(await import('./construction')).CONSTRUCTION, ...(await import('./more')).MORE_CONSTRUCTION, ...(await import('./more2')).MORE2_CONSTRUCTION, ...(await import('./more3')).MORE3_CONSTRUCTION, ...(await import('./more8')).MORE8_CONSTRUCTION, ...(await ext('construction'))],
  auto: async () => [...(await import('./auto')).AUTO, ...(await import('./auto3')).AUTO3, ...(await import('./auto4')).AUTO4, ...(await import('./more5')).MORE5_AUTO, ...(await import('./more8')).MORE8_AUTO, ...(await ext('auto'))],
  units: async () => (await import('./converters')).CONVERTERS,
  tools: async () => [...(await import('./tools')).TOOLS, ...(await import('./student')).STUDENT_TOOLS, ...(await import('./more3')).MORE3_TOOLS, ...(await ext('tools'))],
  home: async () => [...(await import('./home')).HOME, ...(await import('./more')).MORE_HOME, ...(await import('./more2')).MORE2_HOME, ...(await import('./more3')).MORE3_HOME, ...(await ext('home'))],
  science: async () => [...(await import('./science')).SCIENCE, ...(await import('./student')).STUDENT_SCIENCE, ...(await import('./student2')).STUDENT2_SCIENCE, ...(await import('./more4')).MORE4_SCIENCE, ...(await import('./more6')).MORE6_SCIENCE, ...(await import('./more8')).MORE8_SCIENCE, ...(await ext('science'))],
  business: async () => [...(await import('./business')).BUSINESS, ...(await import('./business2')).BUSINESS2, ...(await import('./more6')).MORE6_BUSINESS, ...(await import('./more7')).MORE7_BUSINESS, ...(await import('./more8')).MORE8_BUSINESS, ...(await ext('business'))],
  education: async () => [...(await import('./education')).EDUCATION, ...(await import('./education2')).EDUCATION2, ...(await import('./student')).STUDENT_EDUCATION, ...(await import('./student2')).STUDENT2_EDUCATION, ...(await import('./more8')).MORE8_EDUCATION, ...(await ext('education'))],
  cooking: async () => [...(await import('./cooking')).COOKING, ...(await import('./more6')).MORE6_COOKING, ...(await ext('cooking'))],
  sport: async () => [...(await import('./sport')).SPORT, ...(await import('./more6')).MORE6_SPORT, ...(await ext('sport'))],
  pets: async () => [...(await import('./pets')).PETS, ...(await ext('pets'))],
  realty: async () => [...((await import('./realty')).REALTY), ...(await import('./more9')).MORE9_ALL.filter((c) => c.category === 'realty'), ...(await ext('realty'))],
  crypto: async () => [...(await import('./crypto')).CRYPTO, ...(await ext('crypto'))],
  kids: async () => [...(await import('./kids')).KIDS, ...(await import('./more7')).MORE7_KIDS, ...(await ext('kids'))],
  alcohol: async () => ext('alcohol'),
  events: async () => ext('events'),
  text: async () => ext('text'),
  generators: async () => [...(await import('./tools')).TOOLS.filter((c) => c.category === 'generators'), ...(await ext('generators'))],
  calendars: async () => ext('calendars'),
  other: async () => ext('other'),
  travel: async () => [...(await import('./travel')).TRAVEL, ...(await import('./more7')).MORE7_TRAVEL, ...(await ext('travel'))],
};

export async function loadCalc(category: CategorySlug, slug: string): Promise<Calc | undefined> {
  return (await L[category]()).find((c) => c.slug === slug);
}
