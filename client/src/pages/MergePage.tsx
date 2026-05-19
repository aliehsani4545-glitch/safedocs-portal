import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { ArrowLeftIcon, Bars3Icon, TrashIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { mergePDFs } from '../api/pdf';
import ProgressBar from '../components/ProgressBar';
import ToolHeader from '../components/ToolHeader';
import { DocumentDuplicateIcon } from '@heroicons/react/24/outline';

export default function MergePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');

  const onDrop = useCallback((accepted: File[]) => {
    setFiles(prev => [...prev, ...accepted]);
    setStatus('idle');
    setDownloadUrl('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: true,
  });

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const updated = Array.from(files);
    const [moved] = updated.splice(result.source.index, 1);
    updated.splice(result.destination.index, 0, moved);
    setFiles(updated);
  };

  const remove = (i: number) => setFiles(f => f.filter((_, idx) => idx !== i));

  const handleMerge = async () => {
    if (files.length < 2) return;
    setStatus('uploading');
    setProgress(0);
    setError('');
    try {
      const blob = await mergePDFs(files, setProgress);
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setStatus('success');
    } catch (e: any) {
      setError(e.response?.data?.error || e.message);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeftIcon className="h-4 w-4" /> Back
        </Link>
        <ToolHeader
          icon={<DocumentDuplicateIcon className="h-6 w-6" />}
          iconBg="bg-blue-50 text-blue-600"
          title="Merge PDF"
          desc="Drag files below, reorder them, then click Merge."
        />

        {/* Drop zone */}
        <div
          {...getRootProps()}
          className={`mt-6 rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
            isDragActive ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <input {...getInputProps()} />
          <p className="text-slate-400 text-sm">{isDragActive ? 'Drop here…' : 'Drop PDFs here, or click to browse'}</p>
        </div>

        {/* File list with drag-to-reorder */}
        {files.length > 0 && (
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="files">
              {provided => (
                <ul {...provided.droppableProps} ref={provided.innerRef} className="mt-4 space-y-2">
                  {files.map((f, i) => (
                    <Draggable key={f.name + i} draggableId={f.name + i} index={i}>
                      {(drag, snapshot) => (
                        <li
                          ref={drag.innerRef}
                          {...drag.draggableProps}
                          className={`flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm ${
                            snapshot.isDragging ? 'shadow-lg' : 'shadow-sm'
                          }`}
                        >
                          <span {...drag.dragHandleProps} className="text-slate-300 cursor-grab">
                            <Bars3Icon className="h-4 w-4" />
                          </span>
                          <span className="flex-1 truncate text-slate-700">{f.name}</span>
                          <span className="text-xs text-slate-400">{(f.size / 1024).toFixed(0)} KB</span>
                          <button onClick={() => remove(i)} className="text-slate-300 hover:text-red-400">
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ul>
              )}
            </Droppable>
          </DragDropContext>
        )}

        {status === 'uploading' && <ProgressBar progress={progress} />}
        {status === 'error' && <p className="mt-3 text-sm text-red-500">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleMerge}
            disabled={files.length < 2 || status === 'uploading'}
            className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-medium text-white shadow transition hover:bg-slate-800 disabled:opacity-40"
          >
            {status === 'uploading' ? 'Merging…' : `Merge ${files.length} files`}
          </button>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download="merged.pdf"
              className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
            >
              <ArrowDownTrayIcon className="h-4 w-4" /> Download
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
