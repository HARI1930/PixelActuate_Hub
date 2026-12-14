/* PixelActuate Hub — interactive labs
   1. Robot arm with two-link inverse kinematics
   2. Projectile range simulator
   3. LED circuit with Ohm's law (includes the LED's forward voltage)
   4. Smart Gate firmware with a live, editable threshold */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const PA = window.PA;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Tabs (with #lab-ohm style deep links) */
  const labTabs = PA.tabs('.lab-tabs');
  function fromHash() {
    const t = labTabs.tabs.find(t => '#' + t.getAttribute('aria-controls') === location.hash);
    if (t) { labTabs.sel(t); document.getElementById('labs').scrollIntoView(); }
  }
  addEventListener('hashchange', fromHash); fromHash();

  /* ---------- 1. Robot arm (inverse kinematics) ---------- */
  const BASE = { x: 62, y: 146 }, L1 = 92, L2 = 88;
  let gx = 160, gy = 100, vx = 0, vy = 0, holding = false, delivered = 0;
  const crate = { x: 120, y: 146 };
  const joy = $('#joy'), knob = $('#knob'), armOut = $('#armOut'), gripBtn = $('#gripBtn');
  const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  function joyMove(e) {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const m = 40, d = Math.hypot(dx, dy); if (d > m) { dx = dx / d * m; dy = dy / d * m; }
    setKnob(dx, dy); vx = dx / m * 3; vy = dy / m * 3;
  }
  const joyStop = () => { vx = vy = 0; setKnob(0, 0); };
  joy.addEventListener('pointerdown', e => { joy.setPointerCapture(e.pointerId); joyMove(e); });
  joy.addEventListener('pointermove', e => { if (joy.hasPointerCapture(e.pointerId)) joyMove(e); });
  joy.addEventListener('pointerup', joyStop); joy.addEventListener('pointercancel', joyStop);
  joy.addEventListener('keydown', e => {
    const s = 8, map = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
    if (map[e.key]) { e.preventDefault(); gx += map[e.key][0]; gy += map[e.key][1]; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleGrip(); }
  });
  function armStatus(kind, msg) {
    armOut.className = 'readout' + (kind ? ' ' + kind : '');
    armOut.innerHTML = msg || `Gripper ${holding ? 'closed, holding the crate' : 'open'}. Crates delivered: <b>${delivered}</b>`;
  }
  function setClaws() {
    gripBtn.textContent = holding ? 'Release crate' : 'Grab crate';
    $('#clawL').setAttribute('x2', holding ? -7 : -13); $('#clawR').setAttribute('x2', holding ? 7 : 13);
  }
  function toggleGrip() {
    if (!holding) {
      if (Math.abs(gx - (crate.x + 11)) < 15 && Math.abs(gy + 16 - crate.y) < 14) { holding = true; setClaws(); armStatus(); }
      else armStatus('warn', 'Move the gripper just above the green crate first.');
      return;
    }
    holding = false; crate.y = 146; setClaws();
    const cx = crate.x + 11;
    if (cx >= 192 && cx <= 268) { delivered++; crate.x = 100 + Math.random() * 50; armStatus('good', `Delivered! Crates delivered: <b>${delivered}</b>. A new crate is waiting.`); }
    else armStatus();
  }
  gripBtn.addEventListener('click', toggleGrip);
  $('#armReset').addEventListener('click', () => { gx = 160; gy = 100; holding = false; crate.x = 120; crate.y = 146; setClaws(); armStatus(); });

  const link1 = $('#link1'), link2 = $('#link2'), elbow = $('#elbow'), grip = $('#grip'), crateEl = $('#crate'), angTxt = $('#angTxt');
  function drawArm() {
    gx = Math.max(95, Math.min(318, gx + vx)); gy = Math.max(30, Math.min(128, gy + vy));
    let dx = gx - BASE.x, dy = gy - BASE.y, d = Math.hypot(dx, dy);
    const maxR = L1 + L2 - 2;
    if (d > maxR) { gx = BASE.x + dx / d * maxR; gy = BASE.y + dy / d * maxR; dx = gx - BASE.x; dy = gy - BASE.y; d = maxR; }
    // Law of cosines gives the angle between link 1 and the base-to-gripper line
    const a = Math.atan2(dy, dx), b = Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const sh = a - b, ex = BASE.x + L1 * Math.cos(sh), ey = BASE.y + L1 * Math.sin(sh), el = Math.atan2(gy - ey, gx - ex);
    link1.setAttribute('x2', ex); link1.setAttribute('y2', ey);
    link2.setAttribute('x1', ex); link2.setAttribute('y1', ey); link2.setAttribute('x2', gx); link2.setAttribute('y2', gy);
    elbow.setAttribute('cx', ex); elbow.setAttribute('cy', ey);
    grip.setAttribute('transform', `translate(${gx} ${gy})`);
    if (holding) { crate.x = gx - 11; crate.y = gy + 12; }
    crateEl.setAttribute('x', crate.x); crateEl.setAttribute('y', holding ? crate.y : 146);
    angTxt.textContent = `shoulder ${Math.round(-sh * 180 / Math.PI)}°  elbow ${Math.round((el - sh) * 180 / Math.PI)}°`;
    requestAnimationFrame(drawArm);
  }
  drawArm(); armStatus();

  /* ---------- 2. Projectile ---------- */
  const ang = $('#ang'), vel = $('#vel'), traj = $('#traj'), ball = $('#ball'), projOut = $('#projOut');
  const S = 0.875, OX = 20, GY = 160, G = 9.8, TARGET = 180;
  let flying = 0;
  function path() {
    const th = +ang.value * Math.PI / 180, v = +vel.value;
    $('#angO').textContent = ang.value + '°'; $('#velO').textContent = v + ' m/s';
    const R = v * v * Math.sin(2 * th) / G, H = v * v * Math.sin(th) ** 2 / (2 * G), T = 2 * v * Math.sin(th) / G;
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = T * i / 40; pts.push([OX + v * Math.cos(th) * t * S, GY - (v * Math.sin(th) * t - G * t * t / 2) * S]); }
    traj.setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'));
    return { R, H, pts };
  }
  function report(r, landed) {
    const hit = Math.abs(r.R - TARGET) <= 8;
    projOut.className = 'readout' + (landed ? (hit ? ' good' : ' warn') : '');
    const base = `Range <b>${r.R.toFixed(1)} m</b>, peak height <b>${r.H.toFixed(1)} m</b>.`;
    projOut.innerHTML = !landed ? base + ' Press Launch.'
      : hit ? base + ' Target hit!'
      : r.R < TARGET ? base + ' Too short. Add speed, or move the angle towards 45°.'
      : base + ' Too far. Reduce speed, or move the angle away from 45°.';
  }
  function reset() { cancelAnimationFrame(flying); const r = path(); ball.setAttribute('cx', OX); ball.setAttribute('cy', GY); report(r, false); }
  ang.addEventListener('input', reset); vel.addEventListener('input', reset);
  $('#launch').addEventListener('click', () => {
    const r = path(); cancelAnimationFrame(flying);
    if (reduceMotion) { const p = r.pts[40]; ball.setAttribute('cx', p[0]); ball.setAttribute('cy', p[1]); report(r, true); return; }
    const t0 = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - t0) / 1300), i = p * 40, a = r.pts[Math.floor(i)], b = r.pts[Math.min(40, Math.floor(i) + 1)], f = i % 1;
      ball.setAttribute('cx', a[0] + (b[0] - a[0]) * f); ball.setAttribute('cy', a[1] + (b[1] - a[1]) * f);
      if (p < 1) flying = requestAnimationFrame(step); else report(r, true);
    })(t0);
  });
  reset();

  /* ---------- 3. LED circuit (Ohm's law with forward voltage) ---------- */
  const VF = 2.0; let swOn = false;
  const sw = $('#sw'), vS = $('#vS'), rS = $('#rS'), ohmOut = $('#ohmOut');
  sw.addEventListener('click', () => {
    swOn = !swOn;
    sw.textContent = swOn ? 'Switch is on' : 'Switch is off';
    sw.style.background = sw.style.borderColor = swOn ? 'var(--green)' : 'var(--red)';
    sw.style.color = swOn ? '#06210F' : '#fff';
    const blade = $('#blade');
    blade.setAttribute('x2', swOn ? 168 : 162); blade.setAttribute('y2', swOn ? 50 : 26); blade.setAttribute('stroke', swOn ? '#6EE7A8' : '#FF8A7E');
    ohm();
  });
  function ohm() {
    const V = +vS.value, R = +rS.value, halo = $('#halo'), led = $('#led'), iL = $('#iLbl');
    $('#vO').textContent = V + ' V'; $('#rO').textContent = R + ' Ω'; $('#vLbl').textContent = V + 'V'; $('#rLbl').textContent = R + ' Ω';
    const safeR = V > VF ? Math.ceil((V - VF) / 0.015 / 10) * 10 : 0;
    const tip = safeR ? ` For a comfortable 15 mA, use about <b>${safeR} Ω</b>.` : '';
    const dark = () => { halo.setAttribute('opacity', 0); led.setAttribute('fill', '#24375A'); iL.textContent = '0 mA'; };
    if (!swOn) { dark(); ohmOut.className = 'readout'; ohmOut.innerHTML = 'The circuit is open, so no current flows. Turn the switch on.'; return; }
    if (V <= VF) { dark(); ohmOut.className = 'readout warn'; ohmOut.innerHTML = `The LED stays dark: ${V} V isn’t enough to overcome its 2 V forward voltage.`; return; }
    const mA = (V - VF) / R * 1000; iL.textContent = mA.toFixed(1) + ' mA';
    if (mA > 20) {
      halo.setAttribute('fill', '#FF5A4E'); halo.setAttribute('opacity', .8); led.setAttribute('fill', '#FF5A4E');
      ohmOut.className = 'readout warn';
      ohmOut.innerHTML = `I = (${V} − 2) ÷ ${R} = <b>${mA.toFixed(1)} mA</b>. Too much current: the LED will overheat. Increase R.` + tip;
    } else {
      halo.setAttribute('fill', '#2FBF84'); halo.setAttribute('opacity', Math.max(.15, Math.min(.8, mA / 20)).toFixed(2)); led.setAttribute('fill', '#6EE7A8');
      ohmOut.className = 'readout good';
      ohmOut.innerHTML = `I = (${V} − 2) ÷ ${R} = <b>${mA.toFixed(1)} mA</b>. The LED glows safely.` + (mA < 5 ? ' It will look dim. Lower R for more light.' : '');
    }
  }
  vS.addEventListener('input', ohm); rS.addEventListener('input', ohm); ohm();

  /* ---------- 4. Firmware with live threshold ---------- */
  const thresh = $('#thresh'), codeSlider = $('#codeSlider'), codeOut = $('#codeOut');
  function codeRender() {
    const d = +codeSlider.value, open = d <= PA.trigger;
    $('#codeDO').textContent = d + ' cm';
    ['cO1', 'cO2'].forEach(id => $('#' + id).classList.toggle('hot', open));
    ['cElse', 'cC1', 'cC2'].forEach(id => $('#' + id).classList.toggle('hot', !open));
    codeOut.className = 'readout' + (open ? ' good' : '');
    codeOut.innerHTML = open
      ? `d = ${d} cm is within ${PA.trigger} cm, so the servo turns to <b>90°</b> and the buzzer sounds.`
      : `d = ${d} cm is more than ${PA.trigger} cm, so the servo stays at <b>0°</b> and the buzzer is off.`;
  }
  thresh.addEventListener('input', () => {
    const v = parseInt(thresh.value, 10); if (isNaN(v)) return;
    PA.trigger = Math.max(5, Math.min(65, v)); codeRender(); PA.renderGate();
  });
  thresh.addEventListener('blur', () => { thresh.value = PA.trigger; });
  codeSlider.addEventListener('input', codeRender); codeRender();

  $('#copySketch').addEventListener('click', async () => {
    const lines = [...document.querySelectorAll('#sketch .ln')].map(l => {
      const c = l.cloneNode(true); const inp = c.querySelector('input'); if (inp) inp.replaceWith(String(PA.trigger));
      return c.textContent.replace(/\s+$/, '');
    });
    try { await navigator.clipboard.writeText(lines.join('\n') + '\n'); PA.toast('Arduino sketch copied'); }
    catch { PA.toast('Copy not allowed here. Select the code instead.'); }
  });
})();
