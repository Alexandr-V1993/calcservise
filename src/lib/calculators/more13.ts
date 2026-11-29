import type { Calc, ComputeOut } from '../types';
import { finishWith } from './finish';
import { fmt, fmtDate, fmtSig, money, num, parseDate, pct, plural, weekday } from '../format';

type Item = { label: string; value: string; big?: boolean };
type Pt = [number, number];
const pos = (...x: number[]) => x.every((n) => Number.isFinite(n) && n > 0);
const nn = (...x: number[]) => x.every((n) => Number.isFinite(n) && n >= 0);
const fin = (...x: number[]) => x.every((n) => Number.isFinite(n));
const e = (error: string): ComputeOut => ({ error });
const NOTE26 = 'Параметры на 2026 год, проверяйте актуальность.';

/* ================= ЗДОРОВЬЕ ================= */
const SHAPES: Record<string, string> = {
  'Песочные часы': 'Плечи и бёдра примерно равны, а талия заметно уже. Подойдут вещи, которые подчёркивают талию: пояса, приталенный крой, платья-футляр.',
  'Груша': 'Бёдра шире плеч. Баланс создают акценты на верхней части: светлые топы, открытые плечи, объёмные рукава, а низ лучше выбирать ровным и тёмным.',
  'Перевёрнутый треугольник': 'Плечи и грудь шире бёдер. Уравновесят силуэт расклешённые юбки, объёмные низы, широкие брюки и мягкий V-образный вырез.',
  'Прямоугольник': 'Плечи, талия и бёдра выражены примерно одинаково. Добавить линий помогут пояса, пеплумы, многослойность и ткани с фактурой.',
  'Яблоко': 'Основной объём приходится на талию и грудь. Удобны прямые и слегка отрезные силуэты, V-образные вырезы, акцент на ноги и декольте.',
};
const BODY: Calc[] = [
  {
    slug: 'tip-figury',
    title: 'Калькулятор типа фигуры',
    h1: 'Калькулятор типа фигуры: песочные часы, груша, яблоко',
    description: 'Определите тип женской фигуры по обхватам груди, талии и бёдер: песочные часы, груша, яблоко, прямоугольник или перевёрнутый треугольник. С рекомендациями.',
    about: 'Введите три обхвата в сантиметрах. Калькулятор сравнит пропорции груди, талии и бёдер и определит тип фигуры, а также даст советы по подбору одежды.',
    category: 'health', icon: 'Shirt',
    keywords: ['калькулятор типа фигуры', 'определить тип фигуры', 'тип фигуры женщины онлайн', 'песочные часы груша яблоко прямоугольник', 'тип фигуры по меркам', 'как определить свой тип фигуры', 'соотношение талии и бёдер', 'какая у меня фигура'],
    fields: [
      { id: 'bust', label: 'Обхват груди', type: 'number', default: '96', suffix: 'см' },
      { id: 'waist', label: 'Обхват талии', type: 'number', default: '68', suffix: 'см' },
      { id: 'hips', label: 'Обхват бёдер', type: 'number', default: '98', suffix: 'см' },
    ],
    compute: (v) => {
      const b = num(v.bust), w = num(v.waist), h = num(v.hips);
      if (!pos(b, w, h) || b > 250 || w > 250 || h > 250) return e('Введите три обхвата в сантиметрах');
      const d = (h - b) / b;
      const type = w >= b * 0.95 && w >= h * 0.95 ? 'Яблоко' : d > 0.05 ? 'Груша' : d < -0.05 ? 'Перевёрнутый треугольник' : w <= b * 0.75 ? 'Песочные часы' : 'Прямоугольник';
      return {
        items: [{ label: 'Тип фигуры', value: type, big: true }, { label: 'Отношение талии к бёдрам', value: fmt(w / h, 2) }, { label: 'Отношение талии к груди', value: fmt(w / b, 2) }, { label: 'Бёдра к груди', value: `${d >= 0 ? '+' : ''}${fmt(d * 100, 1)} %` }, { label: 'Рекомендация по одежде', value: SHAPES[type] }],
        plot: { kind: 'bar', title: 'Ваши обхваты', yLabel: 'см', series: [{ name: 'Обхват', points: [[0, b], [1, w], [2, h]] }], xLabels: ['Грудь', 'Талия', 'Бёдра'] },
        note: 'Типы фигуры — условная классификация для подбора одежды, а не оценка здоровья или красоты. Реальные тела не всегда укладываются в схему.',
      };
    },
  },
];

/** BMR по формулам Миффлина — Сан-Жеора и Харриса — Бенедикта (пересмотр 1984) */
const bmrM = (s: string, w: number, h: number, a: number) => 10 * w + 6.25 * h - 5 * a + (s === 'm' ? 5 : -161);
const bmrH = (s: string, w: number, h: number, a: number) => (s === 'm' ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * a : 447.593 + 9.247 * w + 3.098 * h - 4.33 * a);
const ACT = [['1.2', 'Минимальная (сидячая работа)'], ['1.375', 'Лёгкая (1–3 тренировки в неделю)'], ['1.55', 'Средняя (3–5 тренировок)'], ['1.725', 'Высокая (6–7 тренировок)'], ['1.9', 'Очень высокая (физический труд и спорт)']];
function bmrCalc(kind: 'm' | 'h'): Calc['compute'] {
  return (v) => {
    const a = num(v.age), h = num(v.h), w = num(v.w), act = num(v.act), male = v.sex === 'm';
    if (!pos(a, h, w, act) || a < 14 || a > 90 || h < 100 || h > 230 || w < 30 || w > 300) return e('Проверьте возраст (14–90), рост (100–230 см) и вес (30–300 кг)');
    const s = male ? 'm' : 'f', mf = bmrM(s, w, h, a), hb = bmrH(s, w, h, a), main = kind === 'm' ? mf : hb, other = kind === 'm' ? hb : mf, tdee = main * act, floor = male ? 1500 : 1200;
    return {
      items: [
        { label: kind === 'm' ? 'Основной обмен (Миффлин — Сан-Жеор)' : 'Основной обмен (Харрис — Бенедикт)', value: `${fmt(main, 0)} ккал/сут`, big: true },
        { label: 'Суточная норма с учётом активности', value: `${fmt(tdee, 0)} ккал` },
        { label: `Другая формула (${kind === 'm' ? 'Харрис — Бенедикт' : 'Миффлин — Сан-Жеор'})`, value: `${fmt(other, 0)} ккал (${other >= main ? '+' : ''}${fmt(((other - main) / main) * 100, 1)} %)` },
        { label: 'Ориентир для умеренного снижения веса (−15 %)', value: `${fmt(Math.max(tdee * 0.85, floor), 0)} ккал` },
        { label: 'Ориентир для набора массы (+10 %)', value: `${fmt(tdee * 1.1, 0)} ккал` },
      ],
      plot: { kind: 'bar', title: 'Суточная норма при разной активности', yLabel: 'ккал', series: [{ name: 'Норма', points: ACT.map(([k], i): Pt => [i, main * Number(k)]) }], xLabels: ['1,2', '1,375', '1,55', '1,725', '1,9'] },
      table: { title: 'Норма по уровням активности', columns: ['Коэффициент', 'Уровень', 'ккал в сутки'], rows: ACT.map(([k, l]) => [k.replace('.', ','), l, fmt(main * Number(k), 0)]) },
      note: `Ориентиры для снижения веса не опускаются ниже ${fmt(floor, 0)} ккал. Расчёт приблизителен; при заболеваниях рацион подбирают с врачом.`,
    };
  };
}
const BMRFIELDS: Calc['fields'] = [
  { id: 'sex', label: 'Пол', type: 'select', default: 'm', options: [{ value: 'm', label: 'Мужчина' }, { value: 'f', label: 'Женщина' }] },
  { id: 'age', label: 'Возраст', type: 'number', default: '30', suffix: 'лет' },
  { id: 'h', label: 'Рост', type: 'number', default: '180', suffix: 'см' },
  { id: 'w', label: 'Вес', type: 'number', default: '80', suffix: 'кг' },
  { id: 'act', label: 'Активность', type: 'select', default: '1.375', options: ACT.map(([k, l]) => ({ value: k, label: `${l} — ${k.replace('.', ',')}` })) },
];
const BMR: Calc[] = [
  {
    slug: 'kalkulyator-mifflina-san-zheora',
    title: 'Формула Миффлина — Сан-Жеора',
    h1: 'Калькулятор Миффлина — Сан-Жеора: суточная норма калорий',
    description: 'Рассчитайте основной обмен и суточную норму калорий по формуле Миффлина — Сан-Жеора. Сравнение с формулой Харриса — Бенедикта и нормы для разной активности.',
    about: 'Формула Миффлина — Сан-Жеора считается одной из самых точных для оценки основного обмена. Умножив результат на коэффициент активности, вы получите суточную норму.',
    category: 'health', icon: 'Flame',
    keywords: ['формула миффлина сан жеора', 'калькулятор миффлина сан жеора', 'основной обмен веществ', 'суточная норма калорий', 'расчёт bmr онлайн', 'сколько калорий нужно в день', 'калории для похудения по формуле', 'базовый метаболизм калькулятор'],
    fields: BMRFIELDS, compute: bmrCalc('m'),
  },
  {
    slug: 'kalkulyator-harrisa-benedikta',
    title: 'Формула Харриса — Бенедикта',
    h1: 'Калькулятор Харриса — Бенедикта: основной обмен и калории',
    description: 'Рассчитайте основной обмен по формуле Харриса — Бенедикта (пересмотр 1984 года) и суточную норму калорий. Сравнение с Миффлином — Сан-Жеором и график активности.',
    about: 'Формула Харриса — Бенедикта оценивает основной обмен по полу, возрасту, росту и весу. Калькулятор использует уточнённые коэффициенты 1984 года и показывает норму для пяти уровней активности.',
    category: 'health', icon: 'Activity',
    keywords: ['формула харриса бенедикта', 'калькулятор харриса бенедикта', 'расчёт калорий по харрису бенедикту', 'основной обмен по харрису', 'суточная калорийность онлайн', 'норма калорий для женщин и мужчин', 'формула расчёта метаболизма', 'bmr харрис бенедикт'],
    fields: BMRFIELDS, compute: bmrCalc('h'),
  },
];

