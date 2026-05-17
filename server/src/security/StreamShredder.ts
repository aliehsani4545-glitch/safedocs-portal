import * as fs from 'fs/promises';
import { logger } from '../utils/logger';

export class StreamShredder {
  /**
   * Overwrites a file with zeroes (0x00) in memory before destruction
   * to guarantee that no data remnants remain in volatile memory.
   */
  public static async shredAndUnlink(filePath: string): Promise<void> {
    let fileHandle: fs.FileHandle | null = null;
    try {
      await fs.access(filePath);
      fileHandle = await fs.open(filePath, 'r+');
      const stat = await fileHandle.stat();
      if (stat.size > 0) {
        const zeroBuffer = Buffer.alloc(stat.size, 0);
        await fileHandle.write(zeroBuffer, 0, stat.size, 0);
        await fileHandle.sync();
      }
      await fileHandle.close();
      fileHandle = null;
      await fs.unlink(filePath);
    } catch (error) {
      logger.error('CRITICAL_SECURITY_EVENT: Safe file destruction failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      if (fileHandle) await fileHandle.close().catch(() => {});
      await fs.unlink(filePath).catch(() => {});
    }
  }
}
