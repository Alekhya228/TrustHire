'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { apiRequest, registerTokenGetter } from '@/lib/api';
import {
  getFirebaseAuth,
  googleProvider,
  isFirebaseClientConfigured,
  isLocalDevAuthEnabled,
} from '@/lib/firebase';
import type { AuthUser } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  unreadNotifications: number;
  authProviderMode: 'firebase' | 'evaluation-boundary' | 'unconfigured' | 'unreachable';
  authStatusError: string | null;
  refreshAuthStatus: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<AuthUser>;
  signupWithEmail: (params: {
    email: string;
    password: string;
    fullName: string;
    accountType: 'JOB_SEEKER' | 'RECRUITER';
    location?: string;
    universityOrOrg?: string;
  }) => Promise<AuthUser>;
  loginWithGoogle: (accountType?: 'JOB_SEEKER' | 'RECRUITER') => Promise<AuthUser>;
  requestPasswordReset: (email: string) => Promise<void>;
  loginLocalDevBoundary: (params: {
    email: string;
    fullName?: string;
    accountType?: 'JOB_SEEKER' | 'RECRUITER';
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [localDevToken, setLocalDevToken] = useState<string | null>(null);
  const [authStatusError, setAuthStatusError] = useState<string | null>(null);
  const [authProviderMode, setAuthProviderMode] = useState<
    'firebase' | 'evaluation-boundary' | 'unconfigured' | 'unreachable'
  >(
    isFirebaseClientConfigured
      ? 'firebase'
      : isLocalDevAuthEnabled
      ? 'evaluation-boundary'
      : 'unconfigured'
  );

  const getToken = useCallback(async (): Promise<string | null> => {
    const auth = getFirebaseAuth();
    if (auth?.currentUser) {
      return auth.currentUser.getIdToken();
    }
    if (localDevToken) {
      return localDevToken;
    }
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('trusthire_dev_token');
    }
    return null;
  }, [localDevToken]);

  useEffect(() => {
    registerTokenGetter(getToken);
  }, [getToken]);

  const refreshNotifications = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) {
        setUnreadNotifications(0);
        return;
      }
      const res = await apiRequest<{ unreadCount: number }>('/users/notifications?unreadOnly=true', {
        tokenOverride: token,
      });
      setUnreadNotifications(res.data.unreadCount);
    } catch {
      // Ignore notification fetch failures when signed out
    }
  }, [getToken]);

  const refreshUser = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) {
        setUser(null);
        setUnreadNotifications(0);
        return;
      }
      const res = await apiRequest<AuthUser>('/auth/me', { tokenOverride: token });
      setUser(res.data);
      await refreshNotifications();
    } catch {
      setUser(null);
    }
  }, [getToken, refreshNotifications]);

  const refreshAuthStatus = useCallback(async () => {
    setAuthStatusError(null);
    try {
      const statusRes = await apiRequest<{
        firebaseAdminConfigured: boolean;
        localDevBoundaryEnabled: boolean;
        authMode: 'firebase' | 'evaluation-boundary' | 'unconfigured';
      }>('/auth/status');

      const mode = statusRes.data.localDevBoundaryEnabled
        ? 'evaluation-boundary'
        : statusRes.data.firebaseAdminConfigured
        ? 'firebase'
        : 'unconfigured';
      setAuthProviderMode(mode);

      const saved =
        typeof window !== 'undefined' ? sessionStorage.getItem('trusthire_dev_token') : null;
      if (saved && mode === 'evaluation-boundary') {
        setLocalDevToken(saved);
        const meRes = await apiRequest<AuthUser>('/auth/me', { tokenOverride: saved });
        setUser(meRes.data);
        await refreshNotifications();
      }
    } catch (err) {
      setAuthProviderMode('unreachable');
      setAuthStatusError(err instanceof Error ? err.message : 'Unable to reach TrustHire API.');
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('trusthire_dev_token');
      }
      setUser(null);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        try {
          const token = await fbUser.getIdToken();
          const res = await apiRequest<AuthUser>('/auth/me', { tokenOverride: token });
          setUser(res.data);
          await refreshNotifications();
        } catch {
          setUser(null);
        } finally {
          setLoading(false);
        }
      });
      return () => unsub();
    }

    let active = true;
    const initBoundary = async () => {
      try {
        await refreshAuthStatus();
      } finally {
        if (active) setLoading(false);
      }
    };

    initBoundary();
    return () => {
      active = false;
    };
  }, [refreshAuthStatus, refreshNotifications]);

  const loginWithEmail = async (email: string, password: string): Promise<AuthUser> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Web SDK is not configured. Use Local Dev Boundary login or add NEXT_PUBLIC_FIREBASE_* env variables.');
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    const res = await apiRequest<AuthUser>('/auth/me', { tokenOverride: token });
    setUser(res.data);
    await refreshNotifications();
    return res.data;
  };

  const signupWithEmail = async (params: {
    email: string;
    password: string;
    fullName: string;
    accountType: 'JOB_SEEKER' | 'RECRUITER';
    location?: string;
    universityOrOrg?: string;
  }): Promise<AuthUser> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Web SDK is not configured.');
    }
    const cred = await createUserWithEmailAndPassword(auth, params.email, params.password);
    await updateProfile(cred.user, { displayName: params.fullName });
    await sendEmailVerification(cred.user).catch(() => undefined);
    const token = await cred.user.getIdToken();
    const res = await apiRequest<AuthUser>('/auth/sync', {
      method: 'POST',
      tokenOverride: token,
      body: JSON.stringify({
        fullName: params.fullName,
        accountType: params.accountType,
        location: params.location,
        universityOrOrg: params.universityOrOrg,
      }),
    });
    setUser(res.data);
    await refreshNotifications();
    return res.data;
  };

  const loginWithGoogle = async (accountType: 'JOB_SEEKER' | 'RECRUITER' = 'JOB_SEEKER') => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Web SDK is not configured for Google OAuth.');
    }
    const cred = await signInWithPopup(auth, googleProvider);
    const token = await cred.user.getIdToken();
    const res = await apiRequest<AuthUser>('/auth/sync', {
      method: 'POST',
      tokenOverride: token,
      body: JSON.stringify({
        fullName: cred.user.displayName || cred.user.email?.split('@')[0] || 'TrustHire User',
        accountType,
      }),
    });
    setUser(res.data);
    await refreshNotifications();
    return res.data;
  };

  const requestPasswordReset = async (email: string) => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Password reset requires Firebase Authentication configuration.');
    }
    await sendPasswordResetEmail(auth, email);
  };

  const loginLocalDevBoundary = async (params: {
    email: string;
    fullName?: string;
    accountType?: 'JOB_SEEKER' | 'RECRUITER';
  }): Promise<AuthUser> => {
    const tokenRes = await apiRequest<{
      token: string;
      existingAccount: boolean;
      email: string;
    }>('/auth/dev-token', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    const token = tokenRes.data.token;
    setLocalDevToken(token);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('trusthire_dev_token', token);
    }

    if (!tokenRes.data.existingAccount) {
      const synced = await apiRequest<AuthUser>('/auth/sync', {
        method: 'POST',
        tokenOverride: token,
        body: JSON.stringify({
          fullName: params.fullName || params.email.split('@')[0],
          accountType: params.accountType || 'JOB_SEEKER',
        }),
      });
      setUser(synced.data);
      await refreshNotifications();
      return synced.data;
    }

    const me = await apiRequest<AuthUser>('/auth/me', { tokenOverride: token });
    setUser(me.data);
    await refreshNotifications();
    return me.data;
  };

  const logout = async () => {
    const auth = getFirebaseAuth();
    if (auth) {
      await signOut(auth);
    }
    setLocalDevToken(null);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('trusthire_dev_token');
    }
    setUser(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        authProviderMode,
        authStatusError,
        refreshAuthStatus,
        refreshUser,
        refreshNotifications,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        requestPasswordReset,
        loginLocalDevBoundary,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