/* ================= СПОРТ: ЖИМ ЛЁЖА ================= */
const BENCH: Calc[] = [
  {
    slug: 'kalkulyator-zhima-lezha',
    title: 'Калькулятор жима лёжа',
    h1: 'Калькулятор разового максимума в жиме лёжа',
    description: 'Рассчитайте одноповторный максимум в жиме лёжа по рабочему весу и числу повторений: формулы Эпли, Бжицки, Ландера. Таблица процентов от максимума и график.',
    about: 'Введите вес штанги и число повторений, которое вы выполнили. Калькулятор оценит максимум на один повтор несколькими формулами и покажет рабочие веса в процентах.',
    category: 'sport', icon: 'Dumbbell', popular: true,
    keywords: ['калькулятор жима лёжа', 'разовый максимум жим лёжа', 'одноповторный максимум', 'формула эпли', 'формула бжицки', 'рассчитать 1пм', 'сколько жать лёжа', 'проценты от максимума в жиме', 'рабочий вес в жиме лёжа'],
    fields: [
      { id: 'w', label: 'Вес штанги', type: 'number', default: '80', suffix: 'кг', slider: { min: 10, max: 300, step: 2.5 } },
      { id: 'r', label: 'Повторений', type: 'number', default: '6', hint: 'От 1 до 12: чем меньше, тем точнее', slider: { min: 1, max: 12, step: 1 } },
      { id: 'bw', label: 'Вес тела (необязательно)', type: 'number', default: '82', suffix: 'кг' },
    ],
    compute: (v) => {
      const w = num(v.w), r = Math.round(num(v.r)), bw = num(v.bw) || 0;
      if (!pos(w, r) || r > 12) return e('Укажите вес и число повторений от 1 до 12');
      const F: [string, number][] = [['Эпли', w * (1 + r / 30)], ['Бжицки', (w * 36) / (37 - r)], ['Ландер', (100 * w) / (101.3 - 2.67123 * r)], ['Ломбарди', w * Math.pow(r, 0.1)], ['Мэйхью', (100 * w) / (52.2 + 41.9 * Math.exp(-0.055 * r))], ['О’Коннор', w * (1 + 0.025 * r)]];
      const avg = F.reduce((a, [, x]) => a + x, 0) / F.length, repsAt = (p: number) => Math.max(1, Math.round(30 * (1 / p - 1)));
      const items: Item[] = [{ label: 'Максимум на 1 повтор (среднее)', value: `${fmt(avg, 1)} кг`, big: true }, { label: 'Диапазон по формулам', value: `${fmt(Math.min(...F.map((x) => x[1])), 1)}–${fmt(Math.max(...F.map((x) => x[1])), 1)} кг` }, ...F.map(([n, x]): Item => ({ label: `Формула ${n}`, value: `${fmt(x, 1)} кг` }))];
      if (bw > 0) items.push({ label: 'Максимум к весу тела', value: `${fmt(avg / bw, 2)} × вес тела` });
      return {
        items,
        plot: { title: 'Сколько повторений можно сделать с весом', xLabel: 'повторений', yLabel: 'вес, кг', series: [{ name: 'Вес по Эпли', points: Array.from({ length: 12 }, (_, i): Pt => [i + 1, F[0][1] / (1 + (i + 1) / 30)]) }], marks: [{ x: r, y: w, label: 'ваш подход' }] },
        table: { title: 'Рабочие веса в процентах от максимума', columns: ['% от максимума', 'Вес, кг', 'Повторений (оценка)'], rows: [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50].map((p) => [`${p} %`, fmt((avg * p) / 100, 1), p === 100 ? '1' : String(repsAt(p / 100))]) },
        note: 'Оценка точнее при подходах до 6–8 повторений. Пробовать настоящий максимум нужно только с разминкой и страховкой.',
      };
    },
  },
];

/* ================= ИНСТРУМЕНТЫ ================= */
const ROMAN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const toRoman = (n: number): string => { let r = ''; for (const [v, s] of ROMAN) while (n >= v) { r += s; n -= v; } return r; };

const MORSE_EN: Record<string, string> = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
const MORSE_RU: Record<string, string> = { А: '.-', Б: '-...', В: '.--', Г: '--.', Д: '-..', Е: '.', Ж: '...-', З: '--..', И: '..', Й: '.---', К: '-.-', Л: '.-..', М: '--', Н: '-.', О: '---', П: '.--.', Р: '.-.', С: '...', Т: '-', У: '..-', Ф: '..-.', Х: '....', Ц: '-.-.', Ч: '---.', Ш: '----', Щ: '--.-', Ъ: '--.--', Ы: '-.--', Ь: '-..-', Э: '..-..', Ю: '..--', Я: '.-.-' };
const MORSE_COMMON: Record<string, string> = { '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.', '.': '......', ',': '.-.-.-', '?': '..--..', '!': '--..--', ':': '---...', ';': '-.-.-.', '-': '-....-', '/': '-..-.', '(': '-.--.-', ')': '-.--.-', '"': '.-..-.', '@': '.--.-.', '=': '-...-' };
const rev = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, x]) => [x, k]));

const TR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const STOP = new Set(['и', 'в', 'во', 'на', 'с', 'со', 'по', 'для', 'к', 'о', 'об', 'от', 'до', 'за', 'из', 'у', 'а', 'но', 'или', 'как', 'что', 'это', 'не']);

const RU_A = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', RU32 = RU_A.replace('Ё', ''), EN_A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const caesar = (text: string, shift: number, alpha: string): string =>
  [...text].map((ch) => {
    const up = ch.toUpperCase(), idx = alpha.indexOf(up === 'Ё' && !alpha.includes('Ё') ? 'Е' : up);
    if (idx < 0) return ch;
    const out = alpha[(((idx + shift) % alpha.length) + alpha.length) % alpha.length];
    return ch === up ? out : out.toLowerCase();
  }).join('');

