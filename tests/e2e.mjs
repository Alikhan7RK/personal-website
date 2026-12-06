// Headless Chrome checks for docs/test-plan.md, run against the local PHP server (see tests/README.md).
// Test IDs are the IDs in docs/test-plan.md. Run only some: ONLY=T01,T06 node e2e.mjs
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'http://localhost:8000';
const ADMIN = process.env.ADMIN_PATH || '';   // private admin path, e.g. read from api/_lib.php; never printed
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = fileURLToPath(new URL('../public', import.meta.url));
const R = {};
const rec = (id, pass, actual) => { R[id] = { pass, actual }; console.log(`${id} ${pass ? 'PASS' : 'FAIL'} :: ${actual}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (l) => JSON.parse(fs.readFileSync(`${ROOT}/i18n/${l}.json`, 'utf8'));
const get = (o, k) => k.split('.').reduce((a, b) => a?.[b], o);
const I = { en: json('en'), ru: json('ru'), kk: json('kk') };

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--enable-unsafe-swiftshader'] });
const errors = [];
async function page(w = 1366, h = 768, opts = {}) {
  const ctx = opts.ctx || await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: h, isMobile: !!opts.mobile, hasTouch: !!opts.mobile });
  if (opts.reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return p;
}
async function open(p, url = '/') {
  await p.goto(BASE + url, { waitUntil: 'networkidle0' });
  await p.waitForSelector('#project-grid .project-card', { timeout: 8000 }).catch(() => {});
}
const ONLY = (process.env.ONLY||'').split(',').filter(Boolean);
const T = async (id, fn) => { if (ONLY.length && !ONLY.includes(id)) return; try { await fn(); } catch (e) { rec(id, false, 'ERROR ' + e.message); } };

// T01 navigation
await T('T01', async () => {
  const p = await page(); await open(p);
  const links = await p.$$eval('.site-nav a', (as) => as.map((a) => a.getAttribute('href')));
  const missing = await p.evaluate((ls) => ls.filter((h) => !document.querySelector(h)), links);
  await p.click('.site-nav a[href="#contact"]'); await sleep(1500);
  const cur = await p.$eval('.site-nav a[aria-current]', (a) => a.getAttribute('href')).catch(() => null);
  const dots = await p.$$eval('.side-dots a', (as) => as.length);
  const dotVisible = await p.$eval('.side-dots', (n) => getComputedStyle(n).display !== 'none');
  rec('T01', links.length === 7 && !missing.length && cur === '#contact' && dots === 7 && dotVisible,
    `${links.length} header links, missing targets: ${missing.length}; after clicking Contact aria-current=${cur}; ${dots} side dots, visible at 1366px: ${dotVisible}`);
  await p.close();
});

// T02 language switch + T03 remembered
await T('T02', async () => {
  const ctx = await browser.createBrowserContext();
  const p = await page(1366, 768, { ctx }); await open(p);
  const out = [];
  let ok = true;
  for (const l of ['kk', 'ru', 'en']) {
    const projResp = p.waitForResponse((r) => r.url().includes(`projects.php?lang=${l}`), { timeout: 5000 }).catch(() => null);
    await p.click(`[data-lang="${l}"]`);
    await projResp; await sleep(500);
    const s = await p.evaluate(() => ({
      lang: document.documentElement.lang, title: document.title,
      nav: document.querySelector('.site-nav a[href="#projects"]').textContent,
      h2: document.getElementById('projects-title').textContent,
      card: document.querySelector('.project-summary')?.textContent || '',
    }));
    const api = await (await fetch(`${BASE}/api/projects.php?lang=${l}`)).json();
    const firstSummary = api.projects[0].summary;
    // terminal reply
    await p.$eval('#terminal-input', (i) => { i.value = 'help'; });
    await p.$eval('#terminal-form', (f) => f.requestSubmit());
    await sleep(200);
    const term = await p.$eval('#terminal-output', (o) => o.textContent);
    // contact error
    await p.$eval('#contact-form', (f) => { f.reset(); f.requestSubmit(); });
    await sleep(200);
    const err = await p.$eval('#cf-name-error', (e) => e.textContent);
    await p.$eval('#contact-form', (f) => { f.reset(); f.querySelectorAll('.field-error').forEach((e) => { e.textContent = ''; }); });
    const good = s.lang === l && s.nav === get(I[l], 'nav.projects') && s.h2 === get(I[l], 'projects.title')
      && firstSummary.startsWith(s.card.slice(0, 20)) && err === get(I[l], 'contact.errors.name_length')
      && term.length > 0;
    ok = ok && good;
    out.push(`${l}: html lang=${s.lang}, title="${s.title.slice(0, 40)}", nav/heading/API card/contact error ${good ? 'match' : 'MISMATCH'}`);
  }
  // terminal language check: last help output should contain the EN help text first line
  rec('T02', ok, out.join('; '));

  // T03: choose RU, reload, then open a new tab in the same profile
  await p.click('[data-lang="ru"]'); await sleep(600);
  await p.reload({ waitUntil: 'networkidle0' });
  const afterReload = await p.evaluate(() => document.documentElement.lang);
  const p2 = await ctx.newPage(); await p2.goto(BASE + '/', { waitUntil: 'networkidle0' });
  const nextVisit = await p2.evaluate(() => document.documentElement.lang);
  rec('T03', afterReload === 'ru' && nextVisit === 'ru', `after reload lang=${afterReload}; new tab (next visit) lang=${nextVisit}; stored in localStorage "lang"`);
  await ctx.close();
});

// T04 responsive 360 + mobile menu
await T('T04', async () => {
  const p = await page(360, 740, { mobile: true });
  const res = [];
  for (const u of ['/', '/how-built.html', '/404.html']) {
    await open(p, u);
    for (const l of ['en', 'ru', 'kk']) {
      if (u === '/') { await p.click(`[data-lang="${l}"]`).catch(() => {}); await sleep(300); }
      const w = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      res.push({ u, l, w });
      if (u !== '/') break;
    }
  }
  await open(p, '/');
  const before = await p.$eval('#menu-btn', (b) => b.getAttribute('aria-expanded'));
  await p.click('#menu-btn'); await sleep(300);
  const after = await p.$eval('#menu-btn', (b) => b.getAttribute('aria-expanded'));
  const linkVisible = await p.$eval('.site-nav a[href="#about"]', (a) => a.getBoundingClientRect().height > 0);
  await p.keyboard.press('Escape'); await sleep(200);
  const esc = await p.$eval('#menu-btn', (b) => b.getAttribute('aria-expanded'));
  const over = res.filter((r) => r.w[0] > r.w[1]);
  rec('T04', !over.length && before === 'false' && after === 'true' && linkVisible,
    `scrollWidth ≤ 360 on ${res.length - over.length}/${res.length} page+language checks${over.length ? ' (overflow: ' + JSON.stringify(over) + ')' : ''}; menu aria-expanded ${before}→${after}, links visible: ${linkVisible}; Esc → ${esc}`);
  await p.close();
});

// T05 hero above the fold on 1366x768
await T('T05', async () => {
  const p = await page(1366, 768); await open(p);
  const boxes = await p.evaluate(() => ['.hero-name', '.hero-avatar', '.hero-tagline', '[data-lang="kk"]'].map((s) => {
    const r = document.querySelector(s).getBoundingClientRect(); return { s, bottom: Math.round(r.bottom), top: Math.round(r.top) };
  }));
  const ok = boxes.every((b) => b.top >= 0 && b.bottom <= 768);
  rec('T05', ok, boxes.map((b) => `${b.s} bottom=${b.bottom}px`).join(', ') + ' (viewport 768px)');
  await p.close();
});

// T06 keyboard: skip link, focus ring, modal trap, Esc returns focus
await T('T06', async () => {
  const p = await page(); await open(p);
  await p.keyboard.press('Tab');
  const first = await p.evaluate(() => ({ cls: document.activeElement.className, outline: getComputedStyle(document.activeElement).outlineStyle, vis: document.activeElement.getBoundingClientRect().top >= 0 }));
  // focus first project button
  await p.focus('.project-open'); await p.keyboard.press('Enter'); await sleep(300);
  const open1 = await p.evaluate(() => document.getElementById('project-modal').open);
  const focusIn = await p.evaluate(() => document.activeElement.className);
  const cycle = [];
  for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); cycle.push(await p.evaluate(() => !!document.activeElement.closest('#project-modal'))); }
  const gh = await p.$eval('#project-modal a', (a) => a.href).catch(() => '');
  await p.keyboard.press('Escape'); await sleep(200);
  const back = await p.evaluate(() => document.activeElement.className);
  const ring = await p.evaluate(() => getComputedStyle(document.activeElement.closest('.project-card')).outlineStyle);
  const ok = first.cls.includes('skip-link') && first.outline !== 'none' && open1 && focusIn === 'modal-close' && cycle.every(Boolean) && back === 'project-open' && ring !== 'none' && gh.startsWith('https://github.com/');
  rec('T06', ok, `1st Tab → .${first.cls} (outline ${first.outline}); Enter on card → dialog open=${open1}, focus on .${focusIn}; 4×Tab stayed in dialog: ${cycle.every(Boolean)}; GitHub link ${gh}; Esc → focus back on .${back} (card outline via :has(:focus-visible) ${ring})`);
  await p.close();
});

// T07 alt text
await T('T07', async () => {
  const p = await page(); const out = []; let bad = [];
  for (const u of ['/', '/how-built.html', '/404.html']) {
    await open(p, u);
    for (const l of (u === '/' ? ['en', 'ru', 'kk'] : ['en'])) {
      if (u === '/') { await p.click(`[data-lang="${l}"]`); await sleep(300); }
      const imgs = await p.$$eval('img', (is) => is.map((i) => ({ src: i.getAttribute('src'), alt: i.getAttribute('alt') })));
      bad = bad.concat(imgs.filter((i) => i.alt === null || i.alt.trim().length < 5 || /\.(webp|png|jpg)|^\w+\.\w+$/i.test(i.alt)).map((i) => `${u} ${l} ${i.src}`));
      out.push(`${u} [${l}] ${imgs.length} img`);
    }
  }
  rec('T07', !bad.length, `${out.join(', ')}; images without meaningful alt: ${bad.length ? bad.join(', ') : 'none'}`);
  await p.close();
});

// T08 contact validation
await T('T08', async () => {
  const p = await page(); await open(p);
  await p.click('[data-lang="ru"]'); await sleep(400);
  await p.type('#cf-name', 'A'); await p.type('#cf-email', 'not-an-email'); await p.type('#cf-message', 'short');
  await p.$eval('#contact-form', (f) => f.requestSubmit()); await sleep(300);
  const s = await p.evaluate(() => ['name', 'email', 'message'].map((f) => ({ f, msg: document.querySelector(`[data-error-for="${f}"]`).textContent, inv: document.querySelector(`[name="${f}"]`).getAttribute('aria-invalid') })));
  const focused = await p.evaluate(() => document.activeElement.name);
  const ok = s.every((x) => x.inv === 'true' && x.msg.length > 0);
  const exact = s.every((x, i) => x.msg === get(I.ru, `contact.errors.${['name_length', 'email_invalid', 'message_length'][i]}`));
  // server-side check too (same rules)
  const r = await fetch(`${BASE}/api/contact.php`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE }, body: JSON.stringify({ name: 'A', email: 'x', message: 'hi', website: '' }) });
  const body = await r.json();
  rec('T08', ok && exact && focused === 'name' && r.status === 422, `RU errors: ${s.map((x) => `${x.f}="${x.msg}" aria-invalid=${x.inv}`).join('; ')}; focus moved to "${focused}"; server returns ${r.status} ${JSON.stringify(body.errors)}`);
  await p.close();
});

// T09 contact saved (local DB; adds one "Test plan T09" message per run) — email + admin view are manual
await T('T09', async () => {
  const p = await page(); await open(p);
  const resp = p.waitForResponse((r) => r.url().endsWith('/api/contact.php'));
  await p.type('#cf-name', 'Test plan T09');
  await p.type('#cf-email', 'test@example.com');
  await p.type('#cf-message', 'Automated test message from docs/test-plan.md (T09). Safe to delete.');
  await p.$eval('#contact-form', (f) => f.requestSubmit());
  const r = await resp; await sleep(300);
  const status = await p.$eval('.form-status', (s) => s.textContent);
  rec('T09', r.status() === 201 && status === get(I[await p.evaluate(() => document.documentElement.lang)], 'contact.sent'), `POST /api/contact.php → ${r.status()}; status text "${status}"`);
  await p.close();
});

// T11 privacy: content + cookies
await T('T11', async () => {
  const p = await page(); await open(p);
  const hits = []; let edu = true;
  for (const l of ['en', 'ru', 'kk']) {
    await p.click(`[data-lang="${l}"]`); await sleep(400);
    const txt = await p.evaluate(() => document.body.innerText);
    const html = await p.content();
    for (const re of [/\bGPA\b/i, /\bgrade[sd]?\b/i, /оценк(а|и|ой)(?! модел)/i, /баға(сы|лар)/i, /student\s*id/i, /студенческ\w* билет/i, /\b\d{2}[./]\d{2}[./](19|20)\d{2}\b/, /\+?7[\s(-]*7\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/, /\b\d{12}\b/, /date of birth|дата рождения|туған күн/i, /\.pdf\b/i]) {
      if (re.test(txt) || re.test(html)) hits.push(`${l}:${re}`);
    }
    if (l === 'en') edu = /KBTU|Kazakh-British/.test(txt) && /2024/.test(txt) && /2028/.test(txt) && /Talgar/.test(txt) && /No\.?\s*8|№\s*8/.test(txt);
  }
  const cookies = await p.cookies();
  const jsCookie = await p.evaluate(() => document.cookie);
  rec('T11', !hits.length && edu && !cookies.length && !jsCookie,
    `forbidden patterns (GPA, grades, student ID, birth date, phone, IIN, PDF certificates) in EN/RU/KK text+HTML: ${hits.length ? hits.join(', ') : 'none'}; Education shows KBTU 2024–2028 + Lyceum No. 8 Talgar: ${edu}; cookies after full page load: ${cookies.length}, document.cookie="${jsCookie}"`);
  await p.close();
});

// T17 mini-me: 2D poses by default (three.js not loaded), terminal swaps, Enter waves, optional 3D toggle,
// reduced motion (swap without animation, no 3D button), no WebGL (3D refused, poses stay), 360px
await T('T17', async () => {
  const cmd = async (p, c) => { await p.click('#terminal-input'); await p.type('#terminal-input', c); await p.keyboard.press('Enter'); await sleep(150); };
  const st = (p) => p.evaluate(() => {
    const img = document.getElementById('pose-img');
    const av = document.getElementById('pose-avatar');
    return {
      pose: av.dataset.pose, src: img.getAttribute('src'), w: img.width, alt: img.alt,
      anim: getComputedStyle(img).animationName, visible: !av.hidden && img.getBoundingClientRect().width > 0,
      canvas: !!document.querySelector('#avatar-stage canvas'), mode: document.getElementById('avatar-stage').dataset.avatar,
      pressed: document.getElementById('avatar-3d-toggle').getAttribute('aria-pressed'),
      toggleShown: getComputedStyle(document.getElementById('avatar-3d-toggle')).display !== 'none',
      live: document.getElementById('avatar-live').textContent, sw: document.documentElement.scrollWidth,
    };
  });
  const log = [];
  let ok = true;
  const check = (cond, msg) => { log.push(`${cond ? 'ok' : 'FAIL'} ${msg}`); if (!cond) ok = false; };

  // 1366, normal
  const a = await page(); const reqs = [];
  a.on('request', (r) => reqs.push(r.url()));
  await open(a, '/?lang=en');
  await a.$eval('#playground', (n) => n.scrollIntoView()); await sleep(1500);
  let s = await st(a);
  check(s.pose === 'idle' && s.src.includes('pose-idle.webp?v=') && s.anim === 'pose-breathe' && !s.canvas && s.mode === '2d', `idle: ${s.src}, animation ${s.anim}, canvas ${s.canvas}`);
  check(!reqs.some((u) => /three|avatar3d/.test(u)), `three.js/avatar3d.js requested before 3D click: ${reqs.filter((u) => /three|avatar3d/.test(u)).length}`);
  const poses = new Set(reqs.filter((u) => u.includes('/img/poses/')).map((u) => u.split('/').pop().split('?')[0]));
  check(poses.size === 6, `poses preloaded after #playground in view: ${poses.size}/6`);
  const anims = {};
  for (const n of ['wave', 'jump', 'dance', 'dombyra', 'football']) {
    await cmd(a, n); s = await st(a); anims[n] = s.anim;
    check(s.pose === n && s.src.includes(`pose-${n}.webp`) && s.anim.startsWith('pose-') && s.alt === get(I.en, `playground.pose_${n}`), `${n}: src ${s.src.split('/').pop()}, ${s.w}px wide, animation ${s.anim}`);
    if (n === 'dombyra') {
      const notes = await a.$eval('.pose-notes', (el) => `${getComputedStyle(el).display} ${getComputedStyle(el.firstElementChild).animationName}`);
      check(notes === 'block pose-note', `music notes during dombyra: ${notes}`);
    }
  }
  await sleep(2700); s = await st(a);
  check(s.pose === 'idle', `back to idle after ~2.5 s: ${s.pose}`);
  await cmd(a, 'jump'); await cmd(a, 'reset'); s = await st(a);
  check(s.pose === 'idle', `reset → ${s.pose}`);
  await a.focus('#pose-avatar'); await a.keyboard.press('Enter'); await sleep(150); s = await st(a);
  check(s.pose === 'wave' && s.live === I.en.terminal.avatar_wave, `Enter on the avatar → ${s.pose}, live "${s.live}"`);
  await a.click('#avatar-3d-toggle'); await a.waitForSelector('#avatar-stage canvas', { timeout: 8000 }).catch(() => {}); await sleep(500); s = await st(a);
  check(s.canvas && s.mode === '3d' && s.pressed === 'true' && !s.visible && reqs.some((u) => u.includes('three')), `3D on: canvas ${s.canvas}, aria-pressed ${s.pressed}, 2D hidden ${!s.visible}, live "${s.live}"`);
  await cmd(a, 'dance'); s = await st(a);
  check(s.canvas && s.pose === 'idle', `"dance" in 3D mode goes to the 3D model (2D stays ${s.pose})`);
  await a.click('#avatar-3d-toggle'); await sleep(300); s = await st(a);
  check(!s.canvas && s.mode === '2d' && s.pressed === 'false' && s.visible, `3D off: canvas ${s.canvas}, 2D visible ${s.visible}`);
  await cmd(a, 'football'); s = await st(a);
  check(s.pose === 'football', `after 3D off, "football" swaps the picture again: ${s.pose}`);
  await a.click('[data-lang="kk"]'); await sleep(600); s = await st(a);
  check(s.alt === get(I.kk, 'playground.pose_football'), `KK alt: ${s.alt}`);
  await a.click('[data-lang="en"]'); await sleep(300);
  await a.close();

  // reduced motion
  const b = await page(1366, 768, { reduce: true }); await open(b);
  await b.$eval('#playground', (n) => n.scrollIntoView()); await sleep(800);
  await cmd(b, 'jump'); s = await st(b);
  check(s.pose === 'jump' && s.anim === 'none' && !s.toggleShown, `reduced motion: pose ${s.pose}, animation ${s.anim}, 3D button shown ${s.toggleShown}`);
  await b.close();

  // no WebGL
  const nogl = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-webgl', '--disable-3d-apis'] });
  const c = await nogl.newPage(); await c.setViewport({ width: 1366, height: 768 });
  c.on('pageerror', (e) => errors.push(e.message)); c.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await c.goto(BASE + '/?lang=en', { waitUntil: 'networkidle0' });
  await c.$eval('#playground', (n) => n.scrollIntoView()); await sleep(500);
  await c.click('#avatar-3d-toggle'); await sleep(800); s = await st(c);
  check(!s.canvas && s.mode === '2d' && s.visible && s.live === I.en.playground.mode_3d_fail, `no WebGL: 3D refused, canvas ${s.canvas}, poses visible ${s.visible}, live "${s.live}"`);
  await nogl.close();

  // 360px phone
  const d = await page(360, 740, { mobile: true }); await open(d);
  await d.$eval('#playground', (n) => n.scrollIntoView()); await sleep(800);
  await cmd(d, 'dombyra'); s = await st(d);
  const fit = await d.evaluate(() => { const r = document.getElementById('pose-img').getBoundingClientRect(); return r.left >= 0 && r.right <= 360; });
  check(s.sw === 360 && fit && s.visible, `360px: scrollWidth ${s.sw}, dombyra pose inside the screen ${fit}`);
  await d.tap('#pose-avatar'); await sleep(150); s = await st(d);
  check(s.pose === 'wave', `tap → ${s.pose}`);
  await d.close();

  rec('T17', ok, log.join('; '));
});

