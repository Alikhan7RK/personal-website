/**
 * Sound toggle (#sound-toggle): tiny Web Audio clicks, OFF by default, never autoplay.
 *
 * - The AudioContext is created only after the visitor turns sound on (a user gesture).
 * - The choice is remembered in localStorage ("sound" = "on" | "off").
 * - The button keeps one accessible name ("Sound") with aria-pressed; the visible text says on/off.
 * - Clicks play on buttons and .btn links; the terminal plays its own "enter" sound.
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

/** kind: "click" (buttons), "enter" (terminal), "dombyra" (a few plucked notes). */
export function playSound(kind = 'click') {
  if (!enabled) return;
  if (kind === 'enter') {
    blip(660, 0.05, 'square', 0.03);
    blip(990, 0.06, 'square', 0.025, 0.05);
  } else if (kind === 'dombyra') {
    [392, 440, 523, 440, 392].forEach((f, i) => blip(f, 0.35, 'triangle', 0.06, i * 0.16));
  } else {
    blip(520, 0.035);
  }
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

  onLangChange(render);
}
