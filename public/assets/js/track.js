/**
 * Privacy-friendly page view counter → /api/track.php
 * - no cookies, no localStorage, no fingerprinting, no third-party scripts
 * - sends only the page path and the referring page
 * - respects "Do Not Track" and "Global Privacy Control"
 * - does nothing on localhost (so your own testing doesn't count), unless ?track=1
 */
export function initTracking() {
  const dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('track=1');
  if (dnt || local || !navigator.sendBeacon) return;

  const payload = JSON.stringify({ path: location.pathname, ref: document.referrer || '' });
  navigator.sendBeacon('/api/track.php', payload);
}
