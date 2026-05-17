import { FileDown } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import FileList from '../components/ui/FileList';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

const profiles = [
  { value: 'screen', label: 'Skärm (lägsta)', desc: 'Lägst filstorlek, reducerad bildkvalitet' },
  { value: 'ebook', label: 'E-bok (balanserat)', desc: 'Bra balans för digitalt bruk' },
  { value: 'printer', label: 'Utskrift (högst)', desc: 'Hög kvalitet för utskrift' },
];

export default function CompressPdf() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.compress.title);
  const [profile, setProfile] = useState<'screen' | 'ebook' | 'printer'>('ebook');

  const handleProcess = async () => {
    if (!files[0]) return;
    await tool.run(() => api.pdf.compress(files[0].file, profile), 'safedocs-komprimerad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={FileDown} title={t.tools.compress.title} description={t.tools.compress.description} />
      <DropZone onFiles={onDrop} />
      {files.length > 0 && (
        <>
          <FileList files={files} onRemove={removeFile} />
          <div className="card p-4 space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Komprimeringsprofil</p>
            {profiles.map((p) => (
              <label key={p.value} className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700">
                <input type="radio" name="profile" value={p.value} checked={profile === p.value} onChange={() => setProfile(p.value as typeof profile)} className="mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{p.label}</p>
                  <p className="text-xs text-slate-400">{p.desc}</p>
                </div>
              </label>
            ))}
          </div>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-komprimerad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} disabled={!files[0]} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
