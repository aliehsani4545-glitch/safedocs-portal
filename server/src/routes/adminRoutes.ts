import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { FileQueueService } from '../services/FileQueueService';
import * as fs from 'fs/promises';
import path from 'path';

const router = Router();
const TEMP_DIR = process.env.TEMP_DIR ?? '/app/dist/temp';
const LOG_DIR = 'logs';

// Limits the handlers that read from disk; /health stays unrestricted.
const fsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED' } },
});

router.get('/status', fsLimiter, async (_req: Request, res: Response) => {
  const queue = FileQueueService.getInstance();
  const stats = queue.getStats();

  let tempFileCount = 0;
  let tempDirSizeBytes = 0;
  try {
    const entries = await fs.readdir(TEMP_DIR);
    tempFileCount = entries.length;
    for (const entry of entries) {
      const stat = await fs.stat(path.join(TEMP_DIR, entry)).catch(() => null);
      if (stat) tempDirSizeBytes += stat.size;
    }
  } catch { /* temp dir may be empty */ }

  res.json({
    success: true,
    data: {
      system: {
        uptime: process.uptime(),
        memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        nodeVersion: process.version,
        platform: process.platform,
      },
      queue: stats,
      tempStorage: {
        fileCount: tempFileCount,
        sizeMb: Math.round(tempDirSizeBytes / 1024 / 1024),
      },
    },
  });
});

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', ts: new Date().toISOString() });
});

router.get('/audit-log', fsLimiter, async (_req: Request, res: Response) => {
  try {
    const files = (await fs.readdir(LOG_DIR)).filter((f) => f.endsWith('.log')).sort().reverse();
    const latest = files[0];
    if (!latest) { res.json({ success: true, data: { entries: [] } }); return; }
    const raw = await fs.readFile(path.join(LOG_DIR, latest), 'utf-8');
    const lines = raw.trim().split('\n').slice(-200).map((l) => {
      try { return JSON.parse(l); } catch { return { raw: l }; }
    });
    res.json({ success: true, data: { file: latest, entries: lines } });
  } catch {
    res.json({ success: true, data: { entries: [] } });
  }
});

export default router;
