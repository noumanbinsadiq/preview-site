/* noumansadiq.com · portfolio 2026 · no dependencies. Every effect sits over content that is already visible without it. */
(function () {
  var d = document, w = window, root = d.documentElement;
  var still = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var css = function (v) { return getComputedStyle(root).getPropertyValue(v).trim(); };

  /* ---------- theme toggle (initial theme is set in <head> before paint) ---------- */
  var tbtn = d.querySelector('.theme');
  if (tbtn) {
    var sync = function () { var dark = root.getAttribute('data-theme') === 'dark'; tbtn.setAttribute('aria-pressed', dark ? 'true' : 'false'); tbtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); };
    sync();
    tbtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      var apply = function () { root.setAttribute('data-theme', next); try { localStorage.setItem('ns-theme', next); } catch (e) {} sync(); d.dispatchEvent(new Event('themechange')); };
      if (d.startViewTransition && !still) d.startViewTransition(apply); else apply();
    });
  }

  /* ---------- header: hairline after scroll, light-on-dark while over the stage ---------- */
  var top = d.querySelector('.top'), hero = d.querySelector('.hero');
  var onHead = function () { if (top) top.classList.toggle('scrolled', w.scrollY > 8); };
  w.addEventListener('scroll', onHead, { passive: true }); onHead();
  if (top && hero) {
    var over = function () { top.classList.toggle('over', hero.getBoundingClientRect().bottom > 68); };
    w.addEventListener('scroll', over, { passive: true }); over();
  }

  /* ---------- scroll progress (CSS scroll timeline where supported) ---------- */
  var prog = d.querySelector('.progress');
  if (prog && !(w.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()')) && !still) {
    var setP = function () { var h = root.scrollHeight - w.innerHeight; prog.style.transform = 'scaleX(' + (h > 0 ? w.scrollY / h : 0) + ')'; };
    w.addEventListener('scroll', setP, { passive: true }); setP();
  }

  /* ---------- custom cursor + magnetic buttons (desktop pointer only) ---------- */
  if (fine && !still) {
    var cur = d.createElement('div'); cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<i></i><b></b>'; d.body.appendChild(cur);
    var cx = -100, cy = -100, tx = -100, ty = -100;
    w.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() { cx += (tx - cx) * .22; cy += (ty - cy) * .22; cur.style.setProperty('--cx', cx + 'px'); cur.style.setProperty('--cy', cy + 'px'); requestAnimationFrame(loop); })();
    d.addEventListener('pointerover', function (e) { if (e.target.closest('a,button,summary,input,[data-cursor]')) cur.classList.add('on'); });
    d.addEventListener('pointerout', function (e) { if (e.target.closest('a,button,summary,input,[data-cursor]')) cur.classList.remove('on'); });
    d.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .25) + 'px'); b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .35) + 'px'); });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* ---------- the octagon field (truncated-square tiling, gold pulses walk its edges) ---------- */
  function Field(host) {
    var c = d.createElement('canvas'), x = c.getContext('2d'); host.appendChild(c);
    var dark = host.hasAttribute('data-dark');
    var W, H, dpr, R, pitch, cols, rows, base, pulses = [], ptr = { x: -999, y: -999 }, run = false, raf = 0, t0 = 0, K = Math.PI / 180, INK, GOLD, GOLDI;
    function colors() { INK = dark ? '#F2EFE9' : css('--c-ink'); GOLD = css('--c-gold') || '#C9A84C'; GOLDI = dark ? GOLD : (css('--c-gold-ink') || '#8A6B1F'); }
    function vert(cx, cy, k) { var a = (-22.5 + 45 * k) * K; return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; }
    function oct(g, cx, cy) { g.beginPath(); for (var k = 0; k < 8; k++) { var v = vert(cx, cy, k); k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]); } g.closePath(); }
    function newPulse() { return { i: Math.floor(Math.random() * cols), j: Math.floor(Math.random() * rows), u: Math.random() * 8, dir: Math.random() < .5 ? 1 : -1, sp: 1.1 + Math.random() * .9, trail: [] }; }
    function size() {
      colors();
      var r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(w.devicePixelRatio || 1, 2);
      c.width = W * dpr; c.height = H * dpr;
      var side = W < 700 ? 22 : 32; R = side / (2 * Math.sin(22.5 * K)); pitch = 2 * R * Math.cos(22.5 * K);
      cols = Math.ceil(W / pitch) + 2; rows = Math.ceil(H / pitch) + 2;
      base = d.createElement('canvas'); base.width = c.width; base.height = c.height;
      var b = base.getContext('2d'); b.scale(dpr, dpr); b.strokeStyle = INK; b.globalAlpha = dark ? .07 : .085; b.lineWidth = 1;
      for (var i = -1; i < cols; i++) for (var j = -1; j < rows; j++) { oct(b, i * pitch, j * pitch); b.stroke(); }
      pulses = []; for (var p = 0, n = W < 700 ? 4 : 7; p < n; p++) pulses.push(newPulse());
      paintBase(); if (still) paintStill();
    }
    function pos(p) { var cx = p.i * pitch, cy = p.j * pitch, k = Math.floor(p.u) % 8, f = p.u - Math.floor(p.u), a = vert(cx, cy, k), b = vert(cx, cy, (k + 1) % 8); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
    function step(p, dt) {
      var before = Math.floor(p.u); p.u += p.dir * p.sp * dt; if (p.u < 0) p.u += 8; if (p.u >= 8) p.u -= 8;
      var now = Math.floor(p.u);
      if (now !== before && now % 2 === 0 && Math.random() < .4) {
        var f = p.u - now; p.i += [1, 0, -1, 0][now / 2]; p.j += [0, -1, 0, 1][now / 2]; p.u = ((now + 4) % 8) + (1 - f) - 1e-6; p.dir *= -1;
        if (p.i < -1 || p.j < -1 || p.i > cols || p.j > rows) { var q = newPulse(); p.i = q.i; p.j = q.j; }
      }
      p.trail.push(pos(p)); if (p.trail.length > 26) p.trail.shift();
    }
    function paintBase() { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(base, 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function frame(t) {
      if (!run) return; raf = requestAnimationFrame(frame);
      var dt = Math.min((t - t0) / 1000, .05); t0 = t; paintBase();
      var ts = t / 1000;
      for (var i = -1; i < cols; i++) for (var j = -1; j < rows; j++) {
        var cx = i * pitch, cy = j * pitch, wv = Math.sin(ts * .35 + (cx * .6 + cy) * .006);
        var dx = cx - ptr.x, dy = cy - ptr.y, near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 190);
        if (wv > .93) { oct(x, cx, cy); x.globalAlpha = (wv - .93) * (dark ? .9 : 1.6); x.fillStyle = GOLD; x.fill(); }
        if (near > 0) { oct(x, cx, cy); x.globalAlpha = near * .75; x.strokeStyle = GOLDI; x.lineWidth = 1.2; x.stroke(); }
      }
      x.lineCap = 'round';
      for (var p = 0; p < pulses.length; p++) {
        var P = pulses[p]; step(P, dt); var tr = P.trail; if (tr.length < 2) continue;
        for (var s = 1; s < tr.length; s++) {
          if (Math.abs(tr[s - 1][0] - tr[s][0]) > pitch || Math.abs(tr[s - 1][1] - tr[s][1]) > pitch) continue;
          x.globalAlpha = s / tr.length * .9; x.strokeStyle = GOLD; x.lineWidth = 2; x.beginPath(); x.moveTo(tr[s - 1][0], tr[s - 1][1]); x.lineTo(tr[s][0], tr[s][1]); x.stroke();
        }
        var h = tr[tr.length - 1]; x.globalAlpha = 1; x.fillStyle = GOLDI; x.beginPath(); x.arc(h[0], h[1], 2.6, 0, 7); x.fill();
      }
      x.globalAlpha = 1;
    }
    function paintStill() { x.fillStyle = GOLD; x.globalAlpha = .2; for (var n = 0; n < 9; n++) { oct(x, Math.floor(Math.random() * cols) * pitch, Math.floor(Math.random() * rows) * pitch); x.fill(); } x.globalAlpha = 1; }
    size();
    var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    d.addEventListener('themechange', size);
    if (still) return;
    if (fine) { var par = host.parentElement; par.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; }); par.addEventListener('pointerleave', function () { ptr.x = ptr.y = -999; }); }
    var go = function (on) { if (on && !run) { run = true; t0 = performance.now(); raf = requestAnimationFrame(frame); } else if (!on && run) { run = false; cancelAnimationFrame(raf); } };
    new IntersectionObserver(function (es) { go(es[0].isIntersecting && !d.hidden); }).observe(host);
    d.addEventListener('visibilitychange', function () { if (d.hidden) go(false); });
  }
  d.querySelectorAll('.field').forEach(function (h) { try { Field(h); } catch (e) {} });

  /* ---------- hero: slow gold shimmer over the dust, and a little parallax ---------- */
  var shim = d.querySelector('.shimmer');
  if (shim && !still) {
    var sc = d.createElement('canvas'), sx = sc.getContext('2d'); shim.appendChild(sc);
    var SW, SH, sd, specks = [], srun = false;
    var ssize = function () {
      var r = shim.getBoundingClientRect(); SW = r.width; SH = r.height; sd = Math.min(w.devicePixelRatio || 1, 2);
      sc.width = SW * sd; sc.height = SH * sd; sc.style.width = SW + 'px'; sc.style.height = SH + 'px';
      var mobile = SW < 900, cxp = mobile ? .5 : .62, cyp = mobile ? .3 : .45, rx = mobile ? .5 : .26, ry = mobile ? .32 : .42;
      specks = []; for (var i = 0; i < (mobile ? 60 : 130); i++) { var a = Math.random() * 6.283, rr = Math.sqrt(Math.random()); specks.push({ x: (cxp + Math.cos(a) * rr * rx) * SW, y: (cyp + Math.sin(a) * rr * ry) * SH, r: .6 + Math.random() * 1.5, ph: Math.random() * 6.283, sp: .6 + Math.random() * 1.6, dr: (Math.random() - .5) * 6 }); }
    };
    ssize(); w.addEventListener('resize', ssize);
    var sframe = function (t) {
      if (!srun) return; requestAnimationFrame(sframe);
      sx.setTransform(sd, 0, 0, sd, 0, 0); sx.clearRect(0, 0, SW, SH); var ts = t / 1000;
      for (var i = 0; i < specks.length; i++) {
        var s = specks[i], a = Math.max(0, Math.sin(ts * s.sp + s.ph)); if (a < .15) continue;
        sx.globalAlpha = a * .85; sx.fillStyle = '#E8C766'; sx.beginPath(); sx.arc(s.x + Math.sin(ts * .3 + s.ph) * s.dr, s.y - ((ts * 4 * s.sp) % 40), s.r, 0, 7); sx.fill();
      }
    };
    new IntersectionObserver(function (es) { var on = es[0].isIntersecting; if (on && !srun) { srun = true; requestAnimationFrame(sframe); } else if (!on) srun = false; }).observe(shim);
    var img = d.querySelector('.hero .shot img');
    if (img) w.addEventListener('scroll', function () { if (w.scrollY < w.innerHeight * 1.2) img.style.setProperty('--py', (w.scrollY * .18) + 'px'); }, { passive: true });
  }

  /* ---------- count-up for the monument ---------- */
  d.querySelectorAll('[data-count]').forEach(function (el) {
    var to = +el.getAttribute('data-count'); if (still || !('IntersectionObserver' in w)) return;
    el.textContent = '0';
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var t0 = performance.now(), dur = 1600;
      (function tick(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(tick); })(t0);
    }, { threshold: .4 });
    io.observe(el);
  });

  /* ---------- the creed fills in as it is read; the eras rail draws ---------- */
  var creed = d.querySelector('.creed'), words = [];
  if (creed) (function walk(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) { var fr = d.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(function (p) { if (!p) return; if (/^\s+$/.test(p)) { fr.appendChild(d.createTextNode(p)); return; } var s = d.createElement('span'); s.className = 'w'; s.textContent = p; fr.appendChild(s); words.push(s); }); n.parentNode.replaceChild(fr, n); }
      else if (n.nodeType === 1) walk(n);
    });
  })(creed);
  var rail = d.querySelector('.track'), tick2 = false;
  function onScroll() {
    if (tick2) return; tick2 = true;
    requestAnimationFrame(function () {
      tick2 = false; var vh = w.innerHeight;
      if (words.length) { var r = creed.getBoundingClientRect(), p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35))), n = Math.round(p * words.length); for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n); }
      if (rail) { var rr = rail.getBoundingClientRect(); rail.style.setProperty('--p', Math.min(1, Math.max(0, (vh - rr.top) / (vh * .6))).toFixed(3)); }
    });
  }
  if (!still) { w.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }

  /* ---------- nine categories: one open at a time ---------- */
  var cats = d.querySelectorAll('.cat');
  cats.forEach(function (li) {
    var b = li.querySelector('button'), body = li.querySelector('.body');
    if (!li.classList.contains('open')) body.setAttribute('inert', '');
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      cats.forEach(function (o) { o.classList.remove('open'); o.querySelector('button').setAttribute('aria-expanded', 'false'); o.querySelector('.body').setAttribute('inert', ''); });
      if (open) { li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); body.removeAttribute('inert'); }
    });
  });

  /* ---------- the full index: search + category + status ---------- */
  var items = d.querySelectorAll('.item');
  if (items.length) {
    var q = d.querySelector('.search'), cnt = d.querySelector('.count b'), empty = d.querySelector('.empty');
    var state = { c: 'all', s: 'all', q: '' };
    var params = new URLSearchParams(location.search);
    if (params.get('c')) state.c = params.get('c');
    if (params.get('s')) state.s = params.get('s');
    var paint = function () {
      var n = 0, qq = state.q.toLowerCase();
      items.forEach(function (it) {
        var ok = (state.c === 'all' || it.dataset.c === state.c) && (state.s === 'all' || it.dataset.s === state.s) && (!qq || it.dataset.t.indexOf(qq) > -1);
        it.hidden = !ok; if (ok) n++;
      });
      if (cnt) cnt.textContent = n; if (empty) empty.hidden = n !== 0;
      d.querySelectorAll('[data-fc]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.fc === state.c ? 'true' : 'false'); });
      d.querySelectorAll('[data-fs]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.fs === state.s ? 'true' : 'false'); });
      var u = new URL(location.href); state.c === 'all' ? u.searchParams.delete('c') : u.searchParams.set('c', state.c); state.s === 'all' ? u.searchParams.delete('s') : u.searchParams.set('s', state.s); history.replaceState(null, '', u);
    };
    d.querySelectorAll('[data-fc]').forEach(function (b) { b.addEventListener('click', function () { state.c = b.dataset.fc; paint(); }); });
    d.querySelectorAll('[data-fs]').forEach(function (b) { b.addEventListener('click', function () { state.s = b.dataset.fs; paint(); }); });
    if (q) q.addEventListener('input', function () { state.q = q.value.trim(); paint(); });
    paint();
  }

  /* ---------- footnotes open their source in a sheet ---------- */
  var sheet = d.querySelector('dialog.sheet');
  if (sheet && sheet.showModal) {
    d.querySelectorAll('.fn a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href').slice(1), ref = d.getElementById(id); if (!ref) return; e.preventDefault();
        var link = ref.querySelector('a[href^="http"]');
        sheet.querySelector('h2').textContent = 'Source ' + id.replace('ref-', '');
        sheet.querySelector('p').innerHTML = ref.innerHTML;
        var open = sheet.querySelector('.open'); if (link) { open.href = link.href; open.hidden = false; } else open.hidden = true;
        sheet.querySelector('.jump').href = '#' + id; sheet.showModal();
      });
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
    sheet.querySelector('.shut').addEventListener('click', function () { sheet.close(); });
    sheet.querySelector('.jump').addEventListener('click', function () { sheet.close(); });
  }

  /* ---------- desk clock ---------- */
  var clocks = d.querySelectorAll('[data-clock]');
  if (clocks.length && w.Intl) {
    var fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
    var tk = function () { var s = fmt.format(new Date()); clocks.forEach(function (c) { c.textContent = s; }); };
    tk(); setInterval(tk, 15000);
  }
})();
