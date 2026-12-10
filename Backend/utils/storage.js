import fs from 'fs';
import path from 'path';

/**
 * Storage adapter (local default). Ready for S3/GCS/Cloudinary signed upload integration.
 * Configure STORAGE_DRIVER=local|cloudinary and provider credentials in env.
 */
export async function storePublicFile({ filePath, filename, folder = 'uploads' }) {
  const driver = process.env.STORAGE_DRIVER || 'local';
  if (driver === 'local') {
    // File already on disk (multer). Return a local path reference.
    return { provider: 'local', path: filePath, filename, folder };
  }
  // Placeholder for cloud providers: return metadata so callers can switch drivers without refactor.
  return { provider: driver, path: filePath, filename, folder, note: 'Configure provider SDK/credentials for remote upload.' };
}

export function ensureLocalDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}