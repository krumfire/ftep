// Light / Dark / Auto theme. The choice is saved on this device; "auto" follows the
// phone or computer's own setting. index.html applies it before the app loads (no flash).
const KEY = 'kfd-ftep-theme';
const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export const THEMES = ['auto', 'light', 'dark'];
export const THEME_LABELS = { auto: 'Automatic (match device)', light: 'Light', dark: 'Dark' };

export function getThemeChoice() {
  const v = localStorage.getItem(KEY);
  return THEMES.includes(v) ? v : 'auto';
}

export function applyTheme(choice = getThemeChoice()) {
  const dark = choice === 'dark' || (choice === 'auto' && media?.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#12131b' : '#24215c');
  return dark ? 'dark' : 'light';
}

export function setThemeChoice(choice) {
  localStorage.setItem(KEY, choice);
  applyTheme(choice);
}

// Keep "auto" in step with the device if it switches while the app is open.
media?.addEventListener?.('change', () => applyTheme());
