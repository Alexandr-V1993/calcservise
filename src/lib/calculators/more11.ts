import type { Calc, ComputeOut } from '../types';
import { evalExpr } from '../calc-utils';
import { fmt, fmtSig, money, num, pct, plural } from '../format';

/* ---------- хелперы ---------- */
type Item = { label: string; value: string; big?: boolean };
type Pt = [number, number];
const pos = (...x: number[]) => x.every((n) => Number.isFinite(n) && n > 0);
const nn = (...x: number[]) => x.every((n) => Number.isFinite(n) && n >= 0);
const e = (error: string): ComputeOut => ({ error });
const NOTE26 = 'Параметры на 2026 год, проверяйте актуальность.';
const hms = (sec: number): string => {
  const t = Math.round(sec), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
const ms = (sec: number): string => { const t = Math.round(sec); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
/** не больше max точек: берём каждую k-ю */
const thin = (pts: Pt[], max = 80): Pt[] => { const k = Math.ceil(pts.length / max); return k <= 1 ? pts : pts.filter((_, i) => i % k === 0 || i === pts.length - 1); };

/* ================= ФИНАНСЫ ================= */
const FIN_B: Calc[] = [
  {
    slug: 'byudzhet-50-30-20',
    title: 'Бюджет 50/30/20',
    h1: 'Калькулятор бюджета по правилу 50/30/20',
    description: 'Разделите доход по правилу 50/30/20: обязательные траты, желания и накопления. Сравните с фактическими расходами и увидите рост сбережений на 10 лет.',
    about: 'Правило 50/30/20 делит ежемесячный доход на три части: 50 % — обязательные расходы, 30 % — желания, 20 % — накопления. Введите доход и фактические траты, чтобы увидеть разницу.',
    category: 'finance', icon: 'PiggyBank', popular: true,
    keywords: ['правило 50 30 20', 'калькулятор бюджета', 'как распределить зарплату', 'семейный бюджет калькулятор', 'сколько откладывать с зарплаты', 'бюджет по процентам', 'планирование бюджета онлайн', 'распределение доходов 50/30/20'],
    fields: [
      { id: 'inc', label: 'Доход в месяц (на руки)', type: 'number', default: '90000', suffix: '₽', slider: { min: 15000, max: 500000, step: 5000 } },
      { id: 'pn', label: 'Обязательные расходы', type: 'number', default: '50', suffix: '%', hint: 'Жильё, еда, транспорт, кредиты' },
      { id: 'pw', label: 'Желания', type: 'number', default: '30', suffix: '%', hint: 'Кафе, хобби, подписки, отдых' },
      { id: 'ps', label: 'Накопления', type: 'number', default: '20', suffix: '%' },
      { id: 'an', label: 'Фактически: обязательное', type: 'number', default: '52000', suffix: '₽' },
      { id: 'aw', label: 'Фактически: желания', type: 'number', default: '30000', suffix: '₽' },
      { id: 'as', label: 'Фактически: накопления', type: 'number', default: '8000', suffix: '₽' },
      { id: 'rate', label: 'Доходность накоплений', type: 'number', default: '10', suffix: '% годовых' },
    ],
    compute: (v) => {
      const inc = num(v.inc), pn = num(v.pn), pw = num(v.pw), ps = num(v.ps), an = num(v.an) || 0, aw = num(v.aw) || 0, as = num(v.as) || 0, rate = num(v.rate) || 0;
      if (!pos(inc) || !nn(pn, pw, ps, an, aw, as, rate)) return e('Укажите доход и неотрицательные проценты и суммы');
      if (Math.abs(pn + pw + ps - 100) > 0.01) return e(`Проценты должны давать 100 %, сейчас ${fmt(pn + pw + ps, 1)} %`);
      const r = [inc * pn / 100, inc * pw / 100, inc * ps / 100], a = [an, aw, as], i = rate / 1200;
      const fv = (s: number, k: number) => (i === 0 ? s * k : s * (Math.pow(1 + i, k) - 1) / i);
      const years = Array.from({ length: 11 }, (_, y) => y);
      const series = [{ name: 'По правилу', points: years.map((y): Pt => [y, fv(r[2], y * 12)]) }];
      if (as > 0) series.push({ name: 'Как сейчас', points: years.map((y): Pt => [y, fv(as, y * 12)]) });
      const sumA = an + aw + as, left = inc - sumA;
      const items: Item[] = [
        { label: 'Откладывать в месяц', value: money(r[2]), big: true },
        { label: 'Обязательные расходы', value: money(r[0]) },
        { label: 'Желания', value: money(r[1]) },
        { label: `Накопления за 10 лет (${fmt(rate, 1)} % годовых)`, value: money(fv(r[2], 120)) },
      ];
      if (sumA > 0) items.push({ label: 'Фактически откладываете', value: `${pct((as / inc) * 100, 1)} дохода` });
      if (left > 0) items.push({ label: 'Не распределено', value: money(left) });
      if (left < 0) items.push({ label: 'Расходы превышают доход на', value: money(-left) });
      return {
        items,
        chart: [{ label: 'Обязательное', value: r[0] }, { label: 'Желания', value: r[1] }, { label: 'Накопления', value: r[2] }],
        plot: { title: 'Рост накоплений', xLabel: 'лет', yLabel: '₽', series },
        table: { title: 'План и факт', columns: ['Категория', 'По правилу, ₽', 'Факт, ₽', 'Разница, ₽'], rows: ['Обязательные', 'Желания', 'Накопления'].map((n, k) => [n, fmt(r[k], 0), fmt(a[k], 0), fmt(a[k] - r[k], 0)]) },
        note: 'Это ориентир, а не закон: при высоких расходах на жильё доли можно сдвигать, например, 60/20/20.',
      };
    },
  },
  {
    slug: 'indeksaciya-zarplaty-i-inflyaciya',
    title: 'Зарплата и инфляция',
    h1: 'Индексация зарплаты и инфляция: реальный доход',
    description: 'Проверьте, обгоняет ли рост зарплаты инфляцию: номинальный и реальный доход по годам, покупательная способность и нужное повышение. График на много лет.',
    about: 'Введите зарплату, ежегодное повышение и инфляцию. Калькулятор покажет, сколько вы будете получать в будущем и сколько это стоит в сегодняшних деньгах.',
    category: 'finance', icon: 'TrendingUp',
    keywords: ['индексация зарплаты', 'инфляция и зарплата калькулятор', 'реальная зарплата с учётом инфляции', 'покупательная способность зарплаты', 'на сколько повысить зарплату', 'обесценивание зарплаты', 'рост зарплаты и инфляция', 'зарплата в будущих деньгах'],
    fields: [
      { id: 's', label: 'Зарплата сейчас', type: 'number', default: '100000', suffix: '₽/мес' },
      { id: 'g', label: 'Повышение зарплаты в год', type: 'number', default: '6', suffix: '%', slider: { min: 0, max: 30, step: 0.5 } },
      { id: 'inf', label: 'Инфляция в год', type: 'number', default: '8', suffix: '%', slider: { min: 0, max: 30, step: 0.5 } },
      { id: 'y', label: 'Горизонт', type: 'number', default: '10', suffix: 'лет', slider: { min: 1, max: 30, step: 1 } },
    ],
    compute: (v) => {
      const s = num(v.s), g = num(v.g), inf = num(v.inf), y = Math.round(num(v.y));
      if (!pos(s, y) || !Number.isFinite(g) || !Number.isFinite(inf) || g < -50 || inf < -50 || y > 50) return e('Укажите зарплату, проценты и срок до 50 лет');
      const nom = (k: number) => s * Math.pow(1 + g / 100, k), real = (k: number) => nom(k) / Math.pow(1 + inf / 100, k);
      const ks = Array.from({ length: y + 1 }, (_, k) => k), need = ((1 + inf / 100) - 1) * 100;
      const rows = ks.filter((k) => k > 0).map((k) => [String(k), fmt(nom(k), 0), fmt(real(k), 0), pct((real(k) / s - 1) * 100, 1)]);
      return {
        items: [
          { label: `Зарплата через ${y} ${plural(y, ['год', 'года', 'лет'])}`, value: money(nom(y)), big: true },
          { label: 'В сегодняшних деньгах', value: money(real(y)) },
          { label: 'Изменение покупательной способности', value: pct((real(y) / s - 1) * 100, 1) },
          { label: 'Повышение, чтобы не терять в доходе', value: pct(need, 1) + ' в год' },
        ],
        plot: { title: 'Зарплата по годам', xLabel: 'лет', yLabel: '₽', series: [{ name: 'Номинальная', points: ks.map((k): Pt => [k, nom(k)]) }, { name: 'Реальная (в сегодняшних ценах)', points: ks.map((k): Pt => [k, real(k)]) }] },
        table: { title: 'По годам', columns: ['Год', 'Номинальная, ₽', 'Реальная, ₽', 'Изменение'], rows },
        note: real(y) < s ? 'Зарплата растёт медленнее цен: реальный доход снижается.' : 'Зарплата растёт быстрее цен: реальный доход увеличивается.',
      };
    },
  },
  {
    slug: 'pogashenie-dolgov-lavina-snezhnyj-com',
    title: 'Лавина или снежный ком',
    h1: 'Погашение долгов: метод лавины и снежного кома',
    description: 'Сравните два способа выплаты нескольких кредитов: лавина (сначала дорогие) и снежный ком (сначала маленькие). Срок, переплата и график остатка долга.',
    about: 'Введите три долга и месячный бюджет на выплаты. Калькулятор смоделирует погашение двумя методами и покажет, какой быстрее и дешевле.',
    category: 'finance', icon: 'TrendingDown',
    keywords: ['метод лавины', 'метод снежного кома', 'как быстрее погасить кредиты', 'калькулятор погашения долгов', 'погашение нескольких кредитов', 'лавина или снежный ком', 'выйти из долгов', 'порядок погашения кредитов'],
    fields: [
      { id: 'b1', label: 'Долг 1: остаток', type: 'number', default: '150000', suffix: '₽' }, { id: 'r1', label: 'Долг 1: ставка', type: 'number', default: '22', suffix: '%' }, { id: 'm1', label: 'Долг 1: мин. платёж', type: 'number', default: '6000', suffix: '₽' },
      { id: 'b2', label: 'Долг 2: остаток', type: 'number', default: '60000', suffix: '₽' }, { id: 'r2', label: 'Долг 2: ставка', type: 'number', default: '12', suffix: '%' }, { id: 'm2', label: 'Долг 2: мин. платёж', type: 'number', default: '3000', suffix: '₽' },
      { id: 'b3', label: 'Долг 3: остаток', type: 'number', default: '300000', suffix: '₽' }, { id: 'r3', label: 'Долг 3: ставка', type: 'number', default: '28', suffix: '%' }, { id: 'm3', label: 'Долг 3: мин. платёж', type: 'number', default: '9000', suffix: '₽' },
      { id: 'bud', label: 'Всего на долги в месяц', type: 'number', default: '25000', suffix: '₽', hint: 'Не меньше суммы минимальных платежей' },
      { id: 'mode', label: 'Метод для расчёта', type: 'select', default: 'ava', options: [{ value: 'ava', label: 'Лавина' }, { value: 'sno', label: 'Снежный ком' }] },
    ],
    compute: (v) => {
      type D = { bal: number; rate: number; min: number };
      const ds: D[] = [1, 2, 3].map((k) => ({ bal: num(v['b' + k]) || 0, rate: num(v['r' + k]) || 0, min: num(v['m' + k]) || 0 })).filter((d) => d.bal > 0);
      const bud = num(v.bud);
      if (!ds.length) return e('Укажите остаток хотя бы одного долга');
      if (ds.some((d) => d.rate < 0 || d.min <= 0) || !pos(bud)) return e('Укажите ставки, минимальные платежи и бюджет');
      const mins = ds.reduce((a, d) => a + d.min, 0);
      if (bud < mins) return e(`Бюджет меньше суммы минимальных платежей (${fmt(mins, 0)} ₽)`);
      const sim = (method: 'ava' | 'sno') => {
        const d = ds.map((x) => ({ ...x }));
        let months = 0, interest = 0;
        const hist: Pt[] = [[0, d.reduce((a, x) => a + x.bal, 0)]];
        while (d.some((x) => x.bal > 0.005) && months < 600) {
          months++;
          for (const x of d) if (x.bal > 0) { const i = (x.bal * x.rate) / 1200; x.bal += i; interest += i; }
          let avail = bud;
          for (const x of d) if (x.bal > 0) { const p = Math.min(x.min, x.bal); x.bal -= p; avail -= p; }
          const order = d.filter((x) => x.bal > 0.005).sort(method === 'ava' ? (a, b) => b.rate - a.rate : (a, b) => a.bal - b.bal);
          for (const x of order) { if (avail <= 0) break; const p = Math.min(avail, x.bal); x.bal -= p; avail -= p; }
          hist.push([months, d.reduce((a, x) => a + Math.max(0, x.bal), 0)]);
        }
        return { months, interest, hist, done: !d.some((x) => x.bal > 0.005) };
      };
      const A = sim('ava'), S = sim('sno');
      if (!A.done || !S.done) return e('При таком бюджете долги не гасятся за 50 лет: увеличьте платёж');
      const main = v.mode === 'sno' ? S : A, other = v.mode === 'sno' ? A : S, nm = v.mode === 'sno' ? 'Снежный ком' : 'Лавина', on = v.mode === 'sno' ? 'Лавина' : 'Снежный ком';
      return {
        items: [
          { label: `${nm}: свобода от долгов через`, value: `${main.months} ${plural(main.months, ['месяц', 'месяца', 'месяцев'])}`, big: true },
          { label: `${nm}: переплата процентов`, value: money(main.interest) },
          { label: `${on}: срок`, value: `${other.months} ${plural(other.months, ['месяц', 'месяца', 'месяцев'])}` },
          { label: `${on}: переплата процентов`, value: money(other.interest) },
          { label: 'Разница в процентах (лавина выгоднее на)', value: money(S.interest - A.interest) },
        ],
        plot: { title: 'Остаток долга', xLabel: 'месяцев', yLabel: '₽', series: [{ name: 'Лавина', points: thin(A.hist) }, { name: 'Снежный ком', points: thin(S.hist) }] },
        note: 'Лавина почти всегда дешевле по процентам, а снежный ком даёт быстрые победы: маленькие долги закрываются первыми.',
      };
    },
  },
  {
    slug: 'pribyl-ot-sdelki-s-akciyami',
    title: 'Прибыль от сделки с акциями',
    h1: 'Калькулятор прибыли от сделки с акциями',
    description: 'Рассчитайте результат сделки с акциями: прибыль, комиссии брокера, налог 13% или 15% и точку безубыточности. График прибыли при разных ценах продажи.',
    about: 'Введите цену покупки и продажи, количество акций и комиссию брокера. Калькулятор посчитает прибыль до и после налога и цену, с которой сделка выходит в ноль.',
    category: 'finance', icon: 'LineChart',
    keywords: ['прибыль от продажи акций', 'калькулятор сделки с акциями', 'точка безубыточности акций', 'налог с продажи акций', 'комиссия брокера расчёт', 'доход от трейдинга калькулятор', 'прибыль по акциям после налога', 'сколько заработал на акциях'],
    fields: [
      { id: 'buy', label: 'Цена покупки', type: 'number', default: '250', suffix: '₽' },
      { id: 'sell', label: 'Цена продажи', type: 'number', default: '295', suffix: '₽' },
      { id: 'q', label: 'Количество акций', type: 'number', default: '400', suffix: 'шт.' },
      { id: 'fee', label: 'Комиссия брокера (за сделку)', type: 'number', default: '0.05', suffix: '%', hint: 'Берётся при покупке и при продаже' },
      { id: 'tax', label: 'Налог на прибыль', type: 'select', default: '13', options: [{ value: '13', label: '13 %' }, { value: '15', label: '15 %' }, { value: '0', label: 'Без налога' }] },
    ],
    compute: (v) => {
      const b = num(v.buy), s = num(v.sell), q = num(v.q), f = (num(v.fee) || 0) / 100, t = num(v.tax) / 100;
      if (!pos(b, s, q) || !(f >= 0 && f < 0.5) || !(t >= 0 && t < 1)) return e('Укажите цены, количество и комиссию');
      const net = (p: number) => { const prof = p * q * (1 - f) - b * q * (1 + f); return prof - Math.max(0, prof) * t; };
      const cost = b * q * (1 + f), rev = s * q * (1 - f), prof = rev - cost, tax = Math.max(0, prof) * t, be = (b * (1 + f)) / (1 - f);
      const pts: Pt[] = Array.from({ length: 21 }, (_, i) => { const p = b * (0.7 + i * 0.03); return [p, net(p)]; });
      return {
        items: [
          { label: 'Результат после налога', value: money(prof - tax), big: true },
          { label: 'Прибыль до налога', value: money(prof) },
          { label: 'Налог', value: money(tax) },
          { label: 'Комиссии за две сделки', value: money(b * q * f + s * q * f) },
          { label: 'Доходность после налога', value: pct(((prof - tax) / cost) * 100, 2) },
          { label: 'Цена продажи в ноль (с комиссиями)', value: money(be) },
        ],
        plot: { title: 'Результат после налога при разной цене продажи', xLabel: 'цена продажи, ₽', yLabel: '₽', series: [{ name: 'Результат', points: pts }], marks: [{ x: s, y: net(s), label: 'ваша сделка' }] },
        note: 'Упрощённый расчёт: убытки прошлых лет и льгота на долгосрочное владение не учитываются.',
      };
    },
  },
];

/* ================= НАЛОГИ ================= */
const TAX_B: Calc[] = [
  {
    slug: 'standartnyj-vychet-na-detej',
    title: 'Вычет на детей',
    h1: 'Стандартный налоговый вычет на детей: калькулятор',
    description: 'Рассчитайте стандартный вычет на детей: сумма вычета в месяц, в каком месяце он перестанет действовать из-за лимита дохода и сколько НДФЛ вернётся за год.',
    about: 'Вычет уменьшает налоговую базу по НДФЛ. Введите число детей и зарплату — калькулятор покажет вычет, экономию налога и месяц, когда сработает лимит дохода.',
    category: 'taxes', icon: 'Baby', popular: true,
    keywords: ['вычет на детей', 'стандартный налоговый вычет на ребёнка', 'калькулятор вычета на детей', 'сколько вернут налога за ребёнка', 'вычет на второго ребёнка', 'вычет на троих детей', 'лимит дохода для вычета 450 000', 'налоговый вычет на ребёнка 2026'],
    fields: [
      { id: 'n', label: 'Количество детей', type: 'number', default: '2', hint: 'Дети до 18 лет или до 24 при очной учёбе', slider: { min: 1, max: 6, step: 1 } },
      { id: 'sal', label: 'Зарплата до налога в месяц', type: 'number', default: '60000', suffix: '₽' },
      { id: 'rate', label: 'Ставка НДФЛ', type: 'number', default: '13', suffix: '%' },
      { id: 'd1', label: 'Вычет на первого ребёнка', type: 'number', default: '1400', suffix: '₽' },
      { id: 'd2', label: 'Вычет на второго ребёнка', type: 'number', default: '2800', suffix: '₽' },
      { id: 'd3', label: 'Вычет на третьего и следующих', type: 'number', default: '6000', suffix: '₽' },
      { id: 'lim', label: 'Лимит дохода с начала года', type: 'number', default: '450000', suffix: '₽' },
    ],
    compute: (v) => {
      const n = Math.round(num(v.n)), sal = num(v.sal), rate = num(v.rate), d1 = num(v.d1), d2 = num(v.d2), d3 = num(v.d3), lim = num(v.lim);
      if (!pos(n, sal, lim) || !nn(rate, d1, d2, d3) || n > 20 || rate >= 100) return e('Укажите число детей, зарплату, ставку и лимит');
      const D = d1 + (n >= 2 ? d2 : 0) + Math.max(0, n - 2) * d3, months = Math.min(12, Math.floor(lim / sal)), perM = (D * rate) / 100;
      const names = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
      let saved = 0;
      const rows: string[][] = [], pts: Pt[] = [[0, 0]];
      for (let m = 1; m <= 12; m++) { const on = m <= months; if (on) saved += perM; pts.push([m, saved]); rows.push([names[m - 1], fmt(sal * m, 0), on ? fmt(D, 0) : '0', fmt(on ? perM : 0, 2)]); }
      return {
        items: [
          { label: 'Вернётся / не удержится налога за год', value: money(saved), big: true },
          { label: 'Вычет в месяц', value: money(D) },
          { label: 'Экономия налога в месяц', value: money(perM) },
          { label: 'Месяцев с вычетом', value: months >= 12 ? '12 (весь год)' : months === 0 ? '0 (доход выше лимита с первого месяца)' : `${months} (январь–${names[months - 1].toLowerCase()})` },
        ],
        plot: { title: 'Накопленная экономия налога', xLabel: 'месяц', yLabel: '₽', series: [{ name: 'Экономия', points: pts }] },
        table: { title: 'Помесячно', columns: ['Месяц', 'Доход нарастающим итогом, ₽', 'Вычет, ₽', 'Экономия НДФЛ, ₽'], rows },
        note: NOTE26 + ' Вычет предоставляется работодателем по заявлению; на ребёнка-инвалида размер выше.',
      };
    },
  },
];

/* ================= ЗДОРОВЬЕ ================= */
const HEALTH_B: Calc[] = [
  {
    slug: 'prognoz-vesa-po-nedelyam',
    title: 'Прогноз веса по неделям',
    h1: 'Прогноз изменения веса по неделям',
    description: 'Спрогнозируйте вес по неделям при заданной калорийности рациона с учётом того, что расход энергии снижается по мере похудения. График и безопасные пределы.',
    about: 'Калькулятор считает расход энергии по формуле Миффлина — Сан-Жеора, пересчитывает его каждую неделю и показывает ожидаемую динамику веса.',
    category: 'health', icon: 'Scale',
    keywords: ['прогноз веса', 'сколько похудею за месяц', 'калькулятор похудения по неделям', 'динамика веса калькулятор', 'вес через 12 недель', 'калории и вес прогноз', 'график похудения', 'формула миффлина сан-жеора'],
    fields: [
      { id: 'sex', label: 'Пол', type: 'select', default: 'f', options: [{ value: 'f', label: 'Женщина' }, { value: 'm', label: 'Мужчина' }] },
      { id: 'age', label: 'Возраст', type: 'number', default: '32', suffix: 'лет' },
      { id: 'h', label: 'Рост', type: 'number', default: '170', suffix: 'см' },
      { id: 'w', label: 'Текущий вес', type: 'number', default: '78', suffix: 'кг' },
      { id: 'act', label: 'Активность', type: 'select', default: '1.375', options: [{ value: '1.2', label: 'Сидячая — 1,2' }, { value: '1.375', label: 'Лёгкая — 1,375' }, { value: '1.55', label: 'Средняя — 1,55' }, { value: '1.725', label: 'Высокая — 1,725' }] },
      { id: 'kcal', label: 'Калорийность рациона', type: 'number', default: '1900', suffix: 'ккал/день' },
      { id: 'wk', label: 'Срок', type: 'number', default: '12', suffix: 'недель', slider: { min: 2, max: 52, step: 1 } },
    ],
    compute: (v) => {
      const a = num(v.age), h = num(v.h), w0 = num(v.w), act = num(v.act), kcal = num(v.kcal), wk = Math.round(num(v.wk)), male = v.sex === 'm';
      if (!pos(a, h, w0, act, kcal, wk) || a < 14 || a > 90 || h < 100 || h > 230 || w0 < 30 || w0 > 300 || wk > 52) return e('Проверьте возраст (14–90), рост, вес и срок до 52 недель');
      const bmr = (w: number) => 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161), tdee0 = bmr(w0) * act;
      if (kcal < (male ? 1500 : 1200)) return e('Рацион ниже безопасного минимума: такой расчёт не выполняется. Подберите питание вместе с врачом или диетологом.');
      if (kcal < tdee0 * 0.75) return e(`Дефицит больше 25 % от расхода (${fmt(tdee0, 0)} ккал) слишком резкий. Увеличьте калорийность рациона.`);
      let w = w0;
      const pts: Pt[] = [[0, w]];
      for (let k = 1; k <= wk; k++) { w += ((kcal - bmr(w) * act) * 7) / 7700; pts.push([k, w]); }
      return {
        items: [
          { label: `Вес через ${wk} нед.`, value: `${fmt(w, 1)} кг`, big: true },
          { label: 'Изменение', value: `${w - w0 >= 0 ? '+' : ''}${fmt(w - w0, 1)} кг` },
          { label: 'В среднем в неделю', value: `${fmt((w - w0) / wk, 2)} кг` },
          { label: 'Расход энергии сейчас', value: `${fmt(tdee0, 0)} ккал/день` },
          { label: 'Баланс сейчас', value: `${fmt(kcal - tdee0, 0)} ккал/день` },
        ],
        plot: { title: 'Прогноз веса', xLabel: 'недели', yLabel: 'кг', series: [{ name: 'Вес', points: pts }] },
        note: 'Это оценка по средним формулам: реальный вес зависит от воды, сна и состава тела. При заболеваниях составляйте план с врачом.',
      };
    },
  },
];

/* ================= ПИТОМЦЫ ================= */
const PETS_B: Calc[] = [
  {
    slug: 'stoimost-soderzhaniya-pitomca',
    title: 'Стоимость содержания питомца',
    h1: 'Сколько стоит содержать питомца: калькулятор',
    description: 'Посчитайте расходы на кошку, собаку или другого питомца: корм, ветеринар, груминг, страховка. Траты в месяц, за год и за всю жизнь животного с графиком.',
    about: 'Заполните регулярные статьи расходов и разовую стоимость покупки. Калькулятор покажет средний расход в месяц, годовой бюджет и полную стоимость за срок жизни питомца.',
    category: 'pets', icon: 'PawPrint',
    keywords: ['сколько стоит содержать собаку', 'сколько стоит содержать кошку', 'расходы на питомца', 'калькулятор содержания животных', 'бюджет на собаку в год', 'расходы на корм и ветеринара', 'стоимость жизни питомца', 'сколько тратить на кошку в месяц'],
    fields: [
      { id: 'one', label: 'Покупка и обустройство (разово)', type: 'number', default: '30000', suffix: '₽' },
      { id: 'food', label: 'Корм', type: 'number', default: '3500', suffix: '₽/мес' },
      { id: 'vet', label: 'Ветеринар, прививки, обработки', type: 'number', default: '12000', suffix: '₽/год' },
      { id: 'groom', label: 'Груминг и гигиена', type: 'number', default: '6000', suffix: '₽/год' },
      { id: 'toys', label: 'Игрушки, лежанки, амуниция', type: 'number', default: '5000', suffix: '₽/год' },
      { id: 'ins', label: 'Страховка и непредвиденное', type: 'number', default: '8000', suffix: '₽/год' },
      { id: 'life', label: 'Срок жизни питомца', type: 'number', default: '13', suffix: 'лет', slider: { min: 1, max: 30, step: 1 } },
    ],
    compute: (v) => {
      const one = num(v.one) || 0, food = (num(v.food) || 0) * 12, vet = num(v.vet) || 0, gr = num(v.groom) || 0, toys = num(v.toys) || 0, ins = num(v.ins) || 0, life = Math.round(num(v.life));
      if (!pos(life) || ![one, food, vet, gr, toys, ins].every((x) => x >= 0) || life > 40) return e('Укажите неотрицательные расходы и срок жизни до 40 лет');
      const yr = food + vet + gr + toys + ins;
      if (!(yr > 0)) return e('Укажите хотя бы одну статью расходов');
      const pts: Pt[] = Array.from({ length: life + 1 }, (_, k) => [k, one + yr * k]);
      return {
        items: [
          { label: 'Расходы в год', value: money(yr), big: true },
          { label: 'В среднем в месяц', value: money(yr / 12) },
          { label: `За ${life} ${plural(life, ['год', 'года', 'лет'])} жизни`, value: money(one + yr * life) },
          { label: 'В день', value: money(yr / 365) },
        ],
        chart: [{ label: 'Корм', value: food }, { label: 'Ветеринар', value: vet }, { label: 'Груминг', value: gr }, { label: 'Аксессуары', value: toys }, { label: 'Страховка', value: ins }].filter((x) => x.value > 0),
        plot: { title: 'Нарастающие расходы', xLabel: 'лет', yLabel: '₽', series: [{ name: 'Всего', points: pts }] },
        note: 'Серьёзное лечение, операции и уход в старости могут быть заметно дороже: держите резервный фонд.',
      };
    },
  },
];

/* ================= СПОРТ ================= */
const SPORT_B: Calc[] = [
  {
    slug: 'prognoz-vremeni-po-formule-ridzhela',
    title: 'Прогноз времени забега',
    h1: 'Прогноз времени на любой дистанции (формула Ригеля)',
    description: 'Узнайте, за сколько вы пробежите полумарафон или марафон, зная результат на 5 или 10 км. Прогноз по формуле Ригеля, темп и график времени по дистанциям.',
    about: 'Введите недавний результат на известной дистанции — калькулятор оценит время на других дистанциях по формуле Ригеля T₂ = T₁ × (D₂ / D₁)^1,06.',
    category: 'sport', icon: 'Timer', popular: true,
    keywords: ['прогноз времени марафона', 'формула ригеля', 'за сколько пробегу полумарафон', 'прогноз результата на 10 км', 'калькулятор бега прогноз', 'калькулятор темпа и времени', 'пересчёт результата на другую дистанцию', 'сколько пробегу марафон по 10 км'],
    fields: [
      { id: 'd', label: 'Известная дистанция', type: 'number', default: '10', suffix: 'км' },
      { id: 'h', label: 'Время: часы', type: 'number', default: '0', suffix: 'ч' },
      { id: 'm', label: 'Время: минуты', type: 'number', default: '50', suffix: 'мин' },
      { id: 's', label: 'Время: секунды', type: 'number', default: '0', suffix: 'с' },
      { id: 'tg', label: 'Целевая дистанция', type: 'number', default: '21.0975', suffix: 'км', hint: 'Полумарафон — 21,0975, марафон — 42,195' },
      { id: 'k', label: 'Показатель Ригеля', type: 'number', default: '1.06', hint: 'Для начинающих обычно 1,07–1,10' },
    ],
    compute: (v) => {
      const d = num(v.d), tg = num(v.tg), k = num(v.k), T = (num(v.h) || 0) * 3600 + (num(v.m) || 0) * 60 + (num(v.s) || 0);
      if (!pos(d, tg, k, T) || tg > 1000 || d > 1000) return e('Укажите дистанции и время результата');
      const pred = (D: number) => T * Math.pow(D / d, k);
      const T2 = pred(tg), pace = (x: number, D: number) => ms(x / D);
      const dists: [string, number][] = [['1 км', 1], ['3 км', 3], ['5 км', 5], ['10 км', 10], ['15 км', 15], ['Полумарафон', 21.0975], ['Марафон', 42.195]];
      return {
        items: [
          { label: `Прогноз на ${fmt(tg, 2)} км`, value: hms(T2), big: true },
          { label: 'Средний темп', value: `${pace(T2, tg)} мин/км` },
          { label: 'Темп известного забега', value: `${pace(T, d)} мин/км` },
          { label: 'Средняя скорость', value: `${fmt((tg / T2) * 3600, 2)} км/ч` },
        ],
        plot: { title: 'Время по дистанциям', xLabel: 'км', yLabel: 'минут', series: [{ name: 'Прогноз', points: Array.from({ length: 43 }, (_, i): Pt => [i + 1, pred(i + 1) / 60]) }], marks: [{ x: d, y: T / 60, label: 'ваш результат' }] },
        table: { title: 'Прогноз по стандартным дистанциям', columns: ['Дистанция', 'Время', 'Темп, мин/км'], rows: dists.map(([n, D]) => [n, hms(pred(D)), pace(pred(D), D)]) },
        note: 'Прогноз точен, если вы готовы к целевой дистанции: для марафона нужны длительные тренировки, а не только скорость.',
      };
    },
  },
  {
    slug: 'progressiya-vesov-v-trenazhke',
    title: 'Прогрессия весов в зале',
    h1: 'План прогрессии рабочих весов в тренировках',
    description: 'Составьте план роста рабочего веса на недели вперёд: прибавка в процентах или килограммах, разгрузочные недели, округление до блинов и оценка разового максимума.',
    about: 'Введите стартовый вес и шаг прибавки. Калькулятор распишет вес на каждую неделю, учтёт разгрузки и оценит рабочий максимум по формуле Эпли.',
    category: 'sport', icon: 'Dumbbell',
    keywords: ['прогрессия весов', 'прогрессивная перегрузка', 'план роста рабочего веса', 'как увеличивать вес на штанге', 'калькулятор прогрессии нагрузки', 'разгрузочная неделя в зале', 'рабочие веса по неделям', 'расчёт веса для жима и приседа'],
    fields: [
      { id: 'w0', label: 'Стартовый рабочий вес', type: 'number', default: '60', suffix: 'кг' },
      { id: 'mode', label: 'Шаг прибавки', type: 'select', default: 'pct', options: [{ value: 'pct', label: 'В процентах' }, { value: 'kg', label: 'В килограммах' }] },
      { id: 'step', label: 'Прибавка за неделю', type: 'number', default: '2.5', suffix: '% или кг' },
      { id: 'wk', label: 'Недель', type: 'number', default: '12', slider: { min: 2, max: 40, step: 1 } },
      { id: 'dl', label: 'Разгрузка', type: 'select', default: '4', options: [{ value: '0', label: 'Без разгрузок' }, { value: '4', label: 'Каждая 4-я неделя' }] },
      { id: 'reps', label: 'Повторений в подходе', type: 'number', default: '5' },
      { id: 'pl', label: 'Шаг блинов', type: 'number', default: '2.5', suffix: 'кг' },
    ],
    compute: (v) => {
      const w0 = num(v.w0), step = num(v.step), wk = Math.round(num(v.wk)), reps = num(v.reps), pl = num(v.pl), dl = num(v.dl) === 4;
      if (!pos(w0, step, wk, reps, pl) || wk > 104) return e('Укажите вес, прибавку, число недель и повторений');
      const rd = (x: number) => Math.round(x / pl) * pl;
      let base = w0, last = w0;
      const rows: string[][] = [], pts: Pt[] = [];
      for (let k = 1; k <= wk; k++) {
        if (k > 1 && !(dl && (k - 1) % 4 === 0)) base = v.mode === 'kg' ? base + step : base * (1 + step / 100);
        const deload = dl && k % 4 === 0, w = rd(deload ? base * 0.9 : base);
        if (!deload) last = w;
        pts.push([k, w]);
        rows.push([String(k), fmt(w, 2), fmt(w * (1 + reps / 30), 1), deload ? 'разгрузка' : 'рабочая']);
      }
      return {
        items: [
          { label: `Рабочий вес к неделе ${wk}`, value: `${fmt(last, 2)} кг`, big: true },
          { label: 'Прирост к старту', value: `${fmt(last - w0, 2)} кг (${pct(((last - w0) / w0) * 100, 1)})` },
          { label: `Оценка максимума на 1 повтор (×${fmt(reps, 0)})`, value: `${fmt(last * (1 + reps / 30), 1)} кг` },
        ],
        plot: { title: 'Рабочий вес по неделям', xLabel: 'неделя', yLabel: 'кг', series: [{ name: 'Вес', points: pts }] },
        table: { title: 'План', columns: ['Неделя', 'Вес, кг', 'Макс. на 1 повтор, кг', 'Тип'], rows },
        note: 'Прибавка 2–3 % в неделю реальна лишь для новичков: у опытных рост медленнее, поэтому пересматривайте план по самочувствию.',
      };
    },
  },
];

/* ================= КУЛИНАРИЯ ================= */
const COOK_B: Calc[] = [
  {
    slug: 'stoimost-porcii-bluda',
    title: 'Себестоимость порции',
    h1: 'Калькулятор себестоимости блюда и цены порции',
    description: 'Рассчитайте себестоимость блюда и одной порции по стоимости продуктов, найдите цену продажи при целевой доле продуктов и фудкост. Диаграмма затрат.',
    about: 'Введите стоимость продуктов, прочие расходы и число порций. Калькулятор покажет себестоимость порции, цену для заданного фудкоста и маржу.',
    category: 'cooking', icon: 'Utensils',
    keywords: ['себестоимость блюда', 'калькулятор себестоимости порции', 'фудкост калькулятор', 'как рассчитать цену блюда', 'себестоимость домашней еды', 'цена порции в кафе', 'наценка на блюдо', 'стоимость обеда своими руками'],
    fields: [
      { id: 'i1', label: 'Основной продукт (мясо, рыба)', type: 'number', default: '420', suffix: '₽' },
      { id: 'i2', label: 'Гарнир и крупы', type: 'number', default: '60', suffix: '₽' },
      { id: 'i3', label: 'Овощи и зелень', type: 'number', default: '110', suffix: '₽' },
      { id: 'i4', label: 'Соусы, масло, специи', type: 'number', default: '45', suffix: '₽' },
      { id: 'i5', label: 'Прочие продукты', type: 'number', default: '30', suffix: '₽' },
      { id: 'oth', label: 'Газ, электричество, упаковка', type: 'number', default: '35', suffix: '₽' },
      { id: 'n', label: 'Число порций', type: 'number', default: '4' },
      { id: 'sell', label: 'Цена продажи порции', type: 'number', default: '350', suffix: '₽', hint: 'Если продаёте блюдо' },
      { id: 'fc', label: 'Целевой фудкост', type: 'number', default: '30', suffix: '%', hint: 'Доля продуктов в цене: 25–35 %' },
    ],
    compute: (v) => {
      const it = [v.i1, v.i2, v.i3, v.i4, v.i5].map((x) => num(x) || 0), oth = num(v.oth) || 0, n = Math.round(num(v.n)), sell = num(v.sell) || 0, fc = num(v.fc);
      if (it.some((x) => x < 0) || oth < 0 || !pos(n, fc) || fc >= 100 || sell < 0) return e('Укажите затраты, число порций и фудкост');
      const food = it.reduce((a, b) => a + b, 0), total = food + oth;
      if (!(total > 0)) return e('Укажите стоимость продуктов');
      const per = total / n, items: Item[] = [
        { label: 'Себестоимость порции', value: money(per), big: true },
        { label: 'Всё блюдо', value: money(total) },
        { label: 'Продукты на порцию', value: money(food / n) },
        { label: `Цена порции при фудкосте ${fmt(fc, 0)} %`, value: money(food / n / (fc / 100)) },
      ];
      if (sell > 0) { items.push({ label: 'Фудкост при вашей цене', value: pct((food / n / sell) * 100, 1) }); items.push({ label: 'Прибыль с порции', value: money(sell - per) }); items.push({ label: 'Наценка', value: pct(((sell - per) / per) * 100, 0) }); }
      return { items, chart: [{ label: 'Основной', value: it[0] }, { label: 'Гарнир', value: it[1] }, { label: 'Овощи', value: it[2] }, { label: 'Соусы', value: it[3] }, { label: 'Прочее', value: it[4] }, { label: 'Энергия и упаковка', value: oth }].filter((x) => x.value > 0), note: 'Фудкост — доля стоимости продуктов в цене блюда: ниже 25 % выгодно, выше 40 % — нужно пересматривать меню или цену.' };
    },
  },
];

/* ================= КРИПТО ================= */
const CRYPTO_B: Calc[] = [
  {
    slug: 'kalkulyator-stejkinga',
    title: 'Калькулятор стейкинга',
    h1: 'Калькулятор дохода от стейкинга криптовалюты',
    description: 'Рассчитайте доход от стейкинга: сколько монет вы получите за срок при заданной ставке, с учётом комиссии валидатора и реинвестирования. График роста баланса.',
    about: 'Введите число монет, годовую ставку и срок. Калькулятор покажет итоговый баланс при ежедневном, ежемесячном начислении или без реинвеста.',
    category: 'crypto', icon: 'Coins',
    keywords: ['калькулятор стейкинга', 'доход от стейкинга', 'стейкинг криптовалюты расчёт', 'apy и apr стейкинг', 'сколько заработаю на стейкинге', 'сложный процент стейкинг', 'комиссия валидатора', 'пассивный доход с крипты'],
    fields: [
      { id: 'q', label: 'Монет в стейкинге', type: 'number', default: '1000' },
      { id: 'price', label: 'Цена монеты', type: 'number', default: '2.5', suffix: '$' },
      { id: 'apr', label: 'Годовая ставка (APR)', type: 'number', default: '8', suffix: '%', slider: { min: 0.5, max: 40, step: 0.5 } },
      { id: 'mo', label: 'Срок', type: 'number', default: '24', suffix: 'мес.', slider: { min: 1, max: 120, step: 1 } },
      { id: 'cmp', label: 'Начисление', type: 'select', default: '365', options: [{ value: '365', label: 'Ежедневно' }, { value: '12', label: 'Ежемесячно' }, { value: '0', label: 'Без реинвеста' }] },
      { id: 'fee', label: 'Комиссия валидатора', type: 'number', default: '10', suffix: '% от наград' },
    ],
    compute: (v) => {
      const q = num(v.q), price = num(v.price) || 0, apr = num(v.apr), mo = Math.round(num(v.mo)), n = num(v.cmp), fee = num(v.fee) || 0;
      if (!pos(q, apr, mo) || !nn(price, fee) || fee >= 100 || mo > 240) return e('Укажите количество монет, ставку и срок до 240 месяцев');
      const net = (apr / 100) * (1 - fee / 100), tok = (m: number) => (n === 0 ? q * (1 + net * (m / 12)) : q * Math.pow(1 + net / n, n * (m / 12))), end = tok(mo);
      const pts = thin(Array.from({ length: mo + 1 }, (_, m): Pt => [m, tok(m)]), 60);
      return {
        items: [
          { label: 'Баланс в конце срока', value: `${fmt(end, 4)} монет`, big: true },
          { label: 'Награды за срок', value: `${fmt(end - q, 4)} монет` },
          { label: 'Реальная годовая доходность (APY)', value: pct((n === 0 ? net : Math.pow(1 + net / n, n) - 1) * 100, 2) },
          ...(price > 0 ? [{ label: 'Стоимость при текущей цене', value: money(end * price, '$') }, { label: 'Доход при текущей цене', value: money((end - q) * price, '$') }] : []),
        ],
        plot: { title: 'Рост баланса', xLabel: 'месяцев', yLabel: 'монет', series: [{ name: 'Баланс', points: pts }] },
        note: 'Цена монеты, риск валидатора и период блокировки не учитываются: доходность в монетах не гарантирует прибыль в деньгах.',
      };
    },
  },
  {
    slug: 'nepostoyannyj-ubytok-impermanent-loss',
    title: 'Непостоянные потери в пуле',
    h1: 'Калькулятор impermanent loss (непостоянных потерь)',
    description: 'Посчитайте непостоянные потери при предоставлении ликвидности в пул AMM: потеря от изменения цены, доход от комиссий и итог по сравнению с простым хранением.',
    about: 'Введите вклад, изменение цены одного токена относительно другого и доходность комиссий пула. Калькулятор покажет impermanent loss и итог против хранения.',
    category: 'crypto', icon: 'Waves',
    keywords: ['impermanent loss', 'непостоянные потери', 'калькулятор impermanent loss', 'ликвидность в пуле расчёт', 'uniswap потери от изменения цены', 'defi калькулятор', 'доходность майнинга ликвидности', 'ил в пулах'],
    fields: [
      { id: 'dep', label: 'Вклад в пул', type: 'number', default: '10000', suffix: '$' },
      { id: 'chg', label: 'Изменение цены токена к другому', type: 'number', default: '100', suffix: '%', hint: '100 % — токен вырос вдвое; −50 % — упал вдвое', slider: { min: -90, max: 500, step: 5 } },
      { id: 'apr', label: 'Доходность комиссий пула', type: 'number', default: '20', suffix: '% годовых' },
      { id: 'days', label: 'Срок в пуле', type: 'number', default: '90', suffix: 'дней' },
    ],
    compute: (v) => {
      const dep = num(v.dep), chg = num(v.chg), apr = num(v.apr) || 0, days = num(v.days) || 0;
      if (!pos(dep) || !Number.isFinite(chg) || chg <= -100 || !nn(apr, days)) return e('Укажите вклад и изменение цены больше −100 %');
      const il = (k: number) => (2 * Math.sqrt(k)) / (1 + k) - 1, k = 1 + chg / 100, hold = (dep * (1 + k)) / 2, lp = dep * Math.sqrt(k), fees = (dep * apr * days) / 36500, net = lp + fees - hold;
      const pts: Pt[] = Array.from({ length: 60 }, (_, i) => { const kk = 0.1 + i * 0.1; return [kk, il(kk) * 100]; });
      return {
        items: [
          { label: 'Непостоянные потери', value: pct(il(k) * 100, 2), big: true },
          { label: 'Стоимость при хранении токенов', value: money(hold, '$') },
          { label: 'Стоимость доли в пуле', value: money(lp, '$') },
          { label: 'Заработано комиссий', value: money(fees, '$') },
          { label: 'Итог пула и комиссий против хранения', value: `${net >= 0 ? '+' : ''}${money(net, '$')}` },
        ],
        plot: { title: 'Потери при изменении цены', xLabel: 'во сколько раз изменилась цена', yLabel: '% потерь', series: [{ name: 'Impermanent loss', points: pts }], marks: [{ x: k, y: il(k) * 100, label: 'сейчас' }] },
        note: 'Модель для пула 50/50 (формула Uniswap v2). В концентрированной ликвидности потери при выходе цены из диапазона выше.',
      };
    },
  },
];

/* ================= ОБРАЗОВАНИЕ ================= */
const GRADES: [string, number][] = [['A', 4], ['A−', 3.7], ['B+', 3.3], ['B', 3], ['B−', 2.7], ['C+', 2.3], ['C', 2], ['C−', 1.7], ['D+', 1.3], ['D', 1], ['F', 0]];
const EDU_B: Calc[] = [
  {
    slug: 'kalkulyator-gpa',
    title: 'Калькулятор GPA',
    h1: 'Калькулятор среднего балла GPA',
    description: 'Рассчитайте средневзвешенный балл GPA по шкале 4.0 по оценкам и кредитам курсов. Подойдёт для поступления за рубеж, диаграмма вклада предметов и таблица.',
    about: 'Выберите буквенные оценки и укажите кредиты для каждого предмета. Калькулятор посчитает GPA как сумму баллов, умноженных на кредиты, делённую на сумму кредитов.',
    category: 'education', icon: 'GraduationCap',
    keywords: ['калькулятор gpa', 'рассчитать gpa', 'средний балл gpa по шкале 4.0', 'gpa для поступления в университет', 'перевод оценок в gpa', 'взвешенный gpa', 'как посчитать gpa', 'средний балл по кредитам'],
    fields: [1, 2, 3, 4, 5, 6].flatMap((k) => [
      { id: 'g' + k, label: `Предмет ${k}: оценка`, type: 'select' as const, default: ['A', 'B+', 'A−', 'B', 'C+', 'A'][k - 1], options: GRADES.map(([l, p]) => ({ value: l, label: `${l} — ${String(p).replace('.', ',')}` })) },
      { id: 'c' + k, label: `Предмет ${k}: кредиты`, type: 'number' as const, default: ['4', '3', '3', '4', '2', '3'][k - 1], hint: k === 1 ? '0 — предмет не учитывается' : undefined },
    ]),
    compute: (v) => {
      const rows: { l: string; p: number; c: number }[] = [];
      for (let k = 1; k <= 6; k++) { const c = num(v['c' + k]) || 0, g = GRADES.find(([l]) => l === v['g' + k]); if (c < 0) return e('Кредиты не могут быть отрицательными'); if (c > 0 && g) rows.push({ l: g[0], p: g[1], c }); }
      if (!rows.length) return e('Укажите кредиты хотя бы для одного предмета');
      const cr = rows.reduce((a, r) => a + r.c, 0), pts = rows.reduce((a, r) => a + r.p * r.c, 0), gpa = pts / cr;
      return {
        items: [
          { label: 'GPA (шкала 4.0)', value: fmt(gpa, 2), big: true },
          { label: 'Сумма кредитов', value: fmt(cr, 1) },
          { label: 'Сумма баллов × кредиты', value: fmt(pts, 1) },
          { label: 'Простое среднее оценок', value: fmt(rows.reduce((a, r) => a + r.p, 0) / rows.length, 2) },
        ],
        chart: rows.map((r, i) => ({ label: `Предмет ${i + 1} (${r.l})`, value: r.p * r.c })).filter((x) => x.value > 0),
        plot: { kind: 'bar', title: 'Баллы по предметам', series: [{ name: 'Балл', points: rows.map((r, i): Pt => [i, r.p]) }], xLabels: rows.map((r, i) => `П${i + 1}`) },
        table: { title: 'Расчёт', columns: ['Предмет', 'Оценка', 'Балл', 'Кредиты', 'Балл × кредиты'], rows: rows.map((r, i) => [`Предмет ${i + 1}`, r.l, fmt(r.p, 1), fmt(r.c, 1), fmt(r.p * r.c, 1)]) },
        note: 'Шкалы вузов отличаются. Ориентир для российской оценки: 5 ≈ 4,0, 4 ≈ 3,0, 3 ≈ 2,0, но точный перевод задаёт приёмная комиссия.',
      };
    },
  },
  {
    slug: 'krivaya-zabyvaniya-ebbinghausa',
    title: 'Кривая забывания',
    h1: 'Кривая забывания Эббингауза и график повторений',
    description: 'Постройте кривую забывания и план интервальных повторений: когда повторять материал, чтобы помнить его на заданном уровне. График и расписание на 2 месяца.',
    about: 'Модель использует экспоненциальный спад памяти R = e^(−t/S). После каждого повторения прочность S растёт, и интервалы между повторениями увеличиваются.',
    category: 'education', icon: 'Hourglass',
    keywords: ['кривая забывания', 'кривая забывания эббингауза', 'интервальные повторения', 'когда повторять материал', 'как запомнить надолго', 'график забывания', 'расписание повторений', 'система лейтнера интервалы'],
    fields: [
      { id: 's0', label: 'Прочность памяти сразу после изучения', type: 'number', default: '3', suffix: 'дней', hint: 'Чем сложнее материал, тем меньше' },
      { id: 'f', label: 'Рост прочности после повторения', type: 'number', default: '2.5', suffix: '×', slider: { min: 1.2, max: 4, step: 0.1 } },
      { id: 'tg', label: 'Повторять, когда помните', type: 'number', default: '70', suffix: '%', slider: { min: 50, max: 95, step: 1 } },
      { id: 'hz', label: 'Горизонт', type: 'number', default: '60', suffix: 'дней', slider: { min: 7, max: 180, step: 1 } },
    ],
    compute: (v) => {
      const s0 = num(v.s0), f = num(v.f), tg = num(v.tg), hz = num(v.hz);
      if (!pos(s0, f, tg, hz) || f < 1 || tg >= 100 || tg < 5 || hz > 365) return e('Укажите прочность, рост ≥ 1, уровень 5–99 % и горизонт до 365 дней');
      const L = -Math.log(tg / 100), rev: number[] = [];
      let S = s0, t = 0;
      while (rev.length < 40) { t += S * L; if (t > hz) break; rev.push(t); S *= f; }
      const pts: Pt[] = [];
      const R = (x: number) => { let tr = 0, s = s0; for (const r of rev) { if (x >= r) { tr = r; s *= f; } } return Math.exp(-(x - tr) / s); };
      for (let x = 0; x <= hz + 1e-9; x += hz / 240) pts.push([x, R(x) * 100]);
      const free = (d: number) => Math.exp(-d / s0) * 100;
      return {
        items: [
          { label: 'Первое повторение', value: rev[0] !== undefined ? `через ${fmt(rev[0], 1)} дн.` : 'за горизонтом', big: true },
          { label: `Повторений за ${fmt(hz, 0)} дн.`, value: String(rev.length) },
          { label: 'Помните без повторения через 1 день', value: pct(free(1), 0) },
          { label: 'Через 7 дней', value: pct(free(7), 0) },
          { label: 'Через 30 дней', value: pct(free(30), 0) },
        ],
        plot: { title: 'Запоминание с повторениями', xLabel: 'дни', yLabel: '% материала', series: [{ name: 'Память', points: pts }, { name: 'Без повторений', points: pts.map(([x]): Pt => [x, free(x)]) }], marks: rev.slice(0, 8).map((r) => ({ x: r, y: 100, label: '↻' })) },
        table: { title: 'Расписание повторений', columns: ['№', 'День', 'Интервал, дн.'], rows: rev.map((r, i) => [String(i + 1), fmt(r, 1), fmt(r - (rev[i - 1] ?? 0), 1)]) },
        note: 'Это модель, а не точный прогноз: реальная скорость забывания зависит от сложности материала, сна и способа повторения.',
      };
    },
  },
];

/* ================= БИЗНЕС ================= */
const BUS_B: Calc[] = [
  {
    slug: 'runway-i-burn-rate',
    title: 'Runway и burn rate',
    h1: 'Runway: на сколько месяцев хватит денег',
    description: 'Рассчитайте burn rate и runway стартапа или бизнеса: на сколько месяцев хватит денег с учётом роста выручки и расходов, и когда выйдете на самоокупаемость.',
    about: 'Введите остаток денег, выручку и расходы в месяц, темпы их роста. Калькулятор смоделирует кассу и покажет, когда деньги закончатся или бизнес выйдет в плюс.',
    category: 'business', icon: 'Rocket',
    keywords: ['runway стартапа', 'burn rate калькулятор', 'на сколько хватит денег', 'финансовая подушка бизнеса', 'самоокупаемость стартапа', 'остаток денег и расходы', 'cash runway', 'когда закончатся деньги'],
    fields: [
      { id: 'cash', label: 'Деньги на счёте', type: 'number', default: '3000000', suffix: '₽' },
      { id: 'rev', label: 'Выручка в месяц', type: 'number', default: '500000', suffix: '₽' },
      { id: 'cost', label: 'Расходы в месяц', type: 'number', default: '800000', suffix: '₽' },
      { id: 'gr', label: 'Рост выручки в месяц', type: 'number', default: '7', suffix: '%', slider: { min: 0, max: 30, step: 0.5 } },
      { id: 'gc', label: 'Рост расходов в месяц', type: 'number', default: '2', suffix: '%', slider: { min: 0, max: 20, step: 0.5 } },
    ],
    compute: (v) => {
      const cash = num(v.cash), rev = num(v.rev) || 0, cost = num(v.cost), gr = num(v.gr) || 0, gc = num(v.gc) || 0;
      if (!pos(cash, cost) || !nn(rev) || gr < -50 || gc < -50) return e('Укажите остаток денег, выручку и расходы');
      let c = cash, r = rev, k = cost, month = 0, be = 0, out = 0;
      const pts: Pt[] = [[0, c]];
      while (month < 60) { month++; c += r - k; if (!be && r >= k) be = month; pts.push([month, c]); if (c < 0 && !out) { out = month; break; } r *= 1 + gr / 100; k *= 1 + gc / 100; }
      const burn = cost - rev, simple = burn > 0 ? cash / burn : Infinity;
      return {
        items: [
          { label: 'Денег хватит (с учётом роста)', value: out ? `${out - 1} ${plural(out - 1, ['месяц', 'месяца', 'месяцев'])}` : 'более 5 лет', big: true },
          { label: 'Burn rate сейчас', value: burn > 0 ? `${money(burn)} в месяц` : 'бизнес прибыльный' },
          { label: 'Runway без роста', value: Number.isFinite(simple) ? `${fmt(simple, 1)} мес.` : '—' },
          { label: 'Выход на самоокупаемость', value: be ? `через ${be} мес.` : 'в горизонте 5 лет не наступит' },
        ],
        plot: { title: 'Деньги на счёте', xLabel: 'месяцев', yLabel: '₽', series: [{ name: 'Касса', points: pts }], marks: out ? [{ x: out, y: pts[pts.length - 1][1], label: 'ноль' }] : be ? [{ x: be, y: pts[Math.min(be, pts.length - 1)][1], label: 'безубыточность' }] : [] },
        note: 'Расчёт упрощён: не учтены налоги, сезонность, задержки платежей и новые раунды финансирования.',
      };
    },
  },
  {
    slug: 'mrr-rost-i-ottok-klientov',
    title: 'Рост MRR и отток',
    h1: 'Рост MRR и отток клиентов: калькулятор подписочного бизнеса',
    description: 'Спрогнозируйте MRR и число клиентов подписочного бизнеса с учётом притока и оттока (churn): выручка по месяцам, предел роста и LTV клиента. График.',
    about: 'Введите стартовую базу, средний чек, новых клиентов и отток в месяц. Калькулятор покажет динамику MRR и равновесный размер базы, к которому стремится бизнес.',
    category: 'business', icon: 'BarChart3',
    keywords: ['mrr калькулятор', 'churn rate расчёт', 'отток клиентов калькулятор', 'прогноз выручки подписки', 'saas метрики калькулятор', 'ltv клиента по оттоку', 'рост подписочного бизнеса', 'месячная регулярная выручка'],
    fields: [
      { id: 'c0', label: 'Клиентов сейчас', type: 'number', default: '200' },
      { id: 'arpu', label: 'Средний чек в месяц (ARPU)', type: 'number', default: '1500', suffix: '₽' },
      { id: 'nw', label: 'Новых клиентов в месяц', type: 'number', default: '40' },
      { id: 'ch', label: 'Отток в месяц (churn)', type: 'number', default: '5', suffix: '%', slider: { min: 0, max: 30, step: 0.5 } },
      { id: 'mo', label: 'Горизонт', type: 'number', default: '24', suffix: 'мес.', slider: { min: 3, max: 60, step: 1 } },
    ],
    compute: (v) => {
      const c0 = num(v.c0) || 0, arpu = num(v.arpu), nw = num(v.nw) || 0, ch = num(v.ch) || 0, mo = Math.round(num(v.mo));
      if (!pos(arpu, mo) || !nn(c0, nw, ch) || ch >= 100 || mo > 120) return e('Укажите чек, приток, отток и горизонт до 120 месяцев');
      let c = c0;
      const pts: Pt[] = [[0, c0 * arpu]], rows: string[][] = [];
      for (let m = 1; m <= mo; m++) { c = c * (1 - ch / 100) + nw; pts.push([m, c * arpu]); rows.push([String(m), fmt(c, 0), fmt(c * arpu, 0), fmt(c * arpu * 12, 0)]); }
      const eq = ch > 0 ? nw / (ch / 100) : Infinity;
      return {
        items: [
          { label: `MRR через ${mo} мес.`, value: money(c * arpu), big: true },
          { label: 'Клиентов через срок', value: fmt(c, 0) },
          { label: 'Предел роста базы', value: Number.isFinite(eq) ? `${fmt(eq, 0)} клиентов (MRR ${money(eq * arpu)})` : 'без оттока растёт бесконечно' },
          { label: 'LTV клиента (выручка)', value: ch > 0 ? money(arpu / (ch / 100)) : '—' },
          { label: 'Средний срок жизни клиента', value: ch > 0 ? `${fmt(100 / ch, 1)} мес.` : '—' },
        ],
        plot: { title: 'MRR по месяцам', xLabel: 'месяцев', yLabel: '₽', series: [{ name: 'MRR', points: thin(pts) }] },
        table: { title: 'По месяцам', columns: ['Месяц', 'Клиентов', 'MRR, ₽', 'ARR, ₽'], rows },
        note: 'Равновесие наступает, когда отток клиентов равен притоку: чтобы расти дальше, нужно снижать churn или увеличивать набор.',
      };
    },
  },
];

/* ================= СТРОИТЕЛЬСТВО ================= */
const CONS_B: Calc[] = [
  {
    slug: 'kubatura-pilomaterialov',
    title: 'Кубатура пиломатериалов',
    h1: 'Калькулятор кубатуры досок, бруса и бревна',
    description: 'Рассчитайте объём досок и бруса в кубометрах, количество штук в одном кубе и стоимость партии. Работает в обе стороны: по штукам и по нужному объёму.',
    about: 'Введите сечение и длину пиломатериала. Калькулятор определит объём одной штуки, число штук в кубометре и стоимость нужного количества.',
    category: 'construction', icon: 'Boxes',
    keywords: ['кубатура доски', 'калькулятор кубатуры пиломатериалов', 'сколько досок в кубе', 'объём бруса в кубометрах', 'расчёт обрезной доски в кубах', 'стоимость кубометра доски', 'сколько штук бруса в кубе', 'кубометры в штуки'],
    fields: [
      { id: 'th', label: 'Толщина', type: 'number', default: '50', suffix: 'мм' },
      { id: 'w', label: 'Ширина', type: 'number', default: '150', suffix: 'мм' },
      { id: 'len', label: 'Длина', type: 'number', default: '6', suffix: 'м' },
      { id: 'qty', label: 'Штук', type: 'number', default: '40' },
      { id: 'price', label: 'Цена за 1 м³', type: 'number', default: '22000', suffix: '₽' },
      { id: 'need', label: 'Или нужный объём', type: 'number', default: '5', suffix: 'м³', hint: 'Сколько штук купить на этот объём' },
    ],
    compute: (v) => {
      const th = num(v.th), w = num(v.w), len = num(v.len), qty = num(v.qty) || 0, price = num(v.price) || 0, need = num(v.need) || 0;
      if (!pos(th, w, len) || !nn(qty, price, need)) return e('Укажите сечение и длину');
      const one = (th / 1000) * (w / 1000) * len, per = 1 / one, vol = one * qty;
      const items: Item[] = [{ label: 'Объём всех штук', value: `${fmt(vol, 3)} м³`, big: true }, { label: 'Объём одной доски', value: `${fmt(one, 5)} м³` }, { label: 'Штук в 1 м³', value: fmt(per, 2) }, { label: 'Стоимость партии', value: money(vol * price) }, { label: 'Цена одной штуки', value: money(one * price) }];
      if (need > 0) items.push({ label: `Штук на ${fmt(need, 2)} м³`, value: `${fmt(Math.ceil(need * per), 0)} шт. (${money(need * price)})` });
      return {
        items,
        table: { title: 'Сколько штук в кубе при длине 6 м', columns: ['Сечение, мм', 'Штук в 1 м³', 'Объём штуки, м³'], rows: [[25, 100], [40, 100], [50, 100], [50, 150], [50, 200], [100, 100], [150, 150]].map(([a, b]) => [`${a} × ${b}`, fmt(1 / ((a / 1000) * (b / 1000) * 6), 1), fmt((a / 1000) * (b / 1000) * 6, 4)]) },
        note: 'Объём считается по номинальным размерам; у сырой доски фактическое сечение может отличаться, а в «кубе» — иметь допуски.',
      };
    },
  },
  {
    slug: 'raschet-natyazhnogo-potolka',
    title: 'Расчёт натяжного потолка',
    h1: 'Расчёт натяжного потолка: площадь, профиль, светильники',
    description: 'Рассчитайте натяжной потолок: площадь и периметр, длину профиля, размер полотна и швы по ширине плёнки. Схема комнаты с расстановкой светильников.',
    about: 'Введите размеры комнаты и число светильников. Калькулятор определит площадь, длину багета, размер полотна и предложит расстановку точек на схеме.',
    category: 'construction', icon: 'Lamp',
    keywords: ['расчёт натяжного потолка', 'калькулятор натяжного потолка', 'сколько профиля на потолок', 'площадь натяжного потолка', 'расстановка светильников на потолке', 'ширина плёнки натяжного потолка', 'швы на натяжном потолке', 'размер полотна потолка'],
    fields: [
      { id: 'L', label: 'Длина комнаты', type: 'number', default: '5', suffix: 'м' },
      { id: 'W', label: 'Ширина комнаты', type: 'number', default: '3.5', suffix: 'м' },
      { id: 'n', label: 'Светильников', type: 'number', default: '8', slider: { min: 0, max: 30, step: 1 } },
      { id: 'fw', label: 'Ширина рулона плёнки', type: 'number', default: '3.2', suffix: 'м', hint: 'Обычно 3,2 м; шире — по запросу' },
      { id: 'price', label: 'Цена за м² (необязательно)', type: 'number', default: '0', suffix: '₽' },
    ],
    compute: (v) => {
      const L = num(v.L), W = num(v.W), n = Math.round(num(v.n) || 0), fw = num(v.fw), price = num(v.price) || 0;
      if (!pos(L, W, fw) || n < 0 || n > 200 || price < 0) return e('Укажите размеры комнаты и ширину рулона');
      const A = L * W, P = 2 * (L + W), seam = Math.min(L, W) > fw;
      const rows = Math.max(1, Math.round(Math.sqrt((n * W) / L) || 1)), cols = Math.max(1, Math.ceil(n / rows));
      const spots: Pt[] = [];
      for (let r = 0; r < rows && spots.length < n; r++) for (let c = 0; c < cols && spots.length < n; c++) spots.push([((c + 0.5) * L) / cols, ((r + 0.5) * W) / rows]);
      const items: Item[] = [{ label: 'Площадь потолка', value: `${fmt(A, 2)} м²`, big: true }, { label: 'Багет (профиль)', value: `${fmt(P, 2)} пог. м` }, { label: 'Размер полотна с запасом', value: `${fmt(L + 0.1, 2)} × ${fmt(W + 0.1, 2)} м` }, { label: 'Шов', value: seam ? 'нужен: комната шире рулона' : 'не нужен' }, { label: 'Светильников на м²', value: n ? fmt(n / A, 2) : '—' }];
      if (price > 0) items.push({ label: 'Стоимость полотна', value: money(A * price) });
      return {
        items,
        plot: { title: 'Схема потолка', xLabel: 'м', yLabel: 'м', equal: true, series: [{ name: 'Контур', points: [[0, 0], [L, 0], [L, W], [0, W], [0, 0]] }, ...(spots.length ? [{ name: 'Светильники', points: spots, style: 'dots' as const }] : [])] },
        note: 'Расстановка ориентировочная: от стен светильники обычно отступают не менее 30 см, расстояние между ними — 60–100 см.',
      };
    },
  },
];

/* ================= ИНСТРУМЕНТЫ ================= */
const UN_PX: Record<string, [string, (b: number, d: number) => number]> = {
  px: ['пиксели (px)', () => 1], rem: ['rem', (b) => b], em: ['em', (b) => b], pt: ['пункты (pt)', (_, d) => d / 72], pc: ['пики (pc)', (_, d) => d / 6], mm: ['миллиметры (мм)', (_, d) => d / 25.4], cm: ['сантиметры (см)', (_, d) => d / 2.54], in: ['дюймы (in)', (_, d) => d],
};
const TOOLS_B: Calc[] = [
  {
    slug: 'px-rem-pt-konverter',
    title: 'Конвертер px, rem, pt',
    h1: 'Конвертер px, rem, em, pt, мм: перевод единиц CSS',
    description: 'Переведите пиксели в rem, em, пункты, миллиметры и дюймы с учётом базового размера шрифта и DPI. Удобно для вёрстки и подготовки макетов к печати.',
    about: 'Введите значение и единицу измерения — калькулятор покажет эквиваленты во всех единицах. Базовый размер шрифта и плотность DPI можно менять.',
    category: 'tools', icon: 'Type',
    keywords: ['px в rem', 'rem в px', 'конвертер px rem em', 'пиксели в пункты', 'пиксели в миллиметры', 'калькулятор css единиц', 'pt в px', 'перевод единиц вёрстки'],
    fields: [
      { id: 'x', label: 'Значение', type: 'number', default: '24' },
      { id: 'from', label: 'Из единицы', type: 'select', default: 'px', options: Object.entries(UN_PX).map(([k, [l]]) => ({ value: k, label: l })) },
      { id: 'to', label: 'В единицу', type: 'select', default: 'rem', options: Object.entries(UN_PX).map(([k, [l]]) => ({ value: k, label: l })) },
      { id: 'base', label: 'Базовый размер шрифта', type: 'number', default: '16', suffix: 'px' },
      { id: 'dpi', label: 'Плотность', type: 'number', default: '96', suffix: 'DPI' },
    ],
    compute: (v) => {
      const x = num(v.x), b = num(v.base), d = num(v.dpi);
      if (!Number.isFinite(x) || !pos(b, d) || !UN_PX[v.from] || !UN_PX[v.to]) return e('Укажите значение, базовый размер и DPI');
      const px = x * UN_PX[v.from][1](b, d), conv = (u: string) => px / UN_PX[u][1](b, d);
      return {
        items: [{ label: `${fmtSig(x)} ${v.from} в ${v.to}`, value: `${fmtSig(conv(v.to))} ${v.to}`, big: true }, ...Object.keys(UN_PX).filter((u) => u !== v.to).map((u) => ({ label: UN_PX[u][0], value: fmtSig(conv(u)) }))],
        table: { title: 'Типичные размеры шрифта', columns: ['px', 'rem', 'pt'], rows: [12, 14, 16, 18, 20, 24, 32, 48].map((p) => [String(p), fmtSig(p / b), fmtSig((p * 72) / d)]) },
        note: '1 rem равен размеру шрифта корневого элемента (обычно 16 px). Для экранов CSS считает 1 дюйм равным 96 px.',
      };
    },
  },
  {
    slug: 'razmer-pechati-i-dpi',
    title: 'Размер печати и DPI',
    h1: 'Размер изображения для печати: пиксели, DPI, сантиметры',
    description: 'Узнайте, какого размера напечатается фото при заданном DPI, и сколько пикселей нужно для печати формата A4, 10×15 или плаката. Таблица форматов.',
    about: 'Калькулятор переводит пиксели в сантиметры и обратно по плотности DPI. Для качественной печати берут 300 DPI, для плакатов, которые смотрят издали, хватает 100–150.',
    category: 'tools', icon: 'Monitor',
    keywords: ['размер изображения для печати', 'dpi в пиксели', 'сколько пикселей для печати a4', 'разрешение для печати фото', 'пиксели в сантиметры при печати', 'качество печати dpi', 'размер фото 10х15 в пикселях', 'калькулятор dpi'],
    fields: [
      { id: 'mode', label: 'Что считать', type: 'select', default: 'cm', options: [{ value: 'cm', label: 'Размер печати' }, { value: 'px', label: 'Нужные пиксели' }] },
      { id: 'w', label: 'Ширина', type: 'number', default: '3000', suffix: 'px', showIf: (v) => v.mode !== 'px' },
      { id: 'h', label: 'Высота', type: 'number', default: '2000', suffix: 'px', showIf: (v) => v.mode !== 'px' },
      { id: 'wc', label: 'Ширина отпечатка', type: 'number', default: '21', suffix: 'см', showIf: (v) => v.mode === 'px' },
      { id: 'hc', label: 'Высота отпечатка', type: 'number', default: '29.7', suffix: 'см', showIf: (v) => v.mode === 'px' },
      { id: 'dpi', label: 'Плотность печати', type: 'number', default: '300', suffix: 'DPI', slider: { min: 72, max: 600, step: 1 } },
    ],
    compute: (v) => {
      const dpi = num(v.dpi);
      if (!pos(dpi) || dpi > 5000) return e('Укажите DPI');
      const fmts: [string, number, number][] = [['10 × 15 см', 10, 15], ['A5', 14.8, 21], ['A4', 21, 29.7], ['A3', 29.7, 42], ['A2', 42, 59.4], ['Плакат 50 × 70', 50, 70]];
      const table = { title: `Нужные пиксели при ${fmt(dpi, 0)} DPI`, columns: ['Формат', 'Ширина, px', 'Высота, px'], rows: fmts.map(([n, a, b]) => [n, fmt(Math.round((a / 2.54) * dpi), 0), fmt(Math.round((b / 2.54) * dpi), 0)]) };
      if (v.mode === 'px') {
        const wc = num(v.wc), hc = num(v.hc);
        if (!pos(wc, hc)) return e('Укажите размер отпечатка');
        return { items: [{ label: 'Нужное разрешение', value: `${fmt(Math.round((wc / 2.54) * dpi), 0)} × ${fmt(Math.round((hc / 2.54) * dpi), 0)} px`, big: true }, { label: 'Мегапиксели', value: `${fmt(((wc / 2.54) * dpi * (hc / 2.54) * dpi) / 1e6, 2)} Мп` }], table };
      }
      const w = num(v.w), h = num(v.h);
      if (!pos(w, h)) return e('Укажите размер изображения в пикселях');
      const q = dpi >= 300 ? 'отличное качество' : dpi >= 200 ? 'хорошее качество' : dpi >= 150 ? 'подойдёт для плакатов' : 'заметна пикселизация';
      return { items: [{ label: `Размер печати при ${fmt(dpi, 0)} DPI`, value: `${fmt((w / dpi) * 2.54, 1)} × ${fmt((h / dpi) * 2.54, 1)} см`, big: true }, { label: 'Размер в дюймах', value: `${fmt(w / dpi, 2)} × ${fmt(h / dpi, 2)} in` }, { label: 'Мегапиксели', value: `${fmt((w * h) / 1e6, 2)} Мп` }, { label: 'Оценка', value: q }], table };
    },
  },
];

/* ================= МАТЕМАТИКА ================= */
const MATH_B: Calc[] = [
  {
    slug: 'postroenie-grafika-funkcii',
    title: 'График функции онлайн',
    h1: 'Построение графика функции онлайн',
    description: 'Постройте график любой функции y = f(x): многочлены, степени, sin, cos, ln, корни. Найдите нули, пересечение с осью y, минимум и максимум на отрезке.',
    about: 'Введите выражение с переменной x, например x^2-4 или sin(x)/x, и диапазон. Калькулятор нарисует график, найдёт корни и экстремумы на выбранном отрезке.',
    category: 'math', icon: 'LineChart', popular: true,
    keywords: ['построить график функции', 'график функции онлайн', 'построение графика y=f(x)', 'нули функции онлайн', 'график параболы онлайн', 'график синуса онлайн', 'найти корни функции', 'калькулятор функций с графиком'],
    fields: [
      { id: 'f', label: 'Функция y = f(x)', type: 'text', default: 'x^3-3x', wide: true, hint: 'Операции: + − * / ^ ( ), функции: sin cos tan sqrt ln log abs exp, константы pi и e' },
      { id: 'a', label: 'x от', type: 'number', default: '-3' },
      { id: 'b', label: 'x до', type: 'number', default: '3' },
    ],
    compute: (v) => {
      const a = num(v.a), b = num(v.b), src = (v.f ?? '').trim();
      if (!src) return e('Введите функцию, например x^2-4');
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a || b - a > 1e6) return e('Укажите диапазон: «x до» должно быть больше «x от»');
      const ev = (x: number): number => {
        try {
          const s = src.replace(/(?<![A-Za-zА-Яа-я_])x(?![A-Za-zА-Яа-я_0-9])/g, `(${x.toFixed(12)})`);
          const y = evalExpr(s);
          return Number.isFinite(y) && Math.abs(y) < 1e7 ? y : NaN;
        } catch { return NaN; }
      };
      try { evalExpr(src.replace(/(?<![A-Za-zА-Яа-я_])x(?![A-Za-zА-Яа-я_0-9])/g, '(1)')); } catch (err) { return e('Не удалось разобрать выражение: ' + (err as Error).message); }
      const N = 300, pts: Pt[] = Array.from({ length: N + 1 }, (_, i) => { const x = a + ((b - a) * i) / N; return [x, ev(x)]; });
      const ok = pts.filter(([, y]) => Number.isFinite(y));
      if (ok.length < 2) return e('На этом отрезке функция не определена');
      const roots: number[] = [];
      for (let i = 1; i < pts.length && roots.length < 8; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
        if (y0 === 0) roots.push(x0);
        else if (y0 * y1 < 0 && Math.abs(y1 - y0) < 1e5) { let lo = x0, hi = x1; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2, ym = ev(m); if (!Number.isFinite(ym)) break; if (ev(lo) * ym <= 0) hi = m; else lo = m; } roots.push((lo + hi) / 2); }
      }
      const mn = ok.reduce((p, q) => (q[1] < p[1] ? q : p)), mx = ok.reduce((p, q) => (q[1] > p[1] ? q : p)), y0 = ev(0);
      return {
        items: [
          { label: 'Нули функции', value: roots.length ? roots.map((r) => fmtSig(Number(r.toFixed(6)))).join('; ') : 'на отрезке не найдены', big: true },
          { label: 'Пересечение с осью y', value: a <= 0 && b >= 0 && Number.isFinite(y0) ? `(0; ${fmtSig(y0)})` : 'вне отрезка' },
          { label: 'Минимум на отрезке', value: `${fmtSig(mn[1])} при x ≈ ${fmtSig(Number(mn[0].toFixed(4)))}` },
          { label: 'Максимум на отрезке', value: `${fmtSig(mx[1])} при x ≈ ${fmtSig(Number(mx[0].toFixed(4)))}` },
        ],
        plot: { title: `y = ${src}`, xLabel: 'x', yLabel: 'y', series: [{ name: 'f(x)', points: pts }], marks: roots.slice(0, 6).map((r) => ({ x: r, y: 0, label: fmtSig(Number(r.toFixed(3))) })) },
        note: 'Корни найдены по смене знака функции на сетке из 300 точек: очень близкие корни и касания оси могут не обнаружиться.',
      };
    },
  },
  {
    slug: 'chisla-fibonachchi',
    title: 'Числа Фибоначчи',
    h1: 'Калькулятор чисел Фибоначчи',
    description: 'Найдите n-е число Фибоначчи (до 1000-го) точно, количество его цифр, сумму первых n чисел и убедитесь, что отношение соседних чисел стремится к золотому сечению.',
    about: 'Введите номер n — калькулятор вычислит F(n) без потери точности на больших числах, покажет таблицу первых чисел и график приближения к золотому сечению.',
    category: 'math', icon: 'Infinity',
    keywords: ['числа фибоначчи', 'калькулятор фибоначчи', 'n-е число фибоначчи', 'последовательность фибоначчи онлайн', 'золотое сечение калькулятор', 'сумма чисел фибоначчи', 'формула бине', 'фибоначчи 100 число'],
    fields: [{ id: 'n', label: 'Номер n', type: 'number', default: '50', hint: 'Целое число от 0 до 1000', slider: { min: 0, max: 200, step: 1 } }],
    compute: (v) => {
      const n = num(v.n);
      if (!Number.isInteger(n) || n < 0 || n > 1000) return e('Введите целое число от 0 до 1000');
      const F: bigint[] = [0n, 1n];
      for (let i = 2; i <= Math.max(n + 2, 30); i++) F.push(F[i - 1] + F[i - 2]);
      const val = F[n].toString(), ratio = Array.from({ length: Math.min(Math.max(n, 3), 25) }, (_, i): Pt => [i + 2, Number(F[i + 3]) / Number(F[i + 2])]), phi = (1 + Math.sqrt(5)) / 2;
      return {
        items: [
          { label: `F(${n})`, value: val.length > 40 ? val : fmt(Number(val), 0), big: true },
          { label: 'Цифр в числе', value: String(val.length) },
          { label: 'Сумма F(0)…F(n)', value: (F[n + 2] - 1n).toString().length > 40 ? (F[n + 2] - 1n).toString() : fmt(Number(F[n + 2] - 1n), 0) },
          ...(n >= 2 && n <= 300 ? [{ label: 'F(n) / F(n−1)', value: fmtSig(Number(F[n]) / Number(F[n - 1])) }, { label: 'Золотое сечение φ', value: fmtSig(phi) }] : []),
          { label: 'Чётное или нечётное', value: F[n] % 2n === 0n ? 'чётное' : 'нечётное' },
        ],
        plot: { title: 'Отношение соседних чисел → золотое сечение', xLabel: 'k', yLabel: 'F(k+1) / F(k)', series: [{ name: 'F(k+1)/F(k)', points: ratio }, { name: 'φ ≈ 1,618', points: [[ratio[0][0], phi], [ratio[ratio.length - 1][0], phi]] }] },
        table: { title: 'Первые числа', columns: ['n', 'F(n)'], rows: Array.from({ length: 21 }, (_, i) => [String(i), F[i].toString()]) },
      };
    },
  },
];

