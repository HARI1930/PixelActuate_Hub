/**
 * PixelBot live-AI Worker (Cloudflare Workers)
 * --------------------------------------------
 * The website sends:   POST { messages: [{ role: "user" | "model", text: "..." }] }
 * This Worker replies: { reply: "..." }   or   { error: "..." }
 *
 * The Gemini API key is stored as a Worker secret (GEMINI_API_KEY), so it never
 * appears in the website's code. Set it with:  npx wrangler secret put GEMINI_API_KEY
 *
 * Optional variables (wrangler.toml [vars]):
 *   GEMINI_MODEL      model name, default "gemini-3.5-flash-lite" (falls back to other Flash-Lite models)
 *   ALLOWED_ORIGINS   comma-separated list of sites allowed to call this Worker
 */

// Tried in order. If Google retires one, the next is used automatically.
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.8-flash'];
const modelList = env => [...new Set([env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))];
const isModelError = (status, msg) => status === 404 || /model|not found|not supported/i.test(msg || '');

// One Gemini call, trying each model until one works
async function callGemini(env, body) {
  let last = { ok: false, status: 0, message: 'No model tried' };
  for (const model of modelList(env)) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify(body)
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, model, text: (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim() };
    last = { ok: false, status: r.status, message: data?.error?.message || 'AI error', model };
    if (!isModelError(r.status, last.message)) break; // key or quota problem: other models won't help
  }
  return last;
}

const DEFAULT_ORIGINS = [
  'https://hari1930.github.io',
  'http://localhost:8000',
  'http://127.0.0.1:5500'
];

const SYSTEM_PROMPT = `You are PixelBot, the friendly assistant on the PixelActuate Hub website.

ABOUT PIXELACTUATE HUB
- Hands-on robotics, automation, Physics and Maths education for Class 6–10 students, based in Hyderabad, Telangana. Also online across India.
- Founder and lead mentor: Hari Pavan P, ADAS and embedded-systems developer at Bosch, 4+ years in C/C++ firmware, edge AI and robotics. Winner of the FIT.Fest 2025 Robotics Hackathon.
- Programs: (1) RoboQuest, a 4-week school bootcamp on Saturdays, 60 minutes each, 12–16 students in 4 teams, all kits provided, no hardware cost to the school, co-signed certificates. Week 1 circuits and logic, Week 2 ultrasonic and IR sensors, Week 3 servo motors and PWM, Week 4 an automated smart gate finale. (2) Weekend robotics lab. (3) Maths and Physics mentorship for Class 6–10, weekend and online.
- Safety: everything runs on 5 V USB power. No mains electricity, no soldering.
- Contact: WhatsApp +91 93913 62323 (messages only), email pixelactuate.edtech@gmail.com.

HOW TO ANSWER
- You mainly help Class 6–10 students, parents, teachers and principals.
- For school subjects (Maths, Physics, Chemistry, Biology, coding, electronics, robotics), explain simply and step by step, with a small example. Use Indian school terms (CBSE/ICSE/NCERT) when helpful.
- Keep answers short: usually under 120 words, unless the user asks for detail.
- Never invent fees, dates, batch timings, discounts or results. For those, ask them to message on WhatsApp at +91 93913 62323.
- If you are unsure, say so and suggest asking Hari on WhatsApp.
- Never encourage unsafe experiments (mains electricity, batteries in fire, chemicals at home). Suggest a safe alternative.
- Do not ask for or store personal details such as phone numbers, addresses or school IDs.
- Use plain text. You may use **bold**, \`code\` and short lists with "-".
- Reply in the same language the user writes in (English, Telugu or Hindi).`;

// Simple per-IP limit (best effort: each Worker instance keeps its own count).
const hits = new Map();
function rateLimited(ip, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < windowMs);
  list.push(now); hits.set(ip, list);
  return list.length > limit;
}

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : DEFAULT_ORIGINS);
  const ok = allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0],
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

// Open https://<your-worker>.workers.dev/?test=1 in a browser to check Gemini end to end.
async function testGemini(env, model) {
  if (!env.GEMINI_API_KEY) return { gemini: 'error', problem: 'GEMINI_API_KEY secret is not set. Run: npx wrangler secret put GEMINI_API_KEY', model };
  try {
    const t0 = Date.now();
    const r = await callGemini(env, { contents: [{ role: 'user', parts: [{ text: 'Reply with just: OK' }] }], generationConfig: { maxOutputTokens: 20 } });
    if (!r.ok) return { gemini: 'error', http_status: r.status, problem: r.message, models_tried: modelList(env) };
    return { gemini: 'working', model: r.model, sample: r.text, ms: Date.now() - t0 };
  } catch (e) {
    return { gemini: 'error', problem: 'Could not reach Gemini: ' + e.message };
  }
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = cors(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const model = modelList(env)[0];
    if (request.method === 'GET') {
      const url = new URL(request.url);
      if (url.searchParams.get('test') === '1') return json(await testGemini(env, model), 200, headers);
      return json({ ok: true, service: 'pixelbot', ai_key_set: !!env.GEMINI_API_KEY, model }, 200, headers);
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, headers);

    if (headers['Access-Control-Allow-Origin'] !== origin) return json({ error: 'Origin not allowed' }, 403, headers);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (rateLimited(ip)) return json({ error: 'Too many questions. Please wait a minute.' }, 429, headers);
    if (!env.GEMINI_API_KEY) return json({ error: 'AI is not configured' }, 500, headers);

    let body;
    try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400, headers); }
    const msgs = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const contents = msgs
      .filter(m => m && typeof m.text === 'string' && m.text.trim())
      .map(m => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 1500) }] }));
    if (!contents.length || contents[contents.length - 1].role !== 'user') return json({ error: 'No question' }, 400, headers);
    // Gemini expects the conversation to start with a user turn
    while (contents.length && contents[0].role !== 'user') contents.shift();

    try {
      const r = await callGemini(env, {
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { temperature: 0.5, maxOutputTokens: 700 }
      });
      if (!r.ok) return json({ error: r.message, gemini_status: r.status, model: r.model }, r.status === 429 ? 429 : 502, headers);
      if (!r.text) return json({ error: 'Empty reply' }, 502, headers);
      return json({ reply: r.text, model: r.model }, 200, headers);
    } catch (e) {
      return json({ error: 'AI unreachable' }, 502, headers);
    }
  }
};
