import { createApp } from './app';
import { env, isCloudinaryConfigured, isFirebaseAdminConfigured } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  console.log(`[TrustHire API] Server listening on http://localhost:${env.port}`);
  console.log(`[TrustHire API] Swagger Docs: http://localhost:${env.port}/api/docs`);
  console.log(
    `[TrustHire API] Auth mode: ${
      isFirebaseAdminConfigured
        ? 'Firebase Admin SDK'
        : env.localAuth.enabled
        ? 'Local Dev Boundary (non-production)'
        : 'UNCONFIGURED'
    }`
  );
  console.log(
    `[TrustHire API] Evidence storage: ${
      isCloudinaryConfigured ? 'Cloudinary Private Authenticated' : 'Local Private Disk Boundary'
    }`
  );
});
