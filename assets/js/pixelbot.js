/* PixelBot — PixelActuate Hub's assistant
   - Instant answers from a built-in knowledge base (works offline, no cost)
   - Voice input (Web Speech API, en-IN) and spoken replies (speechSynthesis)
   - Questions it can't answer go to live AI (Gemini) through a Cloudflare Worker.
     The API key lives only in the Worker, never in this file. See pixelbot-worker/README.md */
(() => {
  'use strict';

  const CONFIG = {
    // Deploy pixelbot-worker/worker.js, then put its URL here. Leave '' to turn live AI off.
    aiEndpoint: 'https://pixelbot.haripavanpuvvula1019.workers.dev',
    aiTimeoutMs: 30000,
    whatsapp: 'https://wa.me/919391362323',
    maxHistory: 10
  };

  const $ = s => document.querySelector(s);
  const PA = window.PA || (window.PA = {});
  const WA = CONFIG.whatsapp;

  /* ---------- Knowledge base ----------
     keys: words or phrases that point to this answer. a: the answer (simple HTML). */
  const KB = [
    { id: 'hello', keys: ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening', 'hai'],
      a: 'Hello! I’m PixelBot. Ask me about our classes, the RoboQuest bootcamp, or any robotics, Physics or Maths doubt.' },
    { id: 'about', keys: ['what is pixelactuate', 'about pixelactuate', 'pixelactuate hub', 'who are you', 'what do you do', 'about you', 'company'],
      a: 'PixelActuate Hub teaches Class 6–10 students robotics, automation, Physics and Maths with real sensors and microcontrollers. We run 4-week bootcamps inside schools, plus weekend and online batches. Founded by Hari Pavan P, an ADAS and embedded-systems developer at Bosch.' },
    { id: 'bootcamp', keys: ['roboquest', 'bootcamp', 'boot camp', '4 week', 'four week', 'workshop', 'year end', 'young innovators'],
      a: 'RoboQuest is a 4-week robotics bootcamp for Class 6–10, held in your school on Saturdays (60 minutes each):<br>1. Circuits and logic<br>2. Ultrasonic and IR sensors<br>3. Servo motors and PWM<br>4. Smart gate finale and certificates.<br><a href="#bootcamp">See the full plan</a>' },
    { id: 'cost', keys: ['cost', 'fee', 'fees', 'price', 'charges', 'charge', 'how much', 'rupees', 'payment', 'pay', 'free'],
      a: `For schools there is <b>no hardware cost</b>: we bring every kit. For weekend and online batches, fees depend on the batch. <a href="${WA}?text=Hello%2C%20please%20share%20your%20fees%20and%20batch%20timings." target="_blank" rel="noopener">Ask on WhatsApp</a> for the current fees.` },
    { id: 'timing', keys: ['timing', 'timings', 'schedule', 'what time', 'when', 'saturday', 'sunday', 'batch time', 'duration', 'how long'],
      a: `School bootcamps run on Saturdays, usually in the last period, for 60 minutes each week over 4 weeks. Weekend and online batch timings change, so <a href="${WA}?text=Hello%2C%20please%20share%20batch%20timings." target="_blank" rel="noopener">message us on WhatsApp</a> for the latest slots.` },
    { id: 'classes', keys: ['which class', 'what class', 'grade', 'age', 'eligible', 'class 6', 'class 7', 'class 8', 'class 9', 'class 10', 'standard'],
      a: 'Our programmes are for <b>Class 6 to 10</b> students. No prior coding or electronics experience is needed.' },
    { id: 'safe', keys: ['safe', 'safety', 'danger', 'dangerous', 'shock', 'current hurt', 'injury', 'risk'],
      a: 'Yes, it’s safe. Every circuit runs on low-voltage <b>5 V USB power</b>. There’s no mains electricity and no soldering irons, and every session is supervised.' },
    { id: 'kits', keys: ['kit', 'kits', 'laptop', 'computer', 'buy', 'purchase', 'hardware', 'equipment', 'bring', 'need to bring'],
      a: 'Students don’t need to buy anything. We bring Arduino boards, sensors, motors, breadboards and wires. Schools only provide 4 computers in their lab, one per team.' },
    { id: 'demo', keys: ['demo', 'book', 'booking', 'principal', 'meeting', 'visit', 'partner', 'partnership', 'our school', 'my school'],
      a: `We’d love to show you! The principal demo takes just 10 minutes: we bring the working Smart Gate to your desk. <a href="${WA}?text=Hello%20Hari%20Pavan%2C%20I%27d%20like%20to%20book%20a%20school%20demo." target="_blank" rel="noopener">Book on WhatsApp</a> or use the <a href="#contact">enquiry form</a>.` },
    { id: 'contact', keys: ['contact', 'phone', 'number', 'whatsapp', 'call', 'email', 'mail', 'reach'],
      a: `WhatsApp: <a href="${WA}" target="_blank" rel="noopener">+91 93913 62323</a> (messages only)<br>Email: <a href="mailto:pixelactuate.edtech@gmail.com">pixelactuate.edtech@gmail.com</a>` },
    { id: 'where', keys: ['where', 'location', 'address', 'hyderabad', 'online', 'offline', 'city', 'near me', 'telangana'],
      a: 'We’re based in <b>Hyderabad, Telangana</b>. School bootcamps happen on your campus, and we also run online classes for students across India.' },
    { id: 'founder', keys: ['who teaches', 'teacher', 'trainer', 'mentor', 'founder', 'hari', 'pavan', 'who is', 'qualification', 'experience of teacher', 'bosch'],
      a: 'Classes are led by <b>Hari Pavan P</b>, an ADAS and embedded-systems developer at Bosch with 4+ years in firmware, edge AI and robotics. He won the FIT.Fest 2025 Robotics Hackathon. <a href="https://hari1930.github.io/" target="_blank" rel="noopener">See his full profile</a>.' },
    { id: 'quality', keys: ['good class', 'good classes', 'is it good', 'is this good', 'worth', 'quality', 'review', 'reviews', 'why should', 'why choose', 'better than', 'best class'],
      a: 'Here’s what makes our classes different: small batches of 12–16, every student wires and codes real hardware, every build is tied to a syllabus chapter, and the mentor is a working Bosch embedded engineer. The best way to judge is to see it: try the <a href="#labs">live labs</a>, or <a href="#contact">book a free demo</a>.' },
    { id: 'cert', keys: ['certificate', 'certification', 'certified'],
      a: 'Yes! Every graduate receives a certificate co-signed by the school principal and our founder, with the school seal. <a href="#certificate">Preview one here</a>.' },
    { id: 'syllabus', keys: ['syllabus', 'cbse', 'icse', 'ncert', 'state board', 'curriculum', 'exam', 'board exam', 'marks'],
      a: 'Every build is mapped to a CBSE, ICSE or State chapter: electricity, sound and echo, Ohm’s law, angles, ratios and trigonometry. <a href="#syllabus">See the syllabus map</a>.' },
    { id: 'batches', keys: ['weekend', 'tuition', 'tuitions', 'maths class', 'math class', 'physics class', 'coaching', 'online class', 'join', 'enrol', 'enroll', 'admission', 'register'],
      a: `We run weekend and online batches for Class 6–10 <b>Maths, Physics and Robotics</b>. <a href="${WA}?text=Hello%2C%20I%27d%20like%20to%20enrol%20my%20child." target="_blank" rel="noopener">Message us on WhatsApp</a> or fill in the <a href="#contact">enquiry form</a> and we’ll call you back.` },
    { id: 'beginner', keys: ['experience', 'beginner', 'never coded', 'no coding', 'prior knowledge', 'difficult', 'hard'],
      a: 'No experience needed. Week 1 starts with lighting a single LED, and students learn Arduino code step by step as they build.' },
    { id: 'labs', keys: ['lab', 'labs', 'simulation', 'simulator', 'try online', 'game'],
      a: 'Try our four live labs: a robot arm, a projectile launcher, an LED circuit and the smart gate code. <a href="#labs">Open the labs</a>.' },
    { id: 'poster', keys: ['poster', 'flyer', 'brochure', 'pamphlet', 'circular'],
      a: 'Here’s the RoboQuest poster as a print-ready PDF: <a href="assets/docs/PixelActuate-RoboQuest-Poster.pdf" download>Download the poster</a>.' },
    { id: 'pdfs', keys: ['pdf', 'notes', 'resources', 'study material', 'download', 'worksheet'],
      a: 'Free study material is in <a href="#resources">Resources</a>: Arduino guides, a physics formula sheet and maths sheets on request.' },
    { id: 'language', keys: ['telugu', 'hindi', 'language', 'medium'],
      a: `Classes are taught in simple English. For other language needs, <a href="${WA}" target="_blank" rel="noopener">ask us on WhatsApp</a>.` },
    // ----- Technical basics -----
    { id: 'arduino', tech: 1, keys: ['arduino', 'uno', 'microcontroller board'],
      a: 'An <b>Arduino</b> is a small programmable board with a microcontroller. It reads inputs (sensors, buttons) and controls outputs (LEDs, motors, buzzers). You write code on a computer, upload it, and the board runs it by itself.' },
    { id: 'micro', tech: 1, keys: ['microcontroller', 'microprocessor', 'mcu'],
      a: 'A <b>microcontroller</b> is a tiny computer on one chip: processor, memory and input/output pins together. It’s built to control one job, like a washing machine or a smart gate. A microprocessor (like in a laptop) needs separate memory and parts.' },
    { id: 'ohm', tech: 1, keys: ['ohm', 'ohms law', "ohm's law", 'v=ir', 'v = ir', 'resistance', 'voltage current'],
      a: '<b>Ohm’s law:</b> <code>V = I × R</code>. Voltage (V) equals current (I) times resistance (R).<br>Example: 9 V across 450 Ω gives I = 9 ÷ 450 = 0.02 A = 20 mA. More resistance means less current.' },
    { id: 'ledres', tech: 1, keys: ['led resistor', 'resistor for led', 'why resistor', 'led burn', 'current limiting'],
      a: 'An LED needs a resistor to limit current. Use <code>R = (Vsupply − 2 V) ÷ I</code>. For a 5 V supply and 15 mA: R = 3 ÷ 0.015 = 200 Ω, so pick 220 Ω. Try it in the <a href="#lab-ohm">LED lab</a>.' },
    { id: 'ultra', tech: 1, keys: ['ultrasonic', 'hc-sr04', 'hcsr04', 'echo', 'distance sensor', 'sonar'],
      a: 'An <b>ultrasonic sensor</b> (HC-SR04) sends a sound pulse too high for us to hear and times the echo. Since sound travels about 343 m/s, distance = <code>speed × time ÷ 2</code>. We divide by 2 because the sound goes there and back.' },
    { id: 'servo', tech: 1, keys: ['servo', 'sg90', 'servo motor'],
      a: 'A <b>servo motor</b> turns to an exact angle (0°–180°) that you choose in code, e.g. <code>gateServo.write(90);</code>. Inside it has a motor, gears and a sensor that holds the position. That’s what lifts our smart gate.' },
    { id: 'pwm', tech: 1, keys: ['pwm', 'pulse width', 'duty cycle'],
      a: '<b>PWM (pulse-width modulation)</b> switches a pin ON and OFF very fast. The percentage of time it’s ON is the duty cycle. 25% ON makes a motor run slowly and 100% makes it run at full speed. Servos also read their angle from PWM pulses.' },
    { id: 'breadboard', tech: 1, keys: ['breadboard'],
      a: 'A <b>breadboard</b> lets you build circuits without soldering. Push wires and parts into the holes: each short row of 5 holes is connected inside, and the long side rails carry power (+5 V) and ground.' },
    { id: 'ir', tech: 1, keys: ['ir sensor', 'infrared', 'obstacle sensor'],
      a: 'An <b>IR obstacle sensor</b> shines invisible infrared light and checks whether it bounces back. If something is close, the light reflects and the sensor output changes. It’s great for line-following robots and obstacle alarms.' },
    { id: 'robot', tech: 1, keys: ['what is a robot', 'what is robotics', 'robotics', 'robot'],
      a: 'A <b>robot</b> is a machine that can <b>sense</b> its surroundings, <b>think</b> using a program, and <b>act</b> using motors. Our students learn exactly this loop: sense → compute → actuate.' },
    { id: 'sensor', tech: 1, keys: ['what is a sensor', 'sensor', 'sensors'],
      a: 'A <b>sensor</b> turns something in the real world, like distance, light, heat or touch, into an electrical signal that a microcontroller can read.' },
    { id: 'pyth', tech: 1, keys: ['pythagoras', 'pythagorean', 'hypotenuse'],
      a: '<b>Pythagoras’ theorem:</b> in a right-angled triangle, <code>a² + b² = c²</code>, where c is the longest side. Example: sides 3 and 4 give c = √(9 + 16) = 5.' },
    { id: 'proj', tech: 1, keys: ['projectile', 'range formula', 'trajectory'],
      a: 'A projectile’s range on flat ground is <code>R = v² × sin 2θ ÷ g</code>. The range is largest at 45°. Try it in the <a href="#lab-proj">projectile lab</a>.' },
    { id: 'sound', tech: 1, keys: ['speed of sound'],
      a: 'Sound travels about <b>343 m/s</b> in air at 20 °C, which is about 0.0343 cm per microsecond. That number is in our ultrasonic sensor code.' },
    { id: 'identities', tech: 1, keys: ['whole square', 'a+b', 'a-b', 'a + b', 'a - b', 'a plus b', 'a minus b', 'algebraic identity', 'algebraic identities', 'identities', 'whole cube'],
      a: '<b>Algebraic identities</b> (Class 8–9):<br><code>(a + b)² = a² + 2ab + b²</code><br><code>(a − b)² = a² − 2ab + b²</code><br><code>a² − b² = (a + b)(a − b)</code><br><code>(a + b)³ = a³ + 3a²b + 3ab² + b³</code><br>Example: 102² = (100 + 2)² = 10000 + 400 + 4 = <b>10404</b>.' },
    { id: 'newton', tech: 1, keys: ['newton', 'f=ma', 'f = ma', 'force'],
      a: '<b>Newton’s second law:</b> <code>F = m × a</code>. A bigger force gives more acceleration, and a heavier object needs more force for the same acceleration.' },
    { id: 'thanks', keys: ['thank', 'thanks', 'thank you', 'ok', 'great', 'nice', 'super', 'awesome'],
      a: 'You’re welcome! Anything else I can help with?' }
  ];

  const SUGGEST = ['What is RoboQuest?', 'Fees and timings', 'Is it safe for kids?', 'Book a school demo', 'Who is the mentor?', 'What is Ohm’s law?', 'How does an ultrasonic sensor work?', 'What is PWM?', 'Weekend classes'];

  /* ---------- Matching ---------- */
  const norm = s => ' ' + s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'=+\- ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  function match(text) {
    const t = norm(text);
    let best = null, bestScore = 0;
    for (const e of KB) {
      let score = 0;
      for (const k of e.keys) {
        const kk = norm(k);
        if (t.includes(kk)) score += 1 + kk.trim().split(' ').length; // longer phrases count more
      }
      if (score && e.tech) score += 0.5; // prefer the specific technical answer on ties
      if (e.id === 'hello' && t.trim().split(' ').length > 3) score = Math.min(score, 1);
      if (e.id === 'thanks' && t.trim().split(' ').length > 4) score = 0;
      if (score > bestScore) { bestScore = score; best = e; }
    }
    return bestScore >= 2 ? best : null;
  }

  /* ---------- UI ---------- */
  const bot = $('#bot'), fab = $('#botFab'), log = $('#botLog'), form = $('#botForm'), input = $('#botInput'), sugg = $('#botSugg'), mode = $('#botMode');
  let started = false, busy = false, lastViaVoice = false;
  const history = [];

  /* ---------- Live AI status (shown in the header) ---------- */
  let aiState = 'checking';
  function setStatus(state, label) {
    aiState = state;
    mode.className = state === 'on' ? 'ai' : state === 'off' ? 'off' : 'checking';
    mode.innerHTML = '<i></i>' + label;
    mode.title = label;
  }
  // Turns a failed AI request into a plain reason the visitor (and Hari) can understand
  function reasonFor(err, status, msg) {
    if (err && err.name === 'AbortError') return 'the AI took too long to reply';
    if (err && err.name === 'TypeError') return 'couldn’t connect to the AI server';
    if (status === 403) return 'this website isn’t on the AI server’s allowed list';
    if (status === 429) return msg && /quota|exhausted|rate/i.test(msg) ? 'the Gemini free quota is used up for now' : 'too many questions, please wait a minute';
    if (status === 500 && /not configured/i.test(msg || '')) return 'the Gemini API key isn’t set up on the server';
    if (msg && /api key|API_KEY|permission|unauthori/i.test(msg)) return 'the Gemini API key was rejected';
    if (msg && /quota|exhausted/i.test(msg)) return 'the Gemini free quota is used up for now';
    if (msg && /model/i.test(msg)) return 'the Gemini model name isn’t available';
    return msg ? 'AI server error: ' + String(msg).slice(0, 90) : 'AI server error' + (status ? ' (' + status + ')' : '');
  }
  async function checkAI() {
    if (!CONFIG.aiEndpoint) { setStatus('off', 'Quick answers only'); return; }
    setStatus('checking', 'Checking live AI…');
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 7000);
      const res = await fetch(CONFIG.aiEndpoint, { method: 'GET', signal: ctrl.signal });
      clearTimeout(to);
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) setStatus('off', 'Live AI offline · quick answers only');
      else if (d.ai_key_set === false) { setStatus('off', 'Live AI offline · key not set'); console.warn('[PixelBot] Worker is up but GEMINI_API_KEY is not set.'); }
      else setStatus('on', 'Live AI on · voice ready');
    } catch (e) {
      setStatus('off', 'Live AI offline · quick answers only');
      console.warn('[PixelBot] AI health check failed:', e);
    }
  }

  function open() {
    bot.classList.add('open'); fab.setAttribute('aria-expanded', true);
    if (!started) { started = true; greet(); checkAI(); }
    setTimeout(() => input.focus(), 150);
  }
  function close() { bot.classList.remove('open'); fab.setAttribute('aria-expanded', false); stopSpeaking(); }
  PA.openBot = open; PA.closeBot = close;
  fab.addEventListener('click', () => bot.classList.contains('open') ? close() : open());
  $('#botClose').addEventListener('click', close);
  $('#botReset').addEventListener('click', () => { log.innerHTML = ''; history.length = 0; stopSpeaking(); greet(); });

  function greet() {
    add('bot', 'Hi! I’m <b>PixelBot</b>, the PixelActuate Hub assistant. Ask me about classes, fees, the bootcamp, or any robotics, Physics or Maths doubt. Tap the mic to speak.');
    renderSugg();
  }
  function renderSugg() {
    sugg.innerHTML = '';
    SUGGEST.forEach(s => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); sugg.appendChild(b); });
  }
  function add(who, html, extra) {
    const m = document.createElement('div');
    m.className = 'm ' + (who === 'me' ? 'me' : 'bot-m');
    if (who === 'me') m.textContent = html; else m.innerHTML = html + (extra || '');
    log.appendChild(m); log.scrollTop = log.scrollHeight;
    return m;
  }
  function typing() { const m = document.createElement('div'); m.className = 'm bot-m typing'; m.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }

  // Escape AI text, then allow **bold**, `code`, line breaks and plain links.
  function fmt(s) {
    const esc = s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return esc
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/(https?:\/\/[^\s<)]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/^\s*[-*]\s+/gm, '• ')
      .replace(/\n/g, '<br>');
  }

  async function ask(q, forceAI) {
    q = (q || '').trim(); if (!q || busy) return;
    add('me', q); input.value = '';
    history.push({ role: 'user', text: q });
    const hit = forceAI ? null : match(q);
    if (hit) {
      const more = hit.tech && CONFIG.aiEndpoint ? `<button type="button" class="src" data-more="${encodeURIComponent(q)}" style="background:none;border:none;padding:0;cursor:pointer;color:var(--blue);font-weight:700">Ask live AI for more detail</button>` : '';
      const m = add('bot', hit.a, more);
      history.push({ role: 'model', text: m.textContent });
      speak(m.textContent);
      return;
    }
    if (!CONFIG.aiEndpoint) return fallback('live AI is turned off');
    busy = true; const t = typing();
    let status = 0;
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), CONFIG.aiTimeoutMs);
      const res = await fetch(CONFIG.aiEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-CONFIG.maxHistory) }), signal: ctrl.signal
      });
      clearTimeout(to);
      status = res.status;
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) { const e = new Error(data.error || 'HTTP ' + res.status); e.name = 'ServerError'; throw e; }
      t.remove();
      const m = add('bot', fmt(data.reply), '<span class="src">Answered by live AI. Double-check important facts.</span>');
      history.push({ role: 'model', text: data.reply });
      setStatus('on', 'Live AI on · voice ready');
      speak(data.reply);
    } catch (err) {
      t.remove();
      const why = reasonFor(err, status, err && err.name === 'ServerError' ? err.message : '');
      console.warn('[PixelBot] Live AI failed:', status, err);
      setStatus('off', 'Live AI offline · quick answers only');
      fallback(why);
    } finally { busy = false; }
  }
  function fallback(why) {
    const m = add('bot', `I don’t have an answer saved for that yet, and live AI is offline right now. Hari can help directly: <a href="${WA}?text=${encodeURIComponent('Hello Hari, I have a question: ' + (history.at(-1)?.text || ''))}" target="_blank" rel="noopener">ask on WhatsApp</a>.`,
      why ? `<span class="src">Live AI offline: ${why}.</span>` : '');
    history.push({ role: 'model', text: m.textContent });
    speak('I don’t have an answer saved for that yet. You can ask Hari directly on WhatsApp.');
  }
  log.addEventListener('click', e => {
    const b = e.target.closest('[data-more]'); if (b) { b.remove(); ask(decodeURIComponent(b.dataset.more) + ' (explain in more detail for a Class 6–10 student)', true); }
    if (e.target.matches('a[href^="#"]') && innerWidth < 700) close();
  });
  form.addEventListener('submit', e => { e.preventDefault(); lastViaVoice = false; ask(input.value); });

  /* ---------- Voice output ---------- */
  const voiceBtn = $('#botVoice'); let voiceOn = false; let voice = null;
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  function pickVoice() {
    if (!synth) return; const vs = synth.getVoices();
    voice = vs.find(v => /en[-_]IN/i.test(v.lang)) || vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); } else voiceBtn.hidden = true;
  function speak(text) {
    if (!synth || !(voiceOn || lastViaVoice)) return;
    lastViaVoice = false;
    synth.cancel();
    const clean = text.replace(/Ask live AI for more detail|Answered by live AI\. Double-check important facts\./g, '').replace(/[*`#•]/g, '').replace(/https?:\/\/\S+/g, 'the link').slice(0, 600);
    const u = new SpeechSynthesisUtterance(clean); if (voice) u.voice = voice; u.lang = voice?.lang || 'en-IN'; u.rate = 1; u.pitch = 1.05;
    synth.speak(u);
  }
  function stopSpeaking() { if (synth) synth.cancel(); }
  voiceBtn.addEventListener('click', () => {
    voiceOn = !voiceOn; voiceBtn.setAttribute('aria-pressed', voiceOn);
    if (voiceOn) { lastViaVoice = false; voiceOn && speakNow('Voice on. Ask me anything.'); } else stopSpeaking();
  });
  function speakNow(t) { const was = voiceOn; voiceOn = true; speak(t); voiceOn = was; }

  /* ---------- Voice input ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $('#botMic');
  if (!SR) { mic.title = 'Voice input works in Chrome and Edge'; mic.addEventListener('click', () => PA.toast && PA.toast('Voice input works in Chrome and Edge.')); }
  else {
    let rec = null;
    mic.addEventListener('click', () => {
      if (rec) { rec.stop(); return; }
      stopSpeaking();
      rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = true; rec.maxAlternatives = 1;
      mic.classList.add('rec'); mic.setAttribute('aria-label', 'Stop listening'); input.placeholder = 'Listening…';
      let finalText = '';
      rec.onresult = e => {
        let txt = ''; for (const r of e.results) { txt += r[0].transcript; if (r.isFinal) finalText = txt; }
        input.value = txt;
      };
      rec.onerror = e => { if (e.error === 'not-allowed') PA.toast && PA.toast('Allow microphone access to speak to PixelBot.'); };
      rec.onend = () => {
        mic.classList.remove('rec'); mic.setAttribute('aria-label', 'Speak your question'); input.placeholder = 'Ask about classes, robotics, Ohm’s law…';
        const q = (finalText || input.value).trim(); rec = null;
        if (q) { lastViaVoice = true; ask(q); }
      };
      try { rec.start(); } catch { mic.classList.remove('rec'); rec = null; }
    });
  }
})();
