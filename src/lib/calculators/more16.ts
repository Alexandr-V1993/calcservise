import type { Calc, ComputeOut } from '../types';
import { buildSchedule } from '../calc-utils';
import { autoText, type Facts } from './tpl';
import { finishWith } from './finish';
import { fmt, fmtDate, fmtSig, money, num, parseDate, pct, plural, weekday } from '../format';

type Item = { label: string; value: string; big?: boolean };
type Pt = [number, number];
const pos = (...x: number[]) => x.every((n) => Number.isFinite(n) && n > 0);
const nn = (...x: number[]) => x.every((n) => Number.isFinite(n) && n >= 0);
const fin = (...x: number[]) => x.every((n) => Number.isFinite(n));
const e = (error: string): ComputeOut => ({ error });
const curve = (f: (x: number) => number, x0: number, x1: number, n = 30): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; });
const PI = Math.PI;
const NOTE26 = 'Параметры на 2026 год, проверяйте актуальность.';

/* ================= МЕТАЛЛ: ВЕС ПРОКАТА ================= */
const METALS: [string, string, number][] = [['steel', 'Сталь (7850 кг/м³)', 7850], ['inox', 'Нержавеющая сталь (7900 кг/м³)', 7900], ['alu', 'Алюминий (2700 кг/м³)', 2700], ['cu', 'Медь (8960 кг/м³)', 8960], ['brass', 'Латунь (8500 кг/м³)', 8500], ['bronze', 'Бронза (8800 кг/м³)', 8800], ['ti', 'Титан (4500 кг/м³)', 4500], ['iron', 'Чугун (7200 кг/м³)', 7200], ['pb', 'Свинец (11340 кг/м³)', 11340]];
const rho = (k: string) => METALS.find(([x]) => x === k)?.[2] ?? NaN;
const MF: Calc['fields'] = [
  { id: 'metal', label: 'Металл', type: 'select', default: 'steel', options: METALS.map(([v, l]) => ({ value: v, label: l })) },
];
const LF: Calc['fields'] = [
  { id: 'L', label: 'Длина одной штуки', type: 'number', default: '6', suffix: 'м' },
  { id: 'n', label: 'Количество', type: 'number', default: '10', suffix: 'шт.' },
  { id: 'price', label: 'Цена за кг (необязательно)', type: 'number', default: '0', suffix: '₽' },
];

/** Общий расчёт по площади сечения (мм²) */
function byArea(v: Record<string, string>, area: number): ComputeOut {
  const r = rho(v.metal), L = num(v.L), n = Math.round(num(v.n)), pr = num(v.price) || 0;
  if (!pos(area, r, L, n) || pr < 0) return e('Укажите размеры, длину и количество');
  const kgm = (area * 1e-6) * r, one = kgm * L, tot = one * n;
  const items: Item[] = [{ label: 'Вес всей партии', value: `${fmt(tot, 2)} кг (${fmt(tot / 1000, 3)} т)`, big: true }, { label: 'Вес 1 погонного метра', value: `${fmt(kgm, 3)} кг` }, { label: 'Вес одной штуки', value: `${fmt(one, 2)} кг` }, { label: 'Метров в одной тонне', value: fmt(1000 / kgm, 1) }, { label: 'Площадь сечения', value: `${fmt(area, 2)} мм²` }];
  if (pr > 0) items.push({ label: 'Стоимость', value: money(tot * pr) });
  return { items, plot: { title: 'Вес и длина', xLabel: 'длина, м', yLabel: 'кг', series: [{ name: 'Вес', points: curve((x) => kgm * x, 0, L * 2, 20) }], marks: [{ x: L, y: one, label: `${fmt(one, 1)} кг` }] }, note: 'Расчётный вес по номинальным размерам: фактический может отличаться на допуски проката (обычно ±1–5 %).' };
}

type MS = { slug: string; title: string; h1: string; description: string; about: string; icon: string; keywords: string[]; fields: Calc['fields']; area: (v: Record<string, string>) => number };
function metal(s: MS): Calc {
  return { slug: s.slug, title: s.title, h1: s.h1, description: s.description, about: s.about, category: 'construction', icon: s.icon, keywords: s.keywords, fields: [...MF, ...s.fields, ...LF], compute: (v) => byArea(v, s.area(v)) };
}
const sz = (id: string, label: string, def: string, suffix = 'мм'): Calc['fields'][number] => ({ id, label, type: 'number', default: def, suffix });
const kwm = (what: string) => [`вес ${what}`, `калькулятор веса ${what}`, `рассчитать вес ${what}`, `вес ${what} онлайн`, `сколько весит ${what}`, `масса ${what}`, `вес ${what} по размерам`, `вес погонного метра ${what}`, `${what} в тоннах и килограммах`];

const SHAPES: Calc[] = [
  metal({ slug: 'ves-polosy', title: 'Вес полосы', h1: 'Калькулятор веса стальной полосы', description: 'Рассчитайте вес стальной полосы по ширине, толщине и длине: вес метра, штуки и партии в килограммах и тоннах для стали, алюминия, меди и других металлов.', about: 'Введите ширину и толщину полосы, длину и количество. Калькулятор определит вес погонного метра, одной полосы и всей партии.', icon: 'Minus', keywords: kwm('полосы'), fields: [sz('w', 'Ширина', '40'), sz('t', 'Толщина', '4')], area: (v) => num(v.w) * num(v.t) }),
  metal({ slug: 'ves-kvadrata', title: 'Вес квадрата', h1: 'Калькулятор веса квадрата (квадратного прутка)', description: 'Рассчитайте вес стального квадрата по стороне и длине: вес погонного метра, штуки и партии, метров в тонне. Для стали, нержавейки, алюминия, меди и латуни.', about: 'Введите сторону квадрата, длину и количество. Калькулятор посчитает вес метра, штуки и всей партии.', icon: 'Square', keywords: kwm('квадрата'), fields: [sz('a', 'Сторона квадрата', '20')], area: (v) => num(v.a) ** 2 }),
  metal({ slug: 'ves-kruga', title: 'Вес круга', h1: 'Калькулятор веса круга (круглого прутка)', description: 'Рассчитайте вес стального круга (прутка) по диаметру и длине: вес погонного метра, штуки и партии, метров в тонне. Для стали, алюминия, меди, латуни и титана.', about: 'Введите диаметр прутка, длину и количество. Калькулятор определит вес погонного метра, одного прутка и всей партии.', icon: 'Circle', keywords: kwm('круга'), fields: [sz('d', 'Диаметр', '30')], area: (v) => (PI * num(v.d) ** 2) / 4 }),
  metal({ slug: 'ves-shestigrannika', title: 'Вес шестигранника', h1: 'Калькулятор веса шестигранника', description: 'Рассчитайте вес шестигранного прутка по размеру «под ключ» и длине: вес метра, штуки и партии, метров в тонне. Для стали, латуни, нержавейки и других металлов.', about: 'Введите размер шестигранника под ключ (расстояние между гранями), длину и количество. Калькулятор определит вес метра и всей партии.', icon: 'Hexagon', keywords: kwm('шестигранника'), fields: [sz('s', 'Размер под ключ', '24')], area: (v) => (Math.sqrt(3) / 2) * num(v.s) ** 2 }),
  metal({ slug: 'ves-truby', title: 'Вес трубы', h1: 'Калькулятор веса круглой трубы', description: 'Рассчитайте вес круглой стальной трубы по диаметру, толщине стенки и длине: вес метра, штуки и партии, метров в тонне. Для стали, нержавейки, меди и алюминия.', about: 'Введите наружный диаметр, толщину стенки, длину и количество труб. Калькулятор определит вес погонного метра и всей партии.', icon: 'Waypoints', keywords: kwm('трубы'), fields: [sz('D', 'Наружный диаметр', '57'), sz('t', 'Толщина стенки', '3.5')], area: (v) => { const D = num(v.D), t = num(v.t); return t > 0 && D > 2 * t ? PI * t * (D - t) : NaN; } }),
  metal({ slug: 'ves-profilnoj-truby', title: 'Вес профильной трубы', h1: 'Калькулятор веса профильной (квадратной и прямоугольной) трубы', description: 'Рассчитайте вес профильной трубы по сторонам, толщине стенки и длине: вес метра, штуки и партии. Для квадратных и прямоугольных профилей из стали и алюминия.', about: 'Введите стороны профиля, толщину стенки, длину и количество. Для квадратной трубы задайте обе стороны одинаковыми.', icon: 'Square', keywords: kwm('профильной трубы'), fields: [sz('a', 'Сторона A', '40'), sz('b', 'Сторона B', '20'), sz('t', 'Толщина стенки', '2')], area: (v) => { const a = num(v.a), b = num(v.b), t = num(v.t); return t > 0 && t < Math.min(a, b) / 2 ? 2 * t * (a + b - 2 * t) : NaN; } }),
  metal({ slug: 'ves-ugolka', title: 'Вес уголка', h1: 'Калькулятор веса равнополочного уголка', description: 'Рассчитайте вес стального уголка по ширине полки, толщине и длине: вес метра, штуки и партии, метров в тонне. Для равнополочных уголков из стали и алюминия.', about: 'Введите ширину полки и толщину уголка, длину и количество. Площадь сечения считается без учёта радиусов закруглений, погрешность — около 1–3 %.', icon: 'Triangle', keywords: kwm('уголка'), fields: [sz('a', 'Ширина полки', '50'), sz('t', 'Толщина полки', '5')], area: (v) => { const a = num(v.a), t = num(v.t); return t > 0 && t < a ? t * (2 * a - t) : NaN; } }),
  {
    slug: 'ves-lista', title: 'Вес листа', h1: 'Калькулятор веса металлического листа', description: 'Рассчитайте вес металлического листа по толщине, ширине и длине: вес одного листа, квадратного метра и всей партии. Для стали, нержавейки, алюминия, меди и латуни.',
    about: 'Введите толщину листа, его размеры и количество. Калькулятор определит вес одного листа, квадратного метра и партии.', category: 'construction', icon: 'Layers',
    keywords: kwm('листа'),
    fields: [...MF, sz('t', 'Толщина листа', '3'), sz('W', 'Ширина листа', '1.25', 'м'), sz('L', 'Длина листа', '2.5', 'м'), { id: 'n', label: 'Количество листов', type: 'number', default: '4', suffix: 'шт.' }, { id: 'price', label: 'Цена за кг (необязательно)', type: 'number', default: '0', suffix: '₽' }],
    compute: (v) => {
      const r = rho(v.metal), t = num(v.t), W = num(v.W), L = num(v.L), n = Math.round(num(v.n)), pr = num(v.price) || 0;
      if (!pos(r, t, W, L, n) || pr < 0) return e('Укажите толщину, размеры и количество листов');
      const m2 = (t / 1000) * r, one = m2 * W * L, tot = one * n;
      return { items: [{ label: 'Вес всей партии', value: `${fmt(tot, 2)} кг (${fmt(tot / 1000, 3)} т)`, big: true }, { label: 'Вес одного листа', value: `${fmt(one, 2)} кг` }, { label: 'Вес 1 м²', value: `${fmt(m2, 2)} кг` }, { label: 'Площадь партии', value: `${fmt(W * L * n, 2)} м²` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(tot * pr) }] : [])], plot: { title: 'Вес 1 м² при разной толщине', xLabel: 'толщина, мм', yLabel: 'кг/м²', series: [{ name: 'кг/м²', points: curve((x) => (x / 1000) * r, 0.5, Math.max(10, t * 2), 20) }], marks: [{ x: t, y: m2, label: `${fmt(m2, 1)} кг/м²` }] }, note: 'Расчётный вес по номинальной толщине: фактический лист может отличаться на допуск проката.' };
    },
  },
];

/** Справочные таблицы масс 1 м проката (ГОСТ 8240 — швеллеры, ГОСТ 8239 — двутавры), кг/м */
const CHANNEL: [string, number][] = [['5', 4.84], ['6,5', 5.9], ['8', 7.05], ['10', 8.59], ['12', 10.4], ['14', 12.3], ['16', 14.2], ['18', 16.3], ['20', 18.4], ['22', 21], ['24', 24], ['27', 27.7], ['30', 31.8], ['33', 36.5], ['36', 41.9], ['40', 48.3]];
const BEAM: [string, number][] = [['10', 9.46], ['12', 11.5], ['14', 13.7], ['16', 15.9], ['18', 18.4], ['20', 21], ['22', 24], ['24', 27.3], ['27', 31.5], ['30', 36.5], ['33', 42.2], ['36', 48.6], ['40', 57], ['45', 66.5], ['50', 78.5], ['55', 89.8], ['60', 104]];
const REBAR: [number, number][] = [[6, 0.222], [8, 0.395], [10, 0.617], [12, 0.888], [14, 1.21], [16, 1.58], [18, 2], [20, 2.47], [22, 2.98], [25, 3.85], [28, 4.83], [32, 6.31], [36, 7.99], [40, 9.87]];

