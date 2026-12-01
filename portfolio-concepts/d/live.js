// Concept D: the live site's three.js network (ported from nextjs-site/src/components/HeroCanvas.tsx) for the hero and
// the footer (full strength) and, in ink and very faint, behind the paper middle; plus the live line-mask reveals and
// the hero work showcase. Each network runs only while on screen; nothing moves for reduced motion; phones get fewer points.
import * as THREE from './three.module.min.js';

const d = document, w = window;
const still = w.matchMedia('(prefers-reduced-motion: reduce)').matches;

const phone = w.innerWidth < 700;
function net(wrap) {
  if (still) return;
  const ink = wrap.classList.contains('ink');
  const INK = ink ? 0x121210 : 0xf2efe9;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, wrap.clientWidth / wrap.clientHeight, 1, 2000);
  camera.position.z = 420;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(w.devicePixelRatio, phone || ink ? 1 : 1.5));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  wrap.appendChild(renderer.domElement);
  const N = ink ? (phone ? 120 : 300) : (phone ? 220 : 380);
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const phi = Math.acos(2 * Math.random() - 1), th = Math.random() * Math.PI * 2, r = 200 + Math.random() * 90;
    pos[i * 3] = r * Math.sin(phi) * Math.cos(th); pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(th) * 0.65; pos[i * 3 + 2] = r * Math.cos(phi);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: INK, size: ink ? 1.4 : 1.6, transparent: true, opacity: ink ? 0.28 : 0.35 })));
  const lp = [], MAXD = 62;
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
    const dx = pos[a * 3] - pos[b * 3], dy = pos[a * 3 + 1] - pos[b * 3 + 1], dz = pos[a * 3 + 2] - pos[b * 3 + 2];
    if (Math.sqrt(dx * dx + dy * dy + dz * dz) < MAXD) lp.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3));
  scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: ink ? 0.09 : 0.10 })));
  // three gold pulses travelling between points (the live hero has one)
  const pulses = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 8), new THREE.MeshBasicMaterial({ color: ink ? 0xa8872e : 0xc9a84c }));
    scene.add(m); return { m, a: 0, b: 1, t: Math.random() };
  });
  const pick = p => { p.a = Math.floor(Math.random() * N); p.b = Math.floor(Math.random() * N); p.t = 0; };
  pulses.forEach(pick);
  let mx = 0, my = 0;
  w.addEventListener('mousemove', e => { mx = (e.clientX / w.innerWidth - 0.5) * 2; my = (e.clientY / w.innerHeight - 0.5) * 2; }, { passive: true });
  let raf = 0, run = false, tick = 0;
  function frame() {
    if (!run) return;
    raf = requestAnimationFrame(frame);
    if (phone && (tick++ & 1)) return;   // phones: half the frames
    scene.rotation.y += 0.0009;
    scene.rotation.x += (my * 0.035 - scene.rotation.x) * 0.03;
    scene.rotation.z += (mx * 0.02 - scene.rotation.z) * 0.03;
    for (const p of pulses) {
      p.t += 0.008; if (p.t >= 1) pick(p);
      p.m.position.set(pos[p.a * 3] + (pos[p.b * 3] - pos[p.a * 3]) * p.t, pos[p.a * 3 + 1] + (pos[p.b * 3 + 1] - pos[p.a * 3 + 1]) * p.t, pos[p.a * 3 + 2] + (pos[p.b * 3 + 2] - pos[p.a * 3 + 2]) * p.t);
    }
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !run) { run = true; frame(); }
    else if (!e.isIntersecting && run) { run = false; cancelAnimationFrame(raf); }
  }).observe(wrap);
  w.addEventListener('resize', () => { camera.aspect = wrap.clientWidth / wrap.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(wrap.clientWidth, wrap.clientHeight); });
}
d.querySelectorAll('.cv-net').forEach(el => { try { net(el); } catch (e) { /* decoration only */ } });

// reveals: hero runs at once, the rest when scrolled to
const hero = d.querySelector('.lvhero');
requestAnimationFrame(() => hero && hero.classList.add('in'));
const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in', 'on'); rio.unobserve(e.target); } }), { threshold: 0.25 });
d.querySelectorAll('.lvfoot .lv-mask, .lvfoot .lv-up, .lvrule').forEach(el => rio.observe(el));

// header hairline once the page moves; the phone bar steps aside at the footer
const head = d.querySelector('.lvh');
const onS = () => head && head.classList.toggle('scrolled', w.scrollY > 8);
w.addEventListener('scroll', onS, { passive: true }); onS();
const foot = d.querySelector('.lvfoot .disp');
if (foot) new IntersectionObserver(([e]) => d.body.classList.toggle('at-foot', e.isIntersecting)).observe(foot);

// hero work showcase: framed screenshots stack and cycle; tabs pick one; pauses on hover, focus or off screen.
const show = d.querySelector('.lvshow');
if (show) {
  const sl = [...show.querySelectorAll('.sl')], tb = [...show.querySelectorAll('.tabs button')], n = sl.length, DUR = 4600;
  const wide = w.matchMedia('(min-width: 901px)');
  let cur = 0, timer = 0, held = false, seen = true;
  show.style.setProperty('--dur', DUR + 'ms');
  function go(i) {
    const prev = cur; cur = (i + n) % n;
    sl.forEach((el, k) => {
      const r = (k - cur + n) % n;
      el.className = 'sl' + (r === 0 ? ' p0' : r === 1 ? ' p1' : r === 2 ? ' p2' : '') + (k === prev && k !== cur ? ' out' : '');
      el.querySelector('a').tabIndex = r === 0 ? 0 : -1;
    });
    setTimeout(() => sl[prev] && sl[prev].classList.remove('out'), 700);
    tb.forEach((b, k) => { b.removeAttribute('aria-current'); if (k === cur) { void b.offsetWidth; b.setAttribute('aria-current', 'true'); } });
  }
  function plan() {
    clearTimeout(timer);
    const live = wide.matches && !still && !held && seen && !d.hidden;
    show.classList.toggle('held', !live); show.classList.toggle('still', still);
    if (live) timer = setTimeout(() => { go(cur + 1); plan(); }, DUR);
  }
  tb.forEach((b, k) => b.addEventListener('click', () => { go(k); plan(); }));
  show.addEventListener('mouseenter', () => { held = true; plan(); });
  show.addEventListener('mouseleave', () => { held = false; go(cur); plan(); });
  show.addEventListener('focusin', () => { held = true; plan(); });
  show.addEventListener('focusout', () => { held = false; plan(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; plan(); }).observe(show);
  d.addEventListener('visibilitychange', plan);
  wide.addEventListener('change', plan);
  go(0); plan();
}
