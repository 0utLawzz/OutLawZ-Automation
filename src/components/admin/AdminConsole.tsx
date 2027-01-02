import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ExternalLink,
  FolderGit2,
  Image,
  Inbox,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_GLOBAL_BLOCKS,
  DEFAULT_NAV_ITEMS,
  DEFAULT_SITE_SETTINGS,
} from '../../data/cmsDefaults';
import { auth, authFetch, logOut, signInWithGoogle } from '../../lib/firebase';
import {
  checkCmsSeeded,
  fetchSiteSettings,
  listActivityLogs,
  listAllGlobalBlocks,
  listAllNavigation,
  listAllPages,
  listAllProjects,
  listGithubSyncLogs,
  listInquiries,
  listMediaAssets,
  listProjectIntegrations,
} from '../../services/cmsService';
import type {
  ActivityLog,
  CmsPage,
  GithubSyncLog,
  GlobalBlock,
  InquiryRecord,
  MediaAsset,
  NavItem,
  ProjectIntegration,
  ProjectRecord,
  SiteSettings,
} from '../../types/cms';
import { AdminCRM } from './AdminCRM';
import { AdminGithubProjects } from './AdminGithubProjects';
import { AdminMediaLibrary } from './AdminMediaLibrary';
import { AdminNavigationSettings } from './AdminNavigationSettings';
import { AdminOverview } from './AdminOverview';
import { AdminPagesBuilder } from './AdminPagesBuilder';

type AdminTab = 'dashboard' | 'pages' | 'media' | 'github' | 'crm' | 'settings';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pages', label: 'Pages & Blocks', icon: Layers },
  { id: 'media', label: 'Media Library', icon: Image },
  { id: 'github', label: 'GitHub & Projects', icon: FolderGit2 },
  { id: 'crm', label: 'Client CRM', icon: Inbox },
  { id: 'settings', label: 'Navigation & SEO', icon: Settings },
];

