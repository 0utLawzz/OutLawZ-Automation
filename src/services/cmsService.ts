import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_CMS_PAGES,
  DEFAULT_GLOBAL_BLOCKS,
  DEFAULT_MEDIA_ASSETS,
  DEFAULT_NAV_ITEMS,
  DEFAULT_PROJECTS,
  DEFAULT_SITE_SETTINGS,
  ILLUST_AI_CORE,
  ILLUST_PROCESS_BLUEPRINT,
  ILLUST_PROCESS_BUILD,
  ILLUST_PROCESS_DISCOVERY,
  ILLUST_PROCESS_LAUNCH,
  ILLUST_RELIABLE_GEARS,
} from '../data/cmsDefaults';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ActivityLog,
  CmsPage,
  GithubSyncLog,
  GlobalBlock,
  InquiryFollowup,
  InquiryNote,
  InquiryRecord,
  MediaAsset,
  NavItem,
  PageBlock,
  ProjectIntegration,
  ProjectRecord,
  SiteSettings,
} from '../types/cms';

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

// ==========================================
// PUBLIC READ OPERATIONS
// ==========================================

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const path = 'siteSettings/global';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'global'));
    if (snap.exists()) {
      return snap.data() as SiteSettings;
    }
    return DEFAULT_SITE_SETTINGS;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublicNavigation(): Promise<NavItem[]> {
  const path = 'navigationItems';
  try {
    const q = query(collection(db, 'navigationItems'), where('visible', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_NAV_ITEMS;
    }
    return snap.docs
      .map((d) => ({ ...(d.data() as NavItem), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicGlobalBlocks(): Promise<GlobalBlock[]> {
  const path = 'globalBlocks';
  try {
    const q = query(collection(db, 'globalBlocks'), where('enabled', '==', true), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_GLOBAL_BLOCKS;
    }
    return snap.docs.map((d) => ({ ...(d.data() as GlobalBlock), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublishedPages(): Promise<CmsPage[]> {
  const path = 'pages';
  try {
    const q = query(collection(db, 'pages'), where('status', '==', 'published'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_CMS_PAGES.map((p) => p.page);
    }
    return snap.docs
      .map((d) => ({ ...(d.data() as CmsPage), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublishedPageWithBlocks(
  slug: string,
): Promise<{ page: CmsPage; blocks: PageBlock[] } | null> {
  const path = `pages/${slug}`;
  try {
    const q = query(
      collection(db, 'pages'),
      where('slug', '==', slug),
      where('status', '==', 'published'),
      limit(1),
    );
    const snap = await getDocs(q);

    if (snap.empty) {
      // Check if CMS has ANY pages at all; if unseeded, serve default template cleanly
      const anyPublished = await getDocs(
        query(collection(db, 'pages'), where('status', '==', 'published'), limit(1)),
      );
      if (anyPublished.empty) {
        const fallback = DEFAULT_CMS_PAGES.find((p) => p.page.slug === slug);
        if (!fallback) return null;
        return { page: fallback.page, blocks: fallback.blocks };
      }
      return null;
    }

    const pageDoc = snap.docs[0];
    const page = { ...(pageDoc.data() as CmsPage), id: pageDoc.id };
    const blocksSnap = await getDocs(
      query(
        collection(db, 'pages', pageDoc.id, 'blocks'),
        where('enabled', '==', true),
        limit(50),
      ),
    );
    const blocks = blocksSnap.docs
      .map((b) => ({ ...(b.data() as PageBlock), id: b.id }))
      .sort((a, b) => a.order - b.order);

    return { page, blocks };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublishedProjects(): Promise<ProjectRecord[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, 'projects'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_PROJECTS;
    }
    return snap.docs
      .map((d) => ({ ...(d.data() as ProjectRecord), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPublicInquiry(input: {
  fullName: string;
  email: string;
  phone: string;
  company: string;
  serviceCategory: string;
  requestType: 'new_project' | 'remix_improvement';
  relatedProjectId: string;
  relatedProjectTitle: string;
  referenceUrl: string;
  budget: string;
  timeline: string;
  description: string;
  attachmentUrl: string;
  attachmentName: string;
  websiteHoneypot?: string;
}): Promise<{ id: string; emailDelivered: boolean; note?: string }> {
  const inquiryId = makeSafeId('inq');
  const path = `inquiries/${inquiryId}`;

  // 1. Server-side validation, spam honeypot check, and optional SMTP notification
  let emailDelivered = false;
  let note: string | undefined;
  try {
    const notifyRes = await fetch('/api/inquiries/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const notifyJson = (await notifyRes.json()) as {
      error?: string;
      delivered?: boolean;
      reason?: string;
    };
    if (!notifyRes.ok) {
      throw new Error(notifyJson.error || 'Inquiry validation failed.');
    }
    emailDelivered = Boolean(notifyJson.delivered);
    note = notifyJson.reason;
  } catch (err) {
    if (err instanceof Error && err.message.includes('Spam')) {
      throw err;
    }
  }

  // 2. Persist inquiry directly in Firestore under strict schema rules
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().slice(0, 200),
      phone: input.phone.trim().slice(0, 40),
      company: input.company.trim().slice(0, 120),
      serviceCategory: input.serviceCategory.trim().slice(0, 100),
      requestType: input.requestType,
      relatedProjectId: input.relatedProjectId.trim().slice(0, 128),
      relatedProjectTitle: input.relatedProjectTitle.trim().slice(0, 160),
      referenceUrl: input.referenceUrl.trim().slice(0, 400),
      budget: input.budget.trim().slice(0, 80),
      timeline: input.timeline.trim().slice(0, 80),
      description: input.description.trim().slice(0, 4000),
      attachmentUrl: input.attachmentUrl.trim().slice(0, 500),
      attachmentName: input.attachmentName.trim().slice(0, 200),
      status: 'New',
      assignedTo: '',
      quotationAmount: '',
      quotationSummary: '',
      followUpDate: '',
      emailNotificationSent: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: inquiryId, emailDelivered, note };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ==========================================
// ADMIN AUDIT LOGGING & INITIAL SEEDING
// ==========================================

export async function logAdminAction(
  actorUid: string,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
): Promise<void> {
  const id = makeSafeId('act');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      actorUid: actorUid.slice(0, 128),
      actorEmail: actorEmail.slice(0, 200),
      action: action.slice(0, 80),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Activity log write skipped:', error);
  }
}

export async function checkCmsSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'global'));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function seedDefaultCmsContent(actorUid: string, actorEmail: string): Promise<void> {
  try {
    const batch = writeBatch(db);

    // 1. Register admin doc
    batch.set(doc(db, 'admins', actorUid), {
      uid: actorUid,
      email: actorEmail,
      displayName: 'Primary Administrator',
      role: 'admin',
      createdAt: serverTimestamp(),
    });

    // 2. Site Settings
    batch.set(doc(db, 'siteSettings', 'global'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    // 3. Navigation items
    for (const item of DEFAULT_NAV_ITEMS) {
      batch.set(doc(db, 'navigationItems', item.id), {
        label: item.label,
        href: item.href,
        location: item.location,
        order: item.order,
        visible: item.visible,
        openInNewTab: item.openInNewTab,
        updatedAt: serverTimestamp(),
      });
    }

    // 4. Global blocks
    for (const block of DEFAULT_GLOBAL_BLOCKS) {
      batch.set(doc(db, 'globalBlocks', block.id), {
        key: block.key,
        title: block.title,
        enabled: block.enabled,
        headline: block.headline,
        subtext: block.subtext,
        primaryLabel: block.primaryLabel,
        primaryHref: block.primaryHref,
        secondaryLabel: block.secondaryLabel,
        secondaryHref: block.secondaryHref,
        updatedAt: serverTimestamp(),
      });
    }

    // 5. Pages + Blocks
    for (const entry of DEFAULT_CMS_PAGES) {
      batch.set(doc(db, 'pages', entry.page.id), {
        slug: entry.page.slug,
        title: entry.page.title,
        navLabel: entry.page.navLabel,
        status: entry.page.status,
        visibility: entry.page.visibility,
        seoTitle: entry.page.seoTitle,
        seoDescription: entry.page.seoDescription,
        ogImageUrl: entry.page.ogImageUrl,
        isSystemPage: entry.page.isSystemPage,
        sortOrder: entry.page.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const blk of entry.blocks) {
        batch.set(doc(db, 'pages', entry.page.id, 'blocks', blk.id), {
          type: blk.type,
          order: blk.order,
          enabled: blk.enabled,
          title: blk.title,
          background: blk.background,
          layout: blk.layout,
          content: blk.content,
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 6. Media Assets
    for (const asset of DEFAULT_MEDIA_ASSETS) {
      batch.set(doc(db, 'mediaAssets', asset.id), {
        title: asset.title,
        filename: asset.filename,
        altText: asset.altText,
        url: asset.url,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        folder: asset.folder,
        source: asset.source,
        uploadedBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 7. Projects
    for (const proj of DEFAULT_PROJECTS) {
      batch.set(doc(db, 'projects', proj.id), {
        title: proj.title,
        slug: proj.slug,
        source: proj.source,
        githubRepoName: proj.githubRepoName,
        githubFullName: proj.githubFullName,
        githubUrl: proj.githubUrl,
        liveUrl: proj.liveUrl,
        description: proj.description,
        customDescription: proj.customDescription,
        imageUrl: proj.imageUrl,
        category: proj.category,
        language: proj.language,
        stars: proj.stars,
        forks: proj.forks,
        latestCommitMessage: proj.latestCommitMessage,
        latestCommitSha: proj.latestCommitSha,
        latestCommitDate: proj.latestCommitDate,
        metric: proj.metric,
        beforeState: proj.beforeState,
        afterState: proj.afterState,
        deliverables: proj.deliverables,
        featured: proj.featured,
        published: proj.published,
        sortOrder: proj.sortOrder,
        lastSyncedAt: proj.lastSyncedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await logAdminAction(
      actorUid,
      actorEmail,
      'seed_cms',
      'system',
      'global',
      'Initialized default OutLawZ Automation CMS pages, blocks, media, and projects.',
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedDefaultCmsContent');
  }
}

export async function refreshDefaultArtwork(
  actorUid: string,
  actorEmail: string,
): Promise<{ updatedItems: number }> {
  try {
    const batch = writeBatch(db);
    let updatedItems = 0;

    // 1. Sync default media library entries (preserves custom user uploads and existing createdAt)
    for (const asset of DEFAULT_MEDIA_ASSETS) {
      const ref = doc(db, 'mediaAssets', asset.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        batch.update(ref, {
          title: asset.title,
          filename: asset.filename,
          altText: asset.altText,
          url: asset.url,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          folder: asset.folder,
          source: asset.source,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          title: asset.title,
          filename: asset.filename,
          altText: asset.altText,
          url: asset.url,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          folder: asset.folder,
          source: asset.source,
          uploadedBy: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      updatedItems += 1;
    }

    // 2. Update default seeded project artwork without overwriting custom copy or deleting projects
    for (const proj of DEFAULT_PROJECTS) {
      const ref = doc(db, 'projects', proj.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        batch.update(ref, {
          imageUrl: proj.imageUrl,
          updatedAt: serverTimestamp(),
        });
        updatedItems += 1;
      }
    }

    // 3. Update hero/about single-image blocks without overwriting edited headlines/CTAs
    const blockImageTargets: Array<{
      pageId: string;
      blockId: string;
      imageUrl: string;
      imageAlt: string;
    }> = [
      {
        pageId: 'home',
        blockId: 'home-hero',
        imageUrl: ILLUST_AI_CORE,
        imageAlt: 'Metallic gold hexagonal AI core connected to live workflow automation windows',
      },
      {
        pageId: 'home',
        blockId: 'home-about-preview',
        imageUrl: ILLUST_RELIABLE_GEARS,
        imageAlt: 'Interlocking metallic gold gears representing reliable digital workflow automation',
      },
      {
        pageId: 'about',
        blockId: 'about-main',
        imageUrl: ILLUST_RELIABLE_GEARS,
        imageAlt: 'Interlocking metallic gold gears symbolizing dependable digital automation',
      },
    ];

    for (const target of blockImageTargets) {
      const ref = doc(db, 'pages', target.pageId, 'blocks', target.blockId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const existingContent = (snap.data().content as Record<string, unknown>) || {};
        batch.update(ref, {
          content: {
            ...existingContent,
            imageUrl: target.imageUrl,
            imageAlt: target.imageAlt,
          },
          updatedAt: serverTimestamp(),
        });
        updatedItems += 1;
      }
    }

    // 4. Attach process step icons on seeded process blocks
    const iconByStepNumber: Record<string, string> = {
      '01': ILLUST_PROCESS_DISCOVERY,
      '02': ILLUST_PROCESS_BLUEPRINT,
      '03': ILLUST_PROCESS_BUILD,
      '04': ILLUST_PROCESS_LAUNCH,
    };

    for (const target of [
      { pageId: 'home', blockId: 'home-process' },
      { pageId: 'process', blockId: 'process-main' },
    ]) {
      const ref = doc(db, 'pages', target.pageId, 'blocks', target.blockId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const existingContent = (snap.data().content as Record<string, unknown>) || {};
        const steps = Array.isArray(existingContent.steps)
          ? (existingContent.steps as Array<Record<string, unknown>>)
          : [];
        if (steps.length > 0) {
          const updatedSteps = steps.map((step) => {
            const num = typeof step.number === 'string' ? step.number : '';
            const icon = iconByStepNumber[num];
            return icon ? { ...step, imageUrl: icon } : step;
          });
          batch.update(ref, {
            content: {
              ...existingContent,
              steps: updatedSteps,
            },
            updatedAt: serverTimestamp(),
          });
          updatedItems += 1;
        }
      }
    }

    await batch.commit();
    await logAdminAction(
      actorUid,
      actorEmail,
      'refresh_artwork',
      'media',
      'brand_illustrations',
      `Applied updated OutLawZ obsidian-and-gold illustrations across ${updatedItems} records.`,
    );
    return { updatedItems };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'refreshDefaultArtwork');
  }
}

// ==========================================
// ADMIN CRUD: SETTINGS, NAV, GLOBAL BLOCKS
// ==========================================

export async function saveSiteSettings(
  settings: SiteSettings,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  const path = 'siteSettings/global';
  try {
    await setDoc(doc(db, 'siteSettings', 'global'), {
      brandName: settings.brandName.trim().slice(0, 80),
      fullBrandName: settings.fullBrandName.trim().slice(0, 120),
      tagline: settings.tagline.trim().slice(0, 120),
      motto: settings.motto.trim().slice(0, 80),
      email: settings.email.trim().slice(0, 200),
      whatsappNumber: settings.whatsappNumber.trim().slice(0, 32),
      whatsappDisplay: settings.whatsappDisplay.trim().slice(0, 40),
      whatsappDefaultMessage: settings.whatsappDefaultMessage.trim().slice(0, 400),
      responseTime: settings.responseTime.trim().slice(0, 80),
      githubUsername: settings.githubUsername.trim().slice(0, 80),
      logoUrl: settings.logoUrl.trim().slice(0, 500),
      bannerUrl: settings.bannerUrl.trim().slice(0, 500),
      seoTitle: settings.seoTitle.trim().slice(0, 120),
      seoDescription: settings.seoDescription.trim().slice(0, 320),
      ogImageUrl: settings.ogImageUrl.trim().slice(0, 500),
      socials: settings.socials.slice(0, 10),
      soundEffectsEnabled: Boolean(settings.soundEffectsEnabled),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(actorUid, actorEmail, 'update_settings', 'siteSettings', 'global', 'Updated global brand and SEO settings.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAllNavigation(): Promise<NavItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'navigationItems'), limit(60)));
    return snap.docs
      .map((d) => ({ ...(d.data() as NavItem), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'navigationItems');
  }
}

export async function saveNavItem(item: NavItem, actorUid: string, actorEmail: string): Promise<string> {
  const id = item.id || makeSafeId('nav');
  try {
    await setDoc(doc(db, 'navigationItems', id), {
      label: item.label.trim().slice(0, 60),
      href: item.href.trim().slice(0, 250),
      location: item.location,
      order: Number(item.order) || 1,
      visible: Boolean(item.visible),
      openInNewTab: Boolean(item.openInNewTab),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(actorUid, actorEmail, 'save_nav', 'navigationItems', id, `Saved ${item.location} link "${item.label}".`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `navigationItems/${id}`);
  }
}

export async function deleteNavItem(id: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'navigationItems', id));
    await logAdminAction(actorUid, actorEmail, 'delete_nav', 'navigationItems', id, `Removed navigation item ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `navigationItems/${id}`);
  }
}

export async function listAllGlobalBlocks(): Promise<GlobalBlock[]> {
  try {
    const snap = await getDocs(query(collection(db, 'globalBlocks'), limit(20)));
    return snap.docs.map((d) => ({ ...(d.data() as GlobalBlock), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'globalBlocks');
  }
}

export async function saveGlobalBlock(block: GlobalBlock, actorUid: string, actorEmail: string): Promise<void> {
  const id = block.id || makeSafeId('gblk');
  try {
    await setDoc(doc(db, 'globalBlocks', id), {
      key: block.key,
      title: block.title.trim().slice(0, 120),
      enabled: Boolean(block.enabled),
      headline: block.headline.trim().slice(0, 200),
      subtext: block.subtext.trim().slice(0, 500),
      primaryLabel: block.primaryLabel.trim().slice(0, 60),
      primaryHref: block.primaryHref.trim().slice(0, 200),
      secondaryLabel: block.secondaryLabel.trim().slice(0, 60),
      secondaryHref: block.secondaryHref.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(actorUid, actorEmail, 'save_global_block', 'globalBlocks', id, `Updated global ${block.key} block.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `globalBlocks/${id}`);
  }
}

// ==========================================
// ADMIN CRUD: PAGES & PAGE BLOCKS
// ==========================================

export async function listAllPages(): Promise<CmsPage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'pages'), limit(60)));
    return snap.docs
      .map((d) => ({ ...(d.data() as CmsPage), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pages');
  }
}

export async function savePage(
  page: Omit<CmsPage, 'createdAt' | 'updatedAt'> & { isNew?: boolean },
  actorUid: string,
  actorEmail: string,
): Promise<string> {
  const safeId = (page.id || page.slug || makeSafeId('page')).replace(/[^a-zA-Z0-9_-]/g, '-');
  const safeSlug = page.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);

  try {
    const ref = doc(db, 'pages', safeId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        slug: safeSlug || 'page',
        title: page.title.trim().slice(0, 140),
        navLabel: page.navLabel.trim().slice(0, 60),
        status: page.status,
        visibility: page.visibility,
        seoTitle: page.seoTitle.trim().slice(0, 120),
        seoDescription: page.seoDescription.trim().slice(0, 320),
        ogImageUrl: page.ogImageUrl.trim().slice(0, 500),
        isSystemPage: Boolean(page.isSystemPage),
        sortOrder: Number(page.sortOrder) || 10,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        slug: safeSlug || 'page',
        title: page.title.trim().slice(0, 140),
        navLabel: page.navLabel.trim().slice(0, 60),
        status: page.status,
        visibility: page.visibility,
        seoTitle: page.seoTitle.trim().slice(0, 120),
        seoDescription: page.seoDescription.trim().slice(0, 320),
        ogImageUrl: page.ogImageUrl.trim().slice(0, 500),
        isSystemPage: Boolean(page.isSystemPage),
        sortOrder: Number(page.sortOrder) || 10,
        updatedAt: serverTimestamp(),
      });
    }
    await logAdminAction(actorUid, actorEmail, 'save_page', 'pages', safeId, `Saved page "${page.title}" (${page.status}).`);
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pages/${safeId}`);
  }
}

export async function deletePage(pageId: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pages', pageId));
    await logAdminAction(actorUid, actorEmail, 'delete_page', 'pages', pageId, `Deleted page ${pageId}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pages/${pageId}`);
  }
}

export async function listPageBlocks(pageId: string): Promise<PageBlock[]> {
  try {
    const snap = await getDocs(query(collection(db, 'pages', pageId, 'blocks'), limit(80)));
    return snap.docs
      .map((d) => ({ ...(d.data() as PageBlock), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `pages/${pageId}/blocks`);
  }
}

export async function savePageBlock(
  pageId: string,
  block: PageBlock,
  actorUid: string,
  actorEmail: string,
): Promise<string> {
  const id = block.id || makeSafeId('blk');
  try {
    await setDoc(doc(db, 'pages', pageId, 'blocks', id), {
      type: block.type,
      order: Number(block.order) || 1,
      enabled: Boolean(block.enabled),
      title: block.title.trim().slice(0, 160),
      background: block.background,
      layout: block.layout.trim().slice(0, 60) || 'default',
      content: block.content || {},
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      actorUid,
      actorEmail,
      'save_block',
      'pageBlocks',
      `${pageId}/${id}`,
      `Saved ${block.type} block "${block.title}" on page ${pageId}.`,
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pages/${pageId}/blocks/${id}`);
  }
}

export async function reorderPageBlocks(
  pageId: string,
  blocks: PageBlock[],
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    blocks.forEach((blk, idx) => {
      batch.set(doc(db, 'pages', pageId, 'blocks', blk.id), {
        type: blk.type,
        order: idx + 1,
        enabled: Boolean(blk.enabled),
        title: blk.title,
        background: blk.background,
        layout: blk.layout,
        content: blk.content || {},
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    await logAdminAction(actorUid, actorEmail, 'reorder_blocks', 'pages', pageId, `Reordered ${blocks.length} blocks on ${pageId}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pages/${pageId}/blocks`);
  }
}

export async function deletePageBlock(
  pageId: string,
  blockId: string,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pages', pageId, 'blocks', blockId));
    await logAdminAction(actorUid, actorEmail, 'delete_block', 'pageBlocks', `${pageId}/${blockId}`, `Removed block ${blockId}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pages/${pageId}/blocks/${blockId}`);
  }
}

// ==========================================
// ADMIN CRUD: MEDIA LIBRARY
// ==========================================

export async function listMediaAssets(): Promise<MediaAsset[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'mediaAssets'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => ({ ...(d.data() as MediaAsset), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mediaAssets');
  }
}

export async function saveMediaAsset(
  asset: Omit<MediaAsset, 'createdAt' | 'updatedAt'>,
  actorUid: string,
  actorEmail: string,
): Promise<string> {
  const id = asset.id || makeSafeId('media');
  try {
    const ref = doc(db, 'mediaAssets', id);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        title: asset.title.trim().slice(0, 160),
        filename: asset.filename.trim().slice(0, 200),
        altText: asset.altText.trim().slice(0, 300),
        url: asset.url.trim().slice(0, 500),
        mimeType: asset.mimeType.trim().slice(0, 80),
        sizeBytes: Number(asset.sizeBytes) || 0,
        folder: asset.folder.trim().slice(0, 80) || 'General',
        source: asset.source,
        uploadedBy: actorUid.slice(0, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: asset.title.trim().slice(0, 160),
        filename: asset.filename.trim().slice(0, 200),
        altText: asset.altText.trim().slice(0, 300),
        url: asset.url.trim().slice(0, 500),
        mimeType: asset.mimeType.trim().slice(0, 80),
        sizeBytes: Number(asset.sizeBytes) || 0,
        folder: asset.folder.trim().slice(0, 80) || 'General',
        source: asset.source,
        uploadedBy: existing.data().uploadedBy || actorUid.slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    }
    await logAdminAction(actorUid, actorEmail, 'save_media', 'mediaAssets', id, `Saved media "${asset.title}".`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mediaAssets/${id}`);
  }
}

export async function deleteMediaAsset(id: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaAssets', id));
    await logAdminAction(actorUid, actorEmail, 'delete_media', 'mediaAssets', id, `Deleted media asset ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${id}`);
  }
}

// ==========================================
// ADMIN CRUD: PROJECTS, GITHUB & INTEGRATIONS
// ==========================================

export async function listAllProjects(): Promise<ProjectRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'projects'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as ProjectRecord), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
}

export async function saveProject(
  project: Omit<ProjectRecord, 'createdAt' | 'updatedAt'>,
  actorUid: string,
  actorEmail: string,
): Promise<string> {
  const id = project.id || makeSafeId('proj');
  try {
    const ref = doc(db, 'projects', id);
    const existing = await getDoc(ref);
    const payload = {
      title: project.title.trim().slice(0, 160),
      slug: project.slug.trim().slice(0, 120) || id,
      source: project.source,
      githubRepoName: project.githubRepoName.trim().slice(0, 160),
      githubFullName: project.githubFullName.trim().slice(0, 200),
      githubUrl: project.githubUrl.trim().slice(0, 400),
      liveUrl: project.liveUrl.trim().slice(0, 400),
      description: project.description.trim().slice(0, 1200),
      customDescription: project.customDescription.trim().slice(0, 1200),
      imageUrl: project.imageUrl.trim().slice(0, 500),
      category: project.category.trim().slice(0, 80) || 'Web Development',
      language: project.language.trim().slice(0, 60),
      stars: Number(project.stars) || 0,
      forks: Number(project.forks) || 0,
      latestCommitMessage: project.latestCommitMessage.trim().slice(0, 300),
      latestCommitSha: project.latestCommitSha.trim().slice(0, 64),
      latestCommitDate: project.latestCommitDate.trim().slice(0, 64),
      metric: project.metric.trim().slice(0, 200),
      beforeState: project.beforeState.trim().slice(0, 600),
      afterState: project.afterState.trim().slice(0, 600),
      deliverables: project.deliverables.slice(0, 12),
      featured: Boolean(project.featured),
      published: Boolean(project.published),
      sortOrder: Number(project.sortOrder) || 10,
      lastSyncedAt: project.lastSyncedAt.trim().slice(0, 64),
    };

    if (!existing.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
    await logAdminAction(actorUid, actorEmail, 'save_project', 'projects', id, `Saved project "${project.title}".`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `projects/${id}`);
  }
}

export async function deleteProject(id: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', id));
    await logAdminAction(actorUid, actorEmail, 'delete_project', 'projects', id, `Deleted project ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
  }
}

export async function listProjectIntegrations(): Promise<ProjectIntegration[]> {
  try {
    const snap = await getDocs(query(collection(db, 'projectIntegrations'), limit(60)));
    return snap.docs.map((d) => ({ ...(d.data() as ProjectIntegration), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projectIntegrations');
  }
}

export async function saveProjectIntegration(
  item: Omit<ProjectIntegration, 'createdAt' | 'updatedAt'>,
  actorUid: string,
  actorEmail: string,
): Promise<string> {
  const id = item.id || makeSafeId('int');
  try {
    const ref = doc(db, 'projectIntegrations', id);
    const existing = await getDoc(ref);
    const payload = {
      projectId: item.projectId.trim().slice(0, 128),
      name: item.name.trim().slice(0, 120),
      provider: item.provider.trim().slice(0, 80),
      endpointUrl: item.endpointUrl.trim().slice(0, 400),
      authHeaderType: item.authHeaderType,
      envKeyName: item.envKeyName.trim().slice(0, 80),
      webhookEnabled: Boolean(item.webhookEnabled),
      status: item.status,
      lastCheckedAt: item.lastCheckedAt.trim().slice(0, 64),
      lastResponseCode: Number(item.lastResponseCode) || 0,
    };
    if (!existing.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    }
    await logAdminAction(actorUid, actorEmail, 'save_integration', 'projectIntegrations', id, `Saved API integration "${item.name}".`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `projectIntegrations/${id}`);
  }
}

export async function deleteProjectIntegration(id: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projectIntegrations', id));
    await logAdminAction(actorUid, actorEmail, 'delete_integration', 'projectIntegrations', id, `Removed API integration ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projectIntegrations/${id}`);
  }
}

export async function listGithubSyncLogs(): Promise<GithubSyncLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'githubSyncLogs'), orderBy('checkedAt', 'desc'), limit(20)),
    );
    return snap.docs.map((d) => ({ ...(d.data() as GithubSyncLog), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'githubSyncLogs');
  }
}

export async function recordGithubSyncLog(
  username: string,
  status: 'connected' | 'error' | 'disconnected',
  reposFetched: number,
  message: string,
  checkedBy: string,
): Promise<void> {
  const id = makeSafeId('ghlog');
  try {
    await setDoc(doc(db, 'githubSyncLogs', id), {
      username: username.slice(0, 80),
      status,
      reposFetched,
      message: message.slice(0, 500),
      checkedBy: checkedBy.slice(0, 128),
      checkedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to record GitHub sync log:', error);
  }
}

// ==========================================
// ADMIN CRUD: INQUIRIES & CRM
// ==========================================

export async function listInquiries(): Promise<InquiryRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => ({ ...(d.data() as InquiryRecord), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function getInquiryById(inquiryId: string): Promise<InquiryRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'inquiries', inquiryId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as InquiryRecord), id: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `inquiries/${inquiryId}`);
  }
}

export async function updateInquiryAdmin(
  inquiry: InquiryRecord,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', inquiry.id), {
      fullName: inquiry.fullName,
      email: inquiry.email,
      phone: inquiry.phone,
      company: inquiry.company,
      serviceCategory: inquiry.serviceCategory,
      requestType: inquiry.requestType,
      relatedProjectId: inquiry.relatedProjectId,
      relatedProjectTitle: inquiry.relatedProjectTitle,
      referenceUrl: inquiry.referenceUrl,
      budget: inquiry.budget,
      timeline: inquiry.timeline,
      description: inquiry.description,
      attachmentUrl: inquiry.attachmentUrl,
      attachmentName: inquiry.attachmentName,
      status: inquiry.status,
      assignedTo: inquiry.assignedTo.slice(0, 120),
      quotationAmount: inquiry.quotationAmount.slice(0, 80),
      quotationSummary: inquiry.quotationSummary.slice(0, 1000),
      followUpDate: inquiry.followUpDate.slice(0, 40),
      emailNotificationSent: Boolean(inquiry.emailNotificationSent),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      actorUid,
      actorEmail,
      'update_inquiry',
      'inquiries',
      inquiry.id,
      `Updated inquiry from ${inquiry.fullName} to status "${inquiry.status}".`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiry.id}`);
  }
}

export async function listInquiryNotes(inquiryId: string): Promise<InquiryNote[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'inquiries', inquiryId, 'notes'), orderBy('createdAt', 'desc'), limit(50)),
    );
    return snap.docs.map((d) => ({ ...(d.data() as InquiryNote), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `inquiries/${inquiryId}/notes`);
  }
}

export async function addInquiryNote(
  inquiryId: string,
  type: 'note' | 'contact_history' | 'quote',
  body: string,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  const noteId = makeSafeId('note');
  try {
    await setDoc(doc(db, 'inquiries', inquiryId, 'notes', noteId), {
      authorUid: actorUid.slice(0, 128),
      authorEmail: actorEmail.slice(0, 200),
      type,
      body: body.trim().slice(0, 2000),
      createdAt: serverTimestamp(),
    });
    await logAdminAction(actorUid, actorEmail, 'add_inquiry_note', 'inquiries', inquiryId, `Added ${type} entry.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${inquiryId}/notes/${noteId}`);
  }
}

export async function listInquiryFollowups(inquiryId: string): Promise<InquiryFollowup[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'inquiries', inquiryId, 'followups'), orderBy('createdAt', 'desc'), limit(30)),
    );
    return snap.docs.map((d) => ({ ...(d.data() as InquiryFollowup), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `inquiries/${inquiryId}/followups`);
  }
}

export async function addInquiryFollowup(
  inquiryId: string,
  dueDate: string,
  note: string,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  const id = makeSafeId('fup');
  try {
    await setDoc(doc(db, 'inquiries', inquiryId, 'followups', id), {
      dueDate: dueDate.trim().slice(0, 40),
      note: note.trim().slice(0, 400),
      completed: false,
      createdBy: actorUid.slice(0, 128),
      createdAt: serverTimestamp(),
    });
    await logAdminAction(actorUid, actorEmail, 'add_followup', 'inquiries', inquiryId, `Scheduled follow-up for ${dueDate}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${inquiryId}/followups/${id}`);
  }
}

export async function toggleInquiryFollowup(
  inquiryId: string,
  followup: InquiryFollowup,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId, 'followups', followup.id), {
      completed: !followup.completed,
      dueDate: followup.dueDate,
      note: followup.note,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiryId}/followups/${followup.id}`);
  }
}

export async function listActivityLogs(): Promise<ActivityLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(40)),
    );
    return snap.docs.map((d) => ({ ...(d.data() as ActivityLog), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activityLogs');
  }
}
