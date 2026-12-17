import { NextFunction, Request, Response } from 'express';
import { prisma, UserRole, AccountStatus } from '@trusthire/database';
import { verifyIdentityToken } from '../config/firebase';
import { Errors } from '../utils/errors';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    firebaseUid: string;
    email: string;
    fullName: string;
    role: UserRole;
    emailVerified: boolean;
    provider: 'firebase' | 'local-dev-boundary';
  };
  verifiedToken?: {
    uid: string;
    email: string;
    emailVerified: boolean;
    name?: string;
    provider: 'firebase' | 'local-dev-boundary';
  };
}

/**
 * Verifies the Bearer ID token without requiring an existing PostgreSQL user row yet.
 * Used during initial `/api/auth/sync` onboarding.
 */
export async function verifyTokenOnly(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next(Errors.unauthorized('Missing Bearer authorization token'));
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(Errors.unauthorized('Empty Bearer token'));
    }
    req.verifiedToken = await verifyIdentityToken(token);
    return next();
  } catch (err) {
    return next(
      Errors.unauthorized(err instanceof Error ? err.message : 'Invalid or expired auth token')
    );
  }
}

/**
 * Verifies the Firebase ID token AND loads the authoritative PostgreSQL user & role.
 */
export async function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next(Errors.unauthorized('Missing Bearer authorization token'));
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(Errors.unauthorized('Empty Bearer token'));
    }

    const verified = await verifyIdentityToken(token);
    const user = await prisma.user.findUnique({
      where: { firebaseUid: verified.uid },
    });

    if (!user || user.deletedAt) {
      return next(Errors.unauthorized('User account is not provisioned. Complete sign-up sync first.'));
    }

    if (user.accountStatus !== AccountStatus.ACTIVE) {
      return next(Errors.forbidden(`Account is ${user.accountStatus.toLowerCase()}.`));
    }

    req.auth = {
      userId: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      emailVerified: user.emailVerified || verified.emailVerified,
      provider: verified.provider,
    };
    return next();
  } catch (err) {
    return next(
      Errors.unauthorized(err instanceof Error ? err.message : 'Invalid or expired auth token')
    );
  }
}

/**
 * Optional auth middleware for public endpoints that personalize responses if signed in.
 */
export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }
  try {
    const token = authHeader.slice(7).trim();
    const verified = await verifyIdentityToken(token);
    const user = await prisma.user.findUnique({ where: { firebaseUid: verified.uid } });
    if (user && !user.deletedAt && user.accountStatus === AccountStatus.ACTIVE) {
      req.auth = {
        userId: user.id,
        firebaseUid: user.firebaseUid,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        emailVerified: user.emailVerified || verified.emailVerified,
        provider: verified.provider,
      };
    }
  } catch {
    // Public endpoint proceeds unauthenticated when optional token is invalid
  }
  return next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(Errors.unauthorized('Authentication required'));
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        Errors.forbidden(`Access denied. Required role: ${allowedRoles.join(' or ')}.`)
      );
    }
    return next();
  };
}
