import { Hash } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

const positions = [
  { value: 'bottom-center', label: 'Nederkant mitten' },
  { value: 'bottom-left',   label: 'Nederkant vänster' },
  { value: 'bottom-right',  label: 'Nederkant höger' },
  { value: 'top-center',    label: 'Överkant mitten' },
];

export default function PageNumbers() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.pageNumbers.title);
  const [startFrom, setStartFrom] = useState(1);
  const [position, setPosition] = useState('bottom-center');

  const handleProcess = async () => {
    if (!files[0]) return;
    await tool.run(() => api.pdf.pageNumbers(files[0].file, startFrom, position), 'safedocs-sidnummer.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={Hash} title={t.tools.pageNumbers.title} description={t.tools.pageNumbers.description} />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4 grid grid-cols-2 gap-4">
            <div>
              <label className="label">Börja numrering från</label>
              <input type="number" min={1} className="input" value={startFrom} onChange={(e) => setStartFrom(Math.max(1, +e.target.value))} />
            </div>
            <div>
              <label className="label">Position</label>
              <select className="input" value={position} onChange={(e) => setPosition(e.target.value)}>
                {positions.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-sidnummer.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0]} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
