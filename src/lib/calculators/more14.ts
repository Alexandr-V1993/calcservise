import type { Calc, ComputeOut } from '../types';
import { finishWith } from './finish';
import { fmt, fmtSig, money, num, pct } from '../format';

type Item = { label: string; value: string; big?: boolean };
type Pt = [number, number];
const NAN: Pt = [NaN, NaN];
const pos = (...x: number[]) => x.every((n) => Number.isFinite(n) && n > 0);
const nn = (...x: number[]) => x.every((n) => Number.isFinite(n) && n >= 0);
const e = (error: string): ComputeOut => ({ error });
const curve = (f: (x: number) => number, x0: number, x1: number, n = 40): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; });
const PI = Math.PI;

/* ================= СТРОИТЕЛЬСТВО ================= */
const CONS_D: Calc[] = [
  {
    slug: 'kalkulyator-fundamenta-plity',
    title: 'Калькулятор фундамента плиты',
    h1: 'Калькулятор плитного фундамента: бетон, арматура, подушка',
    description: 'Рассчитайте плитный фундамент: объём бетона, длину и вес арматуры для одной или двух сеток, песчаную подушку, опалубку и гидроизоляцию. Схема армирования.',
    about: 'Введите размеры плиты, шаг и диаметр арматуры. Калькулятор посчитает бетон с запасом, арматуру в метрах и килограммах и покажет схему сетки.',
    category: 'construction', icon: 'Layers', popular: true,
    keywords: ['калькулятор фундамента плиты', 'расчёт плитного фундамента', 'сколько бетона на плиту', 'армирование плитного фундамента расчёт', 'расход арматуры на плиту', 'толщина плиты фундамента', 'песчаная подушка под плиту', 'фундамент монолитная плита калькулятор'],
    fields: [
      { id: 'L', label: 'Длина плиты', type: 'number', default: '10', suffix: 'м' },
      { id: 'W', label: 'Ширина плиты', type: 'number', default: '8', suffix: 'м' },
      { id: 't', label: 'Толщина плиты', type: 'number', default: '300', suffix: 'мм', slider: { min: 150, max: 600, step: 10 } },
      { id: 'step', label: 'Шаг арматуры', type: 'number', default: '200', suffix: 'мм' },
      { id: 'd', label: 'Диаметр арматуры', type: 'number', default: '12', suffix: 'мм' },
      { id: 'm', label: 'Арматурных сеток', type: 'select', default: '2', options: [{ value: '1', label: 'Одна' }, { value: '2', label: 'Две (верх и низ)' }] },
      { id: 'cush', label: 'Песчаная подушка', type: 'number', default: '200', suffix: 'мм' },
      { id: 'res', label: 'Запас бетона', type: 'number', default: '5', suffix: '%' },
      { id: 'price', label: 'Цена бетона (необязательно)', type: 'number', default: '0', suffix: '₽/м³' },
    ],
    compute: (v) => {
      const L = num(v.L), W = num(v.W), t = num(v.t), st = num(v.step), d = num(v.d), m = num(v.m), cu = num(v.cush) || 0, res = num(v.res) || 0, pr = num(v.price) || 0;
      if (!pos(L, W, t, st, d, m) || !nn(cu, res, pr) || L > 200 || W > 200) return e('Укажите размеры плиты, шаг и диаметр арматуры');
      const nW = Math.floor((W * 1000) / st) + 1, nL = Math.floor((L * 1000) / st) + 1, mesh = nW * L + nL * W, rebar = mesh * m * 1.05, kg = rebar * d * d * 0.00617;
      const V = (L * W * t) / 1000, Vr = V * (1 + res / 100), sand = (L * W * cu) / 1000;
      const pts: Pt[] = [[0, 0], [L, 0], [L, W], [0, W], [0, 0], NAN];
      if (nW <= 80 && nL <= 80) { for (let i = 0; i < nW; i++) pts.push([0, Math.min((i * st) / 1000, W)], [L, Math.min((i * st) / 1000, W)], NAN); for (let j = 0; j < nL; j++) pts.push([Math.min((j * st) / 1000, L), 0], [Math.min((j * st) / 1000, L), W], NAN); }
      const items: Item[] = [{ label: 'Бетон с запасом', value: `${fmt(Vr, 2)} м³`, big: true }, { label: 'Бетон без запаса', value: `${fmt(V, 2)} м³` }, { label: 'Арматура (с нахлёстом 5 %)', value: `${fmt(rebar, 0)} пог. м, ${fmt(kg, 0)} кг` }, { label: 'Стержней в сетке', value: `${nW} + ${nL}` }, { label: 'Песчаная подушка (с уплотнением ×1,15)', value: `${fmt(sand * 1.15, 2)} м³` }, { label: 'Опалубка (боковая)', value: `${fmt((2 * (L + W) * t) / 1000, 1)} м²` }, { label: 'Гидроизоляция', value: `${fmt(L * W + (2 * (L + W) * t) / 1000, 1)} м²` }, { label: 'Масса плиты', value: `${fmt(V * 2.4, 1)} т` }];
      if (pr > 0) items.push({ label: 'Стоимость бетона', value: money(Vr * pr) });
      return { items, plot: { title: 'Схема армирования (вид сверху)', xLabel: 'м', yLabel: 'м', equal: true, series: [{ name: 'Арматура', points: pts }] }, note: 'Толщину плиты, диаметр и шаг арматуры определяет проект по грунтам и нагрузкам; калькулятор помогает посчитать материалы, а не заменяет расчёт конструктора.' };
    },
  },
  {
    slug: 'kalkulyator-peska',
    title: 'Калькулятор песка',
    h1: 'Калькулятор песка: объём, вес и количество машин',
    description: 'Рассчитайте, сколько нужно песка: объём в кубометрах, вес в тоннах, число самосвалов и стоимость. Расчёт по площади и толщине слоя с коэффициентом уплотнения.',
    about: 'Введите площадь и толщину слоя или готовый объём. Калькулятор учтёт уплотнение, пересчитает в тонны через насыпную плотность и подберёт количество машин.',
    category: 'construction', icon: 'Mountain',
    keywords: ['калькулятор песка', 'сколько нужно песка', 'расчёт песка в кубах и тоннах', 'песчаная подушка расчёт', 'сколько тонн в кубе песка', 'песок под плитку расчёт', 'сколько песка в камазе', 'вес песка в кубометре'],
    fields: [
      { id: 'mode', label: 'Что известно', type: 'select', default: 'area', options: [{ value: 'area', label: 'Площадь и слой' }, { value: 'vol', label: 'Объём' }] },
      { id: 'area', label: 'Площадь', type: 'number', default: '60', suffix: 'м²', showIf: (v) => v.mode !== 'vol' },
      { id: 'h', label: 'Толщина слоя', type: 'number', default: '20', suffix: 'см', showIf: (v) => v.mode !== 'vol' },
      { id: 'vol', label: 'Объём', type: 'number', default: '12', suffix: 'м³', showIf: (v) => v.mode === 'vol' },
      { id: 'k', label: 'Коэффициент уплотнения', type: 'number', default: '1.15', hint: 'Рыхлый песок уплотняется на 10–20 %' },
      { id: 'rho', label: 'Насыпная плотность', type: 'number', default: '1.6', suffix: 'т/м³', hint: 'Сухой — 1,4–1,6; влажный — 1,7–1,9' },
      { id: 'truck', label: 'Объём кузова', type: 'select', default: '10', options: [{ value: '3', label: '3 м³ (малая машина)' }, { value: '5', label: '5 м³' }, { value: '10', label: '10 м³ (самосвал)' }, { value: '20', label: '20 м³' }] },
      { id: 'price', label: 'Цена за м³ (необязательно)', type: 'number', default: '0', suffix: '₽' },
    ],
    compute: (v) => {
      const k = num(v.k), rho = num(v.rho), tr = num(v.truck), pr = num(v.price) || 0;
      const V0 = v.mode === 'vol' ? num(v.vol) : (num(v.area) * num(v.h)) / 100;
      if (!pos(V0, k, rho, tr) || pr < 0) return e('Укажите площадь, слой, плотность и коэффициент уплотнения');
      const V = V0 * k, mass = V * rho, trucks = Math.ceil(V / tr);
      return {
        items: [{ label: 'Нужно песка', value: `${fmt(V, 2)} м³`, big: true }, { label: 'Вес', value: `${fmt(mass, 1)} т` }, { label: 'Объём по укладке (без уплотнения)', value: `${fmt(V0, 2)} м³` }, { label: `Машин по ${fmt(tr, 0)} м³`, value: `${trucks} (последняя заполнена на ${fmt(((V - (trucks - 1) * tr) / tr) * 100, 0)} %)` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(V * pr) }] : [])],
        plot: { title: 'Вес песка при разном объёме', xLabel: 'м³', yLabel: 'тонн', series: [{ name: 'Вес', points: curve((x) => x * rho, 0, V * 1.6, 20) }], marks: [{ x: V, y: mass, label: `${fmt(mass, 1)} т` }] },
        note: 'Плотность зависит от влажности: мокрый песок тяжелее сухого на 10–25 %, а значит, объём кузова загружается неполностью по весу.',
      };
    },
  },
  {
    slug: 'raschet-doski',
    title: 'Калькулятор доски',
    h1: 'Калькулятор доски для забора, обшивки и стен',
    description: 'Рассчитайте количество досок на забор, обшивку стен или фасад: число штук, объём в кубах и стоимость с учётом зазоров и длины заготовок. Сравнение разной ширины.',
    about: 'Введите длину и высоту обшиваемой поверхности, ширину доски и зазор. Калькулятор определит, сколько досок нужно, и сравнит расход при разной ширине.',
    category: 'construction', icon: 'Layers',
    keywords: ['калькулятор доски', 'расчёт доски на забор', 'сколько досок на обшивку', 'доска на фасад расчёт', 'количество досок на стену', 'забор из доски калькулятор', 'сколько досок нужно на 10 метров забора', 'объём доски для забора'],
    fields: [
      { id: 'L', label: 'Длина поверхности', type: 'number', default: '24', suffix: 'м' },
      { id: 'H', label: 'Высота досок', type: 'number', default: '1.8', suffix: 'м' },
      { id: 'w', label: 'Ширина доски', type: 'number', default: '100', suffix: 'мм' },
      { id: 'gap', label: 'Зазор между досками', type: 'number', default: '10', suffix: 'мм' },
      { id: 'th', label: 'Толщина доски', type: 'number', default: '20', suffix: 'мм' },
      { id: 'bl', label: 'Длина заготовки', type: 'select', default: '6', options: [{ value: '3', label: '3 м' }, { value: '4', label: '4 м' }, { value: '6', label: '6 м' }] },
      { id: 'res', label: 'Запас', type: 'number', default: '5', suffix: '%' },
      { id: 'price', label: 'Цена за м³ (необязательно)', type: 'number', default: '0', suffix: '₽' },
    ],
    compute: (v) => {
      const L = num(v.L), H = num(v.H), w = num(v.w), gap = num(v.gap) || 0, th = num(v.th), bl = num(v.bl), res = num(v.res) || 0, pr = num(v.price) || 0;
      if (!pos(L, H, w, th, bl) || !nn(gap, res, pr) || H > bl * 3) return e('Укажите размеры поверхности и доски');
      const calc = (ww: number) => { const cnt = Math.ceil((L * 1000) / (ww + gap)), per = Math.floor(bl / H), stock = per >= 1 ? Math.ceil(cnt / per) : cnt * Math.ceil(H / bl); return { cnt, stock: Math.ceil(stock * (1 + res / 100)) }; };
      const r = calc(w), vol = r.stock * bl * (w / 1000) * (th / 1000), widths = [90, 100, 120, 150, 200];
      return {
        items: [{ label: 'Досок с запасом', value: `${r.stock} шт. по ${fmt(bl, 0)} м`, big: true }, { label: 'Досок по высоте поверхности', value: `${r.cnt} шт.` }, { label: 'Из одной заготовки получается', value: bl >= H ? `${Math.floor(bl / H)} шт. высотой ${fmt(H, 2)} м` : 'ряд собирается стыком' }, { label: 'Объём пиломатериала', value: `${fmt(vol, 2)} м³` }, { label: 'Площадь поверхности', value: `${fmt(L * H, 1)} м²` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(vol * pr) }] : [])],
        plot: { kind: 'bar', title: 'Заготовок при разной ширине доски', series: [{ name: 'Штук', points: widths.map((x, i): Pt => [i, calc(x).stock]) }], xLabels: widths.map((x) => `${x} мм`) },
        table: { title: 'Сравнение ширины доски', columns: ['Ширина, мм', 'Досок по высоте', 'Заготовок', 'Объём, м³'], rows: widths.map((x) => { const c = calc(x); return [String(x), String(c.cnt), String(c.stock), fmt(c.stock * bl * (x / 1000) * (th / 1000), 2)]; }) },
        note: 'Зазор нужен на усушку и вентиляцию; для сплошной обшивки (в шпунт) задайте нулевой зазор и рабочую ширину доски.',
      };
    },
  },
  {
    slug: 'raschet-brusa',
    title: 'Калькулятор бруса',
    h1: 'Калькулятор бруса для дома: венцы, штуки, кубатура',
    description: 'Рассчитайте брус на дом из бруса: число венцов, штук, объём в кубометрах, вес и стоимость с учётом проёмов и внутренних стен. Схема плана дома.',
    about: 'Введите размеры дома, высоту стен и сечение бруса. Калькулятор определит число венцов, общую длину бруса за вычетом проёмов, объём и количество заготовок.',
    category: 'construction', icon: 'Home',
    keywords: ['калькулятор бруса', 'расчёт бруса на дом', 'сколько бруса нужно на дом', 'количество венцов бруса', 'кубатура бруса на дом', 'сколько кубов бруса на баню', 'расчёт бруса с проёмами', 'вес бруса'],
    fields: [
      { id: 'L', label: 'Длина дома', type: 'number', default: '9', suffix: 'м' },
      { id: 'W', label: 'Ширина дома', type: 'number', default: '7', suffix: 'м' },
      { id: 'H', label: 'Высота стен', type: 'number', default: '2.7', suffix: 'м' },
      { id: 'b', label: 'Толщина бруса', type: 'number', default: '150', suffix: 'мм' },
      { id: 'hh', label: 'Высота бруса', type: 'number', default: '150', suffix: 'мм' },
      { id: 'bl', label: 'Длина бруса', type: 'select', default: '6', options: [{ value: '3', label: '3 м' }, { value: '4', label: '4 м' }, { value: '6', label: '6 м' }] },
      { id: 'inner', label: 'Внутренние стены (длина)', type: 'number', default: '12', suffix: 'м' },
      { id: 'open', label: 'Площадь окон и дверей', type: 'number', default: '14', suffix: 'м²' },
      { id: 'dens', label: 'Плотность древесины', type: 'select', default: '500', options: [{ value: '500', label: 'Камерной сушки (500 кг/м³)' }, { value: '700', label: 'Естественной влажности (700 кг/м³)' }] },
      { id: 'res', label: 'Запас', type: 'number', default: '7', suffix: '%' },
      { id: 'price', label: 'Цена за м³ (необязательно)', type: 'number', default: '0', suffix: '₽' },
    ],
    compute: (v) => {
      const L = num(v.L), W = num(v.W), H = num(v.H), b = num(v.b), hh = num(v.hh), bl = num(v.bl), inner = num(v.inner) || 0, open = num(v.open) || 0, dens = num(v.dens), res = num(v.res) || 0, pr = num(v.price) || 0;
      if (!pos(L, W, H, b, hh, bl, dens) || !nn(inner, open, res, pr)) return e('Укажите размеры дома, сечение и длину бруса');
      const crowns = Math.ceil((H * 1000) / hh), perim = 2 * (L + W), total = crowns * (perim + inner), removed = open / (hh / 1000);
      if (removed >= total) return e('Площадь проёмов больше площади стен');
      const net = total - removed, withRes = net * (1 + res / 100), pieces = Math.ceil(withRes / bl), vol = withRes * (b / 1000) * (hh / 1000);
      return {
        items: [{ label: 'Брус (с запасом)', value: `${fmt(vol, 2)} м³`, big: true }, { label: 'Заготовок', value: `${pieces} шт. по ${fmt(bl, 0)} м` }, { label: 'Венцов', value: String(crowns) }, { label: 'Общая длина бруса', value: `${fmt(withRes, 0)} пог. м` }, { label: 'Вес', value: `${fmt(vol * dens, 0)} кг` }, { label: 'Периметр наружных стен', value: `${fmt(perim, 1)} м` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(vol * pr) }] : [])],
        plot: { title: 'План дома', xLabel: 'м', yLabel: 'м', equal: true, series: [{ name: 'Стены', points: [[0, 0], [L, 0], [L, W], [0, W], [0, 0]] }] },
        note: 'Углы в «чашу» или «лапу» требуют дополнительной длины бруса, а усадка сухого и клеёного бруса отличается: уточняйте у производителя и закладывайте запас на подрезку.',
      };
    },
  },
  {
    slug: 'ploshchad-truby',
    title: 'Площадь трубы',
    h1: 'Калькулятор площади поверхности и сечения трубы',
    description: 'Рассчитайте площадь наружной и внутренней поверхности трубы, площадь сечения, объём жидкости внутри и массу стальной трубы по диаметру, стенке и длине.',
    about: 'Введите наружный диаметр, толщину стенки и длину. Калькулятор посчитает площадь для покраски и изоляции, сечение потока, ёмкость в литрах и вес.',
    category: 'construction', icon: 'Waypoints',
    keywords: ['площадь трубы', 'площадь поверхности трубы', 'калькулятор площади трубы', 'площадь сечения трубы', 'сколько краски на трубу', 'объём воды в трубе', 'вес стальной трубы', 'площадь изоляции трубы'],
    fields: [
      { id: 'D', label: 'Наружный диаметр', type: 'number', default: '108', suffix: 'мм' },
      { id: 't', label: 'Толщина стенки', type: 'number', default: '4', suffix: 'мм' },
      { id: 'L', label: 'Длина', type: 'number', default: '12', suffix: 'м' },
      { id: 'rho', label: 'Плотность материала', type: 'number', default: '7850', suffix: 'кг/м³', hint: 'Сталь — 7850, медь — 8940, алюминий — 2700' },
    ],
    compute: (v) => {
      const D = num(v.D), t = num(v.t), L = num(v.L), rho = num(v.rho);
      if (!pos(D, t, L, rho) || t * 2 >= D) return e('Толщина стенки должна быть меньше половины диаметра');
      const d = D - 2 * t, Do = D / 1000, di = d / 1000, outer = PI * Do * L, inner = PI * di * L, flow = (PI * di * di) / 4, metal = (PI * (Do * Do - di * di)) / 4;
      const circ = (r: number): Pt[] => Array.from({ length: 61 }, (_, i): Pt => [r * Math.cos((i * 2 * PI) / 60), r * Math.sin((i * 2 * PI) / 60)]);
      return {
        items: [{ label: 'Наружная поверхность', value: `${fmt(outer, 3)} м²`, big: true }, { label: 'Внутренняя поверхность', value: `${fmt(inner, 3)} м²` }, { label: 'Площадь сечения потока', value: `${fmt(flow * 10000, 2)} см²` }, { label: 'Площадь сечения металла', value: `${fmt(metal * 10000, 2)} см²` }, { label: 'Объём внутри', value: `${fmt(flow * L * 1000, 1)} л` }, { label: 'Масса 1 м трубы', value: `${fmt(metal * rho, 2)} кг` }, { label: 'Масса всей трубы', value: `${fmt(metal * rho * L, 1)} кг` }, { label: 'Внутренний диаметр', value: `${fmt(d, 1)} мм` }],
        plot: { title: 'Сечение трубы', xLabel: 'мм', yLabel: 'мм', equal: true, series: [{ name: 'Наружный контур', points: circ(D / 2) }, { name: 'Внутренний контур', points: circ(d / 2) }] },
        note: 'Площадь поверхности нужна для расчёта краски и теплоизоляции; сечение потока — для расчёта скорости жидкости и пропускной способности.',
      };
    },
  },
];

