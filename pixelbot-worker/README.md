# PixelBot live AI (Gemini via Cloudflare Workers)

PixelBot answers common questions instantly from its built-in list (`assets/js/pixelbot.js`).
When it doesn't know an answer, it sends the question to this Worker, which asks Google Gemini.

The Gemini key is stored as a Worker **secret**. It never appears in the website's code, so
nobody can copy it from GitHub Pages.

## Set it up (about 10 minutes)

1. **Get a Gemini API key** at https://aistudio.google.com/apikey
2. **Install Wrangler and log in** (you already use Cloudflare for NIRA):
   ```bash
   npm install -g wrangler
   wrangler login
   ```
3. **Deploy** from this folder:
   ```bash
   cd pixelbot-worker
   npx wrangler deploy
   npx wrangler secret put GEMINI_API_KEY   # paste your key when asked
   ```
4. Wrangler prints the Worker URL, for example `https://pixelbot.haripavanpuvvula1019.workers.dev`.
   If it's different, update `aiEndpoint` at the top of `assets/js/pixelbot.js`.
5. Test it: open the URL in a browser. You should see `{"ok":true,"service":"pixelbot"}`.

## Settings

| Setting | Where | Default |
|---|---|---|
| `GEMINI_MODEL` | `wrangler.toml` | `gemini-3.5-flash-lite`. If it stops working, the Worker tries 3.1 Flash-Lite, 2.5 Flash-Lite and 3.8 Flash automatically |
| `ALLOWED_ORIGINS` | `wrangler.toml` | your GitHub Pages site and localhost |
| Rate limit | `worker.js`, `rateLimited()` | 20 questions per minute per visitor |
| PixelBot's personality and facts | `worker.js`, `SYSTEM_PROMPT` | Class 6–10 tutor plus PixelActuate Hub facts |

## Turning live AI off

Set `aiEndpoint: ''` in `assets/js/pixelbot.js`. PixelBot then uses only its built-in
answers and sends unknown questions to WhatsApp.
