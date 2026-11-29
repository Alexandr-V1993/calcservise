import type { Calc, ComputeOut } from '../types';
import { fmt, fmtDate, fmtSig, money, num, parseDate, pct, plural, weekday } from '../format';

/* ---------- хелперы ---------- */
const pos = (...x: number[]) => x.every((n) => Number.isFinite(n) && n > 0);
const nn = (...x: number[]) => x.every((n) => Number.isFinite(n) && n >= 0);
const e = (error: string): ComputeOut => ({ error });
const ann = (S: number, i: number, n: number) => (i === 0 ? S / n : (S * i) / (1 - Math.pow(1 + i, -n)));
/** коэффициент аннуитета: сумма платежей в 1 ₽ при ставке i за период */
const factor = (i: number, n: number) => (i === 0 ? n : (1 - Math.pow(1 + i, -n)) / i);
/** ставка за период i, при которой pay × factor(i, n) = pv (бисекция) */
function solveRate(pv: number, pay: number, n: number): number {
  let lo = 0, hi = 1000;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (pay * factor(mid, n) > pv) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const dur = (s: number): string => {
  if (!Number.isFinite(s)) return '—';
  if (s < 1) return 'меньше секунды';
  const t = Math.round(s);
  const d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60), c = t % 60;
  const parts: string[] = [];
  if (d) parts.push(`${fmt(d, 0)} ${plural(d, ['день', 'дня', 'дней'])}`);
  if (h) parts.push(`${h} ч`);
  if (m) parts.push(`${m} мин`);
  if (c || !parts.length) parts.push(`${c} с`);
  return parts.slice(0, 3).join(' ');
};
const gcdN = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const NOTE26 = 'Параметры на 2026 год, проверяйте актуальность.';

/* ================= ФИНАНСЫ ================= */
const FIN_A: Calc[] = [
  {
    slug: 'kalkulyator-rassrochki',
    title: 'Калькулятор рассрочки',
    h1: 'Калькулятор рассрочки: переплата и реальная ставка',
    description: 'Рассчитайте платёж по рассрочке, переплату и скрытую годовую ставку. Сравните покупку в рассрочку с оплатой сразу и вкладом: что выгоднее при вашем сроке.',
    about: 'Введите цену при оплате сразу, цену в рассрочку, первый взнос и срок. Калькулятор покажет ежемесячный платёж, переплату и эффективную годовую ставку, а также выгоду по сравнению с вкладом.',
    category: 'finance', icon: 'CreditCard', popular: true,
    keywords: ['калькулятор рассрочки', 'рассчитать рассрочку', 'рассрочка или кредит', 'переплата по рассрочке', 'скрытая процентная ставка рассрочки', 'рассрочка онлайн', 'выгодна ли рассрочка', 'платёж по рассрочке на месяцы', 'рассрочка или оплата сразу'],
    fields: [
      { id: 'cash', label: 'Цена при оплате сразу', type: 'number', default: '100000', suffix: '₽', slider: { min: 5000, max: 1000000, step: 5000 } },
      { id: 'inst', label: 'Цена в рассрочку', type: 'number', default: '112000', suffix: '₽', hint: 'Если цены совпадают, рассрочка беспроцентная' },
      { id: 'down', label: 'Первый взнос', type: 'number', default: '10000', suffix: '₽' },
      { id: 'n', label: 'Срок', type: 'number', default: '12', suffix: 'мес.', slider: { min: 2, max: 60, step: 1 } },
      { id: 'dep', label: 'Ставка вклада, куда можно положить деньги', type: 'number', default: '14', suffix: '% годовых', hint: 'Для сравнения: что даст оставшаяся сумма на вкладе' },
    ],
    compute: (v) => {
      const price = num(v.cash), inst = num(v.inst), down = num(v.down) || 0, n = Math.round(num(v.n)), dep = num(v.dep) || 0;
      if (!pos(price, inst, n) || !nn(down, dep) || n > 120) return e('Укажите цены, первый взнос и срок до 120 месяцев');
      if (inst < price) return e('Цена в рассрочку не может быть ниже цены при оплате сразу');
      if (down >= price) return e('Первый взнос должен быть меньше цены при оплате сразу');
      const financed = price - down, p = (inst - down) / n;
      const r = solveRate(financed, p, n);
      const eff = (Math.pow(1 + r, 12) - 1) * 100;
      const i = dep / 1200;
      let debt = inst - down, B = financed;
      const rows: string[][] = [];
      for (let k = 1; k <= n; k++) {
        B = B * (1 + i) - p;
        debt = Math.max(0, debt - p);
        rows.push([String(k), fmt(p), fmt(debt), fmt(B)]);
      }
      const over = inst - price;
      return {
        items: [
          { label: 'Платёж в месяц', value: money(p), big: true },
          { label: 'Переплата за рассрочку', value: `${money(over)} (${fmt((over / price) * 100, 1)} %)` },
          { label: 'Эффективная ставка рассрочки', value: Number.isFinite(eff) && eff < 1e6 ? pct(eff, 1) + ' годовых' : '—' },
          { label: 'Всего к выплате', value: money(inst) },
          { label: B >= 0 ? 'Выгода рассрочки с учётом вклада' : 'Потеря рассрочки с учётом вклада', value: money(Math.abs(B)) },
        ],
        chart: [{ label: 'Цена товара', value: price }, { label: 'Переплата', value: over }],
        table: { title: 'График платежей и вклада', columns: ['Месяц', 'Платёж, ₽', 'Остаток долга, ₽', 'Остаток на вкладе, ₽'], rows },
        note: (B >= 0 ? 'Рассрочка выгоднее оплаты сразу: деньги на вкладе приносят больше, чем переплата. ' : 'Оплата сразу выгоднее: переплата больше дохода от вклада. ') + 'Налог на проценты по вкладу не учтён.',
      };
    },
  },
  {
    slug: 'polnaya-stoimost-kredita-psk',
    title: 'Калькулятор ПСК кредита',
    h1: 'Полная стоимость кредита (ПСК): калькулятор',
    description: 'Рассчитайте полную стоимость кредита с учётом комиссий и страховки: ПСК, эффективная ставка, ежемесячный платёж и реальная переплата по аннуитету.',
    about: 'Калькулятор учитывает ставку, разовую комиссию при выдаче и ежемесячные платежи за обслуживание, затем находит ПСК — реальную годовую стоимость займа.',
    category: 'finance', icon: 'Percent',
    keywords: ['полная стоимость кредита', 'рассчитать пск', 'калькулятор пск', 'пск по кредиту онлайн', 'эффективная ставка по кредиту', 'реальная переплата по кредиту', 'кредит со страховкой переплата', 'чем пск отличается от ставки'],
    fields: [
      { id: 'S', label: 'Сумма кредита', type: 'number', default: '500000', suffix: '₽', slider: { min: 30000, max: 5000000, step: 10000 } },
      { id: 'r', label: 'Номинальная ставка', type: 'number', default: '16', suffix: '% годовых' },
      { id: 'n', label: 'Срок', type: 'number', default: '36', suffix: 'мес.', slider: { min: 3, max: 120, step: 1 } },
      { id: 'f1', label: 'Разовые платежи при выдаче', type: 'number', default: '25000', suffix: '₽', hint: 'Комиссия, страховка, оплаченная из кредита' },
      { id: 'f2', label: 'Ежемесячные доп. платежи', type: 'number', default: '0', suffix: '₽', hint: 'Плата за обслуживание, СМС-информирование' },
    ],
    compute: (v) => {
      const S = num(v.S), r = num(v.r), n = Math.round(num(v.n)), f1 = num(v.f1) || 0, f2 = num(v.f2) || 0;
      if (!pos(S, n) || !nn(r, f1, f2) || n > 360) return e('Укажите сумму, ставку и срок до 360 месяцев');
      if (f1 >= S) return e('Разовые платежи должны быть меньше суммы кредита');
      const P = ann(S, r / 1200, n), pay = P + f2, net = S - f1;
      const i = solveRate(net, pay, n);
      const psk = i * 12 * 100, eps = (Math.pow(1 + i, 12) - 1) * 100;
      const total = pay * n + f1, interest = P * n - S;
      return {
        items: [
          { label: 'Полная стоимость кредита (ПСК)', value: pct(psk, 3) + ' годовых', big: true },
          { label: 'Эффективная годовая ставка', value: pct(eps, 2) },
          { label: 'Платёж в месяц', value: money(pay) },
          { label: 'Всего заплатите', value: money(total) },
          { label: 'Переплата', value: money(total - S) },
          { label: 'Номинальная ставка', value: pct(r, 2) },
        ],
        chart: [{ label: 'Основной долг', value: S }, { label: 'Проценты', value: Math.max(0, interest) }, { label: 'Комиссии и доп. платежи', value: f1 + f2 * n }],
        note: 'ПСК считается как ставка за месяц × 12; банк может применять иной базовый период, поэтому в договоре цифра отличается на сотые доли процента.',
      };
    },
  },
  {
    slug: 'kalkulyator-dividendov',
    title: 'Калькулятор дивидендов',
    h1: 'Калькулятор дивидендов по акциям с налогом',
    description: 'Посчитайте дивиденды по акциям с учётом налога 13% или 15%: доход в год и месяц, дивидендную доходность и сколько акций нужно для желаемого дохода.',
    about: 'Введите число акций, дивиденд на акцию и цену бумаги. Калькулятор покажет доход до и после налога, доходность и размер портфеля под нужный ежемесячный доход.',
    category: 'finance', icon: 'Coins',
    keywords: ['калькулятор дивидендов', 'рассчитать дивиденды по акциям', 'дивидендная доходность', 'налог на дивиденды', 'сколько акций нужно для дохода', 'пассивный доход с дивидендов', 'дивиденды 13% или 15%', 'доход от акций онлайн'],
    fields: [
      { id: 'q', label: 'Количество акций', type: 'number', default: '1000', suffix: 'шт.' },
      { id: 'dps', label: 'Дивиденд на одну акцию за год', type: 'number', default: '35', suffix: '₽' },
      { id: 'price', label: 'Цена одной акции', type: 'number', default: '300', suffix: '₽' },
      { id: 'tax', label: 'Налог', type: 'select', default: '13', options: [{ value: '13', label: '13 %' }, { value: '15', label: '15 %' }, { value: '0', label: 'Без налога' }], hint: '13 % — доход до 2,4 млн ₽ в год, 15 % — выше порога и для нерезидентов' },
      { id: 'goal', label: 'Желаемый доход в месяц', type: 'number', default: '30000', suffix: '₽', hint: 'Покажем, какой портфель для этого нужен' },
    ],
    compute: (v) => {
      const q = num(v.q), d = num(v.dps), p = num(v.price), t = num(v.tax) / 100, goal = num(v.goal) || 0;
      if (!pos(q, d, p) || !nn(goal) || !(t >= 0 && t < 1)) return e('Укажите количество акций, дивиденд и цену');
      const gross = q * d, tax = gross * t, net = gross - tax, cap = q * p;
      const yG = (d / p) * 100, yN = yG * (1 - t);
      const items = [
        { label: 'Дивиденды после налога за год', value: money(net), big: true },
        { label: 'В среднем в месяц', value: money(net / 12) },
        { label: 'До налога за год', value: money(gross) },
        { label: 'Налог', value: money(tax) },
        { label: 'Стоимость портфеля', value: money(cap) },
        { label: 'Доходность до налога / после', value: `${fmt(yG, 2)} % / ${fmt(yN, 2)} %` },
        { label: 'Окупаемость дивидендами', value: `${fmt(cap / net, 1)} лет` },
      ];
      if (goal > 0) {
        const need = Math.ceil((goal * 12) / (d * (1 - t)));
        items.push({ label: `Акций для дохода ${fmt(goal, 0)} ₽/мес`, value: `${fmt(need, 0)} шт. на ${money(need * p)}` });
      }
      return { items, chart: [{ label: 'Вам на руки', value: net }, { label: 'Налог', value: tax }], note: 'Дивиденды не гарантированы и меняются из года в год; налог удерживает брокер.' };
    },
  },
  {
    slug: 'pravilo-72-udvoenie-kapitala',
    title: 'Правило 72',
    h1: 'Правило 72: за сколько лет удвоятся деньги',
    description: 'Узнайте, за сколько лет капитал удвоится при заданной доходности, и за какой срок вырастет до цели. Правило 72, 70 и точный расчёт с графиком роста.',
    about: 'Правило 72 — быстрая оценка: поделите 72 на годовую доходность в процентах и получите срок удвоения в годах. Калькулятор сравнивает оценку с точным расчётом.',
    category: 'finance', icon: 'TrendingUp',
    keywords: ['правило 72', 'за сколько лет удвоятся деньги', 'срок удвоения капитала', 'калькулятор удвоения вклада', 'правило 70', 'за сколько вырастет капитал', 'через сколько лет накоплю', 'сложный процент срок до цели'],
    fields: [
      { id: 'r', label: 'Годовая доходность', type: 'number', default: '9', suffix: '%', slider: { min: 1, max: 30, step: 0.5 } },
      { id: 's', label: 'Начальная сумма', type: 'number', default: '500000', suffix: '₽' },
      { id: 'g', label: 'Цель', type: 'number', default: '2000000', suffix: '₽' },
    ],
    compute: (v) => {
      const r = num(v.r), s = num(v.s), g = num(v.g);
      if (!pos(r, s, g)) return e('Укажите доходность, начальную сумму и цель');
      if (g <= s) return e('Цель должна быть больше начальной суммы');
      const L = Math.log(1 + r / 100), dbl = Math.log(2) / L, yrs = Math.log(g / s) / L;
      if (yrs > 300) return e('При такой доходности срок превышает 300 лет');
      const step = Math.max(1, Math.ceil(yrs / 40)), pts: [number, number][] = [];
      for (let y = 0; y <= Math.ceil(yrs) + step; y += step) pts.push([y, s * Math.pow(1 + r / 100, y)]);
      return {
        items: [
          { label: 'До цели', value: `${fmt(yrs, 1)} лет`, big: true },
          { label: 'Точный срок удвоения', value: `${fmt(dbl, 2)} лет` },
          { label: 'Правило 72', value: `${fmt(72 / r, 2)} лет` },
          { label: 'Правило 70', value: `${fmt(70 / r, 2)} лет` },
          { label: 'Прирост за срок', value: money(g - s) },
        ],
        plot: { title: 'Рост капитала', xLabel: 'лет', yLabel: '₽', series: [{ name: 'Капитал', points: pts }], marks: [{ x: yrs, y: g, label: 'цель' }] },
        note: 'Правило 72 точнее всего при доходности 6–10 % годовых. Налоги и пополнения не учитываются.',
      };
    },
  },
  {
    slug: 'kalkulyator-podpisok',
    title: 'Калькулятор подписок',
    h1: 'Калькулятор подписок: сколько уходит в год',
    description: 'Сложите все платные подписки на кино, музыку, облако и игры: расход в месяц, за год и за 5 лет, доля от дохода и самая дорогая подписка для отказа.',
    about: 'Укажите ежемесячную стоимость подписок по категориям. Калькулятор покажет итог за месяц, год и пять лет и долю от вашего дохода.',
    category: 'finance', icon: 'Wallet',
    keywords: ['калькулятор подписок', 'сколько тратим на подписки', 'расходы на подписки в год', 'стоимость подписок', 'подсчитать подписки онлайн', 'как сэкономить на подписках', 'подписки на кино и музыку', 'ежемесячные подписки итого'],
    fields: [
      { id: 'a', label: 'Видео и онлайн-кинотеатры', type: 'number', default: '399', suffix: '₽/мес' },
      { id: 'b', label: 'Музыка и подкасты', type: 'number', default: '249', suffix: '₽/мес' },
      { id: 'c', label: 'Облако и хранение файлов', type: 'number', default: '199', suffix: '₽/мес' },
      { id: 'd', label: 'Игры и игровые сервисы', type: 'number', default: '599', suffix: '₽/мес' },
      { id: 'e', label: 'Книги и обучение', type: 'number', default: '490', suffix: '₽/мес' },
      { id: 'f', label: 'Прочее', type: 'number', default: '300', suffix: '₽/мес' },
      { id: 'inc', label: 'Доход в месяц', type: 'number', default: '90000', suffix: '₽', hint: 'Необязательно: для расчёта доли расходов' },
    ],
    compute: (v) => {
      const names = ['Видео', 'Музыка', 'Облако', 'Игры', 'Книги и обучение', 'Прочее'];
      const vals = [v.a, v.b, v.c, v.d, v.e, v.f].map((x) => num(x) || 0);
      if (vals.some((x) => x < 0)) return e('Суммы не могут быть отрицательными');
      const m = vals.reduce((a, b) => a + b, 0);
      if (!(m > 0)) return e('Укажите стоимость хотя бы одной подписки');
      const inc = num(v.inc) || 0, mx = vals.indexOf(Math.max(...vals));
      const items = [
        { label: 'В год', value: money(m * 12), big: true },
        { label: 'В месяц', value: money(m) },
        { label: 'За 5 лет', value: money(m * 60) },
        { label: 'Самая дорогая категория', value: `${names[mx]}: ${money(vals[mx] * 12)} в год` },
      ];
      if (inc > 0) items.push({ label: 'Доля от дохода', value: pct((m / inc) * 100, 1) });
      return { items, chart: names.map((l, i) => ({ label: l, value: vals[i] })).filter((x) => x.value > 0) };
    },
  },
];

