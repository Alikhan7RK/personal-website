/**
 * #playground terminal.
 *
 * Commands: help, about, skills, projects, education, hobbies, contact, lang kk|ru|en,
 * theme lime|amber|cyan, clear, dombyra, marathon, and for the 3D mini-me: wave, jump, dance,
 * football, reset (dombyra also makes it play). Up/Down = history.
 * Every reply comes from the i18n files. Each entry in the log is stored as a function,
 * so after a language switch the whole log is drawn again in the new language.
 * Output uses createElement/textContent only (the visitor's input is never parsed as HTML).
 *
 * Extras: the ">_" header button and the Konami code (↑↑↓↓←→←→BA) scroll to the terminal
 * and focus its input. Keys are never taken while the visitor types in a field.
 */
import { t, setLang, LANGS, onLangChange } from './i18n.js?v=dev';
import { getProjects } from './projects.js?v=dev';
import { playSound } from './sound.js?v=dev';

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

let term, out, form, input;
let entries = [];          // { cmd: string|null, lines: () => [{ text, kind, key }] }
const history = [];
let historyPos = 0;
let draft = '';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const line = (text, kind = 'out', key) => ({ text, kind, key });

// ---------- commands ----------
const COMMANDS = {
  help: () => [line(t('terminal.help_intro'), 'dim'),
    ...HELP.map((c) => line(t(`terminal.h_${c}`), 'out', c === 'lang' ? 'lang kk|ru|en' : c === 'theme' ? 'theme lime|amber|cyan' : c))],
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
    add(cmdText, avatarAct(name) ? () => [line(t(`terminal.avatar_${name}`), 'ok')] : () => [line(t('terminal.avatar_off'), 'dim')]);
    return;
  }
  if (name === 'dombyra') {
    playSound('dombyra');
    if (avatarAct('dombyra')) {
      add(cmdText, () => [...COMMANDS.dombyra(), line(t('terminal.avatar_dombyra'), 'ok')]);
      return;
    }
  }
  const fn = COMMANDS[name];
  // The unknown command is cut to 30 characters so a long paste cannot flood the log.
  add(cmdText, fn || (() => [line(t('terminal.unknown', { cmd: name.slice(0, 30) }), 'err')]));
}

/** Ask the 3D avatar (avatar3d.js) to act. Returns false when it is not running (picture fallback). */
function avatarAct(name) {
  const stage = document.getElementById('avatar-stage');
  if (!stage || stage.dataset.avatar !== 'ready') return false;
  document.dispatchEvent(new CustomEvent('avatar:action', { detail: { name, source: 'terminal' } }));
  return true;
}

// ---------- drawing ----------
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
  entry.lines().forEach(({ text, kind, key }) => {
    const p = document.createElement('p');
    p.className = `term-line term-${kind}`;
    if (key) {
      const k = document.createElement('span');
      k.className = 'term-key';
      k.textContent = key;
      p.append(k);
    }
    p.append(document.createTextNode(text));
    frag.append(p);
  });
  return frag;
}

function add(cmd, lines) {
  const entry = { cmd, lines };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries = entries.slice(-MAX_ENTRIES);
    renderAll();
    return;
  }
  out.append(drawEntry(entry));   // only the new lines are added, so the live region reads only them
  out.scrollTop = out.scrollHeight;
}

function renderAll() {
  out.setAttribute('aria-busy', 'true');
  out.textContent = '';
  entries.forEach((e) => out.append(drawEntry(e)));
  out.scrollTop = out.scrollHeight;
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
  out = document.getElementById('terminal-output');
  form = document.getElementById('terminal-form');
  input = document.getElementById('terminal-input');
  if (!term || !out || !form || !input) return;

  let saved = null;
  try { saved = localStorage.getItem('terminal-theme'); } catch (e) { /* ignore */ }
  term.dataset.theme = THEMES.includes(saved) ? saved : 'lime';

  entries = [{ cmd: null, lines: () => [line(t('playground.welcome'), 'dim')] }];
  renderAll();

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
