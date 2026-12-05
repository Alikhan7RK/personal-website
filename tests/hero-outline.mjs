// Outlined surname in the hero (fix: clean outline on iOS). Phone viewport 360×740, KK/RU/EN.
// Renders the surname with the site's own font stack and with "Segoe UI Variable" (a variable font with
// overlapping contours, like SF Pro on iOS) to reproduce the iOS inner-line bug on Windows.
// Saves screenshots to OUT_DIR (default: tests/screenshots/, git-ignored) and checks the computed style.
// Usage: node tests/hero-outline.mjs   (local server on BASE_URL, default http://localhost:8000)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'http://localhost:8000';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.OUT_DIR || fileURLToPath(new URL('./screenshots', import.meta.url));
// OLD=1 renders the pre-fix CSS (transparent fill, stroke over everything) for a before/after comparison.
const OLD = process.env.OLD === '1';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
let ok = true;
for (const lang of ['kk', 'ru', 'en']) {
  for (const font of ['site', 'variable']) {
    const p = await browser.newPage();
    await p.setViewport({ width: 360, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(`${BASE}/?lang=${lang}`, { waitUntil: 'load' });   // the hero needs no API data
    await p.waitForFunction((l) => document.documentElement.lang === l, {}, lang);
    if (font === 'variable') await p.addStyleTag({ content: '.hero-name { font-family: "Segoe UI Variable Display", "Segoe UI Variable", sans-serif !important; }' });
    if (OLD) await p.addStyleTag({ content: '.name-line.outline { color: transparent !important; -webkit-text-stroke-width: 2px !important; paint-order: normal !important; }' });
    const s = await p.$eval('.name-line.outline', (n) => {
      const cs = getComputedStyle(n);
      return { text: n.textContent, color: cs.color, stroke: cs.webkitTextStrokeWidth, order: cs.paintOrder,
        bg: getComputedStyle(document.querySelector('.section.hero')).backgroundColor,
        sw: document.documentElement.scrollWidth };
    });
    const el = await p.$('.hero-name');
    const file = `${OUT}/hero-${lang}-${font}${OLD ? '-old' : ''}.png`;
    await el.screenshot({ path: file });
    const good = OLD || (s.color === s.bg && s.stroke === '4px' && /^stroke( fill)?/.test(s.order) && s.sw <= 360);
    ok = ok && good;
    console.log(`${good ? 'PASS' : 'FAIL'} ${lang} ${font}: "${s.text}" fill=${s.color} (hero bg ${s.bg}), stroke ${s.stroke}, paint-order ${s.order}, scrollWidth ${s.sw} → ${file}`);
    await p.close();
  }
}
await browser.close();
process.exitCode = ok ? 0 : 1;