/* ================= НАУКА И ДОМ ================= */
const SCI_B: Calc[] = [
  {
    slug: 'skorost-zvuka-i-temperatura',
    title: 'Скорость звука в воздухе',
    h1: 'Скорость звука в воздухе от температуры',
    description: 'Рассчитайте скорость звука в воздухе при любой температуре, время прохождения звука на расстояние и расстояние до грозы по задержке грома. График зависимости.',
    about: 'Скорость звука растёт с температурой воздуха. Введите температуру — калькулятор найдёт скорость, а по задержке между вспышкой и громом определит удалённость грозы.',
    category: 'science', icon: 'Waves',
    keywords: ['скорость звука в воздухе', 'скорость звука при температуре', 'расстояние до грозы по грому', 'калькулятор скорости звука', 'как далеко гроза', 'время прохождения звука', 'скорость звука 20 градусов', 'формула скорости звука в газе'],
    fields: [
      { id: 't', label: 'Температура воздуха', type: 'number', default: '20', suffix: '°C', slider: { min: -50, max: 60, step: 1 } },
      { id: 'd', label: 'Расстояние до источника', type: 'number', default: '1000', suffix: 'м' },
      { id: 'dt', label: 'Задержка между вспышкой и громом', type: 'number', default: '6', suffix: 'с' },
    ],
    compute: (v) => {
      const t = num(v.t), d = num(v.d) || 0, dt = num(v.dt) || 0;
      if (!Number.isFinite(t) || t <= -273.15 || d < 0 || dt < 0) return e('Укажите температуру выше −273 °C и неотрицательные значения');
      const c = (x: number) => 331.3 * Math.sqrt(1 + x / 273.15), sp = c(t);
      return {
        items: [
          { label: 'Скорость звука', value: `${fmt(sp, 1)} м/с (${fmt(sp * 3.6, 0)} км/ч)`, big: true },
          { label: `Звук пройдёт ${fmt(d, 0)} м за`, value: `${fmt(d / sp, 2)} с` },
          { label: `Гроза удалена при задержке ${fmt(dt, 1)} с`, value: `${fmt((sp * dt) / 1000, 2)} км` },
          { label: 'Число Маха 1 равно', value: `${fmt(sp * 3.6, 0)} км/ч` },
        ],
        plot: { title: 'Скорость звука и температура', xLabel: '°C', yLabel: 'м/с', series: [{ name: 'Скорость', points: Array.from({ length: 23 }, (_, i): Pt => [-50 + i * 5, c(-50 + i * 5)]) }], marks: [{ x: t, y: sp, label: 'сейчас' }] },
        note: 'Формула для сухого воздуха; влажность увеличивает скорость звука совсем немного. В воде звук распространяется примерно в 4,5 раза быстрее.',
      };
    },
  },
];
const HOME_B: Calc[] = [
  {
    slug: 'vremya-nagreva-vody',
    title: 'Время нагрева воды',
    h1: 'Сколько времени нагревается вода: чайник, бойлер, кастрюля',
    description: 'Рассчитайте, за какое время нагреется вода до нужной температуры при заданной мощности и КПД, сколько энергии и денег это потребует. График нагрева.',
    about: 'Нужная энергия равна Q = c·m·ΔT. Калькулятор делит её на полезную мощность нагревателя и показывает время, расход электричества и стоимость.',
    category: 'home', icon: 'Thermometer',
    keywords: ['время нагрева воды', 'сколько нагревается вода в чайнике', 'расчёт времени нагрева бойлера', 'сколько электричества на нагрев воды', 'мощность чайника и время кипячения', 'нагрев воды калькулятор', 'сколько стоит вскипятить воду', 'энергия на нагрев воды'],
    fields: [
      { id: 'v', label: 'Объём воды', type: 'number', default: '1.7', suffix: 'л', slider: { min: 0.1, max: 200, step: 0.1 } },
      { id: 't0', label: 'Начальная температура', type: 'number', default: '20', suffix: '°C' },
      { id: 't1', label: 'Нужная температура', type: 'number', default: '100', suffix: '°C' },
      { id: 'p', label: 'Мощность нагревателя', type: 'number', default: '2200', suffix: 'Вт' },
      { id: 'eff', label: 'КПД', type: 'number', default: '90', suffix: '%', hint: 'Чайник — 85–95 %, кастрюля на плите — 40–70 %' },
      { id: 'tar', label: 'Тариф', type: 'number', default: '6', suffix: '₽/кВт·ч' },
    ],
    compute: (v) => {
      const L = num(v.v), t0 = num(v.t0), t1 = num(v.t1), p = num(v.p), eff = num(v.eff), tar = num(v.tar) || 0;
      if (!pos(L, p, eff) || eff > 100 || !Number.isFinite(t0) || !Number.isFinite(t1) || tar < 0) return e('Укажите объём, температуры, мощность и КПД');
      if (t1 <= t0) return e('Нужная температура должна быть выше начальной');
      const Q = L * 4186 * (t1 - t0), P = p * (eff / 100), sec = Q / P, kwh = Q / (eff / 100) / 3.6e6;
      return {
        items: [
          { label: 'Время нагрева', value: `${Math.floor(sec / 60)} мин ${Math.round(sec % 60)} с`, big: true },
          { label: 'Энергия на нагрев воды', value: `${fmt(Q / 3.6e6, 3)} кВт·ч` },
          { label: 'Потребление из сети', value: `${fmt(kwh, 3)} кВт·ч` },
          { label: 'Стоимость', value: money(kwh * tar) },
          { label: 'Скорость нагрева', value: `${fmt((t1 - t0) / (sec / 60), 1)} °C в минуту` },
        ],
        plot: { title: 'Температура воды', xLabel: 'секунд', yLabel: '°C', series: [{ name: 'Температура', points: [[0, t0], [sec, t1]] }], marks: [{ x: sec, y: t1, label: `${Math.round(sec)} с` }] },
        note: 'Теплоёмкость воды принята 4186 Дж/(кг·°C). На высоте и при накипи время нагрева заметно растёт.',
      };
    },
  },
];

