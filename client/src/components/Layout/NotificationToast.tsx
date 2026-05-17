import { useEffect } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

const icons = {
  success: <CheckCircle2 size={16} className="text-green-500" />,
  error:   <XCircle     size={16} className="text-red-500" />,
  warning: <AlertTriangle size={16} className="text-amber-500" />,
  info:    <Info        size={16} className="text-blue-500" />,
};

export default function NotificationToast() {
  const { notifications, dismissNotification } = useAppStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {notifications.map((n) => (
        <Toast key={n.id} n={n} onDismiss={dismissNotification} />
      ))}
    </div>
  );
}

function Toast({
  n,
  onDismiss,
}: {
  n: { id: string; type: string; message: string; durationMs?: number };
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const ms = n.durationMs ?? 4000;
    const timer = setTimeout(() => onDismiss(n.id), ms);
    return () => clearTimeout(timer);
  }, [n.id, n.durationMs, onDismiss]);

  return (
    <div className="pointer-events-auto animate-slide-up flex items-start gap-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-modal px-4 py-3">
      <span className="mt-0.5">{icons[n.type as keyof typeof icons]}</span>
      <p className="flex-1 text-sm text-slate-800 dark:text-slate-200">{n.message}</p>
      <button
        onClick={() => onDismiss(n.id)}
        className="btn-ghost p-0.5 rounded"
        aria-label="Stäng"
      >
        <X size={14} className="text-slate-400" />
      </button>
    </div>
  );
}
