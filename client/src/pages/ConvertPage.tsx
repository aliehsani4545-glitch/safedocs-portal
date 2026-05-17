import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

const modes = [
  { key: 'officeToPdf', label: t.convert.officeToPdf.title, desc: t.convert.officeToPdf.description, accept: '.doc,.docx,.xls,.xlsx,.ppt,.pptx', multiple: false },
  { key: 'imageToPdf', label: t.convert.imageToPdf.title, desc: t.convert.imageToPdf.description, accept: 'image/jpeg,image/png,image/tiff', multiple: false },
  { key: 'pdfToImages', label: t.convert.pdfToImages.title, desc: t.convert.pdfToImages.description, accept: 'application/pdf', multiple: false },
];

export default function ConvertPage() {
  const [mode, setMode] = useState('officeToPdf');
  const [dpi, setDpi] = useState(150);
  const [imgFormat, setImgFormat] = useState<'png' | 'jpg'>('png');
  const currentMode = modes.find((m) => m.key === mode)!;
  const { files, onDrop, removeFile, clearFiles } = useFileUpload(
    currentMode.accept.split(','),
  );
  const tool = useToolState('Konvertering');

  const handleProcess = async () => {
    if (!files[0]) return;
    if (mode === 'officeToPdf') {
      await tool.run(() => api.convert.officeToPdf(files[0].file), 'safedocs-konverterad.pdf');
    } else if (mode === 'imageToPdf') {
      await tool.run(() => api.convert.imageToPdf(files[0].file), 'safedocs-konverterad.pdf');
    } else {
      await tool.run(() => api.convert.pdfToImages(files[0].file, imgFormat, dpi), `safedocs-bilder.zip`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={RefreshCw} title={t.nav.convertTools} description="Konvertera mellan PDF, Office och bildformat" />

      <div className="grid grid-cols-3 gap-2">
        {modes.map((m) => (
          <button
            key={m.key}
            onClick={() => { setMode(m.key); clearFiles(); tool.reset(); }}
            className={`rounded-xl border p-3 text-left transition-colors ${
              mode === m.key
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'
            }`}
          >
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{m.label}</p>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{m.desc}</p>
          </button>
        ))}
      </div>

      <DropZone accept={currentMode.accept} multiple={currentMode.multiple} onFiles={onDrop} />

      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          {mode === 'pdfToImages' && (
            <div className="card p-4 grid grid-cols-2 gap-4">
              <div>
                <label className="label">Format</label>
                <select className="input" value={imgFormat} onChange={(e) => setImgFormat(e.target.value as 'png' | 'jpg')}>
                  <option value="png">PNG</option>
                  <option value="jpg">JPG</option>
                </select>
              </div>
              <div>
                <label className="label">DPI</label>
                <input type="number" min={72} max={600} className="input" value={dpi} onChange={(e) => setDpi(+e.target.value)} />
              </div>
            </div>
          )}
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download(mode === 'pdfToImages' ? 'safedocs-bilder.zip' : 'safedocs-konverterad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0]} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