/* ================= НАЛОГИ ================= */
const TAX_A: Calc[] = [
  {
    slug: 'nalog-na-pribyl-organizacij',
    title: 'Калькулятор налога на прибыль',
    h1: 'Налог на прибыль организаций: калькулятор',
    description: 'Рассчитайте налог на прибыль организации: ставка 25% с разбивкой на федеральную и региональную часть, перенос убытков прошлых лет и чистая прибыль.',
    about: 'Укажите доходы, расходы и убыток прошлых лет. Калькулятор определит налоговую базу, сумму налога по федеральной и региональной ставке и прибыль после налога.',
    category: 'taxes', icon: 'Landmark',
    keywords: ['налог на прибыль', 'калькулятор налога на прибыль', 'рассчитать налог на прибыль организаций', 'налог на прибыль 25%', 'перенос убытков налог на прибыль', 'ставка налога на прибыль 2026', 'ооо на осно налог на прибыль', 'федеральная и региональная часть налога'],
    fields: [
      { id: 'rev', label: 'Доходы за период', type: 'number', default: '12000000', suffix: '₽' },
      { id: 'exp', label: 'Расходы за период', type: 'number', default: '9500000', suffix: '₽' },
      { id: 'loss', label: 'Убыток прошлых лет', type: 'number', default: '0', suffix: '₽' },
      { id: 'lim', label: 'Лимит списания убытка', type: 'number', default: '100', suffix: '% от базы', hint: 'Если действует ограничение 50 % — укажите 50' },
      { id: 'fed', label: 'Федеральная ставка', type: 'number', default: '8', suffix: '%' },
      { id: 'reg', label: 'Региональная ставка', type: 'number', default: '17', suffix: '%', hint: 'Регион может снизить до 13,5 %' },
    ],
    compute: (v) => {
      const rev = num(v.rev), exp = num(v.exp) || 0, loss = num(v.loss) || 0, lim = num(v.lim), fed = num(v.fed), reg = num(v.reg);
      if (!nn(rev, exp, loss, fed, reg) || !(lim >= 0 && lim <= 100)) return e('Проверьте доходы, расходы, ставки и лимит убытка');
      const base = rev - exp;
      if (base <= 0) return { items: [{ label: 'Налог к уплате', value: money(0), big: true }, { label: 'Убыток периода', value: money(-base) }], note: 'Расходы превышают доходы: налога нет, убыток можно перенести на будущие периоды.' };
      const used = Math.min(loss, (base * lim) / 100), taxable = base - used;
      const tF = (taxable * fed) / 100, tR = (taxable * reg) / 100, tax = tF + tR;
      return {
        items: [
          { label: 'Налог на прибыль', value: money(tax), big: true },
          { label: 'Прибыль до налога', value: money(base) },
          { label: 'Списано убытка', value: money(used) },
          { label: 'Налоговая база', value: money(taxable) },
          { label: 'В федеральный бюджет', value: money(tF) },
          { label: 'В региональный бюджет', value: money(tR) },
          { label: 'Чистая прибыль', value: money(base - tax) },
        ],
        chart: [{ label: 'Чистая прибыль', value: base - tax }, { label: 'Федеральная часть', value: tF }, { label: 'Региональная часть', value: tR }],
        note: NOTE26 + ' Льготные ставки (IT, резиденты ТОР и др.) нужно вводить вручную.',
      };
    },
  },
];

/* ================= АВТО ================= */
const KBM: [string, number][] = [['M', 2.45], ['0', 2.3], ['1', 1.55], ['2', 1.4], ['3', 1], ['4', 0.95], ['5', 0.9], ['6', 0.85], ['7', 0.8], ['8', 0.75], ['9', 0.7], ['10', 0.65], ['11', 0.6], ['12', 0.55], ['13', 0.5]];
const KS: [string, number][] = [['3', 0.5], ['4', 0.6], ['5', 0.65], ['6', 0.7], ['7', 0.8], ['8', 0.9], ['9', 1]];
const kmOf = (hp: number) => (hp <= 50 ? 0.6 : hp <= 70 ? 1 : hp <= 100 ? 1.1 : hp <= 120 ? 1.2 : hp <= 150 ? 1.4 : 1.6);

