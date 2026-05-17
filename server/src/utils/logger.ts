import winston from 'winston';
import 'winston-daily-rotate-file';

const sensitivePatterns: RegExp[] = [
  /(?:[0-9]{2}){3,4}-[0-9]{4}/g,
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  /(?:\/app\/dist\/temp\/)[a-zA-Z0-9_-]+\.[a-z]{3,4}/g,
];

const sanitizeLog = winston.format((info) => {
  let message = info.message as string;
  if (typeof message === 'string') {
    sensitivePatterns.forEach((pattern) => {
      message = message.replace(pattern, '[REDACTED_SENSITIVE_DATA]');
    });
    info.message = message;
  }
  if (info['metadata'] && typeof info['metadata'] === 'object') {
    const meta = info['metadata'] as Record<string, unknown>;
    delete meta['filename'];
    delete meta['originalName'];
    delete meta['filePath'];
  }
  return info;
});

const logDir = process.env['LOG_DIR'] ?? 'logs';

export const logger = winston.createLogger({
  level: process.env['LOG_LEVEL'] ?? 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    sanitizeLog(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new winston.transports.DailyRotateFile({
      filename: `${logDir}/audit-%DATE%.log`,
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '90d',
    }),
  ],
});