function tableItem(slug: string, o: { title: string; h1: string; description: string; about: string; icon: string; keywords: string[]; label: string; table: [string | number, number][]; def: string; tname: string; steelOnly?: boolean }): Calc {
  return {
    slug, title: o.title, h1: o.h1, description: o.description, about: o.about, category: 'construction', icon: o.icon, keywords: o.keywords,
    fields: [{ id: 'size', label: o.label, type: 'select', default: o.def, options: o.table.map(([k]) => ({ value: String(k), label: String(k) })) }, ...LF],
    compute: (v) => {
      const row = o.table.find(([k]) => String(k) === v.size), L = num(v.L), n = Math.round(num(v.n)), pr = num(v.price) || 0;
      if (!row || !pos(L, n) || pr < 0) return e('Выберите номер и укажите длину и количество');
      const kgm = row[1], one = kgm * L, tot = one * n;
      return {
        items: [{ label: 'Вес всей партии', value: `${fmt(tot, 2)} кг (${fmt(tot / 1000, 3)} т)`, big: true }, { label: 'Вес 1 погонного метра', value: `${fmt(kgm, 3)} кг` }, { label: 'Вес одной штуки', value: `${fmt(one, 2)} кг` }, { label: 'Метров в одной тонне', value: fmt(1000 / kgm, 1) }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(tot * pr) }] : [])],
        plot: { kind: 'bar', title: `Вес 1 м проката по номерам`, yLabel: 'кг/м', series: [{ name: 'кг/м', points: o.table.map(([, w], i): Pt => [i, w]) }], xLabels: o.table.map(([k]) => String(k)) },
        table: { title: o.tname, columns: ['Номер / диаметр', 'Вес 1 м, кг', 'Метров в тонне'], rows: o.table.map(([k, w]) => [String(k), fmt(w, 3), fmt(1000 / w, 1)]) },
        note: 'Справочные массы по сортаменту для стали; фактический вес отличается на допуски проката.',
      };
    },
  };
}
const KW = (what: string) => kwm(what);
SHAPES.push(
  tableItem('ves-shvellera', { title: 'Вес швеллера', h1: 'Калькулятор веса швеллера по номеру', description: 'Рассчитайте вес швеллера по номеру профиля и длине: вес погонного метра, штуки и партии в килограммах и тоннах. Таблица массы швеллеров от 5 до 40 по ГОСТ 8240.', about: 'Выберите номер швеллера, введите длину и количество. Калькулятор возьмёт массу 1 м из сортамента и посчитает вес партии.', icon: 'Ruler', keywords: KW('швеллера'), label: 'Номер швеллера', table: CHANNEL, def: '10', tname: 'Масса 1 м швеллера' }),
  tableItem('ves-dvutavra', { title: 'Вес двутавра', h1: 'Калькулятор веса двутавра по номеру', description: 'Рассчитайте вес двутавровой балки по номеру профиля и длине: вес погонного метра, штуки и партии в килограммах и тоннах. Таблица масс двутавров по ГОСТ 8239.', about: 'Выберите номер двутавра, введите длину и количество. Калькулятор возьмёт массу 1 м из сортамента и посчитает вес партии.', icon: 'Construction', keywords: KW('двутавра'), label: 'Номер двутавра', table: BEAM, def: '20', tname: 'Масса 1 м двутавра' }),
  tableItem('ves-armatury', { title: 'Вес арматуры', h1: 'Калькулятор веса арматуры по диаметру', description: 'Рассчитайте вес арматуры по диаметру и длине: вес погонного метра, прутка 11,7 м и партии, количество метров в тонне. Таблица масс арматуры по ГОСТ 5781.', about: 'Выберите диаметр арматуры, введите длину и количество. Калькулятор возьмёт массу 1 м из таблицы и посчитает вес партии.', icon: 'Grid3x3', keywords: KW('арматуры'), label: 'Диаметр арматуры, мм', table: REBAR, def: '12', tname: 'Масса 1 м арматуры' }),
);

/** Таблицы весов как отдельные страницы */
function tablePage(slug: string, o: { title: string; h1: string; description: string; about: string; icon: string; keywords: string[]; table: [string | number, number][]; label: string; def: string; bar: number }): Calc {
  return {
    slug, title: o.title, h1: o.h1, description: o.description, about: o.about, category: 'construction', icon: o.icon, keywords: o.keywords,
    fields: [{ id: 'size', label: o.label, type: 'select', default: o.def, options: o.table.map(([k]) => ({ value: String(k), label: String(k) })) }, { id: 'len', label: 'Длина, чтобы узнать вес', type: 'number', default: String(o.bar), suffix: 'м' }],
    compute: (v) => {
      const row = o.table.find(([k]) => String(k) === v.size), L = num(v.len);
      if (!row || !pos(L)) return e('Выберите размер и укажите длину');
      return {
        items: [{ label: `Вес ${fmt(L, 2)} м`, value: `${fmt(row[1] * L, 2)} кг`, big: true }, { label: 'Вес 1 м', value: `${fmt(row[1], 3)} кг` }, { label: 'Метров в 1 тонне', value: fmt(1000 / row[1], 1) }],
        plot: { kind: 'bar', title: 'Масса 1 м проката', yLabel: 'кг/м', series: [{ name: 'кг/м', points: o.table.map(([, w], i): Pt => [i, w]) }], xLabels: o.table.map(([k]) => String(k)) },
        table: { title: 'Таблица массы 1 м и длины в тонне', columns: ['Размер', 'Вес 1 м, кг', `Вес ${fmt(L, 1)} м, кг`, 'Метров в тонне'], rows: o.table.map(([k, w]) => [String(k), fmt(w, 3), fmt(w * L, 2), fmt(1000 / w, 1)]) },
        note: 'Справочные массы по сортаменту для стали; фактический вес зависит от допусков проката.',
      };
    },
  };
}
SHAPES.push(
  tablePage('tablica-vesa-armatury', { title: 'Таблица веса арматуры', h1: 'Таблица веса арматуры по диаметрам', description: 'Таблица веса арматуры от 6 до 40 мм: масса погонного метра, вес прута заданной длины и количество метров в тонне. Расчёт по ГОСТ 5781 с графиком.', about: 'Таблица показывает вес 1 м арматуры для каждого диаметра. Введите длину, чтобы увидеть вес прутка или партии по каждому диаметру.', icon: 'Grid3x3', keywords: ['таблица веса арматуры', 'вес арматуры таблица', 'вес 1 метра арматуры', 'вес арматуры 12 мм', 'сколько метров арматуры в тонне', 'вес арматуры 10 мм', 'масса арматуры по ГОСТ 5781', 'вес арматуры 16'], table: REBAR, label: 'Выделить диаметр, мм', def: '12', bar: 11.7 }),
  tablePage('tablica-vesa-dvutavra', { title: 'Таблица веса двутавра', h1: 'Таблица веса двутавра по номерам', description: 'Таблица веса двутавровых балок от № 10 до № 60: масса погонного метра, вес балки заданной длины и количество метров в тонне. Сортамент по ГОСТ 8239.', about: 'Таблица показывает вес 1 м двутавра для каждого номера. Введите длину балки, чтобы увидеть её вес по каждому номеру.', icon: 'Construction', keywords: ['таблица веса двутавра', 'вес двутавра таблица', 'вес двутавра 20', 'вес 1 метра двутавра', 'вес двутавровой балки', 'двутавр 20б1 вес', 'сколько весит двутавр', 'масса двутавра по ГОСТ 8239'], table: BEAM, label: 'Выделить номер', def: '20', bar: 6 }),
);

SHAPES.push({
  slug: 'metallokalkulyator', title: 'Металлокалькулятор', h1: 'Металлокалькулятор: вес любого металлопроката', description: 'Универсальный металлокалькулятор: вес круга, квадрата, шестигранника, полосы, листа, трубы и профильной трубы из стали, нержавейки, алюминия, меди и латуни.', about: 'Выберите вид проката и металл, введите размеры, длину и количество. Калькулятор посчитает вес метра, штуки и партии.', category: 'construction', icon: 'Hammer',
  keywords: ['металлокалькулятор', 'калькулятор металла', 'калькулятор веса металла', 'вес металлопроката онлайн', 'калькулятор металлопроката', 'рассчитать вес металла', 'вес металла по размерам', 'калькулятор веса проката'],
  fields: [
    { id: 'shape', label: 'Вид проката', type: 'select', default: 'circle', options: [{ value: 'circle', label: 'Круг (пруток)' }, { value: 'square', label: 'Квадрат' }, { value: 'hex', label: 'Шестигранник' }, { value: 'strip', label: 'Полоса' }, { value: 'pipe', label: 'Труба круглая' }, { value: 'profile', label: 'Труба профильная' }, { value: 'sheet', label: 'Лист' }] },
    ...MF,
    { id: 'a', label: 'Размер A (диаметр, сторона, ширина), мм', type: 'number', default: '30' },
    { id: 'b', label: 'Размер B (вторая сторона, для листа — длина, мм)', type: 'number', default: '20', showIf: (v) => ['profile', 'sheet'].includes(v.shape) },
    { id: 't', label: 'Толщина (стенки, полосы, листа), мм', type: 'number', default: '3', showIf: (v) => ['strip', 'pipe', 'profile', 'sheet'].includes(v.shape) },
    ...LF.slice(1).map((f) => f),
    { id: 'L', label: 'Длина штуки (для листа не нужна), м', type: 'number', default: '6', showIf: (v) => v.shape !== 'sheet' },
  ],
  compute: (v) => {
    const a = num(v.a), b = num(v.b), t = num(v.t);
    let area = NaN;
    if (v.shape === 'circle') area = (PI * a * a) / 4;
    else if (v.shape === 'square') area = a * a;
    else if (v.shape === 'hex') area = (Math.sqrt(3) / 2) * a * a;
    else if (v.shape === 'strip') area = a * t;
    else if (v.shape === 'pipe') area = t > 0 && a > 2 * t ? PI * t * (a - t) : NaN;
    else if (v.shape === 'profile') area = t > 0 && t < Math.min(a, b) / 2 ? 2 * t * (a + b - 2 * t) : NaN;
    if (v.shape === 'sheet') {
      const r = rho(v.metal), n = Math.round(num(v.n)), pr = num(v.price) || 0;
      if (!pos(a, b, t, r, n)) return e('Укажите размеры листа');
      const one = (a / 1000) * (b / 1000) * (t / 1000) * r, tot = one * n;
      return { items: [{ label: 'Вес партии', value: `${fmt(tot, 2)} кг (${fmt(tot / 1000, 3)} т)`, big: true }, { label: 'Вес одного листа', value: `${fmt(one, 2)} кг` }, { label: 'Вес 1 м²', value: `${fmt((t / 1000) * r, 2)} кг` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(tot * pr) }] : [])] };
    }
    return byArea(v, area);
  },
});

/* ================= СТРОИТЕЛЬСТВО: УГЛЫ И ПЛИТКА ================= */
const GEO16: Calc[] = [
  {
    slug: 'kalkulyator-uglov', title: 'Калькулятор углов', h1: 'Калькулятор углов: градусы, радианы, уклон и треугольник', description: 'Переводите углы между градусами, радианами, градами и минутами, находите уклон в процентах и соотношении, решайте прямоугольный треугольник по углу и стороне.', about: 'Выберите режим: перевод единиц измерения угла, уклон (кровля, пандус, дорога) или прямоугольный треугольник по острому углу и одной стороне.', category: 'math', icon: 'Compass', popular: true,
    keywords: ['калькулятор углов', 'перевести градусы в радианы', 'уклон в градусах и процентах', 'угол наклона крыши', 'угол в процентах уклон', 'радианы в градусы', 'прямоугольный треугольник по углу и стороне', 'градусы минуты секунды'],
    fields: [
      { id: 'mode', label: 'Режим', type: 'select', default: 'conv', options: [{ value: 'conv', label: 'Перевод единиц' }, { value: 'slope', label: 'Уклон' }, { value: 'tri', label: 'Треугольник' }] },
      { id: 'u', label: 'Единица угла', type: 'select', default: 'deg', options: [{ value: 'deg', label: 'Градусы' }, { value: 'rad', label: 'Радианы' }, { value: 'grad', label: 'Грады' }, { value: 'turn', label: 'Обороты' }], showIf: (v) => v.mode === 'conv' },
      { id: 'x', label: 'Значение угла', type: 'number', default: '30', hint: 'Для режима «Уклон» и «Треугольник» — угол в градусах' },
      { id: 'side', label: 'Известная сторона (катет a — противолежащий углу)', type: 'number', default: '5', showIf: (v) => v.mode === 'tri' },
    ],
    compute: (v) => {
      const x = num(v.x);
      if (!fin(x)) return e('Введите значение угла');
      if (v.mode === 'conv') {
        const deg = v.u === 'rad' ? (x * 180) / PI : v.u === 'grad' ? x * 0.9 : v.u === 'turn' ? x * 360 : x, ad = Math.abs(deg), d = Math.floor(ad), mm = (ad - d) * 60, m = Math.floor(mm), s = (mm - m) * 60;
        return { items: [{ label: 'Градусы', value: `${fmtSig(Number(deg.toPrecision(10)))}°`, big: true }, { label: 'Радианы', value: fmtSig(Number(((deg * PI) / 180).toPrecision(10))) }, { label: 'Грады', value: fmtSig(Number((deg / 0.9).toPrecision(10))) }, { label: 'Обороты', value: fmtSig(Number((deg / 360).toPrecision(10))) }, { label: 'Градусы, минуты, секунды', value: `${deg < 0 ? '−' : ''}${d}° ${m}′ ${fmt(s, 2)}″` }, { label: 'Синус / косинус / тангенс', value: `${fmt(Math.sin((deg * PI) / 180), 4)} / ${fmt(Math.cos((deg * PI) / 180), 4)} / ${Math.abs(Math.cos((deg * PI) / 180)) < 1e-12 ? '—' : fmt(Math.tan((deg * PI) / 180), 4)}` }], plot: { title: 'Синус и косинус', xLabel: 'градусы', yLabel: 'значение', series: [{ name: 'sin', points: curve((q) => Math.sin((q * PI) / 180), 0, 360, 72) }, { name: 'cos', points: curve((q) => Math.cos((q * PI) / 180), 0, 360, 72) }], marks: [{ x: ((deg % 360) + 360) % 360, y: Math.sin((deg * PI) / 180), label: 'sin' }] } };
      }
      if (!(x > 0 && x < 90)) return e('Укажите острый угол от 0 до 90°');
      const r = (x * PI) / 180, tn = Math.tan(r);
      if (v.mode === 'slope') return { items: [{ label: 'Уклон', value: `${fmt(tn * 100, 2)} %`, big: true }, { label: 'Соотношение', value: `1 : ${fmt(1 / tn, 2)}` }, { label: 'Перепад на 1 м длины', value: `${fmt(tn * 1000, 1)} мм` }, { label: 'Перепад на 10 м', value: `${fmt(tn * 10, 2)} м` }, { label: 'Угол', value: `${fmt(x, 2)}°` }], plot: { title: 'Уклон в процентах при разном угле', xLabel: 'угол, °', yLabel: 'уклон, %', series: [{ name: 'Уклон', points: curve((q) => Math.tan((q * PI) / 180) * 100, 1, 45, 22) }], marks: [{ x, y: tn * 100, label: `${fmt(tn * 100, 1)} %` }] }, note: 'Для кровли часто задают уклон в градусах, а для пандусов и дорог — в процентах или в соотношении.' };
      const a = num(v.side);
      if (!pos(a)) return e('Укажите длину стороны');
      const b = a / tn, c = a / Math.sin(r);
      return { items: [{ label: 'Гипотенуза c', value: fmt(c, 4), big: true }, { label: 'Катет b (прилежащий)', value: fmt(b, 4) }, { label: 'Второй острый угол', value: `${fmt(90 - x, 3)}°` }, { label: 'Площадь', value: fmt((a * b) / 2, 4) }, { label: 'Периметр', value: fmt(a + b + c, 4) }], plot: { title: 'Прямоугольный треугольник', equal: true, series: [{ name: 'Треугольник', points: [[0, 0], [b, 0], [b, a], [0, 0]] }], marks: [{ x: 0, y: 0, label: `${fmt(x, 1)}°` }] } };
    },
  },
];

