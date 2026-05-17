import { Stamp } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function WatermarkPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.watermark.title);
  const [text, setText] = useState('KONFIDENTIELLT');
  const [opacity, setOpacity] = useState(0.15);

  const handleProcess = async () => {
    if (!files[0]) return;
    await tool.run(() => api.pdf.watermark(files[0].file, text, opacity), 'safedocs-vattenstamplad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={Stamp} title={t.tools.watermark.title} description={t.tools.watermark.description} />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4 space-y-4">
            <div>
              <label className="label">Vattenstämpeltext</label>
              <input type="text" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="KONFIDENTIELLT" />
            </div>
            <div>
              <label className="label">Genomskinlighet: {Math.round(opacity * 100)}%</label>
              <input type="range" min={5} max={60} value={Math.round(opacity * 100)} onChange={(e) => setOpacity(+e.target.value / 100)} className="w-full" />
            </div>
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-vattenstamplad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0] || !text.trim()} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
