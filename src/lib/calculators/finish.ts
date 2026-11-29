import type { Calc, ComputeOut } from '../types';

type Extra = Pick<Calc, 'article' | 'formula' | 'faq'>;

/** Есть ли в результате NaN/Infinity (точки графика с разрывами NaN допустимы — это разделители линий) */
const hasBad = (o: unknown, key = ''): boolean =>
  typeof o === 'number' ? (!Number.isFinite(o) && !(key === 'points' && Number.isNaN(o)))
  : typeof o === 'string' ? /NaN|Infinity/.test(o)
  : Array.isArray(o) ? o.some((x) => hasBad(x, key))
  : o && typeof o === 'object' ? Object.entries(o).some(([k, x]) => hasBad(x, k))
  : false;

/** Подмешивает SEO-тексты, добавляет доп. абзац к статье и страхует compute: без исключений и NaN/Infinity */
export function finishWith(TEXT: Record<string, Extra>, EXTRA: Record<string, string> = {}) {
  return (c: Calc): Calc => {
    const compute = c.compute, tx = TEXT[c.slug];
    return {
      ...c,
      ...tx,
      article: tx?.article ? [...tx.article, ...(EXTRA[c.slug] ? [EXTRA[c.slug]] : [])] : c.article,
      compute: compute
        ? (v): ComputeOut => {
            try {
              const r = compute(v);
              return hasBad(r) ? { error: 'Слишком большие или некорректные значения' } : r;
            } catch {
              return { error: 'Не удалось выполнить расчёт' };
            }
          }
        : undefined,
    };
  };
}
