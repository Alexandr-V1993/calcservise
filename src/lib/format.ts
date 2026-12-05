export const num = (s?: string): number => {
  if (s == null) return NaN;
  const t = s.replace(/[\s ]/g, '').replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
  return parseFloat(t);
};

export const fmt = (x: number, d = 2): string =>
  Number.isFinite(x) ? x.toLocaleString('ru-RU', { maximumFractionDigits: d }) : '—';

export const money = (x: number, cur = '₽'): string =>
  Number.isFinite(x)
    ? x.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + cur
    : '—';

export const pct = (x: number, d = 2): string => fmt(x, d) + ' %';

export function plural(n: number, f: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return f[2];
  if (b > 1 && b < 5) return f[1];
  if (b === 1) return f[0];
  return f[2];
}

export const withUnit = (n: number, f: [string, string, string]): string =>
  `${fmt(n, 0)} ${plural(Math.round(n), f)}`;

export function fmtSig(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a < 1e-6 || a >= 1e15) return x.toExponential(6).replace('.', ',');
  const r = Number(x.toPrecision(10));
  return r.toLocaleString('ru-RU', { maximumFractionDigits: 12 });
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function resolveDefault(d: string): string {
  if (d === 'today') return todayISO();
  const m = /^today([+-]\d+)$/.exec(d);
  if (m) { const x = new Date(); x.setDate(x.getDate() + parseInt(m[1], 10)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
  if (d === 'newyear') return `${new Date().getFullYear() + 1}-01-01`;
  // ближайшее вхождение даты «MM-DD» (сегодня включительно) и ближайший день недели (0 — воскресенье … 6 — суббота)
  const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const nx = /^next:(\d{2})-(\d{2})$/.exec(d);
  if (nx) {
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let t = new Date(now.getFullYear(), +nx[1] - 1, +nx[2]);
    if (t < today) t = new Date(now.getFullYear() + 1, +nx[1] - 1, +nx[2]);
    return iso(t);
  }
  const dw = /^nextdow:(\d)$/.exec(d);
  if (dw) { const x = new Date(); x.setDate(x.getDate() + ((+dw[1] - x.getDay() + 7) % 7)); return iso(x); }
  // n-й день недели месяца: nth:MM:DOW:N (N = 1…4, 9 — последний), ближайший российский праздник: nexthol
  const nt = /^nth:(\d{2}):(\d):(\d)$/.exec(d);
  if (nt) {
    const mo = +nt[1] - 1, wd = +nt[2], k = +nt[3];
    const at = (y: number) => { if (k === 9) { const last = new Date(y, mo + 1, 0); return new Date(y, mo, last.getDate() - ((last.getDay() - wd + 7) % 7)); } const f = new Date(y, mo, 1); return new Date(y, mo, 1 + ((wd - f.getDay() + 7) % 7) + (k - 1) * 7); };
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let x = at(now.getFullYear());
    if (x < today) x = at(now.getFullYear() + 1);
    return iso(x);
  }
  if (d === 'nexthol') {
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), c: Date[] = [];
    for (const y of [now.getFullYear(), now.getFullYear() + 1]) for (const md of ['01-01', '01-07', '02-23', '03-08', '05-01', '05-09', '06-12', '11-04']) c.push(new Date(y, +md.slice(0, 2) - 1, +md.slice(3)));
    return iso(c.filter((x) => x >= today).sort((a, b) => a.getTime() - b.getTime())[0]);
  }
  return d;
}

export function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return isNaN(d.getTime()) ? null : d;
}

export const fmtDate = (d: Date, opts?: Intl.DateTimeFormatOptions): string =>
  d.toLocaleDateString('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric', ...opts });

export const weekday = (d: Date): string =>
  d.toLocaleDateString('ru-RU', { timeZone: 'UTC', weekday: 'long' });
