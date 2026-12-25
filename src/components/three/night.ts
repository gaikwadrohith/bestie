import * as THREE from 'three';
import { useSceneStore } from '@/store';
import { useStoryStore } from '@/store/story';
import { getDeviceTier, prefersReducedMotion } from '@/utils';

/* ════════════════════════════════════════════════════════════════
   THE NIGHT  –  a blood moon, a castle, fog, bats and embers.
   It is not decoration: it follows the story.
     gate → moon still below the horizon
     prologue 1 → the moon rises          2 → a swarm of bats crosses it     3 → the camera moves in
     envelope  → quiet                     question → calm
     each "No"  → the moon bleeds darker, more bats, the camera creeps closer, a shudder
     "Yes"      → the camera lunges, the bats scatter, the moon turns warm and starts to beat
   ════════════════════════════════════════════════════════════════ */

type RGB = [number, number, number];
const FOV = 50, CAM0 = 6;
const H0 = 2 * CAM0 * Math.tan((FOV / 2) * Math.PI / 180);       // visible height at z = 0 with the camera at its home
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
const mix3 = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Mood { rise: number; bats: number; speed: number; cam: number; fog: number; glow: number; tint: RGB; bpm: number }
const CALM: RGB = [0.80, 0.22, 0.20], DEEP: RGB = [0.50, 0.03, 0.08], WARM: RGB = [1.0, 0.78, 0.52];
const mood = (o: Partial<Mood>): Mood => ({ rise: 1, bats: 7, speed: 1, cam: 6, fog: 0.7, glow: 1, tint: CALM, bpm: 0, ...o });
const MOODS: Record<string, Mood> = {
  gate:     mood({ rise: 0, bats: 0, speed: 0.6, cam: 9.2, fog: 1.1, glow: 0.5 }),
  c0:       mood({ bats: 0, speed: 0.6, cam: 8.6, fog: 1.1 }),
  c1:       mood({ bats: 12, speed: 2.8, cam: 7.7, fog: 1.0, glow: 1.2 }),
  c2:       mood({ bats: 5, speed: 1.2, cam: 6.9, fog: 1.3, glow: 1.1 }),
  envelope: mood({ bats: 4, speed: 0.8, cam: 6.5 }),
  initial:  mood({}),
  no0:      mood({ bats: 9, speed: 1.5, cam: 5.85, fog: 0.9, glow: 1.1, tint: mix3(CALM, DEEP, 0.45) }),
  no1:      mood({ bats: 11, speed: 2.0, cam: 5.65, fog: 1.05, glow: 1.2, tint: mix3(CALM, DEEP, 0.8) }),
  no2:      mood({ bats: 12, speed: 2.4, cam: 5.45, fog: 1.2, glow: 1.3, tint: DEEP }),
  yes:      mood({ bats: 6, speed: 0.7, cam: 5.5, fog: 0.45, glow: 1.6, tint: WARM, bpm: 84 }),
};
const moodKey = (): string => {
  const sc = useSceneStore.getState(), st = useStoryStore.getState();
  if (sc.introDone) return sc.scene;
  if (st.stage === 'gate') return 'gate';
  if (st.stage === 'prologue') return `c${Math.min(st.chapter, 2)}`;
  return 'envelope';
};

/* ── shaders (colours are written straight in display space) ── */
const NOISE3 = /* glsl */`
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n3(p); p*=2.02; a*=.5; } return v; }`;

