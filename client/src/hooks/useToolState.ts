import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { downloadBlob } from '../utils/api';

export type ToolStatus = 'idle' | 'processing' | 'done' | 'error';

/** Discriminated union — callers can check result.ok before using result.blob */
export type ToolResult =
  | { ok: true; blob: Blob }
  | { ok: false; error: string };

export function useToolState(toolName: string) {
  const [status, setStatus] = useState<ToolStatus>('idle');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { addNotification } = useAppStore();

  const run = useCallback(
    async (fn: () => Promise<Blob>, _filename: string): Promise<ToolResult> => {
      setStatus('processing');
      setResultBlob(null);
      try {
        const blob = await fn();
        setResultBlob(blob);
        setStatus('done');
        addNotification({ type: 'success', message: `${toolName} slutfördes.` });
        return { ok: true, blob };
      } catch (err: unknown) {
        setStatus('error');
        const msg = err instanceof Error ? err.message : 'Okänt fel';
        addNotification({ type: 'error', message: msg });
        return { ok: false, error: msg };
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

  const reset = useCallback(() => {
    setStatus('idle');
    setResultBlob(null);
  }, []);

  return {
    status,
    resultBlob,
    run,
    download,
    reset,
    isProcessing: status === 'processing',
    isDone: status === 'done',
    isError: status === 'error',
  };
}