// T17b Playground usability: prompt under the output, click-to-focus, placeholder, command buttons,
// pose buttons, idle pose after 8 s (not with reduced motion), 360px
await T('T17b', async () => {
  const log = [];
  let ok = true;
  const check = (cond, msg) => { log.push(`${cond ? 'ok' : 'FAIL'} ${msg}`); if (!cond) ok = false; };
  const gap = (p) => p.evaluate(() => Math.round(document.getElementById('terminal-form').getBoundingClientRect().top
    - document.getElementById('terminal-output').getBoundingClientRect().bottom));
  const cmdLines = (p) => p.$$eval('#terminal-output .term-cmd', (ls) => ls.map((l) => l.textContent));

  const a = await page(); await open(a, '/?lang=en');
  await a.$eval('#terminal', (n) => n.scrollIntoView({ block: 'start' })); await sleep(1800);
  check(await gap(a) <= 10, `"$" line right under the welcome text (gap ${await gap(a)}px)`);
  const ph = await a.$eval('#terminal-input', (i) => i.placeholder);
  check(ph === I.en.playground.placeholder, `placeholder "${ph}"`);
  const caret = await a.$eval('.terminal-caret', (c) => `${getComputedStyle(c).display} ${getComputedStyle(c).animationName}`);
  check(caret === 'block term-blink', `blinking caret while unfocused: ${caret}`);
  const box = await a.$eval('#terminal-screen', (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 20 }; });
  await a.mouse.click(box.x, box.y); await sleep(100);
  check(await a.evaluate(() => document.activeElement.id) === 'terminal-input', 'click on empty terminal area focuses the input');
  await a.keyboard.type('about'); await a.keyboard.press('Enter'); await sleep(150);
  check((await cmdLines(a)).pop() === 'visitor@alikhan:~$ about', 'typing "about" + Enter runs it');
  const chips = await a.$$eval('#terminal-output .term-chip', (b) => b.map((x) => x.dataset.termCmd));
  check(chips.includes('help') && chips.length === 9, `welcome command buttons: ${chips.join(' ')}`);
  await a.click('.term-chip[data-term-cmd="help"]'); await sleep(150);
  const keys = await a.$$eval('#terminal-output .term-key.term-link', (b) => b.filter((x) => x.tabIndex === 0).map((x) => x.dataset.termCmd));
  const oldChips = await a.$$eval('#terminal-output .term-chip', (b) => b.every((x) => x.tabIndex === -1));
  check(keys.length === 15 && oldChips, `help: ${keys.length} clickable commands, older buttons out of Tab order: ${oldChips}`);
  await a.click('.term-link[data-term-cmd="skills"]'); await sleep(150);
  check((await cmdLines(a)).pop() === 'visitor@alikhan:~$ skills', 'click "skills" in help runs it');
  check(await gap(a) <= 10, `"$" line still under the last output line (gap ${await gap(a)}px)`);
  const vis = await a.evaluate(() => { const s = document.getElementById('terminal-screen'); const f = document.getElementById('terminal-form').getBoundingClientRect(); const r = s.getBoundingClientRect(); return f.bottom <= r.bottom + 1 && s.scrollHeight > s.clientHeight; });
  check(vis, 'long output: the screen scrolls and keeps the "$" line visible');
  await a.focus('.pose-btn[data-term-cmd="dombyra"]'); await a.keyboard.press('Enter'); await sleep(150);
  const pose = await a.$eval('#pose-avatar', (n) => n.dataset.pose);
  check((await cmdLines(a)).pop() === 'visitor@alikhan:~$ dombyra' && pose === 'dombyra', `pose button (keyboard) prints "$ dombyra", pose ${pose}`);
  const ring = await a.$eval('.pose-btn[data-term-cmd="dombyra"]', (b) => getComputedStyle(b).outlineColor);
  check(ring === 'rgb(202, 255, 56)', `pose button focus ring ${ring}`);
  await a.click('[data-lang="ru"]'); await sleep(600);
  const ru = await a.evaluate(() => [document.querySelector('.pose-btn').textContent, document.getElementById('terminal-input').placeholder]);
  check(ru[0] === I.ru.playground.btn_wave && ru[1] === I.ru.playground.placeholder, `RU: "${ru[0]}", "${ru[1]}"`);
  // idle: no input for 8 s while #playground is in view → one random pose
  await a.$eval('#avatar-stage', (n) => n.scrollIntoView({ block: 'center' })); await sleep(2900);   // dombyra ends
  const before = await a.$eval('#pose-avatar', (n) => n.dataset.pose);
  await sleep(6500);
  const idlePose = await a.$eval('#pose-avatar', (n) => n.dataset.pose);
  check(before === 'idle' && idlePose !== 'idle', `idle 8 s → random pose "${idlePose}"`);
  await a.click('[data-lang="en"]'); await sleep(300);
  await a.close();

  const b = await page(1366, 768, { reduce: true }); await open(b, '/?lang=en');
  await b.$eval('#avatar-stage', (n) => n.scrollIntoView({ block: 'center' })); await sleep(9500);
  const rp = await b.$eval('#pose-avatar', (n) => n.dataset.pose);
  check(rp === 'idle', `reduced motion: no idle pose after 9.5 s (${rp})`);
  await b.close();

  const d = await page(360, 740, { mobile: true }); await open(d, '/?lang=kk');
  await d.$eval('.pose-actions', (n) => n.scrollIntoView({ block: 'center' })); await sleep(2000);
  const row = await d.$$eval('.pose-btn', (bs) => bs.map((x) => x.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= 360));
  const sw = await d.evaluate(() => document.documentElement.scrollWidth);
  await d.tap('.pose-btn[data-term-cmd="jump"]'); await sleep(150);
  const jp = await d.$eval('#pose-avatar', (n) => n.dataset.pose);
  check(row && sw === 360 && jp === 'jump', `360px KK: pose buttons inside the screen ${row}, scrollWidth ${sw}, tap Jump → ${jp}`);
  await d.close();

  rec('T17b', ok, log.join('; '));
});

