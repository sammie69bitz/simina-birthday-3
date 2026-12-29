/** Local blow detection: face blendshapes (MediaPipe) + microphone level. Nothing is recorded or uploaded. */
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export async function startDetector(video: HTMLVideoElement, onBlow: () => void) {
  const AC = window.AudioContext || (window as any).webkitAudioContext, ac: AudioContext = new AC(); ac.resume().catch(() => {}); // created inside the tap, for iOS
  let stream: MediaStream | null = null, stopped = false, raf = 0, lm: any;
  const stop = () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); video.srcObject = null; try { lm?.close(); } catch {} ac.close().catch(() => {}); };
  const tries: MediaStreamConstraints[] = [
    { video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } },
    { video: { facingMode: 'user' } }, { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }];
  for (const c of tries) { try { stream = await navigator.mediaDevices.getUserMedia(c); break; } catch {} }
  if (!stream || stopped) { stop(); throw new Error('no media'); }
  const hasVideo = stream.getVideoTracks().length > 0;
  if (hasVideo) { video.srcObject = stream; video.muted = true; await video.play().catch(() => {}); }
  let an: AnalyserNode | undefined; const buf = new Float32Array(1024);
  if (stream.getAudioTracks().length) { an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); }
  if (hasVideo) (async () => { try {
    const m = await import('@mediapipe/tasks-vision'), fs = await m.FilesetResolver.forVisionTasks(WASM);
    const mk = (delegate: 'GPU' | 'CPU') => m.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
    const l = await mk('GPU').catch(() => mk('CPU')); if (stopped) l.close(); else lm = l;
  } catch { /* face model unavailable: microphone and the manual button still work */ } })();

  let lastT = 0, n = 0, base = 0, faceMs = 0, audMs = 0, bothMs = 0, strongMs = 0, faceSeen = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick); if (now - lastT < 66) return; const dt = now - lastT; lastT = now;
    let level = 0, aOn = false, aStrong = false, fOn = false;
    if (an) { an.getFloatTimeDomainData(buf); level = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
      if (n < 20) { base += level / 20; n++; } else { const thr = Math.max(.05, base * 4); aOn = level > thr; aStrong = level > thr * 2.2; } }
    if (lm && video.readyState >= 2) { const c = lm.detectForVideo(video, now).faceBlendshapes?.[0]?.categories as { categoryName: string; score: number }[] | undefined;
      if (c) { faceSeen = now; const g = (k: string) => c.find(x => x.categoryName === k)?.score ?? 0; fOn = Math.max(g('mouthPucker'), g('mouthFunnel') * .9) > .4 && g('jawOpen') < .6; } }
    const face = !!lm && now - faceSeen < 1500, audio = !!an && n >= 20;
    faceMs = fOn ? faceMs + dt : 0; audMs = aOn ? audMs + dt : 0; bothMs = fOn && aOn ? bothMs + dt : 0; strongMs = aStrong ? strongMs + dt : 0;
    const go = face && audio ? bothMs > 250 || strongMs > 600 : face ? faceMs > 700 : audio ? strongMs > 500 : false;
    if (go) { stop(); onBlow(); }
  };
  raf = requestAnimationFrame(tick);
  return { stop, hasVideo };
}
