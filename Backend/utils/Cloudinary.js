import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { logger } from './logger.js';

const hasCloudinaryConfig = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const cleanupLocalFile = async (localFilePath) => {
  if (!localFilePath) return;
  try { await fs.promises.unlink(localFilePath); } catch { /* ignore */ }
};

const localUploadResult = async (localFilePath) => {
  if (!localFilePath) return null;
  // Move temp file into a stable public uploads folder so it can be served in local/dev mode.
  const uploadsDir = path.resolve('./public/uploads');
  await fs.promises.mkdir(uploadsDir, { recursive: true });
  const filename = path.basename(localFilePath);
  const dest = path.join(uploadsDir, filename);
  try {
    if (path.resolve(localFilePath) !== dest) {
      await fs.promises.rename(localFilePath, dest).catch(async () => {
        await fs.promises.copyFile(localFilePath, dest);
        await cleanupLocalFile(localFilePath);
      });
    }
  } catch {
    // If move fails, fall back to original path
  }
  const base = (process.env.BACKEND_PUBLIC_URL || '').replace(/\/$/, '');
  const url = base ? `${base}/public/uploads/${filename}` : `/public/uploads/${filename}`;
  return { secure_url: url, provider: 'local', path: dest };
};

async function uploadToCloudinary(localFilePath, options = {}) {
  if (!localFilePath) return null;
  const driver = (process.env.STORAGE_DRIVER || (hasCloudinaryConfig() ? 'cloudinary' : 'local')).toLowerCase();

  if (driver === 'local') {
    // Keep local file for local/dev serving. Return URL-shaped response.
    return await localUploadResult(localFilePath);
  }

  if (!hasCloudinaryConfig()) {
    logger.warn('cloudinary.missing_config_fallback_local');
    return await localUploadResult(localFilePath);
  }

  try {
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder: process.env.CLOUDINARY_FOLDER || 'eduhub',
      ...options,
    });
    await cleanupLocalFile(localFilePath);
    return result;
  } catch (error) {
    logger.error('cloudinary.upload_failed', { message: error?.message });
    // Do not leave temp files behind
    await cleanupLocalFile(localFilePath);
    throw error;
  }
}

export const uploadOnCloudinary = async (localFilePath, options = {}) => {
  return uploadToCloudinary(localFilePath, { resource_type: 'image', ...options });
};

export const uploadDocumentOnCloudinary = async (localFilePath, options = {}) => {
  return uploadToCloudinary(localFilePath, { resource_type: 'auto', ...options });
};

export const deleteFromCloudinary = async (publicId, options = {}) => {
  if (!publicId || !hasCloudinaryConfig()) return null;
  return cloudinary.uploader.destroy(publicId, options);
};