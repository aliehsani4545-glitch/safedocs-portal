import * as fs from 'fs/promises';
import { logger } from '../utils/logger';

type ValidationResult =
    | { isValid: true }
    | { isValid: false; reason: string };

export class PdfValidator {
    private static readonly MAX_VALIDATION_SIZE = 52_428_800; // 50 MB

    public static async validateFile(filePath: string): Promise<ValidationResult> {
        try {
            const stat = await fs.stat(filePath);
            if (stat.size > PdfValidator.MAX_VALIDATION_SIZE) {
                return { isValid: false, reason: 'FILE_EXCEEDS_SIZE_LIMIT' };
            }
            if (stat.size === 0) {
                return { isValid: false, reason: 'EMPTY_FILE_REJECTED' };
            }

            const buffer = await fs.readFile(filePath, { flag: 'r' });
            const magicNumber = buffer.toString('ascii', 0, 5);
            if (!magicNumber.startsWith('%PDF-')) {
                return { isValid: false, reason: 'INVALID_MAGIC_NUMBER' };
            }

            const contentString = buffer.toString('ascii');

            if (contentString.includes('/JS') || contentString.includes('/JavaScript')) {
                logger.warn('SECURITY_ALERT: Embedded JavaScript stream detected and blocked');
                return { isValid: false, reason: 'EMBEDDED_JAVASCRIPT_NOT_ALLOWED' };
            }

            if (contentString.includes('/AA') || contentString.includes('/OpenAction')) {
                logger.warn('SECURITY_ALERT: Auto-execution sequence detected and blocked');
                return { isValid: false, reason: 'AUTOMATIC_ACTIONS_NOT_ALLOWED' };
            }

            if (contentString.includes('/EmbeddedFile')) {
                logger.warn('SECURITY_ALERT: Embedded file attachment detected and blocked');
                return { isValid: false, reason: 'EMBEDDED_FILE_ATTACHMENTS_NOT_ALLOWED' };
            }

            if (contentString.includes('/Launch') || contentString.includes('/SubmitForm') || contentString.includes('/ImportData')) {
                logger.warn('SECURITY_ALERT: Dangerous PDF action type detected and blocked');
                return { isValid: false, reason: 'DANGEROUS_ACTION_TYPE_NOT_ALLOWED' };
            }

            if (!contentString.includes('%%EOF')) {
                return { isValid: false, reason: 'TRUNCATED_OR_CORRUPTED_PDF' };
            }

            return { isValid: true };
        } catch (error: unknown) {
            logger.error('PdfValidator: Validation process encountered an unhandled exception', {
                error: error instanceof Error ? error.message : String(error),
            });
            return { isValid: false, reason: 'VALIDATION_PROCESS_FAILED' };
        }
    }
}
