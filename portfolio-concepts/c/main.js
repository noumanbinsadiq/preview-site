/* Concept C, The Private Office: slow inertial scroll, mask reveals, portrait parallax, pinned horizontal gallery. */
(function () {
  var root = document.documentElement;
  var still = root.classList.contains('still');
  var hero = document.querySelector('.hero');
  var nav = document.querySelector('.nav');
  var figure = document.querySelector('.figure');
  var backdrop = document.querySelector('.backdrop');
  var work = document.querySelector('.work');
  var track = document.getElementById('track');
  var bar = document.getElementById('bar');
  var trackWrap = document.querySelector('.track-wrap');

  // Load reveal of the hero
  function go() {
    hero.classList.add('loaded');
    hero.querySelector('.display').classList.add('in');
    setTimeout(function () { hero.classList.add('settled'); }, 2700);
  }
  if (still) { hero.classList.add('loaded'); }
  else if (document.readyState === 'complete') requestAnimationFrame(go);
  else window.addEventListener('load', function () { requestAnimationFrame(go); });
  // never leave the hero hidden
  setTimeout(function () { if (!hero.classList.contains('loaded')) go(); }, 1800);

  // Scroll reveals
  var targets = document.querySelectorAll('.reveal, .stops li, .creed-line .ln, .ask-h .ln');
  if ('IntersectionObserver' in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
  }

  // Smooth inertial scroll
  var lenis = null;
  if (!still && window.Lenis && matchMedia('(pointer: fine)').matches) {
    lenis = new Lenis({ duration: 1.35, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var id = a.getAttribute('href');
        var el = id === '#top' ? 0 : document.querySelector(id);
        if (el === null) return;
        ev.preventDefault();
        lenis.scrollTo(el, { offset: 0, duration: 1.8 });
      });
    });
  }

  // Pinned horizontal gallery (desktop, motion allowed)
  var pinOn = false, maxX = 0;
  function measure() {
    pinOn = !still && window.innerWidth >= 900;
    work.classList.toggle('pinned', pinOn);
    if (!pinOn) { track.style.transform = ''; work.style.removeProperty('--pin-h'); return; }
    maxX = Math.max(0, track.scrollWidth - window.innerWidth);
    work.style.setProperty('--pin-h', (window.innerHeight + maxX * 1.15) + 'px');
  }

  var lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    // nav: solid after the hero starts to move, hides while reading down
    nav.classList.toggle('solid', y > 40);
    nav.classList.toggle('hide', y > 600 && y > lastY + 2);
    if (y < lastY - 2) nav.classList.remove('hide');
    lastY = y;
    if (still) return;
    // portrait parallax: figure drifts a little slower than the page, backdrop slower still
    if (y < window.innerHeight * 1.2) {
      figure.style.setProperty('--py', (y * -0.06).toFixed(1) + 'px');
      backdrop.style.setProperty('--by', (y * 0.08).toFixed(1) + 'px');
    }
    if (pinOn) {
      var r = work.getBoundingClientRect();
      var total = work.offsetHeight - window.innerHeight;
      var p = Math.min(1, Math.max(0, -r.top / total));
      track.style.transform = 'translate3d(' + (-p * maxX).toFixed(1) + 'px,0,0)';
      bar.style.transform = 'scaleX(' + (0.12 + p * 0.88).toFixed(3) + ')';
    }
  }
  if (!pinOn && trackWrap) {
    trackWrap.addEventListener('scroll', function () {
      if (pinOn) return;
      var m = trackWrap.scrollWidth - trackWrap.clientWidth;
      var p = m > 0 ? trackWrap.scrollLeft / m : 0;
      bar.style.transform = 'scaleX(' + (0.12 + p * 0.88).toFixed(3) + ')';
    }, { passive: true });
  }
  measure();
  onScroll();
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); onScroll(); });
  window.addEventListener('load', function () { measure(); onScroll(); });
})();
