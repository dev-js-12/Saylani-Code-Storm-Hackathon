import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const storage = multer.memoryStorage();

function fileFilter(_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed'));
    return;
  }
  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxImageBytes,
    files: 6,
  },
});

export function requireImage(field = 'image') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);
    if (!file && field) {
      return next(new ApiError(400, 'An image file is required'));
    }
    next();
  };
}

export function handleMulterError(err: unknown, _req: Request, _res: Response, next: NextFunction) {
  next(err);
}