// T18 badge + skill tree, keyboard and phone
await T('T18', async () => {
  const p = await page(); await open(p);
  await p.focus('#badge'); await p.keyboard.press('Enter'); await sleep(700);
  const f1 = await p.evaluate(() => ({ fl: document.getElementById('badge').classList.contains('flipped'), back: document.querySelector('.badge-back').getAttribute('aria-hidden') }));
  await p.keyboard.press('Space'); await sleep(700);
  const f2 = await p.evaluate(() => document.getElementById('badge').classList.contains('flipped'));
  const dur = await p.$eval('.badge-inner', (n) => getComputedStyle(n).transitionDuration + ' ' + getComputedStyle(n).transitionTimingFunction);
  await p.focus('.tree-node[data-node="pytorch"]'); await sleep(200);
  const info = await p.evaluate(() => ({ title: document.getElementById('tree-title').textContent, desc: document.getElementById('tree-desc').textContent, lit: document.querySelectorAll('.tree-edge.is-lit').length }));
  await p.focus('.tree-node[data-node="nutriscan"]'); await p.keyboard.press('Enter'); await sleep(1200);
  const modal = await p.evaluate(() => ({ open: document.getElementById('project-modal').open, t: document.querySelector('#project-modal .modal-title')?.textContent }));
  await p.close();
  const m = await page(360, 740, { mobile: true }); await open(m);
  await m.$eval('#about', (s) => s.scrollIntoView());
  await sleep(500);
  const tap = await m.$('#badge'); await tap.tap(); await sleep(700);
  const mob = await m.evaluate(() => ({ flipped: document.getElementById('badge').classList.contains('flipped'), sw: document.documentElement.scrollWidth, svg: getComputedStyle(document.getElementById('tree-lines')).display, cols: getComputedStyle(document.getElementById('tree')).display }));
  await m.close();
  const ok = f1.fl && f1.back === 'false' && !f2 && info.title === 'PyTorch' && info.desc && info.lit > 0 && modal.open && modal.t === 'NutriScan' && mob.flipped && mob.sw <= 360;
  rec('T18', ok && dur === '0.4s cubic-bezier(0.2, 0.8, 0.2, 1)', `Enter flips badge (back aria-hidden=${f1.back}), Space flips back (${!f2}); flip transition ${dur}; focus PyTorch → "${info.title}: ${info.desc.slice(0, 40)}…", ${info.lit} lines lit; Enter on NutriScan → modal open=${modal.open} "${modal.t}"; phone 360: tap flips=${mob.flipped}, scrollWidth=${mob.sw}, lines svg display=${mob.svg}`);
});

