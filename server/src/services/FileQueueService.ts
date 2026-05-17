import PQueue from 'p-queue';
import { logger } from '../utils/logger';

/**
 * Manages a bounded concurrency queue for CPU/RAM-intensive subprocess calls
 * (LibreOffice, Ghostscript). Prevents resource exhaustion under concurrent load.
 */
export class FileQueueService {
  private static instance: FileQueueService;
  private readonly libreOfficeQueue: PQueue;
  private readonly pdfQueue: PQueue;

  private constructor() {
    const libreConcurrency = parseInt(
      process.env['LIBREOFFICE_QUEUE_CONCURRENCY'] ?? '2',
      10
    );
    this.libreOfficeQueue = new PQueue({ concurrency: libreConcurrency });
    this.pdfQueue = new PQueue({ concurrency: 4 });

    this.libreOfficeQueue.on('active', () => {
      logger.info('QUEUE_ACTIVE', {
        queue: 'libreoffice',
        pending: this.libreOfficeQueue.pending,
        size: this.libreOfficeQueue.size,
      });
    });

    this.pdfQueue.on('active', () => {
      logger.info('QUEUE_ACTIVE', {
        queue: 'pdf',
        pending: this.pdfQueue.pending,
        size: this.pdfQueue.size,
      });
    });
  }

  public static getInstance(): FileQueueService {
    if (!FileQueueService.instance) {
      FileQueueService.instance = new FileQueueService();
    }
    return FileQueueService.instance;
  }

  public async enqueueLibreOffice<T>(task: () => Promise<T>): Promise<T> {
    return this.libreOfficeQueue.add(task) as Promise<T>;
  }

  public async enqueuePdf<T>(task: () => Promise<T>): Promise<T> {
    return this.pdfQueue.add(task) as Promise<T>;
  }

  public getStatus(): {
    libreOffice: { pending: number; size: number };
    pdf: { pending: number; size: number };
  } {
    return {
      libreOffice: {
        pending: this.libreOfficeQueue.pending,
        size: this.libreOfficeQueue.size,
      },
      pdf: {
        pending: this.pdfQueue.pending,
        size: this.pdfQueue.size,
      },
    };
  }
}