const TOOLS_C: Calc[] = [
  {
    slug: 'data-rimskimi-ciframi',
    title: 'Дата римскими цифрами',
    h1: 'Дата римскими цифрами: перевод даты рождения и любой даты',
    description: 'Переведите любую дату в римские цифры: день, месяц и год. Готовые варианты с точками, дефисами и пробелами для татуировки, открытки и оформления.',
    about: 'Выберите дату — калькулятор запишет день, месяц и год римскими цифрами и покажет несколько форматов записи, включая вариант для тату.',
    category: 'tools', icon: 'Hash',
    keywords: ['дата римскими цифрами', 'дата рождения римскими цифрами', 'перевести дату в римские цифры', 'римские цифры для тату дата', 'как написать дату римскими цифрами', 'год римскими цифрами', 'дата свадьбы римскими цифрами', 'конвертер даты в римские'],
    fields: [{ id: 'date', label: 'Дата', type: 'date', default: '2024-09-01' }],
    compute: (v) => {
      const d = parseDate(v.date);
      if (!d) return e('Выберите дату');
      const D = d.getUTCDate(), M = d.getUTCMonth() + 1, Y = d.getUTCFullYear();
      if (Y < 1 || Y > 3999) return e('Римскими цифрами можно записать годы от 1 до 3999');
      const [rd, rm, ry] = [toRoman(D), toRoman(M), toRoman(Y)];
      return {
        items: [{ label: 'Дата римскими цифрами', value: `${rd}.${rm}.${ry}`, big: true }, { label: 'Через дефис', value: `${rd}-${rm}-${ry}` }, { label: 'Через пробел (для тату)', value: `${rd} ${rm} ${ry}` }, { label: 'Через косую черту', value: `${rd}/${rm}/${ry}` }, { label: 'Только год', value: ry }, { label: 'День недели', value: weekday(d) }],
        table: { title: 'Разбор', columns: ['Часть даты', 'Число', 'Римскими'], rows: [['День', String(D), rd], ['Месяц', String(M), rm], ['Год', String(Y), ry]] },
        note: 'Римские цифры: I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. Меньшая цифра перед большей вычитается (IV = 4, IX = 9).',
      };
    },
  },
  {
    slug: 'perevodchik-azbuki-morze',
    title: 'Переводчик азбуки Морзе',
    h1: 'Переводчик азбуки Морзе онлайн: текст в код и обратно',
    description: 'Переведите текст в азбуку Морзе и расшифруйте код обратно: русский и латинский алфавиты, цифры и знаки. Таблица символов Морзе со всеми буквами.',
    about: 'Выберите направление и введите текст или код. Буквы в коде разделяются пробелом, слова — косой чертой. Поддерживаются русские и английские буквы.',
    category: 'text', icon: 'Cable',
    keywords: ['азбука морзе', 'переводчик азбуки морзе', 'текст в морзе онлайн', 'расшифровать азбуку морзе', 'азбука морзе русский алфавит', 'код морзе таблица', 'перевести в код морзе', 'морзе декодер'],
    fields: [
      { id: 'mode', label: 'Направление', type: 'select', default: 'enc', options: [{ value: 'enc', label: 'Текст → Морзе' }, { value: 'dec', label: 'Морзе → текст' }] },
      { id: 'lang', label: 'Алфавит при расшифровке', type: 'select', default: 'ru', options: [{ value: 'ru', label: 'Русский' }, { value: 'en', label: 'Латинский' }], showIf: (v) => v.mode === 'dec' },
      { id: 'text', label: 'Текст', type: 'textarea', default: 'Привет мир 2026', wide: true, hint: 'При расшифровке: буквы через пробел, слова через «/»' },
    ],
    compute: (v) => {
      const src = (v.text ?? '').trim();
      if (!src) return e('Введите текст');
      const table = { title: 'Азбука Морзе', columns: ['Символ', 'Код', 'Символ', 'Код'], rows: [] as string[][] };
      const ru = Object.entries(MORSE_RU), en = Object.entries(MORSE_EN);
      for (let i = 0; i < ru.length; i++) table.rows.push([ru[i][0], ru[i][1], en[i]?.[0] ?? '', en[i]?.[1] ?? '']);
      Object.entries(MORSE_COMMON).slice(0, 10).forEach(([k, c]) => table.rows.push([k, c, '', '']));
      if (v.mode === 'dec') {
        const map = rev({ ...(v.lang === 'en' ? MORSE_EN : MORSE_RU), ...MORSE_COMMON });
        const clean = src.replace(/[·•]/g, '.').replace(/[–—−_]/g, '-');
        const words = clean.split(/\s*\/\s*|\s{3,}/);
        let bad = 0;
        const out = words.map((w) => w.trim().split(/\s+/).filter(Boolean).map((c) => { const ch = map[c]; if (!ch) bad++; return ch ?? '?'; }).join('')).join(' ');
        return { items: [{ label: 'Расшифровка', value: out || '—', big: true }, { label: 'Не распознано знаков', value: String(bad) }], table, note: 'Буквы в коде разделяйте пробелом, слова — косой чертой «/». Точка — «.», тире — «-».' };
      }
      const skipped = new Set<string>();
      const enc = (ch: string): string | null => { const u = ch.toUpperCase(), x = u === 'Ё' ? 'Е' : u; return MORSE_RU[x] ?? MORSE_EN[x] ?? MORSE_COMMON[x] ?? null; };
      const out = src.split(/\s+/).map((w) => [...w].map((ch) => { const c = enc(ch); if (c === null) skipped.add(ch); return c; }).filter((c): c is string => c !== null).join(' ')).filter(Boolean).join(' / ');
      return { items: [{ label: 'Код Морзе', value: out || '—', big: true }, { label: 'Знаков в тексте', value: String(src.replace(/\s/g, '').length) }, ...(skipped.size ? [{ label: 'Пропущены знаки', value: [...skipped].join(' ') }] : [])], table };
    },
  },
  {
    slug: 'generator-chpu-ssylok',
    title: 'Генератор ЧПУ ссылок',
    h1: 'Генератор ЧПУ-ссылок: заголовок в адрес страницы (slug)',
    description: 'Превратите заголовок в понятный URL: транслитерация кириллицы, замена пробелов и спецсимволов, удаление стоп-слов и ограничение длины. Готовый slug для сайта.',
    about: 'Введите заголовок страницы. Генератор транслитерирует русские буквы, уберёт лишние знаки и вернёт короткий человекопонятный адрес.',
    category: 'text', icon: 'Link',
    keywords: ['генератор чпу', 'чпу ссылка из заголовка', 'транслитерация для url', 'slug из русского текста', 'человекопонятный урл', 'сделать красивый адрес страницы', 'генератор slug онлайн', 'чпу для сайта'],
    fields: [
      { id: 'title', label: 'Заголовок', type: 'text', default: 'Как рассчитать налог на доходы в 2026 году?', wide: true },
      { id: 'sep', label: 'Разделитель', type: 'select', default: '-', options: [{ value: '-', label: 'Дефис' }, { value: '_', label: 'Подчёркивание' }] },
      { id: 'stop', label: 'Стоп-слова (в, на, и, для…)', type: 'select', default: 'cut', options: [{ value: 'keep', label: 'Оставить' }, { value: 'cut', label: 'Убрать' }] },
      { id: 'max', label: 'Максимальная длина', type: 'number', default: '60', suffix: 'симв.' },
      { id: 'base', label: 'Адрес раздела (для примера)', type: 'text', default: 'https://example.ru/blog/', wide: true },
    ],
    compute: (v) => {
      const t = (v.title ?? '').trim(), max = Math.round(num(v.max)), sep = v.sep === '_' ? '_' : '-';
      if (!t) return e('Введите заголовок');
      if (!pos(max) || max < 5 || max > 200) return e('Длина — от 5 до 200 символов');
      const words = t.toLowerCase().replace(/[^a-zа-яё0-9\s-]/g, ' ').split(/[\s-]+/).filter(Boolean).filter((w) => v.stop !== 'cut' || !STOP.has(w) || t.split(/\s+/).length < 3);
      let slug = words.map((w) => [...w].map((c) => TR[c] ?? c).join('')).filter(Boolean).join(sep);
      if (slug.length > max) { slug = slug.slice(0, max); const i = slug.lastIndexOf(sep); if (i > max * 0.5) slug = slug.slice(0, i); }
      slug = slug.replace(new RegExp(`${sep === '-' ? '-' : '_'}+$`), '');
      if (!slug) return e('Из заголовка не получилось построить адрес');
      return { items: [{ label: 'ЧПУ (slug)', value: slug, big: true }, { label: 'Длина', value: `${slug.length} символов` }, { label: 'Слов в адресе', value: String(slug.split(sep).length) }, { label: 'Пример ссылки', value: `${(v.base ?? '').trim() || '/'}${slug}/` }], note: 'Для SEO лучше короткие адреса на латинице без дат и лишних слов; после публикации адрес не меняйте.' };
    },
  },
  {
    slug: 'shifr-cezarya',
    title: 'Шифр Цезаря',
    h1: 'Шифр Цезаря онлайн: шифрование и расшифровка текста',
    description: 'Зашифруйте и расшифруйте текст шифром Цезаря с любым сдвигом: русский и английский алфавит. Режим подбора перебирает все сдвиги, чтобы вскрыть шифр.',
    about: 'Выберите алфавит, сдвиг и направление. Каждая буква заменяется на букву, стоящую на заданное число позиций дальше по алфавиту; остальные знаки остаются без изменений.',
    category: 'text', icon: 'Lock',
    keywords: ['шифр цезаря', 'шифр цезаря онлайн', 'зашифровать текст шифром цезаря', 'расшифровать шифр цезаря', 'шифр цезаря русский алфавит', 'шифр цезаря со сдвигом 3', 'подбор сдвига шифра цезаря', 'шифр цезаря калькулятор'],
    fields: [
      { id: 'mode', label: 'Действие', type: 'select', default: 'enc', options: [{ value: 'enc', label: 'Зашифровать' }, { value: 'dec', label: 'Расшифровать' }] },
      { id: 'alpha', label: 'Алфавит', type: 'select', default: 'ru', options: [{ value: 'ru', label: 'Русский (33 буквы)' }, { value: 'ru32', label: 'Русский (32, без Ё)' }, { value: 'en', label: 'Английский (26)' }] },
      { id: 'shift', label: 'Сдвиг', type: 'number', default: '3', hint: 'Классический шифр Цезаря — сдвиг на 3', slider: { min: 1, max: 32, step: 1 } },
      { id: 'text', label: 'Текст', type: 'textarea', default: 'Привет, мир!', wide: true },
    ],
    compute: (v) => {
      const alpha = v.alpha === 'en' ? EN_A : v.alpha === 'ru32' ? RU32 : RU_A, text = v.text ?? '', k = Math.round(num(v.shift));
      if (!text.trim()) return e('Введите текст');
      if (!Number.isFinite(k)) return e('Укажите сдвиг');
      const s = v.mode === 'dec' ? -k : k, out = caesar(text, s, alpha);
      const table = v.mode === 'dec' && text.length <= 300 ? { title: 'Подбор: все возможные сдвиги', columns: ['Сдвиг', 'Результат'], rows: Array.from({ length: alpha.length - 1 }, (_, i) => [String(i + 1), caesar(text, -(i + 1), alpha)]) } : undefined;
      return { items: [{ label: v.mode === 'dec' ? 'Расшифровка' : 'Шифртекст', value: out, big: true }, { label: 'Сдвиг', value: `${((k % alpha.length) + alpha.length) % alpha.length} из ${alpha.length}` }, { label: 'Обратный сдвиг для расшифровки', value: String((((alpha.length - k) % alpha.length) + alpha.length) % alpha.length) }], ...(table ? { table } : {}), note: 'Шифр Цезаря легко взламывается подбором, поэтому годится для игр и обучения, но не для защиты данных.' };
    },
  },
];

