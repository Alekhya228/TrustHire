import admin from 'firebase-admin';
import jwt from 'jsonwebtoken';
import { env, isFirebaseAdminConfigured } from './env';

let firebaseInitialized = false;

if (isFirebaseAdminConfigured && !admin.apps.length) {
  if (env.firebase.emulatorHost) {
    admin.initializeApp({ projectId: env.firebase.projectId || 'trusthire-emulator' });
  } else {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebase.projectId,
        clientEmail: env.firebase.clientEmail,
        privateKey: env.firebase.privateKey,
      }),
    });
  }
  firebaseInitialized = true;
}

export interface VerifiedIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  provider: 'firebase' | 'local-dev-boundary';
}

/**
 * Verifies an ID token via Firebase Admin SDK.
 * In non-production environments with ENABLE_LOCAL_AUTH_MODE=true and no Firebase credentials,
 * verifies signed local-dev tokens clearly tagged as 'local-dev-boundary'.
 */
export async function verifyIdentityToken(token: string): Promise<VerifiedIdentity> {
  if (firebaseInitialized) {
    const decoded = await admin.auth().verifyIdToken(token, true);
    if (!decoded.email) {
      throw new Error('Firebase token is missing an email claim.');
    }
    return {
      uid: decoded.uid,
      email: decoded.email.toLowerCase(),
      emailVerified: Boolean(decoded.email_verified),
      name: decoded.name,
      provider: 'firebase',
    };
  }

  if (env.localAuth.enabled) {
    const payload = jwt.verify(token, env.localAuth.jwtSecret, {
      issuer: 'trusthire-local-dev-boundary',
    }) as jwt.JwtPayload;

    if (!payload.sub || typeof payload.email !== 'string') {
      throw new Error('Invalid local development token payload.');
    }

    return {
      uid: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: Boolean(payload.emailVerified ?? true),
      name: typeof payload.name === 'string' ? payload.name : undefined,
      provider: 'local-dev-boundary',
    };
  }

  throw new Error(
    'Firebase Admin SDK is not configured. Provide FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.'
  );
}

export function issueLocalDevToken(params: {
  uid: string;
  email: string;
  name?: string;
  emailVerified?: boolean;
}): string {
  if (!env.localAuth.enabled) {
    throw new Error('Local dev token issuance is disabled.');
  }
  return jwt.sign(
    {
      email: params.email.toLowerCase(),
      name: params.name,
      emailVerified: params.emailVerified ?? true,
    },
    env.localAuth.jwtSecret,
    {
      subject: params.uid,
      issuer: 'trusthire-local-dev-boundary',
      expiresIn: '24h',
    }
  );
}
