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
 *   GEMINI_MODEL      model name, default "gemini-flash-latest"
 *   ALLOWED_ORIGINS   comma-separated list of sites allowed to call this Worker
 */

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
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with just: OK' }] }], generationConfig: { maxOutputTokens: 20 } })
    });
    const d = await r.json();
    if (!r.ok) return { gemini: 'error', http_status: r.status, problem: d?.error?.message || 'unknown', model };
    return { gemini: 'working', model, sample: (d.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim() };
  } catch (e) {
    return { gemini: 'error', problem: 'Could not reach Gemini: ' + e.message, model };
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
    const model = env.GEMINI_MODEL || 'gemini-flash-latest';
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

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.5, maxOutputTokens: 700 }
        })
      });
      const data = await r.json();
      if (!r.ok) return json({ error: data?.error?.message || 'AI error', gemini_status: r.status }, r.status === 429 ? 429 : 502, headers);
      const reply = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      if (!reply) return json({ error: 'Empty reply' }, 502, headers);
      return json({ reply }, 200, headers);
    } catch (e) {
      return json({ error: 'AI unreachable' }, 502, headers);
    }
  }
};
