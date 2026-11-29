export type CategorySlug =
  | 'finance'
  | 'taxes'
  | 'health'
  | 'math'
  | 'dates'
  | 'construction'
  | 'auto'
  | 'units'
  | 'tools'
  | 'home'
  | 'science'
  | 'cooking'
  | 'sport'
  | 'pets'
  | 'realty'
  | 'crypto'
  | 'kids'
  | 'travel'
  | 'business'
  | 'education'
  | 'alcohol'
  | 'events'
  | 'text'
  | 'generators'
  | 'calendars'
  | 'other';

export type Values = Record<string, string>;
export type Option = { value: string; label: string };

export type Field = {
  id: string;
  label: string;
  type: 'number' | 'select' | 'date' | 'text' | 'textarea';
  default: string;
  suffix?: string;
  hint?: string;
  placeholder?: string;
  options?: Option[];
  showIf?: (v: Values) => boolean;
  wide?: boolean;
  /** Необязательный ползунок рядом с числовым полем */
  slider?: { min: number; max: number; step: number };
};

export type ResultItem = { label: string; value: string; big?: boolean };

export type PlotSeries = { name: string; points: [number, number][]; style?: 'line' | 'dots' };
export type Plot = {
  kind?: 'line' | 'bar';
  title?: string;
  xLabel?: string;
  yLabel?: string;
  series: PlotSeries[];
  marks?: { x: number; y: number; label: string }[];
  /** одинаковый масштаб по осям (для геометрии) */
  equal?: boolean;
  /** подписи категорий для столбчатой диаграммы */
  xLabels?: string[];
};

export type Result = {
  items: ResultItem[];
  table?: { title?: string; columns: string[]; rows: string[][] };
  chart?: { label: string; value: number }[];
  plot?: Plot;
  swatches?: { label: string; color: string }[];
  /** Многострочный текст (код, JSON, календарь) с кнопкой копирования */
  pre?: { title?: string; text: string };
  note?: string;
};

export type ComputeOut = Result | { error: string };

export type Calc = {
  slug: string;
  title: string;
  h1: string;
  description: string;
  about: string;
  category: CategorySlug;
  icon: string;
  keywords: string[];
  kind?: 'form' | 'currency' | 'units' | 'password' | 'text';
  fields: Field[];
  compute?: (v: Values) => ComputeOut;
  faq?: { q: string; a: string }[];
  popular?: boolean;
  /** Формула / метод расчёта (одна-две строки текста) */
  formula?: string;
  /** SEO-статья: массив абзацев (3–5 абзацев, 250+ слов суммарно) */
  article?: string[];
  /** Необязательный собственный <title> (до ~60 символов); иначе формируется автоматически */
  metaTitle?: string;
};

export type Category = {
  slug: CategorySlug;
  title: string;
  short: string;
  description: string;
  icon: string;
  tone: string;
  grad: string;
  /** SEO */
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  article: string[];
  faq: { q: string; a: string }[];
};
