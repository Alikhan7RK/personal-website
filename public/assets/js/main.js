/**
 * Entry point, loaded on every page:
 *   <script type="module" src="/assets/js/main.js"></script>
 * Each feature checks whether its HTML exists on the page, so one script works everywhere.
 */
import { initI18n } from './i18n.js';
import { initProjects } from './projects.js';
import { initContact } from './contact.js';
import { initTracking } from './track.js';
import { initBuildInfo } from './build-info.js';
import { initMenu } from './effects.js';

document.documentElement.classList.add('js');   // CSS hides the mobile menu only when JS runs
initMenu();
initTracking();

await initI18n();      // translations first, so everything below renders in the right language
initProjects();
initContact();
initBuildInfo();
