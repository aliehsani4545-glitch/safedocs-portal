import { FilePlus2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function MergePdf() {
  // Local file state — isolated from other tool pages
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.merge.title);

  const handleProcess = async () => {
    if (files.length < 2) return;
    await tool.run(
      () => api.pdf.merge(files.map((f) => f.file)),
      'safedocs-sammanfogad.pdf',
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        icon={FilePlus2}
        title={t.tools.merge.title}
        description={t.tools.merge.description}
      />
      <DropZone multiple onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          {files.length < 2 && (
            <p className="text-xs text-amber-600 dark:text-amber-400" role="alert">
              Minst 2 filer krävs för sammanslagning.
            </p>
          )}
          <div className="flex items-center gap-3">
            <ProcessButton
              onProcess={handleProcess}
              onDownload={() => tool.download('safedocs-sammanfogad.pdf')}
              isProcessing={tool.isProcessing}
              isDone={tool.isDone}
              disabled={files.length < 2}
            />
            <button
              className="btn-secondary"
              onClick={() => { clearFiles(); tool.reset(); }}
            >
              {t.actions.clear}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
