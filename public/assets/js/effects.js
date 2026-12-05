/**
 * Page effects. Everything that moves is skipped with prefers-reduced-motion.
 *
 * initMenu      mobile menu (aria-expanded, Esc, closes on link click)
 * initNavState  aria-current on the header link and side dot of the section in view,
 *               thin lime scroll-progress bar (one rAF per frame, reads then writes)
 * initReveal    fade/slide-in once with IntersectionObserver; content is hidden only by
 *               the .reveal class that this code adds, so without JS nothing is hidden
 * initHeroTilt  avatar circle tilts toward the pointer (max 10deg, eased with rAF)
 * initStatus    "Almaty 21:06 · probably coding" pill, updated every minute
 * initCopyToast small "Copied from …" note on copy (the copied text is not changed)
 * initSnow      December snow on a canvas behind the hero content
 */
import { t, onLangChange } from './i18n.js?v=dev';

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reduceQuery.matches;

// ---------- mobile menu ----------
export function initMenu() {
  const btn = document.getElementById('menu-btn');
  const panel = document.getElementById('nav-panel');
  if (!btn || !panel) return;

  const desktop = window.matchMedia('(min-width: 850px)');

  const setOpen = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };

  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));

  panel.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      btn.focus();
    }
  });

  desktop.addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}

