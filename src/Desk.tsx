import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { layout } from './ink';
import { PAGES } from './pages';
import Night from './Night';

const REST = { x: 150, y: 1385, rotation: 0, scale: 1 };

function Props() {
  return <svg className="absolute inset-0 overflow-visible" width="800" height="1420" aria-hidden>
    <defs>
      <radialGradient id="glow"><stop stopColor="#ffd58a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd58a" stopOpacity="0" /></radialGradient>
      <linearGradient id="glass" x2="1"><stop stopColor="#82977A" stopOpacity=".7" /><stop offset=".3" stopColor="#123C2F" /><stop offset="1" stopColor="#061F19" /></linearGradient>
    </defs>
    <circle className="flame-glow" cx="735" cy="1150" r="330" fill="url(#glow)" />
    <ellipse cx="750" cy="1345" rx="75" ry="20" fill="#000" opacity=".45" />
    <path d="M700 1190q35 14 70 0v145q-35 16-70 0z" fill="#F2E8D5" /><ellipse cx="735" cy="1190" rx="35" ry="9" fill="#FFF8EA" />
    <path d="M735 1188v-18" stroke="#22190f" strokeWidth="3" />
    <path className="flame" d="M735 1112c22 30 20 62 0 62s-22-32 0-62z" fill="#ffd27a" />
    <ellipse cx="655" cy="1340" rx="80" ry="18" fill="#000" opacity=".45" />
    <path d="M590 1270q0-25 35-30v-22h50v22q35 5 35 30v60q0 14-18 14h-84q-18 0-18-14z" fill="url(#glass)" stroke="#82977A" />
    <ellipse cx="650" cy="1216" rx="28" ry="8" fill="#061F19" stroke="#C7A66A" strokeWidth="4" />
    <path d="M603 1270v55" stroke="#FFF8EA" strokeWidth="5" opacity=".35" strokeLinecap="round" />
    {[[330, 1225, -20], [420, 1260, 8], [370, 1310, -5]].map(([x, y, r]) => <g key={y} transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M0 0q70 45 170 50" stroke="#7d7442" strokeWidth="5" fill="none" />
      {Array.from({ length: 15 }, (_, i) => <ellipse key={i} rx="6" ry={24 + (i % 3) * 4} cy="-24" fill={i % 2 ? '#d8c9a3' : '#c5b48a'} transform={`scale(1 .7) rotate(${i * 24})`} />)}
      <circle r="11" fill="#9c7421" />
    </g>)}
  </svg>;
}

