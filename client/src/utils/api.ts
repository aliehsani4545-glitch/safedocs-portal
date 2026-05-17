const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

// ── Admin token (set VITE_ADMIN_TOKEN in .env) ──────────────────────────────
const ADMIN_TOKEN = import.meta.env.VITE_ADMIN_TOKEN ?? '';

function adminHeaders(): HeadersInit {
  return ADMIN_TOKEN ? { Authorization: `Bearer ${ADMIN_TOKEN}` } : {};
}

// ── Error types ─────────────────────────────────────────────────────────────
export interface ApiError {
  code: string;
  message: string;
  traceId?: string;
}

export class SafeDocsApiError extends Error {
  public readonly code: string;
  public readonly traceId?: string;
  public readonly statusCode: number;

  constructor(statusCode: number, error: ApiError) {
    super(error.message);
    this.code = error.code;
    this.traceId = error.traceId;
    this.statusCode = statusCode;
    this.name = 'SafeDocsApiError';
  }
}

// ── Typed admin response shapes ──────────────────────────────────────────────
export interface AdminStatus {
  uptime?: number;       // seconds
  memUsed?: number;      // bytes
  memTotal?: number;     // bytes
  queue?: number;        // active job count
  tmpfsUsed?: string;    // human-readable e.g. "12 MB / 512 MB"
}

export interface AuditEntry {
  ts: string;                         // ISO timestamp
  traceId?: string;
  event: string;
  meta?: Record<string, unknown>;
}

export interface AuditLogResponse {
  entries: AuditEntry[];
}

// ── Internal helpers ─────────────────────────────────────────────────────────
async function handleResponse(res: Response): Promise<Blob> {
  if (!res.ok) {
    let errorBody: { error: ApiError };
    try {
      errorBody = await res.json();
    } catch {
      throw new SafeDocsApiError(res.status, {
        code: 'NETWORK_ERROR',
        message: 'Ett nätverksfel inträffade.',
      });
    }
    throw new SafeDocsApiError(res.status, errorBody.error);
  }
  return res.blob();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── API client ────────────────────────────────────────────────────────────────
export const api = {
  pdf: {
    merge: async (files: File[]): Promise<Blob> => {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      return handleResponse(await fetch(`${API_BASE}/pdf/merge`, { method: 'POST', body: fd }));
    },

    split: async (file: File, ranges: { start: number; end: number }[]): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('ranges', JSON.stringify(ranges));
      return handleResponse(await fetch(`${API_BASE}/pdf/split`, { method: 'POST', body: fd }));
    },

    compress: async (file: File, profile: 'screen' | 'ebook' | 'printer'): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('profile', profile);
      return handleResponse(await fetch(`${API_BASE}/pdf/compress`, { method: 'POST', body: fd }));
    },

    rotate: async (file: File, angle: 90 | 180 | 270, pages: number[] | 'all'): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('angle', String(angle));
      fd.append('pages', pages === 'all' ? 'all' : JSON.stringify(pages));
      return handleResponse(await fetch(`${API_BASE}/pdf/rotate`, { method: 'POST', body: fd }));
    },

    deletePages: async (file: File, pageIndices: number[]): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('pages', JSON.stringify(pageIndices));
      return handleResponse(await fetch(`${API_BASE}/pdf/delete-pages`, { method: 'POST', body: fd }));
    },

    reorderPages: async (file: File, newOrder: number[]): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('order', JSON.stringify(newOrder));
      return handleResponse(await fetch(`${API_BASE}/pdf/reorder-pages`, { method: 'POST', body: fd }));
    },

    watermark: async (file: File, text: string, opacity: number): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('text', text);
      fd.append('opacity', String(opacity));
      return handleResponse(await fetch(`${API_BASE}/pdf/watermark`, { method: 'POST', body: fd }));
    },

    pageNumbers: async (file: File, startFrom: number, position: string): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('startFrom', String(startFrom));
      fd.append('position', position);
      return handleResponse(await fetch(`${API_BASE}/pdf/page-numbers`, { method: 'POST', body: fd }));
    },

    protect: async (file: File, userPassword: string, ownerPassword: string): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('userPassword', userPassword);
      fd.append('ownerPassword', ownerPassword);
      return handleResponse(await fetch(`${API_BASE}/pdf/protect`, { method: 'POST', body: fd }));
    },

    unlock: async (file: File, password: string): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('password', password);
      return handleResponse(await fetch(`${API_BASE}/pdf/unlock`, { method: 'POST', body: fd }));
    },

    redact: async (file: File): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      return handleResponse(await fetch(`${API_BASE}/pdf/redact`, { method: 'POST', body: fd }));
    },

    sign: async (
      file: File,
      signature: File,
      opts: { pageIndex: number; x: number; y: number; width: number; height: number },
    ): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('signature', signature);
      Object.entries(opts).forEach(([k, v]) => fd.append(k, String(v)));
      return handleResponse(await fetch(`${API_BASE}/pdf/sign`, { method: 'POST', body: fd }));
    },

    extractImages: async (file: File): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      return handleResponse(await fetch(`${API_BASE}/pdf/extract-images`, { method: 'POST', body: fd }));
    },
  },

  convert: {
    officeToPdf: async (file: File): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      return handleResponse(await fetch(`${API_BASE}/convert/office-to-pdf`, { method: 'POST', body: fd }));
    },
    imageToPdf: async (file: File): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      return handleResponse(await fetch(`${API_BASE}/convert/image-to-pdf`, { method: 'POST', body: fd }));
    },
    pdfToImages: async (file: File, format: 'png' | 'jpg', dpi: number): Promise<Blob> => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('format', format);
      fd.append('dpi', String(dpi));
      return handleResponse(await fetch(`${API_BASE}/convert/pdf-to-images`, { method: 'POST', body: fd }));
    },
  },

  admin: {
    getStatus: async (): Promise<AdminStatus> => {
      const res = await fetch(`${API_BASE}/admin/status`, { headers: adminHeaders() });
      if (!res.ok) {
        throw new SafeDocsApiError(res.status, {
          code: 'ADMIN_ERROR',
          message: res.status === 401 ? 'Åtkomst nekad. Kontrollera admin-token.' : 'Kunde inte hämta systemstatus.',
        });
      }
      return res.json() as Promise<AdminStatus>;
    },
    getAuditLog: async (): Promise<AuditLogResponse> => {
      const res = await fetch(`${API_BASE}/admin/audit-log`, { headers: adminHeaders() });
      if (!res.ok) {
        throw new SafeDocsApiError(res.status, {
          code: 'ADMIN_ERROR',
          message: res.status === 401 ? 'Åtkomst nekad. Kontrollera admin-token.' : 'Kunde inte hämta granskningslogg.',
        });
      }
      return res.json() as Promise<AuditLogResponse>;
    },
  },
};
