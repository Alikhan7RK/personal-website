// T13 (HTTPS + headers) and T20 (cache busting after deploy) on the live site, in headless Chrome.
// The host refuses plain curl, so a real browser is used. Prints JSON to compare with docs/test-plan.md.
import puppeteer from 'puppeteer-core';
const SITE = 'alikhan-ryskulov.freedev.app';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const b = await puppeteer.launch({ executablePath: CHROME, headless: true });
const p = await b.newPage();
await p.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36');
const chain = [];
p.on('response', (r) => { if (r.request().isNavigationRequest()) chain.push(`${r.status()} ${r.url()}`); });
const resp = await p.goto(`http://${SITE}/`, { waitUntil: 'networkidle0', timeout: 45000 });
await new Promise((r) => setTimeout(r, 3000));   // let a possible JS challenge reload the page
const final = p.url();
const h = resp.headers();
const sec = resp.securityDetails();
const info = await p.evaluate(async () => {
  const urls = [...document.querySelectorAll('link[rel=stylesheet],script[src]')].map((n) => n.href || n.src);
  let build = null;
  try { build = await (await fetch('/build-info.json', { cache: 'no-store' })).json(); } catch (e) { /* none */ }
  return { title: document.title, urls, build, footer: document.querySelector('[data-build-info]')?.textContent || '' };
});
// fetch the main module to see stamped imports
const mainUrl = info.urls.find((u) => u.includes('main.js'));
const mainSrc = mainUrl ? await p.evaluate(async (u) => (await fetch(u)).text(), mainUrl) : '';
const imports = [...mainSrc.matchAll(/\.js\?v=([a-z0-9]+)/g)].map((m) => m[1]);
const docHeaders = await p.evaluate(async () => { const r = await fetch('/', { cache: 'no-store' }); return Object.fromEntries([...r.headers].filter(([k]) => /strict|security-policy|x-content|referrer|set-cookie|cache/.test(k))); });
const cssHeaders = await p.evaluate(async (u) => { const r = await fetch(u, { cache: 'no-store' }); return r.headers.get('cache-control'); }, info.urls.find((u) => u.endsWith('.css') || u.includes('.css?')));
const cookies = (await p.cookies()).map((c) => c.name);
console.log(JSON.stringify({ chain, final, mainStatus: resp.status(), tls: sec && { protocol: sec.protocol(), issuer: sec.issuer(), subject: sec.subjectName(), validTo: new Date(sec.validTo() * 1000).toISOString() }, h: { hsts: h['strict-transport-security'] }, docHeaders, cssCache: cssHeaders, title: info.title, assetVersions: [...new Set(info.urls.map((u) => (u.match(/\?v=([a-z0-9]+)/) || [])[1]))], importVersions: [...new Set(imports)], build: info.build && { commit: info.build.commit, version: info.build.version, built_at: info.build.built_at }, footer: info.footer, cookies }, null, 2));
await b.close();
