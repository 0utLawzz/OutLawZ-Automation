// Vercel's Vite frontend routes API requests to this single Node function.
// The rewrite supplies a path; all authorization and body validation remain in Express.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../src/server/app.ts';

const app = createApiApp();
export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', 'http://localhost');
  const route = url.searchParams.get('__outlawz_route');
  if (route !== null) {
    // Only these path families are exposed by this adapter.
    if (!/^\/(?:api(?:\/[^?#]*)?|uploads\/[^/?#]+|robots\.txt|sitemap\.xml)$/.test(route)) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Route not found.' }));
      return;
    }
    url.searchParams.delete('__outlawz_route');
    req.url = route + (url.searchParams.size ? '?' + url.searchParams.toString() : '');
  }
  app(req, res);
}
