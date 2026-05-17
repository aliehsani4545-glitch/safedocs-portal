import { RotateCw } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function RotatePdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.rotate.title);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [pages, setPages] = useState<'all' | string>('all');

  const handleProcess = async () => {
    if (!files[0]) return;
    const pagesArg: number[] | 'all' =
      pages === 'all' ? 'all' : pages.split(',').map((s) => parseInt(s.trim()) - 1).filter((n) => !isNaN(n));
    await tool.run(() => api.pdf.rotate(files[0].file, angle, pagesArg), 'safedocs-roterad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={RotateCw} title={t.tools.rotate.title} description={t.tools.rotate.description} />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4 grid grid-cols-2 gap-4">
            <div>
              <label className="label">Rotationsvinkel</label>
              <div className="flex gap-2">
                {([90, 180, 270] as const).map((a) => (
                  <button key={a} onClick={() => setAngle(a)}
                    className={`flex-1 rounded-lg border py-2 text-sm font-medium transition-colors ${
                      angle === a
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300 dark:border-brand-600'
                        : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-brand-400'
                    }`}
                  >{a}°</button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Sidor (tom = alla)</label>
              <input
                type="text"
                className="input"
                placeholder="t.ex. 1, 3, 5 eller lämna tomt"
                value={pages === 'all' ? '' : pages}
                onChange={(e) => setPages(e.target.value || 'all')}
              />
            </div>
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-roterad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0]} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
