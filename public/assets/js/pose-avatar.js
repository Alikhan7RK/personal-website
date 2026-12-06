/**
 * #playground mini-me: the main avatar is 2D, made of real pose pictures (img/poses/pose-*.webp,
 * cut from docs/design/avatar-3d-poses.png). It shows "idle" with a gentle breathing bob;
 * a click/tap or Enter on it waves.
 *
 * The terminal sends "avatar:action" events (wave, jump, dance, dombyra, football, reset).
 * The picture swaps to that pose with a short CSS animation (site.css, [data-pose]) and returns
 * to idle after ~2.5 s. With reduced motion the poses still swap, but CSS runs no animation.
 *
 * The three.js model (avatar3d.js) is an option: the "3D" button imports it only when clicked,
 * so three.js is never downloaded by default. While 3D runs, it handles the same events and
 * the 2D avatar ignores them. If WebGL is missing or 3D fails, the 2D avatar comes back.
 *
 * Idle: when the visitor stays in #playground for 8 s without moving, scrolling, tapping or typing,
 * one random pose plays once (never with reduced motion), in 2D or 3D.
 */
import { t, onLangChange } from './i18n.js?v=dev';
import { DOMBRA_MS } from './sound.js?v=dev';

// Natural sizes of the pictures (all 520 px tall), so width/height always match the file.
const POSES = {
  idle: 188, wave: 241, jump: 345, dance: 251, dombyra: 467, football: 388,
};
const ACTIONS = ['wave', 'jump', 'dance', 'dombyra', 'football'];
const HOLD_MS = 2500;
const holdFor = (name) => (name === 'dombyra' ? DOMBRA_MS : HOLD_MS);   // dombyra = the length of the recording
const IDLE_MS = 8000;
const src = (name) => `/img/poses/pose-${name}.webp?v=dev`;

let stage, avatar, img, live, toggle;
let pose = 'idle';
let timer = 0;
let mode = '2d';         // '2d' | 'loading' | '3d'
let destroy3d = null;

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const announce = (key) => { if (live) live.textContent = t(key); };

function show(name) {
  pose = name;
  img.src = src(name);
  img.width = POSES[name];
  img.height = 520;
  img.alt = t(`playground.pose_${name}`);
  // Remove and set the attribute again with a reflow between, so the same pose twice restarts its animation.
  delete avatar.dataset.pose;
  void avatar.offsetWidth;
  avatar.dataset.pose = name;
}

function act(name, source) {
  if (name !== 'reset' && !ACTIONS.includes(name)) return;
  clearTimeout(timer);
  if (name === 'reset') {
    show('idle');
  } else {
    show(name);
    timer = setTimeout(() => show('idle'), holdFor(name));
  }
  // Only a click/tap on the avatar is announced: terminal commands are read out by the terminal's log,
  // and an idle pose is decoration.
  if (source === 'pointer') announce(`terminal.avatar_${name}`);
}

function preload() {
  Object.keys(POSES).forEach((name) => { new Image().src = src(name); });
}

// ---------- optional 3D mode ----------
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();   // free the test context right away
    return true;
  } catch (e) {
    return false;
  }
}

function setMode(next) {
  mode = next;
  stage.dataset.avatar = next;
  toggle.setAttribute('aria-pressed', String(next === '3d'));
  toggle.setAttribute('aria-busy', String(next === 'loading'));
  avatar.hidden = next === '3d';
}

/** 3D could not start or stopped by itself: show the 2D avatar again. */
function back2d(messageKey) {
  destroy3d = null;
  setMode('2d');
  if (messageKey) announce(messageKey);
}

async function start3d() {
  if (reduceQuery.matches || !hasWebGL()) { announce('playground.mode_3d_fail'); return; }
  setMode('loading');
  try {
    const { initAvatar } = await import('./avatar3d.js?v=dev');
    if (mode !== 'loading') return;
    destroy3d = initAvatar(stage, () => back2d('playground.mode_3d_fail'));
    if (!destroy3d) { back2d('playground.mode_3d_fail'); return; }
    clearTimeout(timer);
    show('idle');
    setMode('3d');
    announce('playground.mode_3d_on');
  } catch (e) {
    console.warn('3D avatar not loaded, keeping the pictures:', e);
    back2d('playground.mode_3d_fail');
  }
}

function stop3d() {
  if (destroy3d) destroy3d();
  back2d('playground.mode_3d_off');
}

// ---------- idle: one random pose after 8 s without activity ----------
function initIdle(playground) {
  let timer = 0;
  let inView = false;
  let lastBump = 0;

  const fire = () => {
    timer = 0;
    if (!inView || document.hidden || reduceQuery.matches) return;
    const name = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
    // Same event as the terminal, so 2D and 3D both react; it waits for new activity before it can repeat.
    document.dispatchEvent(new CustomEvent('avatar:action', { detail: { name, source: 'idle' } }));
  };
  const arm = () => {
    clearTimeout(timer);
    timer = inView && !reduceQuery.matches ? setTimeout(fire, IDLE_MS) : 0;
  };
  const bump = () => {
    const now = Date.now();
    if (now - lastBump < 250) return;   // pointermove fires often: re-arm at most 4 times a second
    lastBump = now;
    arm();
  };

  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach((type) => {
    window.addEventListener(type, bump, { passive: true });
  });
  document.addEventListener('visibilitychange', arm);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    arm();
  }, { threshold: 0.2 }).observe(playground);
}

// ---------- init ----------
export function initPoseAvatar() {
  stage = document.getElementById('avatar-stage');
  avatar = document.getElementById('pose-avatar');
  img = document.getElementById('pose-img');
  live = document.getElementById('avatar-live');
  toggle = document.getElementById('avatar-3d-toggle');
  if (!stage || !avatar || !img || !toggle) return;

  setMode('2d');
  avatar.dataset.pose = 'idle';
  // A <button>: Enter and Space click too. Sent as an event like the terminal's, so sound.js hears it
  // (another pose stops the dombyra recording).
  avatar.addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('avatar:action', { detail: { name: 'wave', source: 'pointer' } }));
  });
  document.addEventListener('avatar:action', (e) => { if (mode !== '3d') act(e.detail.name, e.detail.source); });
  // The recording started (late on first use): the dombyra pose now ends when the sound ends ("ended");
  // the timer is only a fallback in case "ended" never comes.
  document.addEventListener('dombra:playing', (e) => {
    if (mode === '3d' || pose !== 'dombyra') return;
    clearTimeout(timer);
    timer = setTimeout(() => show('idle'), e.detail.left + 500);
  });
  document.addEventListener('dombra:ended', () => {
    if (mode === '3d' || pose !== 'dombyra') return;
    clearTimeout(timer);
    show('idle');
  });

  toggle.addEventListener('click', () => {
    if (mode === '3d') stop3d();
    else if (mode === '2d') start3d();
  });

  onLangChange(() => { img.alt = t(`playground.pose_${pose}`); });

  // Preload every pose once the visitor reaches #playground, so the swaps are instant.
  const playground = document.getElementById('playground');
  if (playground && 'IntersectionObserver' in window) initIdle(playground);
  if (playground && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      preload();
    });
    io.observe(playground);
  } else {
    preload();
  }
}
