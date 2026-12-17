import multer from 'multer';
import { env } from '../config/env';
import { Errors } from '../utils/errors';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

export const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.security.uploadMaxFileSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        Errors.badRequest(
          'Unsupported file type. Only PNG, JPEG, WEBP, and PDF evidence files are accepted.'
        )
      );
      return;
    }
    cb(null, true);
  },
});
