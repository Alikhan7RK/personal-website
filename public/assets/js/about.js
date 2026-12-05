/**
 * #about extras (AGENTS.md interactions 13 and 14).
 *
 * initBadge      lanyard badge: swings like a pendulum, drag with mouse/touch, click/Enter/Space flips it.
 *                Arrow Left/Right give it a push. With reduced motion it never moves, it only flips.
 * initSkillTree  4 columns of buttons (Basics → Tools → Frameworks → Projects) with SVG lines between them.
 *                Hover/focus/click lights up everything a node builds on and leads to; a project node
 *                scrolls to its card and opens the modal. Below 850px the CSS turns it into a plain list.
 *
 * Only textContent and CSSOM (el.style) are used, so the strict CSP stays intact.
 */
import { t, onLangChange } from './i18n.js?v=dev';
import { openProject } from './projects.js?v=dev';

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reduceQuery.matches;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// ---------- lanyard badge ----------
export function initBadge() {
  const stage = document.getElementById('lanyard');
  const rig = document.getElementById('lanyard-rig');
  const badge = document.getElementById('badge');
  if (!stage || !rig || !badge) return;
  const front = badge.querySelector('.badge-front');
  const back = badge.querySelector('.badge-back');

  let angle = 0;           // radians, 0 = hanging straight down
  let vel = 0;
  let raf = 0;
  let drag = null;
  let dragged = false;     // the last pointer press was a drag, so its click must not flip

  const draw = () => { rig.style.transform = angle ? `rotate(${angle}rad)` : ''; };

  // Damped pendulum, one step per frame; stops itself when it is at rest.
  const step = () => {
    raf = 0;
    if (!drag) {
      vel = (vel - 0.006 * Math.sin(angle)) * 0.985;
      angle += vel;
      if (Math.abs(vel) < 0.0002 && Math.abs(angle) < 0.002) { angle = 0; vel = 0; }
    }
    draw();
    if (drag || angle || vel) raf = requestAnimationFrame(step);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(step); };
  const push = (v) => {
    if (reduced()) return;
    vel = clamp(vel + v, -0.12, 0.12);
    run();
  };

  // Angle from the pivot (top centre of the stage, which never rotates) to the pointer.
  const angleTo = (e) => {
    const r = stage.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = Math.max(e.clientY - r.top, 40);
    return clamp(-Math.atan2(dx, dy), -1.2, 1.2);
  };

  badge.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (reduced() || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, moved: false, prev: angle };
    vel = 0;
    try { badge.setPointerCapture(e.pointerId); } catch (err) { /* old browsers: fine without */ }
  });
  badge.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.moved = true;
    const a = angleTo(e);
    vel = clamp(a - drag.prev, -0.15, 0.15);
    drag.prev = a;
    angle = a;
    run();
  });
  const release = () => {
    if (!drag) return;
    dragged = drag.moved;
    drag = null;
    run();
  };
  badge.addEventListener('pointerup', release);
  badge.addEventListener('pointercancel', release);

  const flip = () => {
    const flipped = badge.classList.toggle('flipped');
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    push(0.025);
  };
  // Enter and Space fire "click" on a button natively (e.detail is 0 then).
  badge.addEventListener('click', (e) => {
    if (e.detail !== 0 && dragged) { dragged = false; return; }
    flip();
  });
  badge.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); push(0.05); }
    if (e.key === 'ArrowRight') { e.preventDefault(); push(-0.05); }
  });

  // A small hello-swing the first time the badge scrolls into view.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      push(0.05);
    }, { threshold: 0.5 });
    io.observe(stage);
  }
}

// ---------- skill tree ----------
// parents = the nodes it builds on (only links that content.md supports).
const NODES = {
  java: [], javascript: [], typescript: [], python: [], sql: [],
  git: [], linux: [], cisco: [], postgresql: ['sql'],
  angular: ['javascript', 'typescript'], drf: ['python'], pytorch: ['python'], yolo: ['python'],
  smartcampus: ['typescript', 'git'],
  cinetrack: ['angular', 'drf'],
  nutriscan: ['angular', 'drf', 'pytorch'],
  wildlife: ['yolo'],
};
const SVG_NS = 'http://www.w3.org/2000/svg';
const wide = window.matchMedia('(min-width: 850px)');