type TileOpt = { slug: string; title: string; h1: string; description: string; about: string; icon: string; keywords: string[]; mode: 'floor' | 'bath' | 'any' };
function tileCalc(o: TileOpt): Calc {
  const bath = o.mode === 'bath';
  const fields: Calc['fields'] = bath
    ? [
        { id: 'L', label: 'Длина ванной', type: 'number', default: '2.4', suffix: 'м' }, { id: 'W', label: 'Ширина ванной', type: 'number', default: '1.7', suffix: 'м' }, { id: 'H', label: 'Высота стен под плитку', type: 'number', default: '2.4', suffix: 'м' },
        { id: 'cut', label: 'Дверь, окна и ниши (не плитка)', type: 'number', default: '2.2', suffix: 'м²' },
        { id: 'tw', label: 'Плитка на стены: ширина', type: 'number', default: '250', suffix: 'мм' }, { id: 'th', label: 'Плитка на стены: высота', type: 'number', default: '400', suffix: 'мм' },
        { id: 'fw', label: 'Плитка на пол: ширина', type: 'number', default: '300', suffix: 'мм' }, { id: 'fh', label: 'Плитка на пол: высота', type: 'number', default: '300', suffix: 'мм' },
      ]
    : [
        { id: 'L', label: o.mode === 'floor' ? 'Длина комнаты' : 'Длина поверхности', type: 'number', default: o.mode === 'floor' ? '5' : '4', suffix: 'м' }, { id: 'W', label: o.mode === 'floor' ? 'Ширина комнаты' : 'Ширина / высота поверхности', type: 'number', default: o.mode === 'floor' ? '3.6' : '2.5', suffix: 'м' },
        { id: 'tw', label: 'Ширина плитки', type: 'number', default: o.mode === 'floor' ? '600' : '300', suffix: 'мм' }, { id: 'th', label: 'Высота плитки', type: 'number', default: o.mode === 'floor' ? '600' : '300', suffix: 'мм' },
      ];
  fields.push(
    { id: 'gap', label: 'Ширина шва', type: 'number', default: '2', suffix: 'мм' },
    { id: 'lay', label: 'Раскладка', type: 'select', default: 's', options: [{ value: 's', label: 'Прямая (запас ~7 %)' }, { value: 'd', label: 'По диагонали (~15 %)' }, { value: 'o', label: 'Вразбежку (~10 %)' }] },
    { id: 'box', label: 'Плиток в упаковке', type: 'number', default: '4' },
    { id: 'price', label: 'Цена плитки за м² (необязательно)', type: 'number', default: '0', suffix: '₽' },
  );
  return {
    slug: o.slug, title: o.title, h1: o.h1, description: o.description, about: o.about, category: 'construction', icon: o.icon, keywords: o.keywords, fields,
    compute: (v) => {
      const gap = num(v.gap) || 0, box = Math.round(num(v.box)) || 1, pr = num(v.price) || 0, k = v.lay === 'd' ? 1.15 : v.lay === 'o' ? 1.1 : 1.07;
      const one = (w: number, h: number) => ((w + gap) * (h + gap)) / 1e6;
      let parts: { name: string; area: number; w: number; h: number }[];
      if (bath) {
        const L = num(v.L), W = num(v.W), H = num(v.H), cut = num(v.cut) || 0;
        if (!pos(L, W, H) || !nn(cut)) return e('Укажите размеры ванной');
        const walls = 2 * (L + W) * H - cut;
        if (walls <= 0) return e('Площадь вычета больше площади стен');
        parts = [{ name: 'Стены', area: walls, w: num(v.tw), h: num(v.th) }, { name: 'Пол', area: L * W, w: num(v.fw), h: num(v.fh) }];
      } else {
        const L = num(v.L), W = num(v.W);
        if (!pos(L, W)) return e('Укажите размеры поверхности');
        parts = [{ name: o.mode === 'floor' ? 'Пол' : 'Поверхность', area: L * W, w: num(v.tw), h: num(v.th) }];
      }
      if (parts.some((p) => !pos(p.w, p.h) || gap < 0 || gap > 20)) return e('Укажите размеры плитки и шва (до 20 мм)');
      const rows = parts.map((p) => { const cnt = Math.ceil((p.area * k) / one(p.w, p.h)), boxes = Math.ceil(cnt / box); return { ...p, cnt, boxes, bought: boxes * box, grout: ((p.w + p.h) / (p.w * p.h)) * 8 * gap * 1.6 * p.area }; });
      const total = rows.reduce((a, r) => a + r.cnt, 0), area = rows.reduce((a, r) => a + r.area, 0), glue = area * 4.5, grout = rows.reduce((a, r) => a + r.grout, 0);
      const items: Item[] = [{ label: 'Плитки всего', value: `${fmt(total, 0)} шт.`, big: true }, { label: 'Упаковок', value: String(rows.reduce((a, r) => a + r.boxes, 0)) }, { label: 'Площадь укладки', value: `${fmt(area, 2)} м²` }, { label: 'Запас на подрезку', value: `${fmt((k - 1) * 100, 0)} %` }, { label: 'Клей (≈ 4,5 кг/м²)', value: `${fmt(glue, 0)} кг` }, { label: 'Затирка (оценка)', value: `${fmt(grout, 1)} кг` }];
      if (pr > 0) items.push({ label: 'Стоимость плитки', value: money(rows.reduce((a, r) => a + r.bought * one(r.w, r.h) * pr, 0)) });
      const alts: [number, number][] = [[200, 200], [300, 300], [400, 400], [600, 600]];
      return {
        items, chart: rows.length > 1 ? rows.map((r) => ({ label: r.name, value: r.cnt })) : undefined,
        table: { title: 'По поверхностям', columns: ['Поверхность', 'Площадь, м²', 'Плиток', 'Упаковок'], rows: rows.map((r) => [r.name, fmt(r.area, 2), String(r.cnt), String(r.boxes)]) },
        plot: { kind: 'bar', title: 'Сколько плиток при другом размере (квадратная плитка)', series: [{ name: 'Штук', points: alts.map(([w, h], i): Pt => [i, Math.ceil((area * k) / one(w, h))]) }], xLabels: alts.map(([w]) => `${w}×${w}`) },
        note: 'Клей и затирка — ориентировочный расход (слой клея около 5 мм, затирка по формуле для швов); точные значения указаны на упаковке материалов.',
      };
    },
  };
}
const TILES: Calc[] = [
  tileCalc({ slug: 'raschet-plitki-na-pol', title: 'Плитка на пол', h1: 'Калькулятор плитки на пол', mode: 'floor', icon: 'Grid3x3', description: 'Рассчитайте количество плитки на пол по размерам комнаты, размеру плитки и шва с учётом раскладки: число штук, упаковок, клей и затирка. Сравнение размеров.', about: 'Введите размеры комнаты и плитки, ширину шва и способ раскладки. Калькулятор определит число плиток и упаковок, расход клея и затирки.', keywords: ['калькулятор плитки на пол', 'расчёт плитки на пол', 'сколько плитки нужно на пол', 'плитка на пол по диагонали запас', 'сколько плиток в упаковке расчёт', 'расчёт количества плитки', 'плитка 60 на 60 расчёт', 'запас плитки на подрезку'] }),
  tileCalc({ slug: 'raschet-plitki-dlya-vannoj', title: 'Плитка для ванной', h1: 'Калькулятор плитки для ванной комнаты', mode: 'bath', icon: 'Bath', description: 'Рассчитайте плитку для ванной: стены и пол отдельно, вычет двери и окон, число плиток и упаковок, клей и затирка. Подходит для санузла и туалета.', about: 'Введите размеры ванной, высоту плитки на стенах и размеры плитки для стен и пола. Калькулятор посчитает материалы по каждой поверхности.', keywords: ['калькулятор плитки для ванной', 'расчёт плитки в ванную', 'сколько плитки нужно на ванную комнату', 'плитка на стены в ванной расчёт', 'расчёт плитки для санузла', 'плитка в туалет расчёт', 'расчёт плитки на стены', 'плитка в ванной на пол и стены'] }),
  tileCalc({ slug: 'kalkulyator-plitki', title: 'Калькулятор плитки', h1: 'Калькулятор плитки: количество, упаковки, клей и затирка', mode: 'any', icon: 'BrickWall', description: 'Универсальный калькулятор плитки для стены, фартука или пола: число плиток и упаковок по размерам, шву и раскладке, расход клея и затирки, график по размерам.', about: 'Введите размеры поверхности и плитки. Калькулятор покажет, сколько плиток и упаковок нужно, и сравнит расход при разных размерах плитки.', keywords: ['калькулятор плитки', 'расчёт плитки', 'сколько плитки нужно', 'расчёт плитки на стену', 'расчёт плитки на фартук', 'калькулятор плитки онлайн', 'расход плитки на квадратный метр', 'сколько плиток в 1 м2'] }),
];

