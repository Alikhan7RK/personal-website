/**
 * Internationalisation (KZ / RU / EN) with JSON translation files.
 *
 * In HTML:
 *   <h1 data-i18n="home.title"></h1>                 → text from /i18n/<lang>.json
 *   <img data-i18n-attr="alt:hero.avatar_alt">
 *   <button data-lang="ru">RU</button>               → language switcher
 * In JS:
 *   import { t, getLang, onLangChange } from './i18n.js?v=dev';
 *   t('projects.github')                             → "View on GitHub"
 *   t('some.key', { name: 'A' })                     → "{name}" placeholders are filled in
 *
 * Language choice: ?lang= in the URL → saved choice → browser language → English.
 * Missing keys fall back to English, then to the key itself (so you notice it).
 */
export const LANGS = ['en', 'ru', 'kk'];
const DEFAULT = 'en';
const cache = {};
let current = DEFAULT;
let dict = {};
let fallback = {};

function pickInitial() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem('lang');
    if (LANGS.includes(saved)) return saved;
  } catch (e) { /* storage blocked: ignore */ }
  const nav = (navigator.language || '').slice(0, 2).toLowerCase();
  if (nav === 'kk') return 'kk';
  if (nav === 'ru') return 'ru';
  return DEFAULT;
}

async function load(lang) {
  if (!cache[lang]) {
    const res = await fetch(`/i18n/${lang}.json`);
    if (!res.ok) throw new Error(`i18n: cannot load ${lang}`);
    cache[lang] = await res.json();
  }
  return cache[lang];
}

function lookup(obj, key) {
  return key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
}

export function t(key, vars = {}) {
  let s = lookup(dict, key);
  if (typeof s !== 'string') s = lookup(fallback, key);
  if (typeof s !== 'string') return key;
  return s.replace(/\{(\w+)\}/g, (_, name) => (vars[name] !== undefined ? vars[name] : `{${name}}`));
}

export const getLang = () => current;

export function onLangChange(fn) {
  document.addEventListener('langchange', (e) => fn(e.detail.lang));
}

/** Fill every [data-i18n] and [data-i18n-attr] element under root. */
export function translate(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

export async function setLang(lang) {
  if (!LANGS.includes(lang)) lang = DEFAULT;
  try {
    fallback = await load(DEFAULT);
    dict = await load(lang);
  } catch (e) {
    console.warn(e);
    lang = DEFAULT;
    dict = fallback;
  }
  current = lang;
  document.documentElement.lang = lang;
  try { localStorage.setItem('lang', lang); } catch (e) { /* ignore */ }
  translate();
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
}

export async function initI18n() {
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
  await setLang(pickInitial());
}
