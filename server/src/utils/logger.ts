import winston from 'winston';
import 'winston-daily-rotate-file';

const sensitivePatterns: RegExp[] = [
    /(?:[0-9]{2}){3,4}-[0-9]{4}/g,
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    /(?:\/app\/dist\/temp\/)[a-zA-Z0-9_-]+\.[a-z]{3,4}/g,
];

const sanitizeLog = winston.format((info: winston.Logform.TransformableInfo) => {
    if (typeof info['message'] === 'string') {
        let message = info['message'] as string;
        for (const pattern of sensitivePatterns) {
            message = message.replace(pattern, '[REDACTED_SENSITIVE_DATA]');
        }
        info['message'] = message;
    }

    const meta = info['metadata'] as Record<string, unknown> | undefined;
    if (meta !== undefined) {
        delete meta['filename'];
        delete meta['originalName'];
        delete meta['filePath'];
        delete meta['path'];
    }

    return info;
});

export const logger = winston.createLogger({
    level: process.env['LOG_LEVEL'] ?? 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
        sanitizeLog(),
        winston.format.json(),
    ),
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple(),
            ),
        }),
        new (winston.transports as unknown as Record<string, new (opts: Record<string, unknown>) => winston.transport>)['DailyRotateFile']({
            filename: 'logs/audit-%DATE%.log',
            datePattern: 'YYYY-MM-DD',
            zippedArchive: true,
            maxSize: '20m',
            maxFiles: '90d',
        }),
    ],
});