/** Раскрой рулонного материала (ковролин, линолеум): выбирает ширину рулона и направление с минимальным расходом */
function rollCalc(widths: number[], seamNote: string): Calc['compute'] {
  return (v) => {
    const L = num(v.L), W = num(v.W), a = num(v.allow) || 0, rep = num(v.rep) || 0, pr = num(v.price) || 0;
    if (!pos(L, W) || !nn(a, rep, pr) || L > 100 || W > 100) return e('Укажите размеры комнаты');
    const room = L * W;
    type Opt = { w: number; dir: string; strips: number; len: number; buy: number; area: number };
    const opts: Opt[] = [];
    for (const w of widths) for (const [dir, along, across] of [['вдоль длины', L, W], ['вдоль ширины', W, L]] as [string, number, number][]) {
      const strips = Math.ceil((across * 100 + 2 * a) / (w * 100));
      let len = (along * 100 + 2 * a) / 100;
      if (rep > 0) len = Math.ceil((len * 100) / rep) * (rep / 100);
      const buy = strips * len;
      opts.push({ w, dir, strips, len, buy, area: buy * w });
    }
    const best = opts.reduce((p, q) => (q.area < p.area ? q : p)), waste = ((best.area - room) / best.area) * 100;
    const perWidth = widths.map((w) => opts.filter((o) => o.w === w).reduce((p, q) => (q.area < p.area ? q : p)));
    return {
      items: [{ label: 'Лучший вариант', value: `рулон ${fmt(best.w, 1)} м, ${best.strips} ${best.strips === 1 ? 'полоса' : 'полос(ы)'} по ${fmt(best.len, 2)} м`, big: true }, { label: 'Купить (погонных метров)', value: `${fmt(best.buy, 2)} м` }, { label: 'Площадь покупки', value: `${fmt(best.area, 2)} м²` }, { label: 'Площадь комнаты', value: `${fmt(room, 2)} м²` }, { label: 'Отходы', value: pct(waste, 1) }, { label: 'Раскладка', value: best.dir }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(best.area * pr) }] : [])],
      plot: { kind: 'bar', title: 'Расход материала при разной ширине рулона', yLabel: 'м²', series: [{ name: 'Площадь покупки', points: perWidth.map((o, i): Pt => [i, o.area]) }], xLabels: widths.map((w) => `${w} м`) },
      table: { title: 'Все варианты раскроя', columns: ['Рулон, м', 'Раскладка', 'Полос', 'Длина полосы, м', 'Площадь покупки, м²'], rows: opts.map((o) => [fmt(o.w, 1), o.dir, String(o.strips), fmt(o.len, 2), fmt(o.area, 2)]) },
      note: seamNote,
    };
  };
}
const ROLL_FIELDS: Calc['fields'] = [
  { id: 'L', label: 'Длина комнаты', type: 'number', default: '5.2', suffix: 'м' },
  { id: 'W', label: 'Ширина комнаты', type: 'number', default: '3.8', suffix: 'м' },
  { id: 'allow', label: 'Припуск на подрезку с каждой стороны', type: 'number', default: '5', suffix: 'см' },
  { id: 'rep', label: 'Раппорт рисунка (шаг повтора)', type: 'number', default: '0', suffix: 'см', hint: '0 — если рисунок однотонный' },
  { id: 'price', label: 'Цена за м² (необязательно)', type: 'number', default: '0', suffix: '₽' },
];
const ROLL: Calc[] = [
  {
    slug: 'raschet-kovrolina',
    title: 'Расчёт ковролина',
    h1: 'Калькулятор ковролина: сколько рулона нужно на комнату',
    description: 'Рассчитайте, сколько ковролина купить на комнату: подбор ширины рулона 2–5 м и раскладки с минимальными отходами, припуск на подрезку и раппорт рисунка.',
    about: 'Введите размеры комнаты и припуск. Калькулятор переберёт стандартные ширины рулона и направления раскладки и выберет вариант с наименьшими отходами.',
    category: 'construction', icon: 'Square',
    keywords: ['расчёт ковролина', 'калькулятор ковролина', 'сколько ковролина нужно на комнату', 'ширина рулона ковролина', 'раскрой ковролина', 'сколько метров ковролина купить', 'ковролин с рисунком раппорт', 'расход ковролина на 20 кв м'],
    fields: ROLL_FIELDS, compute: rollCalc([2, 3, 4, 5], 'Ковролин укладывают с одним направлением ворса; стыки по возможности делают в малозаметных местах. Для рисунка добавьте раппорт.'),
  },
  {
    slug: 'raschet-linoleuma',
    title: 'Расчёт линолеума',
    h1: 'Калькулятор линолеума: раскрой и количество метров',
    description: 'Рассчитайте линолеум на комнату: подбор ширины рулона 1,5–4 м, число полос, погонные метры и отходы с учётом припуска на подрезку и раппорта рисунка.',
    about: 'Введите размеры комнаты, припуск и раппорт. Калькулятор подберёт наиболее экономичный раскрой по стандартным ширинам рулонов линолеума.',
    category: 'construction', icon: 'Ruler',
    keywords: ['расчёт линолеума', 'калькулятор линолеума', 'сколько линолеума нужно на комнату', 'ширина рулона линолеума', 'раскрой линолеума', 'сколько метров линолеума купить', 'линолеум с раппортом', 'расход линолеума на кухню'],
    fields: ROLL_FIELDS.map((f) => (f.id === 'L' ? { ...f, default: '4.5' } : f.id === 'W' ? { ...f, default: '3.2' } : f)), compute: rollCalc([1.5, 2, 2.5, 3, 3.5, 4], 'Линолеум перед укладкой выдерживают в комнате 1–2 суток; стыки полос сваривают или склеивают. Припуск 5 см по периметру подрезается после раскладки.'),
  },
];

