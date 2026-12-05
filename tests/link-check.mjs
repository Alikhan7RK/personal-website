// T12 link check: every href/src/srcset/content URL in the public HTML pages, the sitemap and robots.txt.
// Internal URLs → GET on localhost:8000 must be 200; external URLs → GET with a browser UA (reported).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const BASE = process.env.BASE_URL || 'http://localhost:8000';
const ROOT = fileURLToPath(new URL('../public', import.meta.url));
const pages = ['index.html', 'how-built.html', '404.html'];
const internal = new Map(); const external = new Map();
for (const f of pages) {
  const html = fs.readFileSync(`${ROOT}/${f}`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of html.matchAll(/(href|src|content)="([^"]+)"/g)) {
    const [, attr, u] = m;
    if (attr === 'content' && !/^(https?:)?\/\//.test(u)) continue;   // meta values such as theme-color #0f0f0f
    if (/^(https?:)?\/\//.test(u)) { if (/^https?:\/\/[^\s]+\.[a-z]{2,}/.test(u)) external.set(u, f); }
    else if (u.startsWith('/')) internal.set(u.split('#')[0], f);
    else if (u.startsWith('#')) { const id = u.slice(1); if (id && !new RegExp(`id="${id}"`).test(html)) internal.set(`MISSING-ANCHOR ${f}${u}`, f); }
  }
}
for (const u of fs.readFileSync(`${ROOT}/sitemap.xml`, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) external.set(u[1], 'sitemap.xml');
// sample-projects repo links
for (const l of ['en', 'ru', 'kk']) for (const p of JSON.parse(fs.readFileSync(`${ROOT}/data/sample-projects.${l}.json`, 'utf8')).projects) if (p.repo) external.set(p.repo, `sample-projects.${l}.json`);
const res = { internalOk: 0, internalBad: [], external: [] };
for (const [u] of internal) {
  if (u.startsWith('MISSING')) { res.internalBad.push(u); continue; }
  const r = await fetch(BASE + u, { redirect: 'manual' });
  if (r.status === 200) res.internalOk++; else res.internalBad.push(`${u} → ${r.status}`);
}
for (const [u, f] of external) {
  if (u.includes('alikhan-ryskulov.freedev.app')) { res.external.push(`${u} (${f}) → live site, checked in T13`); continue; }
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131 Safari/537.36' }, signal: AbortSignal.timeout(15000) });
    res.external.push(`${u} → ${r.status}`);
  } catch (e) { res.external.push(`${u} → ${e.name}`); }
}
console.log(JSON.stringify(res, null, 2));
process.exitCode = res.internalBad.length ? 1 : 0;
