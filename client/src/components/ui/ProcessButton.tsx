import { Loader2, Download } from 'lucide-react';

interface ProcessButtonProps {
  onProcess: () => void;
  onDownload?: () => void;
  isProcessing: boolean;
  isDone: boolean;
  disabled?: boolean;
  processLabel?: string;
  downloadLabel?: string;
}

export default function ProcessButton({
  onProcess,
  onDownload,
  isProcessing,
  isDone,
  disabled,
  processLabel = 'Behandla',
  downloadLabel = 'Hämta resultat',
}: ProcessButtonProps) {
  if (isDone && onDownload) {
    return (
      <button onClick={onDownload} className="btn-primary btn-lg gap-2">
        <Download size={16} />
        {downloadLabel}
      </button>
    );
  }
  return (
    <button
      onClick={onProcess}
      disabled={disabled || isProcessing}
      className="btn-primary btn-lg"
    >
      {isProcessing && <Loader2 size={16} className="animate-spin" />}
      {isProcessing ? 'Bearbetar...' : processLabel}
    </button>
  );
}