/* ================= АЛКОГОЛЬ ================= */
const ALC_NOTE = 'Справочный расчёт. Законы о производстве алкоголя различаются по странам и регионам, продажа без лицензии запрещена. Головы содержат метанол и другие вредные примеси: их не употребляют.';
const ETOH_DENS = 0.7893;
/** литров 100 % спирта на 1 кг: доля сбраживаемых сахаров × выход этанола / плотность */
const SUGARS: Record<string, [string, number]> = {
  sucrose: ['Сахар-песок (сахароза)', 0.5384 / ETOH_DENS], glucose: ['Глюкоза (виноградный сахар)', 0.5114 / ETOH_DENS], fructose: ['Фруктоза', 0.5114 / ETOH_DENS],
  dextrose: ['Декстроза моногидрат', (0.5114 * 180.16) / 198.17 / ETOH_DENS], honey: ['Мёд (около 80 % сахаров)', (0.8 * 0.5114) / ETOH_DENS], maltose: ['Мальтоза', 0.5384 / ETOH_DENS],
};
/** сжатие смеси этанол — вода (приблизительно, парабола с максимумом около 3,7 %) */
const contraction = (x: number) => 0.148 * x * (1 - x);
/** поправка показаний спиртомера на 1 °C (приблизительно): % об. → поправка */
const KT: [number, number][] = [[0, 0], [10, 0.14], [20, 0.24], [30, 0.31], [40, 0.36], [50, 0.39], [60, 0.4], [70, 0.4], [80, 0.39], [90, 0.36], [100, 0.33]];
const kAt = (a: number) => { for (let i = 1; i < KT.length; i++) if (a <= KT[i][0]) { const [x0, y0] = KT[i - 1], [x1, y1] = KT[i]; return y0 + ((y1 - y0) * (a - x0)) / (x1 - x0); } return KT[KT.length - 1][1]; };

