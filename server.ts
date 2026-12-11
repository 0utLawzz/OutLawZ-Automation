import path from 'path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';
import { requireAdmin, type AuthenticatedRequest } from './src/server/auth.ts';
import {
  fetchGithubRepos,
  getGithubStatus,
  handleGithubWebhook,
  restoreEnvGithubToken,
  revokeGithubToken,
  setGithubToken,
} from './src/server/github.ts';
import { testExternalIntegration } from './src/server/integrations.ts';
import { getNotificationStatus, handleInquiryNotification } from './src/server/notifications.ts';
import {
  deleteUploadedFile,
  handleUploadResult,
  inquiryUploadMiddleware,
  mediaUploadMiddleware,
  UPLOAD_ROOT,
} from './src/server/uploads.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  const publicApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' },
  });

  const adminApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 240,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Admin API rate limit reached.' },
  });

  // Serve uploaded media and inquiry attachments securely
  app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '7d' }));

  // SEO endpoints
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl =
      process.env.APP_URL?.replace(/\/$/, '') || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n'),
    );
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl =
      process.env.APP_URL?.replace(/\/$/, '') || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const paths = ['/', '/about', '/services', '/portfolio', '/process', '/contact'];
    const urls = paths
      .map(
        (route) =>
          `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${route === '/' ? '1.0' : '0.8'}</priority>\n  </url>`,
      )
      .join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // Public health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'outlawz-automation-platform' });
  });

  // Public inquiry upload & SMTP alert dispatcher
  app.post('/api/uploads/inquiry', publicApiLimiter, (req: Request, res: Response, next: NextFunction) => {
    inquiryUploadMiddleware(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
        return;
      }
      next();
    });
  }, handleUploadResult);

  app.post('/api/inquiries/notify', publicApiLimiter, handleInquiryNotification);

  // GitHub webhook receiver (HMAC-SHA256 verified when GITHUB_WEBHOOK_SECRET is configured)
  app.post('/api/github/webhook', publicApiLimiter, handleGithubWebhook);

  // Protected Admin Endpoints (Firebase ID token + verified admin email required)
  app.get('/api/admin/me', adminApiLimiter, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      uid: req.user?.uid,
      email: req.user?.email,
      name: req.user?.name || 'Administrator',
      role: 'admin',
    });
  });

  app.get('/api/admin/github/status', adminApiLimiter, requireAdmin, getGithubStatus);
  app.get('/api/admin/github/repos', adminApiLimiter, requireAdmin, fetchGithubRepos);
  app.post('/api/admin/github/token', adminApiLimiter, requireAdmin, setGithubToken);
  app.delete('/api/admin/github/token', adminApiLimiter, requireAdmin, revokeGithubToken);
  app.post('/api/admin/github/token/restore', adminApiLimiter, requireAdmin, restoreEnvGithubToken);

  app.post('/api/admin/integrations/test', adminApiLimiter, requireAdmin, testExternalIntegration);
  app.get('/api/admin/notifications/status', adminApiLimiter, requireAdmin, getNotificationStatus);

  app.post(
    '/api/admin/media/upload',
    adminApiLimiter,
    requireAdmin,
    (req: Request, res: Response, next: NextFunction) => {
      mediaUploadMiddleware(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
          return;
        }
        next();
      });
    },
    handleUploadResult,
  );

  app.delete('/api/admin/media/file/:filename', adminApiLimiter, requireAdmin, deleteUploadedFile);

  // Vite dev middleware or static dist SPA serving
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OutLawZ Automation server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start OutLawZ Automation server:', error);
  process.exit(1);
});
