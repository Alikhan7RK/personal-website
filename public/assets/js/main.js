/**
 * Entry point, loaded on every page:
 *   <script type="module" src="/assets/js/main.js"></script>
 * Each feature checks whether its HTML exists on the page, so one script works everywhere.
 */
import { initI18n } from './i18n.js?v=dev';
import { initProjects } from './projects.js?v=dev';
import { initContact } from './contact.js?v=dev';
import { initTracking } from './track.js?v=dev';
import { initBuildInfo } from './build-info.js?v=dev';
import {
  initMenu, initNavState, initReveal, initHeroTilt, initStatus, initCopyToast, initSnow,
} from './effects.js?v=dev';
import { initTerminal } from './terminal.js?v=dev';
import { initSound } from './sound.js?v=dev';
import { initAbout } from './about.js?v=dev';

document.documentElement.classList.add('js');   // CSS hides the mobile menu only when JS runs
initMenu();
initNavState();
initReveal();
initHeroTilt();
initSnow();
initTracking();

await initI18n();      // translations first, so everything below renders in the right language
initSound();
initStatus();
initCopyToast();
initTerminal();
initProjects();
initAbout();
initContact();
initBuildInfo();
initAvatarLoader();

/**
 * 3D mini-me: three.js (~800 KB) is loaded only when #playground comes into view, and only if
 * WebGL works and reduced motion is off. A dynamic import that fails just leaves the picture,
 * so the rest of the page never depends on it.
 */
function initAvatarLoader() {
  const stage = document.getElementById('avatar-stage');
  const playground = document.getElementById('playground');
  if (!stage || !playground || !('IntersectionObserver' in window)) return;
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hasWebGL = () => {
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
  };

  const io = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting || reduce()) return;
    io.disconnect();
    if (!hasWebGL()) { stage.dataset.avatar = 'off'; return; }
    try {
      const { initAvatar } = await import('./avatar3d.js?v=dev');
      initAvatar(stage);
    } catch (e) {
      stage.dataset.avatar = 'off';
      console.warn('3D avatar not loaded, showing the picture:', e);
    }
  });
  io.observe(playground);
}
