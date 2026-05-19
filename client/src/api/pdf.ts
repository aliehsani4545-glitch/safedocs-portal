import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function mergePDFs(
  files: File[],
  onProgress: (p: number) => void
): Promise<Blob> {
  const form = new FormData();
  files.forEach(f => form.append('files', f));
  const res = await axios.post(`${API}/api/pdf/merge`, form, {
    responseType: 'blob',
    onUploadProgress: e => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
  });
  return res.data;
}

export async function editPDF(
  file: File,
  opts: { text: string; page: number; x: number; y: number; fontSize: number; color: string },
  onProgress: (p: number) => void
): Promise<Blob> {
  const form = new FormData();
  form.append('file', file);
  Object.entries(opts).forEach(([k, v]) => form.append(k, String(v)));
  const res = await axios.post(`${API}/api/pdf/edit`, form, {
    responseType: 'blob',
    onUploadProgress: e => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
  });
  return res.data;
}

export async function wordToPDF(
  file: File,
  onProgress: (p: number) => void
): Promise<Blob> {
  const form = new FormData();
  form.append('file', file);
  const res = await axios.post(`${API}/api/pdf/word-to-pdf`, form, {
    responseType: 'blob',
    onUploadProgress: e => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
  });
  return res.data;
}

export async function pdfToWord(
  file: File,
  onProgress: (p: number) => void
): Promise<Blob> {
  const form = new FormData();
  form.append('file', file);
  const res = await axios.post(`${API}/api/pdf/pdf-to-word`, form, {
    responseType: 'blob',
    onUploadProgress: e => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
  });
  return res.data;
}

export async function imagesToPDF(
  files: File[],
  onProgress: (p: number) => void
): Promise<Blob> {
  const form = new FormData();
  files.forEach(f => form.append('files', f));
  const res = await axios.post(`${API}/api/pdf/image-to-pdf`, form, {
    responseType: 'blob',
    onUploadProgress: e => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
  });
  return res.data;
}
