import { Link } from 'react-router-dom';
import {
  FilePlus2, Scissors, FileDown, RotateCw, Trash2, ArrowUpDown,
  Stamp, Hash, Lock, Unlock, EyeOff, PenLine,
  FileOutput, ImageDown, Images, ShieldCheck,
} from 'lucide-react';
import { t } from '../utils/translations';
import { useAppStore } from '../store/useAppStore';

const toolGroups = [
  {
    heading: t.nav.pdfTools,
    tools: [
      { to: '/pdf/merge',         icon: FilePlus2,   ...t.tools.merge },
      { to: '/pdf/split',         icon: Scissors,    ...t.tools.split },
      { to: '/pdf/compress',      icon: FileDown,    ...t.tools.compress },
      { to: '/pdf/rotate',        icon: RotateCw,    ...t.tools.rotate },
      { to: '/pdf/delete-pages',  icon: Trash2,      ...t.tools.deletePages },
      { to: '/pdf/reorder-pages', icon: ArrowUpDown, ...t.tools.reorderPages },
      { to: '/pdf/watermark',     icon: Stamp,       ...t.tools.watermark },
      { to: '/pdf/page-numbers',  icon: Hash,        ...t.tools.pageNumbers },
    ],
  },
  {
    heading: t.nav.securityTools,
    tools: [
      { to: '/pdf/protect', icon: Lock,    ...t.tools.protect },
      { to: '/pdf/unlock',  icon: Unlock,  ...t.tools.unlock },
      { to: '/pdf/redact',  icon: EyeOff,  ...t.tools.redact },
      { to: '/pdf/sign',    icon: PenLine, ...t.tools.sign },
    ],
  },
  {
    heading: t.nav.convertTools,
    tools: [
      { to: '/convert/office', icon: FileOutput, ...t.convert.officeToPdf },
      { to: '/convert/image',  icon: ImageDown,  ...t.convert.imageToPdf },
      { to: '/convert/pdf-to-images', icon: Images, ...t.convert.pdfToImages },
    ],
  },
];

export default function Dashboard() {
  const { activeJobs } = useAppStore();
  const runningJobs = activeJobs.filter((j) => j.status === 'running');

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Hero */}
      <div className="card p-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-600">
            <ShieldCheck size={28} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {t.dashboard.title}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              {t.dashboard.subtitle}
            </p>
            <div className="flex flex-wrap gap-3 mt-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={12} className="text-green-500" aria-hidden="true" />
                {t.security.gdpr}
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={12} className="text-blue-500" aria-hidden="true" />
                {t.security.tmpfs}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Active jobs */}
      {runningJobs.length > 0 && (
        <div className="card p-4" role="status" aria-live="polite">
          <p className="section-heading">{t.admin.queue}</p>
          <ul className="space-y-2">
            {runningJobs.map((j) => (
              <li key={j.id} className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-subtle" aria-hidden="true" />
                {j.toolName}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tool groups */}
      {toolGroups.map((group) => (
        <section key={group.heading} aria-labelledby={`group-${group.heading}`}>
          <p id={`group-${group.heading}`} className="section-heading">{group.heading}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {group.tools.map((tool) => (
              <Link
                key={tool.to}
                to={tool.to}
                className="card p-4 hover:shadow-card-hover transition-shadow group flex flex-col gap-2"
              >
                <tool.icon size={20} className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {tool.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{tool.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
