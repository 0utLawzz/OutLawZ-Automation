import dns from 'node:dns/promises';
import https from 'node:https';
import tls from 'node:tls';
import net from 'node:net';
import type { Request, Response } from 'express';

function isPublicIPv4(ip: string) {
  if (!net.isIPv4(ip)) return false;
  const [a,b,c] = ip.split('.').map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113));
}

export async function testExternalIntegration(req: Request, res: Response) {
  const endpointUrl = typeof req.body?.endpointUrl === 'string' ? req.body.endpointUrl.trim() : '';
  const authHeaderType = typeof req.body?.authHeaderType === 'string' ? req.body.authHeaderType : 'none';
  const envKeyName = typeof req.body?.envKeyName === 'string' ? req.body.envKeyName.trim() : '';
  let parsed: URL;
  try { parsed = new URL(endpointUrl); }
  catch { res.status(400).json({ error: 'Invalid endpoint URL.' }); return; }

  const allowed = new Set((process.env.INTEGRATION_TEST_HOSTS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || net.isIP(host) || !allowed.has(host)) {
    res.status(403).json({ error: 'Only HTTPS endpoints on configured integration hosts are allowed.' }); return;
  }
  const headers: Record<string, string> = { 'User-Agent': 'OutLawZ-Automation-Integration-Runner', Accept: 'application/json', Host: host };
  if (authHeaderType !== 'none') {
    let credentials: Record<string, string> = {};
    try { credentials = JSON.parse(process.env.INTEGRATION_TEST_CREDENTIALS || '{}'); } catch {}
    if (!['bearer_env', 'api_key_env'].includes(authHeaderType) ||
        !/^INTEGRATION_TEST_SECRET_[A-Z0-9_]+$/.test(envKeyName) || credentials?.[host] !== envKeyName) {
      res.status(403).json({ error: 'Credential is not approved for this destination.' }); return;
    }
    const value = process.env[envKeyName]?.trim();
    if (!value) { res.status(400).json({ error: 'Integration credential is not configured.' }); return; }
    if (authHeaderType === 'bearer_env') headers.Authorization = 'Bearer ' + value;
    else headers['X-API-Key'] = value;
  }
  const started = Date.now();
  try {
    const addresses = await dns.lookup(host, { all: true, family: 4 });
    if (!addresses.length || addresses.some(entry => !isPublicIPv4(entry.address))) {
      res.status(403).json({ error: 'Private or reserved destination blocked.' }); return;
    }
    // Pin the vetted address; preserve TLS hostname validation and do not follow redirects.
    const result = await new Promise<{ statusCode: number; preview: string }>((resolve, reject) => {
      const request = https.request({
        hostname: addresses[0].address, servername: host, port: 443,
        path: parsed.pathname + parsed.search, method: 'GET', headers,
        checkServerIdentity: (_name, certificate) => tls.checkServerIdentity(host, certificate),
      }, response => {
        const chunks: Buffer[] = [];
        let size = 0;
        response.on('data', (chunk: Buffer) => {
          if (size >= 400) return;
          const part = chunk.subarray(0, 400 - size);
          chunks.push(part); size += part.length;
          if (size >= 400) {
            resolve({ statusCode: response.statusCode || 0, preview: Buffer.concat(chunks).toString('utf8') });
            response.destroy();
          }
        });
        response.on('end', () => resolve({ statusCode: response.statusCode || 0, preview: Buffer.concat(chunks).toString('utf8') }));
        response.on('error', reject);
      });
      request.setTimeout(8000, () => request.destroy(new Error('Integration request timed out.')));
      request.on('error', reject);
      request.end();
    });
    // Never expose a remote echo of an environment secret.
    const secret = authHeaderType === 'none' ? '' : process.env[envKeyName]?.trim() || '';
    const preview = secret ? result.preview.split(secret).join('[redacted]') : result.preview;
    res.json({ ok: result.statusCode >= 200 && result.statusCode < 300, statusCode: result.statusCode,
      latencyMs: Date.now() - started, preview, checkedAt: new Date().toISOString() });
  } catch {
    res.status(502).json({ ok: false, statusCode: 0, latencyMs: Date.now() - started,
      error: 'External request failed.', checkedAt: new Date().toISOString() });
  }
}