const AUTO_A: Calc[] = [
  {
    slug: 'kalkulyator-osago',
    title: 'Калькулятор ОСАГО',
    h1: 'Калькулятор ОСАГО: расчёт стоимости полиса',
    description: 'Рассчитайте стоимость ОСАГО по формуле: базовый тариф, территория, КБМ, мощность, возраст и стаж, срок использования. Видно каждый коэффициент и итог.',
    about: 'Стоимость полиса — это базовая ставка страховщика, умноженная на коэффициенты. Задайте их значения, и калькулятор покажет вклад каждого в итоговую цену.',
    category: 'auto', icon: 'ShieldCheck', popular: true,
    keywords: ['калькулятор осаго', 'рассчитать осаго', 'стоимость осаго 2026', 'коэффициенты осаго', 'кбм осаго таблица', 'осаго онлайн расчёт', 'сколько стоит осаго', 'осаго по мощности двигателя', 'формула расчёта осаго'],
    fields: [
      { id: 'tb', label: 'Базовая ставка страховщика', type: 'number', default: '5230', suffix: '₽', hint: 'Коридор ЦБ для легковых авто физлиц на 2026 год — примерно 1 399–8 665 ₽' },
      { id: 'kt', label: 'Территориальный коэффициент (КТ)', type: 'number', default: '1.8', hint: 'Зависит от места регистрации владельца: Москва — 1,8, Санкт-Петербург — 1,64' },
      { id: 'kbm', label: 'Класс бонус-малус (КБМ)', type: 'select', default: '3', options: KBM.map(([k, x]) => ({ value: k, label: `Класс ${k} — ${String(x).replace('.', ',')}` })) },
      { id: 'hp', label: 'Мощность двигателя', type: 'number', default: '110', suffix: 'л. с.' },
      { id: 'kvs', label: 'Коэффициент возраста и стажа (КВС)', type: 'number', default: '1', hint: 'Берётся из таблицы ЦБ; для опытных водителей близок к 1, для молодых выше' },
      { id: 'ks', label: 'Срок использования в году', type: 'select', default: '9', options: KS.map(([k, x]) => ({ value: k, label: `${k === '9' ? '9–12' : k} мес. — ${String(x).replace('.', ',')}` })) },
      { id: 'ko', label: 'Список водителей', type: 'select', default: '1', options: [{ value: '1', label: 'Ограничен — 1' }, { value: '3.16', label: 'Без ограничений — 3,16' }] },
    ],
    compute: (v) => {
      const tb = num(v.tb), kt = num(v.kt), hp = num(v.hp), kvs = num(v.kvs), ko = num(v.ko);
      const kbm = KBM.find(([k]) => k === v.kbm)?.[1] ?? NaN, ks = KS.find(([k]) => k === v.ks)?.[1] ?? NaN;
      if (!pos(tb, kt, hp, kvs, ko, kbm, ks)) return e('Укажите положительные значения ставки, коэффициентов и мощности');
      const km = kmOf(hp), total = tb * kt * kbm * kvs * km * ks * ko, f = (x: number) => fmt(x, 2);
      return {
        items: [
          { label: 'Стоимость ОСАГО', value: money(total), big: true },
          { label: 'Цена при КБМ = 1 (без скидки и надбавки)', value: money(total / kbm) },
        ],
        table: {
          title: 'Коэффициенты',
          columns: ['Коэффициент', 'Значение', 'Что учитывает'],
          rows: [['ТБ', f(tb), 'Базовая ставка страховщика'], ['КТ', f(kt), 'Территория регистрации'], ['КБМ', f(kbm), 'Безаварийная езда'], ['КВС', f(kvs), 'Возраст и стаж'], ['КМ', f(km), 'Мощность двигателя'], ['КС', f(ks), 'Срок использования'], ['КО', f(ko), 'Ограничение списка водителей']],
        },
        note: NOTE26 + ' Расчёт ориентировочный: точную цену даёт страховщик.',
      };
    },
  },
];

/* ================= ДАТЫ ================= */
const DATES_A: Calc[] = [
  {
    slug: 'skolko-dnej-ya-prozhil',
    title: 'Сколько дней я прожил',
    h1: 'Сколько дней я прожил: калькулятор жизни',
    description: 'Узнайте, сколько дней, недель, часов и минут вы прожили, когда наступит ваш 10 000-й день и сколько осталось до следующего дня рождения. Расчёт на любую дату.',
    about: 'Введите дату рождения — калькулятор посчитает прожитые дни и часы, точный возраст в годах, месяцах и днях и покажет круглые даты жизни.',
    category: 'dates', icon: 'CalendarDays',
    keywords: ['сколько дней я прожил', 'сколько мне дней', 'сколько часов я прожил', 'калькулятор дней жизни', 'мой 10000 день жизни', 'сколько дней до дня рождения', 'сколько секунд я живу', 'точный возраст в днях'],
    fields: [
      { id: 'birth', label: 'Дата рождения', type: 'date', default: '1990-05-15' },
      { id: 'on', label: 'На дату', type: 'date', default: 'today' },
    ],
    compute: (v) => {
      const b = parseDate(v.birth), t = parseDate(v.on);
      if (!b || !t) return e('Укажите обе даты');
      if (b > t) return e('Дата рождения позже даты расчёта');
      const D = 86400000, days = Math.round((t.getTime() - b.getTime()) / D);
      let y = t.getUTCFullYear() - b.getUTCFullYear(), m = t.getUTCMonth() - b.getUTCMonth(), d = t.getUTCDate() - b.getUTCDate();
      if (d < 0) { m--; d += new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 0)).getUTCDate(); }
      if (m < 0) { y--; m += 12; }
      const bm = b.getUTCMonth(), bd = b.getUTCDate();
      const bday = (yr: number) => (bm === 1 && bd === 29 && new Date(Date.UTC(yr, 1, 29)).getUTCMonth() !== 1 ? Date.UTC(yr, 2, 1) : Date.UTC(yr, bm, bd));
      let ny = t.getUTCFullYear();
      if (bday(ny) < t.getTime()) ny++;
      const left = Math.round((bday(ny) - t.getTime()) / D);
      const marks: [string, number][] = [['10 000-й день', 10000], ['1 000 000 000 секунд', 11574], ['15 000-й день', 15000], ['20 000-й день', 20000], ['25 000-й день', 25000], ['30 000-й день', 30000]];
      const rows = marks.map(([l, k]) => { const dt = new Date(b.getTime() + k * D); return [l, fmtDate(dt), weekday(dt), k <= days ? 'уже было' : `через ${fmt(k - days, 0)} дн.`]; });
      return {
        items: [
          { label: 'Прожито дней', value: `${fmt(days, 0)} ${plural(days, ['день', 'дня', 'дней'])}`, big: true },
          { label: 'Возраст', value: `${y} ${plural(y, ['год', 'года', 'лет'])} ${m} мес. ${d} дн.` },
          { label: 'Недель', value: fmt(days / 7, 1) },
          { label: 'Часов', value: fmt(days * 24, 0) },
          { label: 'Минут', value: fmt(days * 1440, 0) },
          { label: 'Секунд', value: fmt(days * 86400, 0) },
          { label: 'До дня рождения', value: left === 0 ? 'сегодня!' : `${fmt(left, 0)} ${plural(left, ['день', 'дня', 'дней'])}` },
          { label: 'День недели рождения', value: weekday(b) },
        ],
        table: { title: 'Круглые даты жизни', columns: ['Событие', 'Дата', 'День недели', 'Когда'], rows },
      };
    },
  },
];

/* ================= МАТЕМАТИКА ================= */
function roundTo(x: number, d: number, m: string): number {
  const f = Math.pow(10, d), y = Number((Math.abs(x) * f).toPrecision(12)), s = x < 0 ? -1 : 1, fl = Math.floor(y), diff = y - fl;
  let r: number;
  if (m === 'floor') r = s > 0 ? fl : Math.ceil(y);
  else if (m === 'ceil') r = s > 0 ? Math.ceil(y) : fl;
  else if (m === 'trunc') r = fl;
  else if (m === 'even') r = Math.abs(diff - 0.5) < 1e-9 ? (fl % 2 === 0 ? fl : fl + 1) : diff > 0.5 ? fl + 1 : fl;
  else r = diff >= 0.5 - 1e-9 ? fl + 1 : fl;
  return Number(((s * r) / f).toPrecision(15));
}

const MATH_A: Calc[] = [
  {
    slug: 'stepen-i-koren-chisla',
    title: 'Степень и корень числа',
    h1: 'Калькулятор степени и корня числа',
    description: 'Возведите число в любую степень или извлеките корень n-й степени: квадратный, кубический и любой другой. Работает с дробными и отрицательными показателями.',
    about: 'Выберите действие, введите число и показатель. Калькулятор вернёт результат, а также квадрат, куб, квадратный и кубический корни и обратное значение.',
    category: 'math', icon: 'Superscript',
    keywords: ['калькулятор степени', 'возвести в степень онлайн', 'корень n-й степени', 'квадратный корень калькулятор', 'кубический корень', 'степень с дробным показателем', 'отрицательная степень', 'извлечь корень онлайн'],
    fields: [
      { id: 'mode', label: 'Действие', type: 'select', default: 'pow', options: [{ value: 'pow', label: 'Степень' }, { value: 'root', label: 'Корень' }] },
      { id: 'x', label: 'Число', type: 'number', default: '2' },
      { id: 'n', label: 'Показатель степени / корня', type: 'number', default: '10' },
    ],
    compute: (v) => {
      const x = num(v.x), n = num(v.n);
      if (!Number.isFinite(x) || !Number.isFinite(n)) return e('Введите число и показатель');
      let r: number;
      if (v.mode === 'root') {
        if (n === 0) return e('Показатель корня не может быть нулём');
        if (x === 0 && n < 0) return e('Нельзя делить на ноль');
        if (x < 0) {
          if (Number.isInteger(n) && Math.abs(n) % 2 === 1) r = -Math.pow(-x, 1 / n);
          else return e('Корень чётной степени из отрицательного числа не определён среди вещественных чисел');
        } else r = Math.pow(x, 1 / n);
      } else {
        if (x === 0 && n <= 0) return e('Ноль в нулевой или отрицательной степени не определён');
        if (x < 0 && !Number.isInteger(n)) return e('Отрицательное число нельзя возвести в дробную степень');
        r = Math.pow(x, n);
      }
      if (!Number.isFinite(r)) return e('Результат слишком велик для отображения');
      const items: { label: string; value: string; big?: boolean }[] = [{ label: v.mode === 'root' ? `Корень ${fmtSig(n)}-й степени` : `${fmtSig(x)} в степени ${fmtSig(n)}`, value: fmtSig(r), big: true }];
      const add = (l: string, val: number) => { if (Number.isFinite(val)) items.push({ label: l, value: fmtSig(val) }); };
      add('Квадрат', x * x); add('Куб', x * x * x);
      if (x >= 0) add('Квадратный корень', Math.sqrt(x));
      add('Кубический корень', Math.cbrt(x));
      if (x !== 0) add('Обратное число (1/x)', 1 / x);
      return { items };
    },
  },
  {
    slug: 'okruglenie-chisel',
    title: 'Округление чисел',
    h1: 'Округление чисел онлайн: до десятых, сотых, целых',
    description: 'Округлите число до нужного знака: по правилам математики, банковским способом, вверх, вниз или отбросив дробь. Можно округлять до десятков и сотен.',
    about: 'Введите число и количество знаков после запятой (отрицательное — для округления до десятков, сотен). Калькулятор покажет результат всеми способами сразу.',
    category: 'math', icon: 'Hash',
    keywords: ['округление чисел', 'округлить до десятых', 'округлить до сотых', 'округлить до целого', 'калькулятор округления', 'банковское округление', 'округлить в большую сторону', 'округлить до тысяч'],
    fields: [
      { id: 'x', label: 'Число', type: 'number', default: '2,675' },
      { id: 'd', label: 'Знаков после запятой', type: 'number', default: '2', hint: '0 — до целого, −1 — до десятков, −2 — до сотен', slider: { min: -3, max: 8, step: 1 } },
      { id: 'm', label: 'Способ', type: 'select', default: 'half', options: [{ value: 'half', label: 'По правилам математики' }, { value: 'even', label: 'Банковское (к чётному)' }, { value: 'ceil', label: 'Вверх' }, { value: 'floor', label: 'Вниз' }, { value: 'trunc', label: 'Отбросить дробь' }] },
    ],
    compute: (v) => {
      const x = num(v.x), d = Math.round(num(v.d));
      if (!Number.isFinite(x) || !Number.isFinite(d) || d < -9 || d > 12) return e('Введите число и количество знаков от −9 до 12');
      if (Math.abs(x) * Math.pow(10, d) >= 1e15) return e('Число слишком велико для такого округления');
      const names: Record<string, string> = { half: 'По правилам математики', even: 'Банковское', ceil: 'Вверх', floor: 'Вниз', trunc: 'Отбросить дробь' };
      const main = roundTo(x, d, v.m);
      return {
        items: [
          { label: names[v.m] ?? 'Результат', value: fmtSig(main), big: true },
          ...Object.keys(names).filter((k) => k !== v.m).map((k) => ({ label: names[k], value: fmtSig(roundTo(x, d, k)) })),
        ],
        table: { title: 'Выбранный способ по разным знакам', columns: ['Знаков', 'Результат'], rows: [-2, -1, 0, 1, 2, 3, 4].map((k) => [String(k), fmtSig(roundTo(x, k, v.m))]) },
        note: 'Банковское округление отправляет ровно половину к ближайшему чётному: 2,5 → 2, 3,5 → 4. Так ошибки не копятся в одну сторону.',
      };
    },
  },
];

