import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './src/server/app.ts';

async function startServer() {
  const app = createApiApp();
  const port = Number(process.env.PORT) || 3000;
  if (process.env.NODE_ENV !== 'production' && !process.argv.includes('--production')) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const dist = path.resolve(process.cwd(), 'dist');
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get('*', (_req, res) => { res.sendFile(path.join(dist, 'index.html')); });
  }
  app.listen(port, process.env.HOST || '0.0.0.0', () => {
    console.log(`OutLawZ Automation listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Unable to start OutLawZ Automation:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