// ---------- active section + progress bar ----------
export function initNavState() {
  const sections = [...document.querySelectorAll('main > section[id]')];
  const links = [...document.querySelectorAll('.site-nav a[href^="#"], .side-dots a[href^="#"]')];
  const bar = document.querySelector('.scroll-progress span');
  if (!sections.length) return;

  let current = null;
  const setCurrent = (id) => {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  // A section is "in view" when it crosses a thin line 40% down the screen.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => {
      list.forEach((e) => { if (e.isIntersecting) setCurrent(e.target.id); });
    }, { rootMargin: '-40% 0px -59% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  let ticking = false;
  const update = () => {
    ticking = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const y = window.scrollY;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    // The last section may be too short to reach the line: at the very bottom it is current.
    if (max > 0 && y >= max - 2) setCurrent(sections[sections.length - 1].id);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
  if (!current) setCurrent(sections[0].id);
}

// ---------- reveal on scroll ----------
const REVEAL = [
  'main > section:not(.hero) .eyebrow',
  'main > section:not(.hero) .section-title',
  'main > section:not(.hero) .lead',
  '.facts .fact', '.about-card', '.lanyard', '.skill-tree', '.timeline-item', '.subject-card', '.edu-row .card',
  '.achievement', '.polaroids li', '.plans', '.terminal', '.avatar-stage',
  '.contact-links li', '.contact-form',
  '.arch', '.pipeline', '.info-card', '.how-list',
].join(', ');

export function initReveal() {
  if (!('IntersectionObserver' in window)) return;   // nothing is hidden then

  const io = new IntersectionObserver((list) => {
    const shown = list.filter((e) => e.isIntersecting).map((e) => e.target);
    // Small stagger for items that arrive together (max 5 steps).
    shown.forEach((el, i) => {
      el.style.setProperty('--reveal-delay', `${Math.min(i, 5) * 70}ms`);
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  const watch = (el) => { el.classList.add('reveal'); io.observe(el); };
  document.querySelectorAll(REVEAL).forEach(watch);

  // Project cards arrive later from the API. The first time they reveal like the rest;
  // when they are drawn again after a language switch they simply appear.
  let firstCards = true;
  document.addEventListener('projects:rendered', () => {
    const cards = document.querySelectorAll('#project-grid .project-card');
    if (firstCards) cards.forEach(watch);
    firstCards = false;
  });
}

// ---------- hero tilt ----------
export function initHeroTilt() {
  const hero = document.getElementById('home');
  const visual = hero && hero.querySelector('.hero-visual');
  const circle = hero && hero.querySelector('.hero-circle');
  if (!visual || !circle) return;

  const MAX = 10;   // degrees
  let target = { x: 0, y: 0 };
  let now = { x: 0, y: 0 };
  let pointer = null;
  let frame = 0;

  const loop = () => {
    frame = 0;
    if (pointer) {
      const r = visual.getBoundingClientRect();   // read (the visual itself is not transformed)
      const dx = (pointer.x - (r.left + r.width / 2)) / r.width;
      const dy = (pointer.y - (r.top + r.height / 2)) / r.height;
      target = { x: Math.max(-1, Math.min(1, dx)) * MAX, y: Math.max(-1, Math.min(1, dy)) * MAX };
    }
    now.x += (target.x - now.x) * 0.12;
    now.y += (target.y - now.y) * 0.12;
    circle.style.transform = `perspective(900px) rotateY(${now.x.toFixed(2)}deg) rotateX(${(-now.y).toFixed(2)}deg)`;   // write
    if (Math.abs(target.x - now.x) > 0.05 || Math.abs(target.y - now.y) > 0.05) frame = requestAnimationFrame(loop);
  };
  const kick = () => { if (!frame) frame = requestAnimationFrame(loop); };

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduced()) return;
    pointer = { x: e.clientX, y: e.clientY };
    kick();
  });
  hero.addEventListener('pointerleave', () => {
    pointer = null;
    target = { x: 0, y: 0 };
    kick();
  });
  reduceQuery.addEventListener('change', () => {
    if (!reduced()) return;
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = null;
    now = { x: 0, y: 0 };
    target = { x: 0, y: 0 };
    circle.style.removeProperty('transform');
  });
}

// ---------- live status pill ----------
function almatyNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit', weekday: 'short', month: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type) => (parts.find((p) => p.type === type) || {}).value;
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { hour: Number(get('hour')), minute: get('minute'), hh: get('hour'), weekday, month: Number(get('month')) };
}

/**
 * A playful guess by hour and weekday (0 = Sunday), always worded as "probably".
 * Activities only, never places: the pill must not tell anyone where he is on a schedule.
 */
function statusKey({ hour, weekday }) {
  const weekend = weekday === 0 || weekday === 6;
  if (hour < 7) return 'asleep';
  if (hour < 9) return 'waking';
  if (hour >= 19) return 'coding';
  if (!weekend) return hour < 17 ? 'studying' : 'training';
  return hour < 13 ? 'training' : 'resting';
}

export function initStatus() {
  const pill = document.getElementById('status-pill');
  if (!pill) return;
  const time = pill.querySelector('.status-time');
  const text = pill.querySelector('.status-text');

  const render = () => {
    const now = almatyNow();
    time.textContent = `${t('status.city')} ${now.hh}:${now.minute}`;
    text.textContent = t(`status.${statusKey(now)}`);
    pill.hidden = false;
  };
  render();
  // Update on the minute, then every 60 s.
  const msToNextMinute = 60000 - (Date.now() % 60000) + 50;
  setTimeout(() => { render(); setInterval(render, 60000); }, msToNextMinute);
  onLangChange(render);
}

// ---------- copy toast ----------
export function initCopyToast() {
  const toast = document.getElementById('copy-toast');
  if (!toast) return;
  let timer = 0;
  document.addEventListener('copy', () => {
    toast.textContent = t('toast.copied');
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => {
      toast.classList.remove('show');
      // Empty the status region after it hides, so a screen reader can announce the next copy too.
      setTimeout(() => { toast.textContent = ''; }, 300);
    }, 2400);
  });
}

// ---------- December snow ----------
export function initSnow() {
  const hero = document.getElementById('home');
  if (!hero || almatyNow().month !== 12 || reduced()) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'snow';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');

  let w = 0;
  let h = 0;
  let flakes = [];
  let frame = 0;
  let onScreen = true;
  let last = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, w / 14));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.2,
      speed: 18 + Math.random() * 38,      // px per second
      drift: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.5,
    }));
  };

  const draw = (time) => {
    frame = 0;
    const dt = Math.min(0.05, (time - (last || time)) / 1000);
    last = time;
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.drift += dt;
      f.x += Math.sin(f.drift) * 12 * dt;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = '#f5f4f0';
      ctx.fill();
    }
    start();
  };

  const start = () => {
    if (!frame && onScreen && !document.hidden && !reduced()) frame = requestAnimationFrame(draw);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  resize();
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) start(); else stop();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  reduceQuery.addEventListener('change', () => {
    if (reduced()) { stop(); ctx.clearRect(0, 0, w, h); } else start();
  });
  start();
}