/* ================= РЕМОНТ И СТРОИТЕЛЬСТВО ================= */
const CONS_A: Calc[] = [
  {
    slug: 'raschet-trotuarnoj-plitki',
    title: 'Расчёт тротуарной плитки',
    h1: 'Расчёт тротуарной плитки, песка и щебня',
    description: 'Рассчитайте количество тротуарной плитки для дорожки, двора или площадки, а также объём песка и щебня для основания. Учтён запас на подрезку и бой.',
    about: 'Введите размеры площадки и плитки, толщину песчаной и щебёночной подушки. Калькулятор определит число плиток, площадь с запасом, объёмы материалов основания и стоимость плитки.',
    category: 'construction', icon: 'BrickWall',
    keywords: ['расчёт тротуарной плитки', 'сколько нужно плитки на двор', 'калькулятор тротуарной плитки', 'объём песка под плитку', 'щебень под тротуарную плитку', 'плитка на дорожку расчёт', 'укладка плитки на площадку', 'количество плитки на м2'],
    fields: [
      { id: 'L', label: 'Длина площадки', type: 'number', default: '10', suffix: 'м' },
      { id: 'W', label: 'Ширина площадки', type: 'number', default: '4', suffix: 'м' },
      { id: 'tl', label: 'Длина плитки', type: 'number', default: '200', suffix: 'мм' },
      { id: 'tw', label: 'Ширина плитки', type: 'number', default: '100', suffix: 'мм' },
      { id: 'res', label: 'Запас на подрезку и бой', type: 'number', default: '10', suffix: '%', slider: { min: 0, max: 25, step: 1 } },
      { id: 'sand', label: 'Песчаная подушка', type: 'number', default: '50', suffix: 'мм' },
      { id: 'grv', label: 'Щебёночное основание', type: 'number', default: '100', suffix: 'мм' },
      { id: 'price', label: 'Цена плитки', type: 'number', default: '1200', suffix: '₽/м²' },
    ],
    compute: (v) => {
      const L = num(v.L), W = num(v.W), tl = num(v.tl), tw = num(v.tw), res = num(v.res) || 0, sd = num(v.sand) || 0, gr = num(v.grv) || 0, pr = num(v.price) || 0;
      if (!pos(L, W, tl, tw) || !nn(res, sd, gr, pr)) return e('Укажите размеры площадки и плитки');
      const A = L * W, At = (tl * tw) / 1e6, Ar = A * (1 + res / 100), cnt = Math.ceil(Ar / At);
      const vs = (A * sd) / 1000, vg = (A * gr) / 1000;
      return {
        items: [
          { label: 'Плитки', value: `${fmt(cnt, 0)} шт.`, big: true },
          { label: 'Площадь покрытия', value: `${fmt(A, 2)} м²` },
          { label: 'Площадь плитки с запасом', value: `${fmt(Ar, 2)} м²` },
          { label: 'Песок (подушка)', value: `${fmt(vs, 2)} м³ (с уплотнением ≈ ${fmt(vs * 1.15, 2)} м³)` },
          { label: 'Щебень (основание)', value: `${fmt(vg, 2)} м³ (с уплотнением ≈ ${fmt(vg * 1.2, 2)} м³)` },
          { label: 'Стоимость плитки', value: money(Ar * pr) },
        ],
        table: { title: 'Материалы', columns: ['Материал', 'Количество'], rows: [['Тротуарная плитка', `${fmt(cnt, 0)} шт. / ${fmt(Ar, 2)} м²`], ['Песок', `${fmt(vs * 1.15, 2)} м³`], ['Щебень', `${fmt(vg * 1.2, 2)} м³`]] },
        note: 'Коэффициенты уплотнения песка (1,15) и щебня (1,2) средние; сухую смесь для заполнения швов закупайте отдельно.',
      };
    },
  },
  {
    slug: 'raschet-doski-pola',
    title: 'Расчёт доски для пола',
    h1: 'Расчёт половой доски и лаг на пол',
    description: 'Рассчитайте количество половой доски для комнаты с учётом длины заготовок и запаса, объём пиломатериала в кубометрах и число лаг под настил.',
    about: 'Введите размеры комнаты и параметры доски: рабочую ширину, длину и толщину. Калькулятор посчитает число досок, кубатуру и количество лаг с заданным шагом.',
    category: 'construction', icon: 'Layers',
    keywords: ['расчёт половой доски', 'сколько досок на пол', 'калькулятор доски для пола', 'расчёт лаг для пола', 'шаг лаг под доску', 'кубатура половой доски', 'доска пола в кубах', 'шпунтованная доска расчёт'],
    fields: [
      { id: 'L', label: 'Длина комнаты (вдоль досок)', type: 'number', default: '5', suffix: 'м' },
      { id: 'W', label: 'Ширина комнаты', type: 'number', default: '3.6', suffix: 'м' },
      { id: 'bw', label: 'Рабочая ширина доски', type: 'number', default: '120', suffix: 'мм', hint: 'Без учёта шпунта' },
      { id: 'bl', label: 'Длина доски', type: 'number', default: '6', suffix: 'м' },
      { id: 'th', label: 'Толщина доски', type: 'number', default: '28', suffix: 'мм' },
      { id: 'res', label: 'Запас', type: 'number', default: '7', suffix: '%', slider: { min: 0, max: 20, step: 1 } },
      { id: 'step', label: 'Шаг лаг', type: 'number', default: '0.5', suffix: 'м' },
    ],
    compute: (v) => {
      const L = num(v.L), W = num(v.W), bw = num(v.bw), bl = num(v.bl), th = num(v.th), res = num(v.res) || 0, st = num(v.step);
      if (!pos(L, W, bw, bl, th, st) || !nn(res)) return e('Укажите размеры комнаты, доски и шаг лаг');
      const rows = Math.ceil((W * 1000) / bw);
      if (rows > 5000) return e('Слишком много рядов: проверьте ширину доски');
      const boards = bl >= L ? Math.ceil(rows / Math.floor(bl / L)) : rows * Math.ceil(L / bl);
      const withRes = Math.ceil(boards * (1 + res / 100));
      const vol = withRes * bl * (bw / 1000) * (th / 1000);
      const lags = Math.floor(L / st) + 1;
      return {
        items: [
          { label: 'Досок с запасом', value: `${fmt(withRes, 0)} шт. по ${fmt(bl, 2)} м`, big: true },
          { label: 'Рядов досок в комнате', value: fmt(rows, 0) },
          { label: 'Без запаса', value: `${fmt(boards, 0)} шт.` },
          { label: 'Объём пиломатериала', value: `${fmt(vol, 3)} м³` },
          { label: 'Площадь пола', value: `${fmt(L * W, 2)} м²` },
          { label: 'Лаги', value: `${fmt(lags, 0)} шт. по ${fmt(W, 2)} м (всего ${fmt(lags * W, 1)} пог. м)` },
        ],
        note: bl >= L ? `Из одной доски выкраивается ${Math.floor(bl / L)} ${plural(Math.floor(bl / L), ['ряд', 'ряда', 'рядов'])} длиной ${fmt(L, 2)} м; остатки учтены.` : 'Доска короче комнаты: ряды набираются стыками на лагах, стыки разносите вразбежку.',
      };
    },
  },
];

/* ================= ДОМ И БЫТ ================= */
const HOME_A: Calc[] = [
  {
    slug: 'raschet-vremeni-raboty-ibp',
    title: 'Время работы ИБП',
    h1: 'Время автономной работы ИБП от аккумулятора',
    description: 'Рассчитайте, сколько часов проработает источник бесперебойного питания от аккумуляторов при заданной нагрузке, и сколько АКБ нужно для нужного времени.',
    about: 'Введите ёмкость и напряжение батарей, мощность нагрузки, КПД инвертора и допустимую глубину разряда. Калькулятор покажет время работы и график зависимости от нагрузки.',
    category: 'home', icon: 'Battery',
    keywords: ['время работы ибп', 'расчёт автономии ибп', 'сколько проработает ибп', 'какой аккумулятор нужен для ибп', 'расчёт аккумулятора для котла', 'ёмкость акб под нагрузку', 'ибп для газового котла расчёт', 'автономное питание расчёт времени'],
    fields: [
      { id: 'ah', label: 'Ёмкость одной батареи', type: 'number', default: '100', suffix: 'А·ч' },
      { id: 'u', label: 'Напряжение батарей', type: 'number', default: '12', suffix: 'В' },
      { id: 'cnt', label: 'Количество батарей (параллельно)', type: 'number', default: '1' },
      { id: 'p', label: 'Нагрузка', type: 'number', default: '200', suffix: 'Вт', slider: { min: 20, max: 3000, step: 10 } },
      { id: 'eff', label: 'КПД инвертора', type: 'number', default: '90', suffix: '%' },
      { id: 'dod', label: 'Допустимый разряд', type: 'number', default: '50', suffix: '%', hint: 'Свинцовые АКБ — 50 %, литиевые — 80–90 %' },
      { id: 'goal', label: 'Нужное время работы', type: 'number', default: '8', suffix: 'ч' },
    ],
    compute: (v) => {
      const ah = num(v.ah), u = num(v.u), cnt = Math.round(num(v.cnt)), p = num(v.p), eff = num(v.eff), dod = num(v.dod), goal = num(v.goal) || 0;
      if (!pos(ah, u, cnt, p, eff, dod) || eff > 100 || dod > 100 || !nn(goal)) return e('Укажите ёмкость, напряжение, нагрузку, КПД и разряд (до 100 %)');
      const usable = ah * u * cnt * (dod / 100) * (eff / 100), hrs = usable / p, per = (u * (eff / 100) * (dod / 100));
      const hm = Math.floor(hrs), mm = Math.round((hrs - hm) * 60);
      const items = [
        { label: 'Время работы', value: mm === 60 ? `${hm + 1} ч` : `${hm} ч ${mm} мин`, big: true },
        { label: 'Полезная энергия', value: `${fmt(usable, 0)} Вт·ч` },
        { label: 'Ток от батарей', value: `${fmt(p / (u * (eff / 100)), 1)} А` },
      ];
      if (goal > 0) {
        const need = Math.ceil((p * goal) / (per * ah));
        items.push({ label: `Батарей на ${fmt(goal, 1)} ч`, value: `${fmt(need, 0)} шт. по ${fmt(ah, 0)} А·ч` });
      }
      const pts: [number, number][] = [0.25, 0.5, 0.75, 1, 1.5, 2, 3].map((k) => [p * k, usable / (p * k)]);
      return { items, plot: { title: 'Время работы при разной нагрузке', xLabel: 'Вт', yLabel: 'часов', series: [{ name: 'Автономия', points: pts }], marks: [{ x: p, y: hrs, label: 'ваша нагрузка' }] }, note: 'Расчёт идеальный: на холоде и при больших токах реальная ёмкость АКБ ниже, добавляйте запас 15–20 %.' };
    },
  },
];

