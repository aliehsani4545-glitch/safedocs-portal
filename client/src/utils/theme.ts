import { useAppStore } from '../store/useAppStore';

export function initTheme(): void {
  const stored = localStorage.getItem('safedocs-theme') as 'light' | 'dark' | 'system' | null;
  const theme = stored ?? 'system';
  useAppStore.getState().setTheme(theme);
  applyTheme(theme);

  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', () => {
    if (useAppStore.getState().theme === 'system') {
      applyTheme('system');
    }
  });
}

export function applyTheme(theme: 'light' | 'dark' | 'system'): void {
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;

  document.documentElement.setAttribute('data-theme', resolved);
  useAppStore.getState().setResolvedTheme(resolved);
}

export function persistTheme(theme: 'light' | 'dark' | 'system'): void {
  localStorage.setItem('safedocs-theme', theme);
  applyTheme(theme);
  useAppStore.getState().setTheme(theme);
}