const ALC: Calc[] = [
  {
    slug: 'kalkulyator-samogonshchika',
    title: 'Калькулятор самогонщика',
    h1: 'Калькулятор самогонщика: выход спирта из сахара и браги',
    description: 'Рассчитайте выход спирта из сахара: крепость браги, количество абсолютного спирта, деление на головы, тело и хвосты, число бутылок 40% и объём заторa.',
    about: 'Введите сахар, воду и эффективность брожения. Калькулятор оценит крепость браги, количество чистого спирта и разделит дистиллят на фракции.',
    category: 'alcohol', icon: 'FlaskConical',
    keywords: ['калькулятор самогонщика', 'выход самогона из сахара', 'сколько самогона из 5 кг сахара', 'крепость браги', 'расчёт выхода спирта', 'сколько абсолютного спирта из сахара', 'головы тело хвосты расчёт', 'расчёт самогона онлайн'],
    fields: [
      { id: 'sug', label: 'Сахар', type: 'number', default: '6', suffix: 'кг' },
      { id: 'water', label: 'Вода', type: 'number', default: '24', suffix: 'л' },
      { id: 'eff', label: 'Эффективность брожения', type: 'number', default: '90', suffix: '%', hint: 'Обычно 85–95 %' },
      { id: 'hd', label: 'Головы', type: 'number', default: '10', suffix: '% от спирта' },
      { id: 'tl', label: 'Хвосты', type: 'number', default: '15', suffix: '% от спирта' },
      { id: 'tg', label: 'Крепость готового продукта', type: 'number', default: '40', suffix: '%' },
    ],
    compute: (v) => {
      const sug = num(v.sug), water = num(v.water), eff = num(v.eff), hd = num(v.hd), tl = num(v.tl), tg = num(v.tg);
      if (!pos(sug, water, eff, tg) || eff > 100 || tg > 96 || !nn(hd, tl) || hd + tl >= 100) return e('Проверьте количество сахара, воды, эффективность и доли фракций');
      const AA = sug * SUGARS.sucrose[1] * (eff / 100), V = water + sug * 0.62, abv = (AA / V) * 100, body = AA * (1 - (hd + tl) / 100);
      return {
        items: [{ label: 'Абсолютного спирта (100 %)', value: `${fmt(AA, 2)} л`, big: true }, { label: 'Крепость браги', value: `${fmt(abv, 1)} %${abv > 14 ? ' — выше предела большинства дрожжей' : ''}` }, { label: 'Объём браги', value: `${fmt(V, 1)} л` }, { label: `Тело (сердце) при ${fmt(tg, 0)} %`, value: `${fmt((body / tg) * 100, 2)} л` }, { label: 'Бутылок по 0,5 л', value: fmt(((body / tg) * 100) / 0.5, 1) }, { label: 'Головы (в пересчёте на 100 %)', value: `${fmt((AA * hd) / 100, 2)} л` }, { label: 'Хвосты (в пересчёте на 100 %)', value: `${fmt((AA * tl) / 100, 2)} л` }],
        chart: [{ label: 'Головы', value: AA * hd }, { label: 'Тело', value: AA * (100 - hd - tl) }, { label: 'Хвосты', value: AA * tl }].filter((x) => x.value > 0),
        note: ALC_NOTE,
      };
    },
  },
  {
    slug: 'razbavlenie-spirta-vodoj',
    title: 'Разбавление спирта водой',
    h1: 'Калькулятор разбавления спирта водой до нужной крепости',
    description: 'Рассчитайте, сколько воды добавить к спирту, чтобы получить нужную крепость: объём воды, итоговый объём и поправка на сжатие смеси. График зависимости.',
    about: 'Введите объём и крепость спирта и желаемую крепость. Калькулятор покажет, сколько воды долить, с учётом того, что смесь спирта и воды слегка сжимается.',
    category: 'alcohol', icon: 'Droplets',
    keywords: ['разбавление спирта водой', 'калькулятор разбавления спирта', 'как разбавить спирт до 40 градусов', 'сколько воды добавить к спирту', 'развести спирт 96 до 40', 'таблица разбавления спирта', 'расчёт воды для разбавления самогона', 'сжатие при смешивании спирта и воды'],
    fields: [
      { id: 'v1', label: 'Объём спирта', type: 'number', default: '1', suffix: 'л' },
      { id: 'c1', label: 'Крепость спирта', type: 'number', default: '96', suffix: '%' },
      { id: 'c2', label: 'Нужная крепость', type: 'number', default: '40', suffix: '%' },
    ],
    compute: (v) => {
      const v1 = num(v.v1), c1 = num(v.c1), c2 = num(v.c2);
      if (!pos(v1, c1, c2) || c1 > 100 || c2 >= c1) return e('Нужная крепость должна быть ниже исходной (до 100 %)');
      const AA = (v1 * c1) / 100, Vf = AA / (c2 / 100), simple = Vf - v1, k = contraction(c2 / 100), real = simple / (1 - k);
      const cv = (x: number) => { const vf = AA / (x / 100); return (vf - v1) / (1 - contraction(x / 100)); };
      return {
        items: [{ label: 'Воды долить (с учётом сжатия)', value: `${fmt(real, 3)} л`, big: true }, { label: 'Воды по простой формуле', value: `${fmt(simple, 3)} л` }, { label: 'Итоговый объём смеси', value: `${fmt(Vf, 3)} л` }, { label: 'Чистого спирта в смеси', value: `${fmt(AA, 3)} л` }, { label: 'Сжатие смеси', value: `${fmt(k * 100, 1)} % (≈ ${fmt((v1 + real) * k, 3)} л)` }],
        plot: { title: 'Воды на разбавление при разной крепости', xLabel: 'нужная крепость, %', yLabel: 'л воды', series: [{ name: 'Вода', points: curve(cv, Math.max(5, c2 * 0.5), Math.min(c1 - 1, c2 * 1.5 + 5), 25) }], marks: [{ x: c2, y: real, label: `${fmt(real, 2)} л` }] },
        note: ALC_NOTE + ' Сжатие рассчитано приблизительно (±0,5 %): для точной крепости проверяйте спиртомером при 20 °C.',
      };
    },
  },
  {
    slug: 'raschet-brazhki',
    title: 'Расчёт браги',
    h1: 'Расчёт браги: вода, сахар, дрожжи и крепость',
    description: 'Рассчитайте брагу: сколько воды и дрожжей нужно на килограмм сахара, объём заторa и ожидаемую крепость. График крепости при разном количестве воды.',
    about: 'Введите количество сахара, воды на килограмм и расход дрожжей. Калькулятор определит объём браги, потенциальную крепость и предупредит, если она выше предела дрожжей.',
    category: 'alcohol', icon: 'Beaker',
    keywords: ['расчёт браги', 'калькулятор браги', 'сколько воды на кг сахара для браги', 'сколько дрожжей на 5 кг сахара', 'крепость браги по сахару', 'пропорции браги', 'брага на сахаре расчёт', 'сколько сахара нужно на 20 литров браги'],
    fields: [
      { id: 'sug', label: 'Сахар', type: 'number', default: '5', suffix: 'кг', slider: { min: 1, max: 30, step: 0.5 } },
      { id: 'wk', label: 'Воды на 1 кг сахара', type: 'number', default: '4', suffix: 'л', hint: 'Обычно 3,5–4 л' },
      { id: 'yd', label: 'Сухих дрожжей на 1 кг сахара', type: 'number', default: '4', suffix: 'г', hint: 'Обычно 2–5 г; прессованных — в 4 раза больше' },
      { id: 'eff', label: 'Эффективность брожения', type: 'number', default: '90', suffix: '%' },
      { id: 'tol', label: 'Предел крепости дрожжей', type: 'number', default: '14', suffix: '%' },
    ],
    compute: (v) => {
      const sug = num(v.sug), wk = num(v.wk), yd = num(v.yd), eff = num(v.eff), tol = num(v.tol);
      if (!pos(sug, wk, yd, eff, tol) || eff > 100) return e('Укажите сахар, воду, дрожжи и эффективность');
      const abvOf = (w: number) => (sug * SUGARS.sucrose[1] * (eff / 100)) / (sug * w + sug * 0.62) * 100, water = sug * wk, V = water + sug * 0.62, abv = abvOf(wk);
      return {
        items: [{ label: 'Объём браги', value: `${fmt(V, 1)} л`, big: true }, { label: 'Вода', value: `${fmt(water, 1)} л` }, { label: 'Ожидаемая крепость', value: `${fmt(abv, 1)} %${abv > tol ? ` — выше предела дрожжей (${fmt(tol, 0)} %): брожение остановится` : ''}` }, { label: 'Сухие дрожжи', value: `${fmt(sug * yd, 0)} г` }, { label: 'Прессованные дрожжи', value: `${fmt(sug * yd * 4, 0)} г` }, { label: 'Температура брожения', value: '24–32 °C, обычно 5–10 суток' }, { label: 'Абсолютного спирта потенциально', value: `${fmt(sug * SUGARS.sucrose[1] * (eff / 100), 2)} л` }],
        plot: { title: 'Крепость браги и вода на килограмм сахара', xLabel: 'л воды на 1 кг сахара', yLabel: 'крепость, %', series: [{ name: 'Крепость', points: curve(abvOf, 2.5, 6, 20) }, { name: 'Предел дрожжей', points: [[2.5, tol], [6, tol]] }], marks: [{ x: wk, y: abv, label: `${fmt(abv, 1)} %` }] },
        note: ALC_NOTE,
      };
    },
  },
  {
    slug: 'korrekciya-areometra',
    title: 'Коррекция показаний спиртомера',
    h1: 'Коррекция ареометра (спиртомера) по температуре',
    description: 'Приведите показания спиртомера к 20 °C: истинная крепость спирта и самогона при любой температуре жидкости. Поправка на градус и график зависимости.',
    about: 'Спиртомеры градуируют при 20 °C. Если жидкость теплее или холоднее, показания нужно корректировать. Введите показание и температуру, чтобы получить истинную крепость.',
    category: 'alcohol', icon: 'Thermometer',
    keywords: ['коррекция ареометра', 'поправка спиртомера на температуру', 'коррекция крепости по температуре', 'истинная крепость самогона', 'спиртомер при 25 градусах', 'таблица поправок спиртомера', 'как измерить крепость самогона', 'пересчёт крепости на 20 градусов'],
    fields: [
      { id: 'a', label: 'Показание спиртомера', type: 'number', default: '45', suffix: '%' },
      { id: 't', label: 'Температура жидкости', type: 'number', default: '28', suffix: '°C', slider: { min: 5, max: 40, step: 0.5 } },
    ],
    compute: (v) => {
      const a = num(v.a), t = num(v.t);
      if (!pos(a) || a > 100 || !Number.isFinite(t) || t < -10 || t > 60) return e('Показание — от 0 до 100 %, температура — от −10 до 60 °C');
      const k = kAt(a), tr = a - k * (t - 20);
      return {
        items: [{ label: 'Истинная крепость при 20 °C', value: `${fmt(Math.max(0, tr), 1)} %`, big: true }, { label: 'Поправка', value: `${tr - a >= 0 ? '+' : ''}${fmt(tr - a, 1)} %` }, { label: 'Поправка на 1 °C при этой крепости', value: `≈ ${fmt(k, 2)} %` }],
        plot: { title: 'Истинная крепость при разной температуре', xLabel: '°C', yLabel: 'крепость, %', series: [{ name: 'Истинная крепость', points: curve((x) => a - k * (x - 20), 10, 35, 25) }], marks: [{ x: t, y: tr, label: `${fmt(tr, 1)} %` }] },
        note: ALC_NOTE + ' Поправка приблизительная (до ±0,3 %); для точных измерений остужайте пробу до 20 °C.',
      };
    },
  },
  {
    slug: 'otbor-golov',
    title: 'Отбор голов',
    h1: 'Калькулятор отбора голов при перегонке',
    description: 'Рассчитайте, сколько голов отобрать при перегонке спирта-сырца: объём голов в миллилитрах от доли абсолютного спирта, оценка тела и хвостов. Правила безопасности.',
    about: 'Введите объём и крепость сырца и долю голов. Калькулятор определит объём абсолютного спирта и количество голов для отбора, чтобы вредные примеси не попали в продукт.',
    category: 'alcohol', icon: 'Filter',
    keywords: ['отбор голов', 'сколько голов отбирать', 'калькулятор отбора голов', 'отбор голов при перегонке', 'сколько отбирать голов с кг сахара', 'головы от абсолютного спирта', 'метанол в головах', 'отбор голов 10 процентов'],
    fields: [
      { id: 'v', label: 'Объём сырца', type: 'number', default: '8', suffix: 'л' },
      { id: 'c', label: 'Крепость сырца', type: 'number', default: '40', suffix: '%' },
      { id: 'hd', label: 'Головы', type: 'number', default: '10', suffix: '% от абсолютного спирта', hint: 'Обычно 5–15 %' },
      { id: 'hs', label: 'Крепость отбираемых голов', type: 'number', default: '90', suffix: '%' },
    ],
    compute: (v) => {
      const V = num(v.v), c = num(v.c), hd = num(v.hd), hs = num(v.hs);
      if (!pos(V, c, hd, hs) || c > 96 || hd >= 50 || hs > 100) return e('Проверьте объём, крепость и долю голов');
      const AA = (V * c) / 100, H = (AA * hd) / 100;
      return {
        items: [{ label: 'Голов отобрать', value: `${fmt(((H / hs) * 100) * 1000, 0)} мл`, big: true }, { label: 'Абсолютного спирта в сырце', value: `${fmt(AA, 2)} л` }, { label: 'Голов в пересчёте на 100 %', value: `${fmt(H * 1000, 0)} мл` }, { label: 'Остаётся в теле и хвостах', value: `${fmt(AA - H, 2)} л (в пересчёте на 100 %)` }],
        chart: [{ label: 'Головы', value: H }, { label: 'Тело и хвосты', value: AA - H }],
        note: ALC_NOTE + ' Отбирайте с запасом и никогда не пробуйте головы: лучше выбросить лишнее, чем оставить вредные примеси.',
      };
    },
  },
  {
    slug: 'kalkulyator-glyukozy-i-sahara-dlya-brazhki',
    title: 'Расчёт глюкозы и сахара для браги',
    h1: 'Калькулятор глюкозы и сахара: сколько спирта даст сырьё',
    description: 'Рассчитайте выход спирта из сахара, глюкозы, фруктозы, мёда и декстрозы, переведите разные сахара в эквивалент сахарозы и сравните их выход с графиком.',
    about: 'Разные сахара дают разное количество этанола. Выберите тип сырья и массу — калькулятор определит выход спирта и эквивалент в обычном сахаре.',
    category: 'alcohol', icon: 'Candy',
    keywords: ['расчёт глюкозы для браги', 'сколько спирта из глюкозы', 'выход спирта из сахара и мёда', 'перевод глюкозы в сахар', 'декстроза для браги', 'сколько спирта из фруктозы', 'эквивалент сахарозы', 'выход спирта из 1 кг сахара'],
    fields: [
      { id: 'type', label: 'Сырьё', type: 'select', default: 'glucose', options: Object.entries(SUGARS).map(([k, [l]]) => ({ value: k, label: l })) },
      { id: 'kg', label: 'Масса', type: 'number', default: '3', suffix: 'кг' },
      { id: 'eff', label: 'Эффективность брожения', type: 'number', default: '90', suffix: '%' },
    ],
    compute: (v) => {
      const kg = num(v.kg), eff = num(v.eff), s = SUGARS[v.type];
      if (!pos(kg, eff) || eff > 100 || !s) return e('Выберите сырьё и укажите массу');
      const AA = kg * s[1] * (eff / 100), eq = AA / (SUGARS.sucrose[1] * (eff / 100));
      return {
        items: [{ label: `Абсолютного спирта из ${fmt(kg, 2)} кг`, value: `${fmt(AA, 2)} л`, big: true }, { label: 'Эквивалент в обычном сахаре', value: `${fmt(eq, 2)} кг` }, { label: 'Выход на 1 кг (теоретический)', value: `${fmt(s[1] * 1000, 0)} мл` }, { label: 'Спирта 40 %', value: `${fmt((AA / 40) * 100, 2)} л` }],
        plot: { kind: 'bar', title: 'Выход спирта из 1 кг сырья', yLabel: 'мл спирта 100 %', series: [{ name: 'мл на кг', points: Object.values(SUGARS).map(([, f], i): Pt => [i, f * 1000 * (eff / 100)]) }], xLabels: ['Сахароза', 'Глюкоза', 'Фруктоза', 'Декстроза', 'Мёд', 'Мальтоза'] },
        note: ALC_NOTE,
      };
    },
  },
  {
    slug: 'smeshivanie-spirtov',
    title: 'Смешивание спиртов',
    h1: 'Калькулятор смешивания спиртов разной крепости',
    description: 'Рассчитайте крепость при смешивании двух спиртов или найдите, в каком соотношении смешать спирты, чтобы получить нужную крепость (правило креста).',
    about: 'Выберите режим: итоговая крепость смеси по объёмам или объёмы двух спиртов для заданной крепости и общего объёма.',
    category: 'alcohol', icon: 'Shuffle',
    keywords: ['смешивание спиртов', 'калькулятор смешивания спиртов', 'крепость смеси двух спиртов', 'правило креста спирт', 'как смешать спирт 96 и 40', 'квадрат пирсона спирт', 'объёмы для смешивания крепости', 'сколько спирта 70 и 40 смешать'],
    fields: [
      { id: 'mode', label: 'Что найти', type: 'select', default: 'mix', options: [{ value: 'mix', label: 'Крепость смеси' }, { value: 'target', label: 'Объёмы для цели' }] },
      { id: 'c1', label: 'Крепость первого', type: 'number', default: '90', suffix: '%' },
      { id: 'c2', label: 'Крепость второго', type: 'number', default: '40', suffix: '%' },
      { id: 'v1', label: 'Объём первого', type: 'number', default: '2', suffix: 'л', showIf: (v) => v.mode !== 'target' },
      { id: 'v2', label: 'Объём второго', type: 'number', default: '3', suffix: 'л', showIf: (v) => v.mode !== 'target' },
      { id: 'tg', label: 'Нужная крепость', type: 'number', default: '60', suffix: '%', showIf: (v) => v.mode === 'target' },
      { id: 'vt', label: 'Нужный общий объём', type: 'number', default: '5', suffix: 'л', showIf: (v) => v.mode === 'target' },
    ],
    compute: (v) => {
      const c1 = num(v.c1), c2 = num(v.c2);
      if (!nn(c1, c2) || c1 > 100 || c2 > 100 || c1 === c2) return e('Крепости должны быть разными, от 0 до 100 %');
      if (v.mode === 'target') {
        const tg = num(v.tg), vt = num(v.vt), lo = Math.min(c1, c2), hi = Math.max(c1, c2);
        if (!pos(vt) || !(tg > lo && tg < hi)) return e('Нужная крепость должна лежать между крепостями исходных спиртов');
        const x = (vt * (tg - c2)) / (c1 - c2);
        return { items: [{ label: `Взять спирт ${fmt(c1, 0)} %`, value: `${fmt(x, 3)} л`, big: true }, { label: `Взять спирт ${fmt(c2, 0)} %`, value: `${fmt(vt - x, 3)} л` }, { label: 'Соотношение частей', value: `${fmt(Math.abs(tg - c2), 1)} : ${fmt(Math.abs(c1 - tg), 1)}` }], plot: { title: 'Крепость смеси от доли первого спирта', xLabel: 'доля первого, %', yLabel: 'крепость, %', series: [{ name: 'Крепость', points: [[0, c2], [100, c1]] }], marks: [{ x: (x / vt) * 100, y: tg, label: 'цель' }] }, note: ALC_NOTE + ' Из-за сжатия объём смеси немного меньше суммы объёмов, а крепость чуть выше расчётной.' };
      }
      const v1 = num(v.v1), v2 = num(v.v2);
      if (!pos(v1, v2)) return e('Укажите объёмы');
      const r = (v1 * c1 + v2 * c2) / (v1 + v2);
      return { items: [{ label: 'Крепость смеси', value: `${fmt(r, 2)} %`, big: true }, { label: 'Объём по сумме', value: `${fmt(v1 + v2, 2)} л` }, { label: 'Чистого спирта', value: `${fmt((v1 * c1 + v2 * c2) / 100, 3)} л` }], chart: [{ label: `Спирт ${fmt(c1, 0)} %`, value: v1 }, { label: `Спирт ${fmt(c2, 0)} %`, value: v2 }], plot: { title: 'Крепость смеси от доли первого спирта', xLabel: 'доля первого, %', yLabel: 'крепость, %', series: [{ name: 'Крепость', points: [[0, c2], [100, c1]] }], marks: [{ x: (v1 / (v1 + v2)) * 100, y: r, label: `${fmt(r, 1)} %` }] }, note: ALC_NOTE + ' Расчёт без учёта сжатия: реальная крепость чуть выше (до 1 %).' };
    },
  },
  {
    slug: 'drobnaya-peregonka-sirca',
    title: 'Дробная перегонка сырца',
    h1: 'Калькулятор дробной перегонки спирта-сырца',
    description: 'Рассчитайте дробную перегонку сырца: объёмы голов, тела и хвостов по долям абсолютного спирта и крепости фракций, а также сколько воды нужно для 40% продукта.',
    about: 'Введите объём и крепость сырца, доли голов и хвостов и среднюю крепость фракций. Калькулятор разделит спирт на фракции и подскажет разбавление тела.',
    category: 'alcohol', icon: 'Pipette',
    keywords: ['дробная перегонка', 'дробная перегонка сырца', 'калькулятор перегонки', 'фракции головы тело хвосты', 'расчёт фракций при перегонке', 'сколько тела получится из сырца', 'вторая перегонка расчёт', 'перегонка спирта сырца калькулятор'],
    fields: [
      { id: 'v', label: 'Объём сырца', type: 'number', default: '10', suffix: 'л' },
      { id: 'c', label: 'Крепость сырца', type: 'number', default: '40', suffix: '%' },
      { id: 'hd', label: 'Головы', type: 'number', default: '10', suffix: '% от спирта' },
      { id: 'tl', label: 'Хвосты', type: 'number', default: '12', suffix: '% от спирта' },
      { id: 'hs', label: 'Средняя крепость голов', type: 'number', default: '90', suffix: '%' },
      { id: 'bs', label: 'Средняя крепость тела', type: 'number', default: '85', suffix: '%' },
      { id: 'ts', label: 'Средняя крепость хвостов', type: 'number', default: '45', suffix: '%' },
      { id: 'tg', label: 'Крепость готового продукта', type: 'number', default: '40', suffix: '%' },
    ],
    compute: (v) => {
      const V = num(v.v), c = num(v.c), hd = num(v.hd), tl = num(v.tl), hs = num(v.hs), bs = num(v.bs), ts = num(v.ts), tg = num(v.tg);
      if (!pos(V, c, hs, bs, ts, tg) || !nn(hd, tl) || hd + tl >= 100 || c > 96 || tg >= bs) return e('Проверьте объём, крепость и доли фракций');
      const AA = (V * c) / 100, H = (AA * hd) / 100, T = (AA * tl) / 100, B = AA - H - T, simple = (B / (tg / 100) - B / (bs / 100)), k = contraction(tg / 100), water = (B / (tg / 100) - B / (bs / 100)) / (1 - k);
      return {
        items: [{ label: `Тело при крепости ${fmt(bs, 0)} %`, value: `${fmt((B / bs) * 100, 2)} л`, big: true }, { label: 'Головы', value: `${fmt(((H / hs) * 100) * 1000, 0)} мл` }, { label: 'Хвосты', value: `${fmt((T / ts) * 100, 2)} л` }, { label: `Воды для разбавления тела до ${fmt(tg, 0)} %`, value: `${fmt(water, 2)} л (по простой формуле ${fmt(simple, 2)} л)` }, { label: `Продукта ${fmt(tg, 0)} %`, value: `${fmt((B / tg) * 100, 2)} л` }, { label: 'Абсолютного спирта в сырце', value: `${fmt(AA, 2)} л` }],
        chart: [{ label: 'Головы', value: H }, { label: 'Тело', value: B }, { label: 'Хвосты', value: T }].filter((x) => x.value > 0),
        note: ALC_NOTE,
      };
    },
  },
];

