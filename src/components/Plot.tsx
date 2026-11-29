'use client';

import type { Plot as PlotT } from '@/lib/types';

const COLORS = ['#10b981', '#f59e0b', '#0ea5e9', '#ec4899'];

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
function ticks(min: number, max: number, n = 6) {
  const step = niceStep((max - min) / n);
  const out: number[] = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(10));
  return out;
}
const tf = (v: number) => String(+v.toPrecision(6)).replace('.', ',');

export function Plot({ plot }: { plot: PlotT }) {
  const W = 640, H = 340, ml = 54, mr = 18, mt = 16, mb = 42;
  const bar = plot.kind === 'bar';
  const pts = plot.series.flatMap((s) => s.points).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const marks = (plot.marks ?? []).filter((m) => Number.isFinite(m.x) && Number.isFinite(m.y));
  if (!pts.length) return null;
  const xs = [...pts.map((p) => p[0]), ...marks.map((m) => m.x)];
  const ys = [...pts.map((p) => p[1]), ...marks.map((m) => m.y)];
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (bar) { y0 = Math.min(0, y0); x0 -= 0.7; x1 += 0.7; }
  if (x1 - x0 < 1e-9) { x0 -= 1; x1 += 1; }
  if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
  const px = (x1 - x0) * 0.04, py = (y1 - y0) * 0.08;
  if (!bar) { x0 -= px; x1 += px; y0 -= py; y1 += py; } else y1 += py;
  const iw = W - ml - mr, ih = H - mt - mb;
  if (plot.equal) {
    const k = Math.max((x1 - x0) / iw, (y1 - y0) / ih);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    x0 = cx - (k * iw) / 2; x1 = cx + (k * iw) / 2; y0 = cy - (k * ih) / 2; y1 = cy + (k * ih) / 2;
  }
  const X = (x: number) => ml + ((x - x0) / (x1 - x0)) * iw;
  const Y = (y: number) => mt + ih - ((y - y0) / (y1 - y0)) * ih;
  const tx = bar && plot.xLabels ? plot.series[0].points.map((p) => p[0]) : ticks(x0, x1, 7);
  const ty = ticks(y0, y1, 6);
  const path = (p: [number, number][]) => {
    let d = '', pen = false;
    for (const [x, y] of p) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const bw = bar && plot.series[0].points.length > 1 ? Math.max(2, (iw / (x1 - x0)) * 0.7) : 24;
  return (
    <div>
      {plot.title && <h3 className="mb-2 font-semibold">{plot.title}</h3>}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-stone-500 dark:text-stone-400" role="img" aria-label={plot.title ?? 'График'}>
        {ty.map((v) => (
          <g key={`y${v}`}>
            <line x1={ml} x2={W - mr} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.55 : 0.13} />
            <text x={ml - 6} y={Y(v) + 3.5} textAnchor="end" fontSize="14" fill="currentColor">{tf(v)}</text>
          </g>
        ))}
        {tx.map((v, i) => (
          <g key={`x${i}`}>
            {!bar && <line x1={X(v)} x2={X(v)} y1={mt} y2={H - mb} stroke="currentColor" strokeOpacity={v === 0 ? 0.55 : 0.13} />}
            <text x={X(v)} y={H - mb + 15} textAnchor="middle" fontSize="14" fill="currentColor">
              {bar && plot.xLabels ? (plot.xLabels[i] ?? '').slice(0, 10) : tf(v)}
            </text>
          </g>
        ))}
        {bar
          ? plot.series[0].points.map(([x, y], i) => (
              <rect key={i} x={X(x) - bw / 2} y={Math.min(Y(y), Y(0))} width={bw} height={Math.abs(Y(0) - Y(y))} rx="2" fill={COLORS[0]} fillOpacity="0.85" />
            ))
          : plot.series.map((s, i) =>
              s.style === 'dots' ? (
                s.points.map(([x, y], j) => <circle key={`${i}-${j}`} cx={X(x)} cy={Y(y)} r="4" fill={COLORS[i % 4]} />)
              ) : (
                <path key={i} d={path(s.points)} fill="none" stroke={COLORS[i % 4]} strokeWidth="2.2" strokeLinejoin="round" />
              ),
            )}
        {marks.map((m, i) => (
          <g key={`m${i}`}>
            <circle cx={X(m.x)} cy={Y(m.y)} r="5" fill="#ef4444" stroke="#fff" strokeWidth="1.2" />
            <text x={X(m.x)} y={Y(m.y) - 9} textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor" style={{ paintOrder: 'stroke' }} stroke="var(--plot-halo, transparent)" strokeWidth="0">{m.label}</text>
          </g>
        ))}
        {plot.xLabel && <text x={W - mr} y={H - 4} textAnchor="end" fontSize="14" fill="currentColor">{plot.xLabel}</text>}
        {plot.yLabel && <text x={ml + 4} y={mt + 8} fontSize="14" fill="currentColor">{plot.yLabel}</text>}
      </svg>
      {plot.series.length > 1 && !bar && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {plot.series.map((s, i) => (
            <li key={s.name} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % 4] }} />
              <span className="text-stone-600 dark:text-stone-300">{s.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