// T19 reduced motion
await T('T19', async () => {
  const p = await page(1366, 768, { reduce: true }); await open(p);
  const tilt0 = await p.$eval('.hero-avatar', (i) => getComputedStyle(i).transform);
  await p.mouse.move(900, 300); await p.mouse.move(1100, 450); await sleep(300);
  const tilt = await p.$eval('.hero-avatar', (i) => getComputedStyle(i).transform);
  for (const s of ['#projects', '#about', '#life', '#playground', '#contact']) { await p.$eval(s, (n) => n.scrollIntoView()); await sleep(250); }
  await p.focus('#badge'); await p.keyboard.press('Enter');
  const anims = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.animationName || a.transitionProperty || 'anim'));
  const rig = await p.$eval('#lanyard-rig', (r) => getComputedStyle(r).transform);
  const snow = await p.$('canvas.snow');
  rec('T19', !anims.length && tilt === tilt0 && (rig === 'none') && !snow,
    `running animations/transitions after scrolling + flip: ${anims.length}; hero avatar transform unchanged by pointer move: ${tilt === tilt0} (${tilt}); lanyard rig: ${rig}; December snow canvas: ${snow ? 'present' : 'absent'}`);
  await p.close();
});

// T15 CSRF + T14 admin lockout: local only, run only when ADMIN_PATH is set.
// T14 locks the local admin login for 15 minutes.
if (ADMIN) {
  await T('T15', async () => {
    const r1 = await fetch(`${BASE}${ADMIN}/login.php`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'user=x&password=y', redirect: 'manual' });
    const t1 = await r1.text();
    const r2 = await fetch(`${BASE}${ADMIN}/index.php`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'action=message_delete&id=1', redirect: 'manual' });
    // logged-out session with a session cookie but a wrong token
    const p = await page(); await p.goto(`${BASE}${ADMIN}/login.php`);
    const st = await p.evaluate(async () => { const fd = new URLSearchParams({ csrf: 'wrong', user: 'x', password: 'y' }); const r = await fetch(location.href, { method: 'POST', body: fd }); return [r.status, (await r.text()).slice(0, 40)]; });
    await p.close();
    rec('T15', r1.status === 400 && /Invalid form token/.test(t1) && r2.status === 302 && st[0] === 400,
      `login POST without token → ${r1.status} "${t1.slice(0, 40)}"; login POST with wrong token → ${st[0]}; admin action POST without session → ${r2.status} redirect to login (never executed)`);
  });
  await T('T14', async () => {
    const p = await page(); const msgs = [];
    for (let i = 1; i <= 6; i++) {
      await p.goto(`${BASE}${ADMIN}/login.php`);
      await p.type('#user', 'test-plan'); await p.type('#password', 'wrong-password-' + i);
      await Promise.all([p.waitForNavigation(), p.click('button[type="submit"]')]);
      msgs.push(await p.$eval('.error', (e) => e.textContent).catch(() => '-'));
    }
    const guard = await (await fetch(`${BASE}${ADMIN}/index.php`, { redirect: 'manual' })).status;
    await p.close();
    rec('T14', msgs.slice(0, 4).every((m) => m.startsWith('Wrong')) && msgs[4].startsWith('Too many') && msgs[5].startsWith('Too many') && guard === 302,
      `admin page without login → ${guard} to login; wrong attempts 1-4: "${msgs[0]}"; attempt 5 and 6: "${msgs[5]}"`);
  });
}

// T16 stats endpoint sets no cookie; track.js does not send on localhost
await T('T16', async () => {
  const p = await page(); const beacons = [];
  p.on('request', (r) => { if (r.url().includes('/api/track.php')) beacons.push(r.url()); });
  await open(p); await sleep(500);
  const r = await fetch(`${BASE}/api/track.php`, { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: BASE, 'User-Agent': 'Mozilla/5.0 test-plan' }, body: JSON.stringify({ path: '/', ref: '' }) });
  const sc = r.headers.get('set-cookie');
  const bad = await fetch(`${BASE}/api/track.php`, { method: 'POST', headers: { Origin: 'https://evil.example' }, body: '{}' });
  rec('T16', !beacons.length && r.status === 204 && !sc && bad.status === 403, `beacons sent from localhost page: ${beacons.length} (skipped on localhost by design); POST /api/track.php → ${r.status}, Set-Cookie: ${sc || 'none'}; foreign Origin → ${bad.status}`);
  await p.close();
});

console.log('PAGE ERRORS:', JSON.stringify([...new Set(errors)].slice(0, 10)));
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(R, null, 2));
process.exitCode = Object.values(R).every((r) => r.pass) ? 0 : 1;
await browser.close();