const ALL14: Calc[] = [...CONS_D, ...ROLL, ...ALC];

/* ================= SEO-ТЕКСТЫ ================= */
type Extra = Pick<Calc, 'article' | 'formula' | 'faq'>;
const TEXT: Record<string, Extra> = {
  'kalkulyator-fundamenta-plity': {
    formula: 'Бетон = длина × ширина × толщина; арматура = (стержней вдоль + стержней поперёк) × длины × число сеток; масса арматуры = длина × d² × 0,00617',
    article: [
      'Плитный фундамент — монолитная железобетонная плита под всем домом. Его выбирают на слабых, пучинистых и неоднородных грунтах, потому что плита работает как единая жёсткая конструкция и равномерно передаёт нагрузку на основание. Калькулятор помогает посчитать материалы: бетон, арматуру, песчаную подушку, опалубку и гидроизоляцию.',
      'Объём бетона равен произведению длины, ширины и толщины плиты. Пример: плита 10 × 8 м толщиной 300 мм требует 24 м³ бетона, а с запасом 5 % — около 25,2 м³. Для арматурной сетки с шагом 200 мм и диаметром 12 мм нужно 41 + 51 стержень в каждой сетке; при двух сетках общая длина около 1 718 м, а масса — около 1,5 тонны.',
      'Под плитой устраивают подушку из песка и щебня толщиной 200–400 мм: она выравнивает основание и дренирует воду. Объём песка считается с коэффициентом уплотнения 1,15. Схема справа показывает расположение арматуры: стержни укладывают в два слоя, а между нижней и верхней сеткой и опалубкой выдерживают защитный слой бетона 30–50 мм.',
      'Толщину плиты, диаметр и шаг арматуры определяет проект на основе нагрузок и геологии участка: типичные значения для лёгкого дома — 200–300 мм, арматура 12 мм с шагом 200 мм. Калькулятор помогает оценить бюджет и заказать материалы, но не заменяет проект конструктора. Бетон заказывайте с запасом и укладывайте одним непрерывным заливом.',
    ],
    faq: [
      { q: 'Какой толщины делают плитный фундамент?', a: 'Для лёгких каркасных и деревянных домов — обычно 200–250 мм, для кирпичных и блочных — 300–400 мм. Окончательное значение определяет проект по нагрузкам и типу грунта, поэтому оно не должно быть угадано.' },
      { q: 'Сколько арматуры нужно на плиту?', a: 'Зависит от диаметра и шага: чаще всего сетка из прутка 12 мм с шагом 200 мм в два слоя. Длину и массу в килограммах калькулятор считает по размерам плиты, добавляя 5 % на нахлёсты.' },
      { q: 'Нужна ли песчаная подушка под плиту?', a: 'Да, подушка из песка и щебня толщиной 200–400 мм выравнивает основание, дренирует воду и равномерно передаёт нагрузку. Её послойно уплотняют и проливают, а сверху укладывают гидроизоляцию.' },
    ],
  },
  'kalkulyator-peska': {
    formula: 'Объём = площадь × толщина слоя × коэффициент уплотнения; масса = объём × насыпная плотность; машин = объём / объём кузова',
    article: [
      'Песок используют для подушек под фундаменты и плитку, засыпки траншей, стяжек и растворов. Продают его кубометрами или тоннами, а считать приходится по площади и толщине слоя — поэтому нужен пересчёт между единицами. Калькулятор определяет объём, вес, количество самосвалов и стоимость.',
      'Расчёт начинается с объёма: площадь умножают на толщину слоя. Для площадки 60 м² со слоем 20 см получается 12 м³ песка. Рыхлый песок при укладке уплотняется на 10–20 %, поэтому заказывают с коэффициентом уплотнения 1,15, то есть около 13,8 м³. Один кубометр сухого песка весит 1,4–1,6 тонны, влажный — на 10–25 % больше.',
      'Вес зависит от влажности и фракции, поэтому насыпную плотность можно изменить. При плотности 1,6 т/м³ заказанные 13,8 м³ весят около 22 тонн. Это важно для подбора транспорта: самосвал грузоподъёмностью 20 тонн перевезёт не 10 м³ мокрого песка, а меньше. Калькулятор показывает число машин и степень заполнения последней.',
      'Для подушки под плитку или фундамент песок укладывают слоями по 10–15 см, проливают водой и уплотняют виброплитой. Перед покупкой уточните фракцию: карьерный песок подходит для засыпки, а мытый — для бетона и растворов. Для расчётов в тоннах и кубометрах укажите реальную плотность из накладной.',
    ],
    faq: [
      { q: 'Сколько тонн в кубе песка?', a: 'В кубометре сухого песка около 1,4–1,6 тонны, во влажном — 1,7–1,9. Точный вес зависит от фракции и влажности, поэтому в калькуляторе плотность можно менять.' },
      { q: 'Сколько песка в КамАЗе?', a: 'Самосвал вмещает около 10 м³ в объёме, но по весу чаще ограничен грузоподъёмностью 10–20 тонн. Для влажного песка вместимость по объёму используется не полностью.' },
      { q: 'Зачем нужен коэффициент уплотнения?', a: 'Рыхлый песок после укладки и трамбовки оседает на 10–20 %. Чтобы получить нужную толщину слоя, заказывают объём с запасом, умножая на коэффициент 1,1–1,2.' },
    ],
  },
  'raschet-doski': {
    formula: 'Досок по длине = длина / (ширина доски + зазор); заготовок = досок / (длина заготовки ÷ высота); объём = заготовки × длина × ширина × толщина',
    article: [
      'Калькулятор доски помогает рассчитать материал для забора, обшивки стен, фасада, ограждения террасы и других вертикальных конструкций. Достаточно ввести длину и высоту поверхности, размеры доски и зазор между ними — расчёт покажет количество штук и кубатуру.',
      'Пример: забор длиной 24 м высотой 1,8 м из досок шириной 100 мм с зазором 10 мм. По длине нужно 219 досок. Из заготовки длиной 6 м получается три доски по 1,8 м, поэтому потребуется 73 заготовки, а с запасом 5 % — 77. Объём пиломатериала при толщине 20 мм составит около 0,92 м³.',
      'Таблица сравнивает расход при разной ширине доски: чем шире доска, тем меньше штук потребуется, но тем сильнее она может вести при усушке. Столбчатая диаграмма наглядно показывает разницу. Для забора из штакетника ширину берут 80–120 мм, для обшивки — 100–150 мм, а для террасных конструкций — 140 мм и более.',
      'Зазор нужен для вентиляции и компенсации сезонных изменений размеров древесины. Для сплошной обшивки в шпунт зазор задают нулевым, а вместо номинальной ширины указывают рабочую. Не забудьте о крепёже и обработке: антисептике, масле или краске, а также о лагах или обрешётке, которые считаются отдельно.',
    ],
    faq: [
      { q: 'Сколько досок нужно на 10 метров забора?', a: 'При ширине доски 100 мм и зазоре 10 мм на 10 метров потребуется около 91 доски. Количество штук зависит от ширины и зазора: калькулятор считает расход под ваши размеры.' },
      { q: 'Какой зазор оставлять между досками?', a: 'Для забора — 5–15 мм для проветривания, для обшивки внахлёст — зазор не нужен, а для сплошной вагонки применяется шпунт. Мокрая доска усыхает, поэтому зазор при монтаже делают чуть меньше.' },
      { q: 'Как выбрать длину заготовки?', a: 'Лучше, чтобы высота поверхности делила длину заготовки без остатка: из шестиметровой доски выходит ровно три доски по 2 метра или две по 3. Так отходы минимальны, а стыков не будет.' },
    ],
  },
  'raschet-brusa': {
    formula: 'Венцов = высота стен / высота бруса; длина бруса = венцов × (периметр + внутренние стены) − площадь проёмов / высота бруса; объём = длина × сечение',
    article: [
      'Брус — популярный материал для домов, бань и дач. Чтобы не ошибиться с заказом, нужно заранее посчитать число венцов, общую длину и объём бруса в кубометрах с учётом оконных и дверных проёмов. Калькулятор делает расчёт по размерам дома и сечению бруса.',
      'Пример: дом 9 × 7 м, высота стен 2,7 м, брус 150 × 150 мм, длина 6 м, внутренние стены 12 м и проёмы общей площадью 14 м². Венцов получается 18, общая длина с запасом — около 748 погонных метров, а объём — 16,8 м³. Заготовок по 6 м потребуется 125, масса бруса камерной сушки — около 8,4 тонны.',
      'Проёмы уменьшают расход: площадь окон и дверей делят на высоту бруса и вычитают из общей длины. Запас 5–10 % закладывают на подрезку, углы и брак. На углах брус укладывают в «чашу» или «лапу», поэтому требуется дополнительная длина, а в брусе естественной влажности учитывают усадку 3–6 %.',
      'Вес зависит от влажности: брус камерной сушки легче — около 500 кг/м³, а естественной влажности — до 700 кг/м³. Учитывайте это при расчёте нагрузки на фундамент и при заказе транспорта. Сечение бруса выбирают по климату: для постоянного проживания в средней полосе обычно используют 150–200 мм, для дач и бань — 100–150 мм.',
    ],
    faq: [
      { q: 'Сколько бруса нужно на дом 6 на 6?', a: 'При сечении 150 × 150 мм и высоте стен 2,7 м потребуется около 11–12 м³ без учёта проёмов и внутренних стен. Точное количество зависит от размера проёмов, перегородок и запаса — калькулятор считает по вашим данным.' },
      { q: 'Нужно ли учитывать проёмы в брусе?', a: 'Да, проёмы уменьшают расход, но брус для них заказывают с запасом, так как заготовки приходится подрезать. Калькулятор вычитает длину бруса, соответствующую площади окон и дверей, и добавляет запас.' },
      { q: 'Чем отличается брус камерной сушки?', a: 'Он высушен до влажности 12–18 %, поэтому почти не даёт усадки и ведёт себя стабильнее, чем брус естественной влажности. Такой брус дороже, но дом можно использовать сразу после сборки.' },
    ],
  },
  'ploshchad-truby': {
    formula: 'Sнар = π × D × L; Sвнутр = π × d × L; Sсеч = π × d² / 4; масса 1 м = π/4 × (D² − d²) × ρ',
    article: [
      'Площадь поверхности трубы нужна при расчёте краски, антикоррозионной защиты и теплоизоляции, а площадь сечения — при расчёте пропускной способности и скорости потока. Калькулятор определяет сразу несколько величин по наружному диаметру, толщине стенки и длине трубы.',
      'Наружная поверхность равна произведению π, диаметра и длины. Пример: стальная труба 108 × 4 мм длиной 12 м имеет наружную поверхность 4,07 м² и внутреннюю 3,77 м². Внутренний диаметр равен 100 мм, площадь сечения потока — 78,5 см², а объём воды внутри — около 94 литров. Эти значения помогают оценить краску и ёмкость.',
      'Масса считается по площади сечения металла и плотности. Для стали плотность 7 850 кг/м³: масса одного метра трубы 108 × 4 составляет 10,26 кг, а всей трубы длиной 12 м — около 123 кг. Для меди, алюминия и других материалов плотность можно изменить в поле калькулятора. Схема показывает сечение: внешний и внутренний контуры.',
      'Для расчёта изоляции учитывайте толщину материала: наружный диаметр утеплителя больше диаметра трубы на две толщины. Для покраски добавляйте запас 10–15 % на потери и нахлёсты. Площадь внутренней поверхности важна для расчёта теплообмена и покрытия изнутри, например при гидроизоляции или нанесении защитных составов.',
    ],
    faq: [
      { q: 'Как найти площадь поверхности трубы?', a: 'Умножьте число π на наружный диаметр и длину трубы: диаметр и длину берите в одних единицах. Для трубы диаметром 108 мм и длиной 12 м получится около 4,07 м² наружной поверхности.' },
      { q: 'Как рассчитать объём воды в трубе?', a: 'Найдите площадь внутреннего сечения по внутреннему диаметру и умножьте на длину. Для трубы с внутренним диаметром 100 мм и длиной 12 м получится около 94 литров воды.' },
      { q: 'Как узнать вес стальной трубы?', a: 'Умножьте площадь сечения металла на длину и плотность стали 7 850 кг/м³. Для трубы 108 × 4 мм масса одного метра — 10,26 кг. Калькулятор считает вес автоматически по размерам.' },
    ],
  },
  'raschet-kovrolina': {
    formula: 'Полос = ⌈(поперечный размер + припуск) / ширина рулона⌉; длина полосы = размер вдоль + припуск (с учётом раппорта); покупка = полос × длина',
    article: [
      'Покупая ковролин, важно правильно выбрать ширину рулона и направление раскладки: от этого зависит, сколько материала уйдёт в отходы. Калькулятор перебирает стандартные ширины рулона 2, 3, 4 и 5 метров и два направления раскладки, а затем выбирает вариант с наименьшим расходом.',
      'Пример: комната 5,2 × 3,8 м с припуском 5 см со стороны. При рулоне шириной 4 м хватит одной полосы по 5,3 м (площадь покупки 21,2 м²), а при рулоне 2 м — двух полос по 5,3 м. Площадь комнаты 19,76 м², поэтому отходы составят менее 7 %. Всё это видно в таблице вариантов.',
      'Припуск по краям оставляют на подрезку у стен: обычно 3–5 см с каждой стороны. Для ковролина с рисунком добавляют раппорт — длину полосы округляют до целого числа повторов, чтобы узор совпал на стыках. Это увеличивает расход, особенно в комнатах с несколькими полосами.',
      'Старайтесь выбирать ширину рулона, при которой стыков не будет: такой ковролин выглядит аккуратнее и служит дольше. Если стыки неизбежны, их делают вдоль света из окна и в малозаметных местах, а ворс на всех полосах направляют одинаково. Перед укладкой материал раскатывают и выдерживают сутки.',
    ],
    faq: [
      { q: 'Какую ширину рулона ковролина выбрать?', a: 'Выбирайте ширину, при которой комната закрывается одной полосой: 4 или 5 метров для большинства комнат. Калькулятор перебирает варианты и показывает, при какой ширине отходов меньше.' },
      { q: 'Какой припуск оставлять на подрезку?', a: 'Обычно 3–5 см с каждой стороны. Лишнее обрезают после раскладки и приклеивания, поэтому припуск обязателен: без него материал не хватит на неровных стенах.' },
      { q: 'Что такое раппорт ковролина?', a: 'Раппорт — расстояние, через которое повторяется рисунок. При раскрое длину полос округляют до целого раппорта, чтобы рисунок на соседних полосах совпал. Для однотонного ковролина раппорт равен нулю.' },
    ],
  },
  'raschet-linoleuma': {
    formula: 'Полос = ⌈(поперечный размер + припуск) / ширина рулона⌉; длина полосы = размер вдоль + припуск (с учётом раппорта); покупка = полос × длина',
    article: [
      'Линолеум продают рулонами шириной от 1,5 до 4 метров, и для экономии нужно выбрать ширину, при которой комната закрывается без лишних швов и отходов. Калькулятор сравнивает стандартные ширины и два направления раскладки и находит самый экономичный вариант.',
      'Пример: кухня 4,5 × 3,2 м с припуском 5 см. При рулоне 3,5 м достаточно одной полосы длиной 4,6 м (площадь покупки 16,1 м²), отходы составляют около 10,6 %. При рулоне 2 м понадобятся две полосы, и расход вырастет. Таблица показывает все варианты, а диаграмма — расход при каждой ширине.',
      'При укладке нескольких полос стыки выполняют внахлёст, подрезают по линейке и сваривают или склеивают специальным составом. Для линолеума с рисунком добавляют раппорт, иначе узор не совпадёт на стыке. Перед укладкой линолеум выдерживают в комнате 1–2 суток, чтобы он расправился и принял комнатную температуру.',
      'Припуск 5 см по периметру нужен для подрезки по стенам и порогам. Основание должно быть ровным, сухим и обезжиренным. Для кухни и коридора выбирайте линолеум повышенного класса износостойкости, а толщину защитного слоя подбирайте по нагрузке: бытовые классы 21–23 подходят для комнат, 31–33 — для коридоров и кухонь.',
    ],
    faq: [
      { q: 'Какой ширины бывает линолеум?', a: 'Стандартные рулоны — 1,5; 2; 2,5; 3; 3,5 и 4 метра. Для комнат шириной до 4 метров удобно взять рулон нужной ширины и обойтись без шва, но его цена за метр обычно выше.' },
      { q: 'Сколько линолеума нужно на комнату 3 на 4?', a: 'При рулоне шириной 3 м и припуске по 5 см потребуется полоса длиной около 4,1 м — это примерно 12,3 м² материала. Точный раскрой калькулятор подберёт по размерам комнаты.' },
      { q: 'Нужен ли запас на раппорт?', a: 'Да, если рисунок повторяется: длину каждой полосы округляют до целого раппорта, чтобы узор на стыке совпал. Для однотонного линолеума раппорт равен нулю, и дополнительный запас не нужен.' },
    ],
  },
  'kalkulyator-samogonshchika': {
    formula: 'Спирт 100 % = сахар × 0,682 л/кг × эффективность; крепость браги = спирт / объём браги; тело = спирт × (100 % − головы − хвосты)',
    article: [
      'Калькулятор оценивает выход спирта из сахарной браги и помогает спланировать работу. Теоретически из килограмма сахарозы получается около 0,68 литра абсолютного (100 %) спирта, но реальный выход ниже: брожение редко идёт на 100 %, поэтому берут эффективность 85–95 %.',
      'Пример: 6 кг сахара и 24 литра воды дают около 27,7 литра браги крепостью 13,3 %. Количество абсолютного спирта — около 3,7 литра. При отборе голов 10 % и хвостов 15 % на тело остаётся примерно 2,76 литра 100 % спирта, то есть около 6,9 литра при разбавлении до 40 %.',
      'Крепость браги важна для дрожжей: большинство видов выдерживают 12–14 % спирта, а выше этого значения брожение останавливается. Если расчётная крепость превышает предел, добавьте воды. Диаграмма показывает деление дистиллята на фракции: головы, тело и хвосты, которые нужно собирать отдельно.',
      'Справочный расчёт не заменяет опыт и внимательность. Закон о производстве алкоголя различается по странам, продажа без лицензии запрещена. Головы содержат метанол и другие вредные примеси: их не используют в пищу. Работайте только с исправным оборудованием, в проветриваемом помещении и вдали от открытого огня.',
    ],
    faq: [
      { q: 'Сколько самогона получится из килограмма сахара?', a: 'Теоретически около 1,1 литра 40-процентного напитка из 0,68 литра абсолютного спирта, но на практике 0,9–1 литр с учётом потерь и отбора голов и хвостов.' },
      { q: 'Какая крепость браги нормальная?', a: 'Для большинства спиртовых дрожжей предел составляет 12–14 %. Если крепость выше, дрожжи гибнут, а брожение останавливается с остатком сахара. Для повышения выхода сахар добавляют порциями.' },
      { q: 'Что такое головы, тело и хвосты?', a: 'Это фракции дистиллята. Головы — первые порции с вредными примесями, тело — основной чистый продукт, хвосты — заключительная фракция с сивушными маслами. Головы и хвосты отбирают отдельно и в пищу не используют.' },
    ],
  },
  'razbavlenie-spirta-vodoj': {
    formula: 'Объём смеси = V₁ × C₁ / C₂; воды = (V − V₁) / (1 − k), где k — сжатие смеси (около 3,6 % при 40 %)',
    article: [
      'Разбавление спирта водой — частая задача: нужно получить напиток нужной крепости из более крепкого спирта. Количество чистого спирта при разбавлении не меняется, меняется объём. Поэтому итоговый объём равен исходному объёму, умноженному на отношение крепостей.',
      'Пример: 1 литр спирта 96 % нужно довести до 40 %. Итоговый объём составит 2,4 литра, значит, по простой формуле нужно добавить 1,4 литра воды. Но спирт и вода смешиваются с уменьшением объёма — это сжатие, около 3,6 % для крепости 40 %. С учётом него нужно долить около 1,45 литра воды, иначе крепость будет выше.',
      'График показывает, сколько воды требуется при разных значениях нужной крепости: чем ниже крепость, тем больше воды. Красная точка отмечает ваш расчёт. Для точной крепости проверяйте результат спиртомером при температуре 20 °C, а при необходимости добавляйте воду небольшими порциями.',
      'Используйте чистую воду, при необходимости мягкую или бутилированную: жёсткая вода может дать муть. Смешивайте в стеклянной посуде, добавляя воду к спирту, и перемешивайте. Справочный расчёт не заменяет измерения. Законы о производстве и обороте алкоголя различаются, соблюдайте их и не продавайте самодельную продукцию.',
    ],
    faq: [
      { q: 'Сколько воды добавить к спирту 96 % для получения 40 %?', a: 'На каждый литр спирта нужно около 1,4–1,45 литра воды. Простая формула даёт 1,4 литра, а с учётом сжатия смеси — около 1,45 литра. Точную крепость проверяют спиртомером.' },
      { q: 'Почему объём смеси меньше суммы объёмов?', a: 'Молекулы воды и спирта располагаются плотнее, чем в чистых жидкостях, поэтому объём уменьшается до 3,7 %. Эффект максимален при крепости около 45–50 %.' },
      { q: 'Как измерить крепость после разбавления?', a: 'Используйте спиртомер и жидкость температурой 20 °C. При другой температуре введите поправку по таблице или воспользуйтесь калькулятором коррекции показаний, чтобы получить истинную крепость.' },
    ],
  },
  'raschet-brazhki': {
    formula: 'Объём браги = вода + сахар × 0,62 л/кг; крепость = сахар × 0,682 × эффективность / объём браги',
    article: [
      'Брага — сброженный сахарный раствор, который служит сырьём для перегонки. Её качество зависит от пропорций воды, сахара и дрожжей. Калькулятор подсказывает количество воды и дрожжей на нужное количество сахара и оценивает крепость браги.',
      'Пример: 5 кг сахара и 4 литра воды на килограмм дают 23,1 литра браги, а потенциальная крепость составит 13,3 %. Дрожжей понадобится около 20 г сухих или 80 г прессованных. Эти пропорции считаются классическими: меньше воды — выше крепость, но дрожжи могут не справиться с высокой концентрацией сахара.',
      'График показывает связь между количеством воды на килограмм сахара и крепостью: при 3 л/кг крепость выше 16 %, при 4 л/кг около 13 %, при 5 л/кг около 11 %. Красная линия — предел крепости дрожжей: если расчётная крепость выше, брожение остановится, поэтому воды нужно больше или сахар добавляют порциями.',
      'Для хорошего брожения нужна температура 24–32 °C, отсутствие сквозняков и гидрозатвор, пропускающий углекислый газ. Обычно брожение длится 5–10 суток. Справочный расчёт не заменяет рекомендации производителя дрожжей. Законы об алкоголе различаются, а работа с перегонкой требует аккуратности и соблюдения мер безопасности.',
    ],
    faq: [
      { q: 'Сколько воды нужно на килограмм сахара для браги?', a: 'Обычно 3,5–4 литра воды на килограмм сахара: при таком соотношении крепость браги составляет 12–14 %, что подходит большинству дрожжей. Больше воды — слабее брага, меньше — выше риск остановки брожения.' },
      { q: 'Сколько дрожжей нужно на 5 кг сахара?', a: 'Сухих дрожжей обычно 2–5 г на килограмм сахара, то есть около 20 г на 5 кг. Прессованных дрожжей берут в три-четыре раза больше. Точную дозировку указывает производитель.' },
      { q: 'Почему брага перестаёт бродить?', a: 'Причины: слишком высокая концентрация спирта или сахара, низкая или слишком высокая температура, мало дрожжей или плохое питание дрожжей. Помогают разбавление водой, правильная температура и добавление питательных веществ.' },
    ],
  },
  'korrekciya-areometra': {
    formula: 'Истинная крепость ≈ показание − поправка на 1 °C × (температура − 20 °C)',
    article: [
      'Спиртомеры и ареометры для спирта градуируют при температуре 20 °C. Если жидкость теплее или холоднее, плотность меняется, и прибор показывает неверную крепость. Чтобы получить истинное значение, показания приводят к 20 °C, вводя поправку на температуру.',
      'При повышении температуры спирт расширяется, плотность падает, прибор погружается глубже и показывает завышенную крепость. Пример: показание 45 % при 28 °C соответствует истинной крепости около 42 %: поправка составляет около 0,38 % на каждый градус выше 20 °C. При температуре ниже 20 °C показания, наоборот, занижены.',
      'Величина поправки зависит от крепости: для слабых растворов она меньше, для крепости 50–70 % достигает 0,4 % на градус. Калькулятор подбирает коэффициент по крепости и строит график зависимости. Расчёт приблизительный: для точных измерений остужайте пробу до 20 °C и используйте официальные таблицы.',
      'Для измерений используйте высокий цилиндр, не касайтесь прибором стенок и считывайте значение по нижнему мениску на уровне глаз. Не измеряйте горячий дистиллят сразу после перегонки: ошибка может составить 5–10 %. Спиртомер измеряет только смеси спирта с водой, а сахар и примеси искажают результат.',
    ],
    faq: [
      { q: 'Почему показания спиртомера зависят от температуры?', a: 'Плотность жидкости меняется с температурой, а спиртомер измеряет именно плотность. Прибор градуируют при 20 °C, поэтому при другой температуре нужна поправка, иначе крепость будет определена неверно.' },
      { q: 'Какая температура нужна для измерения?', a: 'Лучше всего измерять при 20 °C: тогда показания спиртомера равны истинной крепости. Если температура другая, введите её в калькулятор и получите скорректированное значение.' },
      { q: 'Можно ли измерять спиртомером брагу?', a: 'Нет, спиртомер подходит только для чистых смесей спирта и воды. В браге есть сахар, дрожжи и другие вещества, которые меняют плотность. Крепость браги измеряют после перегонки или специальными методами.' },
    ],
  },
  'otbor-golov': {
    formula: 'Головы (в пересчёте на 100 %) = объём × крепость × доля голов; объём голов = головы 100 % / крепость голов',
    article: [
      'Головы — первая фракция при перегонке, в которой накапливаются самые летучие вещества: ацетон, сложные эфиры, альдегиды и метанол. Эти примеси вредны для здоровья и ухудшают запах напитка, поэтому головы отбирают отдельно и в пищу не употребляют. Главный вопрос — сколько их отобрать.',
      'Количество голов принято считать от объёма абсолютного спирта в сырце. Типичное значение — 5–15 %, чаще 10 %. Пример: 8 литров сырца крепостью 40 % содержат 3,2 литра абсолютного спирта. При доле голов 10 % их объём в пересчёте на 100 % составит 320 мл, а при крепости около 90 % — примерно 356 мл жидкости.',
      'Расчёт нужно воспринимать как нижнюю границу. Если сырец получен из плохо сброженной браги или перегонялся быстро, голов бывает больше. Опытные специалисты отбирают голов с запасом и ориентируются не только на цифры, но и на запах и скорость отбора. Лучше потерять часть хорошего продукта, чем оставить вредные примеси.',
      'Метанол особенно опасен: он токсичен даже в малых количествах. Не пробуйте головы и не используйте их как напиток. Их можно применять технически, например как растворитель, соблюдая меры безопасности. Закон о производстве алкоголя различается по странам, а продажа без лицензии запрещена.',
    ],
    faq: [
      { q: 'Сколько голов нужно отбирать при перегонке?', a: 'Обычно 5–15 % от объёма абсолютного спирта в сырце, чаще 10 %. Для сырца низкого качества и быстрой перегонки доля голов должна быть больше, поэтому лучше отобрать с запасом.' },
      { q: 'Что такое абсолютный спирт?', a: 'Это чистый этанол крепостью 100 %. Его количество находят умножением объёма жидкости на крепость: 8 литров сырца 40 % содержат 3,2 литра абсолютного спирта.' },
      { q: 'Чем опасны головы?', a: 'В них накапливаются метанол, ацетон, альдегиды и эфиры. Метанол токсичен, а остальные примеси ухудшают вкус и вызывают сильное похмелье. Поэтому головы не пьют и отбирают отдельно.' },
    ],
  },
  'kalkulyator-glyukozy-i-sahara-dlya-brazhki': {
    formula: 'Спирт 100 % (л) = масса × выход этанола на 1 кг сырья × эффективность; сахароза: 0,682 л/кг, глюкоза и фруктоза: 0,648 л/кг',
    article: [
      'Разные сахара превращаются в этанол в разных пропорциях. Из молекулы глюкозы получаются две молекулы этанола и две молекулы углекислого газа, а из сахарозы — четыре этанола, потому что она предварительно расщепляется на глюкозу и фруктозу. Поэтому выход спирта из килограмма разных видов сырья отличается.',
      'Теоретический выход этанола из килограмма сахарозы — около 0,682 литра 100 % спирта, а из глюкозы и фруктозы — 0,648 литра. Декстроза в виде моногидрата содержит воду и даёт 0,589 литра, а мёд с долей сахаров около 80 % — 0,518 литра. Пример: из 3 кг глюкозы при эффективности 90 % получается около 1,75 литра абсолютного спирта.',
      'Эквивалент в обычном сахаре показывает, сколько килограммов сахара даёт то же количество спирта. Для глюкозы 3 кг соответствуют 2,85 кг сахарозы. Эта разница важна при замене сырья: если брага рассчитана на сахар, а вы хотите использовать глюкозу или мёд, количество нужно скорректировать.',
      'Столбчатая диаграмма сравнивает выход на килограмм для разных видов сырья. Реальный выход ниже теоретического из-за расхода сахара на рост дрожжей и побочные продукты: используют эффективность 85–95 %. Справочный расчёт не заменяет опыт, а законы об алкоголе различаются, поэтому соблюдайте требования вашей страны.',
    ],
    faq: [
      { q: 'Сколько спирта получается из килограмма глюкозы?', a: 'Теоретически около 0,648 литра 100 % спирта, а на практике с учётом эффективности 85–95 % — 0,55–0,62 литра. Для сахарозы выход выше — около 0,68 литра теоретически.' },
      { q: 'Почему из сахара спирта получается больше?', a: 'Сахароза при расщеплении добавляет молекулу воды, поэтому из той же массы получается больше сбраживаемого сахара. Из 342 г сахарозы выходит 184 г этанола, а из 342 г глюкозы — 175 г.' },
      { q: 'Сколько сахара заменит килограмм мёда?', a: 'Мёд содержит около 80 % сахаров, поэтому по выходу спирта килограмм мёда соответствует примерно 0,76 кг сахара. Точное значение зависит от сорта и влажности мёда.' },
    ],
  },
  'smeshivanie-spirtov': {
    formula: 'Крепость смеси = (V₁ × C₁ + V₂ × C₂) / (V₁ + V₂); для цели T: V₁ = V × (T − C₂) / (C₁ − C₂)',
    article: [
      'Смешивание спиртов разной крепости — типичная задача при купаже напитков и доведении продукта до нужной крепости. Крепость смеси равна средневзвешенной по объёму: количество чистого спирта делят на общий объём. Калькулятор решает задачу в обе стороны.',
      'Пример прямой задачи: 2 литра спирта 90 % смешали с 3 литрами 40 %. Чистого спирта получилось 3 литра, объём 5 литров, значит крепость смеси 60 %. Это можно проверить без калькулятора: (2 × 90 + 3 × 40) / 5 = 60. На графике видно, что крепость меняется линейно по мере добавления одного спирта к другому.',
      'Обратная задача решается правилом креста, или квадратом Пирсона: чтобы получить 60 % из 90 % и 40 %, части смешивают в отношении 20 к 30, то есть 2 : 3. Калькулятор находит объёмы обоих спиртов для нужного общего объёма. Целевая крепость должна лежать между крепостями исходных растворов.',
      'Расчёт не учитывает сжатие смеси: реальный объём на 1–3 % меньше суммы, а крепость чуть выше. Проверяйте результат спиртомером при 20 °C. Справочный расчёт, а законы об алкоголе различаются по странам, поэтому не продавайте самодельную продукцию и не нарушайте местные правила.',
    ],
    faq: [
      { q: 'Как смешать два спирта разной крепости?', a: 'Сложите объёмы чистого спирта в каждой части и разделите на общий объём. Для спиртов 90 % и 40 % в пропорции 2 : 3 получится 60 %. Калькулятор считает это автоматически.' },
      { q: 'Что такое правило креста?', a: 'Это способ найти пропорцию смешения по разностям крепостей: части первого раствора равны разности целевой и меньшей крепости, второго — разности большей и целевой. Метод называют квадратом Пирсона.' },
      { q: 'Почему реальная крепость чуть выше расчётной?', a: 'При смешивании спирта и воды объём уменьшается из-за сжатия, а количество спирта остаётся тем же. Поэтому крепость, измеренная спиртомером, получается выше расчётной на десятые доли процента.' },
    ],
  },
  'drobnaya-peregonka-sirca': {
    formula: 'Спирт 100 % = объём × крепость; головы, тело и хвосты — доли спирта; объём фракции = спирт фракции / её крепость',
    article: [
      'Дробная перегонка — второй этап очистки спирта-сырца, при котором дистиллят делят на фракции: головы, тело (сердце) и хвосты. Головы содержат летучие примеси, тело — основной чистый продукт, хвосты — сивушные масла и вещества с высокой температурой кипения. Правильное разделение определяет качество результата.',
      'Калькулятор рассчитывает фракции от общего количества абсолютного спирта. Пример: 10 литров сырца крепостью 40 % содержат 4 литра абсолютного спирта. При отборе голов 10 % и хвостов 12 % на тело приходится около 3,12 литра. При средней крепости тела 85 % это 3,67 литра жидкости, головы составят около 444 мл, а хвосты — около 1,07 литра.',
      'Для питьевого использования тело разбавляют водой до нужной крепости. Калькулятор подсказывает, сколько воды требуется для разбавления до 40 %: около 4,28 литра с учётом сжатия смеси. Диаграмма показывает соотношение фракций. Хвосты часто возвращают в следующую перегонку, а головы утилизируют или используют технически.',
      'Границы между фракциями определяют по запаху, температуре в кубе и скорости отбора, а не только по расчёту. Главная задача — не допустить попадания голов и хвостов в тело. Справочный расчёт не заменяет опыт. Законы о производстве алкоголя различаются, а работа с перегонкой требует соблюдения мер безопасности и аккуратности.',
    ],
    faq: [
      { q: 'Как делятся фракции при перегонке?', a: 'Первые 5–15 % спирта — головы, основная часть до 70–80 % — тело, остаток — хвосты. Границы подбирают по запаху, температуре и скорости отбора. Калькулятор показывает ориентировочные объёмы.' },
      { q: 'Что делать с хвостами?', a: 'Хвосты содержат ценный спирт, но и сивушные масла. Их часто собирают отдельно и добавляют в следующую перегонку, где они снова разделяются. Прямо в пищу хвосты не используют.' },
      { q: 'Зачем разбавлять тело водой?', a: 'Крепкое тело (80–90 %) разбавляют водой до 40 % для питья и мягкости вкуса. Разбавление нужно делать с учётом сжатия смеси и проверять крепость спиртомером при 20 °C.' },
    ],
  },
};