/* ================= ИНСТРУМЕНТЫ ================= */
const TOOLS_A: Calc[] = [
  {
    slug: 'kalkulyator-sootnosheniya-storon',
    title: 'Соотношение сторон',
    h1: 'Калькулятор соотношения сторон изображения',
    description: 'Пересчитайте размер изображения или видео с сохранением пропорций: новая ширина или высота, соотношение сторон 16:9, 4:3, мегапиксели и таблица размеров.',
    about: 'Введите исходные размеры и одну новую сторону — вторая считается автоматически. Калькулятор определит соотношение сторон и покажет размеры для популярных форматов.',
    category: 'tools', icon: 'Monitor',
    keywords: ['соотношение сторон', 'калькулятор соотношения сторон', 'изменить размер с сохранением пропорций', 'пропорции изображения', 'соотношение 16 на 9 размеры', 'пересчитать высоту по ширине', 'размер картинки пропорционально', 'соотношение сторон видео'],
    fields: [
      { id: 'w', label: 'Исходная ширина', type: 'number', default: '1920', suffix: 'px' },
      { id: 'h', label: 'Исходная высота', type: 'number', default: '1080', suffix: 'px' },
      { id: 'mode', label: 'Что задать', type: 'select', default: 'w', options: [{ value: 'w', label: 'Новая ширина' }, { value: 'h', label: 'Новая высота' }] },
      { id: 'nv', label: 'Новое значение', type: 'number', default: '1280', suffix: 'px' },
    ],
    compute: (v) => {
      const w = Math.round(num(v.w)), h = Math.round(num(v.h)), nv = num(v.nv);
      if (!pos(w, h, nv)) return e('Укажите положительные размеры');
      const g = gcdN(w, h), nw = v.mode === 'h' ? (nv * w) / h : nv, nh = v.mode === 'h' ? nv : (nv * h) / w;
      if (nw > 1e6 || nh > 1e6) return e('Размер слишком велик');
      const W = Math.round(nw), H = Math.round(nh), common: [string, number, number][] = [['1:1', 1, 1], ['4:3', 4, 3], ['3:2', 3, 2], ['16:10', 16, 10], ['16:9', 16, 9], ['21:9', 21, 9], ['9:16', 9, 16]];
      return {
        items: [
          { label: 'Новый размер', value: `${fmt(W, 0)} × ${fmt(H, 0)} px`, big: true },
          { label: 'Соотношение сторон', value: g > 0 ? `${w / g}:${h / g}` : '—' },
          { label: 'Десятичное', value: fmt(w / h, 4) },
          { label: 'Масштаб', value: pct((W / w) * 100, 1) },
          { label: 'Мегапиксели', value: `${fmt((W * H) / 1e6, 2)} Мп` },
        ],
        table: { title: `Высота при ширине ${fmt(W, 0)} px`, columns: ['Формат', 'Размер, px'], rows: common.map(([l, a, b]) => [l, `${fmt(W, 0)} × ${fmt(Math.round((W * b) / a), 0)}`]) },
      };
    },
  },
  {
    slug: 'vremya-skachivaniya-fajla',
    title: 'Время скачивания файла',
    h1: 'Сколько времени скачивается файл: калькулятор',
    description: 'Узнайте, за какое время скачается файл при вашей скорости интернета: от килобайт до терабайт, с учётом потерь трафика. Таблица времени для разных скоростей.',
    about: 'Введите размер файла и скорость соединения. Калькулятор переведёт биты в байты, учтёт служебные потери и покажет время загрузки, а также сравнение со стандартными скоростями.',
    category: 'tools', icon: 'Wifi',
    keywords: ['время скачивания файла', 'сколько скачивается файл', 'калькулятор скорости загрузки', 'за сколько скачается игра', 'мегабиты в мегабайты', 'скорость интернета и время загрузки', 'сколько качать 50 гб', 'расчёт времени загрузки'],
    fields: [
      { id: 'sz', label: 'Размер файла', type: 'number', default: '50', slider: { min: 1, max: 500, step: 1 } },
      { id: 'su', label: 'Единица размера', type: 'select', default: 'gb', options: [{ value: 'kb', label: 'КБ' }, { value: 'mb', label: 'МБ' }, { value: 'gb', label: 'ГБ' }, { value: 'tb', label: 'ТБ' }] },
      { id: 'sp', label: 'Скорость соединения', type: 'number', default: '100' },
      { id: 'pu', label: 'Единица скорости', type: 'select', default: 'mbit', options: [{ value: 'kbit', label: 'Кбит/с' }, { value: 'mbit', label: 'Мбит/с' }, { value: 'gbit', label: 'Гбит/с' }, { value: 'mbyte', label: 'Мбайт/с' }] },
      { id: 'oh', label: 'Потери на служебный трафик', type: 'number', default: '5', suffix: '%' },
    ],
    compute: (v) => {
      const U: Record<string, number> = { kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 };
      const P: Record<string, number> = { kbit: 125, mbit: 125000, gbit: 125e6, mbyte: 1024 ** 2 };
      const sz = num(v.sz), sp = num(v.sp), oh = num(v.oh) || 0;
      if (!pos(sz, sp) || !(oh >= 0 && oh < 100) || !U[v.su] || !P[v.pu]) return e('Укажите размер файла и скорость');
      const bytes = sz * U[v.su], bps = sp * P[v.pu] * (1 - oh / 100), sec = bytes / bps;
      return {
        items: [
          { label: 'Время скачивания', value: dur(sec), big: true },
          { label: 'Реальная скорость', value: `${fmt(bps / 1024 ** 2, 2)} МБ/с` },
          { label: 'В минутах', value: fmt(sec / 60, 1) },
          { label: 'Размер файла', value: `${fmt(bytes / 1024 ** 3, 3)} ГБ` },
        ],
        table: { title: 'Тот же файл на других скоростях', columns: ['Скорость', 'Время'], rows: [10, 50, 100, 300, 500, 1000].map((m) => [`${fmt(m, 0)} Мбит/с`, dur(bytes / (m * 125000 * (1 - oh / 100)))]) },
        note: 'Размер считается в двоичных единицах (1 ГБ = 1024 МБ), скорость — в десятичных, как у провайдеров.',
      };
    },
  },
];

