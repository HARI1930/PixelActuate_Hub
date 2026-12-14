# PixelActuate Hub — Concepts in Motion

The website for **PixelActuate Hub**, a Hyderabad STEM initiative teaching hands-on robotics, automation,
Physics and Maths to Class 6–10 students.

**Live:** https://hari1930.github.io/PixelActuate_Hub/ · **Founder:** [Hari Pavan P](https://hari1930.github.io/)

## Features

- **Live Smart Gate hero:** an animated ultrasonic gate with the Arduino code that drives it, highlighted line by line
- **Formula orbit:** formulas drift around the screen edge. Click one to learn what it means and where students use it (desktop)
- **Light and dark themes:** follows the device setting and remembers the visitor's choice
- **Four live labs:** a robot arm with inverse kinematics, a projectile simulator, an LED circuit using Ohm's law, and Smart Gate firmware with an editable threshold
- **PixelBot:** a chat assistant with voice input and spoken answers, ~35 built-in answers, and live AI (Gemini) for anything else
- **RoboQuest poster:** enlarge, download (print-ready A4 PDF) or share it to WhatsApp
- Syllabus map, certificate preview, resources, founder profile, FAQ and enquiry form
- A one-page printable proposal for principals (the "Print a 1-page proposal" button)
- Keyboard shortcuts: `/` PixelBot, `T` theme, `F` formulas, `Esc` close
- Accessible: keyboard navigation, visible focus, reduced-motion support, ARIA tabs and dialogs

## Tech

Plain HTML, CSS and JavaScript. No framework, no build step, hosted on GitHub Pages.

```
index.html                 page markup
404.html                   custom not-found page
assets/css/style.css       design tokens, light/dark themes, layout
assets/js/main.js          theme, nav, formula orbit, hero gate, tabs, poster, shortcuts
assets/js/labs.js          the four interactive labs
assets/js/pixelbot.js      PixelBot: knowledge base, voice, live-AI client
assets/fonts/              self-hosted Bricolage Grotesque, Figtree, JetBrains Mono (SIL OFL)
assets/img/                logo, founder photo, poster, icons, link preview image
assets/docs/               RoboQuest poster PDF
pixelbot-worker/           Cloudflare Worker that connects PixelBot to Gemini
gallery/  scientists/  learning_resources/
site.webmanifest  robots.txt  sitemap.xml  .nojekyll
```

## Turning on PixelBot's live AI

Follow `pixelbot-worker/README.md`. In short: deploy the Worker, store your Gemini key as a Worker secret,
and check that `aiEndpoint` in `assets/js/pixelbot.js` matches the Worker URL. Until then, PixelBot answers
from its built-in list and sends other questions to WhatsApp.

## Editing common things

| To change | Edit |
|---|---|
| Text on the page | `index.html` |
| Colours or fonts | the `:root` and `[data-theme="dark"]` blocks at the top of `assets/css/style.css` |
| PixelBot's answers | the `KB` list in `assets/js/pixelbot.js` |
| Floating formulas | the `FORMULAS` list in `assets/js/main.js` |
| WhatsApp number | search the project for `919391362323` |

## Upgrading from the old single-file version

Images now live in `assets/img/`. After uploading, delete the old root files `logo.jpg`, `logo-mark.jpg`,
`flyer.jpg`, `favicon.png`, `apple-touch-icon.png` and `og-image.jpg`. The old `flyer.jpg` shows an
incorrect WhatsApp number.

---
Designed and built by Hari Pavan P. © PixelActuate Hub.
