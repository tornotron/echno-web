import { resolvePalette } from '@/lib/appearance';

/** Where next-themes keeps the light, dark or system choice. */
const MODE_STORAGE_KEY = 'theme';

/**
 * The palette and mode on screen, as extra parameters for the Keycloak sign-in
 * request. Keycloak is on another host, so it cannot read the app's cookie or
 * storage. It ignores parameters it does not know; only the theme's
 * `appearance.js` reads these, and it accepts nothing but the known names.
 */
export function signInAppearance(): Record<string, string> {
  let mode: string | null = null;
  try {
    mode = localStorage.getItem(MODE_STORAGE_KEY);
  } catch {
    // Storage can be blocked. Keycloak then follows the device.
  }
  return {
    echno_palette: resolvePalette(document.documentElement.dataset.palette),
    echno_mode: mode === 'light' || mode === 'dark' ? mode : 'system',
  };
}
