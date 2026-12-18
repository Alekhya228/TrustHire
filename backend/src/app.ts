import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { generalApiLimiter } from './middleware/rateLimit.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { publicRouter } from './routes/public.routes';
import { authRouter } from './routes/auth.routes';
import { usersRouter } from './routes/users.routes';
import { companiesRouter } from './routes/companies.routes';
import { recruitersRouter } from './routes/recruiters.routes';
import { opportunitiesRouter } from './routes/opportunities.routes';
import { reportsRouter } from './routes/reports.routes';
import { adminRouter } from './routes/admin.routes';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        // Match Render service slugs if Render appended a suffix (e.g. https://trusthire-web-abcd.onrender.com)
        const matchesRenderPrefix = env.corsOrigins.some((allowed) => {
          if (!allowed.endsWith('.onrender.com')) return false;
          const prefix = allowed.replace(/\.onrender\.com$/, '');
          return origin.startsWith(prefix) && origin.endsWith('.onrender.com');
        });
        if (matchesRenderPrefix) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use('/api', generalApiLimiter);

  // Swagger OpenAPI docs
  app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // API module routes
  app.use('/api', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/companies', companiesRouter);
  app.use('/api/recruiters', recruitersRouter);
  app.use('/api/opportunities', opportunitiesRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
