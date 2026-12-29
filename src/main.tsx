import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Volume2, VolumeX } from 'lucide-react';
import { createWorld } from './world';
import { createAudio } from './audio';
import './index.css';
import Letter from './Letter';

type Phase = 'loading' | 'error' | 'intro' | 'travel' | 'clearing' | 'meadow' | 'return';
const Line = ({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) =>
  <p className={'fade veil font-display ' + className} style={{ animationDelay: delay + 's' }}>{children}</p>;
const Button = ({ onClick, children }: { onClick: () => void; children: ReactNode }) =>
  <button onClick={onClick} className="fade pointer-events-auto mt-9 rounded-full bg-[#F2E8D5] px-9 py-3.5 font-body text-lg text-[#092F24] shadow-[0_0_40px_#C7A66A55] transition hover:bg-[#FFF8EA] hover:shadow-[0_0_60px_#C7A66A99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A66A]" style={{ animationDelay: '2.6s' }}>{children}</button>;

function App() {
  const host = useRef<HTMLDivElement>(null), world = useRef<ReturnType<typeof createWorld>>(), audio = useRef<ReturnType<typeof createAudio>>();
  const [phase, setPhase] = useState<Phase>('loading'), [sound, setSound] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => {
      try { world.current = createWorld(host.current!); setTimeout(() => setPhase('intro'), 900); } catch { setPhase('error'); }
    }, 100);
    return () => { clearTimeout(id); world.current?.dispose(); audio.current?.close(); };
  }, []);
  const toggle = (on = !sound) => { try { audio.current ??= createAudio(); audio.current.set(on); setSound(on); } catch { setSound(false); } };
  const enter = () => { toggle(true); setPhase('travel'); world.current!.travel(1, () => setPhase('clearing'), () => setPhase('meadow')); };
  const back = () => { setPhase('return'); world.current!.travel(0, () => {}, () => setPhase('intro')); };
  return (
    <main className="relative h-full font-body">
      <div ref={host} className="absolute inset-0" />
      <div className={`pointer-events-none absolute inset-0 grid place-items-center bg-[#061F19] transition-opacity duration-[1800ms] ${phase === 'loading' || phase === 'error' ? 'opacity-100' : 'opacity-0'}`} role="status">
        <p className="px-8 text-center font-display text-2xl italic">{phase === 'error' ? 'This garden needs WebGL. Try another browser or device.' : 'The garden is waking…'}</p>
      </div>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-7 text-center" aria-live="polite">
        {phase === 'intro' && <>
          <Line className="max-w-md text-2xl italic">Somewhere in a little corner of the world…</Line>
          <Line delay={1.4} className="mt-4 max-w-2xl text-5xl font-light leading-[1.1] text-[#FFF8EA] sm:text-7xl">A little garden is waiting.</Line>
          <Button onClick={enter}>Enter the garden</Button>
        </>}
        {phase === 'clearing' && <Line className="text-4xl italic text-[#FFF8EA]">The forest opens.</Line>}
      </div>
      {phase === 'meadow' && <div className="pointer-events-none absolute inset-x-0 top-[9%] flex flex-col items-center px-6 text-center text-[#092F24]">
        <p className="fade font-display text-5xl sm:text-6xl" style={{ textShadow: '0 0 24px #FFF8EA' }}>You found the garden.</p>
        <p className="fade mt-2 text-lg" style={{ animationDelay: '1.2s', textShadow: '0 0 12px #FFF8EA' }}>Touch the flowers. Stir the fireflies.</p>
        <Button onClick={back}>Return to the forest</Button>
      </div>}
      {phase === 'meadow' && <Letter onOpen={() => world.current?.dispose()} />}
      {phase !== 'loading' && phase !== 'error' && <button onClick={() => toggle()} aria-label={sound ? 'Mute sound' : 'Play sound'} aria-pressed={sound}
        className="absolute right-4 z-30 text-[#F2E8D5] rounded-full border border-[#C7A66A]/60 bg-[#061F19]/70 p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFF8EA]" style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
        {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
