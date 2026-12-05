/**
 * #projects: cards in #project-grid and details in <dialog id="project-modal">.
 *
 * Data: /api/projects.php?lang=<lang> (managed in the private admin panel). When the API is not reachable
 * (Live Server has no PHP), /data/sample-projects.<lang>.json is used and #projects-note
 * ("Demo data") is shown.
 *
 * All project data goes into the DOM with createElement/textContent, never innerHTML.
 */
import { t, getLang, onLangChange } from './i18n.js?v=dev';

const grid = document.getElementById('project-grid');
const modal = document.getElementById('project-modal');
const note = document.getElementById('projects-note');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let projects = [];
let opener = null;      // the card button that opened the modal, gets focus back on close
let openSlug = null;
let request = 0;        // ignore answers to older requests after a quick language switch

/** The projects shown now, in the current language (used by the terminal). */
export const getProjects = () => projects;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** First sentence of the summary, for the card (the modal shows all of it). */
function shortSummary(text) {
  const m = (text || '').match(/^.+?[.!?](?=\s|$)/);
  return m ? m[0] : text || '';
}

/** Role up to the first dash or semicolon ("Sole developer – prepared…" → "Sole developer"). */
function shortRole(text) {
  return (text || '').split(/\s[–—-]\s|;/)[0].trim();
}

function tagList(tags, max = Infinity) {
  const ul = el('ul', 'tag-list');
  tags.slice(0, max).forEach((tag) => ul.append(el('li', 'tag', tag)));
  if (tags.length > max) ul.append(el('li', 'tag tag-more', `+${tags.length - max}`));
  return ul;
}

function card(p) {
  const art = el('article', 'card project-card');

  // The button inside the heading stretches over the whole card (CSS ::after),
  // so a click anywhere or Enter/Space on the focused title opens the modal.
  const h = el('h3', 'project-title');
  const btn = el('button', 'project-open', p.title);
  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.addEventListener('click', () => openModal(p.slug, btn));
  h.append(btn);

  const arrow = el('span', 'project-arrow');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';

  art.append(h, el('p', 'project-summary', shortSummary(p.summary)));
  if (p.role) art.append(el('p', 'project-role', `${t('projects.role')}: ${shortRole(p.role)}`));
  art.append(tagList(p.tags || [], 3), arrow);

  // Lime "ink" circle that grows from the cursor point.
  art.addEventListener('pointerenter', ink);
  art.addEventListener('pointermove', ink);
  return art;
}

function ink(e) {
  if (reduceMotion.matches) return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
}

function fillModal(p) {
  modal.textContent = '';
  const box = el('div', 'modal-box');

  const close = el('button', 'modal-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', t('projects.close'));
  close.addEventListener('click', () => modal.close());

  const title = el('h3', 'modal-title', p.title);
  title.id = 'project-modal-title';
  modal.setAttribute('aria-labelledby', title.id);

  const role = el('p', 'modal-role');
  role.append(el('strong', '', `${t('projects.role')}: `), document.createTextNode(p.role || ''));

  box.append(close, title, el('p', 'modal-summary', p.summary || ''));
  if (p.role) box.append(role);
  box.append(tagList(p.tags || []));

  if (p.repo) {
    const a = el('a', 'btn btn-light btn-block', t('projects.github'));
    a.href = p.repo;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    box.append(a);
  }
  modal.append(box);
}

function openModal(slug, from) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) return;
  opener = from;
  openSlug = slug;
  fillModal(p);
  modal.showModal();
  modal.querySelector('.modal-close').focus();
}

/**
 * Scroll to a project's card and open its modal (used by the skill tree in #about).
 * Closing the modal returns focus to that card. If the projects are not loaded, it only scrolls.
 */
export function openProject(slug) {
  if (!grid || !modal) return;
  const i = projects.findIndex((x) => x.slug === slug);
  const btn = i >= 0 ? grid.querySelectorAll('.project-open')[i] : null;
  const target = btn ? btn.closest('.project-card') : document.getElementById('projects');
  if (!target) return;
  const smooth = !reduceMotion.matches;
  target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
  if (btn) setTimeout(() => { if (!modal.open) openModal(slug, btn); }, smooth ? 600 : 0);
}

function render() {
  grid.textContent = '';
  projects.forEach((p) => grid.append(card(p)));
  // effects.js (reveal) and terminal.js (projects command) listen for this.
  document.dispatchEvent(new CustomEvent('projects:rendered'));
  if (modal.open) {
    // Language changed while the modal was open: show the same project in the new language
    // and point the focus-return at the new card button.
    const p = projects.find((x) => x.slug === openSlug);
    if (p) {
      fillModal(p);
      opener = [...grid.querySelectorAll('.project-open')][projects.indexOf(p)] || null;
    } else {
      modal.close();
    }
  }
}

function status(key) {
  grid.textContent = '';
  grid.append(el('p', 'projects-status', t(key)));
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok || !(res.headers.get('Content-Type') || '').includes('json')) throw new Error(url);
  const data = await res.json();
  if (!Array.isArray(data.projects)) throw new Error(url);
  return data.projects;
}

async function load() {
  const id = ++request;
  const lang = getLang();
  if (!projects.length) status('projects.loading');
  let list;
  let demo = false;
  try {
    list = await fetchJson(`/api/projects.php?lang=${lang}`);
  } catch (e) {
    try {
      list = await fetchJson(`/data/sample-projects.${lang}.json`);
      demo = true;
    } catch (e2) {
      if (id === request) { projects = []; note.hidden = true; status('projects.error'); }
      return;
    }
  }
  if (id !== request) return;
  projects = list;
  note.hidden = !demo;
  render();
}

export function initProjects() {
  if (!grid || !modal || !note) return;

  // Backdrop click: the click lands on <dialog> itself, outside .modal-box.
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  // Focus trap: Tab / Shift+Tab wrap around inside the dialog instead of leaving it.
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = [...modal.querySelectorAll('button, a[href]')];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // Esc closes natively; on every close, focus goes back to the card.
  modal.addEventListener('close', () => {
    openSlug = null;
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  });

  load();
  onLangChange(load);   // titles, summaries and roles come back translated
}