const MOON_V = /* glsl */`varying vec3 vN; varying vec3 vP;
void main(){ vN = normalize(normalMatrix*normal); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const MOON_F = /* glsl */`${NOISE3}
uniform vec3 uCol; uniform float uPulse; varying vec3 vN; varying vec3 vP;
void main(){
  vec3 n = normalize(vN);
  float maria = fbm3(vP*2.6);
  float fine  = fbm3(vP*9.0);
  float crater = smoothstep(.55,.70, fbm3(vP*5.5+7.));
  vec3 col = uCol * (.50 + .75*maria) * (.88 + .24*fine);
  col = mix(col, col*.55, crater*.6);
  col *= mix(.40, 1.0, pow(clamp(n.z,0.,1.), .5));        // limb darkening
  col += uCol * pow(1.-clamp(n.z,0.,1.), 3.) * .30;        // thin glowing rim
  gl_FragColor = vec4(col*(1.+uPulse), 1.);
}`;

const HALO_V = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const HALO_F = /* glsl */`uniform vec3 uCol; uniform float uGlow; varying vec2 vUv;
void main(){ float d = length(vUv-.5)*2.; float a = pow(max(0.,1.-d), 2.4); gl_FragColor = vec4(uCol*a*.55*uGlow, a*.55*uGlow); }`;

const FOG_V = HALO_V;
const FOG_F = /* glsl */`uniform float uTime, uDensity, uSpeed, uSeed; uniform vec3 uCol; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*n(p); p*=2.03; a*=.5; } return v; }
void main(){
  float t = uTime*uSpeed;
  float f = fbm(vec2(vUv.x*3.2 + t*.55 + uSeed, vUv.y*1.7 - t*.04 + uSeed*.7));
  f = smoothstep(.34,.86,f);
  float band = smoothstep(0.,.30,vUv.y) * (1.-smoothstep(.5,1.,vUv.y));      // thick low, thin high
  float edge = smoothstep(0.,.12,vUv.x) * (1.-smoothstep(.88,1.,vUv.x));
  gl_FragColor = vec4(uCol, f*band*edge*uDensity);
}`;

const BAT_V = /* glsl */`attribute float aWing; uniform float uTime, uPhase, uFreq, uAmp;
void main(){
  vec3 p = position; float a = sin(uTime*uFreq + uPhase)*uAmp; float s = abs(p.x);
  p.y += aWing*(s*sin(a)*.85 + s*s*.12*sin(a-.8));      // wing tips beat up and down, trailing edge lags
  p.x *= mix(1., cos(a*.6), aWing);                      // and fold in a little at the top of the stroke
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const BAT_F = /* glsl */`uniform float uAlpha; void main(){ gl_FragColor = vec4(.012,.003,.02,uAlpha); }`;

const EMBER_V = /* glsl */`attribute float aSpeed, aSway, aPhase, aSize, aMix; uniform float uTime, uRange, uPx; varying float vMix, vA;
void main(){
  vec3 p = position;
  float y = mod(p.y + uTime*aSpeed + uRange*.5, uRange) - uRange*.5; p.y = y;
  p.x += sin(uTime*aSway + aPhase)*.18;
  vec4 mv = modelViewMatrix*vec4(p,1.);
  gl_PointSize = aSize*uPx*(6./-mv.z);
  gl_Position = projectionMatrix*mv;
  vMix = aMix;
  vA = smoothstep(-.5,-.36,y/uRange) * (1.-smoothstep(.36,.5,y/uRange)) * (.55+.45*sin(uTime*2.+aPhase*3.));
}`;
const EMBER_F = /* glsl */`varying float vMix, vA;
void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,0.,d); a*=a;
  vec3 c = mix(vec3(.92,.12,.18), vec3(1.,.72,.42), vMix); gl_FragColor = vec4(c, a*vA*.9); }`;

/* ── geometry ── */
function batGeometry(): THREE.BufferGeometry {
  const rw: [number, number][] = [[0.05, 0.10], [0.20, 0.30], [0.40, 0.31], [0.64, 0.13], [0.52, 0.03], [0.49, -0.10], [0.37, -0.03], [0.30, -0.17], [0.19, -0.07], [0.10, -0.15], [0.04, -0.20]];
  const lw = rw.map(([x, y]): [number, number] => [-x, y]);
  const body: [number, number][] = [[-0.06, 0.13], [-0.07, 0.34], [-0.02, 0.22], [0.02, 0.22], [0.07, 0.34], [0.06, 0.13], [0.06, -0.12], [0, -0.28], [-0.06, -0.12]];
  const pos: number[] = [], wing: number[] = [];
  const add = (pts: [number, number][], w: number) => {
    const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
    for (const tri of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of tri) { pos.push(pts[i][0], pts[i][1], 0); wing.push(w); }
  };
  add(rw, 1); add(lw, 1); add(body, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1));
  return g;
}