/* ================= ОБРАЗОВАНИЕ ================= */
const EDU_C: Calc[] = [
  {
    slug: 'kalkulyator-sou',
    title: 'Калькулятор СОУ',
    h1: 'Калькулятор СОУ: степень обученности учащихся',
    description: 'Рассчитайте степень обученности учащихся (СОУ), качество знаний и успеваемость класса по числу отличников, хорошистов, троечников и двоечников.',
    about: 'Введите, сколько учеников получили оценки 5, 4, 3 и 2, а также число неаттестованных. Калькулятор определит СОУ, качество знаний, успеваемость и средний балл.',
    category: 'education', icon: 'School',
    keywords: ['калькулятор соу', 'степень обученности учащихся', 'рассчитать соу', 'качество знаний и успеваемость', 'формула соу', 'соу класса по оценкам', 'процент качества знаний', 'анализ успеваемости класса'],
    fields: [
      { id: 'n5', label: 'Оценок «5»', type: 'number', default: '6' }, { id: 'n4', label: 'Оценок «4»', type: 'number', default: '12' }, { id: 'n3', label: 'Оценок «3»', type: 'number', default: '8' },
      { id: 'n2', label: 'Оценок «2»', type: 'number', default: '2' }, { id: 'na', label: 'Не аттестовано', type: 'number', default: '0' },
    ],
    compute: (v) => {
      const [n5, n4, n3, n2, na] = ['n5', 'n4', 'n3', 'n2', 'na'].map((k) => num(v[k]) || 0);
      if (![n5, n4, n3, n2, na].every((x) => x >= 0 && Number.isInteger(x))) return e('Введите целые неотрицательные числа учеников');
      const N = n5 + n4 + n3 + n2 + na;
      if (!(N > 0)) return e('Введите число учеников хотя бы в одной группе');
      const sou = (n5 * 100 + n4 * 64 + n3 * 36 + n2 * 16 + na * 7) / N, rated = N - na;
      return {
        items: [{ label: 'СОУ', value: pct(sou, 1), big: true }, { label: 'Качество знаний (на «4» и «5»)', value: pct(((n5 + n4) / N) * 100, 1) }, { label: 'Успеваемость (без «2» и н/а)', value: pct(((N - n2 - na) / N) * 100, 1) }, { label: 'Средний балл', value: rated > 0 ? fmt((n5 * 5 + n4 * 4 + n3 * 3 + n2 * 2) / rated, 2) : '—' }, { label: 'Всего учащихся', value: String(N) }],
        chart: [{ label: '«5»', value: n5 }, { label: '«4»', value: n4 }, { label: '«3»', value: n3 }, { label: '«2»', value: n2 }, { label: 'Н/а', value: na }].filter((x) => x.value > 0),
        plot: { kind: 'bar', title: 'Распределение оценок', series: [{ name: 'Учеников', points: [[0, n5], [1, n4], [2, n3], [3, n2], [4, na]] }], xLabels: ['«5»', '«4»', '«3»', '«2»', 'Н/а'] },
        note: 'Формула СОУ: (100·n₅ + 64·n₄ + 36·n₃ + 16·n₂ + 7·n(н/а)) / N, где N — число учащихся. Весовые коэффициенты приняты в методике В. П. Симонова.',
      };
    },
  },
  {
    slug: 'kalkulyator-attestata',
    title: 'Калькулятор аттестата',
    h1: 'Калькулятор среднего балла аттестата',
    description: 'Рассчитайте средний балл аттестата по числу пятёрок, четвёрок и троек, узнайте, сколько пятёрок не хватает до нужного среднего. График роста балла.',
    about: 'Введите число итоговых оценок 5, 4 и 3. Калькулятор посчитает средний балл, округлит до сотых и покажет, сколько пятёрок нужно получить, чтобы достичь цели.',
    category: 'education', icon: 'GraduationCap',
    keywords: ['калькулятор аттестата', 'средний балл аттестата', 'как посчитать средний балл аттестата', 'средний балл по пятёркам и четвёркам', 'сколько пятёрок нужно для среднего', 'балл аттестата для поступления', 'аттестат с отличием оценки', 'расчёт аттестата 9 класс'],
    fields: [
      { id: 'n5', label: 'Предметов с оценкой «5»', type: 'number', default: '9' }, { id: 'n4', label: 'Предметов с оценкой «4»', type: 'number', default: '8' }, { id: 'n3', label: 'Предметов с оценкой «3»', type: 'number', default: '2' },
      { id: 'goal', label: 'Желаемый средний балл', type: 'number', default: '4.5', hint: 'Сколько пятёрок ещё нужно, если добавить новые предметы' },
    ],
    compute: (v) => {
      const [n5, n4, n3] = ['n5', 'n4', 'n3'].map((k) => num(v[k]) || 0), goal = num(v.goal);
      if (![n5, n4, n3].every((x) => x >= 0 && Number.isInteger(x)) || !(n5 + n4 + n3 > 0)) return e('Введите число предметов с каждой оценкой');
      if (!(goal >= 3 && goal <= 5)) return e('Желаемый балл — от 3 до 5');
      const N = n5 + n4 + n3, S = n5 * 5 + n4 * 4 + n3 * 3, avg = S / N;
      const need = goal >= 5 ? (avg >= 5 ? 0 : Infinity) : avg >= goal ? 0 : Math.ceil((goal * N - S) / (5 - goal));
      const pts: Pt[] = Array.from({ length: 21 }, (_, k) => [k, (S + 5 * k) / (N + k)]);
      return {
        items: [{ label: 'Средний балл', value: fmt(avg, 2), big: true }, { label: 'Сумма баллов', value: `${S} за ${N} ${plural(N, ['предмет', 'предмета', 'предметов'])}` }, { label: 'Округление до десятых', value: fmt(Math.round(avg * 10) / 10, 1) }, { label: `Пятёрок до среднего ${fmt(goal, 2)}`, value: Number.isFinite(need) ? (need === 0 ? 'цель уже достигнута' : `ещё ${need}`) : 'невозможно (нужны только «5»)' }, { label: 'Аттестат с отличием', value: n4 === 0 && n3 === 0 ? 'все оценки «5»: условие по оценкам выполнено' : 'нужны «5» по всем предметам' }],
        chart: [{ label: '«5»', value: n5 }, { label: '«4»', value: n4 }, { label: '«3»', value: n3 }].filter((x) => x.value > 0),
        plot: { title: 'Средний балл при добавлении пятёрок', xLabel: 'добавлено «5»', yLabel: 'средний балл', series: [{ name: 'Балл', points: pts }], marks: [{ x: 0, y: avg, label: fmt(avg, 2) }] },
        note: 'Правила получения аттестата с отличием и золотых медалей определяет закон и приказы Минпросвещения: уточняйте требования в школе.',
      };
    },
  },
];

/* ================= ФИНАНСЫ: МИКРОЗАЙМ ================= */
const FIN_C: Calc[] = [
  {
    slug: 'kalkulyator-mikrozajma',
    title: 'Калькулятор микрозайма',
    h1: 'Калькулятор микрозайма: переплата и сумма возврата',
    description: 'Рассчитайте переплату по микрозайму: проценты за день, сумма к возврату, предельная переплата по закону и годовая ставка. График роста долга по дням.',
    about: 'Введите сумму, срок и ставку в день. Калькулятор посчитает проценты и сумму возврата с учётом предельной переплаты, а также покажет эквивалент в годовых процентах.',
    category: 'finance', icon: 'Wallet',
    keywords: ['калькулятор микрозайма', 'рассчитать микрозайм', 'переплата по микрозайму', 'процент в день по займу', 'сколько вернуть по займу до зарплаты', 'проценты по микрозайму онлайн', 'предельная переплата по займу', 'займ на 30 дней расчёт'],
    fields: [
      { id: 'S', label: 'Сумма займа', type: 'number', default: '15000', suffix: '₽', slider: { min: 1000, max: 100000, step: 500 } },
      { id: 'd', label: 'Срок', type: 'number', default: '30', suffix: 'дней', slider: { min: 1, max: 365, step: 1 } },
      { id: 'r', label: 'Ставка в день', type: 'number', default: '0.8', suffix: '%', hint: 'Предел ставки устанавливает закон — проверяйте актуальное значение' },
      { id: 'cap', label: 'Предельная переплата', type: 'number', default: '100', suffix: '% от суммы', hint: 'Начисления не могут превышать установленную долю суммы займа' },
    ],
    compute: (v) => {
      const S = num(v.S), d = Math.round(num(v.d)), r = num(v.r), cap = num(v.cap);
      if (!pos(S, d, r, cap) || d > 3650) return e('Укажите сумму, срок, ставку и предельную переплату');
      const day = (S * r) / 100, capSum = (S * cap) / 100, interest = Math.min(day * d, capSum), capDay = Math.ceil(capSum / day), total = S + interest;
      const xMax = Math.max(d * 1.3, capDay * 1.3, 10), pts: Pt[] = Array.from({ length: 41 }, (_, i) => { const x = (xMax * i) / 40; return [x, S + Math.min(day * x, capSum)]; });
      return {
        items: [{ label: 'К возврату', value: money(total), big: true }, { label: 'Переплата (проценты)', value: `${money(interest)} (${fmt((interest / S) * 100, 1)} % от займа)` }, { label: 'Проценты за один день', value: money(day) }, { label: 'Эквивалент в годовых процентах', value: pct(r * 365, 0) }, { label: 'Предел переплаты достигается', value: day * d >= capSum ? `на ${capDay}-й день: дальше проценты не растут` : `на ${capDay}-й день (срок короче)` }],
        chart: [{ label: 'Основной долг', value: S }, { label: 'Проценты', value: interest }],
        plot: { title: 'Рост долга по дням', xLabel: 'дней', yLabel: '₽', series: [{ name: 'Долг с процентами', points: pts }], marks: [{ x: d, y: total, label: 'ваш срок' }] },
        note: NOTE26 + ' Проценты рассчитаны на сумму основного долга без пролонгаций, штрафов и дополнительных услуг. Микрозайм — дорогой способ заимствования: сравните с кредитной картой и банковским кредитом.',
      };
    },
  },
];

/* ================= ДАТЫ И ДОМ ================= */
const WD_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WD_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const bday = (y: number, m: number, d: number) => (m === 1 && d === 29 && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1 ? new Date(Date.UTC(y, 2, 1)) : new Date(Date.UTC(y, m, d)));
const DATES_C: Calc[] = [
  {
    slug: 'den-nedeli-rozhdeniya',
    title: 'День недели рождения',
    h1: 'В какой день недели вы родились: калькулятор дня недели рождения',
    description: 'Узнайте, в какой день недели вы родились, на какие дни недели выпадали и будут выпадать ваши дни рождения и в каких годах день рождения совпадает с днём рождения.',
    about: 'Введите дату рождения — калькулятор определит день недели, номер дня в году и покажет, на какие дни недели приходились первые дни рождения.',
    category: 'dates', icon: 'CalendarCheck',
    keywords: ['день недели рождения', 'в какой день недели я родился', 'узнать день недели по дате рождения', 'день недели по дате', 'день рождения выпадает на тот же день недели', 'какой день недели был в день рождения', 'день недели родился калькулятор', 'на какой день недели выпал мой день рождения'],
    fields: [{ id: 'birth', label: 'Дата рождения', type: 'date', default: '1992-03-14' }],
    compute: (v) => {
      const b = parseDate(v.birth);
      if (!b) return e('Выберите дату рождения');
      const y = b.getUTCFullYear(), m = b.getUTCMonth(), d = b.getUTCDate(), wd0 = b.getUTCDay();
      const doy = Math.round((b.getTime() - Date.UTC(y, 0, 1)) / 86400000) + 1, counts = new Array(7).fill(0);
      const rows: string[][] = [], same: number[] = [];
      for (let a = 0; a <= 80; a++) { const dt = bday(y + a, m, d); counts[dt.getUTCDay()]++; if (a >= 1 && a <= 10) rows.push([String(a), String(y + a), fmtDate(dt, { year: undefined }), weekday(dt)]); if (a >= 1 && a <= 40 && dt.getUTCDay() === wd0) same.push(y + a); }
      return {
        items: [{ label: 'Вы родились в', value: weekday(b), big: true }, { label: 'Дата', value: fmtDate(b) }, { label: 'Номер дня в году', value: String(doy) }, { label: 'Дни рождения в тот же день недели (первые 40 лет)', value: same.length ? same.join(', ') : 'нет' }, { label: 'Чаще всего день рождения выпадает на', value: weekday(new Date(Date.UTC(2023, 0, 1 + counts.indexOf(Math.max(...counts))))) }],
        plot: { kind: 'bar', title: 'На какие дни недели выпадают дни рождения (за 80 лет)', series: [{ name: 'Раз', points: WD_ORDER.map((w, i): Pt => [i, counts[w]]) }], xLabels: WD_SHORT },
        table: { title: 'Первые десять дней рождения', columns: ['Возраст', 'Год', 'Дата', 'День недели'], rows },
        note: 'Для 29 февраля в невисокосные годы день рождения считается 1 марта. День недели рассчитан по григорианскому календарю.',
      };
    },
  },
];

