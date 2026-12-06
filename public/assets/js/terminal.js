/**
 * #playground terminal.
 *
 * Commands: help, about, skills, projects, education, hobbies, contact, lang kk|ru|en,
 * theme lime|amber|cyan, clear, dombyra, marathon, and for the mini-me (2D poses or the 3D model):
 * wave, jump, dance, football, reset (dombyra also makes it play and plays a real dombyra recording,
 * see sound.js). Up/Down = history.
 * Every reply comes from the i18n files. Each entry in the log is stored as a function,
 * so after a language switch the whole log is drawn again in the new language.
 * Output uses createElement/textContent only (the visitor's input is never parsed as HTML).
 *
 * Extras: the ">_" header button and the Konami code (↑↑↓↓←→←→BA) scroll to the terminal
 * and focus its input. Keys are never taken while the visitor types in a field.
 *
 * Like a real terminal, the "$" line follows the last output line (output and form scroll together
 * in #terminal-screen). A click anywhere in the window focuses the input, unless text is being selected.
 * Commands in the welcome line and in "help" are buttons; any element with data-term-cmd (also the pose
 * buttons under the avatar) runs its command as if it was typed.
 */
import { t, setLang, LANGS, onLangChange } from './i18n.js?v=dev';
import { getProjects } from './projects.js?v=dev';
import { playSound, playDombra } from './sound.js?v=dev';

const THEMES = ['lime', 'amber', 'cyan'];
const MAX_ENTRIES = 80;
const SKILLS = ['Python', 'Java', 'JavaScript', 'TypeScript', 'SQL', 'Git', 'Linux', null,
  'Angular', 'Django REST Framework', 'PostgreSQL', 'PyTorch', 'YOLO'];   // null = translated "Cisco networking"
const COURSES = ['Software Engineering', 'Deep Learning', 'Cyber Security Fundamentals',
  'Basics of Information Systems', 'Fundamentals of Business for Information Systems',
  'Advanced English through Media and Current Affairs'];
const HOBBIES = ['football', 'volleyball', 'running', 'gym', 'chess', 'dombyra', 'motion'];
const HELP = ['help', 'about', 'skills', 'projects', 'education', 'hobbies', 'contact', 'lang', 'theme', 'clear', 'dombyra', 'marathon',
  'wave', 'jump', 'dance', 'football', 'reset'];
const AVATAR = ['wave', 'jump', 'dance', 'football', 'reset'];
const WELCOME = ['help', 'about', 'skills', 'projects', 'education', 'hobbies', 'contact', 'dombyra', 'marathon'];
const NEEDS_ARG = ['lang', 'theme'];   // their help key shows the arguments, so it is not a button

let term, screen, out, form, input;
let entries = [];          // { cmd: string|null, lines: () => [{ text, kind, key, keyCmd, cmds }] }
const history = [];
let historyPos = 0;
let draft = '';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const line = (text, kind = 'out', key, extra = {}) => ({ text, kind, key, ...extra });
const welcome = () => [line(t('playground.welcome'), 'dim', undefined, { cmds: WELCOME })];

// ---------- commands ----------
const COMMANDS = {
  help: () => [line(t('terminal.help_intro'), 'dim'),
    ...HELP.map((c) => (NEEDS_ARG.includes(c)
      ? line(t(`terminal.h_${c}`), 'out', c === 'lang' ? 'lang kk|ru|en' : 'theme lime|amber|cyan')
      : line(t(`terminal.h_${c}`), 'out', c, { keyCmd: c })))],
  about: () => [line(t('about.bio'))],
  skills: () => [line(t('terminal.skills_intro'), 'dim'),
    line(SKILLS.map((s) => s || t('about.skill_cisco')).join(' · '), 'ok')],
  projects: () => {
    const list = getProjects();
    if (!list.length) return [line(t('projects.loading'), 'dim')];
    return [line(t('terminal.projects_intro'), 'dim'),
      ...list.map((p) => line(`${p.title} — ${(p.tags || []).join(', ')}`, 'out', '•')),
      line(t('terminal.projects_hint'), 'dim')];
  },
  education: () => [
    line(t('education.kbtu_name'), 'out', '2024–2028'),
    line(t('education.lyceum_name'), 'out', '2013–2024'),
    line(`${t('education.current_title')}:`, 'dim'),
    line(COURSES.join(' · '), 'ok')],
  hobbies: () => [line(HOBBIES.map((h) => t(`life.hobby_${h}`)).join(' · '), 'ok')],
  contact: () => [
    line('alikhanryskulov898@gmail.com', 'out', t('contact.link_email')),
    line('github.com/Alikhan7RK', 'out', 'GitHub'),
    line('linkedin.com/in/alikhan-ryskulov-4044983a5', 'out', 'LinkedIn'),
    line('@ryskulovaleka', 'out', 'Telegram')],
  dombyra: () => [line(t('terminal.dombyra_1'), 'ok'), line(t('terminal.dombyra_2'))],
  marathon: () => [line(t('terminal.marathon_1'), 'ok'), line('[■■■■■■■■■■■■■■■■■■■■■] 🏁', 'out'), line(t('terminal.marathon_2'))],
};

