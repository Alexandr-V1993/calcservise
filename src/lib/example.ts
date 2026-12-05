import type { Calc, Values } from './types';
import { fmt, num, resolveDefault } from './format';

export type Example = {
  inputs: { label: string; value: string }[];
  items: { label: string; value: string }[];
  extras: string[];
};

const show = (f: Calc['fields'][number], raw: string): string => {
  if (f.type === 'select') return f.options?.find((o) => o.value === raw)?.label ?? raw;
  let v = raw;
  if (f.type === 'number' && Number.isFinite(num(raw))) v = fmt(num(raw), 6);
  else v = raw.replace(/^(-?\d+)\.(\d+)$/, '$1,$2');
  return f.suffix ? `${v} ${f.suffix}` : v;
};

/** Пример расчёта на значениях по умолчанию: уникальный для каждого калькулятора текст с реальными числами */
export function buildExample(c: Calc): Example | null {
  if (!c.compute || c.fields.some((f) => f.default.startsWith('today') || f.default.startsWith('next') || f.default.startsWith('nth:') || f.default === 'newyear')) return null;
  const values: Values = Object.fromEntries(c.fields.map((f) => [f.id, resolveDefault(f.default)]));
  let out;
  try { out = c.compute(values); } catch { return null; }
  if (!out || 'error' in out) return null;
  const extras: string[] = [];
  if (out.plot) extras.push(`график «${out.plot.title ?? 'зависимость'}»`);
  if (out.chart) extras.push('диаграмму долей');
  if (out.table) extras.push(`таблицу «${out.table.title ?? 'расчёт'}» (${out.table.rows.length} строк)`);
  return {
    inputs: c.fields.filter((f) => !f.showIf || f.showIf(values)).map((f) => ({ label: f.label, value: show(f, values[f.id]) })),
    items: out.items.slice(0, 7).map((i) => ({ label: i.label, value: i.value })),
    extras,
  };
}