/* ================= ФИНАНСЫ И ПРОЧЕЕ ================= */
const MISC: Calc[] = [
  {
    slug: 'kalkulyator-kvt', title: 'Калькулятор кВт', h1: 'Калькулятор кВт: мощность, ток, кВА и стоимость электроэнергии', description: 'Переводите киловатты в ватты, лошадиные силы и киловольт-амперы, находите ток для сети 220 и 380 В и считайте стоимость электроэнергии по времени работы и тарифу.', about: 'Введите мощность в киловаттах и коэффициент мощности. Калькулятор покажет мощность в других единицах, силу тока для одной и трёх фаз и расход электроэнергии.', category: 'science', icon: 'Zap',
    keywords: ['калькулятор квт', 'перевести квт в амперы', 'квт в лошадиные силы', 'квт в ква', 'ток по мощности 380 в', 'расчёт мощности и тока', 'сколько ампер в киловатте', 'стоимость электроэнергии по квт'],
    fields: [{ id: 'p', label: 'Мощность', type: 'number', default: '7.5', suffix: 'кВт' }, { id: 'cos', label: 'Коэффициент мощности cos φ', type: 'number', default: '0.85' }, { id: 'h', label: 'Работа в сутки', type: 'number', default: '6', suffix: 'ч' }, { id: 'tar', label: 'Тариф', type: 'number', default: '6.5', suffix: '₽/кВт·ч' }],
    compute: (v) => {
      const p = num(v.p), cos = num(v.cos), h = num(v.h) || 0, tar = num(v.tar) || 0;
      if (!pos(p, cos) || cos > 1 || !nn(h, tar) || h > 24) return e('Введите мощность и cos φ от 0 до 1');
      const i1 = (p * 1000) / (220 * cos), i3 = (p * 1000) / (Math.sqrt(3) * 380 * cos), kwh = p * h * 30;
      return { items: [{ label: 'Ватты', value: `${fmt(p * 1000, 0)} Вт`, big: true }, { label: 'Лошадиные силы (метрические)', value: fmt(p * 1.35962, 2) }, { label: 'Полная мощность', value: `${fmt(p / cos, 2)} кВА` }, { label: 'Ток, 1 фаза 220 В', value: `${fmt(i1, 1)} А` }, { label: 'Ток, 3 фазы 380 В', value: `${fmt(i3, 1)} А` }, { label: 'Электроэнергия за месяц', value: `${fmt(kwh, 0)} кВт·ч` }, { label: 'Стоимость за месяц', value: money(kwh * tar) }], plot: { title: 'Ток при разной мощности (380 В)', xLabel: 'кВт', yLabel: 'А', series: [{ name: 'Три фазы', points: curve((x) => (x * 1000) / (Math.sqrt(3) * 380 * cos), 0, p * 2, 20) }], marks: [{ x: p, y: i3, label: `${fmt(i3, 1)} А` }] } };
    },
  },
  {
    slug: 'kalkulyator-nmck', title: 'Калькулятор НМЦК', h1: 'Калькулятор НМЦК: начальная максимальная цена контракта', description: 'Рассчитайте начальную максимальную цену контракта методом сопоставимых рыночных цен: среднее, коэффициент вариации, проверка однородности и НМЦК по количеству.', about: 'Введите до пяти ценовых предложений и количество товара. Калькулятор найдёт среднюю цену, коэффициент вариации и НМЦК, а также проверит однородность ценовой информации.', category: 'business', icon: 'Receipt',
    keywords: ['калькулятор нмцк', 'расчёт нмцк', 'начальная максимальная цена контракта', 'нмцк метод сопоставимых рыночных цен', 'коэффициент вариации нмцк', 'расчёт нмцк по 44-фз', 'обоснование нмцк', 'нмцк онлайн'],
    fields: [...[1, 2, 3, 4, 5].map((k): Calc['fields'][number] => ({ id: 'p' + k, label: `Цена предложения ${k}`, type: 'number', default: ['1180', '1250', '1215', '1300', ''][k - 1], suffix: '₽' })), { id: 'q', label: 'Количество', type: 'number', default: '100', suffix: 'ед.' }],
    compute: (v) => {
      const ps = [1, 2, 3, 4, 5].map((k) => num(v['p' + k])).filter((x) => Number.isFinite(x) && x > 0), q = num(v.q);
      if (ps.length < 3 || !pos(q)) return e('Нужно не менее трёх цен и количество');
      const avg = ps.reduce((a, b) => a + b, 0) / ps.length, sd = Math.sqrt(ps.reduce((a, b) => a + (b - avg) ** 2, 0) / (ps.length - 1)), cv = (sd / avg) * 100;
      return { items: [{ label: 'НМЦК', value: money(avg * q), big: true }, { label: 'Средняя цена за единицу', value: money(avg) }, { label: 'Среднеквадратичное отклонение', value: money(sd) }, { label: 'Коэффициент вариации', value: pct(cv, 2) }, { label: 'Однородность', value: cv <= 33 ? 'совокупность однородна (вариация не более 33 %)' : 'вариация выше 33 %: исключите выбивающиеся цены' }, { label: 'Минимальная цена', value: money(Math.min(...ps)) }], plot: { kind: 'bar', title: 'Ценовые предложения', yLabel: '₽', series: [{ name: 'Цена', points: ps.map((x, i): Pt => [i, x]) }], xLabels: ps.map((_, i) => `№${i + 1}`) }, note: 'Расчёт методом сопоставимых рыночных цен (44-ФЗ): средняя цена умножается на количество, однородность проверяется коэффициентом вариации.' };
    },
  },
  {
    slug: 'kalkulyator-dekretnyh', title: 'Калькулятор декретных', h1: 'Калькулятор декретных выплат: пособие по беременности и родам', description: 'Рассчитайте пособие по беременности и родам: средний дневной заработок за два года с учётом предельной базы, минимум по МРОТ, 140, 156 или 194 дня выплаты.', about: 'Введите доходы за два расчётных года, предельные базы и число дней отпуска. Калькулятор найдёт средний дневной заработок и размер пособия.', category: 'kids', icon: 'Baby', popular: true,
    keywords: ['калькулятор декретных', 'расчёт декретных выплат', 'пособие по беременности и родам расчёт', 'сколько будет декретных', 'максимальное пособие по беременности и родам', 'декретные 2026', 'средний дневной заработок для декретных', 'пособие 140 дней'],
    fields: [
      { id: 'i1', label: 'Доход за первый расчётный год', type: 'number', default: '1500000', suffix: '₽' }, { id: 'i2', label: 'Доход за второй расчётный год', type: 'number', default: '1800000', suffix: '₽' },
      { id: 'l1', label: 'Предельная база за первый год', type: 'number', default: '2225000', suffix: '₽', hint: 'Для декрета в 2026 году: 2024 год — 2 225 000 ₽' }, { id: 'l2', label: 'Предельная база за второй год', type: 'number', default: '2759000', suffix: '₽', hint: 'Для декрета в 2026 году: 2025 год — 2 759 000 ₽' },
      { id: 'ex', label: 'Исключаемые дни (больничные, декрет)', type: 'number', default: '0', suffix: 'дн.' },
      { id: 'days', label: 'Продолжительность отпуска', type: 'select', default: '140', options: [{ value: '140', label: '140 дней' }, { value: '156', label: '156 дней' }, { value: '194', label: '194 дня' }] },
      { id: 'mrot', label: 'МРОТ на день наступления отпуска', type: 'number', default: '27093', suffix: '₽' },
    ],
    compute: (v) => {
      const i1 = num(v.i1) || 0, i2 = num(v.i2) || 0, l1 = num(v.l1), l2 = num(v.l2), ex = num(v.ex) || 0, days = num(v.days), mrot = num(v.mrot);
      if (!pos(l1, l2, days, mrot) || !nn(i1, i2, ex) || ex >= 730) return e('Укажите доходы, предельные базы, МРОТ и дни');
      const base = Math.min(i1, l1) + Math.min(i2, l2), daily = base / (730 - ex), minD = (mrot * 24) / 730, maxD = (l1 + l2) / 730, d = Math.max(minD, Math.min(daily, maxD));
      return { items: [{ label: 'Пособие', value: money(d * days), big: true }, { label: 'Средний дневной заработок', value: money(d) }, { label: 'Заработок для расчёта за 2 года', value: money(base) }, { label: 'Минимальный дневной (МРОТ × 24 / 730)', value: money(minD) }, { label: 'Максимальный дневной', value: money(maxD) }, { label: 'В среднем в месяц отпуска', value: money((d * days) / (days / 30.4)) }], plot: { title: 'Пособие и годовой доход (равный в оба года)', xLabel: 'доход за год, тыс. ₽', yLabel: '₽', series: [{ name: 'Пособие', points: curve((x) => Math.max(minD, Math.min((Math.min(x * 1000, l1) + Math.min(x * 1000, l2)) / (730 - ex), maxD)) * days, 100, Math.max(l1, l2) / 1000 * 1.2, 24) }], marks: [{ x: (i1 + i2) / 2000, y: d * days, label: 'ваш расчёт' }] }, note: NOTE26 + ' Расчётные годы и предельные базы определяются годом наступления отпуска.' };
    },
  },
  {
    slug: 'penya-po-nalogam', title: 'Калькулятор пени по налогам', h1: 'Калькулятор пени по налогам: расчёт 1/300 и 1/150 ставки ЦБ', description: 'Рассчитайте пеню по налогам и взносам: недоимка, период просрочки, ставка рефинансирования 1/300 и 1/150 для организаций с 31-го дня. График роста пени по дням.', about: 'Введите сумму недоимки, срок уплаты, дату погашения и ключевую ставку. Калькулятор посчитает пеню и покажет, как она растёт по дням.', category: 'taxes', icon: 'Percent',
    keywords: ['калькулятор пени по налогам', 'расчёт пени по налогам', 'пеня по налогам 1/300', 'пеня 1/150 с 31 дня', 'пени за просрочку налога', 'как посчитать пени по налогу', 'пеня налоговая калькулятор', 'ставка пени по налогам'],
    fields: [
      { id: 'S', label: 'Недоимка', type: 'number', default: '250000', suffix: '₽' }, { id: 'd0', label: 'Срок уплаты', type: 'date', default: '2026-01-28' }, { id: 'd1', label: 'Дата погашения', type: 'date', default: '2026-04-28' },
      { id: 'who', label: 'Плательщик', type: 'select', default: 'org', options: [{ value: 'org', label: 'Организация' }, { value: 'ip', label: 'ИП / физлицо' }] },
      { id: 'r', label: 'Ключевая ставка', type: 'number', default: '16', suffix: '%', hint: 'Ставка на период просрочки; при её изменении пересчитывайте по периодам' },
    ],
    compute: (v) => {
      const S = num(v.S), r = num(v.r), a = parseDate(v.d0), b = parseDate(v.d1);
      if (!pos(S, r) || !a || !b) return e('Укажите недоимку, даты и ставку');
      const days = Math.round((b.getTime() - a.getTime()) / 86400000);
      if (days <= 0) return e('Дата погашения должна быть позже срока уплаты');
      const org = v.who === 'org', pen = (n: number) => { const d1 = Math.min(n, 30), d2 = Math.max(0, n - 30); return S * (r / 100) * (d1 / 300 + d2 / (org ? 150 : 300)); };
      return { items: [{ label: 'Пеня', value: money(pen(days)), big: true }, { label: 'Дней просрочки', value: String(days) }, { label: 'Всего к уплате', value: money(S + pen(days)) }, { label: 'Пеня за первые 30 дней (1/300)', value: money(pen(Math.min(days, 30))) }, { label: 'Пеня с 31-го дня', value: days > 30 ? `${money(pen(days) - pen(30))} (${org ? '1/150' : '1/300'})` : 'не начисляется' }], plot: { title: 'Рост пени по дням', xLabel: 'дней просрочки', yLabel: '₽', series: [{ name: 'Пеня', points: curve(pen, 0, Math.max(days * 1.2, 60), 30) }], marks: [{ x: days, y: pen(days), label: money(pen(days)) }] }, note: NOTE26 + ' Для точного расчёта учитывайте ставку, действовавшую в каждый период просрочки.' };
    },
  },
  {
    slug: 'kalkulyator-semejnoj-ipoteki', title: 'Калькулятор семейной ипотеки', h1: 'Калькулятор семейной ипотеки: платёж, переплата и выгода', description: 'Рассчитайте семейную ипотеку: ежемесячный платёж, переплату и выгоду по сравнению с обычной ипотекой по рыночной ставке. График остатка долга за весь срок.', about: 'Введите стоимость жилья, первый взнос, срок и ставки. Калькулятор посчитает платёж по льготной ставке и сравнит его с рыночной.', category: 'finance', icon: 'Home',
    keywords: ['калькулятор семейной ипотеки', 'расчёт семейной ипотеки', 'семейная ипотека 6 процентов', 'платёж по семейной ипотеке', 'переплата по семейной ипотеке', 'семейная ипотека или обычная', 'ипотека для семей с детьми калькулятор', 'семейная ипотека 2026'],
    fields: [
      { id: 'P', label: 'Стоимость жилья', type: 'number', default: '9000000', suffix: '₽', slider: { min: 1000000, max: 30000000, step: 100000 } }, { id: 'dp', label: 'Первый взнос', type: 'number', default: '20', suffix: '%', slider: { min: 10, max: 90, step: 1 } },
      { id: 'y', label: 'Срок', type: 'number', default: '30', suffix: 'лет', slider: { min: 1, max: 30, step: 1 } }, { id: 'r', label: 'Ставка по семейной ипотеке', type: 'number', default: '6', suffix: '%', hint: 'Условия программы меняются — проверьте в банке' }, { id: 'm', label: 'Рыночная ставка для сравнения', type: 'number', default: '17', suffix: '%' },
    ],
    compute: (v) => {
      const P = num(v.P), dp = num(v.dp), y = Math.round(num(v.y)), r = num(v.r), m = num(v.m);
      if (!pos(P, y) || !(dp >= 0 && dp < 100) || !nn(r, m) || y > 40) return e('Укажите стоимость, взнос, срок и ставки');
      const loan = P * (1 - dp / 100), n = y * 12, A = buildSchedule(loan, r, n, 'annuity'), B = buildSchedule(loan, m, n, 'annuity'), at = (s: ReturnType<typeof buildSchedule>, yr: number) => s.rows[Math.min(yr * 12, s.rows.length) - 1]?.balance ?? 0;
      return { items: [{ label: 'Платёж по семейной ипотеке', value: money(A.firstPayment), big: true }, { label: 'Сумма кредита', value: money(loan) }, { label: 'Переплата', value: money(A.totalInterest) }, { label: 'Платёж по рыночной ставке', value: money(B.firstPayment) }, { label: 'Экономия на платежах в месяц', value: money(B.firstPayment - A.firstPayment) }, { label: 'Экономия на переплате', value: money(B.totalInterest - A.totalInterest) }, { label: 'Общая выплата', value: money(A.totalPaid) }], chart: [{ label: 'Основной долг', value: loan }, { label: 'Проценты', value: A.totalInterest }], plot: { title: 'Остаток долга по годам', xLabel: 'лет', yLabel: '₽', series: [{ name: 'Семейная', points: Array.from({ length: y + 1 }, (_, k): Pt => [k, k === 0 ? loan : at(A, k)]) }, { name: 'Рыночная', points: Array.from({ length: y + 1 }, (_, k): Pt => [k, k === 0 ? loan : at(B, k)]) }] }, note: NOTE26 + ' Лимит суммы кредита, ставка и условия программы устанавливаются государством и банками.' };
    },
  },
];

