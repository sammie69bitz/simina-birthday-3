import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { createGift } from './gift';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MSG = [['MY LOVE', 'For all the little moments, the smiles, and the happiness you bring into ordinary days.'],
  ['MY CARE', 'For every moment I hope you feel appreciated, valued, supported and never alone.'],
  ['MY WISH', 'May life give you countless reasons to smile, beautiful memories to collect, and dreams that find their way into reality.']];

export default function Gift() {
  const mount = useRef<HTMLDivElement>(null), msgs = useRef<(HTMLDivElement | null)[]>([]), fin = useRef<(HTMLParagraphElement | null)[]>([]);
  const world = useRef<ReturnType<typeof createGift>>(), timers = useRef<number[]>([]), tl = useRef<gsap.core.Timeline>();
  const [landed, setLanded] = useState(false), [step, setStep] = useState(0), [taps, setTaps] = useState(0), [opened, setOpened] = useState(false);
  useEffect(() => {
    world.current = createGift(mount.current!, { delay: calm ? .4 : 4, onLanded: () => setLanded(true), onTap: setTaps, onOpen: () => setOpened(true) });
    return () => { world.current?.dispose(); timers.current.forEach(clearTimeout); tl.current?.kill(); };
  }, []);
  useEffect(() => { if (landed) { timers.current.push(window.setTimeout(() => setStep(1), 1200), window.setTimeout(() => setStep(2), 3800)); } }, [landed]);
  useEffect(() => {
    if (!opened || tl.current) return; // the scene can only complete once
    const from = Math.round(innerHeight * .3), t = gsap.timeline({ delay: 2.4 }); tl.current = t;
    msgs.current.forEach(el => t.fromTo(el, { opacity: 0, y: from, scale: .5, filter: 'blur(8px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 2.6, ease: 'power3.out' })
      .to(el, { opacity: 0, y: -28, duration: 1.5, ease: 'power1.in' }, '>+4.4'));
    t.to(mount.current, { opacity: .18, duration: 3.5, ease: 'sine.inOut' }, '>-.4');
    fin.current.forEach((el, i) => t.fromTo(el, { opacity: 0, y: 18, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: i === 2 ? 3.4 : 2.4, ease: 'power2.out' }, i ? '>+1.8' : '>'));
    if (calm) t.timeScale(1.5);
  }, [opened]);
  const rise = 'rise font-display text-[#F2E8D5] ';
  return (
    <div className="giftin absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 50% 55%,#123C2F 0%,#092F24 42%,#061F19 88%)' }}>
      <style>{`.giftin{opacity:0;animation:gin calc(4s*var(--k)) ease-in-out forwards}@keyframes gin{to{opacity:1}}
        .gdot{width:9px;height:9px;border-radius:50%;border:1px solid #C7A66A;transition:background .6s,box-shadow .6s}.gdot.on{background:#C7A66A;box-shadow:0 0 12px #C7A66A}`}</style>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 50%,rgba(199,166,106,.14),transparent 40%)' }} />
      <div ref={mount} className="absolute inset-0" />
      <button className="sr-only" onClick={() => world.current?.press()}>Open the gift</button>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: '31%' }} aria-live="polite">
        {MSG.map(([h, b], i) => <div key={h} ref={e => (msgs.current[i] = e)} className="absolute inset-x-0 px-8 text-center" style={{ opacity: 0 }}>
          <p className="font-display text-2xl text-[#E6CC94] sm:text-3xl" style={{ letterSpacing: '.45em', paddingLeft: '.45em', textShadow: '0 0 22px rgba(199,166,106,.45)' }}>{h}</p>
          <p className="mx-auto mt-3 max-w-md font-body text-lg italic leading-relaxed text-[#F2E8D5]/90 sm:text-xl">{b}</p></div>)}
      </div>
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center px-7 text-center transition-opacity duration-1000 ${taps >= 3 ? 'opacity-0' : ''}`} style={{ paddingBottom: 'calc(max(5vh,1.5rem) + env(safe-area-inset-bottom,0px))' }}>
        {step >= 1 && <p className={rise + 'text-xl italic sm:text-2xl'}>There's something I've been keeping for you...</p>}
        {step >= 2 && <><p className={rise + 'mt-2 text-lg sm:text-xl'} style={{ color: '#F2E8D5cc' }}>Tap the gift 3 times to open it.</p>
          <div className="mt-4 flex gap-3" aria-label={`${taps} of 3 taps`}>{[0, 1, 2].map(i => <span key={i} className={'gdot' + (taps > i ? ' on' : '')} />)}</div></>}
      </div>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-6 px-8 text-center">
        <p ref={e => (fin.current[0] = e)} className="max-w-md font-body text-xl italic text-[#F2E8D5]/90 sm:text-2xl" style={{ opacity: 0 }}>And if there's one thing I hope you never forget...</p>
        <p ref={e => (fin.current[1] = e)} className="max-w-lg font-display text-3xl leading-snug text-[#F2E8D5] sm:text-4xl" style={{ opacity: 0 }}>You deserve all the beautiful things this world has to offer.</p>
        <p ref={e => (fin.current[2] = e)} className="mt-4 font-display text-4xl italic text-[#EAD7A4] sm:text-6xl" style={{ opacity: 0, textShadow: '0 0 30px rgba(199,166,106,.55)' }}>Happy Birthday, Sumina. ♡</p>
      </div>
    </div>
  );
}
