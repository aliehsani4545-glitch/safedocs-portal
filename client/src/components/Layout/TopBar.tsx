import { Sun, Moon, Monitor, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { persistTheme } from '../../utils/theme';
import { t } from '../../utils/translations';

export default function TopBar() {
  const { theme } = useAppStore();

  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    persistTheme(next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <header className="flex items-center justify-between h-14 px-6 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0">
      <div className="security-banner">
        <ShieldCheck size={14} />
        <span>{t.security.banner}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={cycleTheme}
          className="btn-ghost p-2 rounded-lg"
          aria-label="Byt tema"
          title={`Tema: ${theme}`}
        >
          <ThemeIcon size={16} />
        </button>
      </div>
    </header>
  );
}