export function AdminConsole() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Admin state
  const [loadingData, setLoadingData] = useState(false);
  const [cmsSeeded, setCmsSeeded] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [navItems, setNavItems] = useState<NavItem[]>(DEFAULT_NAV_ITEMS);
  const [globalBlocks, setGlobalBlocks] = useState<GlobalBlock[]>(DEFAULT_GLOBAL_BLOCKS);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [integrations, setIntegrations] = useState<ProjectIntegration[]>([]);
  const [githubLogs, setGithubLogs] = useState<GithubSyncLog[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [githubStatus, setGithubStatus] = useState<{
    username: string;
    configured: boolean;
    source: string;
    maskedToken: string;
    connectedUser: string | null;
    rateLimit: { limit: number; remaining: number; resetAt: string } | null;
    webhookConfigured: boolean;
    lastWebhookEvent: { event: string; repository: string; receivedAt: string } | null;
    recentErrors: Array<{ timestamp: string; message: string; statusCode?: number }>;
  } | null>(null);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [
        seeded,
        s,
        nav,
        gBlocks,
        p,
        m,
        proj,
        intg,
        ghLogs,
        inq,
        actLogs,
        ghStatusRes,
      ] = await Promise.all([
        checkCmsSeeded(),
        fetchSiteSettings(),
        listAllNavigation(),
        listAllGlobalBlocks(),
        listAllPages(),
        listMediaAssets(),
        listAllProjects(),
        listProjectIntegrations(),
        listGithubSyncLogs(),
        listInquiries(),
        listActivityLogs(),
        authFetch('/api/admin/github/status').then((r) => (r.ok ? r.json() : null)),
      ]);
      setCmsSeeded(seeded);
      setSettings(s);
      setNavItems(nav);
      setGlobalBlocks(gBlocks);
      setPages(p);
      setMediaAssets(m);
      setProjects(proj);
      setIntegrations(intg);
      setGithubLogs(ghLogs);
      setInquiries(inq);
      setLogs(actLogs);
      setGithubStatus(ghStatusRes);
    } catch (error) {
      console.error('Failed to load admin console data:', error);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError('');
      if (!currentUser) {
        setAuthorized(false);
        setAuthReady(true);
        return;
      }

      try {
        const res = await authFetch('/api/admin/me');
        if (!res.ok) {
          const json = (await res.json()) as { error?: string };
          setAuthorized(false);
          setAuthError(json.error || 'This Google account is not authorized as an OutLawZ administrator.');
        } else {
          setAuthorized(true);
          await loadAllAdminData();
        }
      } catch (err) {
        setAuthorized(false);
        setAuthError(err instanceof Error ? err.message : 'Unable to verify administrator session.');
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [loadAllAdminData]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0A0B] text-sm text-[#A8A095]">
        Verifying OutLawZ Admin Session...
      </div>
    );
  }

  if (!user || !authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0A0B] p-4 text-[#F3F0EA]">
        <div className="w-full max-w-md rounded-xl border border-[#D4A857]/30 bg-[#141214] p-8 text-center">
          <img
            src="/assets/aistudio/image_eed204ff_2K_abae8d48.png"
            alt="OutLawZ Automation"
            className="mx-auto h-20 w-20 object-contain"
          />
          <p className="mt-4 text-xs font-medium tracking-wide text-[#D4A857]">
            INNOVATE. AUTOMATE. GROW.
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-[#F3F0EA]">
            OutLawZ Admin Console
          </h1>
          <p className="mt-2 text-sm text-[#A8A095]">
            Sign in with your authorized OutLawZ Google account to manage CMS pages, GitHub repositories, media, and client CRM inquiries.
          </p>

          {authError && (
            <p className="mt-4 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
              {authError}
            </p>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                void signInWithGoogle().catch((error) => setAuthError(error instanceof Error ? error.message : 'Sign-in failed.'));
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Sign In With Google</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => void logOut()}
                className="flex min-h-[40px] w-full items-center justify-center rounded-lg border border-white/15 px-4 py-2 text-xs text-[#C8C0B4]"
              >
                Sign Out ({user.email})
              </button>
            )}

            <Link
              to="/"
              className="inline-block pt-2 text-xs text-[#9E9689] underline-offset-4 hover:text-[#D4A857] hover:underline"
            >
              Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((i) => i.id === activeTab)!;

  return (
    <div className="flex min-h-screen bg-[#0B0A0B] text-[#F3F0EA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#D4A857]/15 bg-[#110F11] p-5 lg:flex">
        <div>
          <Link to="/" className="flex items-center gap-3 pb-6 border-b border-white/10">
            <img
              src={settings.logoUrl}
              alt={settings.fullBrandName}
              className="h-9 w-9 object-contain shrink-0"
            />
            <div>
              <p className="font-display text-sm font-bold text-[#F3F0EA]">OutLawZ Admin</p>
              <p className="text-[11px] text-[#D4A857]">{settings.motto}</p>
            </div>
          </Link>

          <nav aria-label="Admin Navigation" className="mt-6 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#D4A857] text-[#0B0A0B] font-semibold'
                      : 'text-[#C8C0B4] hover:bg-[#191618] hover:text-[#F3F0EA]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4 space-y-3 text-xs">
          <p className="truncate text-[#9E9689]">{user.email}</p>
          <button
            type="button"
            onClick={() => void logOut()}
            className="flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[#C8C0B4] hover:border-red-500/40 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[#D4A857]/15 bg-[#0B0A0B] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle admin sidebar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#141214] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <p className="text-xs text-[#9E9689]">
                OutLawZ Automation / <span className="text-[#D4A857]">{activeNav.label}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              target="_blank"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4A857]/35 bg-[#141214] px-3.5 py-1.5 text-xs font-semibold text-[#F3F0EA] hover:border-[#D4A857] whitespace-nowrap"
            >
              <span>View Public Site</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav className="border-b border-white/10 bg-[#110F11] p-4 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-lg px-3 py-2.5 text-left text-xs font-medium ${
                    activeTab === item.id
                      ? 'bg-[#D4A857] text-[#0B0A0B]'
                      : 'bg-[#141214] text-[#C8C0B4]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {loadingData && pages.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#9E9689]">
              Loading OutLawZ Business Management Platform...
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <AdminOverview
                  pages={pages}
                  projects={projects}
                  inquiries={inquiries}
                  logs={logs}
                  githubStatus={githubStatus}
                  cmsSeeded={cmsSeeded}
                  adminUid={user.uid}
                  adminEmail={user.email || ''}
                  onRefreshAll={loadAllAdminData}
                  onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
                />
              )}

              {activeTab === 'pages' && (
                <AdminPagesBuilder
                  pages={pages}
                  globalBlocks={globalBlocks}
                  settings={settings}
                  projects={projects}
                  adminUid={user.uid}
                  adminEmail={user.email || ''}
                  onRefresh={loadAllAdminData}
                />
              )}

              {activeTab === 'media' && (
                <AdminMediaLibrary
                  assets={mediaAssets}
                  adminUid={user.uid}
                  adminEmail={user.email || ''}
                  onRefresh={loadAllAdminData}
                />
              )}

              {activeTab === 'github' && (
                <AdminGithubProjects
                  projects={projects}
                  integrations={integrations}
                  githubLogs={githubLogs}
                  githubStatus={githubStatus}
                  adminUid={user.uid}
                  adminEmail={user.email || ''}
                  onRefresh={loadAllAdminData}
                />
              )}

              {activeTab === 'crm' && (
                <AdminCRM
                  inquiries={inquiries}
                  adminUid={user.uid}
                  adminEmail={user.email || ''}
                  onRefresh={loadAllAdminData}
                />
              )}

              {activeTab === 'settings' && (
                <AdminNavigationSettings
                  settings={settings}
                  navItems={navItems}
                  adminUid={user.uid}
                  adminEmail={user.email || ''}
                  onRefresh={loadAllAdminData}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
