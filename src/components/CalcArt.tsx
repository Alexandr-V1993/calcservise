import { Icon } from './Icon';
import { artSpec, type ArtShape } from '@/lib/art';

function Shape({ s }: { s: ArtShape }) {
  const fill = '#fff';
  switch (s.t) {
    case 'c': return <circle cx={s.x} cy={s.y} r={s.r} fill={fill} fillOpacity={s.o} />;
    case 'ring': return <circle cx={s.x} cy={s.y} r={s.r} fill="none" stroke={fill} strokeWidth={s.w} strokeOpacity={s.o} />;
    case 'line': return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={fill} strokeWidth={s.w} strokeOpacity={s.o} strokeLinecap="round" />;
    case 'path': return <path d={s.d} fill="none" stroke={fill} strokeWidth={s.w} strokeOpacity={s.o} strokeLinecap="round" />;
    case 'poly': return <polygon points={s.pts} fill={fill} fillOpacity={s.o} />;
    case 'rect': return <rect x={s.x} y={s.y} width={s.s} height={s.s} rx={2} fill={fill} fillOpacity={s.o} transform={`rotate(${s.rot} ${s.x + s.s / 2} ${s.y + s.s / 2})`} />;
  }
}

/** Картинка калькулятора: уникальный градиент и узор из slug + значок темы поверх. */
export function CalcArt({ slug, icon, className = 'h-10 w-10 sm:h-11 sm:w-11', iconClass = 'h-5 w-5', rounded = 'rounded-xl' }: { slug: string; icon: string; className?: string; iconClass?: string; rounded?: string }) {
  const a = artSpec(slug);
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden ${rounded} text-white shadow-sm ${className}`} style={{ background: `linear-gradient(${a.angle}deg, ${a.c1}, ${a.c2})` }}>
      <svg viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {a.shapes.map((s, i) => <Shape key={i} s={s} />)}
      </svg>
      <Icon name={icon} className={`relative drop-shadow ${iconClass}`} />
    </span>
  );
}
