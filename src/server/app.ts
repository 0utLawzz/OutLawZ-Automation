import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAdmin, type AuthenticatedRequest } from './auth.ts';
import {
  fetchGithubRepos,
  getGithubStatus,
  handleGithubWebhook,
  restoreEnvGithubToken,
  revokeGithubToken,
  setGithubToken,
} from './github.ts';
import { testExternalIntegration } from './integrations.ts';
import { getNotificationStatus, handleInquiryNotification } from './notifications.ts';
import {
  deleteUploadedFile,
  handleUploadResult,
  inquiryUploadMiddleware,
  mediaUploadMiddleware,
  servePublicMedia,
  downloadInquiryAttachment,
} from './uploads.ts';

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  // Hosted Vercel requests come through its proxy; direct local requests do not.
  if (process.env.VERCEL === '1') app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb', verify: (req, _res, buf) => {
    if (req.url?.split('?')[0] === '/api/github/webhook') {
      (req as Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
    }
  } }));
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

  // Public media and private client documents have separate access rules.
  app.get('/uploads/:filename', servePublicMedia);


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

  app.use('/api/admin', (_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });

  app.get('/api/admin/inquiries/file/:filename', adminApiLimiter, requireAdmin, downloadInquiryAttachment);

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

  // GitHub webhook receiver (disabled unless a signature secret is configured)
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

  // API errors must remain JSON, never fall through to the frontend.
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'API route not found.' }); });
  return app;
}
