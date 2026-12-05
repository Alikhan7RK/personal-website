/**
 * Footer build info: "v1.4.0 · a3f9c21 · built 2 hours ago"
 * /build-info.json is written automatically by the GitHub Actions deploy (see .github/workflows/deploy.yml).
 *
 * Expected HTML: <span class="build-info" data-build-info></span>
 */
import { t, getLang, onLangChange } from './i18n.js?v=dev';

let info = null;

function ago(iso) {
  const sec = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(getLang(), { numeric: 'auto' });
  const steps = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [2592000, 'day'], [31536000, 'month']];
  for (let i = steps.length - 1; i >= 0; i--) {
    const [size, unit] = steps[i];
    const div = i === 0 ? 1 : steps[i - 1][0];
    if (sec >= div) return rtf.format(-Math.floor(sec / div), unit);
  }
  return rtf.format(0, 'second');
}

function render() {
  document.querySelectorAll('[data-build-info]').forEach((el) => {
    el.textContent = '';
    if (!info || info.commit === 'dev') {
      el.textContent = t('footer.dev_build');
      return;
    }
    el.append(`v${info.version} · `);
    const a = document.createElement('a');
    a.href = info.commit_url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = info.commit.slice(0, 7);
    a.title = t('footer.commit_title');
    el.append(a, ` · ${t('footer.built')} ${ago(info.built_at)}`);
  });
}

export async function initBuildInfo() {
  if (!document.querySelector('[data-build-info]')) return;
  try {
    const res = await fetch('/build-info.json', { cache: 'no-store' });
    if (res.ok) info = await res.json();
  } catch (e) { /* offline */ }
  render();
  onLangChange(render);
}