/** A gothic skyline: towers with cone roofs, curtain walls with battlements, a few warm windows, pines. */
function drawCastle(cv: HTMLCanvasElement, cw: number, ch: number) {
  cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d')!; g.clearRect(0, 0, cw, ch);
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const ink = '#06020a', ground = ch * 0.93;
  g.fillStyle = ink;
  g.beginPath(); g.moveTo(0, ch); g.lineTo(0, ch * 0.9);
  for (let x = 0; x <= cw; x += cw / 48) g.lineTo(x, ch * (0.9 + 0.03 * Math.sin((x / cw) * 9) + 0.02 * Math.sin((x / cw) * 25 + 1)));
  g.lineTo(cw, ch); g.closePath(); g.fill();

  const win = (x: number, y: number, s: number) => {
    g.fillStyle = `rgba(255,${150 + (rnd() * 60) | 0},90,${0.55 + rnd() * 0.35})`;
    g.fillRect(x - s / 2, y, s, s * 1.7); g.beginPath(); g.arc(x, y, s / 2, Math.PI, 0); g.fill();
  };
  const tower = (x: number, w: number, h: number, roof: number) => {
    g.fillStyle = ink; g.fillRect(x - w / 2, ground - h, w, h + 4);
    g.fillRect(x - w * 0.58, ground - h, w * 1.16, h * 0.04);
    g.beginPath(); g.moveTo(x - w * 0.62, ground - h); g.lineTo(x + rnd() * w * 0.05, ground - h - roof); g.lineTo(x + w * 0.62, ground - h); g.closePath(); g.fill();
    if (rnd() < 0.85) win(x, ground - h * (0.45 + rnd() * 0.3), w * 0.13);
    if (rnd() < 0.35) win(x, ground - h * (0.2 + rnd() * 0.15), w * 0.1);
  };
  const wall = (x0: number, x1: number, h: number) => {
    g.fillStyle = ink; g.fillRect(x0, ground - h, x1 - x0, h + 4);
    const m = ch * 0.022; for (let x = x0; x < x1 - m; x += m * 2) g.fillRect(x, ground - h - m, m, m + 1);
  };
  const pine = (x: number, h: number) => {
    g.fillStyle = ink; g.beginPath(); g.moveTo(x, ground - h); g.lineTo(x + h * 0.18, ground); g.lineTo(x - h * 0.18, ground); g.closePath(); g.fill();
  };

  const u = ch;                                   // one unit = the canvas height
  const cx = cw / 2;
  // the keep: tall, central, with flanking towers
  wall(cx - u * 0.55, cx + u * 0.55, u * 0.30);
  tower(cx, u * 0.30, u * 0.62, u * 0.30);
  tower(cx - u * 0.42, u * 0.16, u * 0.48, u * 0.22);
  tower(cx + u * 0.42, u * 0.16, u * 0.52, u * 0.24);
  win(cx - u * 0.1, ground - u * 0.2, u * 0.035); win(cx + u * 0.12, ground - u * 0.19, u * 0.03);
  // spread outward, left and right, with walls and outer towers
  for (const dir of [-1, 1]) {
    let x = cx + dir * u * 0.75;
    while (x > -u * 0.2 && x < cw + u * 0.2) {
      const r = rnd();
      if (r < 0.34) { const w = u * (0.10 + rnd() * 0.07); tower(x, w, u * (0.30 + rnd() * 0.30), u * (0.14 + rnd() * 0.14)); x += dir * (w + u * 0.10 + rnd() * u * 0.16); }
      else if (r < 0.62) { const len = u * (0.22 + rnd() * 0.30); wall(Math.min(x, x + dir * len), Math.max(x, x + dir * len), u * (0.16 + rnd() * 0.10)); x += dir * (len + u * 0.04); }
      else { for (let i = 0; i < 3; i++) pine(x + dir * i * u * 0.05, u * (0.14 + rnd() * 0.14)); x += dir * u * 0.28; }
    }
  }
}

