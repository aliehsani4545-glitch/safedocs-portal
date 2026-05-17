import { Settings as SettingsIcon, Sun, Moon, Monitor } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { useAppStore } from '../store/useAppStore';
import { persistTheme } from '../utils/theme';
import { t } from '../utils/translations';

const themes = [
  { value: 'light', label: t.settings.themeLight, icon: Sun },
  { value: 'dark',  label: t.settings.themeDark,  icon: Moon },
  { value: 'system',label: t.settings.themeSystem, icon: Monitor },
] as const;

export default function Settings() {
  const { theme } = useAppStore();

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <PageHeader icon={SettingsIcon} title={t.settings.title} description="Systempreferenser för SafeDocs Portal" />

      <div className="card p-5 space-y-4">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t.settings.theme}</p>
        <div className="grid grid-cols-3 gap-3">
          {themes.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => persistTheme(value)}
              className={`flex flex-col items-center gap-2 rounded-xl border py-4 px-3 transition-colors ${
                theme === value
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-brand-300'
              }`}
            >
              <Icon size={20} />
              <span className="text-xs font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card p-5 space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Integritet & säkerhet</p>
        <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li className="flex items-start gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            {t.security.banner}
          </li>
          <li className="flex items-start gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            {t.security.gdpr}
          </li>
          <li className="flex items-start gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            {t.security.tmpfs}
          </li>
          <li className="flex items-start gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            {t.security.shredding}
          </li>
        </ul>
      </div>
    </div>
  );
}