const FAB_K = [1.5, 1.8, 2, 2.5, 3];
const HOME_C: Calc[] = [
  {
    slug: 'raschet-tkani-na-shtory',
    title: 'Расчёт ткани на шторы',
    h1: 'Расчёт ткани на шторы и тюль: сколько метров нужно',
    description: 'Рассчитайте ткань на шторы: метраж с учётом сборки, подгибов и раппорта рисунка, число полотен и вариант раскроя поперёк. Сравнение коэффициентов сборки.',
    about: 'Введите ширину карниза, высоту штор и ширину ткани. Калькулятор учтёт сборку, боковые и нижний подгибы и подберёт самый экономичный вариант раскроя.',
    category: 'home', icon: 'Scissors',
    keywords: ['расчёт ткани на шторы', 'сколько ткани нужно на шторы', 'калькулятор штор', 'расчёт ткани на тюль', 'коэффициент сборки штор', 'ткань на шторы метраж', 'раппорт рисунка на шторах', 'сколько метров ткани на окно'],
    fields: [
      { id: 'cw', label: 'Ширина карниза', type: 'number', default: '300', suffix: 'см' },
      { id: 'h', label: 'Высота штор (от карниза до низа)', type: 'number', default: '250', suffix: 'см' },
      { id: 'k', label: 'Коэффициент сборки', type: 'select', default: '2', options: FAB_K.map((x) => ({ value: String(x), label: `×${String(x).replace('.', ',')}` })) },
      { id: 'fw', label: 'Ширина ткани', type: 'select', default: '140', options: [{ value: '140', label: '140 см' }, { value: '150', label: '150 см' }, { value: '280', label: '280 см' }, { value: '300', label: '300 см' }] },
      { id: 'side', label: 'Боковой подгиб (с каждой стороны)', type: 'number', default: '3', suffix: 'см' },
      { id: 'bot', label: 'Нижний подгиб', type: 'number', default: '10', suffix: 'см' },
      { id: 'top', label: 'Верхний подгиб под ленту', type: 'number', default: '5', suffix: 'см' },
      { id: 'rep', label: 'Раппорт рисунка', type: 'number', default: '0', suffix: 'см', hint: '0 — однотонная ткань' },
      { id: 'price', label: 'Цена за метр (необязательно)', type: 'number', default: '0', suffix: '₽' },
    ],
    compute: (v) => {
      const cw = num(v.cw), h = num(v.h), fw = num(v.fw), side = num(v.side) || 0, bot = num(v.bot) || 0, top = num(v.top) || 0, rep = num(v.rep) || 0, pr = num(v.price) || 0, k = num(v.k);
      if (!pos(cw, h, fw, k) || !nn(side, bot, top, rep, pr)) return e('Укажите ширину карниза, высоту и ширину ткани');
      const calc = (kk: number) => { const tw = cw * kk + 2 * side; let L1 = h + bot + top; if (rep > 0) L1 = Math.ceil(L1 / rep) * rep; const drops = Math.ceil(tw / fw), m1 = (drops * L1) / 100, side2 = rep === 0 && fw >= h + bot + top ? tw / 100 : null; return { tw, L1, drops, m1, best: side2 !== null ? Math.min(m1, side2) : m1, side2 }; };
      const r = calc(k);
      return {
        items: [{ label: 'Ткани нужно', value: `${fmt(r.best, 2)} м`, big: true }, { label: 'Раскрой вдоль (полотнами по высоте)', value: `${fmt(r.m1, 2)} м: ${r.drops} ${r.drops === 1 ? 'полотно' : 'полотна(ен)'} по ${fmt(r.L1, 0)} см` }, { label: 'Раскрой поперёк (ширина ткани = высота)', value: r.side2 !== null ? `${fmt(r.side2, 2)} м без швов` : 'невозможен: ткань уже высоты штор или есть рисунок' }, { label: 'Ширина штор в сборке', value: `${fmt(r.tw, 0)} см` }, ...(pr > 0 ? [{ label: 'Стоимость', value: money(r.best * pr) }] : [])],
        plot: { kind: 'bar', title: 'Метраж при разной сборке', yLabel: 'м ткани', series: [{ name: 'Метров', points: FAB_K.map((x, i): Pt => [i, calc(x).best]) }], xLabels: FAB_K.map((x) => `×${String(x).replace('.', ',')}`) },
        note: 'Коэффициент сборки: ×1,5 — спокойная складка, ×2 — классика, ×2,5–3 — пышные шторы и тюль. Перед покупкой добавьте 5–10 % на усадку тканей.',
      };
    },
  },
];

const ALL13: Calc[] = [...BODY, ...BMR, ...BENCH, ...TOOLS_C, ...EDU_C, ...FIN_C, ...DATES_C, ...HOME_C];