export function initSkillTree() {
  const tree = document.getElementById('tree');
  const svg = document.getElementById('tree-lines');
  if (!tree || !svg) return;
  const kindEl = document.getElementById('tree-kind');
  const titleEl = document.getElementById('tree-title');
  const descEl = document.getElementById('tree-desc');
  const pathEl = document.getElementById('tree-path');

  const buttons = {};
  tree.querySelectorAll('.tree-node').forEach((b) => { buttons[b.dataset.node] = b; });
  const children = {};
  Object.keys(NODES).forEach((id) => { children[id] = []; });
  Object.entries(NODES).forEach(([id, parents]) => parents.forEach((p) => children[p].push(id)));

  // One <path> per link, created once; draw() only updates their "d".
  const edges = [];
  Object.entries(NODES).forEach(([to, parents]) => parents.forEach((from) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.classList.add('tree-edge');
    if (buttons[to].classList.contains('tree-project')) path.classList.add('to-project');
    svg.append(path);
    edges.push({ from, to, path });
  }));

  const draw = () => {
    if (!wide.matches) return;   // phones: plain list, lines hidden by CSS
    const box = tree.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    edges.forEach(({ from, to, path }) => {
      const a = buttons[from].getBoundingClientRect();
      const b = buttons[to].getBoundingClientRect();
      const x1 = a.right - box.left;
      const y1 = a.top + a.height / 2 - box.top;
      const x2 = b.left - box.left;
      const y2 = b.top + b.height / 2 - box.top;
      const mx = (x1 + x2) / 2;
      path.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
    });
  };

  const walk = (id, next, out = new Set()) => {
    out.add(id);
    next[id].forEach((k) => { if (!out.has(k)) walk(k, next, out); });
    return out;
  };

  let selected = null;   // clicked skill (sticks until clicked again or Esc)
  let hovered = null;    // pointer or keyboard focus

  const label = (id) => buttons[id].textContent.trim();
  const list = (ids) => ids.map(label).join(', ');

  const render = () => {
    const focus = hovered || selected;
    const up = focus ? walk(focus, NODES) : new Set();
    const down = focus ? walk(focus, children) : new Set();
    Object.entries(buttons).forEach(([id, b]) => {
      const lit = up.has(id) || down.has(id);
      b.classList.toggle('is-lit', !!focus && lit);
      b.classList.toggle('is-dim', !!focus && !lit);
      b.classList.toggle('is-focus', id === focus);
      if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(id === selected));
    });
    edges.forEach(({ from, to, path }) => {
      const lit = (up.has(from) && up.has(to)) || (down.has(from) && down.has(to));
      path.classList.toggle('is-lit', !!focus && lit);
      path.classList.toggle('is-dim', !!focus && !lit);
    });

    if (!focus) {
      kindEl.textContent = t('about.tree_how_kind');
      titleEl.textContent = t('about.tree_how_title');
      descEl.textContent = t('about.tree_how_desc');
      pathEl.textContent = '';
      return;
    }
    const project = buttons[focus].classList.contains('tree-project');
    kindEl.textContent = t(project ? 'about.tree_kind_project' : 'about.tree_kind_skill');
    titleEl.textContent = label(focus);
    descEl.textContent = t(`about.tree_d_${focus}`);
    const parts = [];
    if (NODES[focus].length) parts.push(`${t('about.tree_from')}: ${list(NODES[focus])}`);
    if (children[focus].length) parts.push(`${t('about.tree_to')}: ${list(children[focus])}`);
    pathEl.textContent = parts.join(' · ');
  };

  Object.entries(buttons).forEach(([id, b]) => {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = id; render(); } });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && hovered === id) { hovered = null; render(); } });
    b.addEventListener('focus', () => { hovered = id; render(); });
    b.addEventListener('blur', () => { if (hovered === id) { hovered = null; render(); } });
    b.addEventListener('click', () => {
      if (b.dataset.slug) { openProject(b.dataset.slug); return; }
      selected = selected === id ? null : id;
      render();
    });
  });
  tree.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && selected) { selected = null; render(); }
  });

  render();
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(tree);
  else window.addEventListener('resize', draw);
  wide.addEventListener('change', draw);
  onLangChange(() => { render(); draw(); });   // labels change length, so the lines move too
}

export function initAbout() {
  initBadge();
  initSkillTree();
}
