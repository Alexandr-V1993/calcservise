import type { Calc } from '../types';
import { fmt, money, num, pct } from '../format';

const BRACKETS: [number, number][] = [
  [2_400_000, 0.13],
  [5_000_000, 0.15],
  [20_000_000, 0.18],
  [50_000_000, 0.2],
  [Infinity, 0.22],
];

function ndfl(income: number): number {
  let tax = 0;
  let prev = 0;
  for (const [lim, rate] of BRACKETS) {
    if (income > prev) tax += (Math.min(income, lim) - prev) * rate;
    prev = lim;
  }
  return tax;
}

export const TAXES: Calc[] = [
  {
    slug: 'ndfl-zarplata-na-ruki',
    title: 'Калькулятор НДФЛ и зарплаты',
    h1: 'Зарплата на руки и НДФЛ: калькулятор',
    description: 'Рассчитайте зарплату на руки из оклада и наоборот по прогрессивной шкале НДФЛ 13–22%. Помесячная таблица налога нарастающим итогом, резиденты и нерезиденты.',
    about:
      'С 2025 года в России действует прогрессивная шкала НДФЛ: 13% с дохода до 2,4 млн ₽ в год, 15% до 5 млн, 18% до 20 млн, 20% до 50 млн и 22% свыше. Калькулятор считает налог нарастающим итогом по месяцам и показывает зарплату на руки. Для нерезидентов применяется ставка 30%.',
    category: 'taxes',
    icon: 'Briefcase',
    popular: true,
    keywords: ['ндфл', 'зарплата', 'на руки', 'налог', 'подоходный', 'оклад', 'вычет'],
    fields: [
      {
        id: 'mode',
        label: 'Что известно',
        type: 'select',
        default: 'gross',
        options: [
          { value: 'gross', label: 'Оклад до вычета налога' },
          { value: 'net', label: 'Сумма на руки' },
        ],
      },
      { id: 'salary', label: 'Сумма в месяц', type: 'number', default: '150000', suffix: '₽' },
      {
        id: 'res',
        label: 'Налоговый статус',
        type: 'select',
        default: 'res',
        options: [
          { value: 'res', label: 'Резидент' },
          { value: 'non', label: 'Нерезидент (30%)' },
        ],
      },
    ],
    compute: (v) => {
      const s = num(v.salary);
      if (!(s > 0)) return { error: 'Укажите сумму' };
      const non = v.res === 'non';
      const taxOf = (gross: number) => (non ? gross * 0.3 : ndfl(gross));
      let gross = s;
      if (v.mode === 'net') {
        // обратный расчёт: подбираем оклад бисекцией по годовому доходу
        let lo = s, hi = s * 3;
        const yearNet = (g: number) => g * 12 - taxOf(g * 12);
        for (let i = 0; i < 80; i++) {
          const mid = (lo + hi) / 2;
          if (yearNet(mid) < s * 12) lo = mid;
          else hi = mid;
        }
        gross = (lo + hi) / 2;
      }
      const rows: string[][] = [];
      let cum = 0, taxPaid = 0;
      const months = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
      for (let m = 0; m < 12; m++) {
        cum += gross;
        const t = taxOf(cum) - taxPaid;
        taxPaid += t;
        rows.push([months[m], fmt(gross), fmt(t), fmt(gross - t)]);
      }
      const yearGross = gross * 12;
      return {
        items: [
          { label: 'На руки в среднем за месяц', value: money((yearGross - taxPaid) / 12), big: true },
          { label: 'Оклад до налога', value: money(gross) },
          { label: 'НДФЛ за год', value: money(taxPaid) },
          { label: 'Эффективная ставка', value: pct((taxPaid / yearGross) * 100) },
          { label: 'На руки за год', value: money(yearGross - taxPaid) },
        ],
        chart: [
          { label: 'На руки', value: yearGross - taxPaid },
          { label: 'НДФЛ', value: taxPaid },
        ],
        table: { title: 'Помесячный расчёт', columns: ['Месяц', 'Начислено', 'НДФЛ', 'На руки'], rows },
        note: 'Без учёта налоговых вычетов и льгот.',
      };
    },
    faq: [
      { q: 'Почему зарплата на руки меняется к концу года?', a: 'НДФЛ считается нарастающим итогом: когда доход с начала года превышает порог 2,4 млн ₽, ставка на превышение вырастает до 15%.' },
    ],
  },
  {
    slug: 'kalkulyator-usn',
    title: 'Калькулятор УСН',
    h1: 'Калькулятор налога УСН для ИП и ООО',
    description: 'Рассчитайте налог УСН для ИП и ООО: «Доходы» 6% с уменьшением на страховые взносы и «Доходы минус расходы» 15% с учётом минимального налога 1% от выручки.',
    about:
      'На УСН «Доходы» налог — 6% с выручки, его можно уменьшить на страховые взносы (для ИП без сотрудников — до 100%, с сотрудниками — до 50%). На УСН «Доходы минус расходы» ставка 15%, а минимальный налог — 1% от доходов. Ставки могут отличаться по регионам.',
    category: 'taxes',
    icon: 'Receipt',
    keywords: ['усн', 'упрощенка', 'ип', 'налог', 'страховые взносы', 'доходы'],
    fields: [
      {
        id: 'obj',
        label: 'Объект налогообложения',
        type: 'select',
        default: 'income',
        options: [
          { value: 'income', label: 'Доходы (6%)' },
          { value: 'ir', label: 'Доходы минус расходы (15%)' },
        ],
      },
      { id: 'income', label: 'Доходы за период', type: 'number', default: '1200000', suffix: '₽' },
      { id: 'exp', label: 'Расходы', type: 'number', default: '500000', suffix: '₽', showIf: (v) => v.obj === 'ir' },
      { id: 'rate', label: 'Ставка', type: 'number', default: '6', suffix: '%' },
      { id: 'ins', label: 'Уплаченные страховые взносы', type: 'number', default: '53658', suffix: '₽', showIf: (v) => v.obj === 'income' },
      {
        id: 'emp',
        label: 'Есть работники',
        type: 'select',
        default: 'no',
        showIf: (v) => v.obj === 'income',
        options: [
          { value: 'no', label: 'Нет (уменьшение до 100%)' },
          { value: 'yes', label: 'Да (уменьшение до 50%)' },
        ],
      },
    ],
    compute: (v) => {
      const inc = num(v.income), rate = num(v.rate);
      if (!(inc >= 0) || !(rate >= 0)) return { error: 'Проверьте доход и ставку' };
      if (v.obj === 'ir') {
        const exp = num(v.exp) || 0;
        const base = Math.max(0, inc - exp);
        const t = base * (rate / 100);
        const min = inc * 0.01;
        return {
          items: [
            { label: 'Налог к уплате', value: money(Math.max(t, min)), big: true },
            { label: 'Налоговая база', value: money(base) },
            { label: 'Минимальный налог (1%)', value: money(min) },
          ],
          note: t < min ? 'Применяется минимальный налог, так как расчётный налог меньше 1% от доходов.' : undefined,
        };
      }
      const ins = num(v.ins) || 0;
      const t = inc * (rate / 100);
      const cap = v.emp === 'yes' ? t * 0.5 : t;
      const ded = Math.min(ins, cap);
      return {
        items: [
          { label: 'Налог к уплате', value: money(t - ded), big: true },
          { label: 'Исчисленный налог', value: money(t) },
          { label: 'Уменьшение на взносы', value: money(ded) },
        ],
      };
    },
  },
  {
    slug: 'kalkulyator-nds',
    title: 'Калькулятор НДС',
    h1: 'Калькулятор НДС онлайн',
    description: 'Начислите НДС на сумму или выделите НДС из стоимости с ставками 22%, 20%, 10%, 7%, 5% и 0%. Сразу видно сумму налога, цену без НДС и итоговую стоимость.',
    about: 'Выберите ставку и режим: «Начислить» добавляет НДС к сумме без налога, «Выделить» вычисляет НДС, уже включённый в сумму.',
    category: 'taxes',
    icon: 'Receipt',
    popular: true,
    keywords: ['ндс', 'налог на добавленную стоимость', 'выделить ндс', 'начислить ндс', '22%', '20%'],
    fields: [
      {
        id: 'mode',
        label: 'Действие',
        type: 'select',
        default: 'add',
        options: [
          { value: 'add', label: 'Начислить НДС' },
          { value: 'ext', label: 'Выделить НДС' },
        ],
      },
      { id: 'sum', label: 'Сумма', type: 'number', default: '100000', suffix: '₽' },
      {
        id: 'rate',
        label: 'Ставка НДС',
        type: 'select',
        default: '22',
        options: [
          { value: '22', label: '22%' },
          { value: '20', label: '20%' },
          { value: '10', label: '10%' },
          { value: '7', label: '7%' },
          { value: '5', label: '5%' },
          { value: '0', label: '0%' },
        ],
      },
    ],
    compute: (v) => {
      const s = num(v.sum), r = num(v.rate) / 100;
      if (!(s >= 0)) return { error: 'Укажите сумму' };
      if (v.mode === 'add')
        return { items: [{ label: 'Сумма с НДС', value: money(s * (1 + r)), big: true }, { label: 'НДС', value: money(s * r) }, { label: 'Без НДС', value: money(s) }] };
      const vat = (s * r) / (1 + r);
      return { items: [{ label: 'НДС', value: money(vat), big: true }, { label: 'Сумма без НДС', value: money(s - vat) }, { label: 'Сумма с НДС', value: money(s) }] };
    },
    faq: [{ q: 'Какие бывают ставки НДС?', a: 'С 2026 года основная ставка — 22% (ранее 20%), пониженная 10% (продукты, лекарства, детские товары), а также 0% для экспорта. Для ряда режимов и сфер действуют ставки 5% и 7%. Актуальные условия проверяйте в Налоговом кодексе.' }],
  },
];
