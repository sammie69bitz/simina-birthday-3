import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import gsap from 'gsap';

export function createWorld(el: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const R = new T.WebGLRenderer({ antialias: !small, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); el.appendChild(R.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.1, 600);
  const fog = new T.FogExp2('#092F24', 0.045); S.fog = fog;
  let seed = 7; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const U = { time: { value: 0 }, touch: { value: new T.Vector3(0, 0, 999) }, ptr: { value: new T.Vector2(9, 9) }, mix: { value: 0 } };
  const o = new T.Object3D();

  /* wind + touch: bends vertices by their height above the root */
  const sway = <M extends T.Material>(m: M, amp: number) => {
    m.onBeforeCompile = s => {
      s.uniforms.time = U.time; s.uniforms.touch = U.touch;
      s.vertexShader = 'uniform float time;uniform vec3 touch;\n' + s.vertexShader.replace('#include <project_vertex>', `
        vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        w=instanceMatrix*w; vec3 root=instanceMatrix[3].xyz;
        #else
        vec3 root=vec3(0.);
        #endif
        float h=max(position.y,0.), k=${amp.toFixed(3)};
        w.x+=(sin(time*1.3+root.x*.4+root.z*.3)+.4*sin(time*3.1+root.x*2.))*k*h;
        w.z+=cos(time+root.z*.5)*k*.6*h;
        vec2 d=root.xz-touch.xz; float l=length(d);
        w.xz+=d/(l+.01)*smoothstep(2.4,0.,l)*h*.8;
        vec4 mvPosition=viewMatrix*modelMatrix*w; gl_Position=projectionMatrix*mvPosition;`);
    };
    m.customProgramCacheKey = () => 'sway' + amp;
    return m;
  };
  const scatter = (g: T.BufferGeometry, m: T.Material, n: number, place: (i: number) => void, tints?: string[]) => {
    const mesh = new T.InstancedMesh(g, m, n), c = new T.Color();
    for (let i = 0; i < n; i++) {
      o.rotation.set(0, 0, 0); o.scale.setScalar(1); place(i); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      if (tints) mesh.setColorAt(i, c.set(tints[Math.floor(rnd(0, tints.length))]));
    }
    mesh.frustumCulled = false; S.add(mesh); return mesh;
  };
  const tex = (w: number, draw: (x: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d')!);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };

  /* sky */
  const sky = new T.Mesh(new T.SphereGeometry(450, 24, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { mix_: U.mix },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float mix_;varying vec3 d;void main(){vec3 n=normalize(d);float y=smoothstep(-.02,.55,n.y);
      vec3 night=mix(vec3(.07,.23,.18),vec3(.02,.09,.07),y), day=mix(vec3(1.,.87,.62),vec3(.45,.58,.48),y);
      float sun=pow(max(dot(n,normalize(vec3(.25,.12,-1.))),0.),60.);
      gl_FragColor=vec4(mix(night,day+sun*vec3(.6,.45,.2),mix_),1.);}` }));
  S.add(sky);
  const hemi = new T.HemisphereLight('#82977A', '#061F19', 1.3), sun = new T.DirectionalLight('#cfe3cf', 1.4);
  sun.position.set(-8, 20, 6); S.add(hemi, sun);

  /* ground: dark loam in the forest, fresh grass beyond */
  const gg = new T.PlaneGeometry(500, 500, 100, 200).rotateX(-Math.PI / 2).translate(0, 0, -180);
  const gp = gg.attributes.position, col: number[] = [], a = new T.Color('#0b2a1d'), b = new T.Color('#557a35');
  for (let i = 0; i < gp.count; i++) {
    const c = a.clone().lerp(b, T.MathUtils.smoothstep(-gp.getZ(i), 55, 90)).multiplyScalar(rnd(.8, 1.15));
    col.push(c.r, c.g, c.b);
  }
  gg.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  S.add(new T.Mesh(gg, new T.MeshLambertMaterial({ vertexColors: true })));

  /* trees */
  const bark = tex(128, x => { x.fillStyle = '#4a4636'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) { x.fillStyle = rnd() > .5 ? '#2a2b1f' : rnd() > .8 ? '#4d6239' : '#6b6450'; x.fillRect(rnd(0, 128), rnd(0, 128), rnd(1, 4), rnd(6, 30)); } });
  bark.wrapS = bark.wrapT = T.RepeatWrapping; bark.repeat.set(2, 5);
  const trunk = new T.CylinderGeometry(.22, .55, 18, 10, 14).translate(0, 9, 0), tp = trunk.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), k = 1 + .14 * Math.sin(Math.atan2(z, x) * 5 + y) + Math.max(0, 1.4 - y) * .6;
    tp.setXYZ(i, x * k + Math.sin(y * .35) * .25, y, z * k);
  }
  trunk.computeVertexNormals();
  const trees: [number, number, number][] = [];
  for (let i = 0; i < (small ? 110 : 170); i++) {
    const z = rnd(-72, 16), edge = z < -52 ? (-52 - z) * .7 : 0;
    trees.push([(rnd() > .5 ? 1 : -1) * (rnd(3.2, 24) + edge), z, rnd(.6, 1.35)]);
  }
  const wood = new T.MeshLambertMaterial({ map: bark });
  scatter(trunk, wood, trees.length, i => { const [x, z, s] = trees[i]; o.position.set(x, -.2, z); o.scale.setScalar(s); o.rotation.y = rnd(0, 6); });
  scatter(new T.CylinderGeometry(.03, .13, 4, 5).translate(0, 2, 0), wood, trees.length * 3, i => {
    const [x, z, s] = trees[i % trees.length]; o.position.set(x, rnd(4, 11) * s, z); o.rotation.set(rnd(-.4, .4), 0, (rnd() > .5 ? 1 : -1) * rnd(.6, 1.3)); });

  const leaves = tex(256, x => { for (let i = 0; i < 230; i++) {
    const an = rnd(0, 6.3), r = Math.sqrt(rnd()) * 108;
    x.save(); x.translate(128 + Math.cos(an) * r, 128 + Math.sin(an) * r); x.rotate(rnd(0, 6.3));
    x.fillStyle = `hsl(${rnd(115, 155)},${rnd(30, 55)}%,${rnd(18, 48)}%)`;
    x.beginPath(); x.moveTo(-16, 0); x.quadraticCurveTo(0, -10, 16, 0); x.quadraticCurveTo(0, 10, -16, 0); x.fill(); x.restore(); } });
  const card = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
  const foliage = sway(new T.MeshLambertMaterial({ map: leaves, alphaTest: .5, side: T.DoubleSide }), .045);
  scatter(card, foliage, small ? 1300 : 2400, i => {
    const [x, z, s] = trees[i % trees.length]; o.position.set(x + rnd(-3, 3), rnd(6, 17) * s, z + rnd(-3, 3));
    o.rotation.set(rnd(-.8, .8), rnd(-.9, .9), rnd(-3, 3)); o.scale.setScalar(rnd(1.8, 4)); });
  const frond = tex(256, x => { for (let f = -4; f <= 4; f++) { x.save(); x.translate(128, 256); x.rotate(f * .27);
    const len = 230 - Math.abs(f) * 22; x.strokeStyle = x.fillStyle = `hsl(${rnd(125, 150)},40%,${rnd(20, 38)}%)`;
    x.fillRect(-1, -len, 2, len);
    for (let y = 20; y < len; y += 9) for (const d of [-1, 1]) { x.beginPath(); x.ellipse(d * (len - y) * .07, -y - 5, (len - y) * .09 + 2, 3.5, -d * .5, 0, 7); x.fill(); }
    x.restore(); } });
  const fern = sway(new T.MeshLambertMaterial({ map: frond, alphaTest: .4, side: T.DoubleSide }), .06);
  scatter(card, fern, small ? 900 : 1700, () => {
    const z = rnd(-68, 16); o.position.set((rnd() > .5 ? 1 : -1) * (1.3 + rnd() * rnd(0, 20)), -.1, z); o.rotation.y = rnd(-.8, .8); o.scale.setScalar(rnd(.5, 2)); });

  /* moonbeams */
  const beamTex = tex(128, x => { for (let i = 0; i < 128; i++) { x.fillStyle = `rgba(215,240,215,${Math.sin(i / 128 * Math.PI) ** 3 * .5})`; x.fillRect(i, 0, 1, 128); }
    x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const beam = new T.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  scatter(new T.PlaneGeometry(1, 1), beam, 16, i => { o.position.set(rnd(-7, 7), 8, 2 - i * 4.2); o.rotation.z = -.45; o.scale.set(rnd(1, 3.5), 20, 1); });

  /* daisy: stem, two leaves, two rings of petals, domed centre */
  const paint = (g: T.BufferGeometry, hex: string) => {
    const c = new T.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    g.setAttribute('color', new T.BufferAttribute(arr, 3)); return g;
  };
  const parts = [paint(new T.CylinderGeometry(.012, .018, 1, 4).translate(0, .5, 0), '#4f7438')];
  for (const s of [-1, 1]) parts.push(paint(new T.SphereGeometry(1, 6, 4).scale(.13, .012, .04).rotateZ(s * .6).translate(s * .1, .32 + s * .08, 0), '#416b34'));
  const head: T.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) head.push(paint(new T.SphereGeometry(1, 5, 4).scale(.035, .008, .13).translate(0, 0, .17).rotateX(-.1 - (i % 2) * .12).rotateY(i / 26 * Math.PI * 2), i % 2 ? '#FFF8EA' : '#F2E8D5'));
  head.push(paint(new T.SphereGeometry(.085, 10, 6).scale(1, .6, 1).translate(0, .02, 0), '#e0a81e'));
  head.forEach(g => parts.push(g.rotateX(.3).translate(0, 1.01, 0)));
  const daisy = mergeGeometries(parts)!;
  const petalMat = sway(new T.MeshLambertMaterial({ vertexColors: true, emissive: '#2b2a1c' }), .09);
  const place = () => {
    const z = -68 - Math.pow(rnd(), 1.5) * 150, x = rnd(-1, 1) * (16 + (-68 - z) * .5);
    o.position.set(x, 0, z); o.rotation.set(rnd(-.12, .12), rnd(-.7, .7), rnd(-.12, .12)); o.scale.setScalar(rnd(.55, 1.2));
  };
  scatter(daisy, petalMat, small ? 2200 : 4800, place);
  scatter(daisy, petalMat, 260, () => { place(); o.scale.multiplyScalar(.7); }, ['#d9b35a', '#f0d27a', '#9fb08f']);
  scatter(new T.ConeGeometry(.025, 1, 3).translate(0, .5, 0), sway(new T.MeshLambertMaterial({ color: '#66873c' }), .14), small ? 9000 : 20000, () => {
    place(); o.scale.set(1, rnd(.25, .75), 1); });

  /* distant hills */
  const ball = new T.SphereGeometry(1, 32, 16);
  [[-110, -270, 120, 24, '#315B42'], [90, -290, 130, 32, '#123C2F'], [0, -360, 200, 46, '#82977A']].forEach(([x, z, w, h, c]) => {
    const m = new T.Mesh(ball, new T.MeshLambertMaterial({ color: c as string })); m.position.set(x as number, -3, z as number); m.scale.set(w as number, h as number, 50); S.add(m); });

  /* fireflies and drifting petals, both wrapped around the camera */
  const motes = (n: number, petal: boolean) => {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([rnd(-11, 11), rnd(.3, 8), rnd(-32, 2)], i * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: petal ? T.NormalBlending : T.AdditiveBlending,
      uniforms: { time: U.time, ptr: U.ptr, mix_: U.mix, px: { value: R.getPixelRatio() } },
      vertexShader: `uniform float time,px;uniform vec2 ptr;varying float s;void main(){s=fract(position.x*7.3);vec3 q=position;
        q.x+=sin(time*.5+s*20.)*1.2;q.y=${petal ? 'mod(q.y-time*(.25+s*.3),8.)' : 'q.y+sin(time*.8+s*30.)*.5'};
        q.z=mod(q.z-cameraPosition.z+32.,34.)-32.+cameraPosition.z;
        vec4 mv=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
        vec2 n=gl_Position.xy/gl_Position.w,d=n-ptr;
        gl_Position.xy+=normalize(d+.001)*smoothstep(.45,0.,length(d))*.22*gl_Position.w;
        gl_PointSize=min(px*${petal ? '90.' : '130.'}/-mv.z,32.*px);}`,
      fragmentShader: `uniform float time,mix_;varying float s;void main(){vec2 c=gl_PointCoord-.5;
        ${petal ? `float a=s*6.+time;c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;float l=length(c*vec2(1.,2.4));
        if(l>.48)discard;gl_FragColor=vec4(mix(vec3(.22,.4,.27),vec3(1.,.96,.88),mix_),.85);`
        : `float l=length(c);float a=smoothstep(.5,0.,l);gl_FragColor=vec4(1.,.83,.45,(a*a+smoothstep(.12,0.,l))*(.55+.45*sin(time*2.+s*40.)));`}}` });
    const pts = new T.Points(g, m); pts.frustumCulled = false; S.add(pts);
  };
  motes(small ? 130 : 240, false); motes(small ? 90 : 180, true);

  /* camera journey */
  const st = { p: 0 }, look = { x: 0, y: 0 }, aim = new T.Vector2(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -.7), hit = new T.Vector3();
  let touching = 0, frame = 0;
  const move = (e: PointerEvent) => { aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); U.ptr.value.copy(aim); touching = 1; };
  const lift = () => { touching = 0; U.ptr.value.set(9, 9); };
  const size = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 74 : 58; cam.updateProjectionMatrix(); };
  addEventListener('pointermove', move); addEventListener('pointerdown', move); addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('resize', size); size();
  const nightFog = new T.Color('#0d3a2c'), dayFog = new T.Color('#d8cc9c'), moon = new T.Color('#cfe3cf'), gold = new T.Color('#ffd794'), skyL = new T.Color('#82977A'), warm = new T.Color('#FFF8EA'), soil = new T.Color('#061F19'), green = new T.Color('#52703a');
  const clock = new T.Clock(), far = new T.Vector3();
  const loop = () => {
    frame = requestAnimationFrame(loop);
    const t = clock.getElapsedTime(), p = st.p, m = T.MathUtils.smoothstep(p, .35, .8);
    U.time.value = calm ? t * .15 : t; U.mix.value = m;
    fog.color.copy(nightFog).lerp(dayFog, m); fog.density = T.MathUtils.lerp(.042, .009, m);
    sun.color.copy(moon).lerp(gold, m); sun.intensity = 1.4 + m * 1.3; hemi.color.copy(skyL).lerp(warm, m); hemi.groundColor.copy(soil).lerp(green, m); hemi.intensity = 1.3 + m * .4;
    beam.opacity = (1 - m) * (.16 + .05 * Math.sin(t * .6));
    const k = calm ? 0 : 1;
    look.x += (aim.x * k - look.x) * .03; look.y += (aim.y * k - look.y) * .03;
    const z = 12 - p * 98;
    cam.position.set(look.x * .7 + Math.sin(t * .23) * .15 * k, 2.3 + p * .5 + Math.sin(t * .4) * .06 * k, z);
    cam.lookAt(look.x * 2.2, 2.9 - p * 1.6 + look.y, z - 12);
    sky.position.copy(cam.position);
    ray.setFromCamera(aim, cam);
    if (touching && ray.ray.intersectPlane(plane, far)) hit.copy(far); else hit.set(0, 0, 999);
    U.touch.value.lerp(hit, hit.z > 900 ? .02 : .2);
    R.render(S, cam);
  };
  loop();
  return {
    travel(to: number, step: () => void, done: () => void) {
      if (calm) { gsap.to(R.domElement, { opacity: 0, duration: .5, onComplete: () => { st.p = to; step(); done(); gsap.to(R.domElement, { opacity: 1, duration: .8 }); } }); return; }
      let told = false;
      gsap.to(st, { p: to, duration: to ? 16 : 8, ease: 'sine.inOut', onUpdate: () => { if (!told && to && st.p > .5) { told = true; step(); } }, onComplete: done });
    },
    dispose() {
      cancelAnimationFrame(frame); gsap.killTweensOf(st);
      removeEventListener('pointermove', move); removeEventListener('pointerdown', move); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); removeEventListener('resize', size);
      R.dispose(); R.domElement.remove();
    }
  };
}
