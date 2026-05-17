import type { Request, Response, NextFunction } from 'express';

/**
 * Injects hardened HTTP security headers on every API response.
 * These complement (not replace) the Nginx-level headers, ensuring
 * correctness even when the backend is accessed directly during testing.
 */
export function applySecurityHeaders(
    _req: Request,
    res: Response,
    next: NextFunction,
): void {
    res.removeHeader('X-Powered-By');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate',
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
}
