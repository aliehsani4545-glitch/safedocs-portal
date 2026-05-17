import * as fs from 'fs/promises';
import type { FileHandle } from 'fs/promises';
import { logger } from '../utils/logger';

export class StreamShredder {
    public static async shredAndUnlink(filePath: string): Promise<void> {
        let fileHandle: FileHandle | null = null;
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
        } catch (error: unknown) {
            logger.error('CRITICAL_SECURITY_EVENT: Safe file destruction failed', {
                error: error instanceof Error ? error.message : String(error),
            });
            if (fileHandle !== null) {
                await fileHandle.close().catch(() => undefined);
            }
            await fs.unlink(filePath).catch(() => undefined);
        }
    }

    public static async shredDirectory(dirPath: string): Promise<void> {
        let entries: string[];
        try {
            entries = await fs.readdir(dirPath);
        } catch {
            return;
        }
        await Promise.allSettled(
            entries.map(entry => StreamShredder.shredAndUnlink(`${dirPath}/${entry}`))
        );
    }
}
