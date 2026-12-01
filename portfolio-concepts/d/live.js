// Concept D, round 3: theme toggle, hero reveal, the work slider, the middle's gold light (runs only while on screen).
(function () {
  var d = document, w = window, root = d.documentElement;
  var still = w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- theme: device setting unless the visitor picked one (saved) ----
  var tbtn = d.querySelector('.lv-theme');
  function paintBtn() {
    var dark = root.getAttribute('data-theme') === 'dark';
    if (!tbtn) return;
    tbtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    tbtn.setAttribute('aria-label', dark ? 'Light theme' : 'Dark theme');
  }
  function setTheme(t, save) {
    root.setAttribute('data-theme', t); paintBtn();
    if (save) { try { localStorage.setItem('ns-theme', t); } catch (e) { /* private mode */ } }
  }
  paintBtn();
  if (tbtn) tbtn.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); });
  var mq = w.matchMedia('(prefers-color-scheme: dark)');
  var onMq = function (e) { var saved = null; try { saved = localStorage.getItem('ns-theme'); } catch (x) {} if (!saved) setTheme(e.matches ? 'dark' : 'light', false); };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);

  // ---- reveals ----
  var hero = d.querySelector('.lvhero');
  requestAnimationFrame(function () { hero && hero.classList.add('in'); });
  var rio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }); }, { threshold: 0.25 });
  d.querySelectorAll('.lvfoot .lv-mask, .lvfoot .lv-up').forEach(function (el) { rio.observe(el); });
  var head = d.querySelector('.lvh');
  var onS = function () { head && head.classList.toggle('scrolled', w.scrollY > 8); };
  w.addEventListener('scroll', onS, { passive: true }); onS();
  var foot = d.querySelector('.lvfoot .disp');
  if (foot) new IntersectionObserver(function (es) { d.body.classList.toggle('at-foot', es[0].isIntersecting); }).observe(foot);

  // ---- the middle's gold light: animate only while the middle is on screen ----
  var mid = d.querySelector('.lvmid');
  if (mid && !still) new IntersectionObserver(function (es) { mid.classList.toggle('run', es[0].isIntersecting); }).observe(mid);

  // ---- work slider ----
  var sl = d.querySelector('.lvslider');
  if (!sl) return;
  var slides = [].slice.call(sl.querySelectorAll('.slide')), dots = [].slice.call(sl.querySelectorAll('.dot'));
  var n = slides.length, cur = 0, DUR = 5200, bar = sl.querySelector('.bar i'), count = sl.querySelector('.count b');
  var hover = false, focus = false, seen = true;
  sl.style.setProperty('--dur', DUR + 'ms');
  function pos(k) { var r = ((k - cur) % n + n) % n; if (r > n / 2) r -= n; return r; }
  function go(i) {
    cur = ((i % n) + n) % n;
    slides.forEach(function (el, k) {
      var p = pos(k);
      el.setAttribute('data-pos', Math.abs(p) <= 2 ? String(p) : 'far');
      el.setAttribute('aria-hidden', p === 0 ? 'false' : 'true');
      el.querySelector('a').tabIndex = p === 0 ? 0 : -1;
    });
    dots.forEach(function (b, k) { if (k === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (count) count.textContent = (cur + 1 < 10 ? '0' : '') + (cur + 1);
    restart();
  }
  function restart() { sl.classList.remove('play'); void bar.offsetWidth; state(); }
  function state() {
    var auto = !still && seen && !d.hidden;
    sl.classList.toggle('play', auto);
    sl.classList.toggle('paused', hover || focus);
  }
  bar.addEventListener('animationend', function () { go(cur + 1); });
  sl.querySelector('.prev').addEventListener('click', function () { go(cur - 1); });
  sl.querySelector('.next').addEventListener('click', function () { go(cur + 1); });
  dots.forEach(function (b, k) { b.addEventListener('click', function () { go(k); }); });
  sl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
  });
  sl.addEventListener('mouseenter', function () { hover = true; state(); });
  sl.addEventListener('mouseleave', function () { hover = false; state(); });
  sl.addEventListener('focusin', function () { focus = true; state(); });
  sl.addEventListener('focusout', function () { focus = false; state(); });
  new IntersectionObserver(function (es) { seen = es[0].isIntersecting; state(); }).observe(sl);
  // phones: the bottom bar shows only once the slider has scrolled out of view
  new IntersectionObserver(function (es) { d.body.classList.toggle('dock-on', !es[0].isIntersecting && es[0].boundingClientRect.top < 0); }).observe(sl);
  d.addEventListener('visibilitychange', state);
  // swipe / drag; a tap on a side slide brings it to the centre
  var vp = sl.querySelector('.viewport'), x0 = null, moved = 0;
  vp.addEventListener('pointerdown', function (e) { x0 = e.clientX; moved = 0; sl.classList.add('drag'); });
  w.addEventListener('pointermove', function (e) { if (x0 !== null) moved = e.clientX - x0; });
  w.addEventListener('pointerup', function () {
    if (x0 === null) return;
    sl.classList.remove('drag');
    if (Math.abs(moved) > 45) go(cur + (moved < 0 ? 1 : -1));
    x0 = null;
  });
  slides.forEach(function (el, k) {
    el.querySelector('a').addEventListener('click', function (e) {
      if (Math.abs(moved) > 8 || pos(k) !== 0) { e.preventDefault(); if (pos(k) !== 0 && Math.abs(moved) <= 8) go(k); }
    });
  });
  go(0);
})();
