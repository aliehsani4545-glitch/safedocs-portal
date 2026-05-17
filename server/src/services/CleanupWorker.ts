import * as fs from 'fs/promises';
import path from 'path';
import { StreamShredder } from '../security/StreamShredder';
import { logger } from '../utils/logger';

const TEMP_DIR = path.resolve('/app/dist/temp');
const MAX_FILE_AGE_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Periodic sweep of the tmpfs mount point.
 * Shreds and removes any orphaned files older than MAX_FILE_AGE_MS.
 * This is a safety net for requests that terminated abnormally.
 */
async function runCleanupSweep(): Promise<void> {
  try {
    const entries = await fs.readdir(TEMP_DIR);
    const now = Date.now();

    const tasks = entries.map(async (entry) => {
      const fullPath = path.join(TEMP_DIR, entry);
      try {
        const stat = await fs.stat(fullPath);
        const ageMs = now - stat.mtimeMs;
        if (ageMs > MAX_FILE_AGE_MS) {
          await StreamShredder.shredAndUnlink(fullPath);
          logger.info('CLEANUP_WORKER: Orphaned temp file shredded', {
            ageSeconds: Math.floor(ageMs / 1000),
          });
        }
      } catch {
        // File may have been removed by another handler concurrently; safe to ignore.
      }
    });

    await Promise.all(tasks);
  } catch (error) {
    logger.warn('CLEANUP_WORKER: Sweep failed', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export function startCleanupWorker(): NodeJS.Timeout {
  logger.info('CLEANUP_WORKER: Starting periodic tmpfs sweep', {
    intervalMs: MAX_FILE_AGE_MS,
  });
  return setInterval(() => {
    runCleanupSweep().catch(() => {});
  }, MAX_FILE_AGE_MS);
}
