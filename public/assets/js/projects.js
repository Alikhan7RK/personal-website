/**
 * Projects page: loads projects from /api/projects.php (managed in /admin),
 * then lets visitors filter by tag and search by typing.
 *
 * Expected HTML (see projects.html):
 *   <input id="project-search">  <div id="tag-chips">  <p id="result-count">  <div id="projects-list">
 *
 * - filter + search combine (tag AND text)
 * - search matches title, description and tags, ignoring case
 * - the current filter is kept in the URL (?tag=Angular&q=movie) so it can be shared
 * - all project data is inserted with textContent (never innerHTML) → no XSS from the database
 */
import { t, getLang, onLangChange } from './i18n.js';

const $ = (id) => document.getElementById(id);

let projects = [];
let activeTag = null;
let query = '';
let offline = false;

function readUrl() {
  const p = new URLSearchParams(location.search);
  activeTag = p.get('tag');
  query = p.get('q') || '';
}

function writeUrl() {
  const p = new URLSearchParams(location.search);
  activeTag ? p.set('tag', activeTag) : p.delete('tag');
  query ? p.set('q', query) : p.delete('q');
  const qs = p.toString();
  history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : ''));
}

const norm = (s) => (s || '').toLocaleLowerCase();

function matches(p) {
  if (activeTag && !p.tags.includes(activeTag)) return false;
  if (!query) return true;
  const words = norm(query).split(/\s+/).filter(Boolean);
  const hay = norm([p.title, p.summary, p.tags.join(' ')].join(' '));
  return words.every((w) => hay.includes(w));
}

/** Put text into el, wrapping search hits in <mark> (built with DOM nodes, not innerHTML). */
function highlight(el, text) {
  el.textContent = '';
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) { el.textContent = text; return; }
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  text.split(re).forEach((part, i) => {
    if (i % 2 === 1) {
      const m = document.createElement('mark');
      m.textContent = part;
      el.append(m);
    } else if (part) {
      el.append(document.createTextNode(part));
    }
  });
}

function renderChips() {
  const box = $('tag-chips');
  box.textContent = '';
  // tags sorted by how many projects use them
  const counts = {};
  projects.forEach((p) => p.tags.forEach((tag) => { counts[tag] = (counts[tag] || 0) + 1; }));
  const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));

  const make = (label, value) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(activeTag === value));
    b.addEventListener('click', () => {
      activeTag = activeTag === value ? null : value;
      writeUrl();
      renderChips();
      renderList();
    });
    return b;
  };
  box.append(make(t('projects.all'), null));
  tags.forEach((tag) => box.append(make(`${tag} · ${counts[tag]}`, tag)));
}

function card(p) {
  const art = document.createElement('article');
  art.className = 'card project';

  const h = document.createElement('h3');
  highlight(h, p.title);
  const d = document.createElement('p');
  highlight(d, p.summary || '');

  const tags = document.createElement('div');
  tags.className = 'tags';
  p.tags.forEach((tag) => {
    const s = document.createElement('span');
    s.className = 'tag';
    s.textContent = tag;
    tags.append(s);
  });

  const bottom = document.createElement('div');
  bottom.className = 'bottom';
  const links = document.createElement('div');
  links.className = 'links';
  [[p.url, 'projects.demo'], [p.repo, 'projects.code']].forEach(([href, key]) => {
    if (!href) return;
    const a = document.createElement('a');
    a.href = href;
    a.textContent = t(key);
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    links.append(a);
  });
  bottom.append(links);

  art.append(h, d, tags, bottom);
  return art;
}

function renderList() {
  const list = $('projects-list');
  const shown = projects.filter(matches);
  list.textContent = '';
  if (offline) {
    const n = document.createElement('p');
    n.className = 'notice';
    n.textContent = t('projects.offline_note');
    list.append(n);
  }
  if (!shown.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = t('projects.empty');
    list.append(empty);
  } else {
    const grid = document.createElement('div');
    grid.className = 'projects-grid';
    shown.forEach((p) => grid.append(card(p)));
    list.append(grid);
  }
  $('result-count').textContent = t('projects.showing', { shown: shown.length, total: projects.length });
}

async function load() {
  const list = $('projects-list');
  list.textContent = t('projects.loading');
  try {
    const res = await fetch(`/api/projects.php?lang=${getLang()}`);
    if (!res.ok) throw new Error(res.status);
    offline = res.headers.get('X-From-Cache') === '1';
    projects = (await res.json()).projects || [];
    if (activeTag && !projects.some((p) => p.tags.includes(activeTag))) activeTag = null;
    renderChips();
    renderList();
  } catch (e) {
    list.textContent = t('projects.error');
  }
}

export function initProjects() {
  if (!$('projects-list')) return;
  readUrl();
  const input = $('project-search');
  input.value = query;
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      query = input.value.trim();
      writeUrl();
      renderList();
    }, 120);
  });
  load();
  onLangChange(load);   // titles/descriptions come back translated from the API
}
