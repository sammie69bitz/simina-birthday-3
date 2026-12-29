import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Birthday from './Birthday';

// Capricornus, simplified into a readable outline (x, y on a 90 x 60 chart; size = star brightness).
const S = [[8, 24, 1.5], [14, 32, 1.3], [34, 14, 1], [52, 20, 1.1], [70, 30, 1.5], [78, 36, 1.7], [66, 46, 1.1], [58, 52, 1], [44, 56, 1], [30, 50, 1.1]];
const LINES = [[0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 1], [1, 0]];
const d = (n: number) => ({ '--d': n } as CSSProperties);

function Stars() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, k = calm ? .15 : 1;
    let stars: number[][] = [], raf = 0, t0 = performance.now();
    const build = () => {
      const dpr = Math.min(devicePixelRatio, 2), w = innerWidth, h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(380, Math.round(w * h / 4200));
      stars = Array.from({ length: n }, () => { const b = Math.random() ** 3; // few bright, many faint
        return [Math.random() * w, Math.random() * h * .92, .35 + b * 1.25, .25 + b * .75, (3 + Math.random() * 12) * k, Math.random() * 6.3, .6 + Math.random() * 1.6]; });
    };
    build(); addEventListener('resize', build);
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, cv.width, cv.height);
      for (const [x, y, r, a, at, ph, sp] of stars) {
        const f = Math.min(1, Math.max(0, (t - at) / (3 * k)));
        if (!f) continue;
        const tw = calm ? 1 : .68 + .32 * Math.sin(t * sp + ph);
        g.fillStyle = `rgba(255,${244 + (ph % 1) * 10},${226 + (ph % 2) * 14},${a * tw * f})`;
        g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', build); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}

function Sky() {
  const k = matchMedia('(prefers-reduced-motion: reduce)').matches ? .15 : 1, [stage, setStage] = useState(0);
  useEffect(() => { const a = setTimeout(() => setStage(1), 47000 * k), b = setTimeout(() => setStage(2), 56000 * k); return () => { clearTimeout(a); clearTimeout(b); }; }, [k]);
  return (
    <div className="night fixed inset-0 z-40 overflow-hidden" style={{ '--k': matchMedia('(prefers-reduced-motion: reduce)').matches ? .15 : 1 } as CSSProperties}>
      <style>{`
        .night{background:#061F19;animation:dusk calc(16s*var(--k)) ease-in-out forwards}
        @keyframes dusk{to{background:#050c22}}
        .horizon{position:absolute;inset:0;background:linear-gradient(to top,#0a3a2e,transparent 48%);animation:hz calc(18s*var(--k)) ease-in-out forwards}
        @keyframes hz{to{opacity:.22}}
        .in{opacity:0;animation:ap calc(3s*var(--k)) ease forwards;animation-delay:calc(var(--d)*var(--k)*1s)}
        @keyframes ap{to{opacity:1}}
        .ln{stroke-dasharray:1;stroke-dashoffset:1;animation:dr calc(2.4s*var(--k)) cubic-bezier(.45,0,.3,1) forwards;animation-delay:calc(var(--d)*var(--k)*1s)}
        @keyframes dr{to{stroke-dashoffset:0}}
        .halo{animation:tw 3.4s ease-in-out infinite alternate}
        @keyframes tw{from{opacity:.12}to{opacity:.5}}
        .shoot{position:absolute;left:12%;top:11%;width:clamp(110px,16vw,190px);height:1px;opacity:0;background:linear-gradient(to left,#FFF8EA,transparent);transform-origin:right center;animation:sh calc(1.6s*var(--k)) ease-in forwards;animation-delay:calc(40s*var(--k))}
        @keyframes sh{0%{opacity:0;transform:translate(0,0) rotate(24deg)}12%{opacity:.9}100%{opacity:0;transform:translate(60vw,27vw) rotate(24deg)}}
        @media(prefers-reduced-motion:reduce){.halo{animation:none;opacity:.3}}
      `}</style>
      {stage < 2 && <><div className="horizon" /><Stars /></>}
      {stage < 2 && <>
      <svg viewBox="0 0 90 60" className="absolute left-1/2 w-[min(92vw,920px)] -translate-x-1/2" style={{ top: '16%' }} aria-hidden>
        <g stroke="#F2E8D5" strokeWidth=".16" strokeLinecap="round" fill="none" opacity=".7">
          {LINES.map(([a, b], i) => <line key={i} pathLength={1} className="ln" style={d(20 + i * 2)} x1={S[a][0]} y1={S[a][1]} x2={S[b][0]} y2={S[b][1]} />)}
        </g>
        {S.map(([x, y, r], i) => <g key={i} className="in" style={d(13 + i * .7)}>
          <circle className="halo" cx={x} cy={y} r={r * 1.9} fill="#FFF8EA" style={{ animationDelay: i * .37 + 's' }} />
          <circle cx={x} cy={y} r={r * .42} fill="#FFF8EA" />
        </g>)}
      </svg>
      <div className="absolute inset-x-0 flex flex-col items-center px-8 text-center" style={{ bottom: 'calc(11% + env(safe-area-inset-bottom, 0px))' }}>
        <p className="in font-display text-3xl font-light text-[#F2E8D5] sm:text-4xl" style={{ ...d(34), letterSpacing: '.4em', paddingLeft: '.4em' }}>31 · 12</p>
        <p className="in mt-4 font-body text-base italic text-[#F2E8D5]/80 sm:text-lg" style={{ ...d(37), letterSpacing: '.06em' }}>The day the world got a little brighter.</p>
      </div>
      <div className="shoot" /></>}
      {stage >= 1 && <Birthday />}
    </div>
  );
}

export default function Night() {
  const [on, setOn] = useState(false);
  useEffect(() => { const f = () => setOn(true); addEventListener('letter:finished', f); return () => removeEventListener('letter:finished', f); }, []);
  return on ? <Sky /> : null;
}
