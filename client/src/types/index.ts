export type ToolId = 'merge' | 'edit' | 'word-to-pdf' | 'pdf-to-word' | 'image-to-pdf';

export interface Tool {
  id: ToolId;
  label: string;
  icon: string;
  description: string;
  accepts: string;
  multiple: boolean;
}

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadState {
  status: UploadStatus;
  progress: number;
  error?: string;
  downloadUrl?: string;
  filename?: string;
}
