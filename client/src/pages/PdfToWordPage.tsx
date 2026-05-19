import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ArrowLeftIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { pdfToWord } from '../api/pdf';
import ProgressBar from '../components/ProgressBar';
import ToolHeader from '../components/ToolHeader';

export default function PdfToWordPage() {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');

  const onDrop = useCallback((accepted: File[]) => {
    setFile(accepted[0]);
    setStatus('idle');
    setDownloadUrl('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
  });

  const handleConvert = async () => {
    if (!file) return;
    setStatus('uploading');
    setProgress(0);
    setError('');
    try {
      const blob = await pdfToWord(file, setProgress);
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
          icon={<ArrowDownTrayIcon className="h-6 w-6" />}
          iconBg="bg-amber-50 text-amber-600"
          title="PDF → Word"
          desc="Extract text from PDFs and export as editable .docx files."
        />

        <div
          {...getRootProps()}
          className={`mt-6 rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <input {...getInputProps()} />
          {file ? (
            <div>
              <p className="text-sm font-medium text-slate-700">{file.name}</p>
              <p className="text-xs text-slate-400 mt-1">{(file.size / 1024).toFixed(0)} KB</p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">{isDragActive ? 'Drop here…' : 'Drop a PDF here, or click to browse'}</p>
          )}
        </div>

        {status === 'uploading' && <ProgressBar progress={progress} />}
        {status === 'error' && <p className="mt-3 text-sm text-red-500">{error}</p>}
        {status === 'success' && <p className="mt-3 text-sm text-emerald-600">✓ Conversion complete!</p>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleConvert}
            disabled={!file || status === 'uploading'}
            className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-medium text-white shadow transition hover:bg-slate-800 disabled:opacity-40"
          >
            {status === 'uploading' ? 'Converting…' : 'Convert to Word'}
          </button>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download="converted.docx"
              className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
            >
              <ArrowDownTrayIcon className="h-4 w-4" /> Download .docx
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
