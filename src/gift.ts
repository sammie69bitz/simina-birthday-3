import * as T from 'three';
import gsap from 'gsap';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2, rr = (a: number, b: number) => a + Math.random() * (b - a);
type Hooks = { delay: number; onLanded(): void; onTap(n: number): void; onOpen(): void };

export function createGift(el: HTMLElement, o: Hooks) {
  const R = new T.WebGLRenderer({ alpha: true, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); el.appendChild(R.domElement); R.domElement.style.touchAction = 'manipulation';
  const S = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 100), gift = new T.Group(); S.add(gift);
  const tex = (draw: (x: CanvasRenderingContext2D) => void, w = 256) => { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d')!); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const wrapTex = tex(x => { x.fillStyle = '#14513d'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 12; i++) { x.save(); x.translate(rr(20, 236), rr(20, 236)); x.fillStyle = 'rgba(242,232,213,.42)'; for (let k = 0; k < 6; k++) { x.rotate(TAU / 6); x.beginPath(); x.ellipse(0, 9, 3.2, 8, 0, 0, TAU); x.fill(); } x.fillStyle = 'rgba(199,166,106,.8)'; x.beginPath(); x.arc(0, 0, 3.2, 0, TAU); x.fill(); x.restore(); } });
  const wrap = new T.MeshStandardMaterial({ map: wrapTex, roughness: .45, metalness: .05 }), rib = new T.MeshStandardMaterial({ color: '#F2E8D5', roughness: .35 });
  const box = (w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, p: T.Object3D = gift) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  box(2, 1.6, 2, wrap, 0, .8, 0); box(.36, 1.62, 2.03, rib, 0, .8, 0); box(2.03, 1.604, .36, rib, 0, .8, 0);
  const lid = new T.Group(); lid.position.set(0, 1.6, -1.07); gift.add(lid);
  box(2.16, .5, 2.16, wrap, 0, .25, 1.08, lid); box(.38, .52, 2.18, rib, 0, .25, 1.08, lid); box(2.18, .504, .38, rib, 0, .25, 1.08, lid);
  const bow = new T.Group(); bow.position.set(0, .5, 1.08); lid.add(bow);
  for (const s of [-1, 1]) {
    const loop = new T.Mesh(new T.TorusGeometry(.36, .1, 12, 32), rib); loop.scale.set(1, 1.3, .6); loop.position.set(s * .43, .4, 0); loop.rotation.z = -s * .55; bow.add(loop);
    const tail = new T.Mesh(new T.BoxGeometry(.2, .75, .03), rib); tail.rotation.set(Math.PI / 2 - .12, 0, s * .3); tail.position.set(s * .26, .04, .5); bow.add(tail);
  }
  const knot = new T.Mesh(new T.SphereGeometry(.2, 16, 12), rib); knot.position.y = .2; knot.scale.set(1.1, .9, .9); bow.add(knot);
  const inner = new T.Mesh(new T.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); inner.position.y = 1.615; gift.add(inner);
  const glowT = tex(x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,220,150,.9)'); g.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }, 64);
  const glow = new T.Sprite(new T.SpriteMaterial({ map: glowT, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(4.5); glow.position.y = 2; gift.add(glow);
  const shadow = new T.Mesh(new T.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex(x => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false })); shadow.position.y = .01; S.add(shadow);
  const hemi = new T.HemisphereLight('#9fc0a4', '#061F19', .8), key = new T.DirectionalLight('#ffe3b8', 2.2), inLight = new T.PointLight('#ffcf85', 0, 9, 2);
  key.position.set(-4, 6, 5); inLight.position.set(0, 1.9, 0); S.add(hemi, key, inLight);

  const heartT = tex(x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 54); x.bezierCurveTo(2, 34, 8, 8, 32, 20); x.bezierCurveTo(56, 8, 62, 34, 32, 54); x.fill(); }, 64);
  const pool = (n: number, col: string, map?: T.Texture) => {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n), vel = new Float32Array(n * 3), age = new Float32Array(n).fill(-1), life = new Float32Array(n), s0 = new Float32Array(n), a0 = new Float32Array(n);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('size', new T.BufferAttribute(size, 1)); g.setAttribute('alpha', new T.BufferAttribute(alpha, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(col) }, k: { value: 1 }, m: { value: map ?? null }, h: { value: map ? 1 : 0 } },
      vertexShader: 'attribute float size,alpha;varying float a;uniform float k;void main(){a=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k/-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 c;uniform sampler2D m;uniform float h;varying float a;void main(){float s=h>.5?texture2D(m,vec2(gl_PointCoord.x,1.-gl_PointCoord.y)).a:pow(smoothstep(.5,0.,length(gl_PointCoord-.5)),1.5);gl_FragColor=vec4(c,a*s);}' });
    const p = new T.Points(g, m); p.frustumCulled = false; S.add(p); let i = 0;
    return { m,
      spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, l: number, s: number, a: number) { const j = i++ % n; pos.set([x, y, z], j * 3); vel.set([vx, vy, vz], j * 3); age[j] = 0; life[j] = l; s0[j] = s; a0[j] = a; },
      update(dt: number, grav: number) {
        for (let j = 0; j < n; j++) { if (age[j] < 0) { alpha[j] = 0; continue; } const a = age[j] += dt, t = a / life[j]; if (t >= 1) { age[j] = -1; alpha[j] = 0; continue; }
          vel[j * 3 + 1] += grav * dt; pos[j * 3] += (vel[j * 3] + Math.sin(a * 2 + j) * .25) * dt; pos[j * 3 + 1] += vel[j * 3 + 1] * dt; pos[j * 3 + 2] += vel[j * 3 + 2] * dt;
          size[j] = s0[j] * (1 - .3 * t); alpha[j] = a0[j] * Math.min(1, t * 8) * (1 - t); }
        for (const k of ['position', 'size', 'alpha']) (g.attributes[k] as T.BufferAttribute).needsUpdate = true; } };
  };
  const spark = pool(320, '#F1D79B'), hearts = pool(40, '#EAD7A4', heartT), dust = pool(calm ? 30 : 70, '#E6C98A');

  let startY = 12; const size = () => { const W = el.clientWidth, H = el.clientHeight, asp = W / H, d = Math.max(10.5, 6.6 / asp); R.setSize(W, H);
    cam.aspect = asp; cam.position.set(0, d * .27, d * .96); cam.lookAt(0, 1.2, 0); cam.updateProjectionMatrix(); startY = d * .33 + 4;
    const k = H * R.getPixelRatio() * 1.5835; for (const q of [spark, hearts, dust]) q.m.uniforms.k.value = k; };
  size(); addEventListener('resize', size);

  let raf = 0, vy = 0, sq = 0, sqv = 0, shk = 0, shkv = 0, settled = false, landed = false, taps = 0, busy = false, emit = 0, acc = 0, hacc = 0, dacc = 0; const op = { v: 0 };
  const t0 = performance.now() / 1000 + o.delay; let last = performance.now() / 1000; gift.position.y = calm ? 0 : startY; gift.visible = shadow.visible = false;
  const burst = (p: T.Vector3, n: number, up = 1.2) => { for (let i = 0; i < n; i++) { const a = rr(0, TAU), s = rr(.3, 1.3); spark.spawn(p.x, p.y, p.z, Math.cos(a) * s, rr(.2, 1.4) * up, Math.sin(a) * s, rr(.7, 1.5), rr(.05, .12), rr(.6, 1)); } };
  const ray = new T.Raycaster();
  const tap = (p?: T.Vector3) => {
    if (!landed || busy || taps >= 3) return; taps++; o.onTap(taps);
    vy = 4.2 + taps * .8; settled = false; shkv = (taps % 2 ? 1 : -1) * 7; sq += .05;
    burst(p ?? new T.Vector3(0, 2.2, 0), 14 + taps * 4);
    if (taps === 3) { busy = true; gsap.to(op, { v: 1, duration: 1.8, delay: .6, ease: 'power2.out', onStart: () => { o.onOpen(); emit = 7; burst(new T.Vector3(0, 1.8, 0), 90, 2.4); } }); }
  };
  const down = (e: PointerEvent) => { const r = R.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), cam);
    const h = ray.intersectObject(gift, true)[0]; if (h) tap(h.point); };
  R.domElement.addEventListener('pointerdown', down);

  const loop = () => {
    raf = requestAnimationFrame(loop); const now = performance.now() / 1000, dt = Math.min(now - last, .05); last = now;
    if (now >= t0) { gift.visible = shadow.visible = true;
      if (!settled) { if (calm && !landed) { settled = true; landed = true; o.onLanded(); } else if (!calm || landed) {
        vy -= 26 * dt; gift.position.y += vy * dt;
        if (gift.position.y <= 0) { gift.position.y = 0; const im = -vy; sq += Math.min(.12, im * .007); if (im < 2.2) { settled = true; vy = 0; if (!landed) { landed = true; o.onLanded(); } } else vy = im * .33; } } } }
    const tilt = Math.min(1, gift.position.y / startY); shkv += (-shk * 260 - shkv * 7) * dt; shk += shkv * dt; sqv += (-sq * 240 - sqv * 11) * dt; sq += sqv * dt;
    gift.rotation.set(0, tilt * .9, tilt * .5 + shk); gift.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    lid.rotation.x = -op.v * 2.05; lid.position.set(0, 1.6 + op.v * .25, -1.07 - op.v * .45);
    (inner.material as T.MeshBasicMaterial).opacity = op.v * .85; (glow.material as T.SpriteMaterial).opacity = op.v * (.7 + .1 * Math.sin(now * 3)); inLight.intensity = op.v * 22;
    const h = gift.position.y; shadow.material.opacity = .75 / (1 + h * .5); shadow.scale.setScalar(1 + h * .1);
    if (emit > 0 && op.v > .25) { emit -= dt; const f = Math.min(1, emit / 3); acc += dt * 90 * f; hacc += dt * 5 * f;
      while (acc >= 1) { acc--; spark.spawn(rr(-.8, .8), 1.7, rr(-.8, .8), rr(-.5, .5), rr(1.2, 3.4), rr(-.4, .4), rr(2, 4.5), rr(.05, .13), rr(.5, 1)); }
      while (hacc >= 1) { hacc--; hearts.spawn(rr(-.6, .6), 1.8, rr(-.5, .5), rr(-.4, .4), rr(1.2, 2.4), rr(-.2, .2), rr(4, 6), rr(.22, .4), rr(.55, .9)); } }
    dacc += dt * 14; while (dacc >= 1) { dacc--; dust.spawn(rr(-5, 5), rr(-.2, 4), rr(-2, 2), 0, rr(.15, .35), 0, rr(6, 9), rr(.03, .07), rr(.15, .4)); }
    spark.update(dt, -.6); hearts.update(dt, -.05); dust.update(dt, 0); R.render(S, cam);
  };
  loop();
  return { press() { tap(); }, dispose() { cancelAnimationFrame(raf); gsap.killTweensOf(op); removeEventListener('resize', size); R.domElement.removeEventListener('pointerdown', down); R.dispose(); R.domElement.remove(); } };
}
