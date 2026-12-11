import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  DEFAULT_GLOBAL_BLOCKS,
  DEFAULT_NAV_ITEMS,
  DEFAULT_PROJECTS,
  DEFAULT_SITE_SETTINGS,
} from '../../data/cmsDefaults';
import {
  fetchPublicGlobalBlocks,
  fetchPublicNavigation,
  fetchPublishedPageWithBlocks,
  fetchPublishedProjects,
  fetchSiteSettings,
} from '../../services/cmsService';
import type { CmsPage, GlobalBlock, NavItem, PageBlock, ProjectRecord, SiteSettings } from '../../types/cms';
import { BlockRenderer } from './BlockRenderer';
import { PublicLayout } from './PublicLayout';

interface PublicPageViewProps {
  explicitSlug?: string;
}

export function PublicPageView({ explicitSlug }: PublicPageViewProps) {
  const params = useParams<{ slug?: string }>();
  const targetSlug = explicitSlug || params.slug || 'home';

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [navItems, setNavItems] = useState<NavItem[]>(DEFAULT_NAV_ITEMS);
  const [globalBlocks, setGlobalBlocks] = useState<GlobalBlock[]>(DEFAULT_GLOBAL_BLOCKS);
  const [projects, setProjects] = useState<ProjectRecord[]>(DEFAULT_PROJECTS);
  const [pageData, setPageData] = useState<{ page: CmsPage; blocks: PageBlock[] } | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([
      fetchSiteSettings(),
      fetchPublicNavigation(),
      fetchPublicGlobalBlocks(),
      fetchPublishedProjects(),
      fetchPublishedPageWithBlocks(targetSlug),
    ])
      .then(([loadedSettings, loadedNav, loadedGlobals, loadedProjects, loadedPage]) => {
        if (!mounted) return;
        setSettings(loadedSettings);
        setNavItems(loadedNav);
        setGlobalBlocks(loadedGlobals);
        setProjects(loadedProjects);
        setPageData(loadedPage);

        if (loadedPage) {
          const seoTitle = loadedPage.page.seoTitle || loadedSettings.seoTitle;
          const seoDesc = loadedPage.page.seoDescription || loadedSettings.seoDescription;
          const ogImage = loadedPage.page.ogImageUrl || loadedSettings.ogImageUrl;

          document.title = seoTitle;
          const updateMeta = (selector: string, val: string) => {
            const el = document.querySelector(selector);
            if (el && val) el.setAttribute('content', val);
          };
          updateMeta('meta[name="description"]', seoDesc);
          updateMeta('meta[property="og:title"]', seoTitle);
          updateMeta('meta[property="og:description"]', seoDesc);
          updateMeta('meta[name="twitter:title"]', seoTitle);
          updateMeta('meta[name="twitter:description"]', seoDesc);

          if (ogImage) {
            let ogImgEl = document.querySelector('meta[property="og:image"]');
            if (!ogImgEl) {
              ogImgEl = document.createElement('meta');
              ogImgEl.setAttribute('property', 'og:image');
              document.head.appendChild(ogImgEl);
            }
            ogImgEl.setAttribute('content', ogImage);
          }
        }
      })
      .catch((error) => {
        console.error('Failed to load CMS page:', error);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [targetSlug]);

  return (
    <PublicLayout
      settings={settings}
      navItems={navItems}
      globalBlocks={globalBlocks}
      hideGlobalCta={targetSlug === 'contact' || targetSlug === 'home'}
    >
      {loading ? (
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="space-y-6 animate-pulse">
            <div className="h-6 w-44 rounded bg-[#1D191B]" />
            <div className="h-12 w-3/4 rounded bg-[#1D191B]" />
            <div className="h-64 w-full rounded-xl bg-[#141214]" />
          </div>
        </div>
      ) : !pageData ? (
        <section className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <p className="font-mono text-sm text-[#D4A857]">404 · Page Not Found</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#F3F0EA]">
            This page is unpublished or does not exist.
          </h1>
          <p className="mt-3 text-sm text-[#A8A095]">
            Return to the OutLawZ Automation homepage or explore our services.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B]"
            >
              Return Home
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-[#F3F0EA]"
            >
              Contact Us
            </Link>
          </div>
        </section>
      ) : (
        <BlockRenderer blocks={pageData.blocks} settings={settings} projects={projects} />
      )}
    </PublicLayout>
  );
}
