import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ArrowLeftIcon, PhotoIcon, ArrowDownTrayIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { imagesToPDF } from '../api/pdf';
import ProgressBar from '../components/ProgressBar';
import ToolHeader from '../components/ToolHeader';

export default function ImageToPdfPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');

  const onDrop = useCallback((accepted: File[]) => {
    setFiles(prev => [...prev, ...accepted]);
    const urls = accepted.map(f => URL.createObjectURL(f));
    setPreviews(prev => [...prev, ...urls]);
    setStatus('idle');
    setDownloadUrl('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] },
    multiple: true,
  });

  const remove = (i: number) => {
    URL.revokeObjectURL(previews[i]);
    setFiles(f => f.filter((_, idx) => idx !== i));
    setPreviews(p => p.filter((_, idx) => idx !== i));
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setStatus('uploading');
    setProgress(0);
    setError('');
    try {
      const blob = await imagesToPDF(files, setProgress);
      setDownloadUrl(URL.createObjectURL(blob));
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
          icon={<PhotoIcon className="h-6 w-6" />}
          iconBg="bg-rose-50 text-rose-600"
          title="Image → PDF"
          desc="Convert JPG and PNG images into a single PDF document."
        />

        <div
          {...getRootProps()}
          className={`mt-6 rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-rose-400 bg-rose-50' : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <input {...getInputProps()} />
          <PhotoIcon className="h-10 w-10 mx-auto text-slate-300 mb-3" />
          <p className="text-sm text-slate-400">{isDragActive ? 'Drop here…' : 'Drop JPG/PNG images here, or click to browse'}</p>
        </div>

        {previews.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            {previews.map((src, i) => (
              <div key={i} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square">
                <img src={src} alt={files[i]?.name} className="h-full w-full object-cover" />
                <button
                  onClick={() => remove(i)}
                  className="absolute top-1.5 right-1.5 rounded-full bg-white/80 p-1 opacity-0 group-hover:opacity-100 transition text-slate-400 hover:text-red-500"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {status === 'uploading' && <ProgressBar progress={progress} />}
        {status === 'error' && <p className="mt-3 text-sm text-red-500">{error}</p>}
        {status === 'success' && <p className="mt-3 text-sm text-emerald-600">✓ PDF created!</p>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleConvert}
            disabled={files.length === 0 || status === 'uploading'}
            className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-medium text-white shadow transition hover:bg-slate-800 disabled:opacity-40"
          >
            {status === 'uploading' ? 'Converting…' : `Convert ${files.length} image${files.length !== 1 ? 's' : ''} to PDF`}
          </button>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download="images.pdf"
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
