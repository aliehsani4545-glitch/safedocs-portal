import path from 'path';

/**
 * Returns the normalised form of `filePath`, or throws if it does not lie
 * inside the upload temp directory.
 */
export function resolveInTempDir(filePath: string): string {
  const root = path.resolve(process.env.TEMP_DIR ?? '/app/dist/temp');
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(root + path.sep)) {
    throw new Error('PATH_OUTSIDE_TEMP_DIR');
  }
  return resolved;
}

/** Extension of a client-supplied filename, or '' unless it is short and alphanumeric. */
export function safeExtension(originalName: string): string {
  const ext = path.extname(originalName);
  return /^\.[a-zA-Z0-9]{1,8}$/.test(ext) ? ext : '';
}
