import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { randomId } from '../utils/cryptoHelper';

export interface LocalFile {
  id: string;
  file: File;
  name: string;
  sizeMb: number;
  mimeType: string;
  status: 'ready' | 'error';
  errorMessage?: string;
}

/**
 * Local (per-page) file state hook.
 * Each tool page maintains its own file list independently of the global store.
 * Only notifications are dispatched globally so toasts work across pages.
 */
export function useFileUpload(allowedTypes: string[] = ['application/pdf'], maxSizeMb = 200) {
  const [files, setFiles] = useState<LocalFile[]>([]);
  const { addNotification } = useAppStore();

  const onDrop = useCallback(
    (incoming: File[]) => {
      const valid: LocalFile[] = [];
      for (const file of incoming) {
        if (!allowedTypes.includes(file.type)) {
          addNotification({ type: 'warning', message: `${file.name}: Filtypen stöds ej.` });
          continue;
        }
        if (file.size > maxSizeMb * 1024 * 1024) {
          addNotification({
            type: 'warning',
            message: `${file.name}: Filen är för stor (max ${maxSizeMb} MB).`,
          });
          continue;
        }
        valid.push({
          id: randomId(),
          file,
          name: file.name,
          sizeMb: file.size / (1024 * 1024),
          mimeType: file.type,
          status: 'ready',
        });
      }
      if (valid.length > 0) setFiles((prev) => [...prev, ...valid]);
    },
    [allowedTypes, maxSizeMb, addNotification],
  );

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearFiles = useCallback(() => setFiles([]), []);

  const replaceFiles = useCallback((incoming: File[]) => {
    setFiles([]);
    // Reuse onDrop logic by calling it after clearing
    const valid: LocalFile[] = [];
    for (const file of incoming) {
      valid.push({
        id: randomId(),
        file,
        name: file.name,
        sizeMb: file.size / (1024 * 1024),
        mimeType: file.type,
        status: 'ready',
      });
    }
    setFiles(valid);
  }, []);

  return { files, onDrop, removeFile, clearFiles, replaceFiles };
}
