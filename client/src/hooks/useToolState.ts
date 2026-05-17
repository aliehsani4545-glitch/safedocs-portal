import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { downloadBlob } from '../utils/api';

export type ToolStatus = 'idle' | 'processing' | 'done' | 'error';

export function useToolState(toolName: string) {
  const [status, setStatus] = useState<ToolStatus>('idle');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { addNotification } = useAppStore();

  const run = useCallback(
    async (fn: () => Promise<Blob>, filename: string) => {
      setStatus('processing');
      setResultBlob(null);
      try {
        const blob = await fn();
        setResultBlob(blob);
        setStatus('done');
        addNotification({ type: 'success', message: `${toolName} slutfördes.` });
        return blob;
      } catch (err: unknown) {
        setStatus('error');
        const msg = err instanceof Error ? err.message : 'Okänt fel';
        addNotification({ type: 'error', message: msg });
        return null;
      }
    },
    [toolName, addNotification],
  );

  const download = useCallback(
    (filename: string) => {
      if (resultBlob) downloadBlob(resultBlob, filename);
    },
    [resultBlob],
  );

  const reset = () => { setStatus('idle'); setResultBlob(null); };

  return { status, resultBlob, run, download, reset, isProcessing: status === 'processing', isDone: status === 'done' };
}
