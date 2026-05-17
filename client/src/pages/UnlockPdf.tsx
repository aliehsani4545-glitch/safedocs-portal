import { Unlock } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function UnlockPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.unlock.title);
  const [password, setPassword] = useState('');

  const handleProcess = async () => {
    if (!files[0] || !password) return;
    await tool.run(() => api.pdf.unlock(files[0].file, password), 'safedocs-upplast.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={Unlock} title={t.tools.unlock.title} description={t.tools.unlock.description} iconColor="text-green-600" />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4">
            <label className="label">Lösenord</label>
            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Dokumentets lösenord" />
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-upplast.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0] || !password} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
