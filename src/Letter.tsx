import { useState } from 'react';
import Desk from './Desk';

export default function Letter({ onOpen }: { onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  if (open) return <Desk />;
  return <div className="fade pointer-events-none absolute inset-x-0 bottom-20 flex flex-col items-center px-6 text-center" style={{ animationDelay: '8s' }}>
    <p className="veil font-display text-3xl italic text-[#FFF8EA]">There's something I've written for you...</p>
    <button onClick={() => { onOpen(); setOpen(true); }} className="pointer-events-auto mt-4 rounded-full bg-[#F2E8D5] px-8 py-3 text-lg text-[#092F24] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C7A66A]">Read the letter</button>
  </div>;
}
