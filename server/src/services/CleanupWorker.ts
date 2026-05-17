import * as fs from 'fs/promises';
import * as path from 'path';
import { StreamShredder } from '../security/StreamShredder';
import { logger } from '../utils/logger';

const TMPFS_PATH = process.env['TMPFS_MOUNT_PATH'] ?? '/app/dist/temp';
const MAX_FILE_AGE_MS = 10 * 60 * 1_000; // 10 minutes
const SWEEP_INTERVAL_MS = 2 * 60 * 1_000; // 2 minutes

/**
 * Periodic sweep worker that shreds any orphaned temp files that outlive
 * their expected processing window. Acts as a safety net for interrupted jobs.
 */
export class CleanupWorker {
    private intervalHandle: NodeJS.Timeout | null = null;

    public start(): void {
        if (this.intervalHandle !== null) return;
        this.intervalHandle = setInterval(() => {
            this.sweep().catch(err => {
                logger.error('CLEANUP_SWEEP_ERROR', {
                    error: err instanceof Error ? err.message : String(err),
                });
            });
        }, SWEEP_INTERVAL_MS);
        logger.info('CleanupWorker started', { sweepIntervalMs: SWEEP_INTERVAL_MS });
    }

    public stop(): void {
        if (this.intervalHandle !== null) {
            clearInterval(this.intervalHandle);
            this.intervalHandle = null;
            logger.info('CleanupWorker stopped');
        }
    }

    private async sweep(): Promise<void> {
        let entries: string[];
        try {
            entries = await fs.readdir(TMPFS_PATH);
        } catch {
            return; // tmpfs not mounted yet or empty
        }

        const now = Date.now();
        let shreddedCount = 0;

        await Promise.allSettled(
            entries.map(async (entry) => {
                const fullPath = path.join(TMPFS_PATH, entry);
                try {
                    const stat = await fs.stat(fullPath);
                    const ageMs = now - stat.mtimeMs;
                    if (ageMs > MAX_FILE_AGE_MS) {
                        await StreamShredder.shredAndUnlink(fullPath);
                        shreddedCount++;
                    }
                } catch {
                    // File may have been already cleaned up by the job
                }
            })
        );

        if (shreddedCount > 0) {
            logger.info('CLEANUP_SWEEP_COMPLETED', { shreddedCount });
        }
    }
}

export const cleanupWorker = new CleanupWorker();