/* ================= АВТО, ЗДОРОВЬЕ, СПОРТ, ПРОЧЕЕ ================= */
const ETC_3_5: [number, number][] = [[1000, 1.5], [1500, 1.7], [1800, 2.5], [2300, 2.7], [3000, 3], [Infinity, 3.6]];
const ETC_5: [number, number][] = [[1000, 3], [1500, 3.2], [1800, 3.5], [2300, 4.8], [3000, 5], [Infinity, 5.7]];
const NEW: [number, number, number][] = [[8500, 0.54, 2.5], [16700, 0.48, 3.5], [42300, 0.48, 5.5], [84500, 0.48, 7.5], [169000, 0.48, 15], [Infinity, 0.48, 20]];
const duty = (age: string, price: number, cc: number) => {
  if (age === 'new') { const [, p, minE] = NEW.find(([lim]) => price <= lim)!; return Math.max(price * p, cc * minE); }
  return cc * (age === 'mid' ? ETC_3_5 : ETC_5).find(([lim]) => cc <= lim)![1];
};
const MORE: Calc[] = [
  {
    slug: 'kalkulyator-rastamozhki-avto', title: 'Калькулятор растаможки авто', h1: 'Калькулятор растаможки автомобиля для физических лиц', description: 'Рассчитайте таможенную пошлину при ввозе авто физлицом: ставки по возрасту (до 3, 3–5, старше 5 лет), объёму двигателя и цене, утильсбор и итог в рублях.', about: 'Введите цену авто в евро, курс, возраст и объём двигателя. Калькулятор определит единую таможенную пошлину по ставкам ЕАЭС и итоговую стоимость с утильсбором.', category: 'auto', icon: 'Car', popular: true,
    keywords: ['калькулятор растаможки авто', 'растаможка автомобиля физлицом', 'таможенная пошлина на авто', 'растаможка авто старше 5 лет', 'растаможка авто 3-5 лет', 'утилизационный сбор авто', 'стоимость растаможки по объёму двигателя', 'ввоз авто из-за границы расчёт'],
    fields: [
      { id: 'price', label: 'Цена автомобиля', type: 'number', default: '12000', suffix: '€' }, { id: 'rate', label: 'Курс евро', type: 'number', default: '90', suffix: '₽', hint: 'Курс ЦБ на дату подачи декларации' },
      { id: 'age', label: 'Возраст автомобиля', type: 'select', default: 'mid', options: [{ value: 'new', label: 'до 3 лет' }, { value: 'mid', label: '3–5 лет' }, { value: 'old', label: 'старше 5 лет' }] }, { id: 'cc', label: 'Объём двигателя', type: 'number', default: '1800', suffix: 'см³' },
      { id: 'util', label: 'Утилизационный сбор', type: 'number', default: '5200', suffix: '₽', hint: 'Для личного использования, двигатель до 3 л: 3 400 ₽ (до 3 лет), 5 200 ₽ (старше). Для других случаев — по таблице' }, { id: 'fee', label: 'Таможенный сбор за оформление', type: 'number', default: '4269', suffix: '₽', hint: 'Зависит от таможенной стоимости (таблица ФТС)' },
    ],
    compute: (v) => {
      const price = num(v.price), rate = num(v.rate), cc = num(v.cc), util = num(v.util) || 0, fee = num(v.fee) || 0;
      if (!pos(price, rate, cc) || !nn(util, fee) || !['new', 'mid', 'old'].includes(v.age)) return e('Укажите цену, курс, возраст и объём двигателя');
      const d = duty(v.age, price, cc), total = (price + d) * rate + util + fee, labels: Record<string, string> = { new: 'до 3 лет', mid: '3–5 лет', old: 'старше 5 лет' };
      return { items: [{ label: 'Итого с автомобилем', value: money(total), big: true }, { label: 'Таможенная пошлина', value: `${fmt(d, 0)} € (${money(d * rate)})` }, { label: 'Стоимость авто в рублях', value: money(price * rate) }, { label: 'Утильсбор', value: money(util) }, { label: 'Сбор за оформление', value: money(fee) }, { label: 'Расходы на ввоз сверх цены', value: money(total - price * rate) }], plot: { kind: 'bar', title: 'Пошлина при разном возрасте авто', yLabel: '€', series: [{ name: 'Пошлина', points: [['new', 'mid', 'old'].map((a, i): Pt => [i, duty(a, price, cc)])][0] }], xLabels: ['до 3 лет', '3–5 лет', 'старше 5'] }, note: `Возраст: ${labels[v.age]}. Ставки ЕАЭС для физических лиц и размеры сборов меняются, а для мощных авто и частого ввоза утильсбор считается иначе: сверяйте расчёт на сайте ФТС.` };
    },
  },
  {
    slug: 'kalkulyator-kurilshchika', title: 'Калькулятор курильщика', h1: 'Калькулятор курильщика: сколько стоит курение', description: 'Узнайте, сколько денег уходит на сигареты в день, месяц, год и за все годы курения, и сколько можно накопить, бросив курить. График накоплений.', about: 'Введите число сигарет в день, цену пачки и стаж. Калькулятор покажет расходы за разные периоды и сумму, которую можно отложить, отказавшись от курения.', category: 'health', icon: 'Wind',
    keywords: ['калькулятор курильщика', 'сколько стоит курение', 'сколько тратишь на сигареты в год', 'сколько денег уходит на сигареты', 'калькулятор бросить курить', 'сколько накопить если бросить курить', 'расход на сигареты за год', 'стоимость курения за всю жизнь'],
    fields: [{ id: 'n', label: 'Сигарет в день', type: 'number', default: '15', slider: { min: 1, max: 60, step: 1 } }, { id: 'pack', label: 'Сигарет в пачке', type: 'number', default: '20' }, { id: 'price', label: 'Цена пачки', type: 'number', default: '200', suffix: '₽' }, { id: 'yrs', label: 'Стаж курения', type: 'number', default: '10', suffix: 'лет' }, { id: 'rate', label: 'Доходность накоплений', type: 'number', default: '10', suffix: '% годовых' }],
    compute: (v) => {
      const n = num(v.n), pack = num(v.pack), price = num(v.price), yrs = num(v.yrs) || 0, rate = num(v.rate) || 0;
      if (!pos(n, pack, price) || !nn(yrs, rate)) return e('Укажите число сигарет, размер и цену пачки');
      const day = (n / pack) * price, yr = day * 365, i = rate / 1200, fv = (k: number) => (i === 0 ? (yr / 12) * k : (yr / 12) * ((Math.pow(1 + i, k) - 1) / i));
      return { items: [{ label: 'В год', value: money(yr), big: true }, { label: 'В день', value: money(day) }, { label: 'В месяц', value: money(day * 30.4) }, { label: `За ${fmt(yrs, 0)} ${plural(yrs, ['год', 'года', 'лет'])} стажа`, value: money(yr * yrs) }, { label: 'Выкуренных сигарет за год', value: fmt(n * 365, 0) }, { label: 'Накопится за 10 лет (без курения)', value: money(fv(120)) }], plot: { title: 'Накопления, если не тратить на сигареты', xLabel: 'лет', yLabel: '₽', series: [{ name: 'Накопления', points: curve((x) => fv(x * 12), 0, 10, 20) }, { name: 'Только отложенные деньги', points: curve((x) => yr * x, 0, 10, 10) }] }, note: 'Курение вредит здоровью: если хотите бросить, поможет врач и бесплатная горячая линия 8-800-200-0-200 по вопросам отказа от курения.' };
    },
  },
  {
    slug: 'sovmestimost-krovi', title: 'Совместимость крови', h1: 'Калькулятор совместимости крови донора и реципиента', description: 'Проверьте совместимость групп крови и резус-фактора при переливании эритроцитов: подходит ли донор реципиенту. Таблица совместимости всех групп.', about: 'Выберите группу и резус донора и реципиента. Калькулятор сообщит, совместимы ли они при переливании эритроцитной массы, и покажет таблицу всех сочетаний.', category: 'health', icon: 'Droplet',
    keywords: ['совместимость крови', 'калькулятор совместимости крови', 'таблица совместимости групп крови', 'кому подходит первая группа крови', 'совместимость групп крови при переливании', 'универсальный донор', 'резус фактор совместимость', 'группа крови и резус донора'],
    fields: [{ id: 'dg', label: 'Группа донора', type: 'select', default: 'O', options: ['O', 'A', 'B', 'AB'].map((x) => ({ value: x, label: x })) }, { id: 'dr', label: 'Резус донора', type: 'select', default: '+', options: [{ value: '+', label: 'Rh+' }, { value: '-', label: 'Rh−' }] }, { id: 'rg', label: 'Группа реципиента', type: 'select', default: 'A', options: ['O', 'A', 'B', 'AB'].map((x) => ({ value: x, label: x })) }, { id: 'rr', label: 'Резус реципиента', type: 'select', default: '+', options: [{ value: '+', label: 'Rh+' }, { value: '-', label: 'Rh−' }] }],
    compute: (v) => {
      const ok = (dg: string, dr: string, rg: string, rr: string) => (dg === 'O' || dg === rg || rg === 'AB') && (dr === '-' || rr === '+');
      const G = ['O', 'A', 'B', 'AB'], good = ok(v.dg, v.dr, v.rg, v.rr);
      return { items: [{ label: 'Переливание эритроцитов', value: good ? 'совместимо' : 'несовместимо', big: true }, { label: 'Донор', value: `${v.dg} Rh${v.dr === '+' ? '+' : '−'}` }, { label: 'Реципиент', value: `${v.rg} Rh${v.rr === '+' ? '+' : '−'}` }, { label: 'Группа по ABO', value: v.dg === 'O' || v.dg === v.rg || v.rg === 'AB' ? 'подходит' : 'не подходит' }, { label: 'Резус-фактор', value: v.dr === '-' || v.rr === '+' ? 'подходит' : 'не подходит: Rh+ донор — Rh− реципиенту' }], table: { title: 'Совместимость по группам (с учётом резуса — см. правило ниже)', columns: ['Донор \\ Реципиент', ...G], rows: G.map((d) => [d, ...G.map((r) => (ok(d, '-', r, '+') ? 'да' : 'нет'))]) }, note: 'Это справочная схема для эритроцитной массы. Фактическая совместимость определяется лабораторными пробами и врачом; самолечение и «подбор» доноров без медицинской проверки опасны.' };
    },
  },
  {
    slug: 'gruppa-krovi-rebenka', title: 'Группа крови ребёнка', h1: 'Группа крови ребёнка по группам родителей', description: 'Узнайте, какая группа крови и резус-фактор возможны у ребёнка по группам крови мамы и папы, и какие группы у ребёнка исключены. Таблица вариантов.', about: 'Выберите группу и резус обоих родителей. Калькулятор определит возможные группы крови ребёнка по законам наследования системы ABO и резус-фактора.', category: 'health', icon: 'Users',
    keywords: ['группа крови ребёнка', 'калькулятор группы крови ребёнка', 'группа крови ребёнка по родителям', 'какая группа крови у ребёнка будет', 'наследование группы крови', 'резус фактор ребёнка по родителям', 'группа крови у ребёнка если у мамы первая', 'таблица наследования групп крови'],
    fields: [{ id: 'mg', label: 'Группа мамы', type: 'select', default: 'A', options: ['O', 'A', 'B', 'AB'].map((x) => ({ value: x, label: x })) }, { id: 'mr', label: 'Резус мамы', type: 'select', default: '+', options: [{ value: '+', label: 'Rh+' }, { value: '-', label: 'Rh−' }] }, { id: 'fg', label: 'Группа папы', type: 'select', default: 'B', options: ['O', 'A', 'B', 'AB'].map((x) => ({ value: x, label: x })) }, { id: 'fr', label: 'Резус папы', type: 'select', default: '+', options: [{ value: '+', label: 'Rh+' }, { value: '-', label: 'Rh−' }] }],
    compute: (v) => {
      const al: Record<string, string[]> = { O: ['O'], A: ['A', 'O'], B: ['B', 'O'], AB: ['A', 'B'] }, grp = (x: string, y: string) => { const s = [x, y].sort().join(''); return s === 'AA' || s === 'AO' ? 'A' : s === 'BB' || s === 'BO' ? 'B' : s === 'AB' ? 'AB' : 'O'; };
      const poss = new Set<string>(); for (const a of al[v.mg]) for (const b of al[v.fg]) poss.add(grp(a, b));
      const rh = v.mr === '-' && v.fr === '-' ? ['Rh−'] : ['Rh+', 'Rh−'], G = ['O', 'A', 'B', 'AB'];
      return { items: [{ label: 'Возможные группы ребёнка', value: G.filter((g) => poss.has(g)).join(', '), big: true }, { label: 'Невозможные группы', value: G.filter((g) => !poss.has(g)).join(', ') || 'нет' }, { label: 'Резус-фактор ребёнка', value: rh.join(' или ') + (rh.length === 1 ? ' (оба родителя Rh−)' : '') }], table: { title: 'Возможность каждой группы', columns: ['Группа ребёнка', 'Возможна'], rows: G.map((g) => [g, poss.has(g) ? 'да' : 'нет']) }, chart: G.filter((g) => poss.has(g)).map((g) => ({ label: g, value: 1 })), note: 'Группа определяется аллелями A, B и O: у родителей групп A и B генотип может быть скрыто смешанным, поэтому показаны все допустимые варианты. Точный результат даёт анализ крови.' };
    },
  },
  {
    slug: 'kalkulyator-snoubord', title: 'Калькулятор сноуборда', h1: 'Калькулятор сноуборда: длина, ширина и стойка по росту и весу', description: 'Подберите длину сноуборда по росту, весу и стилю катания, оцените нужную ширину по размеру ботинок и ширину стойки с рекомендуемыми углами установки креплений.', about: 'Введите рост, вес, размер ботинок и стиль катания. Калькулятор подскажет диапазон длины доски, ширину стойки и стартовые углы креплений.', category: 'sport', icon: 'Mountain',
    keywords: ['калькулятор сноуборда', 'подобрать сноуборд по росту', 'длина сноуборда по росту и весу', 'какой размер сноуборда выбрать', 'ширина стойки на сноуборде', 'углы креплений сноуборда', 'сноуборд по размеру ботинок', 'как выбрать длину сноуборда'],
    fields: [{ id: 'h', label: 'Рост', type: 'number', default: '178', suffix: 'см' }, { id: 'w', label: 'Вес', type: 'number', default: '75', suffix: 'кг' }, { id: 'boot', label: 'Размер ботинок (EU)', type: 'number', default: '43' }, { id: 'st', label: 'Стиль катания', type: 'select', default: 'all', options: [{ value: 'park', label: 'Парк / фристайл' }, { value: 'all', label: 'Универсал' }, { value: 'free', label: 'Фрирайд / скорость' }] }],
    compute: (v) => {
      const h = num(v.h), w = num(v.w), boot = num(v.boot);
      if (!pos(h, w, boot) || h < 100 || h > 220 || w < 25 || w > 160 || boot < 30 || boot > 52) return e('Проверьте рост, вес и размер ботинок');
      const off: Record<string, number> = { park: -23, all: -17, free: -10 }, bmi = w / (h / 100) ** 2, adj = (bmi - 22) * 1.2, mid = h + off[v.st] + adj, lo = Math.round(mid - 3), hi = Math.round(mid + 3);
      const wide = boot >= 45 ? 'широкая (Wide), ширина по талии 260 мм и более' : boot >= 43 ? 'обычная, ширина по талии 250–256 мм' : 'обычная или узкая, ширина по талии до 250 мм', stance = Math.round(h * 0.3), ang = v.st === 'park' ? '+15° / −15° (утка)' : v.st === 'free' ? '+30° / +15° или +40° / +30°' : '+15° / −6° или +18° / 0°';
      return { items: [{ label: 'Длина доски', value: `${lo}–${hi} см`, big: true }, { label: 'Ширина доски', value: wide }, { label: 'Ширина стойки', value: `около ${stance} см` }, { label: 'Углы креплений (передняя / задняя)', value: ang }, { label: 'ИМТ (учтён в расчёте)', value: fmt(bmi, 1) }], plot: { kind: 'bar', title: 'Рекомендуемая длина по стилю', yLabel: 'см', series: [{ name: 'Длина', points: (['park', 'all', 'free'] as const).map((s, i): Pt => [i, h + off[s] + adj]) }], xLabels: ['Парк', 'Универсал', 'Фрирайд'] }, note: 'Это ориентиры: при опыте, любимом стиле и конкретной модели длину уточняют по таблице производителя, а в магазине доску лучше примерить.' };
    },
  },
  {
    slug: 'kalkulyator-metrov', title: 'Калькулятор метров', h1: 'Калькулятор метров: сложение и вычитание длин в разных единицах', description: 'Складывайте и вычитайте длины в метрах, сантиметрах, миллиметрах, футах и дюймах: итог показывается во всех единицах сразу, с долей каждой длины на диаграмме.', about: 'Введите до пяти длин и выберите единицу для каждой. Калькулятор приведёт их к метрам, сложит или вычтет и покажет итог в разных единицах.', category: 'other', icon: 'Ruler',
    keywords: ['калькулятор метров', 'сложить метры и сантиметры', 'калькулятор длин', 'сложение длин онлайн', 'перевод метров в сантиметры и миллиметры', 'метры в футы и дюймы', 'вычитание длин', 'сумма длин в метрах'],
    fields: [...[1, 2, 3, 4, 5].flatMap((k): Calc['fields'] => [{ id: 'a' + k, label: `Длина ${k}`, type: 'number', default: ['2.5', '85', '120', '', ''][k - 1] }, { id: 'u' + k, label: `Единица ${k}`, type: 'select', default: ['m', 'cm', 'mm', 'm', 'm'][k - 1], options: [{ value: 'm', label: 'м' }, { value: 'cm', label: 'см' }, { value: 'mm', label: 'мм' }, { value: 'ft', label: 'фут' }, { value: 'in', label: 'дюйм' }] }]), { id: 'op', label: 'Действие', type: 'select', default: 'add', options: [{ value: 'add', label: 'Сложить' }, { value: 'sub', label: 'Из первой вычесть остальные' }] }],
    compute: (v) => {
      const k: Record<string, number> = { m: 1, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254 }, parts = [1, 2, 3, 4, 5].map((i) => ({ x: num(v['a' + i]), u: v['u' + i] })).filter((p) => Number.isFinite(p.x)).map((p) => p.x * (k[p.u] ?? NaN));
      if (parts.length < 1 || parts.some((x) => !Number.isFinite(x))) return e('Введите хотя бы одну длину');
      const tot = v.op === 'sub' ? parts[0] - parts.slice(1).reduce((a, b) => a + b, 0) : parts.reduce((a, b) => a + b, 0);
      return { items: [{ label: 'Итого в метрах', value: `${fmtSig(Number(tot.toPrecision(10)))} м`, big: true }, { label: 'Сантиметры', value: fmtSig(Number((tot * 100).toPrecision(10))) }, { label: 'Миллиметры', value: fmtSig(Number((tot * 1000).toPrecision(10))) }, { label: 'Футы', value: fmtSig(Number((tot / 0.3048).toPrecision(8))) }, { label: 'Дюймы', value: fmtSig(Number((tot / 0.0254).toPrecision(8))) }, { label: 'Километры', value: fmtSig(Number((tot / 1000).toPrecision(8))) }], ...(v.op !== 'sub' && parts.every((x) => x >= 0) ? { chart: parts.map((x, i) => ({ label: `Длина ${i + 1}`, value: x })) } : {}) };
    },
  },
  {
    slug: 'kalkulyator-tkani', title: 'Калькулятор ткани', h1: 'Калькулятор ткани: сколько метров нужно на изделие', description: 'Рассчитайте метраж ткани на изделие: размер детали, число деталей, припуски на швы, ширина ткани и раппорт рисунка. Расчёт для скатертей, пледов, наволочек и чехлов.', about: 'Введите размеры одной детали, число деталей, припуск и ширину ткани. Калькулятор определит, сколько полотен и метров ткани купить.', category: 'home', icon: 'Scissors',
    keywords: ['калькулятор ткани', 'сколько ткани нужно на изделие', 'расчёт ткани на скатерть', 'расчёт ткани на плед', 'сколько ткани на наволочку', 'метраж ткани с припусками', 'раскрой ткани калькулятор', 'ткань с раппортом расчёт'],
    fields: [{ id: 'w', label: 'Ширина детали', type: 'number', default: '140', suffix: 'см' }, { id: 'l', label: 'Длина детали', type: 'number', default: '220', suffix: 'см' }, { id: 'n', label: 'Деталей', type: 'number', default: '2' }, { id: 'sa', label: 'Припуск на швы (со всех сторон)', type: 'number', default: '3', suffix: 'см' }, { id: 'fw', label: 'Ширина ткани', type: 'number', default: '150', suffix: 'см' }, { id: 'rep', label: 'Раппорт рисунка', type: 'number', default: '0', suffix: 'см' }, { id: 'price', label: 'Цена за метр (необязательно)', type: 'number', default: '0', suffix: '₽' }],
    compute: (v) => {
      const w = num(v.w), l = num(v.l), n = Math.round(num(v.n)), sa = num(v.sa) || 0, fw = num(v.fw), rep = num(v.rep) || 0, pr = num(v.price) || 0;
      if (!pos(w, l, n, fw) || !nn(sa, rep, pr)) return e('Укажите размеры детали, количество и ширину ткани');
      const best = ([[w, l], [l, w]] as [number, number][]).map(([a, b]) => { const aw = a + 2 * sa; let lb = b + 2 * sa; if (rep > 0) lb = Math.ceil(lb / rep) * rep; const per = Math.max(1, Math.floor(fw / aw)); const fits = aw <= fw; return { fits, m: fits ? (Math.ceil(n / per) * lb) / 100 : Infinity, per, lb }; }).reduce((p, q) => (q.m < p.m ? q : p));
      if (!Number.isFinite(best.m)) return e('Деталь шире ткани в любом положении: нужен шов или более широкая ткань');
      return { items: [{ label: 'Ткани нужно', value: `${fmt(best.m, 2)} м`, big: true }, { label: 'Деталей в ряд по ширине ткани', value: String(best.per) }, { label: 'Длина ряда', value: `${fmt(best.lb, 0)} см` }, { label: 'Площадь изделий', value: `${fmt((w * l * n) / 10000, 2)} м²` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(best.m * pr) }] : [])], note: 'Для тканей с направлением ворса или рисунком детали нельзя поворачивать произвольно: тогда добавьте запас 5–10 %.' };
    },
  },
];

