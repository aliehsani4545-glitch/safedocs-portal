import { Lock } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

export default function ProtectPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.protect.title);
  const [userPw, setUserPw] = useState('');
  const [ownerPw, setOwnerPw] = useState('');

  const handleProcess = async () => {
    if (!files[0] || !userPw) return;
    await tool.run(() => api.pdf.protect(files[0].file, userPw, ownerPw || userPw), 'safedocs-skyddad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={Lock} title={t.tools.protect.title} description={t.tools.protect.description} iconColor="text-amber-600" />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4 space-y-4">
            <div>
              <label className="label">Användarlösenord (krävs för att öppna)</label>
              <input type="password" className="input" value={userPw} onChange={(e) => setUserPw(e.target.value)} placeholder="Minst 8 tecken" />
            </div>
            <div>
              <label className="label">Ägarlösenord (valfritt, för redigeringsbehörighet)</label>
              <input type="password" className="input" value={ownerPw} onChange={(e) => setOwnerPw(e.target.value)} placeholder="Lämna tomt = samma som ovan" />
            </div>
            <p className="text-xs text-slate-400">{t.tools.protect.description} — AES-256 kryptering.</p>
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-skyddad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0] || !userPw} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
