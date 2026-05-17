import { EyeOff, AlertTriangle } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function RedactPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.redact.title);

  const handleProcess = async () => {
    if (!files[0]) return;
    await tool.run(() => api.pdf.redact(files[0].file), 'safedocs-borttagen-text.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={EyeOff} title={t.tools.redact.title} description={t.tools.redact.description} iconColor="text-red-600" />

      <div className="flex items-start gap-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-4 py-3">
        <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Permanent redigering via Ghostscript raderar textlagret kryptografiskt. Åtgärden kan inte ångras.
        </p>
      </div>

      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="flex gap-3">
            <ProcessButton
              onProcess={handleProcess}
              onDownload={() => tool.download('safedocs-borttagen-text.pdf')}
              isProcessing={tool.isProcessing}
              isDone={tool.isDone}
              disabled={!files[0]}
              processLabel="Radera textlager permanent"
            />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
