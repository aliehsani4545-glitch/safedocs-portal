import { EventEmitter } from 'events';
import { logger } from '../utils/logger';

interface QueuedJob<T> {
    id: string;
    execute: () => Promise<T>;
    resolve: (value: T) => void;
    reject: (reason: unknown) => void;
    enqueuedAt: number;
}

export interface QueueStats {
    active: number;
    queued: number;
    completed: number;
    failed: number;
    concurrency: number;
}

/**
 * Serialized execution queue for CPU-bound subprocesses (LibreOffice, Ghostscript).
 * Prevents resource exhaustion under concurrent document conversion load.
 */
export class FileQueueService extends EventEmitter {
    private readonly concurrency: number;
    private readonly timeoutMs: number;
    private activeCount = 0;
    private completedCount = 0;
    private failedCount = 0;
    private readonly queue: QueuedJob<unknown>[] = [];

    constructor(
        concurrency = parseInt(process.env['LIBREOFFICE_CONCURRENCY'] ?? '2', 10),
        timeoutMs = parseInt(process.env['JOB_TIMEOUT_MS'] ?? '300000', 10),
    ) {
        super();
        this.concurrency = Math.max(1, Math.min(concurrency, 8));
        this.timeoutMs = timeoutMs;
        logger.info('FileQueueService initialized', {
            concurrency: this.concurrency,
            timeoutMs: this.timeoutMs,
        });
    }

    public enqueue<T>(jobId: string, execute: () => Promise<T>): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            const job: QueuedJob<T> = {
                id: jobId,
                execute,
                resolve: resolve as (value: unknown) => void,
                reject,
                enqueuedAt: Date.now(),
            };
            this.queue.push(job as QueuedJob<unknown>);
            logger.info('JOB_ENQUEUED', { jobId, queueDepth: this.queue.length });
            this.drain();
        });
    }

    private drain(): void {
        while (this.activeCount < this.concurrency && this.queue.length > 0) {
            const job = this.queue.shift();
            if (job === undefined) break;
            this.activeCount++;
            this.runJob(job).catch(() => undefined);
        }
    }

    private async runJob(job: QueuedJob<unknown>): Promise<void> {
        const waitMs = Date.now() - job.enqueuedAt;
        logger.info('JOB_STARTED', { jobId: job.id, waitMs });

        const timeoutHandle = setTimeout(() => {
            job.reject(new Error(`JOB_TIMEOUT: Job ${job.id} exceeded ${this.timeoutMs}ms`));
        }, this.timeoutMs);

        try {
            const result = await job.execute();
            clearTimeout(timeoutHandle);
            this.completedCount++;
            job.resolve(result);
            logger.info('JOB_COMPLETED', { jobId: job.id });
        } catch (error: unknown) {
            clearTimeout(timeoutHandle);
            this.failedCount++;
            job.reject(error);
            logger.error('JOB_FAILED', {
                jobId: job.id,
                error: error instanceof Error ? error.message : String(error),
            });
        } finally {
            this.activeCount--;
            this.drain();
        }
    }

    public getStats(): QueueStats {
        return {
            active: this.activeCount,
            queued: this.queue.length,
            completed: this.completedCount,
            failed: this.failedCount,
            concurrency: this.concurrency,
        };
    }
}

export const fileQueueService = new FileQueueService();