export default function Desk() {
  const root = useRef<HTMLDivElement>(null), cam = useRef<HTMLDivElement>(null), ink = useRef<HTMLCanvasElement>(null), leaf = useRef<HTMLCanvasElement>(null), pen = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(.5), [page, setPage] = useState(0), [state, setState] = useState<'arriving' | 'writing' | 'rest' | 'done'>('arriving');
  const [fast, setFast] = useState(false);
  const speed = useRef(1), skip = useRef(false), next = useRef<() => void>(() => {});

  useEffect(() => {
    const size = () => setFit(Math.min(innerWidth / 800, (innerHeight - 80) / 1420));
    size(); addEventListener('resize', size);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const g = ink.current!.getContext('2d')!; g.scale(2, 2); g.lineCap = 'round'; g.strokeStyle = '#0d3b2a';
    const nib = pen.current!, drop = nib.querySelector('.drop')!;
    let tick: gsap.TickerCallback | undefined, call: gsap.core.Tween | undefined;

    const write = (index: number) => {
      const strokes = layout(PAGES[index]);
      let i = 0, j = 1, wait = strokes[0].pause, at = [...strokes[0].pts[0]], up = false, w = 2;
      setState('writing'); skip.current = false;
      tick = (_t, ms) => {
        let dt = Math.min(ms, 50) / 1000 * speed.current;
        if (skip.current) { dt = 1e5; }
        while (dt > 1e-6 && i < strokes.length) {
          const s = strokes[i], to = s.pts[up ? 0 : j];
          if (!up && wait > 0) { const used = Math.min(wait, dt); wait -= used; dt -= used; continue; }
          if (!to) { i++; j = 1; up = true; continue; }
          const dx = to[0] - at[0], dy = to[1] - at[1], len = Math.hypot(dx, dy);
          const v = s.size * (up ? 34 : 12), move = Math.min(len, v * dt), f = len ? move / len : 1;
          const p = [at[0] + dx * f, at[1] + dy * f];
          if (!up && len) {
            w += (s.size * (.024 + .04 * Math.max(0, dy / len)) - w) * .5;
            g.lineWidth = w; g.beginPath(); g.moveTo(at[0], at[1]); g.lineTo(p[0], p[1]); g.stroke();
          }
          at = p; dt -= move / v;
          if (move >= len - 1e-6) { if (up) { up = false; wait = s.pause; j = 1; } else j++; }
        }
        gsap.set(nib, { x: at[0], y: at[1] - (up ? 7 : 0), rotation: -52 + Math.sin(at[0] / 30) * 2 });
        if (i >= strokes.length) finish(index);
      };
      gsap.ticker.add(tick);
    };

    const finish = (index: number) => {
      gsap.ticker.remove(tick!);
      gsap.to(nib, { ...REST, duration: 1.6, ease: 'power2.inOut', onComplete: () => {
        if (index < PAGES.length - 1) return setState('rest');
        setState('done');
        gsap.timeline({ delay: 6 })
          .to(cam.current, { scale: calm ? 1 : .62, duration: 6, ease: 'sine.inOut' })
          .to(root.current!.querySelector('.emerald'), { opacity: 1, duration: 3, onComplete: () => { dispatchEvent(new CustomEvent('letter:finished')); } }, '-=2.5');
      } });
    };

    const dipAndWrite = (index: number) => {
      const [x, y] = layout(PAGES[index])[0].pts[0];
      gsap.set(drop, { opacity: 0 });
      gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: () => write(index) })
        .to(nib, { y: 1300, rotation: -30, scale: 1.08, duration: .9 })
        .to(nib, { x: 650, y: 1140, rotation: -75, duration: 1.3 })
        .to(nib, { y: 1245, duration: .7 })
        .to(nib, { y: 1150, duration: .8 }, '+=.5')
        .to(drop, { opacity: 1, scale: 1.4, transformOrigin: 'center', duration: .5 }, '<.3')
        .to(nib, { x, y, rotation: -52, scale: 1, duration: 1.5 });
    };

    next.current = () => {
      const l = leaf.current!, c = l.getContext('2d')!;
      c.clearRect(0, 0, 1440, 2160); c.fillStyle = '#F2E8D5'; c.fillRect(0, 0, 1440, 2160); c.drawImage(ink.current!, 0, 0);
      gsap.set(l, { display: 'block', rotationY: 0, opacity: 1, filter: 'brightness(1)', transformPerspective: 2200, transformOrigin: 'left center' });
      g.clearRect(0, 0, 800, 1200); setState('arriving');
      const n = PAGES.findIndex((_, i) => i === Number(root.current!.dataset.page)) + 1;
      root.current!.dataset.page = String(n); setPage(n);
      gsap.to(l, { rotationY: calm ? 0 : -110, skewY: calm ? 0 : -4, filter: 'brightness(.65)', duration: calm ? .8 : 2, ease: 'power1.inOut' });
      gsap.to(l, { opacity: 0, delay: calm ? 0 : 1.4, duration: .6, onComplete: () => { gsap.set(l, { display: 'none', skewY: 0 }); dipAndWrite(n); } });
    };

    gsap.set(nib, REST);
    gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 1.8 });
    gsap.fromTo(cam.current, { scale: calm ? 1 : .72, y: calm ? 0 : 90 }, { scale: 1, y: 0, duration: calm ? 0 : 4.5, ease: 'power2.inOut' });
    call = gsap.delayedCall(calm ? 1 : 4, () => dipAndWrite(0));
    return () => { removeEventListener('resize', size); call?.kill(); if (tick) gsap.ticker.remove(tick); };
  }, []);

  const btn = 'rounded-full border border-[#C7A66A]/70 bg-[#061F19]/90 px-5 py-2.5 text-[#F2E8D5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFF8EA]';
  const paper = { background: 'radial-gradient(ellipse at 60% 40%,#FFF8EA,#F2E8D5 60%,#d9c59a)', boxShadow: '0 30px 60px #000a' };
  return (
    <div ref={root} data-page="0" className="fixed inset-0 z-20 overflow-hidden font-body" style={{ background: 'radial-gradient(circle at 75% 80%,#8a5a2c99,transparent 55%),repeating-linear-gradient(92deg,#2b190d 0 7px,#3a2413 9px 23px,#24150a 26px 31px)' }}>
      <style>{`.flame{transform-origin:735px 1174px;animation:fl .9s ease-in-out infinite alternate}.flame-glow{animation:gl 2.3s ease-in-out infinite alternate}@keyframes fl{to{transform:scale(.88,1.08) skewX(3deg)}}@keyframes gl{to{opacity:.72}}@media(prefers-reduced-motion:reduce){.flame,.flame-glow{animation:none}}`}</style>
      <div className="absolute left-1/2 top-1/2" style={{ width: 800, height: 1420, transform: `translate(-50%,calc(-50% - 30px)) scale(${fit})` }}>
        <div ref={cam} className="relative h-full w-full">
          <div className="absolute" style={{ left: 40, top: 50, width: 720, height: 1105, ...paper }} />
          <canvas ref={ink} width={1600} height={2400} className="absolute left-0 top-0" style={{ width: 800, height: 1200 }} aria-hidden />
          <canvas ref={leaf} width={1440} height={2160} className="absolute hidden" style={{ left: 40, top: 50, width: 720, height: 1105 }} aria-hidden />
          <Props />
          <div ref={pen} className="pointer-events-none absolute left-0 top-0 h-0 w-0" aria-hidden>
            <svg width="1" height="1" className="overflow-visible" style={{ filter: 'drop-shadow(10px 18px 8px #0008)' }}>
              <path d="M0 0L48-12 66-8V8L48 12z" fill="#C7A66A" /><path d="M2 0h40" stroke="#3b2d10" strokeWidth="1.5" />
              <rect x="64" y="-13" width="70" height="26" rx="5" fill="#061F19" />
              <rect x="132" y="-18" width="250" height="36" rx="17" fill="#17533d" /><path d="M148-9h215" stroke="#9fc0a4" strokeWidth="4" opacity=".55" strokeLinecap="round" />
              <path d="M140-18v36M290-18v36" stroke="#C7A66A" strokeWidth="8" />
              <circle className="drop" r="5" fill="#0d3b2a" opacity="0" />
            </svg>
          </div>
        </div>
      </div>
      <p className="sr-only">{PAGES[page]}</p>
      <div className="absolute inset-x-0 flex justify-center gap-3 pr-14" style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
        {state === 'writing' && <>
          <button className={btn} aria-pressed={fast} onClick={() => { speed.current = fast ? 1 : 3; setFast(!fast); }}>{fast ? 'Natural pace' : 'Write faster'}</button>
          <button className={btn} onClick={() => { skip.current = true; }}>Finish page</button></>}
        {state === 'rest' && <button className={btn} onClick={() => next.current()}>Turn the page</button>}
      </div>
      {/* The ASCII portrait chapter mounts here; it can also listen for "letter:finished". */}
      <div id="ascii-portrait" className="emerald pointer-events-none absolute inset-0 bg-[#061F19] opacity-0" />
      <Night />
    </div>
  );
}