export function mountNight(host: HTMLElement): () => void {
  const tier = getDeviceTier();
  const reduced = prefersReducedMotion;
  const story = useStoryStore.getState();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch { story.setReady(); return () => {}; }          // no WebGL: the CSS backdrop carries the page
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier === 'high' ? 1.75 : 1.25));
  const cv = renderer.domElement; cv.style.cssText = 'width:100%;height:100%;display:block';
  host.appendChild(cv);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  const U = { uTime: { value: 0 } };                    // shared clock
  const disposables: { dispose: () => void }[] = [];
  const own = <T extends { dispose: () => void }>(o: T): T => { disposables.push(o); return o; };

  /* moon + halo (far back) */
  const moonMat = own(new THREE.ShaderMaterial({ vertexShader: MOON_V, fragmentShader: MOON_F, uniforms: { uCol: { value: new THREE.Color() }, uPulse: { value: 0 } } }));
  const moon = new THREE.Mesh(own(new THREE.SphereGeometry(1, 64, 48)), moonMat); moon.position.z = -4; scene.add(moon);
  const haloMat = own(new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color() }, uGlow: { value: 1 } } }));
  const planeGeo = own(new THREE.PlaneGeometry(1, 1));
  const halo = new THREE.Mesh(planeGeo, haloMat); halo.position.z = -4.2; scene.add(halo);

  /* castle (canvas-drawn skyline, redrawn per aspect so it always spans the screen) */
  const castleCv = document.createElement('canvas');
  const castleTex = own(new THREE.CanvasTexture(castleCv)); castleTex.colorSpace = THREE.SRGBColorSpace;
  const castle = new THREE.Mesh(planeGeo, own(new THREE.MeshBasicMaterial({ map: castleTex, transparent: true, depthWrite: false }))); castle.position.z = -1.5; scene.add(castle);

  /* fog: scrolling noise sheets at three depths */
  const fogCount = tier === 'high' ? 3 : 2;
  const fogs = Array.from({ length: fogCount }, (_, i) => {
    const m = own(new THREE.ShaderMaterial({
      vertexShader: FOG_V, fragmentShader: FOG_F, transparent: true, depthWrite: false,
      uniforms: { uTime: U.uTime, uDensity: { value: 0.3 }, uSpeed: { value: 0.35 + i * 0.12 }, uSeed: { value: i * 9.7 }, uCol: { value: new THREE.Color(0.26, 0.09, 0.15) } },
    }));
    const mesh = new THREE.Mesh(planeGeo, m); mesh.position.z = [-0.6, 0.9, 2.3][i]; scene.add(mesh);
    return { mesh, m, z: mesh.position.z, base: [0.34, 0.30, 0.22][i] };
  });

  /* embers */
  const EN = tier === 'high' ? 150 : 80;
  const eg = own(new THREE.BufferGeometry());
  const ep = new Float32Array(EN * 3), E = { sp: new Float32Array(EN), sw: new Float32Array(EN), ph: new Float32Array(EN), sz: new Float32Array(EN), mx: new Float32Array(EN) };
  for (let i = 0; i < EN; i++) {
    ep[i * 3] = (Math.random() - 0.5) * 14; ep[i * 3 + 1] = (Math.random() - 0.5) * H0 * 1.4; ep[i * 3 + 2] = -2 + Math.random() * 5.5;
    E.sp[i] = 0.12 + Math.random() * 0.28; E.sw[i] = 0.4 + Math.random() * 1.2; E.ph[i] = Math.random() * 6.28; E.sz[i] = 5 + Math.random() * 11; E.mx[i] = Math.random();
  }
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  eg.setAttribute('aSpeed', new THREE.BufferAttribute(E.sp, 1)); eg.setAttribute('aSway', new THREE.BufferAttribute(E.sw, 1));
  eg.setAttribute('aPhase', new THREE.BufferAttribute(E.ph, 1)); eg.setAttribute('aSize', new THREE.BufferAttribute(E.sz, 1)); eg.setAttribute('aMix', new THREE.BufferAttribute(E.mx, 1));
  const emberMat = own(new THREE.ShaderMaterial({ vertexShader: EMBER_V, fragmentShader: EMBER_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uRange: { value: H0 * 1.4 }, uPx: { value: renderer.getPixelRatio() } } }));
  const embers = new THREE.Points(eg, emberMat); embers.frustumCulled = false; scene.add(embers);

  /* bats */
  const batGeo = own(batGeometry());
  interface Bat { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; dir: number; u: number; spd: number; y: number; z: number; ph: number; ph2: number; act: number; size: number }
  const BN = tier === 'high' ? 12 : 9;
  const zs = [3.0, -1.2, 1.6, 0.2, 2.4, -0.4, 0.9, 2.0, -1.8, 1.2, 0.5, 2.7];
  const bats: Bat[] = Array.from({ length: BN }, (_, i) => {
    const mat = own(new THREE.ShaderMaterial({
      vertexShader: BAT_V, fragmentShader: BAT_F, transparent: true, side: THREE.DoubleSide,
      uniforms: { uTime: U.uTime, uPhase: { value: Math.random() * 6.28 }, uFreq: { value: 10 + Math.random() * 5 }, uAmp: { value: 0.9 }, uAlpha: { value: 0.96 } },
    }));
    const mesh = new THREE.Mesh(batGeo, mat); mesh.visible = false; scene.add(mesh);
    return { mesh, mat, dir: i % 2 ? 1 : -1, u: Math.random(), spd: 0.55 + Math.random() * 0.6, y: 0.06 + Math.random() * 0.36, z: zs[i % zs.length], ph: Math.random() * 6.28, ph2: Math.random() * 6.28, act: 0, size: 0.8 + Math.random() * 0.45 };
  });

  /* ── layout (re-run on resize) ── */
  let W0 = H0, moonK = 1, moonY0 = 0, moonR = 1;
  const layout = () => {
    const w = host.clientWidth || window.innerWidth, h = host.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    W0 = H0 * camera.aspect;
    moonK = (CAM0 + 4) / CAM0;
    moonR = Math.min(W0 * 0.34, H0 * 0.30) * moonK;
    moon.scale.setScalar(moonR); halo.scale.setScalar(moonR * 5.4); moonY0 = H0 * 0.15 * moonK;
    const kc = (CAM0 + 1.5) / CAM0, cwW = W0 * kc * 1.12, chH = H0 * kc * 0.27;
    castle.scale.set(cwW, chH, 1); castle.position.y = -(H0 * kc) / 2 + chH / 2;
    drawCastle(castleCv, 2048, Math.max(220, Math.min(1100, Math.round(2048 * chH / cwW)))); castleTex.needsUpdate = true;
    for (const f of fogs) {
      const k = (CAM0 - f.z) / CAM0;
      f.mesh.scale.set(W0 * k * 1.5, H0 * k * 0.62, 1); f.mesh.position.y = -H0 * k * 0.26;
    }
    emberMat.uniforms.uPx.value = renderer.getPixelRatio();
  };
  layout();
  const onResize = () => { layout(); if (reduced) draw(0); };
  window.addEventListener('resize', onResize);

  /* ── input: pointer parallax, plus two story events ── */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => { ptr.tx = (e.clientX / window.innerWidth - 0.5) * 2; ptr.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
  window.addEventListener('pointermove', onMove, { passive: true });
  let punchZ = 0, punchV = 0, boost = 0, shake = 0, lastKey = '';
  const onYes = () => { punchV = -7; boost = 5; };
  window.addEventListener('vamp-yes', onYes);

  /* ── per-frame state ── */
  const first = MOODS[moodKey()] ?? MOODS.initial;
  const cur = { rise: first.rise, bats: first.bats, speed: first.speed, cam: first.cam, fog: first.fog, glow: first.glow, tint: [...first.tint] as RGB, bpm: first.bpm };
  const col = new THREE.Color();
  let t = 0, last = performance.now(), raf = 0, firstFrame = true;

  const draw = (dt: number) => {
    const key = moodKey(), tgt = MOODS[key] ?? MOODS.initial;
    if (key !== lastKey) { if (/^no\d/.test(key)) shake = 1; lastKey = key; }
    const snap = reduced ? 1 : 0;                                     // reduced motion: jump, don't glide
    const kk = (r: number) => (snap ? 1000 : r);
    cur.rise = damp(cur.rise, tgt.rise, kk(0.7), dt); cur.bats = damp(cur.bats, tgt.bats, kk(1.2), dt);
    cur.speed = damp(cur.speed, tgt.speed, kk(1.5), dt); cur.cam = damp(cur.cam, tgt.cam, kk(0.9), dt);
    cur.fog = damp(cur.fog, tgt.fog, kk(1.0), dt); cur.glow = damp(cur.glow, tgt.glow, kk(1.4), dt);
    cur.bpm = damp(cur.bpm, tgt.bpm, kk(2), dt);
    for (let i = 0; i < 3; i++) cur.tint[i] = damp(cur.tint[i], tgt.tint[i], kk(1.1), dt);

    ptr.x = damp(ptr.x, ptr.tx, 2.2, dt); ptr.y = damp(ptr.y, ptr.ty, 2.2, dt);
    punchV += (-punchZ * 60 - punchV * 9) * dt; punchZ += punchV * dt;
    boost *= Math.exp(-1.15 * dt); shake *= Math.exp(-5.5 * dt);
    U.uTime.value = t;

    // camera: parallax, dolly toward the mood's distance, lunge on YES, shudder on NO
    camera.position.set(ptr.x * 0.42 + (Math.random() - 0.5) * 0.12 * shake, -ptr.y * 0.22 + (Math.random() - 0.5) * 0.12 * shake, cur.cam + punchZ);
    camera.lookAt(0, H0 * 0.04, -3);

    // moon: rises at the start of the story, then breathes; beats when she says yes
    const beat = cur.bpm > 1 ? Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * (cur.bpm / 60))), 6) : 0;
    moon.position.y = moonY0 + (cur.rise - 1) * H0 * 0.78 * moonK;
    moon.rotation.y = t * 0.02;
    moon.scale.setScalar(moonR * (1 + beat * 0.018));
    halo.position.y = moon.position.y;
    col.setRGB(cur.tint[0], cur.tint[1], cur.tint[2]);
    moonMat.uniforms.uCol.value.copy(col); moonMat.uniforms.uPulse.value = beat * 0.12 + 0.02 * Math.sin(t * 0.7);
    haloMat.uniforms.uCol.value.copy(col); haloMat.uniforms.uGlow.value = cur.glow * (0.92 + 0.08 * Math.sin(t * 3.1) * Math.sin(t * 1.3)) * (0.25 + 0.75 * smooth(0, 0.6, cur.rise));
    for (const f of fogs) {
      f.m.uniforms.uDensity.value = f.base * cur.fog;
      f.m.uniforms.uCol.value.setRGB(0.22 + cur.tint[0] * 0.1, 0.07 + cur.tint[1] * 0.06, 0.12 + cur.tint[2] * 0.04);
    }

    // bats: fly in loose arcs across the sky; how many, and how fast, comes from the mood
    const sp = cur.speed + boost;
    bats.forEach((b, i) => {
      b.act = damp(b.act, i < Math.round(cur.bats) ? 1 : 0, 2.5, dt);
      b.mesh.visible = b.act > 0.02;
      if (!b.mesh.visible) return;
      b.u += dt * b.spd * sp * 0.075;
      if (b.u > 1) { b.u -= 1; b.y = 0.05 + Math.random() * 0.38; b.ph = Math.random() * 6.28; b.dir = Math.random() < 0.5 ? 1 : -1; }
      const dz = (CAM0 - b.z) / CAM0;
      const x = b.dir * (-0.66 + 1.32 * b.u) * W0 * dz;
      const y = (b.y + 0.045 * Math.sin(t * 1.3 + b.ph) + 0.03 * Math.sin(t * 3.1 + b.ph2)) * H0 * dz;
      b.mesh.position.set(x, y, b.z);
      b.mesh.rotation.set(-0.15, b.dir * 0.35, 0.22 * Math.cos(t * 1.3 + b.ph) * b.dir);
      b.mesh.scale.setScalar(0.30 * b.size * smooth(0, 1, b.act));
      b.mat.uniforms.uAmp.value = lerp(0.25, 0.95, smooth(-0.6, 0.4, Math.sin(t * 0.5 + b.ph)));   // flap, then glide
    });

    renderer.render(scene, camera);
    if (firstFrame) { firstFrame = false; useStoryStore.getState().setReady(); }
  };

  const loop = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    draw(dt); raf = requestAnimationFrame(loop);
  };
  let unsubs: (() => void)[] = [];
  if (reduced) {                                                       // one still frame, redrawn only when the story moves
    draw(1 / 60);
    unsubs = [useSceneStore.subscribe(() => draw(1 / 60)), useStoryStore.subscribe(() => draw(1 / 60))];
  } else raf = requestAnimationFrame(loop);

  const onVis = () => { if (reduced) return; cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);

  return () => {
    cancelAnimationFrame(raf); unsubs.forEach((u) => u());
    window.removeEventListener('resize', onResize); window.removeEventListener('pointermove', onMove); window.removeEventListener('vamp-yes', onYes);
    document.removeEventListener('visibilitychange', onVis);
    disposables.forEach((d) => d.dispose()); renderer.dispose(); cv.remove();
  };
}
