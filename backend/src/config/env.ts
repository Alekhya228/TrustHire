import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function normalizeOrigin(val: string): string {
  const trimmed = val.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!trimmed.includes('.') && !trimmed.startsWith('localhost')) {
    return `https://${trimmed}.onrender.com`;
  }
  return `https://${trimmed}`;
}

const firebaseConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID || '',
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  emulatorHost: process.env.FIREBASE_AUTH_EMULATOR_HOST || '',
};

export const isFirebaseAdminConfigured = Boolean(
  (firebaseConfig.projectId && firebaseConfig.clientEmail && firebaseConfig.privateKey) ||
    firebaseConfig.emulatorHost
);

const boundaryRequested =
  process.env.ENABLE_EVALUATION_AUTH_BOUNDARY === 'false'
    ? false
    : !isProduction
    ? process.env.ENABLE_LOCAL_AUTH_MODE !== 'false'
    : true;

// Derive a stable fallback secret only when explicit boundary mode is active without Firebase
const boundarySecret =
  process.env.LOCAL_AUTH_JWT_SECRET ||
  crypto
    .createHash('sha256')
    .update(process.env.DATABASE_URL || 'trusthire-dev-boundary')
    .digest('hex');

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 4000),
  frontendUrl: normalizeOrigin(process.env.FRONTEND_URL || 'http://localhost:3000'),
  corsOrigins: (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL || '',
  firebase: firebaseConfig,
  localAuth: {
    // Automatically disabled whenever Firebase Admin SDK is configured
    enabled: !isFirebaseAdminConfigured && boundaryRequested,
    jwtSecret: boundarySecret,
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    evidenceFolder: process.env.CLOUDINARY_EVIDENCE_FOLDER || 'trusthire/evidence',
  },
  security: {
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 500),
    uploadMaxFileSizeBytes: Number(process.env.UPLOAD_MAX_FILE_SIZE_MB || 5) * 1024 * 1024,
    evidenceSigningSecret: process.env.EVIDENCE_SIGNING_SECRET || 'dev-evidence-signing-secret',
  },
};

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);
