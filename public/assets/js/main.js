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
import { initPoseAvatar } from './pose-avatar.js?v=dev';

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
initPoseAvatar();   // 2D pose avatar; three.js loads only when the visitor presses "3D"
