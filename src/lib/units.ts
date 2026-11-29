export type UnitDef = { id: string; label: string; k: number };
export type UnitGroup = { id: string; title: string; units: UnitDef[]; special?: 'temperature' };

// k — сколько базовых единиц в одной данной единице
export const UNIT_GROUPS: UnitGroup[] = [
  {
    id: 'length',
    title: 'Длина',
    units: [
      { id: 'mm', label: 'миллиметр (мм)', k: 0.001 },
      { id: 'cm', label: 'сантиметр (см)', k: 0.01 },
      { id: 'm', label: 'метр (м)', k: 1 },
      { id: 'km', label: 'километр (км)', k: 1000 },
      { id: 'in', label: 'дюйм (in)', k: 0.0254 },
      { id: 'ft', label: 'фут (ft)', k: 0.3048 },
      { id: 'yd', label: 'ярд (yd)', k: 0.9144 },
      { id: 'mi', label: 'миля (mi)', k: 1609.344 },
      { id: 'nmi', label: 'морская миля', k: 1852 },
      { id: 'verst', label: 'верста', k: 1066.8 },
      { id: 'sazhen', label: 'сажень', k: 2.1336 },
      { id: 'arshin', label: 'аршин', k: 0.7112 },
      { id: 'vershok', label: 'вершок', k: 0.04445 },
    ],
  },
  {
    id: 'mass',
    title: 'Масса',
    units: [
      { id: 'mg', label: 'миллиграмм (мг)', k: 0.000001 },
      { id: 'g', label: 'грамм (г)', k: 0.001 },
      { id: 'kg', label: 'килограмм (кг)', k: 1 },
      { id: 't', label: 'тонна (т)', k: 1000 },
      { id: 'ct', label: 'карат', k: 0.0002 },
      { id: 'oz', label: 'унция (oz)', k: 0.028349523125 },
      { id: 'lb', label: 'фунт (lb)', k: 0.45359237 },
      { id: 'st', label: 'стоун', k: 6.35029318 },
      { id: 'pood', label: 'пуд', k: 16.3804964 },
    ],
  },
  {
    id: 'area',
    title: 'Площадь',
    units: [
      { id: 'mm2', label: 'кв. миллиметр', k: 1e-6 },
      { id: 'cm2', label: 'кв. сантиметр', k: 1e-4 },
      { id: 'm2', label: 'кв. метр', k: 1 },
      { id: 'a', label: 'сотка (ар)', k: 100 },
      { id: 'ha', label: 'гектар (га)', k: 10000 },
      { id: 'km2', label: 'кв. километр', k: 1e6 },
      { id: 'ft2', label: 'кв. фут', k: 0.09290304 },
      { id: 'ac', label: 'акр', k: 4046.8564224 },
    ],
  },
  {
    id: 'volume',
    title: 'Объём',
    units: [
      { id: 'ml', label: 'миллилитр (мл)', k: 0.001 },
      { id: 'l', label: 'литр (л)', k: 1 },
      { id: 'm3', label: 'куб. метр', k: 1000 },
      { id: 'tsp', label: 'чайная ложка (5 мл)', k: 0.005 },
      { id: 'tbsp', label: 'столовая ложка (15 мл)', k: 0.015 },
      { id: 'cup', label: 'стакан (250 мл)', k: 0.25 },
      { id: 'gal', label: 'галлон США', k: 3.785411784 },
      { id: 'pt', label: 'пинта США', k: 0.473176473 },
      { id: 'bbl', label: 'баррель нефти', k: 158.987294928 },
    ],
  },
  {
    id: 'speed',
    title: 'Скорость',
    units: [
      { id: 'ms', label: 'м/с', k: 1 },
      { id: 'kmh', label: 'км/ч', k: 1 / 3.6 },
      { id: 'mph', label: 'миль/ч', k: 0.44704 },
      { id: 'kn', label: 'узел', k: 1852 / 3600 },
      { id: 'mach', label: 'Мах (у земли)', k: 340.29 },
    ],
  },
  {
    id: 'time',
    title: 'Время',
    units: [
      { id: 'ms', label: 'миллисекунда', k: 0.001 },
      { id: 's', label: 'секунда', k: 1 },
      { id: 'min', label: 'минута', k: 60 },
      { id: 'h', label: 'час', k: 3600 },
      { id: 'd', label: 'сутки', k: 86400 },
      { id: 'w', label: 'неделя', k: 604800 },
      { id: 'y', label: 'год (365 дн.)', k: 31536000 },
    ],
  },
  {
    id: 'pressure',
    title: 'Давление',
    units: [
      { id: 'pa', label: 'паскаль (Па)', k: 1 },
      { id: 'kpa', label: 'килопаскаль (кПа)', k: 1000 },
      { id: 'mpa', label: 'мегапаскаль (МПа)', k: 1e6 },
      { id: 'bar', label: 'бар', k: 1e5 },
      { id: 'atm', label: 'атмосфера (атм)', k: 101325 },
      { id: 'mmhg', label: 'мм рт. ст.', k: 133.322387415 },
      { id: 'psi', label: 'psi', k: 6894.757293168 },
    ],
  },
  {
    id: 'energy',
    title: 'Энергия',
    units: [
      { id: 'j', label: 'джоуль (Дж)', k: 1 },
      { id: 'kj', label: 'килоджоуль (кДж)', k: 1000 },
      { id: 'cal', label: 'калория (кал)', k: 4.1868 },
      { id: 'kcal', label: 'килокалория (ккал)', k: 4186.8 },
      { id: 'wh', label: 'ватт-час', k: 3600 },
      { id: 'kwh', label: 'киловатт-час', k: 3.6e6 },
    ],
  },
  {
    id: 'data',
    title: 'Данные',
    units: [
      { id: 'bit', label: 'бит', k: 0.125 },
      { id: 'b', label: 'байт', k: 1 },
      { id: 'kb', label: 'килобайт (КБ)', k: 1024 },
      { id: 'mb', label: 'мегабайт (МБ)', k: 1024 ** 2 },
      { id: 'gb', label: 'гигабайт (ГБ)', k: 1024 ** 3 },
      { id: 'tb', label: 'терабайт (ТБ)', k: 1024 ** 4 },
    ],
  },
  {
    id: 'temp',
    title: 'Температура',
    special: 'temperature',
    units: [
      { id: 'c', label: '°C — Цельсий', k: 1 },
      { id: 'f', label: '°F — Фаренгейт', k: 1 },
      { id: 'k', label: 'K — Кельвин', k: 1 },
    ],
  },
];

export function convertTemp(v: number, from: string, to: string): number {
  let c = v;
  if (from === 'f') c = (v - 32) * (5 / 9);
  else if (from === 'k') c = v - 273.15;
  if (to === 'f') return c * (9 / 5) + 32;
  if (to === 'k') return c + 273.15;
  return c;
}

export function convertUnit(group: UnitGroup, v: number, from: string, to: string): number {
  if (group.special === 'temperature') return convertTemp(v, from, to);
  const a = group.units.find((u) => u.id === from);
  const b = group.units.find((u) => u.id === to);
  if (!a || !b) return NaN;
  return (v * a.k) / b.k;
}
