import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const FALLBACK: Record<string, { name: string; rate: number }> = {
  RUB: { name: 'Российский рубль', rate: 1 },
  USD: { name: 'Доллар США', rate: 82.2 },
  EUR: { name: 'Евро', rate: 95 },
  CNY: { name: 'Китайский юань', rate: 11.4 },
  GBP: { name: 'Фунт стерлингов', rate: 108 },
  JPY: { name: 'Японская иена', rate: 0.54 },
  KZT: { name: 'Казахстанский тенге', rate: 0.16 },
  BYN: { name: 'Белорусский рубль', rate: 27 },
  TRY: { name: 'Турецкая лира', rate: 2.0 },
  AED: { name: 'Дирхам ОАЭ', rate: 22.4 },
  CHF: { name: 'Швейцарский франк', rate: 102 },
};

type Rates = Record<string, { name: string; rate: number }>;
type Parsed = { date: string; rates: Rates };

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0, must-revalidate' };

// Официальный XML ЦБ: атрибут Date — дата, НА КОТОРУЮ установлены курсы (ЦБ публикует их заранее, на следующий рабочий день).
async function fromXml(): Promise<Parsed> {
  const res = await fetch('https://www.cbr.ru/scripts/XML_daily.asp', { cache: 'no-store' });
  if (!res.ok) throw new Error('xml status');
  const text = new TextDecoder('windows-1251').decode(await res.arrayBuffer());
  const m = text.match(/<ValCurs[^>]*Date="(\d{2})\.(\d{2})\.(\d{4})"/);
  if (!m) throw new Error('no date');
  const rates: Rates = { RUB: FALLBACK.RUB };
  for (const b of text.matchAll(/<Valute[\s\S]*?<\/Valute>/g)) {
    const x = b[0];
    const code = x.match(/<CharCode>([A-Z]{3})</)?.[1];
    const nom = Number(x.match(/<Nominal>(\d+)</)?.[1]);
    const val = Number((x.match(/<Value>([\d,]+)</)?.[1] ?? '').replace(',', '.'));
    const name = x.match(/<Name>([^<]+)</)?.[1] ?? code ?? '';
    if (code && nom > 0 && val > 0) rates[code] = { name: FALLBACK[code]?.name ?? name, rate: val / nom };
  }
  if (Object.keys(rates).length < 5) throw new Error('few rates');
  return { date: `${m[3]}-${m[2]}-${m[1]}`, rates };
}

async function fromJson(): Promise<Parsed> {
  const res = await fetch('https://www.cbr-xml-daily.ru/daily_json.js', { cache: 'no-store' });
  if (!res.ok) throw new Error('json status');
  const j = (await res.json()) as { Date: string; Valute: Record<string, { CharCode: string; Name: string; Nominal: number; Value: number }> };
  const rates: Rates = { RUB: FALLBACK.RUB };
  for (const v of Object.values(j.Valute)) rates[v.CharCode] = { name: v.Name, rate: v.Value / v.Nominal };
  return { date: j.Date.slice(0, 10), rates };
}

export async function GET() {
  const updated = new Date().toISOString();
  for (const [source, fn] of [['cbr', fromXml], ['cbr-json', fromJson]] as const) {
    try {
      const r = await fn();
      return NextResponse.json({ source, date: r.date, updated, rates: r.rates }, { headers: NO_STORE });
    } catch {
      /* пробуем следующий источник */
    }
  }
  return NextResponse.json({ source: 'fallback', date: null, updated, rates: FALLBACK }, { headers: NO_STORE });
}