/* ================= ГРАФИК РАБОТЫ, СИСТЕМЫ СЧИСЛЕНИЯ, СЛУЧАЙНЫЙ ВЫБОР ================= */
const PATTERNS: Record<string, [number, number, string]> = { '22': [2, 2, '2/2'], '33': [3, 3, '3/3'], '13': [1, 3, '1/3 (сутки через трое)'], '42': [4, 2, '4/2'], '61': [6, 1, '6/1'], '77': [7, 7, '7/7'], '1515': [15, 15, '15/15'] };
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const SHIFT: Calc[] = [
  {
    slug: 'grafik-raboty-onlajn', title: 'График работы онлайн', h1: 'График работы и сменности онлайн: 2/2, 1/3, 3/3, 5/2, 15/15', description: 'Постройте график сменности для любого режима: 2/2, 3/3, 1/3, 4/2, 6/1, 7/7, 15/15, 5/2 или свой. Календарь смен на месяц, смены и часы по месяцам на год.', about: 'Выберите режим работы, дату первого рабочего дня и длительность смены. Калькулятор отметит смены в календаре и посчитает смены и часы по месяцам.', category: 'other', icon: 'CalendarRange', popular: true,
    keywords: ['график работы онлайн', 'график сменности 2/2', 'график 1/3 сутки через трое', 'график 3/3 онлайн', 'график 15/15 вахта', 'график работы 5/2 календарь', 'калькулятор смен', 'составить график работы на месяц'],
    fields: [
      { id: 'pat', label: 'Режим', type: 'select', default: '22', options: [{ value: '52', label: '5/2 (пн–пт)' }, ...Object.entries(PATTERNS).map(([k, p]) => ({ value: k, label: p[2] })), { value: 'custom', label: 'Свой режим' }] },
      { id: 'w', label: 'Рабочих дней в цикле', type: 'number', default: '2', showIf: (v) => v.pat === 'custom' }, { id: 'r', label: 'Выходных дней в цикле', type: 'number', default: '2', showIf: (v) => v.pat === 'custom' },
      { id: 'start', label: 'Первый рабочий день', type: 'date', default: '2026-12-01' }, { id: 'show', label: 'Показать месяц', type: 'date', default: '2026-12-01' },
      { id: 'h', label: 'Длительность смены', type: 'number', default: '12', suffix: 'ч' },
    ],
    compute: (v) => {
      const start = parseDate(v.start), show = parseDate(v.show), h = num(v.h);
      if (!start || !show || !pos(h) || h > 24) return e('Укажите даты и длительность смены до 24 часов');
      let W = num(v.w), R = num(v.r);
      if (v.pat !== 'custom') { const p = PATTERNS[v.pat]; if (p) { W = p[0]; R = p[1]; } }
      const five = v.pat === '52';
      if (!five && (!pos(W, R) || W > 60 || R > 60)) return e('Укажите рабочие и выходные дни цикла (до 60)');
      const D = 86400000, isWork = (d: Date) => five ? d.getUTCDay() >= 1 && d.getUTCDay() <= 5 : (((Math.round((d.getTime() - start.getTime()) / D) % (W + R)) + (W + R)) % (W + R)) < W && d.getTime() >= start.getTime();
      const y = show.getUTCFullYear(), m0 = show.getUTCMonth(), dim = (yy: number, mm: number) => new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
      const count = (yy: number, mm: number) => { let c = 0; for (let d = 1; d <= dim(yy, mm); d++) if (isWork(new Date(Date.UTC(yy, mm, d)))) c++; return c; };
      const first = (new Date(Date.UTC(y, m0, 1)).getUTCDay() + 6) % 7; let grid = 'Пн  Вт  Ср  Чт  Пт  Сб  Вс\n' + '    '.repeat(first);
      for (let d = 1; d <= dim(y, m0); d++) { const w = isWork(new Date(Date.UTC(y, m0, d))); grid += (w ? `[${String(d).padStart(2, ' ')}]` : ` ${String(d).padStart(2, ' ')} `).replace('][', '] ['); if ((first + d) % 7 === 0) grid += '\n'; }
      const rows: string[][] = [], pts: Pt[] = [];
      for (let k = 0; k < 12; k++) { const mm = (m0 + k) % 12, yy = y + Math.floor((m0 + k) / 12), c = count(yy, mm); rows.push([`${MONTHS[mm]} ${yy}`, String(c), fmt(c * h, 0)]); pts.push([k, c]); }
      const c0 = count(y, m0);
      return { items: [{ label: `${MONTHS[m0]} ${y}: смен`, value: String(c0), big: true }, { label: 'Часов в месяце', value: fmt(c0 * h, 0) }, { label: 'Выходных в месяце', value: String(dim(y, m0) - c0) }, { label: 'Смен за 12 месяцев', value: String(pts.reduce((a, p) => a + p[1], 0)) }, { label: 'Цикл', value: five ? 'пн–пт' : `${W} рабочих и ${R} выходных` }], pre: { title: `Календарь: ${MONTHS[m0]} ${y} ([ ] — рабочий день)`, text: grid.trimEnd() }, table: { title: 'Смены по месяцам', columns: ['Месяц', 'Смен', 'Часов'], rows }, plot: { kind: 'bar', title: 'Смен по месяцам', series: [{ name: 'Смен', points: pts }], xLabels: rows.map((r) => r[0].slice(0, 3)) }, note: 'График построен по циклу без учёта праздничных дней и переносов; для режима 5/2 праздники смотрите в производственном календаре.' };
    },
  },
];

const DIG = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function parseBase(s: string, b: number): { int: bigint; frac: number; neg: boolean } | null {
  let t = s.trim().toUpperCase().replace(/\s|_/g, '').replace(',', '.');
  const neg = t.startsWith('-'); if (neg || t.startsWith('+')) t = t.slice(1);
  if (!t || (b === 16 && t.startsWith('0X')) ) t = t.replace(/^0X/, ''); if (b === 2) t = t.replace(/^0B/, '');
  const [ip, fp = ''] = t.split('.');
  let int = 0n, frac = 0;
  for (const c of ip || '0') { const d = DIG.indexOf(c); if (d < 0 || d >= b) return null; int = int * BigInt(b) + BigInt(d); }
  let sc = 1 / b; for (const c of fp) { const d = DIG.indexOf(c); if (d < 0 || d >= b) return null; frac += d * sc; sc /= b; }
  return { int, frac, neg };
}
function toBase(p: { int: bigint; frac: number; neg: boolean }, b: number): string {
  let s = p.int.toString(b).toUpperCase(), f = p.frac, out = '';
  for (let i = 0; i < 12 && f > 1e-12; i++) { f *= b; const d = Math.floor(f + 1e-12); out += DIG[d]; f -= d; }
  return (p.neg ? '-' : '') + s + (out ? '.' + out : '');
}
function baseCalc(o: { slug: string; title: string; h1: string; description: string; about: string; to: number; from: string; sample: string; kw: string[] }): Calc {
  return {
    slug: o.slug, title: o.title, h1: o.h1, description: o.description, about: o.about, category: 'math', icon: 'Binary', keywords: o.kw,
    fields: [{ id: 'x', label: 'Число', type: 'text', default: o.sample, hint: 'Допустимы цифры и буквы A–Z, десятичная точка или запятая, знак «−»' }, { id: 'from', label: 'Исходная система счисления', type: 'select', default: o.from, options: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 20, 32, 36].map((b) => ({ value: String(b), label: `${b}-ичная${b === 2 ? ' (двоичная)' : b === 8 ? ' (восьмеричная)' : b === 10 ? ' (десятичная)' : b === 16 ? ' (шестнадцатеричная)' : ''}` })) }],
    compute: (v) => {
      const b = Number(v.from), p = parseBase(v.x ?? '', b);
      if (!p) return e(`Число содержит символы, недопустимые для ${b}-ичной системы`);
      const dec = (p.neg ? -1 : 1) * (Number(p.int) + p.frac);
      return { items: [{ label: `В ${o.to === 16 ? 'шестнадцатеричной' : o.to === 2 ? 'двоичной' : 'десятичной'} системе`, value: toBase(p, o.to), big: true }, { label: 'Двоичная', value: toBase(p, 2) }, { label: 'Восьмеричная', value: toBase(p, 8) }, { label: 'Десятичная', value: toBase(p, 10) }, { label: 'Шестнадцатеричная', value: toBase(p, 16) }, { label: 'Разрядов в двоичной записи (целая часть)', value: String(p.int.toString(2).length) }], table: { title: 'Число в разных системах', columns: ['Система', 'Запись'], rows: [2, 3, 4, 5, 8, 10, 12, 16, 20, 32, 36].map((x) => [String(x), toBase(p, x)]) }, plot: Math.abs(dec) < 1e6 && dec >= 0 ? { kind: 'bar', title: 'Длина записи числа в разных системах', yLabel: 'знаков', series: [{ name: 'Знаков', points: [2, 8, 10, 16].map((x, i): Pt => [i, toBase(p, x).replace('.', '').length]) }], xLabels: ['2', '8', '10', '16'] } : undefined, note: 'Дробная часть переводится приблизительно (до 12 знаков). Целая часть считается точно для чисел любой длины.' };
    },
  };
}
const BASES: Calc[] = [
  baseCalc({ slug: 'perevod-v-shestnadcaterichnuyu', title: 'Перевод в шестнадцатеричную систему', h1: 'Перевод числа в шестнадцатеричную систему счисления', description: 'Переведите число в шестнадцатеричную систему из двоичной, десятичной, восьмеричной и других: целые и дробные числа, таблица записи числа во всех системах.', about: 'Введите число и выберите исходную систему счисления. Калькулятор покажет шестнадцатеричную запись, а также двоичную, восьмеричную и десятичную.', to: 16, from: '10', sample: '255.5', kw: ['перевод в шестнадцатеричную систему', 'десятичное в шестнадцатеричное', 'двоичное в шестнадцатеричное', 'hex калькулятор', 'перевести число в hex', 'шестнадцатеричная система счисления онлайн', 'перевод дробных чисел в hex', '16-ричная система перевод'] }),
  baseCalc({ slug: 'perevod-v-dvoichnuyu', title: 'Перевод в двоичную систему', h1: 'Перевод числа в двоичную систему счисления', description: 'Переведите число в двоичную систему из десятичной, восьмеричной, шестнадцатеричной и других: целые и дробные числа, число разрядов и таблица записей.', about: 'Введите число и выберите исходную систему счисления. Калькулятор покажет двоичную запись и число разрядов, а также другие системы.', to: 2, from: '10', sample: '203', kw: ['перевод в двоичную систему', 'десятичное в двоичное', 'перевести число в двоичную систему', 'двоичный калькулятор', 'hex в двоичное', 'перевод в бинарный код', 'сколько бит в числе', 'двоичная система онлайн'] }),
  baseCalc({ slug: 'perevod-v-desyatichnuyu', title: 'Перевод в десятичную систему', h1: 'Перевод числа в десятичную систему счисления', description: 'Переведите число в десятичную систему из двоичной, восьмеричной, шестнадцатеричной и других: целые и дробные числа, таблица записи числа в разных системах.', about: 'Введите число и выберите исходную систему счисления. Калькулятор покажет десятичное значение и записи в двоичной, восьмеричной и шестнадцатеричной системах.', to: 10, from: '2', sample: '1011.01', kw: ['перевод в десятичную систему', 'двоичное в десятичное', 'шестнадцатеричное в десятичное', 'hex в десятичное', 'перевести число в десятичную систему', 'восьмеричное в десятичное', 'перевод из двоичной в десятичную онлайн', 'десятичная система счисления калькулятор'] }),
];

