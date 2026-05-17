import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

export type Theme = 'light' | 'dark' | 'system';
export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  durationMs?: number;
}

export interface UploadedFile {
  id: string;
  file: File;
  name: string;
  sizeMb: number;
  mimeType: string;
  previewUrl?: string;
  pageCount?: number;
  status: 'idle' | 'validating' | 'ready' | 'processing' | 'done' | 'error';
  errorMessage?: string;
}

export interface ProcessingJob {
  id: string;
  toolName: string;
  startedAt: number;
  status: 'running' | 'completed' | 'failed';
  errorMessage?: string;
}

interface AppState {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  notifications: Notification[];
  uploadedFiles: UploadedFile[];
  activeJobs: ProcessingJob[];
  sidebarCollapsed: boolean;

  setTheme: (theme: Theme) => void;
  setResolvedTheme: (theme: 'light' | 'dark') => void;

  addNotification: (n: Omit<Notification, 'id'>) => void;
  dismissNotification: (id: string) => void;

  addFiles: (files: UploadedFile[]) => void;
  removeFile: (id: string) => void;
  updateFileStatus: (
    id: string,
    status: UploadedFile['status'],
    extras?: Partial<UploadedFile>,
  ) => void;
  clearFiles: () => void;
  reorderFiles: (fromIndex: number, toIndex: number) => void;

  startJob: (job: Omit<ProcessingJob, 'startedAt'>) => void;
  completeJob: (id: string) => void;
  failJob: (id: string, errorMessage: string) => void;

  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useAppStore = create<AppState>()(
  immer((set) => ({
    theme: 'system',
    resolvedTheme: 'light',
    notifications: [],
    uploadedFiles: [],
    activeJobs: [],
    sidebarCollapsed: false,

    setTheme: (theme) =>
      set((state) => {
        state.theme = theme;
      }),

    setResolvedTheme: (theme) =>
      set((state) => {
        state.resolvedTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
      }),

    addNotification: (n) =>
      set((state) => {
        const id = crypto.randomUUID();
        state.notifications.push({ ...n, id });
      }),

    dismissNotification: (id) =>
      set((state) => {
        state.notifications = state.notifications.filter((n) => n.id !== id);
      }),

    addFiles: (files) =>
      set((state) => {
        state.uploadedFiles.push(...files);
      }),

    removeFile: (id) =>
      set((state) => {
        const file = state.uploadedFiles.find((f) => f.id === id);
        if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
        state.uploadedFiles = state.uploadedFiles.filter((f) => f.id !== id);
      }),

    updateFileStatus: (id, status, extras) =>
      set((state) => {
        const file = state.uploadedFiles.find((f) => f.id === id);
        if (file) {
          file.status = status;
          if (extras) Object.assign(file, extras);
        }
      }),

    clearFiles: () =>
      set((state) => {
        state.uploadedFiles.forEach((f) => {
          if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
        });
        state.uploadedFiles = [];
      }),

    reorderFiles: (fromIndex, toIndex) =>
      set((state) => {
        const [moved] = state.uploadedFiles.splice(fromIndex, 1);
        state.uploadedFiles.splice(toIndex, 0, moved);
      }),

    startJob: (job) =>
      set((state) => {
        state.activeJobs.push({ ...job, startedAt: Date.now() });
      }),

    completeJob: (id) =>
      set((state) => {
        const job = state.activeJobs.find((j) => j.id === id);
        if (job) job.status = 'completed';
      }),

    failJob: (id, errorMessage) =>
      set((state) => {
        const job = state.activeJobs.find((j) => j.id === id);
        if (job) {
          job.status = 'failed';
          job.errorMessage = errorMessage;
        }
      }),

    setSidebarCollapsed: (collapsed) =>
      set((state) => {
        state.sidebarCollapsed = collapsed;
      }),
  })),
);
