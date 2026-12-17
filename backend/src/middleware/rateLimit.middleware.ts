import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const isTest = env.nodeEnv === 'test';

export const generalApiLimiter = rateLimit({
  windowMs: env.security.rateLimitWindowMs,
  max: isTest ? 10000 : env.security.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down and try again shortly.',
    },
  },
});

export const reportSubmissionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isTest ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'REPORT_RATE_LIMITED',
      message: 'Too many fraud report submissions from this connection. Please try again later.',
    },
  },
});
