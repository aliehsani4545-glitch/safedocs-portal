import * as fs from 'fs/promises';
import path from 'path';
import { StreamShredder } from '../security/StreamShredder';
import { logger } from '../utils/logger';

const TEMP_DIR = process.env.TEMP_DIR ?? '/app/dist/temp';
const MAX_FILE_AGE_MS = parseInt(process.env.MAX_FILE_AGE_MS ?? '600000', 10); // 10 minutes

let cleanupInterval: NodeJS.Timeout | null = null;

async function sweepStaleTempFiles(): Promise<void> {
  let entries: string[];
  try {
    entries = await fs.readdir(TEMP_DIR);
  } catch {
    return;
  }

  const now = Date.now();
  let purged = 0;

  for (const entry of entries) {
    const fullPath = path.join(TEMP_DIR, entry);
    try {
      const stat = await fs.stat(fullPath);
      const ageMs = now - stat.mtimeMs;
      if (ageMs > MAX_FILE_AGE_MS) {
        await StreamShredder.shredAndUnlink(fullPath);
        purged++;
      }
    } catch {
      // File may have been deleted by a concurrent process
    }
  }

  if (purged > 0) {
    logger.info('CLEANUP_WORKER: Stale temp files purged', { count: purged });
  }
}

export function startCleanupWorker(): void {
  const intervalMs = parseInt(process.env.CLEANUP_INTERVAL_MS ?? '60000', 10);
  cleanupInterval = setInterval(() => {
    sweepStaleTempFiles().catch((err: Error) => {
      logger.error('CLEANUP_WORKER: Sweep failed', { error: err.message });
    });
  }, intervalMs);

  logger.info('CLEANUP_WORKER: Started', { intervalMs, maxFileAgeMs: MAX_FILE_AGE_MS });
}

export function stopCleanupWorker(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    logger.info('CLEANUP_WORKER: Stopped');
  }
}

export async function ensureTempDir(): Promise<void> {
  await fs.mkdir(TEMP_DIR, { recursive: true });
  logger.info('TEMP_DIR_READY', { path: TEMP_DIR });
}
