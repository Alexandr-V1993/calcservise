import type { Calc, CategorySlug } from '../types';
import { FINANCE } from './finance';
import { FINANCE3 } from './finance3';
import { AUTO3 } from './auto3';
import { TAXES } from './taxes';
import { TAXES2 } from './taxes2';
import { HEALTH } from './health';
import { MATH } from './math';
import { DATES } from './dates';
import { CONSTRUCTION } from './construction';
import { AUTO } from './auto';
import { TOOLS } from './tools';
import { HOME } from './home';
import { SCIENCE } from './science';
import { CONVERTERS } from './converters';
import { BUSINESS } from './business';
import { EDUCATION } from './education';
import { COOKING } from './cooking';
import { SPORT } from './sport';
import { PETS } from './pets';
import { REALTY } from './realty';
import { CRYPTO } from './crypto';
import { KIDS } from './kids';
import { TRAVEL } from './travel';
import { AUTO4 } from './auto4';
import { BUSINESS2 } from './business2';
import { EDUCATION2 } from './education2';
import { MORE_CONSTRUCTION, MORE_HOME, MORE_FINANCE, MORE_HEALTH } from './more';
import { MORE2_CONSTRUCTION, MORE2_HOME, MORE2_FINANCE, MORE2_HEALTH, MORE2_MATH } from './more2';
import { STUDENT_MATH, STUDENT_SCIENCE, STUDENT_TOOLS, STUDENT_EDUCATION } from './student';
import { STUDENT2_SCIENCE, STUDENT2_EDUCATION } from './student2';
import { MORE3_TAXES, MORE3_HOME, MORE3_CONSTRUCTION, MORE3_TOOLS, MORE3_MATH } from './more3';
import { MORE4_MATH, MORE4_SCIENCE } from './more4';
import { MORE5_FINANCE, MORE5_AUTO, MORE5_HEALTH } from './more5';
import { MORE6_BUSINESS, MORE6_MATH, MORE6_SCIENCE, MORE6_SPORT, MORE6_COOKING } from './more6';
import { MORE7_KIDS, MORE7_TRAVEL, MORE7_BUSINESS } from './more7';
import { MORE8_FINANCE, MORE8_DATES, MORE8_CONSTRUCTION, MORE8_SCIENCE, MORE8_EDUCATION, MORE8_HEALTH, MORE8_AUTO, MORE8_BUSINESS } from './more8';
import { MORE9_ALL } from './more9';
import { MORE10_ALL } from './more10';
import { MORE11_ALL } from './more11';
import { MORE12_ALL } from './more12';
import { MORE13_ALL } from './more13';
import { MORE14_ALL } from './more14';
import { MORE15_ALL } from './more15';
import { MORE16_ALL } from './more16';
import { MORE17_ALL } from './more17';
import { MORE18_ALL } from './more18';
import { MORE19_ALL } from './more19';
import { SEO_EXTRA } from './seo-extra';

const RAW: Calc[] = [
  ...FINANCE, ...FINANCE3, ...TAXES, ...TAXES2, ...HEALTH, ...MATH, ...DATES, ...CONSTRUCTION, ...AUTO, ...AUTO3, ...AUTO4, ...HOME, ...SCIENCE, ...BUSINESS, ...BUSINESS2, ...EDUCATION, ...EDUCATION2, ...COOKING, ...SPORT, ...PETS, ...REALTY, ...CRYPTO, ...KIDS, ...TRAVEL, ...TOOLS, ...CONVERTERS,
  ...MORE_CONSTRUCTION, ...MORE_HOME, ...MORE_FINANCE, ...MORE_HEALTH,
  ...MORE2_CONSTRUCTION, ...MORE2_HOME, ...MORE2_FINANCE, ...MORE2_HEALTH, ...MORE2_MATH,
  ...STUDENT_MATH, ...STUDENT_SCIENCE, ...STUDENT_TOOLS, ...STUDENT_EDUCATION,
  ...STUDENT2_SCIENCE, ...STUDENT2_EDUCATION,
  ...MORE3_TAXES, ...MORE3_HOME, ...MORE3_CONSTRUCTION, ...MORE3_TOOLS, ...MORE3_MATH,
  ...MORE4_MATH, ...MORE4_SCIENCE,
  ...MORE5_FINANCE, ...MORE5_AUTO, ...MORE5_HEALTH,
  ...MORE6_BUSINESS, ...MORE6_MATH, ...MORE6_SCIENCE, ...MORE6_SPORT, ...MORE6_COOKING,
  ...MORE7_KIDS, ...MORE7_TRAVEL, ...MORE7_BUSINESS,
  ...MORE8_FINANCE, ...MORE8_DATES, ...MORE8_CONSTRUCTION, ...MORE8_SCIENCE, ...MORE8_EDUCATION, ...MORE8_HEALTH, ...MORE8_AUTO, ...MORE8_BUSINESS,
  ...MORE9_ALL,
  ...MORE10_ALL,
  ...MORE11_ALL,
  ...MORE12_ALL,
  ...MORE13_ALL,
  ...MORE14_ALL,
  ...MORE15_ALL,
  ...MORE16_ALL,
  ...MORE17_ALL,
  ...MORE18_ALL,
  ...MORE19_ALL,
];
export const CALCS: Calc[] = RAW.map((c) => (SEO_EXTRA[c.slug] ? { ...c, ...SEO_EXTRA[c.slug] } : c));

export const getCalc = (slug: string): Calc | undefined => CALCS.find((c) => c.slug === slug);
export const byCategory = (cat: CategorySlug): Calc[] => CALCS.filter((c) => c.category === cat);
export const popularCalcs = (): Calc[] => CALCS.filter((c) => c.popular);
export const related = (c: Calc, n = 4): Calc[] => {
  const same = CALCS.filter((x) => x.category === c.category && x.slug !== c.slug);
  // детерминированная «ротация» похожих, чтобы внутренние ссылки были разными
  const h = [...c.slug].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const start = same.length ? h % same.length : 0;
  return [...same.slice(start), ...same.slice(0, start)].slice(0, n);
};

export type SearchItem = { slug: string; title: string; category: CategorySlug; icon: string; keywords: string[] };
export const searchIndex = (): SearchItem[] =>
  CALCS.map((c) => ({ slug: c.slug, title: c.title, category: c.category, icon: c.icon, keywords: c.keywords }));
