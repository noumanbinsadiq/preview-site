/* noumansadiq.com · portfolio 2026 (v4 = v1 + new content) · no dependencies. Every effect is decoration over content that is already visible without it. */
(function () {
  var d = document, w = window, root = d.documentElement;
  root.classList.add('js');
  var still = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = w.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- v5: light / dark. Follows the device until the toggle is used; the choice is remembered ---------- */
  var mq = w.matchMedia ? w.matchMedia('(prefers-color-scheme: dark)') : null;
  var tbtn = d.querySelector('.theme');
  function applyTheme(t, save) {
    root.setAttribute('data-theme', t);
    if (save) { root.setAttribute('data-theme-set', '1'); try { localStorage.setItem('ns-theme', t); } catch (e) {} }
    d.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', t === 'dark' ? '#0E0D0B' : '#F7F5F0'); });
    if (tbtn) { tbtn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); tbtn.setAttribute('aria-label', t === 'dark' ? 'Light mode' : 'Dark mode'); }
    var ev; try { ev = new Event('ns-theme'); } catch (e) { ev = d.createEvent('Event'); ev.initEvent('ns-theme', false, false); }
    root.dispatchEvent(ev);
  }
  if (!root.getAttribute('data-theme')) root.setAttribute('data-theme', mq && mq.matches ? 'dark' : 'light');
  applyTheme(root.getAttribute('data-theme'), false);
  if (tbtn) tbtn.addEventListener('click', function () { applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); });
  if (mq) {
    var follow = function (e) { if (!root.getAttribute('data-theme-set')) applyTheme(e.matches ? 'dark' : 'light', false); };
    if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
  }

  /* header hairline once the page moves */
  var top = d.querySelector('.top');
  function onScrollHead() { if (top) top.classList.toggle('scrolled', w.scrollY > 8); }
  w.addEventListener('scroll', onScrollHead, { passive: true }); onScrollHead();

  /* ---------- the octagon field ----------
     Evolved from the old site's network canvas (gold pulse travelling along edges).
     Here the lattice is a truncated-square tiling: octagons on a square grid, squares in the gaps.
     Gold pulses walk the octagon edges and sometimes cross to the neighbour that shares the edge. */
  function Field(host) {
    var c = d.createElement('canvas'), x = c.getContext('2d');
    host.appendChild(c);
    var W, H, dpr, side, R, ap, pitch, cols, rows, base, pulses = [], pointer = { x: -999, y: -999 }, run = false, raf = 0, t0 = performance.now();
    /* v5: one colour for the whole field, the gold of the dot beside the N in the logo */
    var GOLD = '#C9A84C', DARK = false;
    function readTheme() { DARK = root.getAttribute('data-theme') === 'dark'; var g = getComputedStyle(root).getPropertyValue('--c-gold').trim(); if (g) GOLD = g; }
    readTheme();
    var K = Math.PI / 180;
    function vert(cx, cy, k) { var a = (-22.5 + 45 * k) * K; return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; }
    function center(i, j) { return [i * pitch + (j % 2 ? 0 : 0), j * pitch]; }
    function size() {
      var r = host.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(w.devicePixelRatio || 1, 2);
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
      side = W < 700 ? 22 : 32;
      R = side / (2 * Math.sin(22.5 * K)); ap = R * Math.cos(22.5 * K); pitch = 2 * ap;
      cols = Math.ceil(W / pitch) + 2; rows = Math.ceil(H / pitch) + 2;
      base = d.createElement('canvas'); base.width = c.width; base.height = c.height;
      var b = base.getContext('2d'); b.scale(dpr, dpr);
      /* each octagon drawn on its own, slightly inset, so no square gaps or graph-paper lines appear */
      b.strokeStyle = GOLD; b.globalAlpha = DARK ? 0.16 : 0.3; b.lineWidth = 1;
      for (var i = -1; i < cols; i++) for (var j = -1; j < rows; j++) { oct(b, i * pitch, j * pitch, .84); b.stroke(); }
      pulses = []; var n = W < 700 ? 4 : 7; for (var p = 0; p < n; p++) pulses.push(newPulse());
      if (still) paintStill();
    }
    function oct(g, cx, cy, sc) { sc = sc || 1; g.beginPath(); for (var k = 0; k < 8; k++) { var v = vert(cx, cy, k); v = [cx + (v[0] - cx) * sc, cy + (v[1] - cy) * sc]; k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]); } g.closePath(); }
    function newPulse() {
      return { i: Math.floor(Math.random() * cols), j: Math.floor(Math.random() * rows), u: Math.random() * 8, dir: Math.random() < .5 ? 1 : -1, sp: 1.1 + Math.random() * .9, trail: [] };
    }
    function pos(p) {
      var cx = p.i * pitch, cy = p.j * pitch, k = Math.floor(p.u) % 8, f = p.u - Math.floor(p.u);
      var a = vert(cx, cy, k), b = vert(cx, cy, (k + 1) % 8);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    function step(p, dt) {
      var before = Math.floor(p.u);
      p.u += p.dir * p.sp * dt;
      if (p.u < 0) p.u += 8; if (p.u >= 8) p.u -= 8;
      var now = Math.floor(p.u);
      if (now !== before) {
        /* entered a new edge; flat edges 0,2,4,6 are shared with the orthogonal neighbour */
        if (now % 2 === 0 && Math.random() < .4) {
          var f = p.u - now, di = [1, 0, -1, 0][now / 2], dj = [0, -1, 0, 1][now / 2];
          p.i += di; p.j += dj; p.u = ((now + 4) % 8) + (1 - f) - 1e-6; p.dir *= -1;
          if (p.i < -1 || p.j < -1 || p.i > cols || p.j > rows) { var q = newPulse(); p.i = q.i; p.j = q.j; }
        }
      }
      p.trail.push(pos(p)); if (p.trail.length > 26) p.trail.shift();
    }
    function frame(t) {
      if (!run) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min((t - t0) / 1000, .05); t0 = t;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(base, 0, 0);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* slow diagonal tide of gold wash */
      var ts = t / 1000;
      for (var i = -1; i < cols; i++) for (var j = -1; j < rows; j++) {
        var cx = i * pitch, cy = j * pitch, wv = Math.sin(ts * .35 + (cx * .6 + cy) * .006);
        var dx = cx - pointer.x, dy = cy - pointer.y, dd = Math.sqrt(dx * dx + dy * dy), near = Math.max(0, 1 - dd / 190);
        if (wv > .93) { oct(x, cx, cy, .84); x.globalAlpha = (wv - .93) * (DARK ? 1.1 : 1.6); x.fillStyle = GOLD; x.fill(); }
        if (near > 0) { oct(x, cx, cy, .84); x.globalAlpha = near * .75; x.strokeStyle = GOLD; x.lineWidth = 1.2; x.stroke(); }
      }
      x.lineCap = 'round'; x.lineJoin = 'round';
      for (var p = 0; p < pulses.length; p++) {
        var P = pulses[p]; step(P, dt);
        var tr = P.trail; if (tr.length < 2) continue;
        for (var s = 1; s < tr.length; s++) {
          var ax = tr[s - 1][0], ay = tr[s - 1][1], bx = tr[s][0], by = tr[s][1];
          if (Math.abs(ax - bx) > pitch || Math.abs(ay - by) > pitch) continue;
          x.globalAlpha = s / tr.length * .9; x.strokeStyle = GOLD; x.lineWidth = 2;
          x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
        }
        var h = tr[tr.length - 1]; x.globalAlpha = 1; x.fillStyle = GOLD; x.beginPath(); x.arc(h[0], h[1], 2.6, 0, 7); x.fill();
      }
      x.globalAlpha = 1;
    }
    function paintStill() {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(base, 0, 0);
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = GOLD; x.globalAlpha = DARK ? .14 : .22;
      for (var n = 0; n < 9; n++) { oct(x, Math.floor(Math.random() * cols) * pitch, Math.floor(Math.random() * rows) * pitch, .84); x.fill(); }
      x.globalAlpha = 1;
    }
    size();
    var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    root.addEventListener('ns-theme', function () { readTheme(); size(); });
    if (still) return;
    if (finePointer) host.parentElement.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; });
    if (finePointer) host.parentElement.addEventListener('pointerleave', function () { pointer.x = pointer.y = -999; });
    new IntersectionObserver(function (es) {
      var vis = es[0].isIntersecting;
      if (vis && !run) { run = true; t0 = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!vis && run) { run = false; cancelAnimationFrame(raf); }
    }).observe(host);
    d.addEventListener('visibilitychange', function () { if (d.hidden) { run = false; cancelAnimationFrame(raf); } else if (!run) { run = true; t0 = performance.now(); raf = requestAnimationFrame(frame); } });
  }
  d.querySelectorAll('.field').forEach(function (h) { try { Field(h); } catch (e) { /* decoration only */ } });

  /* ---------- the creed fills in as it is read ---------- */
  var creed = d.querySelector('.creed');
  var words = [];
  if (creed) {
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            var s = d.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); words.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(creed);
  }
  /* ---------- the eras rail draws with the scroll ---------- */
  var rail = d.querySelector('.track');
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = w.innerHeight;
      if (words.length) {
        var r = creed.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
        var n = Math.round(p * words.length);
        for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n);
      }
      if (rail) {
        var rr = rail.getBoundingClientRect();
        var q = Math.min(1, Math.max(0, (vh - rr.top) / (vh * .6)));
        rail.style.setProperty('--p', q.toFixed(3));
      }
    });
  }
  if (!still) { w.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }

  /* ---------- index rows: a peek of the real product follows the cursor ---------- */
  var peek = d.querySelector('.peek');
  if (peek && finePointer && !still) {
    var img = peek.querySelector('img'), px = 0, py = 0, tx = 0, ty = 0, loop = 0;
    var follow = function () { px += (tx - px) * .18; py += (ty - py) * .18; peek.style.setProperty('--x', px + 'px'); peek.style.setProperty('--y', py + 'px'); loop = requestAnimationFrame(follow); };
    d.querySelectorAll('[data-peek]').forEach(function (a) {
      a.addEventListener('pointerenter', function (e) { img.src = a.getAttribute('data-peek'); img.alt = ''; tx = px = e.clientX + 24; ty = py = e.clientY - 110; peek.classList.add('on'); cancelAnimationFrame(loop); follow(); });
      a.addEventListener('pointermove', function (e) { tx = e.clientX + 24; ty = e.clientY - 110; });
      a.addEventListener('pointerleave', function () { peek.classList.remove('on'); cancelAnimationFrame(loop); });
    });
  }

  /* ---------- footnotes open their source in a sheet ---------- */
  var sheet = d.querySelector('dialog.sheet');
  if (sheet && sheet.showModal) {
    d.querySelectorAll('.fn a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href').slice(1), ref = d.getElementById(id);
        if (!ref) return;
        e.preventDefault();
        var link = ref.querySelector('a[href^="http"]');
        sheet.querySelector('h2').textContent = 'Source ' + id.replace('ref-', '');
        sheet.querySelector('p').innerHTML = ref.innerHTML;
        var open = sheet.querySelector('.open');
        if (link) { open.href = link.href; open.hidden = false; } else { open.hidden = true; }
        sheet.querySelector('.jump').href = '#' + id;
        sheet.showModal();
      });
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
    sheet.querySelector('.shut').addEventListener('click', function () { sheet.close(); });
    sheet.querySelector('.jump').addEventListener('click', function () { sheet.close(); });
  }

  /* ---------- systems wall filter ---------- */
  var filters = d.querySelectorAll('.filters button');
  if (filters.length) {
    var items = d.querySelectorAll('.wall li'), count = d.querySelector('.count b');
    filters.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-f'), shown = 0;
        filters.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        items.forEach(function (li) { var on = f === 'all' || li.getAttribute('data-c') === f; li.hidden = !on; if (on) shown++; });
        if (count) count.textContent = shown;
      });
    });
  }

  /* ---------- v4: the nine areas open like v1's index rows ---------- */
  d.querySelectorAll('.areas button').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.parentElement, open = !li.classList.contains('open');
      li.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* ---------- v4: the count rises once, when it is first seen ---------- */
  var counters = d.querySelectorAll('[data-count]');
  if (counters.length && !still && 'IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, to = +el.getAttribute('data-count'), t1 = performance.now();
        (function tick(t) { var k = Math.min(1, (t - t1) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); })(t1);
      });
    }, { threshold: .6 });
    counters.forEach(function (el) { el.textContent = '0'; io.observe(el); });
  }

  /* ---------- v4.2: CSS-animated backgrounds run only while on screen ---------- */
  if ('IntersectionObserver' in w) {
    var lio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('live', e.isIntersecting); }); });
    d.querySelectorAll('[data-live]').forEach(function (el) { lio.observe(el); });
  }

  /* ---------- v4.5: the phone bar steps aside while the footer's own ask is on screen ---------- */
  var ask = d.querySelector('.foot .ask');
  if (ask && 'IntersectionObserver' in w) {
    new IntersectionObserver(function (es) { d.body.classList.toggle('at-foot', es[0].isIntersecting); }, { rootMargin: '0px 0px -10% 0px' }).observe(ask);
  }

  /* ---------- v5: the phone bar waits until the hero (or page head) has scrolled away ---------- */
  var heroEl = d.querySelector('.hero, .page-head');
  if (heroEl && 'IntersectionObserver' in w) {
    new IntersectionObserver(function (es) { var e = es[0]; d.body.classList.toggle('dock-on', !e.isIntersecting && e.boundingClientRect.top < 0); }).observe(heroEl);
  } else { d.body.classList.add('dock-on'); }

  /* ---------- v4: thin gold reading-progress line ---------- */
  var bar = d.querySelector('.progress');
  if (bar) {
    var pt = false;
    var prog = function () { pt = false; var h = root.scrollHeight - w.innerHeight; bar.style.setProperty('--sp', h > 0 ? Math.min(1, w.scrollY / h).toFixed(4) : 0); };
    w.addEventListener('scroll', function () { if (!pt) { pt = true; requestAnimationFrame(prog); } }, { passive: true });
    w.addEventListener('resize', prog); prog();
  }
})();

