import { useCallback } from 'react';
import { useAppStore, UploadedFile } from '../store/useAppStore';
import { crypto } from '../utils/cryptoHelper';

export function useFileUpload(allowedTypes: string[] = ['application/pdf']) {
  const { addFiles, removeFile, clearFiles, uploadedFiles, addNotification } = useAppStore();

  const onDrop = useCallback(
    (files: File[]) => {
      const valid: UploadedFile[] = [];
      for (const file of files) {
        if (!allowedTypes.includes(file.type)) {
          addNotification({ type: 'warning', message: `${file.name}: Filtypen stöds ej.` });
          continue;
        }
        if (file.size > 200 * 1024 * 1024) {
          addNotification({ type: 'warning', message: `${file.name}: Filen är för stor (max 200 MB).` });
          continue;
        }
        valid.push({
          id: globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2),
          file,
          name: file.name,
          sizeMb: file.size / (1024 * 1024),
          mimeType: file.type,
          status: 'ready',
        });
      }
      if (valid.length) addFiles(valid);
    },
    [allowedTypes, addFiles, addNotification],
  );

  return { files: uploadedFiles, onDrop, removeFile, clearFiles };
}
