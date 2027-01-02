import crypto from 'crypto';
import type { Request, Response } from 'express';

const DEFAULT_GITHUB_USERNAME = '0utLawzz';

// Server-side in-memory runtime override (never persisted to client or local files)
let runtimeGithubToken: string | null = null;
let runtimeTokenRevoked = false;
let lastWebhookEvent: { event: string; repository: string; receivedAt: string } | null = null;
const githubErrorLog: Array<{ timestamp: string; message: string; statusCode?: number }> = [];

function getActiveToken(): { token: string | null; source: 'runtime' | 'env' | 'none' } {
  if (runtimeTokenRevoked) {
    return { token: null, source: 'none' };
  }
  if (runtimeGithubToken) {
    return { token: runtimeGithubToken, source: 'runtime' };
  }
  const envToken = process.env.GITHUB_TOKEN?.trim();
  if (envToken) {
    return { token: envToken, source: 'env' };
  }
  return { token: null, source: 'none' };
}

function maskToken(token: string | null): string {
  if (!token) return '';
  if (token.length <= 8) return '••••••••';
  return `${token.slice(0, 4)}••••${token.slice(-4)}`;
}

function recordError(message: string, statusCode?: number) {
  githubErrorLog.unshift({
    timestamp: new Date().toISOString(),
    message,
    statusCode,
  });
  if (githubErrorLog.length > 25) {
    githubErrorLog.length = 25;
  }
}

async function githubFetch(url: string, token: string | null) {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'OutLawZ-Automation-Platform',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(url, { headers });
}

export interface GitHubRepoSummary {
  id: number;
  name: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string;
  stars: number;
  forks: number;
  updatedAt: string;
  pushedAt: string;
  topics: string[];
  latestCommitMessage: string;
  latestCommitSha: string;
  latestCommitDate: string;
}

export async function getGithubStatus(_req: Request, res: Response) {
  const { token, source } = getActiveToken();
  let rateLimit: { limit: number; remaining: number; resetAt: string } | null = null;
  let connectedUser: string | null = null;

  if (token) {
    try {
      const rateRes = await githubFetch('https://api.github.com/rate_limit', token);
      if (rateRes.ok) {
        const data = (await rateRes.json()) as {
          resources?: { core?: { limit: number; remaining: number; reset: number } };
        };
        const core = data.resources?.core;
        if (core) {
          rateLimit = {
            limit: core.limit,
            remaining: core.remaining,
            resetAt: new Date(core.reset * 1000).toISOString(),
          };
        }
      }
      const userRes = await githubFetch('https://api.github.com/user', token);
      if (userRes.ok) {
        const userJson = (await userRes.json()) as { login?: string };
        connectedUser = userJson.login || null;
      }
    } catch (error) {
      recordError(error instanceof Error ? error.message : 'GitHub status check failed');
    }
  }

  res.json({
    username: DEFAULT_GITHUB_USERNAME,
    configured: Boolean(token),
    runtimeTokenMutable: process.env.VERCEL !== '1',
    source,
    maskedToken: maskToken(token),
    connectedUser,
    rateLimit,
    webhookConfigured: Boolean(process.env.GITHUB_WEBHOOK_SECRET?.trim()),
    lastWebhookEvent,
    recentErrors: githubErrorLog.slice(0, 10),
  });
}

export async function setGithubToken(req: Request, res: Response) {
  if (process.env.VERCEL === '1') {
    res.status(409).json({ error: 'On Vercel, manage GITHUB_TOKEN in encrypted project environment settings.' });
    return;
  }
  const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  if (!rawToken || rawToken.length < 10 || rawToken.length > 300) {
    res.status(400).json({ error: 'Please provide a valid GitHub Personal Access Token.' });
    return;
  }

  try {
    const verifyRes = await githubFetch('https://api.github.com/user', rawToken);
    if (!verifyRes.ok) {
      const errBody = await verifyRes.text();
      recordError(`Token verification failed (${verifyRes.status})`, verifyRes.status);
      res.status(400).json({
        error: `GitHub rejected the token (HTTP ${verifyRes.status}). Check token validity and read-only scopes.`,
        detail: errBody.slice(0, 180),
      });
      return;
    }

    const user = (await verifyRes.json()) as { login?: string };
    runtimeGithubToken = rawToken;
    runtimeTokenRevoked = false;

    res.json({
      configured: true,
      source: 'runtime',
      maskedToken: maskToken(rawToken),
      connectedUser: user.login || DEFAULT_GITHUB_USERNAME,
    });
  } catch (error) {
    recordError(error instanceof Error ? error.message : 'Token verification failed');
    res.status(502).json({ error: 'Unable to reach GitHub API to verify token.' });
  }
}

