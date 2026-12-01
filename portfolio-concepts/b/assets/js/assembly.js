// The Assembly: one block model that re-forms as each section docks.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

const doc = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const isSmall = () => innerWidth <= 820;
const css = n => getComputedStyle(doc).getPropertyValue(n).trim();

/* ---------- page wiring that does not need WebGL ---------- */
const nav = document.querySelector('.nav');
const mods = [...document.querySelectorAll('.mod')];
const railLinks = [...document.querySelectorAll('.rail a')];
const stops = document.querySelector('.stops');

// accordions
document.querySelectorAll('.area button').forEach(b => {
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', String(!open));
    document.getElementById(b.getAttribute('aria-controls')).hidden = open;
  });
});

// magnetic controls
if (finePointer && !reduce) {
  document.querySelectorAll('[data-magnet]').forEach(el => {
        el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      el.style.setProperty('--mx', (dx * .28).toFixed(1) + 'px');
      el.style.setProperty('--my', (dy * .38).toFixed(1) + 'px');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
  });
  document.querySelectorAll('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      el.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
}

// docking: which module holds the middle of the screen
let docked = 0;
function updateDock() {
  const mid = innerHeight * .55;
  let cur = 0;
  mods.forEach((m, i) => {
    const b = m.getBoundingClientRect();
    if (b.top < mid) { cur = i; m.classList.add('docked'); }
  });
  docked = cur;
  railLinks.forEach((a, i) => { a.classList.toggle('done', i < cur); a.classList.toggle('here', i === cur); });
  nav.classList.toggle('scrolled', scrollY > 40);
  if (stops) {
    const b = stops.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (innerHeight * .8 - b.top) / (innerHeight * .5)));
    stops.style.setProperty('--era', reduce ? 1 : f.toFixed(3));
  }
}
addEventListener('scroll', updateDock, { passive: true });
addEventListener('resize', updateDock);
updateDock();

