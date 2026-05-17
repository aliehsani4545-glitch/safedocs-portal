import { useEffect, useState } from 'react';
import { Server, RefreshCw, Clock, Database } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { api } from '../utils/api';
import { t } from '../utils/translations';

interface Status {
  uptime?: number;
  memUsed?: number;
  memTotal?: number;
  queue?: number;
  tmpfsUsed?: string;
}

interface AuditEntry {
  ts: string;
  traceId?: string;
  event: string;
  meta?: Record<string, unknown>;
}

export default function AdminPanel() {
  const [status, setStatus] = useState<Status | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [s, a] = await Promise.all([api.admin.getStatus(), api.admin.getAuditLog()]);
      setStatus(s as Status);
      setAudit((a as { entries: AuditEntry[] }).entries ?? []);
    } catch {
      // status unavailable
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const fmt = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${h}h ${m}m`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <PageHeader icon={Server} title={t.admin.title} description="Systemövervakning och granskningslogg" />
        <button onClick={load} className="btn-secondary btn-sm gap-1.5">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Uppdatera
        </button>
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
            <Clock size={13} /> {t.admin.uptime}
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {status?.uptime != null ? fmt(status.uptime) : '—'}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
            <Database size={13} /> {t.admin.memoryUsage}
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {status?.memUsed != null ? `${Math.round(status.memUsed / 1024 / 1024)} MB` : '—'}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
            <Server size={13} /> {t.admin.storage}
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {status?.tmpfsUsed ?? '—'}
          </p>
        </div>
      </div>

      {/* Audit log */}
      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t.admin.auditLog}</p>
        </div>
        {audit.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            {loading ? 'Laddar logg...' : t.dashboard.noActivity}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {audit.slice(0, 50).map((entry, i) => (
              <li key={i} className="px-4 py-2.5 flex items-center gap-4">
                <span className="text-xs font-mono text-slate-400 flex-shrink-0 w-20 truncate">
                  {new Date(entry.ts).toLocaleTimeString('sv-SE')}
                </span>
                <span className="text-xs font-mono text-brand-600 dark:text-brand-400 flex-shrink-0 w-32 truncate">
                  {entry.traceId ?? '—'}
                </span>
                <span className="text-xs text-slate-700 dark:text-slate-300 truncate">{entry.event}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
