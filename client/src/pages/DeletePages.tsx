import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function DeletePages() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.deletePages.title);
  const [pageInput, setPageInput] = useState('');

  const handleProcess = async () => {
    if (!files[0]) return;
    const pageIndices = pageInput.split(',').map((s) => parseInt(s.trim()) - 1).filter((n) => !isNaN(n) && n >= 0);
    if (!pageIndices.length) return;
    await tool.run(() => api.pdf.deletePages(files[0].file, pageIndices), 'safedocs-redigerad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={Trash2} title={t.tools.deletePages.title} description={t.tools.deletePages.description} iconColor="text-red-600" />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4">
            <label className="label">Sidor att radera (kommaseparerade)</label>
            <input type="text" className="input" placeholder="t.ex. 2, 4, 7" value={pageInput} onChange={(e) => setPageInput(e.target.value)} />
            <p className="text-xs text-slate-400 mt-1">Sidnummer räknat från 1. Åtgärden är permanent.</p>
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-redigerad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0] || !pageInput.trim()} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