/* ---------- v6: the hero project slider. Autoplays with a gold progress line; pauses on hover, focus, off-screen and hidden tabs;
   arrows, dots, keys and swipe; reduced motion = no autoplay and a plain fade (CSS). ---------- */
(function () {
  var d = document, w = window, sc = d.querySelector('.showcase');
  if (!sc) return;
  var still = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = sc.querySelector('.sc-stage'), slides = [].slice.call(sc.querySelectorAll('.slide'));
  var dots = [].slice.call(sc.querySelectorAll('.sc-dots button')), num = sc.querySelector('.sc-count b'), bar = sc.querySelector('.sc-prog i');
  var n = slides.length, i = 0, DUR = 6500, t = 0, last = 0, hover = false, focus = false, seen = true;
  if (n < 2) return;
  function pad(k) { return (k < 10 ? '0' : '') + k; }
  function prog(p) { if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')'; }
  function show(k, dir) {
    k = (k + n) % n; if (k === i) return;
    stage.classList.toggle('back', dir < 0);
    slides.forEach(function (s, j) {
      var on = j === k;
      s.classList.toggle('is-on', on);
      s.classList.toggle('is-out', j === i);
      if (on) { s.removeAttribute('aria-hidden'); s.inert = false; s.removeAttribute('inert'); }
      else { s.setAttribute('aria-hidden', 'true'); s.inert = true; s.setAttribute('inert', ''); }
    });
    dots.forEach(function (b, j) { if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (num) num.textContent = pad(k + 1);
    i = k; t = 0; prog(0);
  }
  function user(k, dir) { show(k, dir); t = 0; }
  sc.querySelector('.sc-prev').addEventListener('click', function () { user(i - 1, -1); });
  sc.querySelector('.sc-next').addEventListener('click', function () { user(i + 1, 1); });
  dots.forEach(function (b, j) { b.addEventListener('click', function () { user(j, j > i ? 1 : -1); }); });
  sc.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); user(i + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); user(i - 1, -1); }
  });
  /* swipe (touch and pen); a swipe never also follows a link */
  var sx = 0, sy = 0, down = false, swiped = false;
  stage.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; down = true; swiped = false; sx = e.clientX; sy = e.clientY; }, { passive: true });
  stage.addEventListener('pointerup', function (e) {
    if (!down) return; down = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = true; user(dx < 0 ? i + 1 : i - 1, dx < 0 ? 1 : -1); }
  });
  stage.addEventListener('pointercancel', function () { down = false; });
  stage.addEventListener('click', function (e) { if (swiped) { e.preventDefault(); swiped = false; } }, true);
  sc.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
  sc.addEventListener('pointerleave', function () { hover = false; });
  sc.addEventListener('focusin', function () { focus = true; stage.setAttribute('aria-live', 'polite'); });
  sc.addEventListener('focusout', function (e) { if (!sc.contains(e.relatedTarget)) { focus = false; stage.setAttribute('aria-live', 'off'); } });
  if (still) { stage.setAttribute('aria-live', 'polite'); return; }
  if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(sc);
  function tick(now) {
    w.requestAnimationFrame(tick);
    var dt = last ? Math.min(now - last, 100) : 0; last = now;
    if (hover || focus || !seen || d.hidden) return;
    t += dt; prog(Math.min(1, t / DUR));
    if (t >= DUR) show(i + 1, 1);
  }
  w.requestAnimationFrame(tick);
})();