const EXTRA: Record<string, string> = {
  'kalkulyator-fundamenta-plity': 'Перед заливкой убедитесь, что грунт под плитой спланирован и уплотнён, а арматура приподнята на пластиковых фиксаторах. Не используйте бетон хуже проектной марки и обязательно уплотняйте его вибратором, чтобы не осталось пустот.',
  'kalkulyator-peska': 'Результат можно скопировать кнопкой под калькулятором и отправить поставщику. Заказывая песок, уточните, какой он влажности и фракции, и попросите накладную с весом: так можно проверить расчёт по тоннам.',
  'raschet-doski': 'Результат копируется кнопкой под калькулятором. Для забора не забудьте посчитать столбы, лаги и крепёж: расстояние между столбами обычно 2–2,5 м, а лаг ставят в два-три ряда по высоте.',
  'raschet-brusa': 'Результат копируется кнопкой под калькулятором. Для дома добавьте расчёт стропил, перекрытий и кровли отдельно: общий расход древесины зависит и от этих элементов, а не только от стен.',
  'ploshchad-truby': 'Для труб большого диаметра и неровных поверхностей закладывайте запас краски и изоляции 15–20 %. При расчёте изоляции учитывайте её толщину: наружный диаметр утеплителя на две толщины больше диаметра трубы.',
  'raschet-kovrolina': 'Результат копируется кнопкой под калькулятором. Для комнаты неправильной формы измерьте самые длинные размеры и закладывайте запас на выступы, ниши и косые стены: калькулятор считает прямоугольник.',
  'raschet-linoleuma': 'Для комнат сложной формы измерьте максимальные длину и ширину и добавьте запас на ниши. Результат копируется кнопкой под калькулятором, а ссылка «Поделиться» сохраняет введённые значения.',
  'kalkulyator-samogonshchika': 'Результат копируется кнопкой под калькулятором. Работайте только с исправным оборудованием, не оставляйте его без присмотра и не используйте открытый огонь: пары спирта легко воспламеняются.',
  'razbavlenie-spirta-vodoj': 'Результат копируется кнопкой под калькулятором. Добавляйте воду к спирту, а не наоборот, мешайте и давайте смеси отстояться: после этого объём и крепость стабилизируются, и измерение будет точнее.',
  'raschet-brazhki': 'Результат копируется кнопкой под калькулятором. Для дрожжей полезны подкормки с азотом и фосфором, а для чистого вкуса — мытая вода без хлора и не слишком высокая температура брожения.',
  'korrekciya-areometra': 'Результат копируется кнопкой под калькулятором. Для измерения набирайте пробу в узкий высокий цилиндр, дождитесь, пока спиртомер перестанет качаться, и считывайте значение на уровне глаз.',
  'otbor-golov': 'Результат копируется кнопкой под калькулятором. Для отбора используйте отдельную чистую ёмкость и маркируйте её: головы нельзя путать с продуктом, а хранить их нужно вдали от детей и пищи.',
  'kalkulyator-glyukozy-i-sahara-dlya-brazhki': 'Результат копируется кнопкой под калькулятором. Для мёда и фруктовых смесей фактическое содержание сахара можно уточнить рефрактометром: введите массу сахаров, а не общую массу сырья.',
  'smeshivanie-spirtov': 'Результат копируется кнопкой под калькулятором. Для точности смешивайте жидкости при температуре около 20 °C и измеряйте объёмы мерной посудой, а крепость проверяйте после смешивания.',
  'drobnaya-peregonka-sirca': 'Результат копируется кнопкой под калькулятором. Ведите журнал перегонки: записывайте объёмы, крепости и температуру, чтобы улучшать расчёт под своё оборудование и сырьё.',
};

export const MORE14_ALL: Calc[] = ALL14.map(finishWith(TEXT, EXTRA));