function run(raw) {
  const cmdText = raw.trim().replace(/\s+/g, ' ');
  if (!cmdText) return;
  history.push(cmdText);
  historyPos = history.length;
  draft = '';
  playSound('enter');

  const [name, arg = ''] = cmdText.toLowerCase().split(' ');

  if (name === 'clear') {
    entries = [];
    renderAll();
    return;
  }
  if (name === 'lang') {
    if (LANGS.includes(arg)) {
      add(cmdText, () => [line(t('terminal.lang_ok'), 'ok')]);
      setLang(arg);   // fires langchange → the log is drawn again in the new language
    } else {
      add(cmdText, () => [line(t('terminal.lang_usage'), 'err')]);
    }
    return;
  }
  if (name === 'theme') {
    if (THEMES.includes(arg)) {
      setTheme(arg);
      add(cmdText, () => [line(t('terminal.theme_ok', { name: arg }), 'ok')]);
    } else {
      add(cmdText, () => [line(t('terminal.theme_usage'), 'err')]);
    }
    return;
  }
  if (AVATAR.includes(name)) {
    if (avatarAct(name)) {
      add(cmdText, () => [line(t(`terminal.avatar_${name}`), 'ok')]);
      return;
    }
  }
  if (name === 'dombyra') {
    playDombra();   // run() is always a click or Enter, so the browser allows the audio
    const acted = avatarAct('dombyra');
    add(cmdText, () => [...COMMANDS.dombyra(),
      ...(acted ? [line(t('terminal.avatar_dombyra'), 'ok')] : []),
      line(t('terminal.dombyra_sound'), 'dim')]);
    return;
  }
  const fn = COMMANDS[name];
  // The unknown command is cut to 30 characters so a long paste cannot flood the log.
  add(cmdText, fn || (() => [line(t('terminal.unknown', { cmd: name.slice(0, 30) }), 'err')]));
}

/** Ask the mini-me (pose-avatar.js, or avatar3d.js in 3D mode) to act. False when there is none on the page. */
function avatarAct(name) {
  if (!document.getElementById('avatar-stage')) return false;
  document.dispatchEvent(new CustomEvent('avatar:action', { detail: { name, source: 'terminal' } }));
  return true;
}

// ---------- drawing ----------
function cmdButton(cmd, className) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.dataset.termCmd = cmd;
  b.textContent = cmd;
  return b;
}

function drawEntry(entry) {
  const frag = document.createDocumentFragment();
  if (entry.cmd !== null) {
    const p = document.createElement('p');
    p.className = 'term-line term-cmd';
    const prompt = document.createElement('span');
    prompt.className = 'term-prompt';
    prompt.textContent = 'visitor@alikhan:~$ ';
    p.append(prompt, document.createTextNode(entry.cmd));
    frag.append(p);
  }
  entry.lines().forEach(({ text, kind, key, keyCmd, cmds }) => {
    const p = document.createElement('p');
    p.className = `term-line term-${kind}`;
    if (keyCmd) {
      p.append(cmdButton(keyCmd, 'term-key term-link'));
    } else if (key) {
      const k = document.createElement('span');
      k.className = 'term-key';
      k.textContent = key;
      p.append(k);
    }
    p.append(document.createTextNode(text));
    frag.append(p);
    if (cmds) {
      const row = document.createElement('p');
      row.className = 'term-line term-cmds';
      cmds.forEach((c) => row.append(cmdButton(c, 'term-chip term-link')));
      frag.append(row);
    }
  });
  return frag;
}

