import { useState } from 'react';
import { Scissors, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function SplitPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.split.title);
  const [ranges, setRanges] = useState([{ start: 1, end: 1 }]);

  const addRange = () => setRanges((r) => [...r, { start: 1, end: 1 }]);
  const removeRange = (i: number) => setRanges((r) => r.filter((_, idx) => idx !== i));
  const updateRange = (i: number, field: 'start' | 'end', val: number) =>
    setRanges((r) => r.map((item, idx) => idx === i ? { ...item, [field]: val } : item));

  const handleProcess = async () => {
    if (!files[0]) return;
    await tool.run(
      () => api.pdf.split(files[0].file, ranges),
      'safedocs-del.pdf',
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={Scissors} title={t.tools.split.title} description={t.tools.split.description} />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4 space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Sidintervall att extrahera</p>
            {ranges.map((range, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Sida</span>
                <input type="number" min={1} value={range.start} onChange={(e) => updateRange(i, 'start', +e.target.value)} className="input w-20" />
                <span className="text-sm text-slate-500">till</span>
                <input type="number" min={1} value={range.end} onChange={(e) => updateRange(i, 'end', +e.target.value)} className="input w-20" />
                {ranges.length > 1 && (
                  <button onClick={() => removeRange(i)} className="btn-ghost p-1"><Trash2 size={14} /></button>
                )}
              </div>
            ))}
            <button onClick={addRange} className="btn-secondary btn-sm gap-1">
              <Plus size={13} /> Lägg till intervall
            </button>
          </div>
          <div className="flex gap-3">
            <ProcessButton
              onProcess={handleProcess}
              onDownload={() => tool.download('safedocs-del.pdf')}
              isProcessing={tool.isProcessing}
              isDone={tool.isDone}
              disabled={!files[0]}
            />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
