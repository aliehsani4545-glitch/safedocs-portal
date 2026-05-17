import { FileText, X, CheckCircle2, AlertCircle, Loader2, FolderOpen } from 'lucide-react';
import type { LocalFile } from '../../hooks/useFileUpload';
import { t } from '../../utils/translations';

type FileStatus = LocalFile['status'];

const statusIcon: Record<FileStatus, React.ReactNode> = {
  ready: <CheckCircle2 size={14} className="text-green-500" />,
  error: <AlertCircle  size={14} className="text-red-500" />,
};

const statusBadge: Record<FileStatus, string> = {
  ready: 'badge-green',
  error: 'badge-red',
};

const statusLabel: Record<FileStatus, string> = {
  ready: t.status.ready,
  error: t.status.error,
};

interface FileListProps {
  files: LocalFile[];
  onRemove?: (id: string) => void;
  showStatus?: boolean;
  emptyMessage?: string;
}

export default function FileList({
  files,
  onRemove,
  showStatus = true,
  emptyMessage,
}: FileListProps) {
  if (files.length === 0) {
    if (!emptyMessage) return null;
    return (
      <div className="empty-state">
        <FolderOpen size={32} strokeWidth={1.5} aria-hidden="true" />
        <p className="text-sm">{emptyMessage}</p>
        <p className="text-xs">{t.upload.emptyHint}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2" aria-label="Valda filer">
      {files.map((f) => (
        <li
          key={f.id}
          className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5"
        >
          <FileText size={16} className="text-slate-400 flex-shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate" title={f.name}>
              {f.name}
            </p>
            <p className="text-xs text-slate-400">{f.sizeMb.toFixed(2)} MB</p>
            {f.status === 'error' && f.errorMessage && (
              <p className="text-xs text-red-500 mt-0.5">{f.errorMessage}</p>
            )}
          </div>
          {showStatus && (
            <span className={statusBadge[f.status]}>
              {statusIcon[f.status]}
              {statusLabel[f.status]}
            </span>
          )}
          {onRemove && (
            <button
              onClick={() => onRemove(f.id)}
              className="btn-ghost p-1 rounded"
              aria-label={`Ta bort ${f.name}`}
            >
              <X size={14} className="text-slate-400" aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