/** Only the newest command buttons stay in the Tab order, so Tab does not walk through the whole log. */
function retireLinks() {
  out.querySelectorAll('.term-link').forEach((b) => { b.tabIndex = -1; });
}

function scrollDown() {
  screen.scrollTop = screen.scrollHeight;
}

function add(cmd, lines) {
  const entry = { cmd, lines };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries = entries.slice(-MAX_ENTRIES);
    renderAll();
    return;
  }
  const frag = drawEntry(entry);
  if (frag.querySelector('.term-link')) retireLinks();
  out.append(frag);   // only the new lines are added, so the live region reads only them
  scrollDown();
}

function renderAll() {
  out.setAttribute('aria-busy', 'true');
  out.textContent = '';
  entries.forEach((e) => {
    const frag = drawEntry(e);
    if (frag.querySelector('.term-link')) retireLinks();
    out.append(frag);
  });
  scrollDown();
  out.setAttribute('aria-busy', 'false');
}

function setTheme(name) {
  term.dataset.theme = name;
  try { localStorage.setItem('terminal-theme', name); } catch (e) { /* ignore */ }
}

// ---------- focus helpers: ">_" button and Konami code ----------
export function focusTerminal(message) {
  if (!term) return;
  if (message) add(null, () => [line(t(message), 'ok')]);
  // Next frame: the mobile menu (which locks page scrolling) has closed by then.
  requestAnimationFrame(() => {
    term.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
    input.focus({ preventScroll: true });
  });
}

function isTyping(el) {
  return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
let konamiPos = 0;

function onGlobalKey(e) {
  if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) { konamiPos = 0; return; }
  // Arrows by e.key, letters by e.code, so B and A also work on a Russian or Kazakh keyboard.
  const key = e.key.startsWith('Arrow') ? e.key : e.code;
  if (key === KONAMI[konamiPos]) {
    konamiPos += 1;
    if (konamiPos === KONAMI.length) {
      konamiPos = 0;
      focusTerminal('terminal.konami');
    }
  } else {
    konamiPos = key === KONAMI[0] ? 1 : 0;
  }
}

// ---------- init ----------
export function initTerminal() {
  term = document.getElementById('terminal');
  screen = document.getElementById('terminal-screen');
  out = document.getElementById('terminal-output');
  form = document.getElementById('terminal-form');
  input = document.getElementById('terminal-input');
  if (!term || !screen || !out || !form || !input) return;

  let saved = null;
  try { saved = localStorage.getItem('terminal-theme'); } catch (e) { /* ignore */ }
  term.dataset.theme = THEMES.includes(saved) ? saved : 'lime';

  entries = [{ cmd: null, lines: welcome }];
  renderAll();

  // Command buttons: in the log, and the pose buttons under the avatar.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-term-cmd]');
    if (b) run(b.dataset.termCmd);
  });

  // A click anywhere in the window focuses the input, unless it hit a control or the visitor selected text.
  term.addEventListener('click', (e) => {
    if (e.target.closest('button, a, input')) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && term.contains(sel.anchorNode)) return;
    input.focus({ preventScroll: true });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = input.value;
    input.value = '';
    run(value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && history.length) {
      e.preventDefault();
      if (historyPos === history.length) draft = input.value;
      historyPos = Math.max(0, historyPos - 1);
      input.value = history[historyPos];
    } else if (e.key === 'ArrowDown' && historyPos < history.length) {
      e.preventDefault();
      historyPos += 1;
      input.value = historyPos === history.length ? draft : history[historyPos];
    }
  });

  const shortcut = document.getElementById('terminal-shortcut');
  if (shortcut) {
    shortcut.addEventListener('click', (e) => {
      e.preventDefault();
      focusTerminal();
    });
  }
  document.addEventListener('keydown', onGlobalKey);

  onLangChange(renderAll);
  // "projects" lines depend on data that arrives after a language switch.
  document.addEventListener('projects:rendered', renderAll);
}