/* ================= SEO-ТЕКСТЫ ================= */
type Extra = Pick<Calc, 'article' | 'formula' | 'faq'>;
const TEXT: Record<string, Extra> = {
  'kalkulyator-rassrochki': {
    formula: 'Платёж = (цена в рассрочку − взнос) / n; эффективная ставка r из уравнения (цена сразу − взнос) = платёж × (1 − (1 + r)^−n) / r; годовая = (1 + r)^12 − 1',
    article: [
      'Рассрочка часто выглядит бесплатной, но магазины нередко закладывают проценты в цену: при оплате сразу товар стоит меньше. Калькулятор сравнивает две цены и вычисляет, какую годовую ставку вы фактически платите за отсрочку платежа.',
      'Пример: ноутбук стоит 100 000 ₽ при оплате сразу и 112 000 ₽ в рассрочку на 12 месяцев с первым взносом 10 000 ₽. Платёж составит 8 500 ₽ в месяц, переплата — 12 000 ₽ (12 %), а эффективная ставка около 26,5 % годовых. Это заметно выше, чем кажется по размеру наценки, потому что долг гасится равными частями и в среднем «в долгу» вы находитесь около полугода.',
      'Для оценки выгоды рассрочка сравнивается со вкладом. При оплате сразу вы отдаёте все деньги, а в рассрочку оставляете часть на вкладе и платите из неё. Если доход по вкладу меньше переплаты, выгоднее заплатить сразу — как в примере при ставке вклада 14 %.',
      'Типичные ошибки: смотреть только на размер ежемесячного платежа, не спрашивать цену при оплате сразу и забывать о штрафах за просрочку. Перед оформлением уточните, нет ли скрытых комиссий, обязательной страховки или потери скидки при досрочном закрытии.',
    ],
    faq: [
      { q: 'Чем рассрочка отличается от кредита?', a: 'Рассрочку оформляет магазин или банк-партнёр, и формально процентов нет, но они могут быть заложены в цену товара. Кредит содержит открытую ставку, которая прописана в договоре и поддаётся сравнению.' },
      { q: 'Как узнать реальную ставку рассрочки?', a: 'Сравните цену при оплате сразу и цену в рассрочку, затем введите их в калькулятор вместе со сроком и взносом. Он найдёт эффективную годовую ставку, которую можно сравнивать с кредитами и вкладами.' },
      { q: 'Когда рассрочка действительно выгодна?', a: 'Рассрочка выгодна, если цены в обоих вариантах совпадают или переплата меньше дохода, который приносят свободные деньги на вкладе или в бизнесе. Тогда вы сохраняете ликвидность и ничего не теряете.' },
    ],
  },
  'polnaya-stoimost-kredita-psk': {
    formula: 'Платёж = S × i / (1 − (1 + i)^−n) + плата в месяц; ПСК = 12 × x × 100 %, где x — ставка за месяц из уравнения (S − разовые платежи) = платёж × (1 − (1 + x)^−n) / x',
    article: [
      'Полная стоимость кредита (ПСК) показывает, сколько вы реально платите за заём в годовых процентах с учётом комиссий, страховки и других обязательных платежей. Номинальная ставка в рекламе часто ниже ПСК, потому что не включает эти расходы.',
      'Пример: кредит 500 000 ₽ на 36 месяцев под 16 % годовых с комиссией 25 000 ₽ при выдаче. Платёж по аннуитету — 17 578,52 ₽, а всего вы вернёте 657 826,59 ₽. Реальная стоимость заёмных денег — ПСК 19,69 % годовых, то есть почти на 3,7 п. п. выше заявленной ставки.',
      'Калькулятор находит ставку, при которой сумма, которую вы реально получили на руки, равна сумме дисконтированных платежей. Показана и эффективная ставка с учётом капитализации (21,57 %): она отражает, что проценты по сути начисляются каждый месяц.',
      'Сравнивайте кредиты по ПСК, а не по ставке. Банки обязаны указывать ПСК на первой странице договора и в рекламе. Если цифра в договоре отличается от расчёта на сотые доли процента — это нормально: в нормативах применяется свой базовый период и округление.',
    ],
    faq: [
      { q: 'Что входит в полную стоимость кредита?', a: 'В ПСК входят проценты, комиссии за выдачу и обслуживание, платежи за обязательное страхование и другие расходы, без которых кредит не выдадут. Добровольные услуги, от которых можно отказаться, в расчёт не включаются.' },
      { q: 'Почему ПСК выше процентной ставки?', a: 'Ставка отражает только проценты на остаток долга. ПСК добавляет к ним разовые и ежемесячные платежи, поэтому при любой комиссии итоговая годовая стоимость заёма оказывается выше заявленной ставки в договоре.' },
      { q: 'Как снизить ПСК?', a: 'Откажитесь от необязательной страховки, выбирайте кредиты без комиссий, а также сокращайте срок и гасите досрочно: тогда доля разовых платежей в общей стоимости займа уменьшается.' },
    ],
  },
  'kalkulyator-dividendov': {
    formula: 'Дивиденды = акций × дивиденд на акцию; налог = дивиденды × ставка; доходность = дивиденд / цена × 100 %; акций для цели = цель × 12 / (дивиденд × (1 − ставка))',
    article: [
      'Дивиденды — часть прибыли компании, которую она выплачивает акционерам. Калькулятор показывает, сколько денег придёт на брокерский счёт после удержания налога, и какой доходностью обладает ваш портфель по текущей цене акций.',
      'Пример: у вас 1000 акций, компания платит 35 ₽ на акцию в год, цена бумаги 300 ₽. Дивидендная доходность — 11,67 %, до налога вы получите 35 000 ₽. При ставке 13 % налог составит 4 550 ₽, а на руки останется 30 450 ₽, или около 2 537 ₽ в месяц.',
      'Блок «Желаемый доход» отвечает на популярный вопрос о пассивном доходе. Чтобы получать 30 000 ₽ в месяц при тех же условиях, нужно около 11 800 акций на сумму 3,5 млн ₽. Видно, насколько большой капитал требуется для заметного регулярного дохода.',
      'Помните о рисках: дивиденды не гарантированы, их могут сократить или отменить, а высокая доходность иногда сигнализирует о падении цены акции. Для оценки смотрите на историю выплат и долю прибыли, которую компания направляет на дивиденды.',
    ],
    faq: [
      { q: 'Какой налог на дивиденды платят в России?', a: 'Резиденты платят НДФЛ по прогрессивной шкале: 13 % с доходов до 2,4 млн ₽ в год и 15 % с суммы выше. Для нерезидентов обычно действует ставка 15 %. Налог удерживает брокер.' },
      { q: 'Как считается дивидендная доходность?', a: 'Дивидендная доходность равна годовому дивиденду на акцию, делённому на её текущую цену, в процентах. Она меняется вместе с ценой: чем дешевле акция, тем выше доходность при тех же выплатах.' },
      { q: 'Сколько акций нужно для пассивного дохода?', a: 'Умножьте желаемый месячный доход на 12 и разделите на дивиденд на акцию после налога. Калькулятор делает это сам и сразу показывает необходимую стоимость портфеля.' },
    ],
  },
  'pravilo-72-udvoenie-kapitala': {
    formula: 'Срок удвоения ≈ 72 / доходность (%); точно: ln 2 / ln(1 + r); срок до цели = ln(цель / начальная сумма) / ln(1 + r)',
    article: [
      'Правило 72 — простой способ оценить, за сколько лет деньги удвоятся при сложном проценте. Достаточно разделить 72 на годовую доходность в процентах: при 9 % получится 8 лет. Так можно прикинуть срок в уме без калькулятора.',
      'Точная формула использует логарифмы: срок удвоения равен ln 2, делённому на ln(1 + r). При 9 % точное значение — 8,04 года, то есть правило 72 ошибается на сотые доли года. Правило 70 даёт 7,78 года и точнее подходит для низких ставок, а правило 72 удобнее, потому что 72 делится на многие числа.',
      'Калькулятор также считает срок до вашей цели. Пример: чтобы превратить 500 000 ₽ в 2 000 000 ₽ при 9 % годовых, потребуется около 16,1 лет — это два удвоения подряд. График показывает рост капитала по годам и отмечает момент достижения цели.',
      'Правило полезно и с инфляцией: при 8 % годовых покупательная способность денег уменьшается вдвое примерно за 9 лет. Учтите, что расчёт не включает налоги, комиссии и дополнительные взносы, которые сильно ускоряют рост капитала.',
    ],
    faq: [
      { q: 'Почему именно 72?', a: 'Число 72 хорошо делится на 2, 3, 4, 6, 8, 9 и 12, поэтому приблизительный срок удвоения легко считать в уме. Математически ln 2 ≈ 0,693, а значение 72 лучше подходит для ставок 6–10 %.' },
      { q: 'Насколько точно правило 72?', a: 'Для доходности 6–10 % годовых ошибка не превышает нескольких сотых года. При очень высоких или очень низких ставках отклонение растёт, и лучше пользоваться точной логарифмической формулой.' },
      { q: 'Можно ли применять правило к инфляции?', a: 'Да, разделите 72 на годовую инфляцию в процентах, чтобы узнать, за сколько лет деньги потеряют половину покупательной способности. При инфляции 9 % это произойдёт примерно за 8 лет.' },
    ],
  },
  'kalkulyator-podpisok': {
    formula: 'Расход в год = Σ подписок × 12; за 5 лет = Σ × 60; доля от дохода = Σ / доход × 100 %',
    article: [
      'Небольшие ежемесячные списания трудно заметить, но за год они складываются в значительную сумму. Калькулятор помогает собрать все подписки в одном месте и увидеть полную картину: сколько вы платите в месяц, за год и за пять лет.',
      'Пример: видео 399 ₽, музыка 249 ₽, облако 199 ₽, игровой сервис 599 ₽, книги и обучение 490 ₽ и прочие 300 ₽. Это 2 236 ₽ в месяц, 26 832 ₽ в год и 134 160 ₽ за пять лет. При доходе 90 000 ₽ подписки забирают 2,5 % бюджета.',
      'Диаграмма показывает, на какую категорию уходит больше всего денег, а блок «самая дорогая категория» подсказывает, с чего начать оптимизацию. Часто выгоднее отказаться от одного дорогого сервиса, чем от нескольких дешёвых.',
      'Как сократить расходы: раз в квартал проверяйте списания в банковском приложении, переходите на годовую оплату со скидкой, делите семейные тарифы и отключайте автопродление у сервисов, которыми не пользуетесь больше месяца.',
    ],
    faq: [
      { q: 'Как найти все свои подписки?', a: 'Посмотрите регулярные списания в выписке банковской карты за последние три месяца, проверьте раздел подписок в магазинах приложений и электронную почту с квитанциями об оплате.' },
      { q: 'Выгоднее платить за год или помесячно?', a: 'Годовая оплата обычно дешевле на 10–30 %, но требует сразу крупной суммы и теряется, если вы перестанете пользоваться сервисом. Берите её только для тех подписок, которые точно нужны круглый год.' },
      { q: 'Сколько процентов дохода разумно тратить на подписки?', a: 'Жёсткой нормы нет, но ориентир — не более 2–3 % ежемесячного дохода. Если расходы выше, стоит пересмотреть список и оставить сервисы, которыми вы действительно пользуетесь регулярно.' },
    ],
  },
  'nalog-na-pribyl-organizacij': {
    formula: 'База = доходы − расходы − убыток прошлых лет; налог = база × (федеральная + региональная ставка); чистая прибыль = прибыль до налога − налог',
    article: [
      'Налог на прибыль платят организации на общей системе налогообложения. С 2025 года основная ставка составляет 25 %: 8 % уходит в федеральный бюджет и 17 % — в региональный, который вправе снижать свою часть для отдельных категорий налогоплательщиков.',
      'Налоговая база — это разница между доходами и подтверждёнными расходами. Пример: доходы 12 млн ₽, расходы 9,5 млн ₽, прибыль 2,5 млн ₽. Налог составит 625 000 ₽, из них 200 000 ₽ федеральная часть и 425 000 ₽ региональная. Чистая прибыль после налога — 1 875 000 ₽.',
      'Если в прошлых периодах был убыток, им можно уменьшить базу. Поле «Лимит списания» позволяет учесть ограничение, если оно действует: например, при лимите 50 % за один период можно списать не больше половины прибыли.',
      'Расходы должны быть экономически обоснованы и документально подтверждены. Для компаний с льготами (IT-организации, резиденты особых зон и др.) ставки отличаются — их можно изменить вручную в полях ставок.',
    ],
    faq: [
      { q: 'Какая ставка налога на прибыль действует в 2026 году?', a: 'Основная ставка — 25 %, из которых 8 % федеральная и 17 % региональная часть. Для отдельных видов деятельности и участников региональных программ действуют пониженные ставки, их нужно проверять отдельно.' },
      { q: 'Кто платит налог на прибыль?', a: 'Налог платят организации на общей системе налогообложения. Компании на упрощённой системе вместо него платят налог по УСН, а индивидуальные предприниматели облагаются НДФЛ или специальными режимами.' },
      { q: 'Можно ли уменьшить налог на убытки прошлых лет?', a: 'Да, убыток прошлых периодов можно переносить на будущие и уменьшать им налоговую базу. В отдельные годы действовало ограничение на долю базы, поэтому лимит в калькуляторе можно менять.' },
    ],
  },
  'kalkulyator-osago': {
    formula: 'Стоимость = ТБ × КТ × КБМ × КВС × КМ × КС × КО',
    article: [
      'Стоимость ОСАГО определяется формулой: базовый тариф страховой компании умножается на набор коэффициентов. Размер базового тарифа каждая компания выбирает сама в пределах коридора, который устанавливает Банк России, а коэффициенты задаёт нормативный акт одинаково для всех.',
      'Территориальный коэффициент зависит от места регистрации владельца: он выше в крупных городах с интенсивным движением. КБМ отражает историю аварийности: при отсутствии ДТП класс растёт, и скидка достигает 50 %. КМ зависит от мощности двигателя: от 0,6 до 50 л. с. до 1,6 свыше 150 л. с.',
      'КС — срок использования автомобиля в году: при использовании 3 месяцев коэффициент 0,5, при 9 месяцах и более — 1. КО повышает цену при полисе без ограничения списка водителей. Пример: при базе 5 230 ₽, КТ 1,8, КМ 1,2 и остальных коэффициентах, равных 1, полис обойдётся в 11 296,80 ₽.',
      'Калькулятор даёт ориентировочную цену. Страховщик может применить иную базовую ставку, а данные о КБМ и возрасте водителя проверяются по базе РСА. Сравнивайте предложения нескольких компаний: при одинаковых коэффициентах разница определяется только базовым тарифом.',
    ],
    faq: [
      { q: 'От чего зависит стоимость ОСАГО?', a: 'От базового тарифа страховщика, региона регистрации, безаварийного стажа (КБМ), мощности двигателя, возраста и стажа водителей, срока использования и количества водителей, допущенных к управлению автомобилем.' },
      { q: 'Что такое КБМ в ОСАГО?', a: 'Коэффициент бонус-малус зависит от числа лет без аварий по вашей вине. Начальный класс 3 даёт коэффициент 1, каждый безаварийный год снижает цену, а ДТП возвращает вас на более высокий класс.' },
      { q: 'Почему полис без ограничения водителей дороже?', a: 'При неограниченном списке водителей применяется повышающий коэффициент КО, так как к управлению допущены любые люди. При ограниченном списке учитываются возраст, стаж и аварийность конкретных водителей.' },
    ],
  },
  'skolko-dnej-ya-prozhil': {
    formula: 'Дни = (дата расчёта − дата рождения) в сутках; часы = дни × 24; минуты = дни × 1440; секунды = дни × 86 400',
    article: [
      'Возраст принято считать в годах, но интересно взглянуть на жизнь в других единицах. Калькулятор показывает, сколько дней, недель, часов, минут и секунд вы прожили, и сколько времени осталось до следующего дня рождения.',
      'Пример: человек, родившийся 15 мая 1990 года, на 24 ноября 2026 года прожил 13 342 дня. Это 36 лет, 6 месяцев и 9 дней, около 1 906 недель и 320 208 часов. До ближайшего дня рождения остаётся 172 дня.',
      'Таблица круглых дат показывает, когда наступит ваш 10 000-й и 20 000-й день, а также миллиард секунд жизни — это 11 574 дня, примерно 31,7 лет. Такие даты можно отметить так же, как юбилей. Для людей, родившихся 29 февраля, день рождения в невисокосные годы считается 1 марта.',
      'Укажите произвольную дату в поле «На дату», чтобы узнать, сколько дней вам было в прошлом или будет в будущем — например, к началу учёбы, свадьбе или выходу на пенсию. День недели рождения тоже рассчитывается автоматически.',
    ],
    faq: [
      { q: 'Сколько дней в одном году жизни?', a: 'В среднем 365,25 дня с учётом високосных годов. Поэтому в 30 лет человек обычно прожил около 10 957 дней, а точное число зависит от количества високосных годов в вашей жизни.' },
      { q: 'Когда будет мой 10 000-й день?', a: 'Это примерно в 27 лет и 4 месяца. Точную дату калькулятор показывает в таблице круглых дат: введите свою дату рождения, и увидите календарный день и день недели.' },
      { q: 'Учитывается ли время рождения?', a: 'Нет, расчёт ведётся по календарным датам с точностью до суток. Количество часов и минут получено умножением числа дней, поэтому оно приблизительно и не учитывает время суток рождения.' },
    ],
  },
  'stepen-i-koren-chisla': {
    formula: 'Степень: xⁿ; корень: ⁿ√x = x^(1/n); обратное: x⁻ⁿ = 1 / xⁿ',
    article: [
      'Возведение в степень — это многократное умножение числа на себя. Калькулятор работает с целыми, дробными и отрицательными показателями: 2¹⁰ = 1 024, 9^0,5 = 3, а 2⁻³ = 0,125. Извлечение корня n-й степени — обратная операция.',
      'Корень можно записать как степень: квадратный корень равен степени 1/2, кубический — 1/3. Поэтому режим «Корень» эквивалентен возведению в дробную степень 1/n. Для 2 в степени 10 калькулятор дополнительно показывает квадрат (4), куб (8), корни (1,4142 и 1,2599) и обратное число 0,5.',
      'Ограничения связаны с областью определения. Корень чётной степени из отрицательного числа не имеет вещественного значения, а ноль в нулевой или отрицательной степени не определён. Отрицательное число можно возводить только в целую степень, зато корень нечётной степени из отрицательного числа вычисляется: ∛(−8) = −2.',
      'Типичная ошибка — путать порядок действий: −2² равно −4, а (−2)² равно 4. Вводите отрицательные основания как отдельное число, чтобы получить корректный результат без скобок.',
    ],
    faq: [
      { q: 'Как возвести число в дробную степень?', a: 'Дробная степень m/n означает корень n-й степени из числа в степени m. Например, 8 в степени 2/3 равно кубическому корню из 8 в квадрате, то есть 4. Основание должно быть неотрицательным.' },
      { q: 'Что такое отрицательная степень?', a: 'Отрицательная степень означает деление на число в положительной степени: x в степени −n равно 1, делённому на xⁿ. Например, 2 в степени −3 равно 1/8, то есть 0,125.' },
      { q: 'Можно ли извлечь корень из отрицательного числа?', a: 'Корень нечётной степени из отрицательного числа определён и отрицателен: кубический корень из −27 равен −3. Корень чётной степени извлечь нельзя, результат лежит в комплексных числах.' },
    ],
  },
  'okruglenie-chisel': {
    formula: 'Округление до d знаков: round(x × 10ᵈ) / 10ᵈ; при d < 0 округляется целая часть до десятков, сотен и т. д.',
    article: [
      'Округление заменяет число близким значением с меньшим количеством знаков. Классическое правило: если следующая цифра 5 или больше, предыдущая увеличивается, если меньше — остаётся прежней. Так 2,675 при округлении до сотых даёт 2,68.',
      'Банковское округление отличается для ровно половины: она округляется до ближайшего чётного. 2,5 превращается в 2, а 3,5 — в 4. Так при суммировании большого количества чисел ошибки не накапливаются в одну сторону, поэтому метод применяют в бухгалтерии и статистике.',
      'Округление вверх (потолок) и вниз (пол) всегда сдвигают число в заданную сторону — это удобно для расчёта материалов и упаковки. «Отбросить дробь» просто убирает лишние цифры, не меняя оставшихся. Для отрицательных чисел вверх означает к нулю, а вниз — от нуля.',
      'Отрицательное количество знаков позволяет округлять до десятков, сотен и тысяч: число 12 345 при −2 даёт 12 300. Калькулятор избегает известных ошибок двоичной арифметики с плавающей точкой, из-за которых в программировании 2,675 может округляться до 2,67.',
    ],
    faq: [
      { q: 'Как округлить число до десятых?', a: 'Посмотрите на цифру сотых: если она 5 и больше, цифру десятых увеличьте на единицу, иначе оставьте. Например, 3,47 округляется до 3,5, а 3,42 — до 3,4. В калькуляторе укажите один знак.' },
      { q: 'Что такое банковское округление?', a: 'Это способ, при котором значение ровно посередине округляется к ближайшему чётному числу. Так 0,5 становится 0, а 1,5 — 2. Метод уменьшает накопление ошибки при суммировании большого числа значений.' },
      { q: 'Как округлить до сотен или тысяч?', a: 'Введите отрицательное число знаков: −2 округляет до сотен, −3 — до тысяч. Например, 4 567 при −2 даёт 4 600, а при −3 — 5 000. Это удобно для оценки больших сумм.' },
    ],
  },
  'raschet-trotuarnoj-plitki': {
    formula: 'Плитки = площадь × (1 + запас) / (длина × ширина плитки); песок = площадь × толщина подушки; щебень = площадь × толщина основания',
    article: [
      'Тротуарная плитка укладывается на многослойное основание: утрамбованный грунт, щебень, песчаная подушка. Калькулятор считает не только количество плитки, но и объёмы материалов, чтобы вы могли заказать всё сразу и не делать повторных поездок.',
      'Количество плиток равно площади площадки с запасом, делённой на площадь одной плитки. Запас 5–10 % нужен на подрезку у бордюров и бой, для сложной геометрии и диагональной укладки берите 10–15 %. Пример: площадка 10 × 4 м, плитка 200 × 100 мм, запас 10 % — потребуется 2 200 штук (44 м²).',
      'Для основания при толщине песка 50 мм потребуется 2 м³ (с уплотнением около 2,3 м³), а для щебня 100 мм — 4 м³ (около 4,8 м³ с уплотнением). Фактические толщины зависят от нагрузки: для пешеходных дорожек достаточно 10–15 см основания, для парковки — 25–30 см.',
      'Не забудьте про бордюры, геотекстиль между грунтом и щебнем и сухую смесь для заполнения швов. Покупайте плитку из одной партии: оттенок и размеры в разных партиях могут отличаться.',
    ],
    faq: [
      { q: 'Какой запас плитки брать?', a: 'Для простой прямой укладки достаточно 5–7 %, для диагонали и сложных форм — 10–15 %. Запас нужен на подрезку у краёв и возможный бой при транспортировке и укладке материала.' },
      { q: 'Какой толщины делать подушку под плитку?', a: 'Песчаная подушка обычно 3–5 см, щебёночное основание — 10–15 см для пешеходных зон и 20–30 см для проезда автомобилей. Каждый слой послойно проливают водой и утрамбовывают виброплитой.' },
      { q: 'Сколько плиток в одном квадратном метре?', a: 'Разделите 1 м² на площадь одной плитки. При размере 200 × 100 мм площадь плитки 0,02 м², поэтому на метр уходит 50 штук без учёта запаса и ширины швов.' },
    ],
  },
  'raschet-doski-pola': {
    formula: 'Рядов = ширина комнаты / рабочая ширина доски; досок = рядов / (длина доски ÷ длина комнаты) × (1 + запас); лаг = длина комнаты / шаг + 1',
    article: [
      'Половая доска укладывается рядами вдоль комнаты. Калькулятор определяет число рядов по рабочей ширине доски, учитывает, сколько рядов можно выкроить из одной доски стандартной длины, и добавляет запас на подрезку и брак.',
      'Пример: комната 5 × 3,6 м, рабочая ширина доски 120 мм, длина доски 6 м, толщина 28 мм. Нужно 30 рядов, и из каждой доски 6 м выходит один ряд длиной 5 м. С запасом 7 % потребуется 33 доски, а общий объём пиломатериала составит 0,665 м³.',
      'Если доска короче комнаты, ряды набираются из нескольких заготовок, и стыки нужно делать вразбежку по лагам. Лаги укладываются поперёк досок с шагом 40–60 см: для комнаты 5 м при шаге 0,5 м потребуется 11 лаг по 3,6 м, то есть 39,6 погонных метра.',
      'Рабочая ширина — это видимая ширина доски без шпунта, она меньше номинальной на 8–10 мм. Перед укладкой доску выдерживают в помещении 5–7 дней, а между доской и стеной оставляют зазор 10–15 мм под температурное расширение.',
    ],
    faq: [
      { q: 'Какой шаг лаг выбрать?', a: 'Шаг лаг зависит от толщины доски: для доски 28–36 мм обычно 40–50 см, для более тонкой — 30–40 см. Чем толще доска, тем реже можно ставить лаги без прогиба.' },
      { q: 'Что такое рабочая ширина доски?', a: 'Это ширина видимой части доски после соединения в шпунт-гребень. Она меньше номинальной примерно на 8–10 мм, поэтому для расчёта рядов используйте именно рабочую ширину из характеристик производителя.' },
      { q: 'Сколько запаса брать на половую доску?', a: 'Обычно 5–10 %: на подрезку, неудачные участки и брак. Если комната сложной формы или часть досок короче нужной длины, лучше закладывать запас ближе к 10 %.' },
    ],
  },
  'raschet-vremeni-raboty-ibp': {
    formula: 'Время = ёмкость × напряжение × число АКБ × разряд × КПД / нагрузка; АКБ для цели = нагрузка × время / (напряжение × разряд × КПД × ёмкость одной АКБ)',
    article: [
      'Время автономной работы источника бесперебойного питания зависит от запаса энергии в аккумуляторах и мощности подключённой нагрузки. Энергия равна произведению ёмкости, напряжения и количества батарей, но использовать её целиком нельзя: свинцовые АКБ разряжают не глубже 50 %.',
      'Пример: одна батарея 100 А·ч, 12 В, нагрузка 200 Вт, КПД инвертора 90 %, допустимый разряд 50 %. Полезная энергия составляет 540 Вт·ч, поэтому ИБП проработает 2 часа 42 минуты. Для работы в течение 8 часов потребуется 3 такие батареи.',
      'График показывает, как время работы меняется с нагрузкой: при удвоении мощности автономия сокращается вдвое. Поэтому для котла отопления или маршрутизатора можно получить много часов, а для чайника или компьютера с монитором — несколько минут.',
      'В реальности время работы чуть меньше: на холоде ёмкость АКБ падает, а при больших токах включается эффект Пейкерта. Закладывайте запас 15–20 %. Для литиевых батарей допустимый разряд выше (80–90 %), поэтому при той же ёмкости они дают больше времени.',
    ],
    faq: [
      { q: 'Сколько проработает ИБП на аккумуляторе 100 А·ч?', a: 'При нагрузке 200 Вт, напряжении 12 В, КПД 90 % и разряде 50 % — около 2,7 часа. При нагрузке 100 Вт время удвоится, а при 400 Вт сократится вдвое.' },
      { q: 'Почему нельзя разряжать АКБ полностью?', a: 'Глубокий разряд сильно сокращает срок службы свинцовых аккумуляторов. Поэтому рекомендуется использовать не более 50 % ёмкости, тогда батарея выдержит значительно больше циклов заряда.' },
      { q: 'Как подобрать ИБП для газового котла?', a: 'Узнайте потребляемую мощность котла и насоса (обычно 60–150 Вт), задайте нужное время автономии и введите в калькулятор. Он покажет, сколько АКБ потребуется, с учётом КПД инвертора.' },
    ],
  },
  'kalkulyator-sootnosheniya-storon': {
    formula: 'Новая высота = новая ширина × высота / ширина; соотношение = ширина / НОД : высота / НОД',
    article: [
      'Соотношение сторон — это отношение ширины изображения к его высоте. Оно определяет форму кадра: 16:9 у большинства мониторов и видео, 4:3 у старых экранов, 1:1 у квадратных фотографий для соцсетей. Чтобы при изменении размера картинку не растянуло, оба размера нужно менять пропорционально.',
      'Калькулятор находит наибольший общий делитель сторон и приводит отношение к простому виду: 1920 × 1080 превращается в 16:9. Затем по новой ширине или высоте вычисляет вторую сторону. Пример: уменьшаем 1920 × 1080 до ширины 1280 px — получаем высоту 720 px, масштаб 66,7 %.',
      'Таблица внизу показывает, какая высота получится при той же ширине для популярных форматов: 1:1, 4:3, 3:2, 16:10, 16:9, 21:9 и вертикального 9:16. Это удобно при подготовке обложек, баннеров и видео для разных платформ.',
      'Если нужна картинка другого формата, пропорции придётся нарушать: либо обрезать (кадрировать) изображение, либо добавлять поля. Растягивание искажает объекты, поэтому его лучше избегать.',
    ],
    faq: [
      { q: 'Как рассчитать высоту по ширине с сохранением пропорций?', a: 'Умножьте новую ширину на исходную высоту и разделите на исходную ширину. Например, для 1920 × 1080 и новой ширины 1280 высота равна 1280 × 1080 / 1920 = 720 пикселей.' },
      { q: 'Какое соотношение сторон у Full HD?', a: 'У Full HD (1920 × 1080) соотношение сторон 16:9. Такое же у HD (1280 × 720) и 4K (3840 × 2160), поэтому при масштабировании между ними картинка не искажается.' },
      { q: 'Что делать, если пропорции не совпадают?', a: 'Нужно обрезать изображение до нужного формата или добавить поля сверху и снизу либо по бокам. Принудительное растягивание искажает пропорции объектов и выглядит неестественно.' },
    ],
  },
  'vremya-skachivaniya-fajla': {
    formula: 'Время = размер файла (байт) / (скорость (бит/с) / 8 × (1 − потери))',
    article: [
      'Скорость интернета измеряют в мегабитах в секунду, а размер файлов — в мегабайтах и гигабайтах. В одном байте 8 бит, поэтому соединение на 100 Мбит/с даёт теоретические 12,5 МБ/с. Калькулятор делает перевод и считает время загрузки.',
      'Реальная скорость всегда ниже заявленной из-за служебных данных протоколов, загруженности сервера и маршрута. Поэтому в расчёте есть поле потерь — по умолчанию 5 %. Пример: файл 50 ГБ при скорости 100 Мбит/с скачивается 1 час 15 минут и 21 секунду при реальной скорости около 11,3 МБ/с.',
      'Таблица показывает время для того же файла при скоростях от 10 Мбит/с до 1 Гбит/с. Видно, что пятикратный рост скорости сокращает загрузку в те же пять раз, а переход с 100 Мбит/с на гигабит экономит больше часа на крупной игре.',
      'Если загрузка идёт медленнее расчёта, проверьте, не качают ли другие устройства сети, подключитесь по кабелю вместо Wi-Fi и убедитесь, что сервер раздачи не ограничивает скорость. Не забывайте и про лимиты тарифа: после их исчерпания скорость часто падает.',
    ],
    faq: [
      { q: 'Как перевести мегабиты в мегабайты?', a: 'Разделите значение в мегабитах на 8. Например, 100 Мбит/с равны 12,5 МБ/с. Именно в мегабайтах в секунду показывают скорость загрузки браузеры и менеджеры закачек.' },
      { q: 'Почему фактическая скорость меньше тарифной?', a: 'Часть канала занимают служебные данные протоколов, а скорость ограничивают Wi-Fi, сервер, загруженность сети и ваш маршрутизатор. Обычно реальная скорость составляет 85–95 % тарифной.' },
      { q: 'За сколько скачается игра на 100 ГБ?', a: 'При скорости 100 Мбит/с и потерях 5 % — около 2 часов 30 минут. При гигабитном соединении то же самое займёт 15–20 минут, если сервер раздаёт данные достаточно быстро.' },
    ],
  },
};

