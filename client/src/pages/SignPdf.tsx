import { PenLine } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function SignPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const [sigFile, setSigFile] = useState<File | null>(null);
  const tool = useToolState(t.tools.sign.title);
  const [opts, setOpts] = useState({ pageIndex: 0, x: 50, y: 50, width: 150, height: 60 });

  const handleProcess = async () => {
    if (!files[0] || !sigFile) return;
    await tool.run(() => api.pdf.sign(files[0].file, sigFile, opts), 'safedocs-signerad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={PenLine} title={t.tools.sign.title} description={t.tools.sign.description} />

      <div>
        <p className="label mb-2">1. Ladda upp PDF-dokument</p>
        <DropZone onFiles={onDrop} />
      </div>

      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div>
            <p className="label mb-2">2. Ladda upp signaturbild (PNG/JPG)</p>
            <DropZone accept="image/*" onFiles={(fs) => setSigFile(fs[0])} />
            {sigFile && (
              <p className="text-xs text-green-600 dark:text-green-400 mt-1">Signatur: {sigFile.name}</p>
            )}
          </div>
          <div className="card p-4 grid grid-cols-2 gap-4">
            <div>
              <label className="label">Sida (0 = första)</label>
              <input type="number" min={0} className="input" value={opts.pageIndex} onChange={(e) => setOpts(o => ({ ...o, pageIndex: +e.target.value }))} />
            </div>
            <div>
              <label className="label">X-position (px)</label>
              <input type="number" className="input" value={opts.x} onChange={(e) => setOpts(o => ({ ...o, x: +e.target.value }))} />
            </div>
            <div>
              <label className="label">Y-position (px)</label>
              <input type="number" className="input" value={opts.y} onChange={(e) => setOpts(o => ({ ...o, y: +e.target.value }))} />
            </div>
            <div>
              <label className="label">Bredd × Höjd</label>
              <div className="flex gap-2">
                <input type="number" className="input" value={opts.width} onChange={(e) => setOpts(o => ({ ...o, width: +e.target.value }))} />
                <input type="number" className="input" value={opts.height} onChange={(e) => setOpts(o => ({ ...o, height: +e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-signerad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0] || !sigFile} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); setSigFile(null); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
