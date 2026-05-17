import { useCallback, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { t } from '../../utils/translations';

interface DropZoneProps {
  accept?: string;
  multiple?: boolean;
  /** Max allowed file size in MB — shown in hint text and validated before onFiles is called */
  maxSizeMb?: number;
  onFiles: (files: File[]) => void;
  className?: string;
}

export default function DropZone({
  accept = 'application/pdf',
  multiple = false,
  maxSizeMb = 200,
  onFiles,
  className = '',
}: DropZoneProps) {
  const [dragging, setDragging] = useState(false);

  const process = useCallback(
    (fileList: FileList | null) => {
      if (!fileList) return;
      // Size validation here ensures the DropZone respects the prop,
      // even when used outside of useFileUpload.
      const filtered = Array.from(fileList).filter((f) => {
        if (f.size > maxSizeMb * 1024 * 1024) return false;
        return true;
      });
      onFiles(filtered);
    },
    [maxSizeMb, onFiles],
  );

  return (
    <label
      className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
        dragging
          ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
          : 'border-slate-300 dark:border-slate-600 hover:border-brand-400 bg-slate-50 dark:bg-slate-800/50'
      } p-10 ${className}`}
      onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
      onDragOver={(e)  => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        process(e.dataTransfer.files);
      }}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => process(e.target.files)}
      />
      <UploadCloud
        size={36}
        aria-hidden="true"
        className={`transition-colors ${
          dragging ? 'text-brand-500' : 'text-slate-400'
        }`}
      />
      <div className="text-center">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {t.upload.dropzone}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {t.upload.or}{' '}
          <span className="text-brand-600 dark:text-brand-400 font-medium">{t.upload.browse}</span>
          {' — '}{t.upload.maxSize.replace('200', String(maxSizeMb))}
        </p>
      </div>
    </label>
  );
}
