import { v2 as cloudinary } from 'cloudinary';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env, isCloudinaryConfigured } from './env';

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

const PRIVATE_UPLOAD_ROOT = path.resolve(__dirname, '../../private-uploads');

export interface StoredFileResult {
  storageProvider: 'CLOUDINARY' | 'LOCAL_PRIVATE';
  storageKey: string;
  secureUrl: string | null;
  sha256Hash: string;
}

export async function storePrivateEvidenceFile(params: {
  buffer: Buffer;
  originalFileName: string;
  mimeType: string;
  folderSuffix: string;
}): Promise<StoredFileResult> {
  const sha256Hash = crypto.createHash('sha256').update(params.buffer).digest('hex');

  if (isCloudinaryConfigured) {
    const publicId = `${env.cloudinary.evidenceFolder}/${params.folderSuffix}/${Date.now()}-${crypto
      .randomBytes(6)
      .toString('hex')}`;

    const uploaded = await new Promise<{ public_id: string; secure_url: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            public_id: publicId,
            resource_type: params.mimeType === 'application/pdf' ? 'raw' : 'image',
            type: 'authenticated',
            access_mode: 'authenticated',
          },
          (error, result) => {
            if (error || !result) {
              reject(error || new Error('Cloudinary upload failed'));
              return;
            }
            resolve({ public_id: result.public_id, secure_url: result.secure_url });
          }
        );
        stream.end(params.buffer);
      }
    );

    return {
      storageProvider: 'CLOUDINARY',
      storageKey: uploaded.public_id,
      secureUrl: null, // Never expose permanent public URL; generate short-lived signed access on demand
      sha256Hash,
    };
  }

  // Local private storage boundary (never inside public/)
  const safeExt = path.extname(params.originalFileName).replace(/[^a-zA-Z0-9.]/g, '') || '.bin';
  const relKey = path.join(
    params.folderSuffix,
    `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`
  );
  const absPath = path.join(PRIVATE_UPLOAD_ROOT, relKey);
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, params.buffer);

  return {
    storageProvider: 'LOCAL_PRIVATE',
    storageKey: relKey.replace(/\\/g, '/'),
    secureUrl: null,
    sha256Hash,
  };
}

export async function readLocalPrivateFile(storageKey: string): Promise<Buffer> {
  const normalized = path.normalize(storageKey).replace(/^(\.\.[/\\])+/, '');
  const absPath = path.resolve(PRIVATE_UPLOAD_ROOT, normalized);
  if (!absPath.startsWith(PRIVATE_UPLOAD_ROOT)) {
    throw new Error('Invalid storage key path');
  }
  return fs.readFile(absPath);
}

export function getCloudinarySignedDownloadUrl(storageKey: string, mimeType: string): string {
  const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';
  const format = mimeType === 'application/pdf' ? 'pdf' : undefined;
  return cloudinary.utils.private_download_url(storageKey, format || '', {
    resource_type: resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
}
