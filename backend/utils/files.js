import fs from 'fs';
import path from 'path';
import { UPLOAD_DIR } from '../middleware/upload.js';

/** Deletes a file previously stored under /uploads (ignores anything else). */
export function removeUploaded(url) {
  if (!url?.startsWith('/uploads/')) return;
  fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(url))).catch(() => {});
}
