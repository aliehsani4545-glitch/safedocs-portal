import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FilePlus2, Scissors, FileDown,
  RotateCw, Trash2, ArrowUpDown, Stamp, Hash,
  Lock, Unlock, EyeOff, PenLine, RefreshCw,
  Settings, ShieldCheck, Server, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { t } from '../../utils/translations';

const pdfTools = [
  { to: '/pdf/merge',         icon: FilePlus2,   label: t.tools.merge.title },
  { to: '/pdf/split',         icon: Scissors,    label: t.tools.split.title },
  { to: '/pdf/compress',      icon: FileDown,    label: t.tools.compress.title },
  { to: '/pdf/rotate',        icon: RotateCw,    label: t.tools.rotate.title },
  { to: '/pdf/delete-pages',  icon: Trash2,      label: t.tools.deletePages.title },
  { to: '/pdf/reorder-pages', icon: ArrowUpDown, label: t.tools.reorderPages.title },
  { to: '/pdf/watermark',     icon: Stamp,       label: t.tools.watermark.title },
  { to: '/pdf/page-numbers',  icon: Hash,        label: t.tools.pageNumbers.title },
];

const securityTools = [
  { to: '/pdf/protect', icon: Lock,    label: t.tools.protect.title },
  { to: '/pdf/unlock',  icon: Unlock,  label: t.tools.unlock.title },
  { to: '/pdf/redact',  icon: EyeOff,  label: t.tools.redact.title },
  { to: '/pdf/sign',    icon: PenLine, label: t.tools.sign.title },
];

const bottomLinks = [
  { to: '/convert',  icon: RefreshCw, label: t.nav.convertTools },
  { to: '/admin',    icon: Server,    label: t.nav.adminPanel },
  { to: '/settings', icon: Settings,  label: t.nav.settings },
];

export default function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed } = useAppStore();

  return (
    <aside
      className={`flex flex-col border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-all duration-200 ${
        sidebarCollapsed ? 'w-14' : 'w-60'
      }`}
      aria-label="Sidopanel"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200 dark:border-slate-700 h-14">
        <div className="flex-shrink-0">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-label="SafeDocs"
            className="text-brand-600"
          >
            <rect width="28" height="28" rx="6" fill="currentColor" opacity="0.12" />
            <rect x="7" y="6" width="11" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
            <path d="M10 10h5M10 13h5M10 16h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M17 13l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {!sidebarCollapsed && (
          <span className="font-semibold text-slate-900 dark:text-white text-sm tracking-tight">
            SafeDocs
          </span>
        )}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="ml-auto btn-ghost p-1 rounded-md"
          aria-label={sidebarCollapsed ? 'Expandera sidopanel' : 'Komprimera sidopanel'}
          title={sidebarCollapsed ? 'Expandera sidopanel' : 'Komprimera sidopanel'}
        >
          {sidebarCollapsed
            ? <ChevronRight size={14} className="text-slate-400" />
            : <ChevronLeft  size={14} className="text-slate-400" />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2" aria-label="Navigering">
        <NavItem
          to="/"
          icon={LayoutDashboard}
          label={t.nav.dashboard}
          collapsed={sidebarCollapsed}
          end
        />

        {!sidebarCollapsed && <p className="section-heading px-2 mt-4 mb-1">{t.nav.pdfTools}</p>}
        {sidebarCollapsed  && <div className="divider my-2" />}
        {pdfTools.map((item) => (
          <NavItem key={item.to} {...item} collapsed={sidebarCollapsed} />
        ))}

        {!sidebarCollapsed && <p className="section-heading px-2 mt-4 mb-1">{t.nav.securityTools}</p>}
        {sidebarCollapsed  && <div className="divider my-2" />}
        {securityTools.map((item) => (
          <NavItem key={item.to} {...item} collapsed={sidebarCollapsed} />
        ))}
      </nav>

      {/* Bottom links */}
      <div className="border-t border-slate-200 dark:border-slate-700 py-2 px-2 space-y-0.5">
        {bottomLinks.map((item) => (
          <NavItem key={item.to} {...item} collapsed={sidebarCollapsed} />
        ))}
      </div>
    </aside>
  );
}

function NavItem({
  to,
  icon: Icon,
  label,
  collapsed,
  end = false,
}: {
  to: string;
  icon: React.ElementType;
  label: string;
  collapsed: boolean;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      // aria-label and title provide tooltip + screen-reader text when sidebar is collapsed
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
        }`
      }
    >
      <Icon size={16} className="flex-shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  );
}
