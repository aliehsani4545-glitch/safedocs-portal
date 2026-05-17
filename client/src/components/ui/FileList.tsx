import { FileText, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { UploadedFile } from '../../store/useAppStore';
import { t } from '../../utils/translations';

const statusIcon = {
  idle: null,
  validating: <Loader2 size={14} className="animate-spin text-slate-400" />,
  ready: <CheckCircle2 size={14} className="text-green-500" />,
  processing: <Loader2 size={14} className="animate-spin text-brand-500" />,
  done: <CheckCircle2 size={14} className="text-green-500" />,
  error: <AlertCircle size={14} className="text-red-500" />,
};

const statusBadge = {
  idle: 'badge-slate',
  validating: 'badge-slate',
  ready: 'badge-green',
  processing: 'badge-blue',
  done: 'badge-green',
  error: 'badge-red',
};

interface FileListProps {
  files: UploadedFile[];
  onRemove?: (id: string) => void;
  showStatus?: boolean;
}

export default function FileList({ files, onRemove, showStatus = true }: FileListProps) {
  if (files.length === 0) return null;

  return (
    <ul className="space-y-2">
      {files.map((f) => (
        <li
          key={f.id}
          className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5"
        >
          <FileText size={16} className="text-slate-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{f.name}</p>
            <p className="text-xs text-slate-400">{f.sizeMb.toFixed(2)} MB</p>
          </div>
          {showStatus && (
            <span className={statusBadge[f.status]}>
              {statusIcon[f.status]}
              {t.status[f.status]}
            </span>
          )}
          {onRemove && (
            <button
              onClick={() => onRemove(f.id)}
              className="btn-ghost p-1 rounded"
              aria-label="Ta bort fil"
            >
              <X size={14} className="text-slate-400" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
