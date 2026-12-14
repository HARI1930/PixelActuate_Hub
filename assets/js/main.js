/* PixelActuate Hub — site behaviour
   Theme, navigation, formula orbit, typed headline, hero smart gate,
   tabs, filters, poster viewer, certificate, quotes, shortcuts. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };
  const PA = (window.PA = window.PA || {});

  /* ---------- Toast ---------- */
  let toastT;
  PA.toast = msg => {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
  };

  /* ---------- Theme ---------- */
  const root = document.documentElement, themeBtn = $('#themeToggle');
  function setTheme(t, save) {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    if (save) store.set('pa-theme', t);
  }
  setTheme(root.getAttribute('data-theme') || 'light');
  themeBtn.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true));
  PA.toggleTheme = () => themeBtn.click();

  /* ---------- Mobile nav + scroll spy ---------- */
  const nav = $('#nav'), menu = $('#menuToggle');
  menu.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  $$('#nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); }));
  const links = $$('#nav a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });

  /* ---------- Reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => ro.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  /* ---------- Formula orbit ---------- */
  const FORMULAS = [
    { eq: 'V = I × R', c: 'phy', name: "Ohm's law", text: 'Voltage equals current times resistance. Double the resistance and the current halves.', use: 'Week 1: choosing the resistor that keeps an LED safe.' },
    { eq: 'd = v × t ÷ 2', c: 'rob', name: 'Echo distance', text: 'Sound travels to an object and back, so the distance is speed × time, divided by two.', use: 'Week 2: how the HC-SR04 ultrasonic sensor measures distance.' },
    { eq: 'a² + b² = c²', c: 'mat', name: 'Pythagoras’ theorem', text: 'In a right-angled triangle, the square on the longest side equals the sum of the squares on the other two.', use: 'Finding how far a robot arm can reach.' },
    { eq: 'sin²θ + cos²θ = 1', c: 'mat', name: 'Trigonometric identity', text: 'For any angle θ, sin²θ + cos²θ always equals 1.', use: 'Robot arm kinematics in Class 10 trigonometry.' },
    { eq: 'F = m × a', c: 'phy', name: "Newton's second law", text: 'Force equals mass times acceleration. Heavier objects need more force to speed up.', use: 'Why a robot carrying a load needs stronger motors.' },
    { eq: 'P = V × I', c: 'phy', name: 'Electric power', text: 'Power in watts is voltage times current.', use: 'Checking that a USB supply can run the whole circuit.' },
    { eq: 'Duty = Ton ÷ T', c: 'rob', name: 'PWM duty cycle', text: 'How long a signal stays ON in each cycle. 50% duty means half power.', use: 'Week 3: controlling motor speed and servo position.' },
    { eq: 'R = v² sin2θ ÷ g', c: 'mat', name: 'Projectile range', text: 'How far a launched object travels on flat ground. Maximum range is at 45°.', use: 'The projectile lab on this page.' },
    { eq: 'v = u + at', c: 'phy', name: 'Equation of motion', text: 'Final velocity equals starting velocity plus acceleration × time.', use: 'Class 9 motion chapter; robot braking distance.' },
    { eq: 'ω = 2πf', c: 'rob', name: 'Angular speed', text: 'A wheel spinning f times per second turns 2πf radians per second.', use: 'Converting motor RPM into wheel speed.' },
    { eq: 'A = πr²', c: 'mat', name: 'Area of a circle', text: 'Area is π times the radius squared.', use: 'Sensor coverage and wheel design.' },
    { eq: 'E = ½mv²', c: 'phy', name: 'Kinetic energy', text: 'Moving objects carry energy proportional to mass and to the square of speed.', use: 'Why doubling speed makes stopping four times harder.' },
    { eq: 'τ = r × F', c: 'rob', name: 'Torque', text: 'Turning force equals the distance from the pivot times the force.', use: 'Why a servo struggles to lift a long arm.' },
    { eq: 'x = (−b ± √Δ) ÷ 2a', c: 'mat', name: 'Quadratic formula', text: 'Solves ax² + bx + c = 0, where Δ = b² − 4ac.', use: 'Class 10 quadratics; when a projectile lands.' }
  ];
  const orbit = $('#orbit'), card = $('#fCard'), orbitBtn = $('#orbitToggle');
  let orbitOn = store.get('pa-orbit') !== 'off';
  const pills = FORMULAS.map((f, i) => {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'f-pill ' + f.c; el.textContent = f.eq;
    el.setAttribute('aria-label', f.name + ': ' + f.eq);
    orbit.appendChild(el);
    const o = { el, f, a: (i / FORMULAS.length) * Math.PI * 2, sp: 0.00055 + (i % 5) * 0.00007, paused: false, w: 0 };
    el.addEventListener('mouseenter', () => { o.paused = true; });
    el.addEventListener('mouseleave', () => { if (!card.classList.contains('open') || card.dataset.i != i) o.paused = false; });
    el.addEventListener('click', () => openCard(i, el));
    return o;
  });
  // Mobile/tablet: a scrolling formula ticker under the header (same formulas, tap to learn)
  const ticker = $('#ticker'), track = $('#tickerTrack');
  [0, 1].forEach(copy => FORMULAS.forEach((f, i) => {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'f-pill ' + f.c; el.textContent = f.eq;
    if (copy) { el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); } else el.setAttribute('aria-label', f.name + ': ' + f.eq);
    el.addEventListener('click', () => openCard(i, el));
    track.appendChild(el);
  }));
  // Pause while a finger is on the ticker so pills are easy to tap; resume shortly after if nothing opened
  let tickT;
  ticker.addEventListener('pointerdown', () => { ticker.classList.add('paused'); clearTimeout(tickT); });
  ticker.addEventListener('pointerup', () => { tickT = setTimeout(() => { if (!card.classList.contains('open')) ticker.classList.remove('paused'); }, 1500); });
  function openCard(i, el) {
    const f = FORMULAS[i];
    pills.forEach(p => { p.el.classList.remove('hot'); p.paused = false; });
    track.querySelectorAll('.hot').forEach(x => x.classList.remove('hot'));
    ticker.classList.add('paused');
    if (el.closest('.orbit')) pills[i].paused = true;
    el.classList.add('hot');
    $('#fEq').textContent = f.eq; $('#fTitle').textContent = f.name; $('#fText').textContent = f.text; $('#fUse').textContent = 'In class: ' + f.use;
    card.dataset.i = i; card.classList.add('open');
    const r = el.getBoundingClientRect(), cw = 290, ch = card.offsetHeight;
    let x = Math.min(innerWidth - cw - 16, Math.max(16, r.left + r.width / 2 - cw / 2));
    let y = r.top > innerHeight / 2 ? r.top - ch - 12 : r.bottom + 12;
    card.style.left = x + 'px'; card.style.top = Math.max(80, Math.min(innerHeight - ch - 16, y)) + 'px';
  }
  function closeCard() {
    card.classList.remove('open'); ticker.classList.remove('paused');
    pills.forEach(p => { p.el.classList.remove('hot'); p.paused = false; });
    track.querySelectorAll('.hot').forEach(x => x.classList.remove('hot'));
  }
  card.querySelector('[data-close]').addEventListener('click', closeCard);
  document.addEventListener('click', e => { if (card.classList.contains('open') && !card.contains(e.target) && !e.target.classList.contains('f-pill')) closeCard(); });

  // Pills travel a rounded-rectangle path (superellipse) that hugs the screen edges.
  function placePills() {
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2 + 20;
    const rx = W / 2 - 74, ry = H / 2 - 64, n = 0.35; // n < 1 = squarer path
    const left = (W - 1200) / 2 + 20, right = (W + 1200) / 2 - 20; // content column
    pills.forEach(p => {
      if (!p.paused) p.a += p.sp;
      if (!p.w) p.w = p.el.offsetWidth;
      const c = Math.cos(p.a), s = Math.sin(p.a);
      const x = cx + rx * Math.sign(c) * Math.pow(Math.abs(c), n) - p.w / 2;
      const y = cy + ry * Math.sign(s) * Math.pow(Math.abs(s), n) - 14;
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      // Fade pills while they pass over the page content (top and bottom edges), full strength in the side margins
      const overContent = x + p.w > left && x < right && (y < H * 0.22 || y > H * 0.72);
      if (overContent !== p.dim) { p.dim = overContent; p.el.classList.toggle('dim', overContent); }
    });
  }
  let raf = 0;
  const orbitMQ = matchMedia('(max-width:1180px),(hover:none)');
  function loop() { if (!orbitMQ.matches) placePills(); raf = requestAnimationFrame(loop); }
  function setOrbit(on, save) {
    orbitOn = on; orbit.classList.toggle('off', !on); ticker.classList.toggle('off', !on); orbitBtn.setAttribute('aria-pressed', on);
    cancelAnimationFrame(raf); if (on && !reduceMotion) loop(); else if (!on) closeCard();
    if (save) { store.set('pa-orbit', on ? 'on' : 'off'); PA.toast(on ? 'Floating formulas on' : 'Floating formulas off'); }
  }
  orbitBtn.addEventListener('click', () => setOrbit(!orbitOn, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (orbitOn && !reduceMotion) loop(); });
  setOrbit(orbitOn);
  PA.toggleOrbit = () => orbitBtn.click();

  /* ---------- Typed headline ---------- */
  const typed = $('#typed');
  const phrases = ['wired up and moving.', 'built with real sensors.', 'coded by students.', 'taught by an engineer.'];
  if (!reduceMotion) {
    let pi = 0, ci = phrases[0].length, del = true;
    typed.innerHTML = phrases[0] + '<span class="caret"></span>';
    const tick = () => {
      const p = phrases[pi];
      ci += del ? -1 : 1;
      typed.innerHTML = p.slice(0, ci) + '<span class="caret"></span>';
      let wait = del ? 28 : 55;
      if (!del && ci === p.length) { del = true; wait = 2600; }
      else if (del && ci === 0) { del = false; pi = (pi + 1) % phrases.length; wait = 300; }
      setTimeout(tick, wait);
    };
    setTimeout(tick, 3200);
  }

  /* ---------- Hero smart gate ---------- */
  PA.trigger = 20;
  const hero = $('#heroGate'), g = k => hero.querySelector(`[data-g="${k}"]`), heroSlider = $('#heroSlider');
  PA.renderGate = function (d = +heroSlider.value) {
    const open = d <= PA.trigger;
    g('car').setAttribute('transform', `translate(${62 + (d - 5) / 65 * 210} 94)`);
    g('arm').setAttribute('transform', `rotate(${open ? -90 : 0} 39 84)`);
    g('dist').textContent = `distance: ${d} cm`; g('out').textContent = d + ' cm';
    g('dcode').textContent = d; g('tcode').textContent = PA.trigger;
    const st = g('status'); st.textContent = open ? 'Gate open · 90°' : 'Gate closed · 0°'; st.classList.toggle('ok', open);
    g('lnOpen').classList.toggle('hot', open);
    g('lnElse').classList.toggle('hot', !open); g('lnClose').classList.toggle('hot', !open);
    g('waves').style.opacity = open ? 1 : .5;
  };
  let heroAuto = true;
  heroSlider.addEventListener('input', () => { heroAuto = false; PA.renderGate(); });
  PA.renderGate(70);
  if (!reduceMotion) {
    const t0 = performance.now() + 800;
    (function drive(t) {
      if (!heroAuto) return;
      const p = Math.min(1, Math.max(0, (t - t0) / 2600)), e = 1 - Math.pow(1 - p, 3);
      const d = Math.round(70 - e * 58); heroSlider.value = d; PA.renderGate(d);
      if (p < 1) requestAnimationFrame(drive);
    })(performance.now());
  } else { heroSlider.value = 12; PA.renderGate(12); }

  /* ---------- Accessible tabs ---------- */
  PA.tabs = function (listSel) {
    const tabs = $$(listSel + ' [role=tab]');
    const sel = tab => tabs.forEach(t => {
      const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => sel(t));
      t.addEventListener('keydown', e => {
        const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { e.preventDefault(); const n = tabs[(i + k + tabs.length) % tabs.length]; sel(n); n.focus(); }
      });
    });
    return { tabs, sel };
  };
  PA.tabs('.seg');

  /* ---------- Filter chips ---------- */
  function chips(group, attr, rows, match) {
    const cs = $$(group + ' .chip');
    cs.forEach(c => c.addEventListener('click', () => {
      cs.forEach(x => x.setAttribute('aria-pressed', x === c));
      const f = c.dataset[attr];
      $$(rows).forEach(r => { r.hidden = !(f === 'all' || match(r, f)); });
    }));
  }
  chips('[aria-label="Filter syllabus"]', 'f', '#mapTable tbody tr', (r, f) => r.dataset.t.split(' ').includes(f));
  chips('[aria-label="Filter resources"]', 'r', '.res', (r, f) => r.dataset.subj === f);

  /* ---------- Poster ---------- */
  const posterBox = $('#posterBox');
  $('#posterOpen').addEventListener('click', () => posterBox.showModal());
  posterBox.addEventListener('click', e => { if (e.target === posterBox) posterBox.close(); });
  $('#posterShare').addEventListener('click', async () => {
    const url = 'https://hari1930.github.io/PixelActuate_Hub/assets/docs/PixelActuate-RoboQuest-Poster.pdf';
    const text = 'RoboQuest: 4-week hands-on robotics bootcamp for Class 6–10 by PixelActuate Hub. WhatsApp +91 93913 62323.';
    if (navigator.share) { try { await navigator.share({ title: 'RoboQuest bootcamp poster', text, url }); } catch { /* cancelled */ } }
    else { window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener'); }
  });

  /* ---------- Print proposal ---------- */
  $('#printProposal').addEventListener('click', () => window.print());

  /* ---------- Certificate ---------- */
  const cName = $('#cName'), cSchool = $('#cSchool');
  const cert = () => { $('#cNameOut').textContent = cName.value.trim() || 'Student name'; $('#cSchoolOut').textContent = cSchool.value.trim() || 'Partner school'; };
  cName.addEventListener('input', cert); cSchool.addEventListener('input', cert);

  /* ---------- Quotes ---------- */
  const quotes = [
    { q: 'Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.', who: 'Dr. A. P. J. Abdul Kalam, aerospace scientist and former President of India', img: 'scientists/kalam.jpg' },
    { q: 'An equation for me has no meaning unless it expresses a thought of God.', who: 'Srinivasa Ramanujan, mathematician', img: 'scientists/ramanujan.jpg' },
    { q: 'The present is theirs; the future, for which I really worked, is mine.', who: 'Nikola Tesla, pioneer of alternating current', img: 'scientists/tesla.jpg' }
  ];
  let qi = 0; const dots = $('#qDots');
  dots.innerHTML = quotes.map((_, i) => `<button type="button" aria-label="Quote ${i + 1}"></button>`).join('');
  const dotEls = $$('#qDots button');
  function showQ(i) {
    qi = (i + quotes.length) % quotes.length; const x = quotes[qi];
    $('#qText').textContent = '“' + x.q + '”'; $('#qWho').textContent = x.who;
    $('#qImg').src = x.img; $('#qImg').alt = x.who.split(',')[0];
    dotEls.forEach((d, j) => d.setAttribute('aria-current', j === qi));
  }
  dotEls.forEach((b, i) => b.addEventListener('click', () => showQ(i)));
  $('#qPrev').addEventListener('click', () => showQ(qi - 1)); $('#qNext').addEventListener('click', () => showQ(qi + 1));
  let sx = 0; const qb = $('#quote');
  qb.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; }, { passive: true });
  qb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (d < -40) showQ(qi + 1); if (d > 40) showQ(qi - 1); });
  showQ(0);

  /* ---------- QR + footer year ---------- */
  $('#qrOpen').addEventListener('click', () => $('#qrDlg').showModal());

  /* ---------- Keyboard shortcuts ---------- */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    if (e.key === '/') { e.preventDefault(); PA.openBot && PA.openBot(); }
    else if (e.key === 't' || e.key === 'T') PA.toggleTheme();
    else if (e.key === 'f' || e.key === 'F') PA.toggleOrbit();
    else if (e.key === 'Escape') { closeCard(); PA.closeBot && PA.closeBot(); }
  });

  /* ---------- A hello for fellow developers ---------- */
  console.log('%cPixelActuate Hub%c  Concepts in Motion\nHand-built by Hari Pavan P: vanilla HTML, CSS and JS, no framework.\nCurious how the labs work? Read assets/js/labs.js.', 'font:800 16px sans-serif;color:#E2711D', 'color:#64728A');
})();
