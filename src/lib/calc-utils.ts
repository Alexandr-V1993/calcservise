export type ScheduleRow = {
  n: number;
  payment: number;
  principal: number;
  interest: number;
  extra: number;
  balance: number;
};

export type Schedule = {
  rows: ScheduleRow[];
  totalInterest: number;
  totalPaid: number;
  firstPayment: number;
  lastPayment: number;
  months: number;
};

export function buildSchedule(
  P: number,
  annualRate: number,
  n: number,
  type: 'annuity' | 'diff',
  extra = 0,
): Schedule {
  const r = annualRate / 100 / 12;
  const rows: ScheduleRow[] = [];
  let bal = P;
  const ann = r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n));
  const diffPrincipal = P / n;
  let totalInterest = 0;
  let totalPaid = 0;
  let k = 0;
  while (bal > 0.005 && k < n + 600) {
    k++;
    const interest = bal * r;
    let principal: number;
    if (type === 'annuity') principal = Math.min(ann - interest, bal);
    else principal = Math.min(diffPrincipal, bal);
    if (principal < 0) principal = 0;
    let ex = Math.min(extra, bal - principal);
    if (ex < 0) ex = 0;
    const payment = principal + interest;
    bal = Math.max(0, bal - principal - ex);
    totalInterest += interest;
    totalPaid += payment + ex;
    rows.push({ n: k, payment, principal, interest, extra: ex, balance: bal });
    if (k >= n && ex === 0) break;
  }
  return {
    rows,
    totalInterest,
    totalPaid,
    firstPayment: rows[0]?.payment ?? 0,
    lastPayment: rows[rows.length - 1]?.payment ?? 0,
    months: rows.length,
  };
}

export const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};

/* ---------- Безопасный парсер выражений ---------- */
// Аргументы функций разделяются ';', десятичный разделитель — ',' или '.'
type Tok = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

function tokenize(src: string): Tok[] {
  const s = src.replace(/\s+/g, '').replace(/×|·/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.,]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.,]/.test(s[j])) j++;
      const v = parseFloat(s.slice(i, j).replace(',', '.'));
      if (isNaN(v)) throw new Error('Некорректное число');
      out.push({ t: 'num', v });
      i = j;
    } else if (/[a-zA-Zа-яА-Я_]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Zа-яА-Я_0-9]/.test(s[j])) j++;
      out.push({ t: 'id', v: s.slice(i, j).toLowerCase() });
      i = j;
    } else if ('+-*/^()%;!'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
    } else throw new Error(`Недопустимый символ «${c}»`);
  }
  return out;
}

const factorial = (x: number): number => {
  if (x < 0 || !Number.isInteger(x)) throw new Error('Факториал определён для целых n ≥ 0');
  if (x > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= x; i++) r *= i;
  return r;
};

export function evalExpr(src: string, deg = false): number {
  const toks = tokenize(src);
  if (!toks.length) throw new Error('Введите выражение');
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.t === 'op' && (peek() as { v: string }).v === v;
  const ang = (x: number) => (deg ? (x * Math.PI) / 180 : x);
  const back = (x: number) => (deg ? (x * 180) / Math.PI : x);
  const consts: Record<string, number> = { pi: Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2 };
  const fns: Record<string, (...a: number[]) => number> = {
    sin: (x) => Math.sin(ang(x)),
    cos: (x) => Math.cos(ang(x)),
    tan: (x) => Math.tan(ang(x)),
    tg: (x) => Math.tan(ang(x)),
    asin: (x) => back(Math.asin(x)),
    acos: (x) => back(Math.acos(x)),
    atan: (x) => back(Math.atan(x)),
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    ln: Math.log,
    log: Math.log10,
    lg: Math.log10,
    log2: Math.log2,
    exp: Math.exp,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    sign: Math.sign,
    fact: factorial,
    min: Math.min,
    max: Math.max,
    pow: Math.pow,
    root: (x, n) => Math.pow(x, 1 / n),
    mod: (a, b) => a % b,
  };

  function expr(): number {
    let v = term();
    while (isOp('+') || isOp('-')) {
      const o = (toks[p++] as { v: string }).v;
      const r = term();
      v = o === '+' ? v + r : v - r;
    }
    return v;
  }
  function term(): number {
    let v = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const o = (toks[p++] as { v: string }).v;
        const r = unary();
        v = o === '*' ? v * r : v / r;
      } else if (peek() && (peek().t === 'num' || peek().t === 'id' || isOp('('))) {
        v = v * power(); // неявное умножение: 2(3+4), 2pi
      } else break;
    }
    return v;
  }
  function unary(): number {
    if (isOp('-')) {
      p++;
      return -unary();
    }
    if (isOp('+')) {
      p++;
      return unary();
    }
    return power();
  }
  function power(): number {
    const base = postfix();
    if (isOp('^')) {
      p++;
      return Math.pow(base, unary());
    }
    return base;
  }
  function postfix(): number {
    let v = atom();
    for (;;) {
      if (isOp('!')) {
        p++;
        v = factorial(v);
      } else if (isOp('%')) {
        p++;
        v = v / 100;
      } else break;
    }
    return v;
  }
  function atom(): number {
    const t = toks[p++];
    if (!t) throw new Error('Неожиданный конец выражения');
    if (t.t === 'num') return t.v;
    if (t.t === 'id') {
      if (t.v in consts && !isOp('(')) return consts[t.v];
      const f = fns[t.v];
      if (!f) throw new Error(`Неизвестная функция «${t.v}»`);
      if (!isOp('(')) {
        return f(unary());
      }
      p++;
      const args: number[] = [];
      if (!isOp(')')) {
        args.push(expr());
        while (isOp(';')) {
          p++;
          args.push(expr());
        }
      }
      if (!isOp(')')) throw new Error('Не закрыта скобка');
      p++;
      return f(...args);
    }
    if (t.v === '(') {
      const v = expr();
      if (!isOp(')')) throw new Error('Не закрыта скобка');
      p++;
      return v;
    }
    throw new Error(`Неожиданный символ «${t.v}»`);
  }

  const res = expr();
  if (p < toks.length) throw new Error('Лишние символы в выражении');
  return res;
}
