import { useState } from 'react';
import { Activity, Database, FolderKanban, GitBranch, Image as ImageIcon, Inbox, Layers, RefreshCw } from 'lucide-react';
import { refreshDefaultArtwork, seedDefaultCmsContent } from '../../services/cmsService';
import type { ActivityLog, CmsPage, InquiryRecord, ProjectRecord } from '../../types/cms';

interface AdminOverviewProps {
  pages: CmsPage[];
  projects: ProjectRecord[];
  inquiries: InquiryRecord[];
  logs: ActivityLog[];
  githubStatus: {
    configured: boolean;
    username: string;
    connectedUser: string | null;
    rateLimit: { limit: number; remaining: number } | null;
  } | null;
  cmsSeeded: boolean;
  adminUid: string;
  adminEmail: string;
  onRefreshAll: () => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

export function AdminOverview({
  pages,
  projects,
  inquiries,
  logs,
  githubStatus,
  cmsSeeded,
  adminUid,
  adminEmail,
  onRefreshAll,
  onNavigateTab,
}: AdminOverviewProps) {
  const [seeding, setSeeding] = useState(false);
  const [refreshingArt, setRefreshingArt] = useState(false);
  const [artMessage, setArtMessage] = useState<string | null>(null);

  const publishedProjects = projects.filter((p) => p.published).length;
  const draftPages = pages.filter((p) => p.status === 'draft').length;
  const newInquiries = inquiries.filter((i) => i.status === 'New').length;
  const activeDiscussions = inquiries.filter((i) =>
    ['Reviewing', 'Contacted', 'Quoted', 'In Progress'].includes(i.status),
  ).length;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDefaultCmsContent(adminUid, adminEmail);
      await onRefreshAll();
    } finally {
      setSeeding(false);
    }
  };

  const handleRefreshArtwork = async () => {
    setRefreshingArt(true);
    setArtMessage(null);
    try {
      const res = await refreshDefaultArtwork(adminUid, adminEmail);
      setArtMessage(`Updated ${res.updatedItems} media, project, and page records with the new brand artwork.`);
      await onRefreshAll();
    } catch {
      setArtMessage('Could not apply brand artwork. Please verify your admin permissions and try again.');
    } finally {
      setRefreshingArt(false);
    }
  };

  const kpis = [
    { label: 'Total Projects', value: projects.length, detail: `${publishedProjects} published` },
    { label: 'CMS Pages', value: pages.length, detail: `${draftPages} drafts pending` },
    { label: 'New Inquiries', value: newInquiries, detail: 'Awaiting initial review' },
    { label: 'Active Discussions', value: activeDiscussions, detail: 'Reviewing to In Progress' },
  ];

  return (
    <div className="space-y-8">
      {!cmsSeeded && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D4A857]/45 bg-[#1C1611] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-[#F3F0EA]">
              Initialize Default CMS Content in Firestore
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#C8C0B4]">
              Seed the 6 public pages, visual page blocks, navigation items, media entries, and starter projects into your live database so you can edit and publish directly.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B] hover:bg-[#E4BC70] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>{seeding ? 'Initializing...' : 'Initialize CMS Data'}</span>
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#D4A857]/20 bg-[#141214] p-5"
          >
            <p className="text-xs font-medium text-[#A8A095]">{kpi.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#D4A857] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-[#C8C0B4]">{kpi.detail}</p>
          </div>
        ))}
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#141214] p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <GitBranch className="h-5 w-5 text-[#D4A857]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
                GitHub Integration Status
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('github')}
              className="text-xs font-semibold text-[#D4A857] hover:underline"
            >
              Manage Integration
            </button>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-sm">
            <div>
              <dt className="text-xs text-[#9E9689]">Target Profile</dt>
              <dd className="mt-1 font-mono text-[#F3F0EA]">
                {githubStatus?.username || '0utLawzz'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9E9689]">Authentication</dt>
              <dd className="mt-1 font-medium text-[#F3F0EA]">
                {githubStatus?.configured
                  ? `Connected (${githubStatus.connectedUser || 'Token Active'})`
                  : 'Public API (Unauthenticated)'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9E9689]">Synced GitHub Projects</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#F3F0EA]">
                {projects.filter((p) => p.source === 'github').length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9E9689]">API Quota Remaining</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#F3F0EA]">
                {githubStatus?.rateLimit
                  ? `${githubStatus.rateLimit.remaining} / ${githubStatus.rateLimit.limit}`
                  : 'Check in GitHub tab'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#141214] p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-[#D4A857]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
                Website Content Status
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('pages')}
              className="text-xs font-semibold text-[#D4A857] hover:underline"
            >
              Open Page Builder
            </button>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-sm">
            <div>
              <dt className="text-xs text-[#9E9689]">Published Pages</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#F3F0EA]">
                {pages.filter((p) => p.status === 'published').length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#9E9689]">Draft Pages</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#F3F0EA]">{draftPages}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#9E9689]">Published Projects</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#F3F0EA]">{publishedProjects}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#9E9689]">CMS Storage</dt>
              <dd className="mt-1 text-[#F3F0EA]">
                {cmsSeeded ? 'Firestore Live' : 'Default Fallback Active'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('crm')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
        >
          <Inbox className="h-4 w-4" aria-hidden="true" />
          <span>Review Client Inquiries</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('github')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#141214] px-4 py-2 text-xs font-medium text-[#F3F0EA] hover:border-[#D4A857]"
        >
          <FolderKanban className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
          <span>Sync GitHub Repositories</span>
        </button>
        {cmsSeeded && (
          <button
            type="button"
            onClick={handleRefreshArtwork}
            disabled={refreshingArt}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4A857]/40 bg-[#1B1610] px-4 py-2 text-xs font-medium text-[#E8CFA0] hover:border-[#D4A857] hover:text-[#F3F0EA] disabled:opacity-60"
          >
            <ImageIcon className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
            <span>{refreshingArt ? 'Applying Artwork...' : 'Apply New Brand Artwork'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onRefreshAll}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#141214] px-4 py-2 text-xs font-medium text-[#C8C0B4] hover:text-[#F3F0EA]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh Data</span>
        </button>
      </div>

      {artMessage && (
        <p className="rounded-lg border border-[#D4A857]/30 bg-[#1B1610] px-4 py-2.5 text-xs text-[#E8CFA0]">
          {artMessage}
        </p>
      )}

      {/* Recent Activity Audit Log */}
      <div className="rounded-xl border border-white/10 bg-[#141214] p-6">
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
          <Activity className="h-5 w-5 text-[#D4A857]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
            Recent Administrative Activity
          </h2>
        </div>

        {logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#9E9689]">
            No administrative audit events recorded yet. Actions taken in CMS, GitHub, and CRM will appear here.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#9E9689]">
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Target</th>
                  <th className="py-2.5 pr-4 font-medium">Summary</th>
                  <th className="py-2.5 font-medium">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-[#DDD6CA]">
                {logs.slice(0, 12).map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-4 font-mono text-[#D4A857] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{log.targetType}</td>
                    <td className="py-2.5 pr-4">{log.summary}</td>
                    <td className="py-2.5 text-[#9E9689] whitespace-nowrap">{log.actorEmail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
