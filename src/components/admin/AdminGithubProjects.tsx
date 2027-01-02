import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
  Webhook,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import {
  deleteProject,
  deleteProjectIntegration,
  recordGithubSyncLog,
  saveProject,
  saveProjectIntegration,
} from '../../services/cmsService';
import type { GithubSyncLog, ProjectIntegration, ProjectRecord } from '../../types/cms';

interface GithubRepoItem {
  id: number;
  name: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string;
  stars: number;
  forks: number;
  topics: string[];
  latestCommitMessage: string;
  latestCommitSha: string;
  latestCommitDate: string;
}

interface AdminGithubProjectsProps {
  projects: ProjectRecord[];
  integrations: ProjectIntegration[];
  githubLogs: GithubSyncLog[];
  githubStatus: {
    username: string;
    configured: boolean;
    source: string;
    maskedToken: string;
    connectedUser: string | null;
    rateLimit: { limit: number; remaining: number; resetAt: string } | null;
    webhookConfigured: boolean;
    lastWebhookEvent: { event: string; repository: string; receivedAt: string } | null;
    recentErrors: Array<{ timestamp: string; message: string; statusCode?: number }>;
  } | null;
  adminUid: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminGithubProjects({
  projects,
  integrations,
  githubLogs,
  githubStatus,
  adminUid,
  adminEmail,
  onRefresh,
}: AdminGithubProjectsProps) {
  const [githubUsername, setGithubUsername] = useState(githubStatus?.username || '0utLawzz');
  const [fetchedRepos, setFetchedRepos] = useState<GithubRepoItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Project edit/create modal
  const [editingProject, setEditingProject] = useState<Omit<ProjectRecord, 'createdAt' | 'updatedAt'> | null>(
    null,
  );

  // External integration form
  const [newIntName, setNewIntName] = useState('');
  const [newIntProvider, setNewIntProvider] = useState('Custom REST API');
  const [newIntUrl, setNewIntUrl] = useState('');
  const [newIntAuthType, setNewIntAuthType] = useState<'none' | 'bearer_env' | 'api_key_env'>('none');
  const [newIntEnvKey, setNewIntEnvKey] = useState('');
  const [newIntProjectId, setNewIntProjectId] = useState(projects[0]?.id || '');
  const [testResult, setTestResult] = useState<string>('');

  const handleSyncGithub = async () => {
    setSyncing(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await authFetch(
        `/api/admin/github/repos?username=${encodeURIComponent(githubUsername.trim() || '0utLawzz')}`,
      );
      const json = (await res.json()) as {
        repos?: GithubRepoItem[];
        username?: string;
        error?: string;
      };
      if (!res.ok || !json.repos) {
        await recordGithubSyncLog(
          githubUsername,
          'error',
          0,
          json.error || 'Failed to sync GitHub repositories.',
          adminUid,
        );
        throw new Error(json.error || 'Failed to fetch GitHub repositories.');
      }

      setFetchedRepos(json.repos);
      await recordGithubSyncLog(
        json.username || githubUsername,
        'connected',
        json.repos.length,
        `Retrieved ${json.repos.length} public repositories from GitHub REST API.`,
        adminUid,
      );
      setStatusMsg(`Fetched ${json.repos.length} repositories for ${json.username}.`);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'GitHub sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleImportOrRefreshRepo = async (repo: GithubRepoItem) => {
    const existing = projects.find((p) => p.githubFullName === repo.fullName);
    await saveProject(
      {
        id: existing?.id || `gh_${repo.id}`,
        title: existing?.title || repo.name,
        slug: existing?.slug || repo.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
        source: 'github',
        githubRepoName: repo.name,
        githubFullName: repo.fullName,
        githubUrl: repo.htmlUrl,
        liveUrl: existing?.liveUrl || repo.homepage,
        description: repo.description,
        customDescription: existing?.customDescription || '',
        imageUrl:
          existing?.imageUrl ||
          '/assets/aistudio/Website_sidebar_illustration_rep__437627d9_9c41d815.jpg',
        category: existing?.category || 'Workflow Automation',
        language: repo.language,
        stars: repo.stars,
        forks: repo.forks,
        latestCommitMessage: repo.latestCommitMessage,
        latestCommitSha: repo.latestCommitSha,
        latestCommitDate: repo.latestCommitDate,
        metric: existing?.metric || `${repo.stars} stars · ${repo.forks} forks`,
        beforeState: existing?.beforeState || '',
        afterState: existing?.afterState || '',
        deliverables: existing?.deliverables || repo.topics,
        featured: existing?.featured ?? false,
        published: existing?.published ?? true,
        sortOrder: existing?.sortOrder ?? projects.length + 1,
        lastSyncedAt: new Date().toISOString(),
      },
      adminUid,
      adminEmail,
    );
    setStatusMsg(`Imported & synced "${repo.name}" into portfolio.`);
    await onRefresh();
  };

  const handleSaveToken = async () => {
    if (!tokenInput.trim()) return;
    setErrorMsg('');
    const res = await authFetch('/api/admin/github/token', {
      method: 'POST',
      body: JSON.stringify({ token: tokenInput.trim() }),
    });
    const json = (await res.json()) as { error?: string; connectedUser?: string };
    if (!res.ok) {
      setErrorMsg(json.error || 'Token validation failed.');
      return;
    }
    setTokenInput('');
    setStatusMsg(`Server-side GitHub token verified for ${json.connectedUser || 'account'}.`);
    await onRefresh();
  };

  const handleRevokeToken = async () => {
    const response = await authFetch('/api/admin/github/token', { method: 'DELETE' });
    if (!response.ok) { setErrorMsg((await response.json()).error || 'Unable to revoke token.'); return; }
    setStatusMsg('Runtime GitHub token revoked.');
    await onRefresh();
  };

  const handleRestoreEnvToken = async () => {
    const response = await authFetch('/api/admin/github/token/restore', { method: 'POST' });
    if (!response.ok) { setErrorMsg((await response.json()).error || 'Unable to restore token.'); return; }
    setStatusMsg('Restored server environment secret configuration.');
    await onRefresh();
  };

  const handleCreateCustomProject = () => {
    setEditingProject({
      id: '',
      title: '',
      slug: '',
      source: 'custom',
      githubRepoName: '',
      githubFullName: '',
      githubUrl: '',
      liveUrl: '',
      description: '',
      customDescription: '',
      imageUrl: '/assets/aistudio/Website_sidebar_illustration_rep__ac54ba3b_1b2a47e5.jpg',
      category: 'Web Development',
      language: 'TypeScript',
      stars: 0,
      forks: 0,
      latestCommitMessage: '',
      latestCommitSha: '',
      latestCommitDate: '',
      metric: '',
      beforeState: '',
      afterState: '',
      deliverables: [],
      featured: false,
      published: true,
      sortOrder: projects.length + 1,
      lastSyncedAt: '',
    });
  };

  const handleAddIntegration = async () => {
    if (!newIntName.trim() || !newIntUrl.trim() || !newIntProjectId) return;
    await saveProjectIntegration(
      {
        id: '',
        projectId: newIntProjectId,
        name: newIntName.trim(),
        provider: newIntProvider.trim(),
        endpointUrl: newIntUrl.trim(),
        authHeaderType: newIntAuthType,
        envKeyName: newIntEnvKey.trim(),
        webhookEnabled: false,
        status: 'active',
        lastCheckedAt: '',
        lastResponseCode: 0,
      },
      adminUid,
      adminEmail,
    );
    setNewIntName('');
    setNewIntUrl('');
    setNewIntEnvKey('');
    await onRefresh();
  };

  const handleTestIntegration = async (item: ProjectIntegration) => {
    setTestResult('Testing endpoint...');
    try {
      const res = await authFetch('/api/admin/integrations/test', {
        method: 'POST',
        body: JSON.stringify({
          endpointUrl: item.endpointUrl,
          authHeaderType: item.authHeaderType,
          envKeyName: item.envKeyName,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        statusCode?: number;
        latencyMs?: number;
        error?: string;
      };
      await saveProjectIntegration(
        {
          ...item,
          status: json.ok ? 'active' : 'error',
          lastCheckedAt: new Date().toISOString(),
          lastResponseCode: json.statusCode || 0,
        },
        adminUid,
        adminEmail,
      );
      setTestResult(
        json.ok
          ? `HTTP ${json.statusCode} OK (${json.latencyMs}ms)`
          : `Failed: ${json.error || `HTTP ${json.statusCode}`}`,
      );
      await onRefresh();
    } catch (err) {
      setTestResult(err instanceof Error ? err.message : 'Test failed.');
    }
  };

  return (
    <div className="space-y-8">
      {statusMsg && (
        <p className="rounded-lg border border-[#D4A857]/40 bg-[#1A1612] px-4 py-2.5 text-xs text-[#D4A857]">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
          {errorMsg}
        </p>
      )}

      {/* GitHub Connection & Security Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#D4A857]/20 bg-[#141214] p-6 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <GitBranch className="h-5 w-5 text-[#D4A857]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
                  GitHub REST API Integration ({githubUsername})
                </h2>
                <p className="text-xs text-[#9E9689]">
                  Tokens stay strictly on the server; client JS never receives secret credentials.
                </p>
              </div>
            </div>
            <span
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                githubStatus?.configured
                  ? 'bg-emerald-950/70 text-emerald-300'
                  : 'bg-amber-950/70 text-amber-300'
              }`}
            >
              {githubStatus?.configured ? 'Authenticated' : 'Unauthenticated'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[#9E9689]">Token Source</p>
              <p className="mt-1 font-mono text-[#F3F0EA]">{githubStatus?.source || 'none'}</p>
            </div>
            <div>
              <p className="text-[#9E9689]">Masked Token</p>
              <p className="mt-1 font-mono text-[#D4A857]">{githubStatus?.maskedToken || 'None'}</p>
            </div>
            <div>
              <p className="text-[#9E9689]">GitHub Account</p>
              <p className="mt-1 font-mono text-[#F3F0EA]">
                {githubStatus?.connectedUser || 'Public'}
              </p>
            </div>
            <div>
              <p className="text-[#9E9689]">Rate Limit Left</p>
              <p className="mt-1 font-mono tabular-nums text-[#F3F0EA]">
                {githubStatus?.rateLimit
                  ? `${githubStatus.rateLimit.remaining}/${githubStatus.rateLimit.limit}`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="GitHub username"
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 font-mono text-xs text-[#F3F0EA]"
            />
            <button
              type="button"
              onClick={handleSyncGithub}
              disabled={syncing}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Fetching...' : 'Fetch Public Repositories'}</span>
            </button>
          </div>
        </div>

        {/* Token Replacement / Revocation & Webhook Status */}
        <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-[#F3F0EA]">
              Server Credential & Webhook Control
            </h3>
          </div>

          <div className="flex gap-2">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Replace token (read-only public_repo)"
              className="flex-1 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
            <button
              type="button"
              onClick={handleSaveToken}
              className="rounded-lg border border-[#D4A857]/40 bg-[#0B0A0B] px-3 py-2 text-xs font-semibold text-[#D4A857] hover:bg-[#1B1814]"
            >
              Verify & Set
            </button>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <button
              type="button"
              onClick={handleRevokeToken}
              className="text-red-400 hover:underline"
            >
              Revoke Active Token
            </button>
            <button
              type="button"
              onClick={handleRestoreEnvToken}
              className="text-[#C8C0B4] hover:text-[#D4A857] hover:underline"
            >
              Use Server Secret (GITHUB_TOKEN)
            </button>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0B0A0B] p-3 text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-[#D4A857]">
              <Webhook className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-semibold">Webhook Receiver</span>
            </div>
            <p className="font-mono text-[11px] text-[#C8C0B4] break-all">
              POST /api/github/webhook
            </p>
            <p className="text-[11px] text-[#9E9689]">
              HMAC Secret: {githubStatus?.webhookConfigured ? 'Configured' : 'Optional (GITHUB_WEBHOOK_SECRET)'}
            </p>
          </div>
        </div>
      </div>

      {/* Live Fetched GitHub Repositories Selection List */}
      {fetchedRepos.length > 0 && (
        <div className="rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F3F0EA]">
            Retrieved Repositories from github.com/{githubUsername} ({fetchedRepos.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {fetchedRepos.map((repo) => {
              const alreadyImported = projects.some((p) => p.githubFullName === repo.fullName);
              return (
                <div
                  key={repo.id}
                  className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0B0A0B] p-4 text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-display text-sm font-semibold text-[#F3F0EA] hover:text-[#D4A857]"
                      >
                        <span>{repo.name}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <span className="font-mono text-[#D4A857]">{repo.language}</span>
                    </div>
                    <p className="mt-1.5 text-[#C8C0B4]">{repo.description}</p>
                    <p className="mt-2 font-mono text-[11px] text-[#9E9689] tabular-nums">
                      Stars: {repo.stars} · Forks: {repo.forks}
                      {repo.latestCommitSha ? ` · Latest: ${repo.latestCommitSha}` : ''}
                    </p>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleImportOrRefreshRepo(repo)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857] px-3.5 py-1.5 text-xs font-semibold text-[#0B0A0B]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{alreadyImported ? 'Refresh in Portfolio' : 'Add to Portfolio'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Portfolio Projects Manager (GitHub + Custom) */}
      <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
              Portfolio Projects ({projects.length})
            </h2>
            <p className="text-xs text-[#A8A095]">
              Override descriptions, assign display images, feature builds, or add custom non-GitHub case studies.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateCustomProject}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Custom Project</span>
          </button>
        </div>

        <div className="space-y-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#0B0A0B] p-4 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-semibold text-[#F3F0EA]">
                    {project.title}
                  </span>
                  <span className="font-mono text-[11px] text-[#D4A857]">
                    {project.source === 'github' ? 'GitHub' : 'Custom'}
                  </span>
                  <span className="text-[#9E9689]">· {project.category}</span>
                </div>
                <p className="mt-1 text-[#A8A095] truncate">
                  {project.customDescription || project.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await saveProject({ ...project, featured: !project.featured }, adminUid, adminEmail);
                    await onRefresh();
                  }}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                    project.featured ? 'bg-[#D4A857]/20 text-[#D4A857]' : 'bg-white/10 text-[#9E9689]'
                  }`}
                >
                  <Star className="h-3 w-3" />
                  <span>{project.featured ? 'Featured' : 'Standard'}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await saveProject({ ...project, published: !project.published }, adminUid, adminEmail);
                    await onRefresh();
                  }}
                  className={`rounded px-2.5 py-1 ${
                    project.published ? 'bg-emerald-950/70 text-emerald-300' : 'bg-white/10 text-[#9E9689]'
                  }`}
                >
                  {project.published ? 'Published' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProject({ ...project })}
                  className="rounded border border-white/15 px-3 py-1 text-[#F3F0EA] hover:border-[#D4A857]"
                >
                  Edit / Override
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteProject(project.id, adminUid, adminEmail);
                    await onRefresh();
                  }}
                  aria-label={`Delete ${project.title}`}
                  className="p-1 text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* External API Integrations & Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-4 lg:col-span-7">
          <h3 className="font-display text-base font-semibold text-[#F3F0EA]">
            External API Project Integrations
          </h3>
          <p className="text-xs text-[#A8A095]">
            Configure server-side endpoints using environment variable key names only (no literal secrets in DB).
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newIntName}
              onChange={(e) => setNewIntName(e.target.value)}
              placeholder="Integration name"
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
            <select
              value={newIntProjectId}
              onChange={(e) => setNewIntProjectId(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <input
              type="url"
              value={newIntUrl}
              onChange={(e) => setNewIntUrl(e.target.value)}
              placeholder="https://api.example.com/status"
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
            <div className="flex gap-2">
              <select
                value={newIntAuthType}
                onChange={(e) =>
                  setNewIntAuthType(e.target.value as ProjectIntegration['authHeaderType'])
                }
                className="rounded-lg border border-white/15 bg-[#0B0A0B] px-2 py-2 text-xs text-[#F3F0EA]"
              >
                <option value="none">No Auth</option>
                <option value="bearer_env">Bearer (Env Var)</option>
                <option value="api_key_env">X-API-Key (Env Var)</option>
              </select>
              <input
                type="text"
                value={newIntEnvKey}
                onChange={(e) => setNewIntEnvKey(e.target.value)}
                placeholder="ENV_VAR_NAME"
                className="flex-1 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 font-mono text-xs text-[#F3F0EA]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddIntegration}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add External Integration</span>
          </button>

          {testResult && (
            <p className="font-mono text-xs text-[#D4A857]">Last check: {testResult}</p>
          )}

          <div className="space-y-2 pt-2">
            {integrations.map((intg) => (
              <div
                key={intg.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B0A0B] px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#F3F0EA]">{intg.name}</p>
                  <p className="font-mono text-[11px] text-[#9E9689] truncate">{intg.endpointUrl}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTestIntegration(intg)}
                    className="rounded border border-[#D4A857]/40 px-2.5 py-1 text-[#D4A857]"
                  >
                    Test Endpoint
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteProjectIntegration(intg.id, adminUid, adminEmail);
                      await onRefresh();
                    }}
                    className="p-1 text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* GitHub Sync & API Error Logs */}
        <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-[#F3F0EA]">
              Sync & API Error Logs
            </h3>
          </div>
          {githubLogs.length === 0 && (githubStatus?.recentErrors.length || 0) === 0 ? (
            <p className="text-xs text-[#9E9689]">No synchronization logs yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {githubLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="rounded-lg border border-white/8 bg-[#0B0A0B] p-3">
                  <p className="font-mono text-[11px] text-[#D4A857]">
                    {log.status.toUpperCase()} · {log.reposFetched} repos
                  </p>
                  <p className="mt-1 text-[#C8C0B4]">{log.message}</p>
                </div>
              ))}
              {githubStatus?.recentErrors.map((err, i) => (
                <div key={i} className="rounded-lg border border-red-500/30 bg-red-950/20 p-3">
                  <p className="font-mono text-[11px] text-red-300">{err.timestamp}</p>
                  <p className="mt-1 text-red-200">{err.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit / Create Project Modal */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F3F0EA]">
              {editingProject.id ? `Edit Project: ${editingProject.title}` : 'Add Custom Project'}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#C8C0B4]">Title</label>
                <input
                  type="text"
                  value={editingProject.title}
                  onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">Category</label>
                <input
                  type="text"
                  value={editingProject.category}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, category: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">Display Image URL</label>
                <input
                  type="text"
                  value={editingProject.imageUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, imageUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">Quantified Metric</label>
                <input
                  type="text"
                  value={editingProject.metric}
                  onChange={(e) => setEditingProject({ ...editingProject, metric: e.target.value })}
                  placeholder="e.g. -18 hrs/week manual work"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">GitHub URL</label>
                <input
                  type="url"
                  value={editingProject.githubUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, githubUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">Live Demo URL</label>
                <input
                  type="url"
                  value={editingProject.liveUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, liveUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#C8C0B4]">
                Custom Portfolio Description Override
              </label>
              <textarea
                rows={3}
                value={editingProject.customDescription || editingProject.description}
                onChange={(e) =>
                  setEditingProject({
                    ...editingProject,
                    customDescription: e.target.value,
                    description: editingProject.description || e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#C8C0B4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const slug =
                    editingProject.slug ||
                    editingProject.title.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
                  await saveProject({ ...editingProject, slug }, adminUid, adminEmail);
                  setEditingProject(null);
                  await onRefresh();
                }}
                className="rounded-lg bg-[#D4A857] px-5 py-2 text-xs font-semibold text-[#0B0A0B]"
              >
                Save Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