const GEN: Calc[] = [
  {
    slug: 'sluchajnyj-vybor-iz-spiska', title: 'Случайный выбор из списка', h1: 'Случайный выбор из списка: жеребьёвка и розыгрыш онлайн', description: 'Выберите случайного победителя из списка: жеребьёвка, розыгрыш, распределение очереди. Результат воспроизводим по номеру броска, поэтому честен для всех участников.', about: 'Введите варианты по одному в строке, число победителей и номер броска. Каждый номер даёт воспроизводимый результат, поэтому ссылку можно показать участникам.', category: 'generators', icon: 'Shuffle', popular: true,
    keywords: ['случайный выбор из списка', 'жеребьёвка онлайн', 'розыгрыш онлайн выбрать победителя', 'рандомайзер из списка', 'выбрать случайного человека', 'случайная очередь', 'генератор случайного выбора', 'колесо фортуны онлайн'],
    fields: [{ id: 'list', label: 'Варианты (по одному в строке)', type: 'textarea', default: 'Анна\nБорис\nВера\nГлеб\nДарья\nЕвгений', wide: true }, { id: 'k', label: 'Сколько выбрать', type: 'number', default: '1' }, { id: 'roll', label: 'Номер броска', type: 'number', default: '1', hint: 'Меняйте номер, чтобы получить новый результат' }, { id: 'order', label: 'Режим', type: 'select', default: 'pick', options: [{ value: 'pick', label: 'Выбрать победителей' }, { value: 'shuffle', label: 'Перемешать весь список' }] }],
    compute: (v) => {
      const items = (v.list ?? '').split('\n').map((s) => s.trim()).filter(Boolean), roll = Math.round(num(v.roll)), k = Math.round(num(v.k));
      if (items.length < 2 || items.length > 5000) return e('Введите от 2 до 5000 вариантов, по одному в строке');
      if (!Number.isFinite(roll) || !(k >= 1)) return e('Укажите номер броска и число выбираемых');
      let a = (roll * 2654435761 + items.length * 40503) >>> 0; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const arr = [...items]; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      const win = v.order === 'shuffle' ? arr : arr.slice(0, Math.min(k, arr.length));
      return { items: [{ label: v.order === 'shuffle' ? 'Новый порядок' : win.length === 1 ? 'Победитель' : 'Победители', value: win.length > 8 ? `${win.slice(0, 8).join(', ')} … (ещё ${win.length - 8})` : win.join(', '), big: true }, { label: 'Всего вариантов', value: String(items.length) }, { label: 'Шанс каждого', value: `${fmt((Math.min(k, items.length) / items.length) * 100, 2)} %` }, { label: 'Номер броска', value: String(roll) }], pre: { title: 'Полный результат', text: win.map((x, i) => `${i + 1}. ${x}`).join('\n') }, note: 'Выбор воспроизводим: при том же списке, числе и номере броска результат будет тем же. Для честной жеребьёвки сохраните ссылку «Поделиться» до розыгрыша.' };
    },
  },
];

/* ================= ТЕКСТЫ ================= */


