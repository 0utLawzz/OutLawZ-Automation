import net from 'net';
import type { Request, Response } from 'express';

const BLOCKED_ENV_KEYS = new Set([
  'SQL_HOST',
  'SQL_USER',
  'SQL_PASSWORD',
  'SQL_ADMIN_USER',
  'SQL_ADMIN_PASSWORD',
  'SQL_DB_NAME',
  'SMTP_PASS',
  'GITHUB_WEBHOOK_SECRET',
  'PATH',
  'HOME',
]);

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  if (net.isIPv4(lower)) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 0) return true;
  }

  if (net.isIPv6(lower)) {
    if (lower === '::1' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
  }

  return false;
}

export async function testExternalIntegration(req: Request, res: Response) {
  const endpointUrl = typeof req.body?.endpointUrl === 'string' ? req.body.endpointUrl.trim() : '';
  const authHeaderType = typeof req.body?.authHeaderType === 'string' ? req.body.authHeaderType : 'none';
  const envKeyName = typeof req.body?.envKeyName === 'string' ? req.body.envKeyName.trim() : '';

  let parsed: URL;
  try {
    parsed = new URL(endpointUrl);
  } catch {
    res.status(400).json({ error: 'Invalid endpoint URL.' });
    return;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    res.status(400).json({ error: 'Only http and https URLs are supported.' });
    return;
  }

  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    res.status(403).json({ error: 'Private, loopback, and link-local hosts are blocked for security.' });
    return;
  }

  const headers: Record<string, string> = {
    'User-Agent': 'OutLawZ-Automation-Integration-Runner',
    Accept: 'application/json',
  };

  if (authHeaderType !== 'none') {
    if (!/^[A-Z0-9_]{3,80}$/.test(envKeyName) || BLOCKED_ENV_KEYS.has(envKeyName)) {
      res.status(400).json({ error: 'Invalid or restricted environment variable name.' });
      return;
    }
    const secretVal = process.env[envKeyName]?.trim();
    if (!secretVal) {
      res.status(400).json({
        error: `Environment secret ${envKeyName} is not configured on the server.`,
      });
      return;
    }
    if (authHeaderType === 'bearer_env') {
      headers.Authorization = `Bearer ${secretVal}`;
    } else if (authHeaderType === 'api_key_env') {
      headers['X-API-Key'] = secretVal;
    }
  }

  const started = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(parsed.toString(), {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const preview = (await response.text()).slice(0, 400);
    res.json({
      ok: response.ok,
      statusCode: response.status,
      latencyMs: Date.now() - started,
      preview,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    res.status(502).json({
      ok: false,
      statusCode: 0,
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message : 'External request failed',
      checkedAt: new Date().toISOString(),
    });
  }
}
