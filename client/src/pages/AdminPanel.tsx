import { useEffect, useState, useCallback } from 'react';
import { Server, RefreshCw, Clock, Database, AlertCircle } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { api, AdminStatus, AuditEntry } from '../utils/api';
import { t } from '../utils/translations';

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function AdminPanel() {
  const [status, setStatus]   = useState<AdminStatus | null>(null);
  const [audit,  setAudit]    = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, a] = await Promise.all([
        api.admin.getStatus(),
        api.admin.getAuditLog(),
      ]);
      setStatus(s);
      setAudit(a.entries ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.errors.serverError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          icon={Server}
          title={t.admin.title}
          description="Systemövervakning och granskningslogg"
        />
        <button
          onClick={() => void load()}
          className="btn-secondary btn-sm gap-1.5 shrink-0"
          aria-label={t.actions.refresh}
          disabled={loading}
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          {t.actions.refresh}
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-3" role="alert">
          <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Status cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
            <Clock size={13} aria-hidden="true" /> {t.admin.uptime}
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {status?.uptime != null ? formatUptime(status.uptime) : '—'}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
            <Database size={13} aria-hidden="true" /> {t.admin.memoryUsage}
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {status?.memUsed != null
              ? `${Math.round(status.memUsed / 1024 / 1024)} MB`
              : '—'}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
            <Server size={13} aria-hidden="true" /> {t.admin.storage}
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {status?.tmpfsUsed ?? '—'}
          </p>
        </div>
      </div>

      {/* Audit log */}
      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {t.admin.auditLog}
          </p>
        </div>
        {audit.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-400" aria-live="polite">
            {loading ? t.admin.loading : t.dashboard.noActivity}
          </div>
        ) : (
          <ul
            className="divide-y divide-slate-200 dark:divide-slate-700"
            aria-label="Granskningslogg"
          >
            {audit.slice(0, 50).map((entry, i) => (
              <li key={entry.traceId ?? i} className="px-4 py-2.5 flex items-center gap-4">
                <span className="text-xs font-mono text-slate-400 flex-shrink-0 w-20 truncate">
                  {new Date(entry.ts).toLocaleTimeString('sv-SE')}
                </span>
                <span className="text-xs font-mono text-brand-600 dark:text-brand-400 flex-shrink-0 w-32 truncate">
                  {entry.traceId ?? '—'}
                </span>
                <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                  {entry.event}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
