import { EventEmitter } from 'events';
import { logger } from '../utils/logger';
import { StreamShredder } from '../security/StreamShredder';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import path from 'path';

interface QueueJob {
  id: string;
  filePaths: string[];
  task: () => Promise<Buffer>;
  resolve: (value: Buffer) => void;
  reject: (reason: Error) => void;
  enqueuedAt: number;
}

interface QueueStats {
  pending: number;
  active: number;
  processed: number;
  failed: number;
}

export class FileQueueService extends EventEmitter {
  private static instance: FileQueueService;
  private readonly maxConcurrency: number;
  private activeJobs: number = 0;
  private queue: QueueJob[] = [];
  private stats: QueueStats = { pending: 0, active: 0, processed: 0, failed: 0 };

  private constructor() {
    super();
    const cpuCount = Math.max(1, (require('os').cpus() as unknown[]).length - 1);
    this.maxConcurrency = Math.min(cpuCount, parseInt(process.env.MAX_CONCURRENT_JOBS ?? '3', 10));
    logger.info('FileQueueService initialized', { maxConcurrency: this.maxConcurrency });
  }

  public static getInstance(): FileQueueService {
    if (!FileQueueService.instance) {
      FileQueueService.instance = new FileQueueService();
    }
    return FileQueueService.instance;
  }

  public enqueue(jobId: string, filePaths: string[], task: () => Promise<Buffer>): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const job: QueueJob = {
        id: jobId,
        filePaths,
        task,
        resolve,
        reject,
        enqueuedAt: Date.now(),
      };
      this.queue.push(job);
      this.stats.pending++;
      logger.info('JOB_ENQUEUED', { jobId, queueDepth: this.queue.length });
      this.processNext();
    });
  }

  private processNext(): void {
    if (this.activeJobs >= this.maxConcurrency || this.queue.length === 0) return;

    const job = this.queue.shift();
    if (!job) return;

    this.activeJobs++;
    this.stats.pending--;
    this.stats.active++;

    const timeout = setTimeout(() => {
      const err = new Error('JOB_TIMEOUT') as Error & { statusCode: number; code: string };
      err.statusCode = 504;
      err.code = 'PROCESSING_TIMEOUT';
      job.reject(err);
    }, parseInt(process.env.JOB_TIMEOUT_MS ?? '120000', 10));

    job
      .task()
      .then((result) => {
        clearTimeout(timeout);
        this.stats.active--;
        this.stats.processed++;
        this.activeJobs--;
        logger.info('JOB_COMPLETED', {
          jobId: job.id,
          durationMs: Date.now() - job.enqueuedAt,
        });
        job.resolve(result);
        this.processNext();
      })
      .catch((err: Error) => {
        clearTimeout(timeout);
        this.stats.active--;
        this.stats.failed++;
        this.activeJobs--;
        logger.error('JOB_FAILED', { jobId: job.id, error: err.message });
        job.reject(err);
        this.processNext();
      })
      .finally(async () => {
        await this.cleanupJobFiles(job.filePaths);
      });
  }

  private async cleanupJobFiles(filePaths: string[]): Promise<void> {
    for (const filePath of filePaths) {
      try {
        await StreamShredder.shredAndUnlink(filePath);
      } catch {
        // Already logged inside shredAndUnlink
      }
    }
  }

  public getStats(): QueueStats {
    return { ...this.stats };
  }
}