/* ================= SEO-ТЕКСТЫ ================= */
type Extra = Pick<Calc, 'article' | 'formula' | 'faq'>;
const TEXT: Record<string, Extra> = {
  'tip-figury': {
    formula: 'Тип определяется по отношениям обхватов: бёдра / грудь, талия / грудь, талия / бёдра',
    article: [
      'Тип фигуры — условная классификация, которая помогает подбирать одежду, подчёркивающую достоинства силуэта. Чаще всего выделяют пять типов: «песочные часы», «груша», «перевёрнутый треугольник», «прямоугольник» и «яблоко». Определить свой тип можно по трём обхватам: груди, талии и бёдер.',
      'Для измерения используйте сантиметровую ленту. Обхват груди измеряют по самым выступающим точкам, талии — в самой узкой части корпуса, бёдер — по самым выступающим точкам ягодиц. Лента должна лежать горизонтально и не стягивать тело. Пример: грудь 96 см, талия 68 см, бёдра 98 см дают тип «песочные часы»: грудь и бёдра различаются менее чем на 5 %, а талия составляет около 71 % от груди.',
      'Калькулятор сравнивает пропорции: если бёдра шире груди более чем на 5 %, это «груша», если уже — «перевёрнутый треугольник». При близких груди и бёдрах решает талия: выраженная талия даёт «песочные часы», слабая — «прямоугольник», а при талии, почти равной груди и бёдрам, — «яблоко». Для каждого типа даны советы по крою и акцентам.',
      'Тип фигуры — не оценка и не медицинский показатель. Он не говорит о здоровье, а отношение талии к бёдрам используют отдельно как один из ориентиров для оценки здоровья. Реальные тела богаче схемы: многие люди сочетают признаки нескольких типов, а пропорции меняются с возрастом и образом жизни. Пользуйтесь результатом как подсказкой при выборе одежды, а не как правилом.',
    ],
    faq: [
      { q: 'Как правильно измерить обхваты?', a: 'Измеряйте на нижнем белье или тонкой одежде, стоя прямо. Грудь — по выступающим точкам, талию — в самом узком месте, бёдра — по самой широкой части. Лента лежит горизонтально, без натяжения.' },
      { q: 'Какой тип фигуры самый распространённый?', a: 'Точной статистики нет, а классификации условны, но чаще всего встречаются «груша» и «прямоугольник». Многие женщины имеют промежуточные пропорции, поэтому результат лучше воспринимать как ориентир.' },
      { q: 'Меняется ли тип фигуры со временем?', a: 'Да, пропорции меняются при изменении веса, беременности, занятиях спортом и с возрастом. Если вы заметили, что одежда сидит иначе, измерьте обхваты заново и пересчитайте тип.' },
    ],
  },
  'kalkulyator-mifflina-san-zheora': {
    formula: 'Мужчины: BMR = 10 × вес + 6,25 × рост − 5 × возраст + 5; женщины: BMR = 10 × вес + 6,25 × рост − 5 × возраст − 161; норма = BMR × коэффициент активности',
    article: [
      'Формулу Миффлина — Сан-Жеора опубликовали в 1990 году американские учёные, и сегодня многие диетологи считают её одной из наиболее точных для оценки основного обмена. Основной обмен — это энергия, которую организм тратит в состоянии покоя на дыхание, кровообращение и работу органов. Он составляет большую часть суточного расхода калорий.',
      'Формула учитывает вес, рост, возраст и пол. Пример: мужчина 30 лет, рост 180 см, вес 80 кг имеет основной обмен 1 780 ккал в сутки. При лёгкой активности (коэффициент 1,375) суточная норма составит около 2 448 ккал. Для женщины тех же параметров обмен ниже на 166 ккал из-за разницы в составе тела.',
      'Суточная норма — это калорийность, при которой вес остаётся стабильным. Для снижения веса калорийность уменьшают умеренно, на 10–20 %, но не ниже безопасного минимума: калькулятор не опускает ориентир ниже 1 500 ккал для мужчин и 1 200 ккал для женщин. Для набора массы к норме добавляют около 10 %.',
      'Калькулятор сравнивает результат с формулой Харриса — Бенедикта: разница обычно составляет 3–6 %. График показывает норму для пяти уровней активности — от сидячего образа жизни до тяжёлого физического труда. Выбирайте активность честно: завышенный коэффициент — частая причина неточных расчётов. Помните, что формулы дают оценку, а реакцию организма нужно проверять наблюдением за весом.',
    ],
    faq: [
      { q: 'Чем формула Миффлина — Сан-Жеора лучше других?', a: 'Она была получена на более современной выборке и в исследованиях чаще других давала меньшую ошибку для людей с нормальным и избыточным весом. Это не означает точности для каждого человека, но среднее отклонение небольшое.' },
      { q: 'Какой коэффициент активности выбрать?', a: 'Для сидячей работы без тренировок — 1,2, при 1–3 тренировках в неделю — 1,375, при 3–5 — 1,55, при ежедневных — 1,725, при тяжёлом труде и спорте — 1,9. Если сомневаетесь, выбирайте меньшее значение.' },
      { q: 'Сколько калорий можно есть для похудения?', a: 'Обычно рекомендуют дефицит 10–20 % от суточной нормы, не ниже 1 200 ккал для женщин и 1 500 ккал для мужчин без наблюдения врача. Резкое снижение калорийности ухудшает самочувствие и приводит к срывам.' },
    ],
  },
  'kalkulyator-harrisa-benedikta': {
    formula: 'Мужчины: BMR = 88,362 + 13,397 × вес + 4,799 × рост − 5,677 × возраст; женщины: BMR = 447,593 + 9,247 × вес + 3,098 × рост − 4,330 × возраст',
    article: [
      'Формула Харриса — Бенедикта — одна из первых формул для оценки основного обмена, её предложили в 1919 году. В 1984 году коэффициенты уточнили на новых данных, и именно эти значения используют современные калькуляторы. Формула учитывает пол, возраст, рост и вес человека.',
      'Пример: мужчина 30 лет, рост 180 см, вес 80 кг имеет основной обмен около 1 854 ккал в сутки. При лёгкой активности норма составляет 2 549 ккал. Для сравнения, по формуле Миффлина — Сан-Жеора тот же человек получит 1 780 ккал — разница около 4 %. Обе формулы дают близкие результаты.',
      'Суточную норму получают умножением основного обмена на коэффициент активности от 1,2 до 1,9. Калькулятор показывает таблицу норм для всех уровней и столбчатую диаграмму. Для снижения веса калорийность уменьшают на 10–20 % с нижней границей безопасного минимума, а для набора массы увеличивают примерно на 10 %.',
      'Формула Харриса — Бенедикта чуть завышает потребность у людей с лишним весом и занижает у очень худых и спортивных. Поэтому результат стоит рассматривать как отправную точку: наблюдайте за весом две-три недели и корректируйте рацион на 100–200 ккал при необходимости. Если у вас есть заболевания щитовидной железы или другие нарушения обмена, подбирать калорийность лучше вместе с врачом.',
    ],
    faq: [
      { q: 'Чем формула Харриса — Бенедикта отличается от Миффлина — Сан-Жеора?', a: 'Она старше, а её коэффициенты основаны на более ранних измерениях. Результаты обычно отличаются на 3–6 %, и калькулятор показывает обе оценки, чтобы вы видели диапазон.' },
      { q: 'Что такое основной обмен?', a: 'Это количество энергии, необходимое организму в покое для поддержания жизни: работы сердца, дыхания, температуры тела. Обычно основной обмен составляет 60–70 % от общего расхода калорий за сутки.' },
      { q: 'Как часто нужно пересчитывать норму?', a: 'Пересчитывайте при изменении веса на 3–5 кг, смене образа жизни или активности. По мере похудения основной обмен снижается, поэтому норма калорий тоже должна пересматриваться.' },
    ],
  },
  'kalkulyator-zhima-lezha': {
    formula: 'Эпли: 1ПМ = вес × (1 + повторения / 30); Бжицки: 1ПМ = вес × 36 / (37 − повторения); Ландер: 1ПМ = 100 × вес / (101,3 − 2,67 × повторения)',
    article: [
      'Одноповторный максимум (1ПМ) — это наибольший вес, который вы можете поднять один раз с правильной техникой. Измерять его напрямую опасно и утомительно, поэтому спортсмены оценивают максимум по подходу на несколько повторений. Калькулятор считает 1ПМ шестью популярными формулами и показывает среднее значение.',
      'Пример: вы выжали 80 кг на 6 повторений. По формуле Эпли максимум составит 96 кг, по Бжицки — 92,9 кг, по Ландеру — 93,8 кг. Среднее значение — 94,6 кг, а при весе тела 82 кг это в 1,15 раза больше собственного веса. Диапазон между формулами невелик, и это показывает надёжность оценки.',
      'Таблица внизу показывает рабочие веса в процентах от максимума: 80 % подходит для 8–10 повторений, 85 % — для 5–6, а 90 % — для 3–4. По ней легко построить программу: например, силовая тренировка на 85 % максимума или лёгкая на 70 %. График повторений показывает, как снижается вес при увеличении числа повторений.',
      'Точность оценки выше при коротких подходах: до 6–8 повторений. Для 12 повторений погрешность может достигать 10 %. Проверять настоящий максимум лучше не чаще раза в несколько месяцев, обязательно с разминкой, страховщиком и стойками. В остальное время прогрессируйте по рабочим весам и повторениям, а калькулятор используйте для планирования.',
    ],
    faq: [
      { q: 'Какая формула разового максимума самая точная?', a: 'Для подходов до 5–6 повторений формулы Эпли, Бжицки и Ландера дают близкие результаты. Для длинных подходов точность падает у всех формул, поэтому калькулятор показывает диапазон и среднее значение.' },
      { q: 'Как часто нужно проверять максимум?', a: 'Реальный максимум проверяют раз в 2–4 месяца и только при хорошем самочувствии. В остальное время достаточно оценивать его по подходам с 3–6 повторениями и следить за ростом рабочих весов.' },
      { q: 'Какой процент от максимума брать для тренировок?', a: 'Для силы — 80–90 % максимума на 2–5 повторений, для набора мышечной массы — 65–80 % на 6–12 повторений, для выносливости — до 60 %. Конкретные значения зависят от программы и опыта.' },
    ],
  },
  'data-rimskimi-ciframi': {
    formula: 'Римские цифры: I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000; меньшая цифра перед большей вычитается',
    article: [
      'Римская запись даты популярна для тату, свадебных открыток, гравировки на украшениях и оформления документов. Дата состоит из трёх частей: день, месяц и год, каждую из которых записывают римскими цифрами. Калькулятор переводит число из календаря в римские символы автоматически, без ошибок в правилах написания.',
      'Римские цифры строятся по аддитивному и вычитательному принципу. Одинаковые знаки складываются (XXX = 30), а меньший знак перед большим вычитается (IV = 4, IX = 9, XL = 40, CM = 900). Поэтому 1 сентября 2024 года записывается как I.IX.MMXXIV: день — I, месяц сентябрь — IX, год — MMXXIV, то есть 2000 + 20 + 4.',
      'Калькулятор показывает несколько форматов: через точку, дефис, косую черту и пробел. Запись через пробел чаще выбирают для тату, потому что она выглядит компактнее и аккуратнее. Для дат рождения детей часто оставляют только год или только день и месяц — для этого дан разбор по частям.',
      'Римскими цифрами можно записать числа от 1 до 3999: для больших чисел в классической системе нужны особые знаки, которых нет в обычном алфавите. Поэтому калькулятор принимает годы до 3999-го. Перед нанесением тату проверьте написание с мастером и убедитесь, что порядок частей даты соответствует принятому у вас формату: день, месяц, год.',
    ],
    faq: [
      { q: 'Как написать дату рождения римскими цифрами?', a: 'Переведите день, месяц и год в римские цифры и поставьте разделитель. Например, 14 марта 1992 года пишется как XIV.III.MCMXCII. Калькулятор делает это автоматически для любой даты от 1 до 3999 года.' },
      { q: 'Как записывать год римскими цифрами?', a: 'Раскладывайте год на тысячи, сотни, десятки и единицы: 2026 — это MM (2000), XX (20) и VI (6), то есть MMXXVI. Для вычитательной записи используйте IV, IX, XL, XC, CD, CM.' },
      { q: 'Какой разделитель лучше использовать?', a: 'Для дат принято ставить точки или дефисы, а для тату часто используют пробел или точки. Выбор зависит от дизайна, а смысл не меняется: порядок «день, месяц, год» остаётся прежним.' },
    ],
  },
  'perevodchik-azbuki-morze': {
    formula: 'Точка (·) — короткий сигнал, тире (−) — длинный, равен трём точкам; пауза между буквами — три единицы, между словами — семь',
    article: [
      'Азбука Морзе — способ передачи текста с помощью коротких и длинных сигналов: точек и тире. Её создал в 1830–1840-х годах Сэмюэл Морзе вместе с Альфредом Вейлом для телеграфа. Сегодня код используют радиолюбители, в авиации и морской навигации, а также в обучении и квестах.',
      'Каждая буква, цифра и знак имеет свою комбинацию. Буква «Е» — одна точка, «Т» — одно тире, а «О» — три тире. Самые частые буквы получили самые короткие коды, чтобы ускорить передачу. Русский алфавит дополнен буквами Ж, Ц, Ч, Ш, Щ, Ъ, Ы, Ь, Э, Ю и Я, которых нет в латинице; буква Ё передаётся как Е.',
      'Калькулятор работает в обе стороны. В режиме «Текст → Морзе» он переводит слова в код: буквы разделяются пробелом, а слова — косой чертой. Например, «Привет мир» превращается в `.--. .-. .. .-- . - / -- .. .-.`. В режиме расшифровки введите код с пробелами между буквами и «/» между словами, выберите алфавит — и получите текст.',
      'Если в тексте встречаются символы, для которых нет кода, калькулятор пропускает их и сообщает об этом. Таблица справа содержит весь алфавит, цифры и основные знаки: её можно использовать как шпаргалку. Для звуковой передачи помните о ритме: длительность тире равна трём точкам, а пауза между буквами — трём единицам.',
    ],
    faq: [
      { q: 'Как расшифровать азбуку Морзе?', a: 'Разделите код на слова косой чертой, а буквы — пробелами, затем найдите каждую комбинацию в таблице. В калькуляторе выберите режим «Морзе → текст», нужный алфавит и вставьте код.' },
      { q: 'Какой сигнал бедствия в азбуке Морзе?', a: 'Международный сигнал бедствия SOS передаётся как три точки, три тире и три точки без пауз между буквами. Он не расшифровывается как слова, а означает просьбу о помощи.' },
      { q: 'Есть ли в азбуке Морзе русские буквы?', a: 'Да, существует русский вариант с кодами для всех букв кириллицы. Буква Ё обычно передаётся как Е, а твёрдый и мягкий знаки имеют собственные коды. Калькулятор поддерживает оба алфавита.' },
    ],
  },
  'generator-chpu-ssylok': {
    formula: 'slug = транслитерация(заголовок без знаков препинания и стоп-слов), слова соединены разделителем, длина ограничена',
    article: [
      'ЧПУ — это «человекопонятный URL»: адрес страницы, из которого видно содержание. Вместо /page?id=4815 используют /kak-rasschitat-nalog. Такие ссылки удобнее читать и запоминать, их лучше воспринимают поисковые системы и посетители, а при публикации в соцсетях они выглядят аккуратнее.',
      'Генератор берёт заголовок, приводит его к нижнему регистру, убирает знаки препинания и лишние пробелы, а затем транслитерирует русские буквы латиницей по понятной схеме: «ж» → zh, «х» → kh, «ц» → ts, «ч» → ch, «ш» → sh, «щ» → shch, «ю» → yu, «я» → ya. Твёрдый и мягкий знаки опускаются. Слова соединяются дефисом или подчёркиванием.',
      'Режим удаления стоп-слов убирает предлоги и союзы вроде «в», «на», «и», «для», чтобы адрес стал короче. Пример: заголовок «Как рассчитать налог на доходы в 2026 году?» превращается в rasschitat-nalog-dokhody-2026-godu. Ограничение длины обрезает адрес по границе слова: оптимальны 3–5 слов и до 60 символов.',
      'Рекомендации для SEO: используйте дефис вместо подчёркивания, не меняйте адрес после публикации, а если сменили — настройте 301-редирект. Не добавляйте даты и номера версий, которые устареют. В адресе важны ключевые слова из заголовка, но без переспама: адрес должен читаться естественно.',
    ],
    faq: [
      { q: 'Что лучше: дефис или подчёркивание в URL?', a: 'Поисковые системы рекомендуют дефис, так как он воспринимается как разделитель слов. Подчёркивание может склеивать слова в одно. Поэтому для новых адресов лучше выбирать дефис.' },
      { q: 'Нужно ли транслитерировать русский адрес?', a: 'Кириллические адреса технически работают, но при копировании превращаются в длинные последовательности с процентами. Транслитерация делает ссылки короче и удобнее для отправки и вставки.' },
      { q: 'Какой длины должен быть ЧПУ?', a: 'Оптимально 3–5 слов, до 60 символов. Короткие адреса удобнее читать, лучше показываются в выдаче и реже обрезаются. Длинный заголовок для адреса сокращают до главной темы.' },
    ],
  },
  'shifr-cezarya': {
    formula: 'Шифрование: E(x) = (x + k) mod n; расшифровка: D(x) = (x − k) mod n, где n — число букв алфавита, k — сдвиг',
    article: [
      'Шифр Цезаря — один из самых древних шифров. Его применял римский полководец Гай Юлий Цезарь для секретной переписки: каждая буква заменялась на ту, что стоит в алфавите на три позиции дальше. Это простейший пример шифра замены со сдвигом, на котором часто начинают изучать криптографию.',
      'Принцип такой: все буквы алфавита выстраивают в круг, а затем сдвигают на выбранное число позиций. При сдвиге 3 буква «А» превращается в «Г», «Б» — в «Д», а «Я» после конца алфавита возвращается к «В». Слово «Привет» при сдвиге 3 превращается в «Тулезх». Для английского алфавита с тем же сдвигом «HELLO» превращается в «KHOOR».',
      'Калькулятор поддерживает три алфавита: русский из 33 букв, русский из 32 без «Ё» и английский. Регистр букв сохраняется, а цифры, пробелы и знаки препинания остаются без изменений. Для расшифровки выберите соответствующее действие и введите тот же сдвиг — или воспользуйтесь таблицей подбора, которая показывает результат для всех возможных сдвигов.',
      'Надёжность шифра Цезаря низкая: возможных ключей всего 25 или 32, и их легко перебрать вручную. Дополнительно шифр уязвим к частотному анализу букв. Поэтому он подходит для игр, квестов и учебных задач, но не для защиты настоящей информации. Для защиты данных используют современные алгоритмы.',
    ],
    faq: [
      { q: 'Как расшифровать шифр Цезаря без ключа?', a: 'Переберите все возможные сдвиги: их немного, а осмысленный текст появится только при одном. Калькулятор в режиме расшифровки показывает таблицу всех сдвигов, и нужный вариант легко найти глазами.' },
      { q: 'Какой сдвиг использовал Цезарь?', a: 'По свидетельствам историков, Цезарь использовал сдвиг на три позиции. Поэтому сдвиг 3 называют классическим вариантом шифра. Для других значений сдвига шифр иногда называют кодом Цезаря.' },
      { q: 'Чем шифр Цезаря отличается от ROT13?', a: 'ROT13 — частный случай шифра Цезаря со сдвигом 13 для английского алфавита из 26 букв. Он самообратим: повторное применение возвращает исходный текст, потому что 13 + 13 = 26.' },
    ],
  },
  'kalkulyator-sou': {
    formula: 'СОУ = (100·n₅ + 64·n₄ + 36·n₃ + 16·n₂ + 7·n(н/а)) / N, %',
    article: [
      'Степень обученности учащихся (СОУ) — показатель, который используют в школах для анализа результатов класса, параллели или предмета. В отличие от среднего балла он учитывает, что оценки «5», «4», «3» и «2» отражают разный уровень освоения материала, и придаёт им разные веса.',
      'Расчёт выполняют по формуле: сумма произведений числа учеников с каждой оценкой на весовой коэффициент делится на число учащихся. Коэффициенты равны 100 для «5», 64 для «4», 36 для «3», 16 для «2» и 7 для неаттестованных. Пример: 6 отличников, 12 хорошистов, 8 троечников и 2 двоечника из 28 дают СОУ около 60,3 %.',
      'Кроме СОУ калькулятор считает качество знаний — долю учащихся с оценками «4» и «5» (в примере 64,3 %), и успеваемость — долю учащихся без «2» и неаттестованных (92,9 %). Средний балл рассчитывается по аттестованным: 3,79. Диаграмма и столбчатый график показывают распределение оценок.',
      'Показатели удобно сравнивать между четвертями, классами и годами. Если СОУ растёт при одинаковом среднем балле, значит, больше учеников переходят на более высокий уровень. Используйте расчёт для аналитической справки, педсовета и планирования работы, но помните, что за цифрами стоят конкретные дети, и числа не заменяют индивидуального подхода.',
    ],
    faq: [
      { q: 'Что такое СОУ в школе?', a: 'Степень обученности учащихся — процентный показатель, который отражает уровень освоения программы классом с учётом весов оценок. Чем выше СОУ, тем больше учеников учатся на высокие оценки.' },
      { q: 'Чем СОУ отличается от качества знаний?', a: 'Качество знаний учитывает только долю учащихся с «4» и «5». СОУ же использует веса для всех оценок, включая «3» и «2», поэтому точнее отражает общую картину успеваемости.' },
      { q: 'Как посчитать успеваемость класса?', a: 'Успеваемость — это доля учащихся, не имеющих оценок «2» и не аттестованных. Разделите число таких учеников на общее число учащихся и умножьте на 100. Калькулятор считает показатель автоматически.' },
    ],
  },
  'kalkulyator-attestata': {
    formula: 'Средний балл = (5 × n₅ + 4 × n₄ + 3 × n₃) / (n₅ + n₄ + n₃); пятёрок до цели = ⌈(цель × N − сумма) / (5 − цель)⌉',
    article: [
      'Средний балл аттестата рассчитывают как среднее арифметическое итоговых оценок по всем предметам. Он нужен при поступлении в колледжи и вузы, на конкурсы и для участия в программах стипендий. Калькулятор считает его по числу пятёрок, четвёрок и троек и округляет до сотых.',
      'Пример: 9 пятёрок, 8 четвёрок и 2 тройки за 19 предметов дают сумму 83 баллов и средний балл 4,37. При округлении до десятых это 4,4. Чтобы поднять балл до 4,5, нужно получить ещё пять пятёрок по новым предметам или улучшить текущие оценки — калькулятор показывает необходимое число.',
      'График показывает, как средний балл растёт при добавлении пятёрок: сначала быстро, затем всё медленнее, потому что вес каждой новой оценки уменьшается. Поэтому повышать балл при большом числе предметов труднее, и важно работать над оценками заранее, а не накануне выпуска.',
      'Аттестат с отличием выдают при выполнении условий закона: итоговые оценки «отлично» по всем предметам и дополнительные требования для медалей. Правила меняются, поэтому уточняйте их в школе или на сайте Минпросвещения. Для поступления учитывайте, что вуз может использовать не средний балл аттестата, а результаты экзаменов и достижения.',
    ],
    faq: [
      { q: 'Как посчитать средний балл аттестата?', a: 'Сложите все итоговые оценки и разделите на число предметов. Например, 10 пятёрок и 5 четвёрок дают (50 + 20) / 15 = 4,67. Калькулятор делает расчёт по количеству оценок каждого вида.' },
      { q: 'Как округляют средний балл?', a: 'Для справок обычно округляют до сотых или десятых по математическим правилам. Требования конкретной организации могут отличаться, поэтому уточняйте порядок округления в приёмной комиссии.' },
      { q: 'Сколько пятёрок нужно для среднего 4,5?', a: 'Это зависит от текущих оценок: калькулятор вычитает недостающую сумму баллов и делит на разницу между пятёркой и нужным средним. Чем выше цель и ниже текущий балл, тем больше пятёрок потребуется.' },
    ],
  },
  'kalkulyator-mikrozajma': {
    formula: 'Проценты = сумма × ставка в день × дни (не более предельной переплаты); к возврату = сумма + проценты; годовая ставка ≈ ставка в день × 365',
    article: [
      'Микрозайм — краткосрочный заём на небольшую сумму, который выдают микрофинансовые организации. Он удобен тем, что деньги выдают быстро и почти без проверок, но стоит дорого: процентная ставка исчисляется в процентах в день, а в пересчёте на год получаются сотни процентов.',
      'Калькулятор считает проценты за каждый день и сумму возврата. Пример: заём 15 000 ₽ на 30 дней под 0,8 % в день. Проценты за день — 120 ₽, за месяц — 3 600 ₽, к возврату 18 600 ₽. Переплата составляет 24 % от суммы займа за месяц, что соответствует примерно 292 % годовых.',
      'Закон ограничивает переплату по микрозаймам: начисления процентов и штрафов не могут превышать установленную долю суммы займа, а ставка в день не должна превышать предел. Калькулятор учитывает этот предел и показывает, на какой день он достигается. На графике видно, как долг растёт линейно, а затем выходит на плато.',
      'Прежде чем брать микрозайм, сравните его с другими вариантами: кредитной картой с льготным периодом, банковским потребительским кредитом, помощью от близких. Не берите новый заём для погашения старого: так долг быстро растёт. Внимательно читайте договор: проверьте полную стоимость займа, штрафы за просрочку и условия продления.',
    ],
    faq: [
      { q: 'Как рассчитывается переплата по микрозайму?', a: 'Умножьте сумму займа на ставку в день и на число дней. При ограничении предельной переплаты проценты не могут превысить установленную долю суммы займа, и калькулятор это учитывает.' },
      { q: 'Что такое полная стоимость займа?', a: 'Это эффективная годовая ставка с учётом процентов и дополнительных платежей. Для микрозаймов на короткий срок она достигает сотен процентов, поэтому важно оценивать не ставку в день, а итоговую переплату.' },
      { q: 'Что будет, если не вернуть займ вовремя?', a: 'Начисляются штрафы и пени, а информация попадает в кредитную историю. Переплата ограничена законом, но долг может быть передан коллекторам. Лучше заранее связаться с организацией и обсудить условия.' },
    ],
  },
  'den-nedeli-rozhdeniya': {
    formula: 'День недели вычисляется по григорианскому календарю; номер дня в году = число суток от 1 января + 1',
    article: [
      'Любопытно узнать, в какой день недели вы появились на свет. Калькулятор определяет день недели по дате рождения и показывает дополнительные факты: номер дня в году, на какие дни недели выпадали первые дни рождения и в какие годы день рождения совпадал с днём недели рождения.',
      'Пример: человек, родившийся 14 марта 1992 года, родился в субботу. Это 74-й день года. День рождения совпадал с субботой в 1998, 2009, 2015, 2020 и 2026 годах. Такие совпадения повторяются через 5, 6 или 11 лет в зависимости от високосных годов, поэтому закономерность довольно нерегулярна.',
      'Столбчатая диаграмма показывает, на какие дни недели приходятся дни рождения за 80 лет: распределение почти равномерное, но один-два дня недели встречаются чуть чаще. Таблица перечисляет первые десять дней рождения с датой и днём недели — удобно планировать праздники и отмечать, на какие выходные они выпадают.',
      'Для людей, родившихся 29 февраля, в невисокосные годы день рождения условно считается 1 марта. День недели рассчитан для григорианского календаря, который в России действует с 1918 года: для более ранних дат результат по старому стилю отличается. Используйте калькулятор для интереса, подарочных идей и семейных историй.',
    ],
    faq: [
      { q: 'Как узнать, в какой день недели я родился?', a: 'Введите дату рождения в калькулятор, и он сразу покажет день недели. Вручную день недели можно вычислить по формулам вроде алгоритма Целлера, но это сложнее и легко ошибиться.' },
      { q: 'Когда день рождения выпадет на тот же день недели?', a: 'В невисокосные годы день недели сдвигается на один день вперёд, в високосные — на два. Совпадение происходит через 5, 6 или 11 лет, и калькулятор показывает конкретные годы.' },
      { q: 'Влияет ли день недели рождения на характер?', a: 'Научных подтверждений нет: день недели рождения — это просто календарный факт. Народные приметы и гороскопы развлекательны, но не имеют доказанной силы, поэтому воспринимайте их как интересную традицию.' },
    ],
  },
  'raschet-tkani-na-shtory': {
    formula: 'Ширина в сборке = карниз × коэффициент + боковые подгибы; полотен = ширина / ширина ткани; метраж = полотна × (высота + подгибы); поперёк = ширина в сборке, если ширина ткани ≥ высоты',
    article: [
      'Расчёт ткани на шторы определяет, сколько метров нужно купить, чтобы получить красивую складку без дефицита и лишних остатков. Он зависит от ширины карниза, высоты штор, ширины рулона ткани, коэффициента сборки и подгибов — их нужно добавить к основной длине.',
      'Коэффициент сборки показывает, во сколько раз ткань шире карниза. При ×1,5 складка получается скромной, при ×2 — классической, при ×2,5–3 — пышной. Для тюля обычно берут ×2,5–3, а для плотных штор ×1,8–2. К ширине добавляют боковые подгибы, а к высоте — подгиб снизу и под ленту сверху.',
      'Пример: карниз 300 см, высота 250 см, сборка ×2, ткань шириной 140 см. Ширина штор в сборке с подгибами — 606 см, нужно пять полотен. Длина одного полотна 265 см, значит, всего потребуется 13,25 м. Если взять ткань шириной 280–300 см, её можно раскроить поперёк, и тогда понадобится ровно длина ширины штор без швов.',
      'Для рисунка с раппортом длину каждого полотна округляют вверх до кратного шагу рисунка — иначе узор на стыках не совпадёт. Перед раскроем ткань стирают или отпаривают, чтобы учесть усадку, а к метражу добавляют 5–10 %. Столбчатая диаграмма сравнивает метраж при разных коэффициентах сборки и помогает выбрать вариант по бюджету.',
    ],
    faq: [
      { q: 'Какой коэффициент сборки выбрать для штор?', a: 'Для лёгкого тюля и воздушных тканей — ×2,5–3, для плотных штор — ×1,8–2, для минимализма — ×1,5. Чем тоньше ткань, тем пышнее можно собирать и тем больше потребуется метров.' },
      { q: 'Зачем нужен раппорт?', a: 'Раппорт — расстояние, через которое повторяется рисунок. Чтобы узор на полотнах совпал, длину каждого полотна округляют вверх до целого числа раппортов, поэтому расход ткани с рисунком больше.' },
      { q: 'Что значит раскрой поперёк?', a: 'Если ширина рулона не меньше высоты штор, ткань можно использовать повёрнутой на 90°. Тогда ширина штор набирается длиной ткани, шов не нужен, а метраж равен ширине штор. Так обычно кроят тюль.' },
    ],
  },
};

