import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = process.env.PGLITE_DATA_DIR || path.resolve(__dirname, '../../.trusthire-dev-pg');
const port = Number(process.env.PG_LOCAL_PORT || 5432);
const host = process.env.PG_LOCAL_HOST || '127.0.0.1';

async function main() {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    port,
    host,
  });

  // Prevent abrupt client disconnects (ECONNRESET) from terminating the local dev server
  server.addEventListener('error', (event) => {
    console.warn('[TrustHire Local PostgreSQL] Socket notice:', event);
  });
  process.on('uncaughtException', (err: NodeJS.ErrnoException) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') {
      return;
    }
    console.error('[TrustHire Local PostgreSQL] Uncaught error:', err);
  });

  await server.start();
  console.log(`[TrustHire Local PostgreSQL] Listening on ${host}:${port} (data: ${dataDir})`);

  const shutdown = async () => {
    console.log('\n[TrustHire Local PostgreSQL] Shutting down...');
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[TrustHire Local PostgreSQL] Failed to start:', err);
  process.exit(1);
});
