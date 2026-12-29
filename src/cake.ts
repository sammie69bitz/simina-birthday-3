import * as T from 'three';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
type Hooks = { delay: number; onLanded(): void; onOut(): void };

export function createCake(el: HTMLElement, glowEl: HTMLElement, o: Hooks) {
  const R = new T.WebGLRenderer({ alpha: true, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); el.appendChild(R.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 100), cake = new T.Group(); S.add(cake);
  const mat = (c: string, r = .55, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const cream = mat('#F2E8D5', .5), ivory = mat('#FFF8EA', .45), gold = mat('#C7A66A', .28, .9), sage = mat('#82977A', .6), emer = mat('#0f3a2c', .5);
  const add = (g: T.BufferGeometry, m: T.Material, y = 0, x = 0, z = 0) => { const me = new T.Mesh(g, m); me.position.set(x, y, z); cake.add(me); return me; };
  const cyl = (r: number, h: number, s = 64) => new T.CylinderGeometry(r, r, h, s), tor = (r: number, t: number) => new T.TorusGeometry(r, t, 10, 80).rotateX(Math.PI / 2);
  const ball = new T.SphereGeometry(1, 14, 10), dol = new T.InstancedMesh(ball, cream, 70), dm = new T.Object3D(); let nd = 0; cake.add(dol);
  const ring = (r: number, y: number, n: number, s: number, tilt = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; dm.position.set(Math.cos(a) * r, y, Math.sin(a) * r); dm.scale.set(s, s * 1.15, s); dm.updateMatrix(); dol.setMatrixAt(nd++, dm.matrix); } };
  add(cyl(2.05, .08), gold, .04); add(cyl(1.98, .07), emer, .1);
  add(cyl(1.6, 1), ivory, .64); add(cyl(1.615, .15), emer, .45); add(tor(1.62, .022), gold, .52); add(tor(1.62, .022), gold, .38);
  add(tor(1.6, .08), cream, 1.14); ring(1.56, 1.2, 22, .12);
  add(cyl(1.05, .8), ivory, 1.54); add(tor(1.05, .07), cream, 1.94); ring(1.02, 1.99, 15, .1); add(tor(1.06, .02), gold, 1.3);
  const pearl = new T.InstancedMesh(ball, gold, 36);
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; dm.position.set(Math.cos(a) * 1.64, .2, Math.sin(a) * 1.64); dm.scale.setScalar(.045); dm.updateMatrix(); pearl.setMatrixAt(i, dm.matrix); } cake.add(pearl);
  const petal = new T.SphereGeometry(1, 8, 6).scale(.03, .01, .09);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, g = new T.Group(); g.position.set(Math.cos(a) * 1.3, 1.2, Math.sin(a) * 1.3);
    for (let k = 0; k < 9; k++) { const p = new T.Mesh(petal, k % 2 ? ivory : cream); p.rotation.y = k / 9 * TAU; p.translateZ(.09); g.add(p); }
    const c = new T.Mesh(new T.SphereGeometry(.04, 10, 8), gold); c.scale.y = .6; g.add(c);
    const lf = new T.Mesh(ball, sage); lf.scale.set(.2, .02, .06); lf.position.set(Math.cos(a) * .17, 0, Math.sin(a) * .17); lf.rotation.y = -a + .6; g.add(lf); cake.add(g); }

  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,214,140,.9)'); g.addColorStop(.35, 'rgba(255,170,80,.25)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const pts: [number, number][] = [[0, 0], [.045, .04], [.06, .1], [.05, .17], [.025, .24], [0, .32]];
  const flameGeo = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 14);
  type Flame = { mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; glow: T.Sprite; out: number; dead: boolean; smoke: number; acc: number; x: number; z: number };
  const flames: Flame[] = [], order = [0, 1, 2, 3, 4].sort(() => Math.random() - .5);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + .3, x = Math.cos(a) * .62, z = Math.sin(a) * .62;
    add(cyl(.05, .6, 18), ivory, 2.24, x, z); add(cyl(.007, .09, 6), mat('#1b1710'), 2.58, x, z);
    const mesh = new T.Mesh(flameGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uF: { value: 1 }, uI: { value: 1 }, uBend: { value: new T.Vector2() } },
      vertexShader: `varying float h;varying vec3 n;uniform float uT,uF;uniform vec2 uBend;void main(){h=position.y/.32;vec3 p=position;float f=h*h;
        p.x+=(sin(uT*9.+position.y*14.)*.012+sin(uT*5.3)*.01)*f*uF+uBend.x*f;p.z+=cos(uT*7.)*.01*f*uF+uBend.y*f;p.y*=1.+.05*sin(uT*11.);
        n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float h;varying vec3 n;uniform float uI;void main(){float r=pow(abs(n.z),1.1);
        vec3 c=mix(mix(vec3(1.,.97,.8),vec3(1.,.72,.25),smoothstep(0.,.55,h)),vec3(.95,.4,.1),smoothstep(.55,1.,h));float a=r*(1.-smoothstep(.7,1.,h)*.5)*uI;gl_FragColor=vec4(c*a*1.3,a);}` }));
    mesh.position.set(x, 2.62, z); cake.add(mesh);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glow.scale.setScalar(1); glow.position.set(x, 2.78, z); cake.add(glow);
    flames.push({ mesh, glow, out: .55 + order[i] * .38 + Math.random() * .12, dead: false, smoke: 0, acc: 0, x, z });
  }
  const hemi = new T.HemisphereLight('#82977A', '#061F19', .7), rim = new T.DirectionalLight('#9fc0a4', .55), warm = new T.PointLight('#ffb766', 30, 14, 2);
  rim.position.set(-4, 5, -5); warm.position.set(0, 3.3, .6); S.add(hemi, rim, warm);

  const mkPts = (n: number, add: boolean, col: string) => {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('size', new T.BufferAttribute(size, 1)); g.setAttribute('alpha', new T.BufferAttribute(alpha, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { c: { value: new T.Color(col) }, k: { value: 1 } },
      vertexShader: 'attribute float size,alpha;varying float a;uniform float k;void main(){a=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k/-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,a*smoothstep(.5,0.,length(gl_PointCoord-.5)));}' });
    const p = new T.Points(g, m); p.frustumCulled = false; S.add(p); return { pos, size, alpha, g, m };
  };
  const NS = 220, sm = mkPts(NS, false, '#cfdccf'), age = new Float32Array(NS).fill(-1), life = new Float32Array(NS), sd = new Float32Array(NS), org = new Float32Array(NS * 3); let si = 0;
  const ND = calm ? 30 : 80, du = mkPts(ND, true, '#E6C98A'), dp = Array.from({ length: ND }, () => [(Math.random() - .5) * 9, Math.random() * 6 - .5, (Math.random() - .5) * 4, .03 + Math.random() * .08, Math.random() * 6, .1 + Math.random() * .25]);

  let W = 1, H = 1;
  const size = () => { W = el.clientWidth; H = el.clientHeight; R.setSize(W, H); const asp = W / H, d = Math.max(9.2, 7.4 / asp);
    cam.aspect = asp; cam.position.set(0, 1.1 + d * .26, d * .965); cam.lookAt(0, 1.25, 0); cam.updateProjectionMatrix();
    const k = H * R.getPixelRatio() * 1.5835; sm.m.uniforms.k.value = du.m.uniforms.k.value = k; startY = d * .33 + 4; };
  let startY = 12; size(); addEventListener('resize', size);
  const t0 = performance.now() / 1000 + o.delay, born = performance.now() / 1000;
  let raf = 0, vy = 0, sq = 0, sqv = 0, settled = false, blowT = -1, allOutT = -1, outFired = false, last = born;
  cake.position.y = calm ? 0 : startY; cake.visible = false;
  const spawn = (f: Flame) => { const j = si++ % NS; age[j] = 0; life[j] = 4 + Math.random() * 2.2; sd[j] = Math.random() * 6.3; org.set([f.x, 2.66, f.z], j * 3); };
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now() / 1000, dt = Math.min(now - last, .05); last = now;
    if (now >= t0) {
      cake.visible = true;
      if (!settled) {
        if (calm) { settled = true; o.onLanded(); } else {
          vy -= 24 * dt; cake.position.y += vy * dt;
          if (cake.position.y <= 0) { cake.position.y = 0; const im = -vy; sq += Math.min(.14, im * .008); if (im < 2.2) { settled = true; vy = 0; o.onLanded(); } else vy = im * .34; }
        }
      }
    }
    sqv += (-sq * 220 - sqv * 11) * dt; sq += sqv * dt; cake.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    const tb = blowT < 0 ? -1 : now - blowT; let sum = 0;
    flames.forEach((f, i) => {
      let s = 1, lean = 0, I = 1, F = 1;
      if (tb >= 0) {
        lean = Math.min(1, tb / .3); lean *= lean * (3 - 2 * lean); F = 1 + 3 * lean; I = .8 + .2 * Math.sin(tb * 34 + i * 5);
        const p = (tb - f.out) / .9; if (p > 0) { const q = Math.min(p, 1); s = 1 - q * q * (3 - 2 * q); if (p >= 1 && !f.dead) { f.dead = true; f.smoke = now + 4.4; } }
      }
      const fl = .94 + .06 * Math.sin(now * 13 + i * 2.1) * Math.sin(now * 7.3 + i), u = f.mesh.material.uniforms;
      f.mesh.visible = f.glow.visible = s > .01; f.mesh.scale.setScalar(s); f.glow.material.opacity = .5 * s * I * fl;
      u.uT.value = now + i * 3.1; u.uF.value = F; u.uI.value = I * fl; u.uBend.value.set(lean * .13 * (1 + .35 * Math.sin(Math.max(tb, 0) * 38 + i)), -lean * .07);
      sum += s; if (f.dead && now < f.smoke) { f.acc += dt * 24; while (f.acc >= 1) { f.acc--; spawn(f); } }
    });
    const level = .2 + .8 * sum / 5; warm.intensity = 30 * level * (.95 + .05 * Math.sin(now * 11)); hemi.intensity = .45 + .25 * level; glowEl.style.opacity = String(level);
    if (flames.every(f => f.dead)) { if (allOutT < 0) allOutT = now; if (!outFired && now - allOutT > 2.8) { outFired = true; o.onOut(); } }
    for (let j = 0; j < NS; j++) {
      if (age[j] < 0) { sm.alpha[j] = 0; continue; }
      const a = age[j] += dt, t = a / life[j]; if (t >= 1) { age[j] = -1; sm.alpha[j] = 0; continue; }
      sm.pos.set([org[j * 3] + Math.sin(a * 1.6 + sd[j]) * (.04 + a * .07), org[j * 3 + 1] + a * .36 / (1 + a * .12), org[j * 3 + 2] + Math.cos(a * 1.3 + sd[j] * 1.7) * a * .05], j * 3);
      sm.size[j] = .09 + a * .08; sm.alpha[j] = Math.min(1, t * 9) * (1 - t) ** 1.7 * .3;
    }
    dp.forEach((p, i) => { p[1] += p[3] * dt * (calm ? .3 : 1); if (p[1] > 5.6) p[1] = -.5; du.pos.set([p[0] + Math.sin(now * .4 + p[4]) * .25, p[1], p[2]], i * 3); du.size[i] = .035 + p[5] * .06;
      du.alpha[i] = Math.min(1, (now - born) / 5) * p[5] * (calm ? 1 : .6 + .4 * Math.sin(now * 1.4 + p[4])) * (.45 + .55 * level); });
    for (const q of [sm, du]) for (const k of ['position', 'size', 'alpha']) (q.g.attributes[k] as T.BufferAttribute).needsUpdate = true;
    R.render(S, cam);
  };
  loop();
  return { blow() { if (blowT < 0) blowT = performance.now() / 1000; }, dispose() { cancelAnimationFrame(raf); removeEventListener('resize', size); R.dispose(); R.domElement.remove(); } };
}
