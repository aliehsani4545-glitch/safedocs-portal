import React from 'react';
import { Link } from 'react-router-dom';
import {
  DocumentDuplicateIcon,
  PencilSquareIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline';

const tools = [
  {
    id: 'merge',
    href: '/merge',
    label: 'Merge PDF',
    desc: 'Combine multiple PDF files into one document in seconds.',
    icon: DocumentDuplicateIcon,
    color: 'bg-blue-50 text-blue-600',
    border: 'hover:border-blue-300',
  },
  {
    id: 'edit',
    href: '/edit',
    label: 'Edit PDF',
    desc: 'Add text overlays, annotations, and corrections to any PDF page.',
    icon: PencilSquareIcon,
    color: 'bg-violet-50 text-violet-600',
    border: 'hover:border-violet-300',
  },
  {
    id: 'word-to-pdf',
    href: '/word-to-pdf',
    label: 'Word → PDF',
    desc: 'Convert .docx Word documents to clean, professional PDF files.',
    icon: ArrowUpTrayIcon,
    color: 'bg-emerald-50 text-emerald-600',
    border: 'hover:border-emerald-300',
  },
  {
    id: 'pdf-to-word',
    href: '/pdf-to-word',
    label: 'PDF → Word',
    desc: 'Extract text from PDFs and export as editable .docx files.',
    icon: ArrowDownTrayIcon,
    color: 'bg-amber-50 text-amber-600',
    border: 'hover:border-amber-300',
  },
  {
    id: 'image-to-pdf',
    href: '/image-to-pdf',
    label: 'Image → PDF',
    desc: 'Turn JPG and PNG images into a single, ready-to-share PDF.',
    icon: PhotoIcon,
    color: 'bg-rose-50 text-rose-600',
    border: 'hover:border-rose-300',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero */}
      <header className="px-6 py-20 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 shadow-lg">
          <svg viewBox="0 0 32 32" className="h-9 w-9" fill="none">
            <rect x="4" y="2" width="18" height="24" rx="3" fill="white" />
            <rect x="10" y="2" width="12" height="10" rx="2" fill="#6366f1" />
            <path d="M20 2l4 4v4h-4V2z" fill="#4f46e5" />
            <rect x="8" y="16" width="10" height="2" rx="1" fill="#94a3b8" />
            <rect x="8" y="20" width="7" height="2" rx="1" fill="#94a3b8" />
          </svg>
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          SafeDocs Portal
        </h1>
        <p className="mt-4 text-lg text-slate-500 max-w-xl mx-auto">
          All your PDF tools in one secure place — no uploads to third-party servers.
        </p>
      </header>

      {/* Tools grid */}
      <main className="mx-auto max-w-5xl px-6 pb-24">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(tool => (
            <Link
              key={tool.id}
              to={tool.href}
              className={`group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${tool.border}`}
            >
              <div className={`mb-4 inline-flex rounded-xl p-3 ${tool.color}`}>
                <tool.icon className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-800">{tool.label}</h2>
              <p className="mt-1 text-sm text-slate-500 leading-relaxed">{tool.desc}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