const mf = (name: string, use: string, formula: string, q: string, a: string): Facts => ({
  formula, q, a,
  facts: [use, `Вес металлопроката считают умножением площади сечения на длину и плотность металла. Плотность стали принимают равной 7 850 кг/м³, нержавеющей стали — 7 900, алюминия — 2 700, меди — 8 960, латуни — 8 500 кг/м³, поэтому одно и то же изделие (${name}) из разных металлов весит по-разному. Калькулятор считает вес погонного метра, одной штуки и всей партии, а также количество метров в тонне: это удобно при заказе проката, расчёте нагрузки и перевозке.`],
});
const FACTS: Record<string, Facts> = {
  'ves-polosy': mf('полоса', 'Стальная полоса — плоский прокат прямоугольного сечения, из которого делают рамы, ограждения, кронштейны, закладные детали и косынки. Полосу выбирают по ширине и толщине, а длина обычно составляет 6 или 12 метров, поэтому вес партии важно знать заранее.', 'Вес 1 м = ширина × толщина × плотность; вес партии = вес 1 м × длина × количество', 'Как найти вес стальной полосы?', 'Умножьте ширину на толщину в метрах и на плотность стали 7 850 кг/м³, затем на длину. Для полосы 40×4 мм вес метра составляет около 1,26 кг.'),
  'ves-kvadrata': mf('квадрат', 'Стальной квадрат — прокат квадратного сечения: из него изготавливают ограждения, решётки, кованые изделия, оси и крепёж. Его размер задаётся стороной квадрата, а вес растёт пропорционально квадрату этой стороны.', 'Вес 1 м = сторона² × плотность; вес партии = вес 1 м × длина × количество', 'Как рассчитать вес квадрата?', 'Возведите сторону в квадрат (в метрах), умножьте на плотность металла и на длину. Квадрат 20×20 мм из стали весит около 3,14 кг на метр.'),
  'ves-kruga': mf('круг', 'Стальной круг (пруток) применяют для изготовления валов, осей, болтов, шпилек и деталей станков. Его размер задаётся диаметром, а вес растёт пропорционально квадрату диаметра, поэтому увеличение диаметра вдвое утяжеляет пруток в четыре раза.', 'Вес 1 м = π × d² / 4 × плотность; вес партии = вес 1 м × длина × количество', 'Как найти вес круглого прутка?', 'Найдите площадь круга π×d²/4, умножьте на плотность металла и на длину. Пруток диаметром 30 мм из стали весит около 5,55 кг на метр.'),
  'ves-shestigrannika': mf('шестигранник', 'Шестигранник — прокат шестигранного сечения, из которого точат гайки, болты, переходники и фитинги. Его размер задаётся расстоянием между гранями («под ключ»), а площадь сечения равна примерно 0,866 квадрата этого размера.', 'Вес 1 м = (√3 / 2) × s² × плотность; вес партии = вес 1 м × длина × количество', 'Что значит размер шестигранника «под ключ»?', 'Это расстояние между двумя параллельными гранями — размер ключа, которым закручивают гайку. По нему и считается площадь сечения и вес.'),
  'ves-truby': mf('труба', 'Круглая труба — прокат с отверстием внутри: из неё строят трубопроводы, каркасы, опоры и ограждения. Вес зависит от наружного диаметра и толщины стенки: чем толще стенка, тем больше металла в метре трубы.', 'Вес 1 м = π × (D − t) × t × плотность; вес партии = вес 1 м × длина × количество', 'Как рассчитать вес трубы?', 'Площадь сечения стенки равна π×(D − t)×t, где D — наружный диаметр, t — толщина стенки. Умножьте её на плотность и длину. Труба 57×3,5 весит около 4,62 кг на метр.'),
  'ves-profilnoj-truby': mf('профильная труба', 'Профильная труба (квадратная и прямоугольная) — основной материал для каркасов, теплиц, навесов, заборов и металлоконструкций. Вес зависит от сторон сечения и толщины стенки, а длина стандартных заготовок обычно 6 метров.', 'Вес 1 м = 2 × t × (a + b − 2t) × плотность; вес партии = вес 1 м × длина × количество', 'Как найти вес профильной трубы?', 'Площадь сечения равна 2×t×(a + b − 2t), где a и b — стороны, t — толщина стенки. Труба 40×20×2 мм весит около 1,7 кг на метр (без учёта скруглений).'),
  'ves-ugolka': mf('уголок', 'Уголок — прокат Г-образного сечения для рам, стеллажей, опор, обвязок и усиления конструкций. Равнополочный уголок задаётся шириной полки и толщиной, а вес по сортаменту немного отличается от расчётного из-за скруглений.', 'Вес 1 м = t × (2a − t) × плотность; вес партии = вес 1 м × длина × количество', 'Почему вес уголка в таблице чуть отличается?', 'В ГОСТ учтены радиусы скруглений между полками и на кромках, а калькулятор считает по упрощённому сечению. Разница обычно не превышает 1–3 %.'),
  'ves-lista': mf('лист', 'Металлический лист — плоский прокат для кузовов, коробов, кровли, корпусов и деталей лазерной резки. Вес листа считают по толщине и площади: на каждый миллиметр толщины стального листа приходится около 7,85 кг на квадратный метр.', 'Вес 1 м² = толщина × плотность; вес листа = вес 1 м² × площадь', 'Сколько весит квадратный метр стального листа?', 'Каждый миллиметр толщины даёт 7,85 кг на м²: лист 3 мм весит около 23,6 кг/м², лист 10 мм — 78,5 кг/м². Лист 1,25×2,5 м толщиной 3 мм весит около 73,6 кг.'),
  'ves-shvellera': mf('швеллер', 'Швеллер — прокат П-образного сечения для балок перекрытий, рам, каркасов, опор и лестниц. Номер швеллера равен высоте стенки в сантиметрах, а масса метра по сортаменту указана в ГОСТ 8240.', 'Вес партии = масса 1 м по сортаменту × длина × количество', 'Что означает номер швеллера?', 'Номер равен высоте профиля в сантиметрах: швеллер № 10 имеет высоту 100 мм. Чем больше номер, тем тяжелее метр профиля и тем выше его несущая способность.'),
  'ves-dvutavra': mf('двутавр', 'Двутавр — балка двутаврового сечения, основной элемент перекрытий, ферм, мостов и каркасов зданий. Номер двутавра равен высоте профиля в сантиметрах, а масса метра приводится в сортаменте ГОСТ 8239.', 'Вес партии = масса 1 м по сортаменту × длина × количество', 'Сколько весит двутавр 20?', 'По сортаменту двутавр № 20 весит около 21 кг на метр, поэтому балка длиной 6 метров весит примерно 126 кг. Для других номеров смотрите таблицу на странице.'),
  'ves-armatury': mf('арматура', 'Арматура — стальные стержни периодического профиля для армирования железобетона: фундаментов, плит, балок и колонн. Диаметр выбирают по расчёту, а вес метра определяется по формуле 0,00617 × d² (d в миллиметрах).', 'Вес 1 м арматуры = 0,00617 × d² (кг); вес партии = вес 1 м × длина × количество', 'Сколько метров арматуры в тонне?', 'Для диаметра 12 мм вес метра 0,888 кг, поэтому в тонне около 1126 метров; для диаметра 10 мм — около 1620 метров. Другие диаметры смотрите в таблице.'),
  'tablica-vesa-armatury': mf('арматура', 'Таблица веса арматуры нужна при заказе металла и расчёте армирования фундаментов и плит. В ней указан вес погонного метра для диаметров от 6 до 40 мм и количество метров в тонне — по ней легко пересчитать килограммы в метры и обратно.', 'Вес 1 м арматуры = 0,00617 × d² (кг)', 'Сколько весит арматура 12 мм?', 'Метр арматуры диаметром 12 мм весит 0,888 кг, а стандартный пруток длиной 11,7 м — около 10,4 кг. Для других диаметров смотрите таблицу выше.'),
  'tablica-vesa-dvutavra': mf('двутавр', 'Таблица веса двутавра помогает выбрать балку по нагрузке и прикинуть вес партии при покупке и доставке. В ней указана масса метра для номеров от 10 до 60 по ГОСТ 8239 и количество метров в тонне.', 'Вес балки = масса 1 м по сортаменту × длина', 'Как узнать вес двутавровой балки?', 'Найдите массу метра по номеру в таблице и умножьте на длину: двутавр № 20 длиной 6 м весит около 126 кг, а № 30 — около 219 кг.'),
  'metallokalkulyator': mf('металлопрокат', 'Металлокалькулятор объединяет расчёт веса самых востребованных видов металлопроката: круга, квадрата, шестигранника, полосы, листа и труб. Выберите вид проката и металл, введите размеры — и получите вес метра, штуки и всей партии.', 'Вес = площадь сечения × длина × плотность металла', 'Как пользоваться металлокалькулятором?', 'Выберите вид проката и металл, затем введите размеры в миллиметрах, длину в метрах и количество. Для швеллеров, двутавров и арматуры есть отдельные калькуляторы с таблицами сортамента.'),
  'kalkulyator-uglov': { formula: 'Радианы = градусы × π / 180; уклон = tg(угла) × 100 %; c = a / sin A; b = a / tg A', q: 'Как перевести градусы в радианы?', a: 'Умножьте градусы на π и разделите на 180: 90° равны π/2 ≈ 1,5708 рад, а 180° — π ≈ 3,1416 рад.', facts: ['Угол можно измерять в градусах, радианах, градах и оборотах, а в строительстве и дорожном деле — ещё и уклоном в процентах или соотношением 1:n. Калькулятор переводит между этими единицами и избавляет от ручных вычислений тригонометрии.', 'Режим «Уклон» нужен для кровли, пандусов, дорог и водоотводов: угол превращается в проценты, соотношение и перепад на метр длины. Режим «Треугольник» решает прямоугольный треугольник по острому углу и катету и рисует его на схеме.'] },
  'raschet-plitki-na-pol': { formula: 'Плиток = площадь × (1 + запас) / ((ширина + шов) × (высота + шов))', q: 'Какой запас плитки брать на пол?', a: 'При прямой раскладке — 5–7 %, вразбежку — около 10 %, по диагонали — до 15 %. Запас нужен на подрезку у стен и бой, особенно в комнатах сложной формы.', facts: ['Плитка на пол должна быть износостойкой, нескользящей и подходящей по размеру комнаты. Чем крупнее плитка, тем меньше швов, но тем больше отходов при подрезке в небольших помещениях, поэтому количество плиток считают с запасом.', 'Калькулятор учитывает ширину шва и способ раскладки, показывает число плиток и упаковок, расход клея и затирки и сравнивает, сколько штук потребуется при другом размере плитки. Покупайте плитку из одной партии, чтобы не отличались оттенок и калибр.'] },
  'raschet-plitki-dlya-vannoj': { formula: 'Площадь стен = периметр × высота − проёмы; плиток = площадь × (1 + запас) / площадь одной плитки с швом', q: 'Что вычитать из площади стен в ванной?', a: 'Дверной проём, окно, ниши и места, закрытые мебелью или ванной. Если плитка идёт до потолка, берите полную высоту стен, а площадь двери и окон вычтите.', facts: ['Ванная комната — помещение с повышенной влажностью, поэтому плитку выбирают влагостойкую, а на пол — с нескользящей поверхностью. Стены и пол обычно облицовывают плиткой разных размеров, и считать материал нужно отдельно для каждой поверхности.', 'Калькулятор вычитает дверь, окна и ниши, считает стены и пол по своим размерам плитки, показывает общий запас, число упаковок, клей и затирку. Для декоративных вставок и бордюров рассчитывайте материал отдельно и добавляйте к результату.'] },
  'kalkulyator-plitki': { formula: 'Плиток = площадь × (1 + запас) / ((ширина + шов) × (высота + шов))', q: 'Сколько плиток в одном квадратном метре?', a: 'Разделите 1 м² на площадь одной плитки вместе со швом: для плитки 300×300 мм со швом 2 мм получится около 10,7 штуки на метр.', facts: ['Универсальный калькулятор плитки подходит для стен, фартуков, полов, террас и любых плоских поверхностей. Достаточно ввести размеры поверхности и плитки, ширину шва и способ раскладки, и вы получите количество плиток и упаковок.', 'На диаграмме видно, сколько штук потребуется при разных размерах квадратной плитки, а ориентировочный расход клея и затирки помогает собрать список материалов. Для сложных поверхностей считайте участки отдельно и суммируйте результат.'] },
  'kalkulyator-kvt': { formula: 'I = P / (U × cos φ) для 1 фазы; I = P / (√3 × U × cos φ) для 3 фаз; кВА = кВт / cos φ; 1 кВт = 1,36 л.с.', q: 'Сколько ампер в одном киловатте?', a: 'При напряжении 220 В и cos φ около 0,9 на 1 кВт приходится около 5 А, а в трёхфазной сети 380 В — примерно 1,7 А. Точное значение зависит от cos φ нагрузки.', facts: ['Киловатт (кВт) — единица мощности, которую указывают на электроприборах, двигателях и генераторах. Чтобы выбрать кабель, автомат или генератор, мощность нужно перевести в силу тока в амперах и учесть коэффициент мощности cos φ.', 'Калькулятор переводит киловатты в ватты, лошадиные силы и киловольт-амперы, находит ток для однофазной сети 220 В и трёхфазной 380 В и считает расход электроэнергии за месяц и его стоимость по вашему тарифу.'] },
  'kalkulyator-nmck': { formula: 'НМЦК = (Σ цен / n) × количество; коэффициент вариации = σ / среднее × 100 %', q: 'Что такое коэффициент вариации в НМЦК?', a: 'Это отношение стандартного отклонения цен к их среднему. Если он не превышает 33 %, ценовая информация считается однородной; при большем значении выбивающиеся цены исключают.', facts: ['Начальная максимальная цена контракта (НМЦК) — предельная цена, с которой начинается закупка по 44-ФЗ. Самый распространённый способ её обоснования — метод сопоставимых рыночных цен: запрашиваются минимум три коммерческих предложения.', 'Калькулятор находит среднюю цену, среднеквадратичное отклонение и коэффициент вариации, проверяет однородность и умножает среднюю цену на количество. Столбчатая диаграмма наглядно показывает разброс предложений.'] },
  'kalkulyator-dekretnyh': { formula: 'Пособие = средний дневной заработок × число дней отпуска; СДЗ = (доход₁ + доход₂, не выше предельных баз) / (730 − исключаемые дни)', q: 'Сколько дней длится декретный отпуск?', a: 'Обычно 140 дней (70 до родов и 70 после), при осложнённых родах — 156 дней, при многоплодной беременности — 194 дня.', facts: ['Пособие по беременности и родам выплачивает Социальный фонд России. Оно рассчитывается из среднего заработка за два календарных года, предшествующих году отпуска, но доход за каждый год учитывается не выше предельной величины базы для страховых взносов.', 'Если рассчитанный заработок меньше минимального, пособие считают от МРОТ по формуле МРОТ × 24 / 730. Калькулятор находит средний дневной заработок, применяет минимум и максимум и умножает на число дней отпуска. Предельные базы вынесены в поля, потому что они меняются.'] },
  'penya-po-nalogam': { formula: 'Пеня = недоимка × ключевая ставка × (дни до 30 / 300 + дни после 30 / 150 для организаций)', q: 'Когда пеня считается по 1/150 ставки?', a: 'Для организаций с 31-го календарного дня просрочки: тогда пеня за день составляет 1/150 ключевой ставки. Для ИП и физических лиц всегда применяется 1/300.', facts: ['Пеня — это компенсация бюджету за несвоевременную уплату налога. Её начисляют за каждый календарный день просрочки, начиная со дня, следующего за сроком уплаты, и до дня фактической уплаты включительно.', 'Размер определяется ключевой ставкой Банка России: 1/300 ставки в день, а для организаций с 31-го дня — 1/150. Калькулятор показывает пеню за первые 30 дней и после, итог к уплате и график роста по дням.'] },
  'kalkulyator-semejnoj-ipoteki': { formula: 'Платёж = кредит × i / (1 − (1 + i)^−n), i = ставка / 12; переплата = платёж × n − кредит', q: 'Чем семейная ипотека выгоднее обычной?', a: 'Сниженной ставкой, поэтому платёж и переплата заметно меньше. Калькулятор сравнивает платежи по льготной и рыночной ставке и показывает экономию за весь срок.', facts: ['Семейная ипотека — льготная программа с государственной субсидией, рассчитанная на семьи с детьми. Ставка по ней ниже рыночной, поэтому ежемесячный платёж и переплата заметно меньше, чем по обычному ипотечному кредиту.', 'Условия программы (ставка, лимит кредита, сроки, категории семей) периодически меняются, поэтому они вынесены в поля калькулятора. Он считает аннуитетный платёж, переплату, экономию по сравнению с рыночной ставкой и показывает график остатка долга.'] },
  'kalkulyator-rastamozhki-avto': { formula: 'Пошлина = цена × % ставки (авто до 3 лет, не меньше евро/см³) или объём × ставка €/см³ (3–5 лет и старше 5); итог = (цена + пошлина) × курс + утильсбор + сбор', q: 'От чего зависит пошлина при ввозе авто?', a: 'От возраста автомобиля, объёма двигателя и (для авто до 3 лет) цены. Для старых авто ставка берётся за каждый кубический сантиметр объёма.', facts: ['При ввозе автомобиля из-за границы физическим лицом для личного пользования применяются единые ставки таможенной пошлины ЕАЭС. Для автомобилей старше трёх лет пошлина считается по объёму двигателя, а для новее трёх лет — по стоимости и объёму.', 'Кроме пошлины платят утилизационный сбор и сбор за таможенное оформление. Калькулятор считает пошлину в евро по возрасту и объёму, переводит в рубли по вашему курсу и показывает итоговую стоимость и сравнение пошлины для трёх возрастных групп.'] },
  'kalkulyator-kurilshchika': { formula: 'Расход в год = сигарет в день / в пачке × цена пачки × 365', q: 'Сколько можно накопить, бросив курить?', a: 'При 15 сигаретах в день и пачке 200 ₽ за год уходит около 55 тысяч рублей, а за десять лет с доходностью накоплений 10 % набегает около 1,1 млн рублей.', facts: ['Курение обходится дорого не только здоровью, но и кошельку. Расходы на сигареты за год легко достигают десятков тысяч рублей, а за годы курения набегает сумма, сравнимая со стоимостью автомобиля или отпуска.', 'Калькулятор показывает траты в день, месяц и год, общий расход за стаж курения и сумму, которую можно накопить за десять лет, если вместо сигарет откладывать деньги. Если хотите бросить курить, обратитесь к врачу или на бесплатную горячую линию 8-800-200-0-200.'] },
  'sovmestimost-krovi': { formula: 'Донор подходит, если его эритроциты не содержат антигенов, которых нет у реципиента (система ABO и резус)', q: 'Кто универсальный донор эритроцитов?', a: 'Универсальным донором эритроцитов считается группа O с отрицательным резусом (O Rh−): её эритроциты не несут антигенов A, B и резус и подходят практически всем.', facts: ['Совместимость крови определяется системой ABO (группы O, A, B, AB) и резус-фактором. Переливание несовместимой крови опасно, поэтому перед ним всегда проводят лабораторные пробы на совместимость.', 'Калькулятор показывает, подходят ли друг другу выбранные донор и реципиент при переливании эритроцитной массы, и выводит таблицу совместимости всех четырёх групп. Это справочная схема: решение о переливании принимает только врач.'] },
  'gruppa-krovi-rebenka': { formula: 'Группа ребёнка определяется комбинацией аллелей A, B, O от родителей; резус «−» рецессивен, «+» доминирует', q: 'Может ли у родителей с первой группой родиться ребёнок со второй?', a: 'Нет: у родителей группы O есть только аллель O, поэтому ребёнок тоже будет иметь группу O. Это исключает остальные группы.', facts: ['Группа крови наследуется от родителей: каждый передаёт ребёнку по одной из двух аллелей системы ABO. Аллели A и B доминируют над O, а группа AB содержит обе аллели, поэтому по группам родителей можно определить, какие группы у ребёнка возможны, а какие исключены.', 'Резус-фактор тоже наследуется: если оба родителя резус-отрицательные, у ребёнка будет отрицательный резус, а в остальных случаях возможны оба варианта. Калькулятор показывает допустимые группы и резус, но для точного ответа нужен анализ крови.'] },
  'kalkulyator-snoubord': { formula: 'Длина ≈ рост + поправка по стилю (−23 парк, −17 универсал, −10 фрирайд) + поправка на ИМТ; ширина стойки ≈ 0,3 × рост', q: 'Какую длину сноуборда выбрать по росту?', a: 'Для универсального катания — примерно на 15–20 см короче роста, для парка — на 20–25 см, для фрирайда — на 5–10 см. Тяжёлым райдерам берут чуть длиннее, лёгким — короче.', facts: ['Длина сноуборда зависит от роста, веса, стиля катания и опыта. Короткая доска легче управляется и лучше для парка и новичков, длинная устойчивее на скорости и лучше держит на глубоком снегу, поэтому её выбирают для фрирайда.', 'Ширина доски зависит от размера ботинок: чтобы носок и пятка не цеплялись за снег, на большие размеры берут широкие (Wide) модели. Калькулятор подсказывает диапазон длины, ширину стойки и стартовые углы креплений для выбранного стиля.'] },
  'kalkulyator-metrov': { formula: 'Итог = Σ (длина × коэффициент перевода в метры); 1 фут = 0,3048 м, 1 дюйм = 0,0254 м', q: 'Как сложить метры и сантиметры?', a: 'Переведите всё в одну единицу: 1 м = 100 см, затем сложите. Например, 2,5 м + 85 см = 3,35 м. Калькулятор делает это автоматически для пяти длин.', facts: ['Сложить длины, заданные в разных единицах, часто приходится при ремонте и раскрое: часть размеров измерена в метрах, часть — в сантиметрах и миллиметрах, а чертежи могут содержать футы и дюймы. Калькулятор приводит всё к метрам и выдаёт итог сразу в нескольких единицах.', 'Можно складывать до пяти длин или вычитать из первой остальные, например при расчёте остатка материала. Диаграмма показывает долю каждой длины в общей сумме.'] },
  'kalkulyator-tkani': { formula: 'Метраж = ⌈деталей / деталей в ряд⌉ × (длина детали + припуски)', q: 'Как учесть припуски на швы?', a: 'Добавьте припуск к каждому размеру детали с каждой стороны: обычно 1–3 см. Для подгибов по краям припуск делают больше, 3–5 см.', facts: ['Расчёт метража ткани нужен для скатертей, пледов, наволочек, чехлов, покрывал и других простых изделий. Ткань продают по длине при фиксированной ширине рулона, поэтому важно знать, сколько деталей поместится в ряд по ширине.', 'Калькулятор добавляет припуски на швы, учитывает раппорт рисунка и пробует два положения детали на ткани, выбирая более экономичное. Для тканей с односторонним рисунком или ворсом детали поворачивать нельзя, поэтому добавьте запас.'] },
  'grafik-raboty-onlajn': { formula: 'Рабочий день, если (номер дня от начала) mod (рабочие + выходные) < рабочие; смены × длительность = часы', q: 'Как работает график 2/2?', a: 'Два рабочих дня подряд сменяются двумя выходными, цикл повторяется каждые четыре дня. В среднем в месяце получается около 15 рабочих дней и столько же выходных.', facts: ['График сменности используют в охране, торговле, на производстве, в медицине и на вахте. Режимы вроде 2/2, 3/3, 1/3 или 15/15 повторяются по циклу, поэтому дни недели не совпадают с рабочими днями, и календарь приходится составлять заранее.', 'Калькулятор отмечает смены в календаре выбранного месяца, считает смены и часы по месяцам на год вперёд и показывает столбчатую диаграмму. Режим 5/2 строится по дням недели, а для остальных циклов нужно указать дату первой смены.'] },
  'perevod-v-shestnadcaterichnuyu': { formula: 'Число в системе с основанием b = Σ dᵢ × bⁱ; перевод в 16-ричную — последовательное деление на 16', q: 'Как перевести число в шестнадцатеричную систему?', a: 'Делите число на 16, записывая остатки (10–15 как A–F), и читайте их снизу вверх. Например, 255 = FF, а 4096 = 1000.', facts: ['Шестнадцатеричная система использует цифры 0–9 и буквы A–F и широко применяется в программировании: коды цветов, адреса памяти, MAC-адреса и байты. Одна шестнадцатеричная цифра соответствует четырём двоичным разрядам, поэтому запись получается компактной.', 'Калькулятор переводит целые и дробные числа из любой системы с основанием от 2 до 36 в шестнадцатеричную, а также показывает запись в двоичной, восьмеричной и десятичной системах и таблицу других оснований.'] },
  'perevod-v-dvoichnuyu': { formula: 'Перевод в двоичную: последовательное деление на 2 с чтением остатков снизу вверх', q: 'Как перевести десятичное число в двоичное?', a: 'Делите число на 2 и записывайте остатки, пока не получите ноль, затем прочитайте их снизу вверх: например, число 13 в двоичной системе записывается как 1101.', facts: ['Двоичная система использует только цифры 0 и 1 и лежит в основе всей цифровой техники: компьютеры хранят и обрабатывают данные в виде битов. Число разрядов двоичной записи показывает, сколько бит нужно для хранения числа.', 'Калькулятор переводит целые и дробные числа из любой системы счисления в двоичную, показывает число разрядов и запись в других системах. Дробная часть переводится с точностью до 12 знаков.'] },
  'perevod-v-desyatichnuyu': { formula: 'Значение = Σ dᵢ × bⁱ, где b — основание исходной системы, dᵢ — цифры', q: 'Как перевести двоичное число в десятичное?', a: 'Умножьте каждую цифру на 2 в степени её позиции и сложите: 1011₂ = 8 + 0 + 2 + 1 = 11.', facts: ['Десятичная система — привычная нам позиционная система с основанием 10. Чтобы понять число из двоичной, восьмеричной или шестнадцатеричной записи, его переводят в десятичное по формуле: каждая цифра умножается на основание в степени её позиции.', 'Калькулятор принимает числа в системах с основанием от 2 до 36, поддерживает дробную часть и сразу показывает значение в других системах. Для длинных целых чисел расчёт точный, так как выполняется арифметикой произвольной длины.'] },
  'sluchajnyj-vybor-iz-spiska': { formula: 'Перемешивание списка по алгоритму Фишера — Йетса с генератором, зависящим от номера броска', q: 'Можно ли доверять результату?', a: 'Результат воспроизводим: при том же списке и номере броска вы получите того же победителя. Сохраните ссылку до розыгрыша, чтобы участники могли проверить результат.', facts: ['Случайный выбор из списка нужен для жеребьёвок, розыгрышей, распределения очереди и выбора дежурного. Алгоритм Фишера — Йетса перемешивает список так, что все порядки равновероятны, а победители берутся из начала перемешанного списка.', 'Чтобы результат нельзя было подтасовать, выбор зависит от номера броска: один и тот же номер всегда даёт тот же результат, а другой номер — новый. Сохраните ссылку «Поделиться» до розыгрыша и покажите участникам.'] },
};
export const MORE16_ALL: Calc[] = [...SHAPES, ...GEO16, ...TILES, ...MISC, ...MORE, ...SHIFT, ...BASES, ...GEN].map((c) => autoText(c, FACTS[c.slug] ?? { formula: '', q: `Что считает калькулятор «${c.title}»?`, a: c.about, facts: [c.about, c.description] })).map(finishWith({}, {}));
