// To use recordings instead, set these to files placed in /public (e.g. './forest.mp3').
const TRACKS: string[] = [];
export function createAudio() {
  const ctx = new AudioContext(), out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const timers: number[] = [];
  const tone = (f: number, at: number, len: number, vol: number, to = f) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(len / 3, .8)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len);
  };
  const media = TRACKS.map(src => { const a = new Audio(src); a.loop = true; a.volume = .5; return a; });
  if (!media.length) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) d[i] = last = (last + .02 * (Math.random() * 2 - 1)) / 1.02;
    const wind = ctx.createBufferSource(), g = ctx.createGain(); wind.buffer = buf; wind.loop = true; g.gain.value = .35; wind.connect(g).connect(out); wind.start();
    const chords = [[146.8, 220, 370], [123.5, 185, 293.7], [98, 196, 293.7], [110, 220, 329.6]]; let n = 0;
    const music = () => { const c = chords[n++ % 4]; c.forEach(f => tone(f, 0, 9, .035)); [2, 3, 4].forEach((m, i) => tone(c[i] * 2, 1 + m * 1.1 + Math.random(), 3.5, .03)); };
    music(); timers.push(window.setInterval(music, 8000));
    timers.push(window.setInterval(() => { const f = 2200 + Math.random() * 1400; for (let i = 0; i < 3; i++) tone(f, i * .16, .11, .012, f * 1.3); }, 5300));
  }
  return {
    set(on: boolean) { if (on) ctx.resume(); media.forEach(a => on ? a.play().catch(() => {}) : a.pause()); out.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .5); },
    close() { timers.forEach(clearInterval); media.forEach(a => a.pause()); ctx.close(); }
  };
}
