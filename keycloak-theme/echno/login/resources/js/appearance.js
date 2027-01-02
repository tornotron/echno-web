/*
 * Shows the palette and light or dark mode the user picked in the app.
 *
 * The app runs on another host, so its cookie is not readable here. It sends
 * the choice with the sign-in request instead (lib/auth/sign-in-appearance.ts),
 * and this keeps it for the pages that follow. Without one: Blueprint, and the
 * device's own light or dark setting.
 *
 * Loaded in the head and not deferred, so the page is never drawn twice.
 */
(() => {
  const root = document.documentElement;
  const choices = {
    palette: [
      'blueprint',
      'harbour',
      'sage',
      'dusk',
      'heather',
      'clay',
      'slate',
    ],
    mode: ['light', 'dark', 'system'],
  };
  const query = new URLSearchParams(location.search);

  function choice(name) {
    const key = `echno-${name}`;
    const allowed = choices[name];
    let value = query.get(`echno_${name}`);
    try {
      if (allowed.includes(value)) localStorage.setItem(key, value);
      else value = localStorage.getItem(key);
    } catch {
      // Storage can be blocked. The choice then lasts for this page only.
    }
    return allowed.includes(value) ? value : undefined;
  }

  const mode = choice('mode');
  const deviceDark = matchMedia('(prefers-color-scheme: dark)');
  root.dataset.palette = choice('palette') ?? 'blueprint';

  function apply() {
    const dark = mode === 'dark' || (mode !== 'light' && deviceDark.matches);
    // The account console is built on PatternFly, which has its own class and
    // sets it from the device alone.
    for (const name of ['dark', 'pf-v5-theme-dark']) {
      if (root.classList.contains(name) !== dark) {
        root.classList.toggle(name, dark);
      }
    }
  }

  apply();
  deviceDark.addEventListener('change', apply);
  new MutationObserver(apply).observe(root, { attributeFilter: ['class'] });
})();
