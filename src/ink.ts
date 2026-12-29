import { G } from './glyphs';
export type Stroke = { pts: number[][]; pause: number; size: number };
const width = (w: string) => [...w].reduce((n, c) => n + (G[c]?.[0] ?? 300), 0);

/** Lays a page out on the parchment as an ordered list of pen strokes. */
export function layout(text: string): Stroke[] {
  for (let size = 66; ; size -= 2) {
    const k = size / 1000, lh = size * .86, out: Stroke[] = [];
    let x = 95, y = 135, pause = .5;
    text.split('\n').forEach(par => {
      if (!par) { y += lh * .45; pause = .9; return; }
      for (const word of par.split(' ')) {
        if (x > 95 && x + width(word) * k > 710) { x = 95; y += lh; pause = .45; }
        for (const c of word) {
          const [adv, d] = G[c] ?? [300, ''];
          for (const part of d.split('M').filter(p => p.trim())) {
            const n = part.match(/-?[\d.]+/g)!.map(Number), pts: number[][] = [];
            for (let i = 0; i < n.length; i += 2) pts.push([x + n[i] * k, y - n[i + 1] * k]);
            out.push({ pts, pause, size }); pause = 0;
          }
          x += adv * k;
        }
        x += 300 * k; pause = /[.?!]$/.test(word) ? .5 : /,$/.test(word) ? .3 : .13;
      }
      x = 95; y += lh; pause = .6;
    });
    if (y < 1090 || size <= 34) return out;
  }
}