export async function revokeGithubToken(_req: Request, res: Response) {
  if (process.env.VERCEL === '1') {
    res.status(409).json({ error: 'On Vercel, manage GITHUB_TOKEN in encrypted project environment settings.' });
    return;
  }
  runtimeGithubToken = null;
  runtimeTokenRevoked = true;
  res.json({
    configured: false,
    source: 'none',
    maskedToken: '',
  });
}

export async function restoreEnvGithubToken(_req: Request, res: Response) {
  if (process.env.VERCEL === '1') {
    res.status(409).json({ error: 'On Vercel, manage GITHUB_TOKEN in encrypted project environment settings.' });
    return;
  }
  runtimeGithubToken = null;
  runtimeTokenRevoked = false;
  const { token, source } = getActiveToken();
  res.json({
    configured: Boolean(token),
    source,
    maskedToken: maskToken(token),
  });
}

export async function fetchGithubRepos(req: Request, res: Response) {
  const requestedUser =
    typeof req.query.username === 'string' && /^[a-zA-Z0-9-]+$/.test(req.query.username.trim())
      ? req.query.username.trim()
      : DEFAULT_GITHUB_USERNAME;

  const { token, source } = getActiveToken();

  try {
    const repoRes = await githubFetch(
      `https://api.github.com/users/${encodeURIComponent(requestedUser)}/repos?sort=updated&per_page=30&type=owner`,
      token,
    );

    if (!repoRes.ok) {
      const msg = `GitHub API returned HTTP ${repoRes.status} for user ${requestedUser}.`;
      recordError(msg, repoRes.status);
      res.status(repoRes.status === 404 ? 404 : 502).json({ error: msg });
      return;
    }

    const rawRepos = (await repoRes.json()) as Array<{
      id: number;
      name: string;
      full_name: string;
      description: string | null;
      html_url: string;
      homepage: string | null;
      language: string | null;
      stargazers_count: number;
      forks_count: number;
      updated_at: string;
      pushed_at: string;
      topics?: string[];
      fork: boolean;
    }>;

    // Fetch latest commit for up to 15 non-fork or top repositories in parallel
    const reposToEnrich = rawRepos.slice(0, 15);
    const enriched: GitHubRepoSummary[] = await Promise.all(
      reposToEnrich.map(async (repo) => {
        let latestCommitMessage = '';
        let latestCommitSha = '';
        let latestCommitDate = repo.pushed_at || repo.updated_at || '';

        try {
          const commitRes = await githubFetch(
            `https://api.github.com/repos/${encodeURIComponent(requestedUser)}/${encodeURIComponent(repo.name)}/commits?per_page=1`,
            token,
          );
          if (commitRes.ok) {
            const commits = (await commitRes.json()) as Array<{
              sha: string;
              commit?: { message?: string; author?: { date?: string } };
            }>;
            const latest = commits[0];
            if (latest) {
              latestCommitSha = latest.sha.slice(0, 7);
              latestCommitMessage = (latest.commit?.message || '').split('\n')[0].slice(0, 160);
              latestCommitDate = latest.commit?.author?.date || latestCommitDate;
            }
          }
        } catch {
          // Keep repo summary even if individual commit lookup hits rate limit
        }

        return {
          id: repo.id,
          name: repo.name,
          fullName: repo.full_name,
          description: repo.description || 'Repository hosted on GitHub.',
          htmlUrl: repo.html_url,
          homepage: repo.homepage || '',
          language: repo.language || 'TypeScript',
          stars: repo.stargazers_count ?? 0,
          forks: repo.forks_count ?? 0,
          updatedAt: repo.updated_at,
          pushedAt: repo.pushed_at,
          topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 6) : [],
          latestCommitMessage,
          latestCommitSha,
          latestCommitDate,
        };
      }),
    );

    res.json({
      username: requestedUser,
      authenticated: Boolean(token),
      tokenSource: source,
      syncedAt: new Date().toISOString(),
      repos: enriched,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'GitHub synchronization failed';
    recordError(msg);
    res.status(502).json({ error: msg });
  }
}

export async function handleGithubWebhook(req: Request, res: Response) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
  const signature = req.headers['x-hub-signature-256'];

  if (!secret) {
    res.status(503).json({ error: 'Webhook is not configured.' });
    return;
  }
  {
    if (typeof signature !== 'string') {
      res.status(401).json({ error: 'Missing webhook signature.' });
      return;
    }
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!rawBody) { res.status(400).json({ error: 'Missing raw webhook body.' }); return; }
    const expected = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }
  }

  const event = String(req.headers['x-github-event'] || 'ping');
  const repository = String(req.body?.repository?.full_name || DEFAULT_GITHUB_USERNAME);
  lastWebhookEvent = {
    event,
    repository,
    receivedAt: new Date().toISOString(),
  };

  res.status(200).json({ ok: true, event, repository });
}