const EXTRA: Record<string, string> = {
  'tip-figury': 'Результат можно сохранить через кнопку «Поделиться» и вернуться к нему позже, пересчитав после изменения обхватов. Для подбора одежды ориентируйтесь не только на тип фигуры, но и на личные предпочтения, комфорт и цвет.',
  'kalkulyator-mifflina-san-zheora': 'Сохраните ссылку «Поделиться», чтобы пересчитывать норму при изменении веса или активности без повторного ввода данных. Все вычисления выполняются в браузере и нигде не сохраняются.',
  'kalkulyator-harrisa-benedikta': 'Сравнивайте результаты двух формул и берите среднее значение как рабочую оценку, а затем корректируйте по динамике веса. Данные нигде не сохраняются и обрабатываются в вашем браузере.',
  'kalkulyator-zhima-lezha': 'Ведите дневник тренировок: записывайте вес, повторения и самочувствие, а калькулятор используйте раз в несколько недель для оценки прогресса. Рост максимума на 2–5 % за мезоцикл — хороший результат.',
  'data-rimskimi-ciframi': 'Результат можно скопировать кнопкой под калькулятором и вставить в макет или сообщение мастеру. Для нескольких дат, например дня рождения и свадьбы, меняйте поле даты — запись обновляется мгновенно.',
  'perevodchik-azbuki-morze': 'Результат можно скопировать кнопкой под калькулятором. Для тренировки на слух произносите точку как «ти», а тире как «та»: так сигналы проще запоминать и воспроизводить в нужном ритме.',
  'generator-chpu-ssylok': 'Результат копируется кнопкой под калькулятором. Для интернет-магазинов и блогов заранее продумайте структуру адресов: разделы, категории и страницы, чтобы ссылки оставались логичными при росте сайта.',
  'shifr-cezarya': 'Результат копируется кнопкой под калькулятором. Для игры с друзьями договоритесь о сдвиге заранее и присылайте шифртекст: получатель расшифрует его тем же калькулятором или таблицей подбора.',
  'kalkulyator-sou': 'Для сравнения периодов сохраните ссылки «Поделиться» для каждой четверти: значения оценок запишутся в адрес страницы. Так проще показать динамику на педсовете без отдельной таблицы.',
  'kalkulyator-attestata': 'Для планирования заносите ожидаемые оценки на следующий год и смотрите, как изменится балл. Это помогает увидеть, по каким предметам усилия принесут наибольший эффект для итогового результата.',
  'kalkulyator-mikrozajma': 'Заранее запланируйте возврат: учитывайте даты поступления дохода и не оформляйте несколько займов одновременно. Если не получается вернуть деньги вовремя, обращайтесь к кредитору до наступления просрочки.',
  'den-nedeli-rozhdeniya': 'Чтобы узнать день недели для другой даты, например свадьбы или рождения ребёнка, просто измените поле даты: все показатели обновятся сразу, а ссылка «Поделиться» сохранит выбранную дату.',
  'raschet-tkani-na-shtory': 'Всегда измеряйте высоту от карниза или от крючков, а не от стены, и учитывайте, будут ли шторы касаться пола. Для классических штор оставляют зазор 1–2 см, для длинных на пол — запас 2–3 см.',
};

export const MORE13_ALL: Calc[] = ALL13.map(finishWith(TEXT, EXTRA));
