import { useEffect, useRef, useState } from 'react';
import { createCake } from './cake';
import { startDetector } from './detect';
import Gift from './Gift';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export default function Birthday() {
  const mount = useRef<HTMLDivElement>(null), glow = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null);
  const cake = useRef<ReturnType<typeof createCake>>(), det = useRef<{ stop(): void }>(), timers = useRef<number[]>([]);
  const [landed, setLanded] = useState(false), [step, setStep] = useState(0), [wish, setWish] = useState<'idle' | 'listen' | 'blown'>('idle');
  const [cam, setCam] = useState(false), [denied, setDenied] = useState(false), [out, setOut] = useState(0), [gift, setGift] = useState(false);
  const later = (fn: () => void, s: number) => timers.current.push(window.setTimeout(fn, s * (calm ? 400 : 1000)));
  useEffect(() => {
    cake.current = createCake(mount.current!, glow.current!, { delay: calm ? .5 : 8.4, onLanded: () => setLanded(true), onOut: () => { setOut(1); later(() => setOut(2), 3.8); } });
    return () => { cake.current?.dispose(); det.current?.stop(); timers.current.forEach(clearTimeout); };
  }, []);
  useEffect(() => { if (landed) { later(() => setStep(1), .8); later(() => setStep(2), 7); later(() => setStep(3), 10.5); later(() => setStep(4), 13.5); } }, [landed]);
  useEffect(() => { if (out >= 2) { later(() => setGift(true), 8); later(() => cake.current?.dispose(), 13.5); } }, [out]); // hand over to the gift scene
  const blow = () => { det.current?.stop(); setCam(false); setWish('blown'); cake.current?.blow(); };
  const begin = async () => {
    setWish('listen'); setDenied(false);
    try { const d = await startDetector(video.current!, blow); det.current = d; setCam(d.hasVideo); } catch { setDenied(true); }
  };
  const t = (extra = '') => 'rise font-display text-[#F2E8D5] ' + extra;
  return (
    <div className="bday absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 50% 58%,#123C2F 0%,#092F24 40%,#061F19 85%)' }}>
      <style>{`.bday{opacity:0;animation:bin calc(7s*var(--k)) ease-in-out forwards}@keyframes bin{to{opacity:1}}
        .rise{opacity:0;transform:translateY(16px);animation:ri 2.8s cubic-bezier(.2,.7,.2,1) forwards}@keyframes ri{to{opacity:1;transform:none}}
        .wishbtn{box-shadow:0 0 28px #C7A66A55;transition:transform .5s,box-shadow .5s}.wishbtn:hover{box-shadow:0 0 52px #C7A66A99;transform:translateY(-2px)}.wishbtn:active{transform:scale(.97)}`}</style>
      <div ref={glow} className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 52%,rgba(199,166,106,.2),transparent 42%)' }} />
      <div ref={mount} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-6 text-center" style={{ paddingTop: 'max(5vh,1.5rem)' }}>
        {step >= 1 && <h1 className={t('')} style={{ textShadow: '0 0 26px rgba(199,166,106,.45)' }}>
          <span className="block text-[clamp(1.3rem,4.6vw,2.2rem)] font-light" style={{ letterSpacing: '.18em', color: '#F2E8D5' }}>Happy Birthday,</span>
          <span className="block text-[clamp(3.4rem,14vw,7rem)] font-light italic leading-none" style={{ color: '#EAD7A4' }}>Sumina</span></h1>}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-7 text-center" style={{ paddingBottom: 'calc(max(4vh,1.5rem) + env(safe-area-inset-bottom,0px))' }} aria-live="polite">
        {wish === 'idle' && <>
          {step >= 2 && <p className={t('text-xl italic sm:text-2xl')}>Before you make a wish...</p>}
          {step >= 3 && <p className={t('mt-2 text-lg sm:text-xl')} style={{ color: '#F2E8D5cc' }}>Take a deep breath and blow out your candles.</p>}
          {step >= 4 && <button onClick={begin} className="wishbtn rise mt-5 rounded-full bg-[#F2E8D5] px-9 py-3.5 font-body text-lg text-[#092F24] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A66A]">Let's make a wish</button>}
        </>}
        {wish === 'listen' && <>
          <p className={t('text-xl italic sm:text-2xl')}>{denied ? "That's alright. The candles are waiting." : 'Look at the cake, and blow gently.'}</p>
          {!denied && <p className="rise mt-1 font-body text-sm text-[#F2E8D5]/60" style={{ animationDelay: '1.2s' }}>Your camera and microphone stay on this device. Nothing is recorded.</p>}
          <button onClick={blow} className={`rise mt-3 font-body ${denied ? 'wishbtn rounded-full bg-[#F2E8D5] px-8 py-3 text-lg text-[#092F24]' : 'text-[#F2E8D5]/70 underline underline-offset-4'}`} style={{ animationDelay: '2s' }}>{denied ? 'Blow out the candles' : 'Blow them out instead'}</button>
        </>}
        {out >= 1 && <p className={t('text-3xl italic sm:text-4xl')}>Did you make a wish?</p>}
        {out >= 2 && <p className={t('mt-2 text-xl sm:text-2xl')} style={{ textShadow: '0 0 20px rgba(199,166,106,.4)', color: '#EAD7A4' }}>I hope it finds its way to you.</p>}
      </div>
      <video ref={video} muted playsInline aria-hidden className="absolute bottom-4 left-4 h-24 w-24 rounded-full border border-[#C7A66A]/60 object-cover transition-opacity duration-1000" style={{ transform: 'scaleX(-1)', opacity: cam && wish === 'listen' ? .85 : 0, pointerEvents: 'none' }} />
      {gift && <Gift />}
    </div>
  );
}
