/**
 * Page effects. For now only the mobile menu; Prompt 2 adds reveal on scroll,
 * the active nav link, side dots, the progress bar, hero tilt and polaroids.
 *
 * Mobile menu: <button id="menu-btn" aria-expanded aria-controls="nav-panel"> opens
 * <div id="nav-panel">. Closes on a link click, on Esc (focus returns to the button)
 * and when the window grows to the desktop layout.
 */
export function initMenu() {
  const btn = document.getElementById('menu-btn');
  const panel = document.getElementById('nav-panel');
  if (!btn || !panel) return;

  const desktop = window.matchMedia('(min-width: 850px)');

  const setOpen = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };

  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));

  panel.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      btn.focus();
    }
  });

  desktop.addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}
