/**
 * Sound toggle (#sound-toggle): tiny Web Audio clicks, OFF by default, never autoplay.
 *
 * - The AudioContext is created only after the visitor turns sound on (a user gesture).
 * - The choice is remembered in localStorage ("sound" = "on" | "off").
 * - The button keeps one accessible name ("Sound") with aria-pressed; the visible text says on/off.
 * - Clicks play on buttons and .btn links; the terminal plays its own "enter" sound.
 *
 * Dombyra: the "dombyra" command (terminal or pose button) plays a real recording, /audio/dombra.mp3
 * (2.5 s excerpt of "Moon and stars" by Rustem4397, Wikimedia Commons, CC BY-SA 4.0; see README "Credits").
 * It is always started by a click or Enter, so it may play even with the toggle off (the terminal says so).
 * The file is fetched only on first use, plays at volume 0.6, and stops when another pose or "reset"
 * runs. The idle random pose never starts it.
 */
import { t, onLangChange } from './i18n.js?v=dev';

const KEY = 'sound';
let enabled = false;
let ctx = null;
let btn = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** One short blip. freq in Hz, length in seconds. */
function blip(freq, length, type = 'triangle', volume = 0.05, delay = 0) {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

/** kind: "click" (buttons), "enter" (terminal). */
export function playSound(kind = 'click') {
  if (!enabled) return;
  if (kind === 'enter') {
    blip(660, 0.05, 'square', 0.03);
    blip(990, 0.06, 'square', 0.025, 0.05);
  } else {
    blip(520, 0.035);
  }
}

// ---------- real dombyra recording ----------
const DOMBRA_SRC = '/audio/dombra.mp3?v=dev';
/** Length of /audio/dombra.mp3 in ms. The dombyra pose (2D and 3D) lasts exactly this long, so both end together. */
export const DOMBRA_MS = 2500;
let dombra = null;

/** Play the recording from the start. Call only from a click/Enter handler (a user gesture). */
export function playDombra() {
  if (!dombra) {
    dombra = new Audio(DOMBRA_SRC);   // created here, so the file is downloaded only on first use
    dombra.volume = 0.6;
    // The first play starts late (download), and a stall can pause it: each time sound really starts,
    // tell the avatars how much is left, and when it ends, so the dombyra pose ends together with the sound.
    dombra.addEventListener('playing', () => {
      const left = Math.max(0, DOMBRA_MS - dombra.currentTime * 1000);
      document.dispatchEvent(new CustomEvent('dombra:playing', { detail: { left } }));
    });
    dombra.addEventListener('ended', () => document.dispatchEvent(new CustomEvent('dombra:ended')));
  }
  dombra.currentTime = 0;
  const p = dombra.play();
  if (p) p.catch(() => { /* blocked or not loaded: the pose still plays, silently */ });
}

export function stopDombra() {
  if (!dombra || dombra.paused) return;
  dombra.pause();
  dombra.currentTime = 0;
}

function render() {
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(enabled));
  btn.setAttribute('aria-label', t('header.sound'));
  btn.textContent = t(enabled ? 'header.sound_on' : 'header.sound_off');
}

export function initSound() {
  btn = document.getElementById('sound-toggle');
  if (!btn) return;
  try { enabled = localStorage.getItem(KEY) === 'on'; } catch (e) { /* storage blocked */ }
  render();

  btn.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) { /* ignore */ }
    render();
    playSound('click');   // confirms "on"; silent when turning off
  });

  // Clicks on other buttons and button-like links. The terminal's Run button is skipped:
  // the terminal plays "enter" itself (Enter in the input also "clicks" the submit button).
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, .btn, .pill-btn');
    if (!target || target === btn || target.classList.contains('terminal-run')) return;
    playSound('click');
  });

  // Another pose or "reset" (terminal, pose buttons, a click on the avatar) stops the dombyra.
  // The idle random pose is decoration: it neither starts nor stops it.
  document.addEventListener('avatar:action', (e) => {
    if (e.detail.name !== 'dombyra' && e.detail.source !== 'idle') stopDombra();
  });

  onLangChange(render);
}