const ALL11: Calc[] = [...FIN_B, ...TAX_B, ...HEALTH_B, ...PETS_B, ...SPORT_B, ...COOK_B, ...CRYPTO_B, ...EDU_B, ...BUS_B, ...CONS_B, ...TOOLS_B, ...MATH_B, ...SCI_B, ...HOME_B];

/* ================= SEO-ТЕКСТЫ ================= */
type Extra = Pick<Calc, 'article' | 'formula' | 'faq'>;
const TEXT: Record<string, Extra> = {
  'byudzhet-50-30-20': {
    formula: 'Обязательные = доход × 50 %; желания = доход × 30 %; накопления = доход × 20 %; накопления за n месяцев = взнос × ((1 + i)ⁿ − 1) / i',
    article: [
      'Правило 50/30/20 — простая схема распределения дохода, которую популяризировали Элизабет Уоррен и Амелия Уоррен Тьяги в книге 2005 года. Половина денег идёт на обязательные расходы: жильё, еду, транспорт, коммунальные платежи и кредиты. Тридцать процентов — на желания, а двадцать — на накопления и погашение долгов сверх минимального платежа.',
      'Пример: при доходе 90 000 ₽ в месяц на обязательные траты выделяется 45 000 ₽, на желания — 27 000 ₽, а откладывать нужно 18 000 ₽. Если вкладывать их под 10 % годовых, за 10 лет накопится около 3,69 млн ₽. Фактические данные в калькуляторе показывают, насколько ваши траты отличаются от ориентира: при накоплениях 8 000 ₽ вы откладываете лишь 8,9 % дохода.',
      'График сравнивает два сценария: накопления по правилу и накопления в том виде, как вы откладываете сейчас. Разрыв между линиями наглядно показывает цену недостающих процентов: через 10 лет он составляет миллионы рублей благодаря сложному проценту. Поэтому лучше начинать откладывать раньше, пусть даже небольшую сумму.',
      'Правило — ориентир, а не закон. В дорогих городах обязательные расходы легко достигают 60–70 % дохода, и тогда разумно сдвигать доли, например, 60/20/20. Главное — сохранять ненулевые накопления и держать расходы на желания под контролем, иначе они незаметно вытесняют будущие цели.',
      'Чтобы схема работала, автоматизируйте накопления: настройте перевод на отдельный счёт в день зарплаты. Расходы за месяц записывайте или смотрите в банковском приложении, а раз в квартал сверяйтесь с калькулятором. Если обязательные траты выросли, сокращайте желания, а не накопления.',
    ],
    faq: [
      { q: 'Что относится к обязательным расходам?', a: 'Аренда или ипотека, коммунальные услуги, еда дома, транспорт до работы, связь, страховки и минимальные платежи по кредитам. Всё, без чего вы не можете обойтись, не меняя образ жизни.' },
      { q: 'Что делать, если на накопления не остаётся 20 %?', a: 'Начните с 5–10 % и повышайте долю при каждом росте дохода. Параллельно проверьте желания и подписки: часто 5–10 % расходов удаётся перераспределить без потери качества жизни.' },
      { q: 'Куда относить погашение кредитов?', a: 'Минимальные платежи по кредитам входят в обязательные расходы, а досрочные платежи сверх графика можно считать накоплениями: они уменьшают процентные расходы и работают как инвестиция.' },
    ],
  },
  'indeksaciya-zarplaty-i-inflyaciya': {
    formula: 'Номинальная = зарплата × (1 + рост)ⁿ; реальная = номинальная / (1 + инфляция)ⁿ; изменение = реальная / исходная − 1',
    article: [
      'Рост зарплаты на бумаге не всегда означает рост благосостояния: если цены растут быстрее доходов, покупательная способность падает. Калькулятор сравнивает номинальную зарплату и реальную, то есть пересчитанную в сегодняшние деньги с учётом инфляции.',
      'Пример: зарплата 100 000 ₽ растёт на 6 % в год, а инфляция составляет 8 %. Через 10 лет вы будете получать 179 085 ₽, но в сегодняшних ценах это только 82 951 ₽. Реальный доход снизился на 17 %, хотя номинально вы получаете почти вдвое больше.',
      'График показывает две линии: номинальную зарплату и реальную. Если реальная линия идёт вниз, значит индексация отстаёт от цен. Чтобы просто сохранить уровень жизни, зарплата должна расти минимум на размер инфляции, а для настоящего роста дохода — быстрее.',
      'Используйте калькулятор в разговоре о повышении: покажите руководителю, сколько вы теряете без индексации, и назовите конкретный процент. Помните, что личная инфляция может отличаться от официальной: у семей с детьми и ипотекой она часто выше, чем средняя по стране.',
      'Для долгосрочного планирования учитывайте инфляцию при расчёте пенсионных накоплений и целей. Сумма, которая сегодня кажется достаточной, через 20 лет может обесцениться вдвое. Поэтому накопления должны приносить доходность не ниже инфляции, а лучше выше неё.',
    ],
    faq: [
      { q: 'Что такое реальная зарплата?', a: 'Это зарплата, пересчитанная в цены базового периода с учётом инфляции. Она показывает, сколько товаров и услуг можно купить на доход, а не просто сколько рублей вы получаете.' },
      { q: 'На сколько нужно повышать зарплату, чтобы не терять в доходе?', a: 'Минимум на уровень инфляции. При инфляции 8 % зарплата должна расти на 8 % в год, чтобы реальный доход остался прежним, а для роста — выше этого значения.' },
      { q: 'Какую инфляцию вводить в калькулятор?', a: 'Подойдёт официальная инфляция Росстата или ожидаемая средняя за период. Для консервативного расчёта берите чуть большее значение, учитывая свои расходы на жильё, продукты и услуги.' },
    ],
  },
  'pogashenie-dolgov-lavina-snezhnyj-com': {
    formula: 'Каждый месяц: проценты = остаток × ставка / 12; минимальные платежи по всем долгам; остаток бюджета — на приоритетный долг (лавина — с наибольшей ставкой, снежный ком — с наименьшим остатком)',
    article: [
      'Когда у человека несколько кредитов и карт, возникает вопрос: какой долг гасить в первую очередь. Два популярных метода — лавина и снежный ком. Лавина направляет все свободные деньги на долг с самой высокой ставкой, а снежный ком — на долг с самым маленьким остатком.',
      'Лавина математически выгоднее: вы быстрее избавляетесь от самых дорогих процентов и платите банкам меньше. В примере калькулятора с тремя долгами лавина закрывает все кредиты за 27 месяцев с переплатой 155 346 ₽, а снежный ком — за 28 месяцев с переплатой 172 599 ₽. Разница составляет около 17 тысяч рублей.',
      'Снежный ком даёт психологический эффект: маленький долг закрывается быстро, число платежей уменьшается, мотивация растёт. Исследования поведения показывают, что многие люди чаще доводят план до конца именно при таком подходе, хотя он стоит немного дороже.',
      'Оба метода требуют постоянного бюджета на долги: когда один кредит закрыт, его платёж не уходит в расходы, а переносится на следующий. Именно этот «перекат» и ускоряет выплату. График остатка показывает, как быстро падает общий долг по каждому методу.',
      'Перед стартом проверьте возможность рефинансирования: объединение кредитов под меньшую ставку иногда выгоднее любого порядка погашения. Не берите новых долгов в период выплаты, а все непредвиденные поступления направляйте на досрочное погашение.',
    ],
    faq: [
      { q: 'Какой метод выбрать: лавину или снежный ком?', a: 'Если важна экономия, выбирайте лавину: она минимизирует проценты. Если нужна мотивация и быстрые победы, подойдёт снежный ком. Калькулятор показывает разницу в деньгах и сроке по вашим данным.' },
      { q: 'Что делать, если бюджета не хватает на минимальные платежи?', a: 'Свяжитесь с банками о реструктуризации или кредитных каникулах, подумайте о рефинансировании и сокращении расходов. Минимальные платежи нужно вносить обязательно, иначе начнут расти штрафы и долг.' },
      { q: 'Можно ли гасить досрочно без штрафов?', a: 'По потребительским кредитам в России досрочное погашение допускается без штрафов, но нужно заранее уведомить банк. Уточните порядок: уменьшение срока или платежа влияет на итоговую переплату.' },
    ],
  },
  'pribyl-ot-sdelki-s-akciyami': {
    formula: 'Прибыль = продажа × (1 − комиссия) − покупка × (1 + комиссия); налог = max(0, прибыль) × ставка; цена безубыточности = цена покупки × (1 + комиссия) / (1 − комиссия)',
    article: [
      'Результат сделки с акциями складывается из разницы цен, комиссий брокера и налога. Многие начинающие инвесторы смотрят только на разницу между покупкой и продажей, но комиссии за две сделки и налог заметно уменьшают итог. Калькулятор считает всё сразу.',
      'Пример: куплено 400 акций по 250 ₽ и продано по 295 ₽, комиссия брокера 0,05 % за сделку. Прибыль до налога составит 17 891 ₽, налог 13 % — 2 326 ₽, а на руки останется 15 565 ₽ — доходность 15,56 % после всех расходов. Комиссии за две сделки обошлись в 109 ₽.',
      'Точка безубыточности показывает цену продажи, при которой сделка не приносит ни прибыли, ни убытка. Из-за комиссий она чуть выше цены покупки: в примере — 250,25 ₽. Чем выше комиссия и чаще вы торгуете, тем дальше эта точка от цены входа, поэтому активным трейдерам важен тариф брокера.',
      'График показывает результат после налога при разных ценах продажи — от −30 % до +30 % от цены покупки. Перелом линии в нулевой точке происходит из-за налога: убыток не облагается, а прибыль уменьшается на 13 или 15 %. Красная точка — ваша сделка.',
      'Расчёт упрощённый: убытки прошлых лет, которые можно зачесть, и льгота на долгосрочное владение бумагами более трёх лет не учитываются. Для точной суммы налога ориентируйтесь на справку брокера, который обычно сам удерживает НДФЛ при выводе денег.',
    ],
    faq: [
      { q: 'Какой налог платят с прибыли от продажи акций?', a: 'Резиденты платят НДФЛ 13 % с дохода до 2,4 млн ₽ в год и 15 % с суммы выше этого порога. Налог удерживает брокер при выводе денег или в конце года.' },
      { q: 'Что такое цена безубыточности?', a: 'Это цена продажи, при которой сделка покрывает комиссии за покупку и продажу. Если продать акции ниже, вы получите убыток, даже если цена выросла относительно покупки.' },
      { q: 'Можно ли уменьшить налог убытками?', a: 'Да, убытки по другим сделкам с ценными бумагами уменьшают налогооблагаемую прибыль, а брокер может переносить их на следующие годы. Для точных цифр смотрите отчёт брокера и декларацию.' },
    ],
  },
  'standartnyj-vychet-na-detej': {
    formula: 'Вычет в месяц = вычет на 1-го + вычет на 2-го + вычет на 3-го и следующих × (n − 2); экономия = вычет × ставка НДФЛ × месяцев до лимита дохода',
    article: [
      'Стандартный налоговый вычет на детей уменьшает налоговую базу по НДФЛ, а значит, увеличивает зарплату на руки. Его предоставляет работодатель по заявлению сотрудника и копиям документов о детях. Вычет действует, пока доход с начала года нарастающим итогом не превысит установленный лимит.',
      'Размер вычета зависит от очерёдности ребёнка: 1 400 ₽ на первого, 2 800 ₽ на второго и 6 000 ₽ на третьего и каждого следующего ребёнка в месяц. При двух детях вычет составляет 4 200 ₽ в месяц. При ставке НДФЛ 13 % экономия — 546 ₽ в месяц, то есть вы платите на столько меньше налога.',
      'Лимит дохода — 450 000 ₽ нарастающим итогом с начала года. Пример: при зарплате 60 000 ₽ в месяц лимит достигается к августу, поэтому вычет действует семь месяцев, и экономия за год составит 3 822 ₽. При зарплате до 37 500 ₽ вычет будет действовать весь год.',
      'Если работодатель не предоставил вычет вовремя, его можно получить через налоговую инспекцию по декларации 3-НДФЛ за прошедший год. Обратиться можно в течение трёх лет. Вычет предоставляется обоим родителям, а один родитель может передать другому право на вычет.',
      'Суммы и лимит меняются законодательно, поэтому они вынесены в редактируемые поля. Проверяйте актуальные значения на сайте налоговой службы. Для детей-инвалидов действуют повышенные размеры вычета, их можно ввести вручную в полях калькулятора.',
    ],
    faq: [
      { q: 'До какого возраста ребёнка действует вычет?', a: 'Вычет предоставляется на детей до 18 лет, а на очных студентов, аспирантов и ординаторов — до 24 лет. Он действует с месяца рождения ребёнка и до конца года, в котором достигнут возраст.' },
      { q: 'Как получить вычет на детей?', a: 'Напишите заявление работодателю и приложите свидетельства о рождении детей. Если вычет не предоставляли, подайте декларацию 3-НДФЛ в налоговую и получите возврат переплаченного налога.' },
      { q: 'Что делать, если вычет не предоставили вовремя?', a: 'Подайте декларацию 3-НДФЛ с документами о доходах и детях. Налоговая вернёт излишне удержанный налог за прошлые годы, но не более чем за три последних года.' },
    ],
  },
  'prognoz-vesa-po-nedelyam': {
    formula: 'Расход = (10 × вес + 6,25 × рост − 5 × возраст ± поправка) × коэффициент активности; изменение веса за неделю = (калорийность − расход) × 7 / 7700',
    article: [
      'Вес меняется, когда калорийность рациона отличается от расхода энергии. Расход мы оцениваем по формуле Миффлина — Сан-Жеора: она учитывает пол, возраст, рост и вес, а коэффициент активности добавляет затраты на движение. Килограмм жира условно соответствует примерно 7 700 килокалориям.',
      'Главная особенность калькулятора: расход пересчитывается каждую неделю по новому весу. По мере похудения организму нужно меньше энергии, поэтому дефицит калорий постепенно уменьшается, а график выпрямляется. Простые прикидки «килограмм в неделю» этого не учитывают и завышают результат.',
      'Пример: женщина 32 лет, рост 170 см, вес 78 кг, лёгкая активность и рацион 1 900 ккал. Её расход 2 092 ккал, дефицит 192 ккал в день, и за 12 недель вес снизится примерно на 2 кг. Чтобы идти быстрее, можно увеличить активность, но резкое урезание рациона вредно.',
      'Поэтому у калькулятора есть ограничения: он не рассчитывает рацион ниже безопасного минимума и дефицит больше четверти от расхода. Безопасный темп снижения веса — в среднем 0,3–0,7 кг в неделю, у людей с большим весом на старте допустимо чуть больше.',
      'Реальный вес колеблется на 1–2 кг из-за воды, соли, цикла и содержимого кишечника, поэтому оценивайте динамику по среднему за неделю. Если вес стоит несколько недель, пересчитайте расход, проверьте точность учёта калорий и обсудите план с врачом при любых хронических состояниях.',
    ],
    faq: [
      { q: 'Сколько калорий нужно, чтобы потерять килограмм?', a: 'Условно около 7 700 ккал дефицита, но это оценка: состав потерянной массы и расход энергии меняются. Поэтому калькулятор пересчитывает вес и расход каждую неделю, а не по единой формуле.' },
      { q: 'Какая скорость похудения безопасна?', a: 'Обычно 0,3–0,7 кг в неделю или до 1 % массы тела. Более быстрое снижение чаще приводит к потере мышц и срывам, а при проблемах со здоровьем требует контроля врача.' },
      { q: 'Почему вес стоит на месте при дефиците?', a: 'Организм задерживает воду, расход снижается по мере похудения, а учёт калорий часто неточен. Оценивайте тенденцию за 2–3 недели по среднему весу, а не по ежедневным колебаниям.' },
    ],
  },
  'stoimost-soderzhaniya-pitomca': {
    formula: 'Расходы в год = корм × 12 + ветеринар + груминг + аксессуары + страховка; за жизнь = покупка + расходы в год × срок жизни',
    article: [
      'Заводя питомца, многие считают только покупку, но основные расходы начинаются после неё и длятся весь срок жизни животного. Корм, ветеринарные услуги, груминг, лежанки, игрушки и непредвиденные ситуации складываются в сумму, сравнимую с автомобилем или небольшой квартирой.',
      'Пример: покупка и обустройство — 30 000 ₽, корм 3 500 ₽ в месяц, ветеринар 12 000 ₽ в год, груминг 6 000 ₽, аксессуары 5 000 ₽ и резерв на непредвиденное 8 000 ₽. Годовые расходы составят 73 000 ₽ (около 6 083 ₽ в месяц, 200 ₽ в день), а за 13 лет жизни — почти миллион рублей.',
      'Диаграмма показывает структуру расходов: корм обычно занимает от трети до половины бюджета, ветеринар — ещё около четверти. График нарастающих затрат показывает, как стоимость растёт линейно со временем, а стартовые расходы создают смещение вверх.',
      'Расходы зависят от вида и размера питомца: крупная собака ест больше и дороже лечится, чем кошка или кролик. Породистые животные чаще нуждаются в профилактике и специальном питании. Учитывайте и скрытые траты: передержку на время отпуска, дрессировку, смену корма и стерилизацию.',
      'Чтобы не оказаться в ситуации, когда на лечение нет денег, заведите отдельный резервный фонд размером в несколько месячных бюджетов питомца или оформите страховку. Серьёзные операции и уход в старости могут стоить десятки тысяч рублей, и лучше быть к этому готовым заранее.',
    ],
    faq: [
      { q: 'Сколько в среднем стоит содержать кошку или собаку?', a: 'Это сильно зависит от региона, породы и размера. Реалистичный ориентир — от 3 до 10 тысяч рублей в месяц, а у крупных пород или при болезнях расходы заметно выше.' },
      { q: 'Какие расходы на питомца самые большие?', a: 'Как правило, корм и ветеринарное обслуживание. Корм — постоянная статья, а лечение приходится на непредсказуемые периоды и может превышать годовой бюджет на еду.' },
      { q: 'Нужна ли страховка для питомца?', a: 'Страховка полезна для дорогих пород и возрастных животных, когда возможны операции. Она не заменяет вакцинацию и профилактику, но защищает от крупных единовременных трат.' },
    ],
  },
  'prognoz-vremeni-po-formule-ridzhela': {
    formula: 'T₂ = T₁ × (D₂ / D₁)^k, где k ≈ 1,06; темп = время / дистанция',
    article: [
      'Формула Ригеля — простой способ оценить результат на другой дистанции, зная время на известной. Её предложил инженер Пит Ригель в 1977 году: время растёт быстрее, чем дистанция, поэтому показатель степени больше единицы и равен примерно 1,06.',
      'Пример: вы пробежали 10 км за 50 минут (темп 5:00 на км). Прогноз на полумарафон (21,0975 км) — 1 час 50 минут 19 секунд при среднем темпе 5:14. Темп замедляется, потому что на длинной дистанции накапливается усталость, а запасы гликогена ограничены.',
      'Таблица справа показывает прогноз для стандартных дистанций от 1 км до марафона, а график — зависимость времени от дистанции. Красная точка отмечает ваш реальный результат: прогнозная линия обязательно проходит через неё.',
      'Прогноз тем точнее, чем ближе дистанции друг к другу и чем лучше вы подготовлены к длинной. Для перехода с 5 км на марафон формула оптимистична, потому что не учитывает специфику длительной нагрузки. Новичкам лучше увеличить показатель до 1,07–1,10.',
      'Используйте прогноз для выбора целевого темпа: бегите первые километры чуть медленнее среднего и не стартуйте по темпу короткой дистанции. Результат берите свежий, показанный в соревновательном режиме — домашние пробежки обычно дают заниженную оценку формы.',
    ],
    faq: [
      { q: 'Насколько точна формула Ригеля?', a: 'Для близких дистанций (например, 10 км и полумарафон) точность хорошая — в пределах 2–3 %. Для марафона из 5 км прогноз оптимистичен, поэтому показатель степени стоит повысить.' },
      { q: 'Какой показатель степени выбрать?', a: 'Стандартное значение 1,06 подходит опытным бегунам. Начинающим и тем, кто бегает мало километров в неделю, лучше брать 1,07–1,10, чтобы прогноз не получился слишком быстрым.' },
      { q: 'Можно ли применять формулу к плаванию или велосипеду?', a: 'Для других видов спорта показатели иные и зависят от дисциплины. Формула Ригеля разработана для бега, но близкие по логике расчёты используются и в плавании с другим коэффициентом.' },
    ],
  },
  'progressiya-vesov-v-trenazhke': {
    formula: 'Вес недели = предыдущий × (1 + прибавка) или + шаг в кг; разгрузка = 90 % от рабочего; макс. на 1 повтор по Эпли = вес × (1 + повторения / 30)',
    article: [
      'Прогрессивная перегрузка — основной принцип силовых тренировок: чтобы мышцы росли, нагрузка должна постепенно увеличиваться. Калькулятор помогает превратить это в конкретный план весов на каждую неделю, чтобы вы не гадали, сколько добавлять.',
      'Прибавку можно задавать в процентах или в килограммах. Проценты удобнее для базовых упражнений с разным стартовым весом, а килограммы — для изолирующих движений и небольших блинов. Результат округляется до шага ваших блинов, чтобы вес можно было набрать на штанге физически.',
      'Пример: старт 60 кг, прибавка 2,5 % в неделю и разгрузка каждую четвёртую неделю. К двенадцатой неделе рабочий вес составит 72,5 кг (рост на 20,8 %), а расчётный максимум на один повтор — около 84,6 кг. На графике видны «провалы» разгрузочных недель — они нужны для восстановления.',
      'Разгрузка снижает вес примерно до 90 % от рабочего и позволяет организму накопить силы, суставам и связкам — восстановиться. Многие тренеры вставляют её каждые 3–6 недель. Если вы чувствуете усталость раньше, делайте разгрузку по самочувствию.',
      'Прибавка 2–3 % в неделю реальна лишь для новичков. У опытных атлетов рост замедляется до нескольких процентов в месяц, а то и в год. Если вы не выполняете запланированные повторения, не форсируйте: повторите неделю с тем же весом или уменьшите шаг.',
    ],
    faq: [
      { q: 'Как часто нужно увеличивать вес?', a: 'Новички могут прибавлять вес каждую тренировку или неделю, опытные — раз в 2–4 недели. Ориентир: увеличивайте, когда уверенно выполняете все повторения во всех подходах с хорошей техникой.' },
      { q: 'Что такое разгрузочная неделя?', a: 'Это неделя с уменьшенным весом или объёмом, обычно 80–90 % от рабочего. Она снижает накопленную усталость и позволяет вернуться к прогрессу без травм и застоя.' },
      { q: 'По какой формуле считается максимум на один повтор?', a: 'Используется формула Эпли: вес × (1 + повторения / 30). Это оценка: для подходов до десяти повторений она достаточно точна, а для длинных подходов даёт большую погрешность.' },
    ],
  },
  'stoimost-porcii-bluda': {
    formula: 'Себестоимость порции = (продукты + прочие расходы) / число порций; цена порции = продукты на порцию / целевой фудкост; фудкост = продукты на порцию / цена',
    article: [
      'Себестоимость порции показывает, сколько денег вы тратите на приготовление одного блюда. Для домашней кухни это способ сравнить готовку с доставкой, а для небольшого кафе или самозанятого кулинара — основа ценообразования и контроля прибыли.',
      'Пример: блюдо из мяса, гарнира, овощей, соуса и прочих продуктов обошлось в 665 ₽, плюс 35 ₽ на газ и упаковку — всего 700 ₽ на 4 порции. Себестоимость порции — 175 ₽, из них продукты — 166 ₽. Диаграмма показывает, какая статья затрат занимает больше всего.',
      'В общепите ключевой показатель — фудкост: доля стоимости продуктов в цене блюда. Ориентир 25–35 %. При фудкосте 30 % цена порции из примера должна быть около 554 ₽. Если вы продаёте блюдо за 350 ₽, фудкост достигает 47,5 %, и это уже тревожный сигнал.',
      'Чтобы снизить себестоимость, используйте сезонные продукты, закупайте крупными партиями, считайте потери при обработке (очистка, усушка) и следите за размером порции. Иногда достаточно заменить один дорогой ингредиент или поменять соус, чтобы вернуть маржу.',
      'Не забывайте, что себестоимость продуктов — не вся себестоимость блюда. В кафе есть ещё зарплата, аренда, налоги и амортизация, поэтому фудкост 30 % не означает прибыль 70 %. Для расчёта прибыльности используйте дополнительно калькуляторы маржи и точки безубыточности.',
    ],
    faq: [
      { q: 'Что такое фудкост?', a: 'Фудкост — это доля стоимости продуктов в цене блюда, выраженная в процентах. В большинстве заведений его держат на уровне 25–35 %, чтобы хватало на зарплату, аренду и налоги.' },
      { q: 'Как рассчитать цену блюда?', a: 'Разделите стоимость продуктов на порцию на целевой фудкост. Например, продукты на 150 ₽ при фудкосте 30 % дают цену 500 ₽. Затем проверьте цену по рынку и конкурентам.' },
      { q: 'Нужно ли учитывать потери при приготовлении?', a: 'Да: очистка, усушка и обрезки уменьшают выход продукта. Учитывайте цену за годную часть, иначе себестоимость будет занижена. Для мяса и рыбы потери легко достигают 20–40 %.' },
    ],
  },
  'kalkulyator-stejkinga': {
    formula: 'Баланс = монеты × (1 + APR × (1 − комиссия) / n)^(n × t); без реинвеста: монеты × (1 + APR × (1 − комиссия) × t); APY = (1 + APR / n)ⁿ − 1',
    article: [
      'Стейкинг — это блокировка криптовалюты в сети с механизмом Proof-of-Stake в обмен на награды. Вы помогаете сети подтверждать блоки, а взамен получаете проценты в той же монете. Калькулятор показывает, сколько монет накопится за выбранный срок.',
      'Годовая ставка (APR) обычно указывается без учёта реинвестирования. Если награды автоматически добавляются к балансу, работает сложный процент, и реальная доходность (APY) оказывается выше. Пример: при APR 8 % и ежедневном начислении с комиссией валидатора 10 % итоговая доходность — 7,46 % годовых.',
      'Пример расчёта: 1 000 монет под 8 % на 24 месяца дадут 1 154,87 монеты, то есть награды составят 154,87 монеты. При цене 2,5 $ это 387 $ дохода. График показывает рост баланса по месяцам: линия слегка изгибается вверх благодаря реинвестированию.',
      'Не путайте доходность в монетах с доходностью в деньгах. Если цена монеты упадёт на 30 %, награды в монетах не спасут стоимость вложений. К тому же в стейкинге бывают периоды блокировки, комиссии платформы и риск слэшинга — штрафа за ошибки валидатора.',
      'Выбирайте проверенных валидаторов и платформы, диверсифицируйте и не вкладывайте деньги, потеря которых для вас критична. Помните и о налогах: награды за стейкинг в России считаются доходом, и порядок их учёта нужно уточнять у налогового консультанта.',
    ],
    faq: [
      { q: 'Чем отличается APR от APY?', a: 'APR — годовая ставка без учёта реинвестирования, APY — доходность с учётом сложного процента. При ежедневном начислении APY всегда немного выше APR, и разница растёт с ростом ставки.' },
      { q: 'Какие риски у стейкинга?', a: 'Падение цены монеты, ошибки валидатора со штрафом (слэшинг), блокировка средств на период вывода и риски платформы. Высокая ставка часто означает более высокий риск.' },
      { q: 'Как облагаются доходы от стейкинга?', a: 'Порядок налогообложения зависит от законодательства и способа получения наград. В России доход обычно учитывается по рыночной стоимости на дату получения, детали лучше уточнять у специалиста.' },
    ],
  },
  'nepostoyannyj-ubytok-impermanent-loss': {
    formula: 'IL = 2√k / (1 + k) − 1, где k — отношение новой цены к старой; стоимость в пуле = вклад × √k; хранение = вклад × (1 + k) / 2',
    article: [
      'Impermanent loss, или непостоянные потери, возникают у поставщика ликвидности в пуле автоматического маркет-мейкера. Когда цена одного токена относительно другого меняется, пул перебалансирует вашу долю, и в итоге вы имеете меньше стоимости, чем если бы просто хранили токены.',
      'Потери называют непостоянными, потому что они исчезают, если цена вернётся к исходной. Но если вы выводите ликвидность при изменённой цене, потери становятся реальными. Формула проста: при росте цены вдвое потеря составляет около 5,7 %, при росте в четыре раза — 20 %.',
      'Пример: вклад 10 000 $, цена токена выросла на 100 %. При хранении токенов вы имели бы 15 000 $, а доля в пуле стоит 14 142 $: потеря 5,72 %. Комиссии пула при доходности 20 % годовых за 90 дней добавят 493 $, и итог оказывается на 365 $ хуже простого хранения.',
      'График показывает зависимость потерь от изменения цены: чем сильнее цена уходит в любую сторону, тем больше потери. Для токенов, цены которых движутся вместе (например, две стейблкоин-пары), потери минимальны, поэтому такие пулы считаются безопаснее.',
      'Перед входом в пул сравните ожидаемую доходность от комиссий с возможными потерями при волатильности. Если комиссии за срок не покрывают потери, лучше хранить токены. Учитывайте также риск смарт-контракта и комиссии за вход и выход, которые калькулятор не включает.',
    ],
    faq: [
      { q: 'Когда impermanent loss становится постоянным?', a: 'В момент вывода ликвидности при цене, отличающейся от начальной. Если цена вернётся к исходной до вывода, потери исчезнут, и вы сохраните все заработанные комиссии.' },
      { q: 'Как уменьшить непостоянные потери?', a: 'Выбирайте пары коррелирующих активов, например стейблкоин с другим стейблкоином, или пулы с высокими комиссиями, которые компенсируют потери. Также помогают более короткие сроки и контроль цены.' },
      { q: 'Всегда ли выгоднее хранить токены, чем предоставлять ликвидность?', a: 'Нет, если комиссии пула за период превышают потери, предоставление ликвидности выгоднее. Калькулятор сравнивает результат пула с учётом комиссий и результат простого хранения.' },
    ],
  },
  'kalkulyator-gpa': {
    formula: 'GPA = Σ (балл оценки × кредиты предмета) / Σ кредитов; шкала: A = 4,0, B = 3,0, C = 2,0, D = 1,0, F = 0',
    article: [
      'GPA (Grade Point Average) — средний балл успеваемости по шкале от 0 до 4,0, принятый в американских, канадских и многих международных вузах. Его используют при поступлении, на конкурсы стипендий и при трудоустройстве за рубежом, поэтому важно уметь считать его правильно.',
      'Каждой буквенной оценке соответствует число баллов: A — 4,0, B — 3,0, C — 2,0, D — 1,0, F — 0, а знаки плюс и минус добавляют или убирают около 0,3. Чтобы получить взвешенный GPA, балл умножают на кредиты (часы) предмета и делят сумму на общее число кредитов.',
      'Пример: шесть предметов с оценками A, B+, A−, B, C+ и A и кредитами 4, 3, 3, 4, 2 и 3. Сумма баллов, умноженных на кредиты, равна 65,6, сумма кредитов — 19, и GPA составляет 3,45. Простое среднее оценок даёт 3,38: разница связана с тем, что предметы с большим числом кредитов весят больше.',
      'Столбчатая диаграмма показывает баллы по предметам, а круговая — вклад каждого предмета в общую сумму. Видно, какой курс сильнее всего тянет средний балл вниз, и где повышение оценки даст наибольший эффект. Таблица детализирует расчёт построчно.',
      'Российские оценки не всегда переводятся по фиксированной таблице: многие вузы используют собственные шкалы, а при поступлении за границу оценки часто переводят через специальные сервисы или по правилам приёмной комиссии. Для предварительной прикидки подойдёт соответствие 5 → 4,0, 4 → 3,0, 3 → 2,0.',
    ],
    faq: [
      { q: 'Что такое взвешенный GPA?', a: 'Это средний балл, в котором оценки по предметам учитываются пропорционально кредитам. Предмет на 4 кредита влияет на итог сильнее, чем предмет на 2 кредита, что отражает учебную нагрузку.' },
      { q: 'Как перевести российские оценки в GPA?', a: 'Ориентировочно 5 соответствует 4,0, 4 — 3,0, 3 — 2,0, но точный перевод зависит от вуза и приёмной комиссии. Для поступления используйте требования конкретного университета.' },
      { q: 'Какой GPA считается хорошим?', a: 'Для большинства программ хороший GPA начинается от 3,0, для сильных университетов обычно нужно 3,5 и выше. Однако требования зависят от специальности, страны и вуза.' },
    ],
  },
  'krivaya-zabyvaniya-ebbinghausa': {
    formula: 'Память: R(t) = e^(−t / S); интервал до повторения = −S × ln(целевой уровень); после повторения S = S × коэффициент',
    article: [
      'Кривая забывания описывает, как быстро мы теряем только что выученную информацию. Её исследовал немецкий психолог Герман Эббингауз: без повторения большая часть материала забывается за первые сутки, а затем скорость забывания замедляется. Кривую хорошо описывает экспонента R = e^(−t/S).',
      'Параметр S — прочность памяти в днях. Чем больше S, тем медленнее забывание. Каждое повторение увеличивает прочность в несколько раз, поэтому интервалы между повторениями можно постепенно увеличивать. Это и есть идея интервальных повторений, на которой построены Anki и система Лейтнера.',
      'Пример: при прочности 3 дня и целевом уровне 70 % первое повторение нужно примерно через 1,1 дня, следующее — через 3,7 дня после изучения, затем на 10-й и 27-й день. Всего за 60 дней потребуется лишь четыре повторения, чтобы держать материал в памяти.',
      'График сравнивает две линии: память с повторениями (пилообразная) и без них (плавное снижение до нуля). Видно, что без повторений через 7 дней в памяти остаётся около 10 % материала, а с повторениями уровень поддерживается выше 70 %.',
      'Модель упрощённая: реальная скорость забывания зависит от сложности материала, осмысленности, сна и эмоций. Настройте параметры под себя: для лёгкого материала увеличьте прочность и коэффициент роста, для сложного уменьшите. Лучшие результаты даёт повторение по памяти, а не повторное чтение.',
    ],
    faq: [
      { q: 'Когда лучше повторять материал?', a: 'Первое повторение стоит сделать в течение суток, затем через 3–4 дня, через неделю и через месяц. Интервалы растут, пока вы вспоминаете материал без подсказок и усилий.' },
      { q: 'Что такое интервальные повторения?', a: 'Это метод, при котором материал повторяют с увеличивающимися интервалами, прямо перед тем, как вы его забудете. Так память укрепляется с минимальным числом повторений и затратой времени.' },
      { q: 'Насколько точна кривая Эббингауза?', a: 'Она показывает общую закономерность, но не прогноз для конкретного человека. Скорость забывания зависит от материала, внимания, сна и способа повторения, поэтому параметры нужно подбирать на практике.' },
    ],
  },
  'runway-i-burn-rate': {
    formula: 'Burn rate = расходы − выручка; runway = деньги / burn rate; касса в месяце m = касса(m−1) + выручка(m) − расходы(m), где выручка и расходы растут на заданный процент',
    article: [
      'Runway — это число месяцев, на которое хватит денег при текущем уровне расходов. Для стартапа это один из главных показателей: он определяет, сколько времени есть до следующего раунда инвестиций или до выхода на самоокупаемость. Burn rate — чистый ежемесячный расход денег.',
      'Простой расчёт делит деньги на burn rate. Пример: на счёте 3 млн ₽, выручка 500 тысяч, расходы 800 тысяч — burn rate составляет 300 тысяч в месяц, и без роста денег хватит на 10 месяцев. Но это пессимистичный расчёт: выручка у растущего бизнеса увеличивается, и положение лучше.',
      'Калькулятор моделирует роста выручки и расходов по месяцам. При росте выручки на 7 % и расходов на 2 % в месяц бизнес в примере выходит на самоокупаемость на 11-м месяце, а касса не опускается ниже нуля. График показывает траекторию денег: минимум кривой — самая опасная точка.',
      'Если линия уходит ниже нуля, это сигнал: нужно сокращать расходы, ускорять рост выручки или привлекать финансирование заранее. Инвесторы обычно ожидают, что runway после раунда составит 18–24 месяца, а привлекать деньги нужно, пока остаётся минимум 6–9 месяцев.',
      'Расчёт упрощённый: он не учитывает налоги, сезонность, кассовые разрывы и задержки платежей клиентов. Для реального планирования ведите отчёт о движении денежных средств и используйте несколько сценариев — оптимистичный, базовый и пессимистичный, чтобы заранее видеть риски.',
    ],
    faq: [
      { q: 'Какой runway считается безопасным?', a: 'Для стартапа комфортным считается запас 12–18 месяцев. Если денег меньше чем на 6 месяцев, нужно срочно сокращать расходы или искать финансирование, так как привлечение инвестиций занимает 3–6 месяцев.' },
      { q: 'Чем burn rate отличается от расходов?', a: 'Burn rate — это чистый расход денег: расходы минус выручка. Если выручка покрывает расходы, бизнес прибылен, а burn rate равен нулю или отрицателен, и деньги копятся.' },
      { q: 'Как продлить runway?', a: 'Сократите постоянные расходы, ускорьте оплату от клиентов, перейдите на предоплату, увеличьте средний чек и отложите наём. Любые меры, которые уменьшают burn rate, сдвигают дату нуля вперёд.' },
    ],
  },
  'mrr-rost-i-ottok-klientov': {
    formula: 'Клиенты(m) = клиенты(m−1) × (1 − churn) + новые; MRR = клиенты × ARPU; предел базы = новые / churn; LTV = ARPU / churn',
    article: [
      'MRR — месячная регулярная выручка подписочного бизнеса: число платящих клиентов, умноженное на средний чек. Главная проблема таких моделей — отток: каждый месяц часть клиентов уходит, и приток новых должен не только расти, но и компенсировать потери.',
      'Калькулятор моделирует базу клиентов по месяцам: старая база уменьшается на процент оттока, а к ней добавляются новые клиенты. В примере из 200 клиентов с чеком 1 500 ₽, притоком 40 человек в месяц и оттоком 5 % через 24 месяца база вырастет до 625 клиентов, а MRR достигнет 937 тысяч рублей.',
      'Важное свойство модели — потолок роста. Когда число уходящих клиентов сравнивается с числом приходящих, база перестаёт расти и стабилизируется на уровне «приток / отток». В примере предел — 800 клиентов и MRR 1,2 млн ₽. Чтобы расти дальше, нужно увеличивать приток или снижать отток.',
      'Показатель LTV — выручка за время жизни клиента — равен чеку, делённому на месячный отток. При оттоке 5 % клиент остаётся в среднем 20 месяцев и приносит 30 000 ₽. Снижение оттока с 5 % до 3 % увеличивает LTV на две трети, поэтому удержание часто выгоднее привлечения.',
      'Используйте калькулятор для сценариев: что будет, если вы удвоите маркетинг, повысите цену или улучшите продукт и снизите отток. Сравнивая результаты, вы увидите, что дешевле и быстрее увеличивает выручку. Помните, что реальный отток нестабилен и зависит от возраста клиента.',
    ],
    faq: [
      { q: 'Что такое churn rate?', a: 'Churn rate — процент клиентов, которые уходят за период, обычно за месяц. Если из 100 клиентов ушло 5, месячный отток составляет 5 %. Это ключевая метрика для подписочных бизнесов.' },
      { q: 'Какой отток считается нормальным?', a: 'Для B2C-подписок типичен отток 3–8 % в месяц, для B2B-сервисов — 1–3 %. Нормальный уровень зависит от ниши, чека и срока жизни клиента, поэтому сравнивайте с рынком.' },
      { q: 'Как снизить отток клиентов?', a: 'Улучшайте онбординг, напоминайте о ценности продукта, предлагайте годовые тарифы со скидкой и опрашивайте уходящих клиентов. Часто основная причина оттока — клиент так и не понял, как пользоваться продуктом.' },
    ],
  },
  'kubatura-pilomaterialov': {
    formula: 'Объём штуки = толщина × ширина × длина (в метрах); штук в 1 м³ = 1 / объём штуки; стоимость = объём × цена за 1 м³',
    article: [
      'Пиломатериалы — доски, брус, обрешётку — продают кубометрами, а на объекте считают штуками. Калькулятор переводит одно в другое: определяет объём одной штуки, сколько штук помещается в кубометре и сколько стоит партия. Работает он и в обратную сторону — по нужному объёму находит число штук.',
      'Пример: обрезная доска 50 × 150 мм длиной 6 м имеет объём 0,045 м³, поэтому в одном кубе 22,22 доски. Сорок таких досок составят 1,8 м³, и при цене 22 000 ₽ за куб партия обойдётся в 39 600 ₽, а одна доска — в 990 ₽. Чтобы набрать 5 кубов, нужно 112 досок.',
      'Таблица внизу показывает, сколько штук помещается в кубе при длине 6 м для популярных сечений: чем толще и шире доска, тем меньше штук в кубе. Это помогает быстро прикинуть цену штуки, сравнивая предложения разных поставщиков.',
      'Помните о допусках: у доски естественной влажности фактический размер больше, а у строганой — меньше номинального. Поэтому при расчёте цены за штуку ориентируйтесь на реальные замеры. Для строительных конструкций берите запас 5–10 % на подрезку и брак.',
      'При покупке проверяйте не только объём, но и сорт, влажность и тип пиломатериала: камерной сушки (до 12–18 %) или естественной влажности. Для опалубки и временных конструкций подойдёт сырая доска, для отделки и мебели — только сухая и строганая.',
    ],
    faq: [
      { q: 'Как посчитать кубометры доски?', a: 'Перемножьте толщину, ширину и длину доски в метрах — получите объём одной штуки. Затем умножьте на число досок. Например, доска 50 × 150 × 6000 мм имеет объём 0,045 м³.' },
      { q: 'Сколько досок в одном кубе?', a: 'Разделите 1 на объём одной доски. Для сечения 50 × 150 мм и длины 6 м получится около 22 штук. Чем меньше сечение, тем больше досок помещается в кубе.' },
      { q: 'Какой запас пиломатериалов брать?', a: 'Для простых конструкций достаточно 5–7 %, для сложных кровель, лестниц и косых резов — 10–15 %. Запас компенсирует отходы при подрезке и возможный брак досок.' },
    ],
  },
  'raschet-natyazhnogo-potolka': {
    formula: 'Площадь = длина × ширина; периметр = 2 × (длина + ширина); полотно = (длина + 0,1) × (ширина + 0,1); шов нужен, если меньшая сторона больше ширины рулона',
    article: [
      'Натяжной потолок собирают из тонкого полотна, которое крепится к профилю (багету) по периметру комнаты. Для заказа нужно знать площадь, длину профиля, размеры полотна и количество светильников — калькулятор считает всё это по размерам помещения.',
      'Пример: комната 5 × 3,5 м имеет площадь 17,5 м², а периметр 17 м — именно столько понадобится багета. Размер полотна с запасом — около 5,1 × 3,6 м: производители выкраивают полотно чуть больше, чтобы затем натянуть и зафиксировать его в профиле.',
      'Ширина рулона плёнки обычно 3,2 м. Если обе стороны комнаты шире, полотно сваривают из двух частей, и появляется шов. В нашем примере ширина комнаты 3,5 м больше рулона, поэтому шов нужен. Его можно расположить по центру или скрыть в зоне светильников.',
      'Схема комнаты показывает контур потолка и ориентировочную расстановку точечных светильников. На общее освещение рассчитывают 1 светильник на 1,5–2 м², но надёжнее отталкиваться от нужной освещённости и мощности ламп. От стен светильники отступают минимум на 30 см.',
      'Закладные для светильников и люстры нужно установить до монтажа полотна, поэтому количество и места установки определяют заранее. Не забудьте предусмотреть технологическую нишу для штор, подсветку и вентиляцию. Для точного заказа мастер всё равно измеряет помещение лазерным дальномером.',
    ],
    faq: [
      { q: 'Как рассчитать длину профиля для натяжного потолка?', a: 'Сложите длины всех стен комнаты, то есть найдите периметр. Для прямоугольной комнаты это две суммы длины и ширины. К расчёту добавляют небольшой запас на подрезку и углы.' },
      { q: 'Нужен ли шов на натяжном потолке?', a: 'Шов нужен, если обе стороны комнаты шире рулона плёнки (обычно 3,2 м). Такие комнаты закрывают двумя полотнами, сваренными между собой. Для узких помещений используют цельное полотно без шва.' },
      { q: 'Сколько светильников нужно на комнату?', a: 'В среднем один точечный светильник на 1,5–2 м² для основного освещения. Точное число зависит от мощности ламп и назначения комнаты: на кухне и в рабочей зоне света нужно больше.' },
    ],
  },
  'px-rem-pt-konverter': {
    formula: 'rem = px / базовый размер шрифта; pt = px × 72 / DPI; мм = px × 25,4 / DPI; 1 дюйм = DPI пикселей',
    article: [
      'В вёрстке и дизайне используют разные единицы длины. Пиксели (px) — привычные экранные точки, rem и em — относительные единицы, привязанные к размеру шрифта, а пункты (pt), миллиметры и дюймы нужны для печати. Конвертер помогает переводить значения между ними без ручных расчётов.',
      'Единица rem равна размеру шрифта корневого элемента страницы. В большинстве браузеров он по умолчанию 16 px, поэтому 24 px — это 1,5 rem. Использование rem делает интерфейс масштабируемым: при увеличении шрифта в настройках браузера размеры блоков меняются пропорционально, что важно для доступности.',
      'Единица em зависит от размера шрифта родителя, поэтому вложенные элементы могут неожиданно увеличиваться. Для отступов и шрифтов безопаснее использовать rem, а em оставлять для компонентов, которые должны масштабироваться вместе со своим текстом, например кнопок.',
      'Пункты и миллиметры связаны с плотностью DPI. В CSS принято считать, что 1 дюйм равен 96 px, а 1 pt — 1/72 дюйма, поэтому 24 px равны 18 pt, или около 6,35 мм. Для печатных макетов используйте реальное разрешение вывода, например 300 DPI.',
      'Таблица внизу показывает типичные размеры шрифта в px, rem и pt для заданного базового размера. Используйте её как шпаргалку при создании типографической шкалы. Для основного текста на сайте рекомендуют от 16 px, для подписей — не меньше 12 px, чтобы текст оставался читаемым.',
    ],
    faq: [
      { q: 'Как перевести px в rem?', a: 'Разделите значение в пикселях на базовый размер шрифта корневого элемента. При стандартном размере 16 px значение 24 px равно 1,5 rem, а 32 px — 2 rem.' },
      { q: 'Чем rem отличается от em?', a: 'Единица rem отсчитывается от размера шрифта корневого элемента и одинакова по всей странице, а em — от размера шрифта родителя, поэтому в глубоко вложенных блоках значения могут накапливаться.' },
      { q: 'Сколько пикселей в миллиметре?', a: 'При стандартной плотности 96 DPI в одном миллиметре около 3,78 пикселя. При другой плотности значение меняется: пиксели в миллиметре равны DPI / 25,4.' },
    ],
  },
  'razmer-pechati-i-dpi': {
    formula: 'Размер в см = пиксели / DPI × 2,54; нужные пиксели = размер в см / 2,54 × DPI',
    article: [
      'DPI показывает, сколько точек (пикселей) помещается на одном дюйме отпечатка. Чем выше DPI, тем чётче изображение, но тем больше пикселей требуется для того же размера. Калькулятор связывает размер изображения в пикселях, плотность печати и физический размер отпечатка в сантиметрах.',
      'Пример: фотография 3 000 × 2 000 пикселей при 300 DPI напечатается размером 25,4 × 16,9 см. Это хватит для формата, близкого к A4 по ширине. Если печатать тот же снимок на A3, плотность упадёт до 200 DPI, и качество станет хорошим, а при 150 DPI — подходящим для плаката.',
      'Стандартом для качественной печати фото и журналов считается 300 DPI. Для крупных баннеров и плакатов, которые смотрят издали, достаточно 100–150 DPI, а для наружной рекламы — ещё меньше. На экране плотность значения не имеет: важен только размер в пикселях.',
      'Таблица показывает, сколько пикселей нужно для популярных форматов: для A4 при 300 DPI — 2 480 × 3 508 пикселей, или около 8,7 мегапикселя. Современные смартфоны и камеры с запасом дают нужное разрешение для печати большинства форматов.',
      'Искусственное увеличение размера в пикселях (интерполяция) не добавляет деталей, оно только сглаживает картинку. Поэтому для печати нужно сразу снимать или готовить макет в нужном разрешении. Для векторной графики и текста проблема отсутствует: они печатаются в максимальном качестве принтера.',
    ],
    faq: [
      { q: 'Сколько DPI нужно для печати фотографий?', a: 'Для качественной печати фото достаточно 300 DPI, для журналов и визиток — 300–350. Для крупных плакатов и баннеров, рассматриваемых издали, хватает 100–150 DPI.' },
      { q: 'Сколько пикселей нужно для A4?', a: 'При 300 DPI формат A4 (210 × 297 мм) требует примерно 2 480 × 3 508 пикселей. При 150 DPI достаточно 1 240 × 1 754 пикселей, но детали будут менее чёткими.' },
      { q: 'Влияет ли DPI на изображение на экране?', a: 'Нет, на экране отображается количество пикселей, а значение DPI в файле ни на что не влияет. DPI имеет смысл только при печати, когда пиксели привязываются к физическому размеру.' },
    ],
  },
  'postroenie-grafika-funkcii': {
    formula: 'Точки графика: (x, f(x)) на сетке из 300 значений x; нули — решения f(x) = 0 методом деления отрезка пополам при смене знака',
    article: [
      'График функции показывает, как значение y зависит от x. Он помогает увидеть нули функции, участки роста и убывания, максимумы и минимумы. Введите формулу в поле, выберите отрезок по x — калькулятор построит график и найдёт важные точки автоматически.',
      'Выражение записывается привычно: степень через ^, умножение через *, деление через /. Доступны функции sin, cos, tan, sqrt, ln, log, abs, exp и константы pi и e. Неявное умножение работает: 2x понимается как 2·x. Пример по умолчанию — кубическая функция x^3−3x с тремя корнями: −1,732, 0 и 1,732.',
      'Нули найдены методом деления отрезка пополам: калькулятор ищет места, где функция меняет знак, и уточняет значение за 50 шагов. Максимум и минимум определены на выбранном отрезке по сетке из 300 точек, поэтому для узких пиков уменьшайте диапазон x.',
      'Если функция не определена на части отрезка (например, ln(x) при x ≤ 0 или 1/x при x = 0), график просто прерывается в этих точках. Слишком большие значения, например вблизи асимптот тангенса, отсекаются, чтобы не искажать масштаб оси y.',
      'Используйте калькулятор для проверки домашних заданий и исследования функций: меняйте коэффициенты и смотрите, как перемещается парабола, как меняется период синуса и где пересекаются ветви. Для решения уравнений и систем лучше воспользоваться отдельными калькуляторами квадратных и линейных уравнений.',
    ],
    faq: [
      { q: 'Как записывать функцию в калькуляторе?', a: 'Используйте x как переменную, ^ для степени, * для умножения, например x^2-4 или sin(x)/x. Аргументы функций пишите в скобках, а десятичную дробь можно разделять точкой или запятой.' },
      { q: 'Как найти нули функции?', a: 'Нули — это значения x, где y равен 0. Калькулятор ищет их по смене знака функции на отрезке и показывает на графике красными точками. Для поиска дополнительных корней расширьте диапазон x.' },
      { q: 'Почему график обрывается?', a: 'Функция может быть не определена в части точек отрезка, например корень из отрицательного числа или деление на ноль. В таких местах линия прерывается, а остальная часть строится нормально.' },
    ],
  },
  'chisla-fibonachchi': {
    formula: 'F(0) = 0, F(1) = 1, F(n) = F(n−1) + F(n−2); сумма F(0)…F(n) = F(n+2) − 1; F(n+1) / F(n) → φ = (1 + √5) / 2 ≈ 1,618',
    article: [
      'Числа Фибоначчи образуют последовательность, в которой каждое число равно сумме двух предыдущих: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34 и так далее. Её описал итальянский математик Леонардо Пизанский (Фибоначчи) в 1202 году на примере размножения кроликов.',
      'Калькулятор вычисляет F(n) для n до 1000 точно, используя целочисленную арифметику без округлений. Пример: F(50) равно 12 586 269 025 — число из 11 цифр. С ростом n числа становятся огромными: тысячное число Фибоначчи содержит 209 цифр. Показана также сумма первых n чисел — она равна F(n+2) − 1.',
      'Главное свойство последовательности — связь с золотым сечением. Отношение соседних чисел F(n+1)/F(n) быстро приближается к числу φ ≈ 1,618034. График показывает, как отношение колеблется вокруг этого значения и стремится к нему всё точнее: уже на 10-м числе погрешность меньше тысячной.',
      'Числа Фибоначчи встречаются в природе (число лепестков, спирали подсолнуха и шишек), в алгоритмах (кучи Фибоначчи, поиск), в финансах (уровни Фибоначчи на графиках) и искусстве. В программировании их часто используют для обучения рекурсии и динамическому программированию.',
      'Для вычисления больших значений рекурсивный подход неэффективен, поэтому используют итерацию или формулу Бине. Формула Бине даёт точное значение только при высокой точности вычислений, а для больших n обычная арифметика с плавающей точкой даёт ошибки, поэтому калькулятор складывает большие целые числа.',
    ],
    faq: [
      { q: 'Что такое числа Фибоначчи?', a: 'Это последовательность, где каждое число равно сумме двух предыдущих, начиная с 0 и 1. Первые числа: 0, 1, 1, 2, 3, 5, 8, 13, 21. Последовательность бесконечна и растёт экспоненциально.' },
      { q: 'При чём здесь золотое сечение?', a: 'Отношение соседних чисел Фибоначчи стремится к золотому сечению, примерно 1,618. Чем дальше от начала, тем ближе отношение к этому числу, что видно на графике калькулятора.' },
      { q: 'Как быстро найти большое число Фибоначчи?', a: 'Складывайте числа итеративно или используйте матричное возведение в степень, а для точных результатов применяйте длинную арифметику. Калькулятор считает F(n) до n = 1000 без потери точности.' },
    ],
  },
  'skorost-zvuka-i-temperatura': {
    formula: 'c = 331,3 × √(1 + t / 273,15) м/с; расстояние до грозы = скорость звука × задержка',
    article: [
      'Скорость звука в воздухе зависит от температуры: чем теплее воздух, тем быстрее колеблются его молекулы и тем быстрее распространяются звуковые волны. При 0 °C звук проходит около 331 м/с, а при 20 °C — уже 343 м/с (1 236 км/ч). Давление и плотность воздуха на скорость почти не влияют.',
      'Для идеального газа скорость определяется формулой c = 331,3 · √(1 + t/273,15), где t — температура в градусах Цельсия. На графике калькулятора видна почти линейная зависимость в обычном диапазоне температур: каждый градус добавляет около 0,6 м/с. При −40 °C скорость падает до 306 м/с, а при +40 °C растёт до 355 м/с.',
      'Практическое применение — оценка расстояния до грозы. Свет достигает нас почти мгновенно, а звук идёт со скоростью около 340 м/с. Если между вспышкой и громом прошло 6 секунд, гроза находится примерно в 2,06 км. Правило: три секунды — километр. Если задержка сокращается, гроза приближается.',
      'Время прохождения звука важно и в других задачах: при измерении расстояния эхолотом, при расчёте задержки в концертных залах и при определении расстояния до взрыва или выстрела. Для этого достаточно знать температуру воздуха и измерить время задержки.',
      'В других средах звук идёт гораздо быстрее: в воде — примерно 1 480 м/с, в стали — около 5 000 м/с. Число Маха равно отношению скорости объекта к скорости звука в среде, поэтому один и тот же самолёт летит с разным числом Маха на разной высоте.',
    ],
    faq: [
      { q: 'Какова скорость звука в воздухе при 20 градусах?', a: 'Около 343 м/с, или примерно 1 236 км/ч. При 0 °C скорость составляет 331 м/с, а при −20 °C — около 319 м/с. Каждый градус даёт добавку порядка 0,6 м/с.' },
      { q: 'Как определить расстояние до грозы?', a: 'Посчитайте секунды между вспышкой молнии и раскатом грома и умножьте на 340 м/с. Три секунды соответствуют примерно километру. Эта оценка подходит и при расчёте расстояния до фейерверка.' },
      { q: 'Зависит ли скорость звука от влажности?', a: 'Слегка: влажный воздух менее плотный, поэтому звук в нём идёт немного быстрее, примерно на 0,1–0,6 %. Для бытовых расчётов этим эффектом обычно пренебрегают.' },
    ],
  },
  'vremya-nagreva-vody': {
    formula: 'Q = c × m × ΔT, где c = 4186 Дж/(кг·°C); время = Q / (мощность × КПД); энергия из сети = Q / КПД',
    article: [
      'Чтобы нагреть воду, нужно передать ей определённое количество теплоты. Оно прямо пропорционально массе воды и разности температур: Q = c · m · ΔT. Теплоёмкость воды c равна 4 186 Дж на килограмм на градус, поэтому вода нагревается медленнее многих других веществ и хорошо хранит тепло.',
      'Время нагрева определяется отношением нужной энергии к полезной мощности нагревателя. Пример: 1,7 литра воды нужно нагреть с 20 до 100 °C, мощность чайника 2 200 Вт, КПД 90 %. Нужна энергия 0,158 кВт·ч, и вода закипит за 4 минуты 48 секунд, при этом из сети будет взято 0,176 кВт·ч, или около 1 рубля.',
      'График показывает рост температуры во времени. В расчёте принята постоянная мощность, поэтому линия прямая, а реальное нагревание немного замедляется ближе к кипению из-за потерь тепла. Скорость нагрева в примере — 16,7 градуса в минуту.',
      'КПД зависит от типа нагревателя: у электрического чайника с закрытой спиралью он достигает 90–95 %, у открытой кастрюли на электроплите — 60–70 %, у газовой плиты — 40–60 %. Накипь на стенках и нагревателе снижает КПД и увеличивает время нагрева, поэтому чайник нужно периодически очищать.',
      'Калькулятор подходит и для бойлера: введите объём бака, нужную температуру и мощность ТЭНа. Так вы оцените время нагрева и расход электроэнергии. В отопительных расчётах помните, что на больших высотах вода закипает ниже 100 °C, а на уровне моря кипение задаётся давлением.',
    ],
    faq: [
      { q: 'За какое время закипает литр воды?', a: 'В чайнике мощностью 2 000 Вт литр воды с 20 до 100 °C закипает примерно за 3 минуты. При меньшей мощности или КПД время увеличивается пропорционально, а с большим объёмом — тоже.' },
      { q: 'Сколько электроэнергии нужно, чтобы вскипятить воду?', a: 'Для нагрева литра воды на 80 градусов нужно около 0,093 кВт·ч полезной энергии, а из сети — чуть больше из-за потерь. Стоимость одного кипячения обычно составляет около 50 копеек.' },
      { q: 'Почему накипь увеличивает время нагрева?', a: 'Слой накипи плохо проводит тепло, поэтому нагреватель отдаёт воде меньше энергии, а часть уходит в потери. КПД снижается, время нагрева и расход электричества растут, и сам нагреватель быстрее изнашивается.' },
    ],
  },
};

/* ================= ЭКСПОРТ ================= */
const hasBad = (o: unknown): boolean =>
  typeof o === 'number' ? !Number.isFinite(o) : typeof o === 'string' ? /NaN|Infinity/.test(o) : Array.isArray(o) ? o.some(hasBad) : o && typeof o === 'object' ? Object.values(o).some(hasBad) : false;

const finish = (c: Calc): Calc => {
  const compute = c.compute;
  return {
    ...c,
    ...TEXT[c.slug],
    compute: compute
      ? (v) => {
          try {
            const r = compute(v);
            return hasBad(r) ? e('Слишком большие или некорректные значения') : r;
          } catch {
            return e('Не удалось выполнить расчёт');
          }
        }
      : undefined,
  };
};

export const MORE11_ALL: Calc[] = ALL11.map(finish);