/* ---------- the model ---------- */
const canvas = document.getElementById('stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall(), alpha: true, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }

if (renderer) {
  const small = isSmall();
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 300);
  const target = new THREE.Vector3(0, 2.4, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8b97a5, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(-9, 18, 11);
  sun.castShadow = !small;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .16 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const grid = new THREE.GridHelper(48, 48, new THREE.Color(css('--c-line')), new THREE.Color(css('--c-line-soft')));
  grid.material.transparent = true; grid.material.opacity = .55; grid.position.y = .002; scene.add(grid);

  const N = 106;
  const COUNTS = [20, 31, 10, 6, 11, 7, 9, 5, 7];
  const SP = 1.12;           // module pitch
  const geo = new RoundedBoxGeometry(.94, .94, .94, 3, .09);
  const mat = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.castShadow = !small; mesh.receiveShadow = !small;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  const C = {
    b1: new THREE.Color(css('--c-block-1')), b2: new THREE.Color(css('--c-block-2')), b3: new THREE.Color(css('--c-block-3')),
    ink: new THREE.Color(css('--c-block-ink')), sig: new THREE.Color(css('--c-signal')),
  };
  // deterministic noise
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const base = Array.from({ length: N }, (_, i) => { const r = rnd(); return r < .04 ? C.ink : r < .45 ? C.b1 : r < .8 ? C.b2 : C.b3; });
  const delay = Array.from({ length: N }, () => rnd());
  const spin = Array.from({ length: N }, () => new THREE.Euler((rnd() - .5) * 3, (rnd() - .5) * 3, (rnd() - .5) * 3));

  const P = (x, y, z, o = {}) => ({ x: x * SP, y: y * SP + .47, z: z * SP, s: o.s ?? 1, sy: o.sy ?? 1, k: o.k ?? 0, g: o.g ?? -1 });
  const fill = (arr, extra) => { while (arr.length < N) arr.push(extra(arr.length)); return arr.slice(0, N); };

  // S0 / S5 : the finished build, a modular skyline with one vermilion keystone
  function skyline(final) {
    const H = [[1, 1, 2, 4, 2, 1, 1], [1, 3, 7, 9, 6, 2, 1], [2, 4, 8, 10, 7, 3, 1], [1, 2, 4, 7, 3, 2, 1], [1, 1, 2, 3, 2, 1, 0]];
    const out = [];
    for (let z = 0; z < 5; z++) for (let x = 0; x < 7; x++) for (let y = 0; y < H[z][x]; y++) out.push(P(x - 3, y, z - 2));
    out.sort((a, b) => a.y - b.y);
    const top = out.reduce((m, p, i) => (p.y > out[m].y ? i : m), 0);
    out[top].k = 1;
    void final;
    return out.slice(0, N);
  }
  // S1 : four eras as rising columns
  function eras() {
    const out = []; const h = [1, 2, 4, 5]; const xs = [-5, -1.7, 1.7, 5];
    h.forEach((hh, c) => { for (let y = 0; y < hh; y++) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) out.push(P(xs[c] / SP * 1.0 + x, y, z, { g: c, k: c === 3 && y === hh - 1 && x === 0 && z === 0 ? 1 : 0 })); });
    return fill(out, i => P(5 / SP + ((i % 3) - 1), 5, Math.floor((i % 9) / 3) - 1, { g: 3 })).sort((a, b) => a.y - b.y);
  }
  // S2 : a calm plane (the good sleep)
  function plane() {
    const out = [];
    for (let z = 0; z < 10; z++) for (let x = 0; x < 11; x++) out.push(P(x - 5, -.32, z - 4.5, { sy: .32, g: 99 }));
    return out.slice(0, N);
  }
  // S3 : nine areas as nine clusters, sized by real counts
  function clusters() {
    const out = [];
    COUNTS.forEach((n, k) => {
      const cx = ((k % 3) - 1) * 4.1, cz = (Math.floor(k / 3) - 1) * 4.1;
      for (let i = 0; i < n; i++) {
        const y = Math.floor(i / 9), r = i % 9;
        out.push(P(cx + (r % 3) - 1, y, cz + Math.floor(r / 3) - 1, { g: k, s: .9 }));
      }
    });
    return out;
  }
  // S4 : one hub, six storefronts
  function hub() {
    const out = [];
    for (let i = 0; i < 22; i++) { const y = Math.floor(i / 9), r = i % 9; out.push(P((r % 3) - 1, y, Math.floor(r / 3) - 1, { k: y === 2 ? 1 : 0, g: 50 })); }
    for (let s = 0; s < 6; s++) {
      const a = s / 6 * Math.PI * 2 + Math.PI / 6, cx = Math.cos(a) * 6.6 / SP, cz = Math.sin(a) * 6.6 / SP;
      for (let i = 0; i < 14; i++) { const y = Math.floor(i / 9), r = i % 9; out.push(P(cx + (r % 3) - 1, y, cz + Math.floor(r / 3) - 1, { g: 60 + s, s: .86 })); }
    }
    return out.slice(0, N);
  }
  const STATES = [skyline(), eras(), plane(), clusters(), hub(), skyline(true)];
  // scattered start for the opening assembly
  const SCATTER = Array.from({ length: N }, () => ({ x: (rnd() - .5) * 26, y: 9 + rnd() * 14, z: (rnd() - .5) * 26, s: .2, sy: 1, k: 0, g: -1 }));

  // hub spokes
  const spokeGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let s = 0; s < 6; s++) { const a = s / 6 * Math.PI * 2 + Math.PI / 6; sp.push(0, .06, 0, Math.cos(a) * 6.6, .06, Math.sin(a) * 6.6); }
  spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const spokeMat = new THREE.LineBasicMaterial({ color: C.sig, transparent: true, opacity: 0 });
  scene.add(new THREE.LineSegments(spokeGeo, spokeMat));
  const packets = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: C.sig, transparent: true, opacity: 0 }), 6);
  scene.add(packets);

  /* scroll to state */
  const sections = [...document.querySelectorAll('[data-state]')];
  let keys = [];
  function measure() {
    keys = sections.map(s => ({ y: s.offsetTop + s.offsetHeight / 2 - innerHeight / 2, st: +s.dataset.state, cover: s.hasAttribute('data-cover'), el: s }));
    keys[0].y = 0;
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const backOut = t => { const c = 1.45; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function stateAt(y) {
    if (y <= keys[0].y) return { a: keys[0].st, b: keys[0].st, f: 0 };
    for (let i = 0; i < keys.length - 1; i++) {
      const A = keys[i], B = keys[i + 1];
      if (y <= B.y) return { a: A.st, b: B.st, f: smooth(.18, .82, (y - A.y) / Math.max(1, B.y - A.y)) };
    }
    const L = keys[keys.length - 1]; return { a: L.st, b: L.st, f: 1 };
  }

  let W = 0, H = 0;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const sm = isSmall();
    // place the model: right half on wide screens, low and centred on phones
    camera.fov = sm ? 34 : 24;
    camera.updateProjectionMatrix();
    measure();
  }
  addEventListener('resize', resize);

  /* hover links: area rows and store names light their blocks */
  let litGroup = -1;
  document.querySelectorAll('.area').forEach(li => {
    const k = +li.dataset.cluster;
    const on = () => { litGroup = k; li.classList.add('lit'); wake(); };
    const off = () => { if (litGroup === k) litGroup = -1; li.classList.remove('lit'); wake(); };
    li.addEventListener('pointerenter', on); li.addEventListener('pointerleave', off);
    li.addEventListener('focusin', on); li.addEventListener('focusout', off);
  });
  document.querySelectorAll('.stores li').forEach(li => {
    const k = 60 + +li.dataset.node;
    li.addEventListener('pointerenter', () => { litGroup = k; li.classList.add('lit'); wake(); });
    li.addEventListener('pointerleave', () => { litGroup = -1; li.classList.remove('lit'); wake(); });
  });

  let px = 0, py = 0, tpx = 0, tpy = 0;
  if (finePointer && !reduce) addEventListener('pointermove', e => { tpx = e.clientX / W - .5; tpy = e.clientY / H - .5; wake(); }, { passive: true });

  const lit = new Float32Array(N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
  let sy = scrollY, intro = reduce ? 1 : 0, last = performance.now(), awake = 120;
  function wake() { awake = 90; }
  addEventListener('scroll', wake, { passive: true });

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const ty = scrollY;
    sy = reduce ? ty : sy + (ty - sy) * Math.min(1, dt * 7);
    if (intro < 1) intro = Math.min(1, intro + dt / 2.4);
    px += (tpx - px) * Math.min(1, dt * 3); py += (tpy - py) * Math.min(1, dt * 3);

    const S = reduce ? { a: 0, b: 0, f: 0 } : stateAt(sy);
    const A = STATES[S.a], B = STATES[S.b];
    const time = now / 1000;

    // canvas fades while the opaque work panel sits over it
    let fade = 1;
    const sm = isSmall();
    keys.forEach(k => { if (k.cover) { const b = k.el.getBoundingClientRect(); const over = Math.min(b.bottom, H) - Math.max(b.top, 0); fade = Math.min(fade, 1 - Math.max(0, over / H) * 1.4); } });
    const restDim = sm && sy > H * .6 ? .3 : 1;
    canvas.style.opacity = Math.max(0, fade) * restDim;

    for (let i = 0; i < N; i++) {
      const a = intro < 1 ? SCATTER[i] : A[i], b = intro < 1 ? STATES[0][i] : B[i];
      const raw = intro < 1 ? Math.min(1, Math.max(0, (intro - delay[i] * .55) / .45)) : Math.min(1, Math.max(0, (S.f - delay[i] * .3) / .7));
      const t = reduce ? 1 : backOut(raw);
      const tl = Math.min(1, raw);
      v.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
      const arc = Math.sin(Math.PI * tl) * (intro < 1 ? 0 : 2.2 * (.5 + delay[i]));
      v.y += arc;
      // calm plane breathes
      const calm = (a.g === 99 ? 1 - tl : 0) + (b.g === 99 ? tl : 0);
      if (calm > 0 && !reduce) v.y += Math.sin(time * .9 + v.x * .45 + v.z * .3) * .16 * calm;
      const g = tl < .5 ? a.g : b.g;
      const target = litGroup >= 0 && g === litGroup ? 1 : 0;
      lit[i] += (target - lit[i]) * (reduce ? 1 : Math.min(1, dt * 8));
      v.y += lit[i] * .55;
      const s = a.s + (b.s - a.s) * tl, syy = a.sy + (b.sy - a.sy) * tl;
      sc.set(s, s * syy, s);
      const w = Math.sin(Math.PI * tl);
      eu.set(spin[i].x * w * .5, spin[i].y * w * .5, spin[i].z * w * .5);
      if (intro < 1) { const k = 1 - tl; eu.set(spin[i].x * k, spin[i].y * k, spin[i].z * k); }
      q.setFromEuler(eu);
      m4.compose(v, q, sc); mesh.setMatrixAt(i, m4);
      const key = (a.k + (b.k - a.k) * tl);
      col.copy(base[i]).lerp(C.sig, Math.max(key, lit[i]));
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;

    // spokes and packets for the six stores
    const hubW = (S.a === 4 ? 1 - S.f : 0) + (S.b === 4 ? S.f : 0);
    spokeMat.opacity = hubW * .8; packets.material.opacity = hubW;
    for (let s = 0; s < 6; s++) {
      const an = s / 6 * Math.PI * 2 + Math.PI / 6, u = reduce ? .5 : (time * .35 + s / 6) % 1;
      m4.makeTranslation(Math.cos(an) * 6.6 * u, .3, Math.sin(an) * 6.6 * u); packets.setMatrixAt(s, m4);
    }
    packets.instanceMatrix.needsUpdate = true;

    // camera: slow drift plus a touch of pointer parallax
    const yaw = Math.PI / 4 + (reduce ? 0 : Math.sin(time * .07) * .12 + sy * .00012) + px * .25;
    const pitch = .58 - py * .08;
    const R = sm ? 60 : 50;
    camera.position.set(Math.cos(yaw) * Math.cos(pitch) * R, Math.sin(pitch) * R + target.y, Math.sin(yaw) * Math.cos(pitch) * R);
    camera.lookAt(target);
    // the model starts beside the portrait, then steps right to make room for each module's text
    const k = smooth(0, H * .9, sy);
    if (sm) camera.setViewOffset(W, H, W * .14, -H * .25, W, H);
    else camera.setViewOffset(W, H, -W * (.16 + .09 * k), -H * (.02 + .02 * (1 - k)), W, H);
    renderer.render(scene, camera);

    // phones and reduced motion rest when nothing moves
    const moving = intro < 1 || Math.abs(ty - sy) > .5 || awake > 0 || calm_on(S);
    if (awake > 0) awake--;
    if (!reduce && (moving || !sm)) requestAnimationFrame(frame);
    else idle = true;
  }
  const calm_on = S => S.a === 2 || S.b === 2 || S.a === 4 || S.b === 4;
  let idle = false;
  const kick = () => { if (idle) { idle = false; last = performance.now(); requestAnimationFrame(frame); } };
  ['scroll', 'pointermove', 'resize'].forEach(ev => addEventListener(ev, kick, { passive: true }));
  document.querySelectorAll('.area, .stores li').forEach(el => el.addEventListener('pointerenter', kick));

  resize();
  addEventListener('load', measure);
  requestAnimationFrame(t => { last = t; canvas.classList.add('on'); frame(t); });
}
