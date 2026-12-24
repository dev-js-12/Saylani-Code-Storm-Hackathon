import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { Readable } from 'stream';
import { env } from '../config/env';
import { cloudinary, configureCloudinary } from '../config/cloudinary';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';

export interface UploadedImage {
  url: string;
  publicId: string;
}

configureCloudinary();

export function isCloudinaryReady(): boolean {
  return env.isCloudinaryConfigured;
}

async function saveLocalFallback(buffer: Buffer, folderSuffix: string): Promise<UploadedImage> {
  const uploadsDir = path.resolve(process.cwd(), 'uploads', folderSuffix);
  await mkdir(uploadsDir, { recursive: true });
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  await writeFile(path.join(uploadsDir, filename), buffer);
  return {
    url: `http://localhost:${env.PORT}/uploads/${folderSuffix}/${filename}`,
    publicId: `local/${folderSuffix}/${filename}`,
  };
}

export async function uploadImageBuffer(
  buffer: Buffer,
  folderSuffix = 'reports'
): Promise<UploadedImage> {
  if (!buffer?.length) {
    throw new ApiError(400, 'The uploaded image file is empty');
  }

  if (!env.isCloudinaryConfigured) {
    if (env.NODE_ENV === 'development') {
      logger.warn('Cloudinary is not configured; storing image locally for development');
      return saveLocalFallback(buffer, folderSuffix);
    }
    throw new ApiError(
      503,
      'Image storage is not configured. Set Cloudinary environment variables to enable uploads.'
    );
  }

  try {
    return await new Promise<UploadedImage>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.CLOUDINARY_FOLDER}/${folderSuffix}`,
          resource_type: 'image',
          overwrite: false,
        },
        (error, result) => {
          if (error || !result) {
            reject(error || new Error('Cloudinary returned an empty upload result'));
            return;
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        }
      );

      Readable.from(buffer).pipe(uploadStream);
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown storage error';
    logger.warn('Cloudinary upload failed', detail);
    if (env.NODE_ENV === 'development') {
      logger.warn('Falling back to local image storage for development');
      return saveLocalFallback(buffer, folderSuffix);
    }
    throw new ApiError(502, `Failed to upload image to storage: ${detail}`);
  }
}

export async function deleteImage(publicId?: string): Promise<void> {
  if (!publicId || publicId.startsWith('local/') || !env.isCloudinaryConfigured) {
    return;
  }
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // Non-fatal cleanup
  }
}
