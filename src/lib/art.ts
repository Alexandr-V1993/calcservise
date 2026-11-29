/**
 * Уникальная «картинка» калькулятора: градиент и узор строятся из slug,
 * поэтому у каждого калькулятора свой рисунок, и они никогда не повторяются.
 */
export type ArtShape =
  | { t: 'c'; x: number; y: number; r: number; o: number }
  | { t: 'ring'; x: number; y: number; r: number; w: number; o: number }
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; w: number; o: number }
  | { t: 'path'; d: string; w: number; o: number }
  | { t: 'poly'; pts: string; o: number }
  | { t: 'rect'; x: number; y: number; s: number; rot: number; o: number };

export type ArtSpec = { angle: number; c1: string; c2: string; kind: number; shapes: ArtShape[] };

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}
function mulberry32(a: number): () => number {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (x: number) => Math.round(x * 10) / 10;

export function artSpec(slug: string): ArtSpec {
  const r = mulberry32(xmur3(slug)());
  const rnd = (a: number, b: number) => f1(a + r() * (b - a));
  const h1 = Math.floor(r() * 360), h2 = (h1 + 35 + Math.floor(r() * 130)) % 360;
  const kind = Math.floor(r() * 7), angle = Math.floor(r() * 360);
  const shapes: ArtShape[] = [];
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    if (kind === 0) shapes.push({ t: 'c', x: rnd(0, 64), y: rnd(0, 64), r: rnd(6, 24), o: rnd(0.1, 0.32) });
    else if (kind === 1) shapes.push({ t: 'ring', x: rnd(8, 56), y: rnd(8, 56), r: rnd(8, 26), w: rnd(1.5, 4), o: rnd(0.2, 0.45) });
    else if (kind === 2) { const x = rnd(-10, 70); shapes.push({ t: 'line', x1: x, y1: -4, x2: x + rnd(-30, 30), y2: 68, w: rnd(2, 6), o: rnd(0.14, 0.32) }); }
    else if (kind === 3) { const s = rnd(8, 13), ox = rnd(0, s), oy = rnd(0, s), x = ox + (i % 3) * s * 2, y = oy + Math.floor(i / 3) * s * 2; for (let a = 0; a < 6; a++) shapes.push({ t: 'c', x: f1(x + a * s), y: f1(y), r: rnd(1.2, 2.6), o: rnd(0.25, 0.5) }); }
    else if (kind === 4) { const y = rnd(6, 58), a = rnd(3, 9), p = rnd(10, 22); shapes.push({ t: 'path', d: `M-4 ${y} q${f1(p / 2)} ${-a} ${p} 0 t${p} 0 t${p} 0 t${p} 0 t${p} 0 t${p} 0`, w: rnd(1.6, 3.4), o: rnd(0.25, 0.5) }); }
    else if (kind === 5) { const pts = Array.from({ length: 3 }, () => `${rnd(0, 64)},${rnd(0, 64)}`).join(' '); shapes.push({ t: 'poly', pts, o: rnd(0.12, 0.3) }); }
    else shapes.push({ t: 'rect', x: rnd(4, 44), y: rnd(4, 44), s: rnd(10, 26), rot: Math.floor(r() * 90), o: rnd(0.12, 0.3) });
  }
  // общий акцент, чтобы узоры одного типа тоже отличались
  shapes.push({ t: 'c', x: rnd(8, 56), y: rnd(8, 56), r: rnd(3, 9), o: rnd(0.2, 0.4) });
  return { angle, c1: `hsl(${h1} 78% 54%)`, c2: `hsl(${h2} 72% 40%)`, kind, shapes };
}
