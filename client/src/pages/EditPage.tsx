import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ArrowLeftIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { PencilSquareIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { editPDF } from '../api/pdf';
import ProgressBar from '../components/ProgressBar';
import ToolHeader from '../components/ToolHeader';

export default function EditPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [page, setPage] = useState(1);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [fontSize, setFontSize] = useState(14);
  const [color, setColor] = useState('#000000');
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

  const handleEdit = async () => {
    if (!file || !text) return;
    setStatus('uploading');
    setProgress(0);
    setError('');
    try {
      const blob = await editPDF(file, { text, page: page - 1, x, y, fontSize, color }, setProgress);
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
          icon={<PencilSquareIcon className="h-6 w-6" />}
          iconBg="bg-violet-50 text-violet-600"
          title="Edit PDF"
          desc="Upload a PDF and add a text annotation on any page."
        />

        <div
          {...getRootProps()}
          className={`mt-6 rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-violet-400 bg-violet-50' : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <input {...getInputProps()} />
          {file ? (
            <p className="text-sm text-slate-700 font-medium">{file.name}</p>
          ) : (
            <p className="text-sm text-slate-400">{isDragActive ? 'Drop here…' : 'Drop a PDF here, or click to browse'}</p>
          )}
        </div>

        {/* Options */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Text to add</label>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
              rows={3}
              placeholder="Enter the text you want to overlay on the PDF…"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Page number</label>
              <input type="number" min={1} value={page} onChange={e => setPage(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Font size (pt)</label>
              <input type="number" min={6} max={72} value={fontSize} onChange={e => setFontSize(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">X position (px from left)</label>
              <input type="number" value={x} onChange={e => setX(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Y position (px from top)</label>
              <input type="number" value={y} onChange={e => setY(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-500 mb-1">Text color</label>
              <input type="color" value={color} onChange={e => setColor(e.target.value)}
                className="h-10 w-20 rounded-xl border border-slate-200 p-1 cursor-pointer" />
            </div>
          </div>
        </div>

        {status === 'uploading' && <ProgressBar progress={progress} />}
        {status === 'error' && <p className="mt-3 text-sm text-red-500">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleEdit}
            disabled={!file || !text || status === 'uploading'}
            className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-medium text-white shadow transition hover:bg-slate-800 disabled:opacity-40"
          >
            {status === 'uploading' ? 'Processing…' : 'Apply & Download'}
          </button>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download="edited.pdf"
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