/** Дополнительные абзацы статей (практические советы) */
const EXTRA: Record<string, string> = {
  'polnaya-stoimost-kredita-psk': 'Перед подписанием договора попросите банк выдать график платежей и сравните итоговую сумму с расчётом калькулятора. Если расхождение больше нескольких сотен рублей, уточните, какие дополнительные услуги включены в кредит и можно ли от них отказаться.',
  'kalkulyator-dividendov': 'Для долгосрочной оценки учитывайте реинвестирование: если полученные дивиденды вкладывать обратно в акции, доход растёт по принципу сложного процента. Это можно проверить отдельно, пересчитав количество акций после каждой выплаты по текущей цене.',
  'pravilo-72-udvoenie-kapitala': 'На практике доходность редко постоянна, поэтому расчёт даёт ориентир, а не прогноз. Проверяйте срок при нескольких значениях ставки: сравнение 6 %, 9 % и 12 % наглядно показывает, как сильно доходность сокращает путь к цели.',
  'kalkulyator-podpisok': 'Полезная привычка — раз в год составлять полный список подписок и честно отвечать, пользовались ли вы каждой за последний месяц. Те, что не прошли проверку, лучше отключить: вернуть доступ обычно можно в пару кликов, когда он снова понадобится.',
  'nalog-na-pribyl-organizacij': 'Помните об авансовых платежах: налог на прибыль уплачивается поквартально или ежемесячно, а по итогам года подаётся декларация. Калькулятор показывает итоговую сумму за выбранный период, поэтому для авансов вводите доходы и расходы нарастающим итогом.',
  'kalkulyator-osago': 'Чтобы снизить стоимость, проверьте актуальный КБМ в базе РСА, не завышайте мощность двигателя в заявке и выбирайте срок использования по реальной сезонности. Не скрывайте сведения: недостоверные данные дают страховщику право потребовать с вас доплату или возместить ущерб.',
  'skolko-dnej-ya-prozhil': 'Расчёт можно использовать и для планирования: узнайте, сколько дней осталось до круглой даты, годовщины или важного события, указав его в поле даты расчёта. Для обратного отсчёта до будущего события есть отдельный калькулятор разницы между датами.',
  'stepen-i-koren-chisla': 'Степени и корни встречаются в расчёте сложных процентов, площадей и объёмов, в физике и статистике. Например, среднегодовой рост за пять лет находят как корень пятой степени из отношения конечной суммы к начальной, а длину стороны квадрата — как корень из площади.',
  'okruglenie-chisel': 'В бухгалтерии и торговле округление влияет на итоговые суммы, поэтому важно заранее договориться о правиле. Для денег обычно используют округление до копеек по математическим правилам, а при расчёте материалов — вверх, чтобы не оказаться с недостатком.',
  'raschet-trotuarnoj-plitki': 'Перед стартом заложите уклон 1–2 % для отвода воды от дома и проверьте, нет ли под площадкой коммуникаций. Работы лучше проводить в сухую погоду, а плитку раскладывать от дальнего угла к выходу, чтобы не наступать на свежеуложенное покрытие.',
  'raschet-doski-pola': 'Для первой доски выберите ровную стену и выставьте зазор по уровню. Крепите доску саморезами или гвоздями под углом в шпунт, а шляпки утапливайте, чтобы потом не шлифовать пол заново. После укладки поверхность шлифуют и покрывают маслом или лаком.',
  'raschet-vremeni-raboty-ibp': 'Для расчёта нужно знать реальную нагрузку, а не мощность из паспорта прибора: многие устройства потребляют значительно меньше максимума. Измерьте её ваттметром в розетке или сложите мощности только тех приборов, которые должны работать при отключении света.',
  'kalkulyator-sootnosheniya-storon': 'Для печати и сайтов нужны разные размеры: для печати учитывайте разрешение в точках на дюйм, а для сайтов — плотность пикселей экрана. Сначала определите формат и пропорции, затем вычисляйте размеры в пикселях и сохраняйте файл в нужном качестве.',
  'vremya-skachivaniya-fajla': 'Для крупных загрузок включите докачку и не выключайте устройство в процессе: при обрыве соединения менеджеры закачек продолжат с места остановки. А если скорость кажется низкой, проверьте её на нескольких сайтах, чтобы понять, проблема в вашем канале или на стороне сервера.',
};

/* ================= ЭКСПОРТ ================= */
const hasBad = (o: unknown): boolean =>
  typeof o === 'number' ? !Number.isFinite(o) : typeof o === 'string' ? /NaN|Infinity/.test(o) : Array.isArray(o) ? o.some(hasBad) : o && typeof o === 'object' ? Object.values(o).some(hasBad) : false;

/** Подмешивает SEO-тексты и страхует compute: без исключений и NaN/Infinity в результате */
const finish = (c: Calc): Calc => {
  const compute = c.compute, tx = TEXT[c.slug];
  return {
    ...c,
    ...tx,
    article: tx?.article ? [...tx.article, ...(EXTRA[c.slug] ? [EXTRA[c.slug]] : [])] : c.article,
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

export const MORE10_ALL: Calc[] = [...FIN_A, ...TAX_A, ...AUTO_A, ...DATES_A, ...MATH_A, ...CONS_A, ...HOME_A, ...TOOLS_A].map(finish);
