import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  GripVertical,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  deletePage,
  deletePageBlock,
  listPageBlocks,
  reorderPageBlocks,
  saveGlobalBlock,
  savePage,
  savePageBlock,
} from '../../services/cmsService';
import type {
  BlockBackground,
  BlockType,
  CmsPage,
  GlobalBlock,
  PageBlock,
  ProjectRecord,
  SiteSettings,
} from '../../types/cms';
import { BlockRenderer } from '../public/BlockRenderer';

interface AdminPagesBuilderProps {
  pages: CmsPage[];
  globalBlocks: GlobalBlock[];
  settings: SiteSettings;
  projects: ProjectRecord[];
  adminUid: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

const BLOCK_TYPES: Array<{ type: BlockType; label: string; defaultContent: Record<string, unknown> }> = [
  {
    type: 'hero',
    label: 'Hero Section',
    defaultContent: {
      eyebrow: 'INNOVATE. AUTOMATE. GROW.',
      headline: 'Turn Ideas Into Intelligent Digital Solutions.',
      supportingText: 'OutLawZ Automation helps businesses simplify operations.',
      primaryCtaLabel: 'Explore Our Services',
      primaryCtaHref: '/services',
      secondaryCtaLabel: 'Discuss Your Project',
      secondaryCtaHref: '/contact',
      imageUrl: '/assets/aistudio/Website_sidebar_illustration_of___fe689c5b_05ceb500.jpg',
      imageAlt: 'OutLawZ AI core & workflow interface',
    },
  },
  {
    type: 'text_image',
    label: 'Text & Image',
    defaultContent: {
      kicker: 'Section Kicker',
      headline: 'Clear operational headline',
      body: 'Describe the capability, system architecture, or business outcome here.',
      ctaLabel: 'Learn More',
      ctaHref: '/contact',
      imageUrl: '/assets/aistudio/Gears_representing_reliable_digi__d4652729_a45370aa.jpg',
      imageAlt: 'Reliable digital automation gears',
    },
  },
  {
    type: 'services_grid',
    label: 'Services Grid',
    defaultContent: {
      kicker: 'Services',
      headline: 'Core Capabilities',
      subtext: 'Web development, workflow automation, Python scripting, and AI integration.',
      items: [
        { number: '01', title: 'Custom Web Apps', summary: 'Fast responsive platforms.', outcome: 'High conversion.' },
      ],
    },
  },
  {
    type: 'portfolio_grid',
    label: 'Portfolio Grid',
    defaultContent: {
      kicker: 'Portfolio',
      headline: 'Published Projects',
      subtext: 'Synced repositories and custom client solutions.',
      showFeaturedOnly: false,
    },
  },
  {
    type: 'project_showcase',
    label: 'Project Showcase',
    defaultContent: {
      kicker: 'Featured Build',
      headline: 'Flagship Solution',
      description: 'Highlight an architecture, case study, or flagship platform.',
      imageUrl: '/assets/aistudio/OutLawZ_Automation__Innovate._Automate._Grow_cc73fb2b.png',
      imageAlt: 'OutLawZ Showcase',
      ctaLabel: 'Discuss Similar Build',
      ctaHref: '/contact',
    },
  },
  {
    type: 'statistics',
    label: 'Statistics Row',
    defaultContent: {
      items: [
        { value: '18+ hrs/wk', label: 'Time Saved', detail: 'Per automated team' },
        { value: '99.9%', label: 'Uptime', detail: 'Monitored workflows' },
      ],
    },
  },
  {
    type: 'process_steps',
    label: 'Process Steps',
    defaultContent: {
      kicker: 'Our Process',
      headline: 'Structured Delivery Milestones',
      steps: [
        {
          number: '01',
          title: 'Discovery & Audit',
          duration: 'Week 1',
          summary: 'Map tools and workflows.',
          clientInput: '45-min walkthrough',
          deliverable: 'Clear scope & blueprint',
        },
      ],
    },
  },
  {
    type: 'testimonials',
    label: 'Testimonials',
    defaultContent: {
      kicker: 'Client Outcomes',
      headline: 'Verified Business Impact',
      items: [
        { quote: 'OutLawZ simplified our daily dispatch pipeline.', author: 'Client Name', role: 'Operations Lead' },
      ],
    },
  },
  {
    type: 'cta',
    label: 'CTA Banner',
    defaultContent: {
      headline: 'Ready to automate your operations?',
      subtext: 'Start a conversation with OutLawZ Automation today.',
      primaryLabel: 'Discuss Your Project',
      primaryHref: '/contact',
      secondaryLabel: 'View Portfolio',
      secondaryHref: '/portfolio',
    },
  },
  {
    type: 'contact',
    label: 'Contact & CRM Form',
    defaultContent: {
      kicker: 'Contact',
      headline: 'Start a project inquiry',
      subtext: 'Connect via WhatsApp, email, or the inquiry form below.',
    },
  },
  {
    type: 'custom_embed',
    label: 'Custom Safe Embed / Note',
    defaultContent: {
      headline: 'Embedded Resource',
      plainTextBody: 'Optional introductory notes (scripts are stripped for security).',
      iframeUrl: '',
    },
  },
];

export function AdminPagesBuilder({
  pages,
  globalBlocks,
  settings,
  projects,
  adminUid,
  adminEmail,
  onRefresh,
}: AdminPagesBuilderProps) {
  const [selectedPageId, setSelectedPageId] = useState<string>(pages[0]?.id || 'home');
  const [pageForm, setPageForm] = useState<CmsPage | null>(pages[0] || null);
  const [blocks, setBlocks] = useState<PageBlock[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [editingBlock, setEditingBlock] = useState<PageBlock | null>(null);
  const [blockContentJson, setBlockContentJson] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  // New page modal state
  const [creatingPage, setCreatingPage] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  // Global blocks editing
  const [editingGlobal, setEditingGlobal] = useState<GlobalBlock | null>(null);

  useEffect(() => {
    const match = pages.find((p) => p.id === selectedPageId) || pages[0] || null;
    setPageForm(match ? { ...match } : null);
    if (match) {
      setLoadingBlocks(true);
      listPageBlocks(match.id)
        .then((res) => setBlocks(res))
        .catch(() => setBlocks([]))
        .finally(() => setLoadingBlocks(false));
    }
  }, [selectedPageId, pages]);

  const handleSavePage = async () => {
    if (!pageForm) return;
    setMessage('');
    await savePage(pageForm, adminUid, adminEmail);
    await onRefresh();
    setMessage(`Saved page "${pageForm.title}".`);
  };

  const handleTogglePublish = async () => {
    if (!pageForm) return;
    const nextStatus = pageForm.status === 'published' ? 'draft' : 'published';
    const updated = { ...pageForm, status: nextStatus } as CmsPage;
    setPageForm(updated);
    await savePage(updated, adminUid, adminEmail);
    await onRefresh();
    setMessage(`Page "${updated.title}" is now ${nextStatus}.`);
  };

  const handleCreatePage = async () => {
    if (!newPageTitle.trim() || !newPageSlug.trim()) return;
    const slug = newPageSlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    const createdId = await savePage(
      {
        id: slug,
        slug,
        title: newPageTitle.trim(),
        navLabel: newPageTitle.trim().slice(0, 30),
        status: 'draft',
        visibility: 'public',
        seoTitle: `${newPageTitle.trim()} | OutLawZ Automation`,
        seoDescription: `Custom CMS page: ${newPageTitle.trim()}`,
        ogImageUrl: settings.ogImageUrl,
        isSystemPage: false,
        sortOrder: pages.length + 1,
      },
      adminUid,
      adminEmail,
    );
    setCreatingPage(false);
    setNewPageTitle('');
    setNewPageSlug('');
    await onRefresh();
    setSelectedPageId(createdId);
  };

  const handleDeletePage = async () => {
    if (!pageForm || pageForm.isSystemPage) return;
    await deletePage(pageForm.id, adminUid, adminEmail);
    await onRefresh();
    setSelectedPageId('home');
  };

  const handleAddBlock = async (type: BlockType) => {
    if (!pageForm) return;
    const template = BLOCK_TYPES.find((b) => b.type === type) || BLOCK_TYPES[0];
    const newBlock: PageBlock = {
      id: '',
      type,
      order: blocks.length + 1,
      enabled: true,
      title: `${template.label} ${blocks.length + 1}`,
      background: 'obsidian',
      layout: 'default',
      content: { ...template.defaultContent },
    };
    await savePageBlock(pageForm.id, newBlock, adminUid, adminEmail);
    const updated = await listPageBlocks(pageForm.id);
    setBlocks(updated);
    setMessage(`Added ${template.label} block.`);
  };

  const handleDuplicateBlock = async (block: PageBlock) => {
    if (!pageForm) return;
    await savePageBlock(
      pageForm.id,
      {
        ...block,
        id: '',
        title: `${block.title} (Copy)`,
        order: blocks.length + 1,
      },
      adminUid,
      adminEmail,
    );
    setBlocks(await listPageBlocks(pageForm.id));
  };

  const handleToggleBlockEnabled = async (block: PageBlock) => {
    if (!pageForm) return;
    await savePageBlock(
      pageForm.id,
      { ...block, enabled: !block.enabled },
      adminUid,
      adminEmail,
    );
    setBlocks(await listPageBlocks(pageForm.id));
  };

  const handleDeleteBlock = async (blockId: string) => {
    if (!pageForm) return;
    await deletePageBlock(pageForm.id, blockId, adminUid, adminEmail);
    setBlocks(await listPageBlocks(pageForm.id));
  };

  const handleReorder = async (fromIdx: number, toIdx: number) => {
    if (!pageForm || fromIdx === toIdx || toIdx < 0 || toIdx >= blocks.length) return;
    const copy = [...blocks];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setBlocks(copy);
    await reorderPageBlocks(pageForm.id, copy, adminUid, adminEmail);
  };

  const openBlockEditor = (block: PageBlock) => {
    setEditingBlock({ ...block });
    setBlockContentJson(JSON.stringify(block.content || {}, null, 2));
  };

  const handleSaveBlockEdit = async () => {
    if (!pageForm || !editingBlock) return;
    try {
      const parsedContent = JSON.parse(blockContentJson) as Record<string, unknown>;
      await savePageBlock(
        pageForm.id,
        { ...editingBlock, content: parsedContent },
        adminUid,
        adminEmail,
      );
      setEditingBlock(null);
      setBlocks(await listPageBlocks(pageForm.id));
      setMessage(`Updated block "${editingBlock.title}".`);
    } catch {
      setMessage('Invalid JSON in block content field. Please verify formatting.');
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <p className="rounded-lg border border-[#D4A857]/40 bg-[#1A1612] px-4 py-2.5 text-xs text-[#D4A857]">
          {message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Pages + Global Blocks */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-white/10 bg-[#141214] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F3F0EA]">CMS Pages</h2>
              <button
                type="button"
                onClick={() => setCreatingPage(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#D4A857] px-3 py-1.5 text-xs font-semibold text-[#0B0A0B]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Page</span>
              </button>
            </div>

            <div className="space-y-2">
              {pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPageId(p.id)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${
                    p.id === pageForm?.id
                      ? 'border-[#D4A857] bg-[#1D1814] text-[#F3F0EA]'
                      : 'border-white/10 bg-[#0B0A0B] text-[#C8C0B4] hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{p.navLabel || p.title}</p>
                    <p className="font-mono text-[11px] text-[#9E9689] truncate">/{p.slug}</p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      p.status === 'published'
                        ? 'bg-emerald-950/70 text-emerald-300'
                        : 'bg-amber-950/70 text-amber-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Reusable Global Blocks */}
          <div className="rounded-xl border border-white/10 bg-[#141214] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#F3F0EA]">
              Reusable Global Blocks
            </h2>
            {globalBlocks.map((gb) => (
              <div
                key={gb.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0B0A0B] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[#F3F0EA]">{gb.title}</p>
                  <p className="text-[11px] text-[#9E9689]">
                    Key: {gb.key} · {gb.enabled ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingGlobal({ ...gb })}
                  className="text-xs font-semibold text-[#D4A857] hover:underline"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Page Settings & Visual Block Builder */}
        <div className="space-y-6 lg:col-span-8">
          {!pageForm ? (
            <div className="rounded-xl border border-white/10 bg-[#141214] p-10 text-center space-y-3">
              <h2 className="font-display text-lg font-bold text-[#F3F0EA]">
                No CMS Pages Found in Firestore
              </h2>
              <p className="text-xs leading-relaxed text-[#A8A095]">
                Click <strong>Initialize CMS Data</strong> from the Dashboard tab to populate the 6 default public pages, or click <strong>New Page</strong> on the left to create one from scratch.
              </p>
            </div>
          ) : (
            <>
              {/* Page Metadata & SEO Card */}
              <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F3F0EA]">
                      Page Settings: {pageForm.title}
                    </h2>
                    <p className="font-mono text-xs text-[#9E9689]">
                      Public Path: {pageForm.slug === 'home' ? '/' : `/p/${pageForm.slug}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-1.5 text-xs font-medium text-[#F3F0EA] hover:border-[#D4A857]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleTogglePublish}
                      className="inline-flex min-h-[38px] items-center rounded-lg border border-[#D4A857]/40 bg-[#0B0A0B] px-3.5 py-1.5 text-xs font-semibold text-[#D4A857]"
                    >
                      {pageForm.status === 'published' ? 'Unpublish (Move to Draft)' : 'Publish Page'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSavePage}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D4A857] px-4 py-1.5 text-xs font-semibold text-[#0B0A0B]"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Page</span>
                    </button>
                    {!pageForm.isSystemPage && (
                      <button
                        type="button"
                        onClick={handleDeletePage}
                        aria-label="Delete page"
                        className="inline-flex min-h-[38px] items-center rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Page Title</label>
                    <input
                      type="text"
                      value={pageForm.title}
                      onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Custom Slug</label>
                    <input
                      type="text"
                      value={pageForm.slug}
                      disabled={pageForm.isSystemPage}
                      onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 font-mono text-xs text-[#F3F0EA] disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Visibility</label>
                    <select
                      value={pageForm.visibility}
                      onChange={(e) =>
                        setPageForm({
                          ...pageForm,
                          visibility: e.target.value as CmsPage['visibility'],
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    >
                      <option value="public">Public</option>
                      <option value="unlisted">Unlisted (Direct URL)</option>
                      <option value="hidden">Hidden</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-[#C8C0B4]">SEO Title</label>
                    <input
                      type="text"
                      value={pageForm.seoTitle}
                      onChange={(e) => setPageForm({ ...pageForm, seoTitle: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#C8C0B4]">SEO Description</label>
                    <input
                      type="text"
                      value={pageForm.seoDescription}
                      onChange={(e) =>
                        setPageForm({ ...pageForm, seoDescription: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                  </div>
                </div>
              </div>

              {/* Visual Block Builder */}
              <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-5">
                <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F3F0EA]">
                      Visual Block Builder (Drag & Drop to Reorder)
                    </h3>
                    <p className="text-xs text-[#9E9689]">
                      Enable, disable, duplicate, edit, or reorder content blocks on this page.
                    </p>
                  </div>

                  <select
                    aria-label="Add content block"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        void handleAddBlock(e.target.value as BlockType);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg bg-[#D4A857] px-3.5 py-2 text-xs font-semibold text-[#0B0A0B]"
                  >
                    <option value="" disabled>
                      + Add Content Block
                    </option>
                    {BLOCK_TYPES.map((bt) => (
                      <option key={bt.type} value={bt.type}>
                        {bt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {loadingBlocks ? (
                  <p className="py-6 text-center text-xs text-[#9E9689]">Loading page blocks...</p>
                ) : blocks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#9E9689]">
                    No blocks on this page yet. Use "+ Add Content Block" above to build this page.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {blocks.map((block, index) => (
                      <div
                        key={block.id}
                        draggable
                        onDragStart={() => setDragIndex(index)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null) {
                            void handleReorder(dragIndex, index);
                            setDragIndex(null);
                          }
                        }}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B0A0B] p-3.5 text-xs transition-colors hover:border-[#D4A857]/40"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GripVertical className="h-4 w-4 cursor-grab text-[#787166] shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#F3F0EA] truncate">
                              {index + 1}. {block.title}
                            </p>
                            <p className="font-mono text-[11px] text-[#9E9689]">
                              Type: {block.type} · Surface: {block.background} · Layout: {block.layout}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleBlockEnabled(block)}
                            className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                              block.enabled
                                ? 'bg-[#D4A857]/20 text-[#D4A857]'
                                : 'bg-white/10 text-[#9E9689]'
                            }`}
                          >
                            {block.enabled ? 'Enabled' : 'Disabled'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openBlockEditor(block)}
                            className="rounded border border-white/15 px-2.5 py-1 text-[#F3F0EA] hover:border-[#D4A857]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateBlock(block)}
                            title="Duplicate block"
                            className="p-1 text-[#C8C0B4] hover:text-[#D4A857]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReorder(index, index - 1)}
                            disabled={index === 0}
                            title="Move up"
                            className="p-1 text-[#C8C0B4] hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReorder(index, index + 1)}
                            disabled={index === blocks.length - 1}
                            title="Move down"
                            className="p-1 text-[#C8C0B4] hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlock(block.id)}
                            title="Delete block"
                            className="p-1 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Block Content Editor Modal */}
      {editingBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-[#F3F0EA]">
                Edit Block ({editingBlock.type})
              </h3>
              <button type="button" onClick={() => setEditingBlock(null)} className="text-[#C8C0B4]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-[#C8C0B4]">Block Label</label>
                <input
                  type="text"
                  value={editingBlock.title}
                  onChange={(e) => setEditingBlock({ ...editingBlock, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">Background Surface</label>
                <select
                  value={editingBlock.background}
                  onChange={(e) =>
                    setEditingBlock({
                      ...editingBlock,
                      background: e.target.value as BlockBackground,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                >
                  <option value="obsidian">Obsidian Black (#0B0A0B)</option>
                  <option value="charcoal">Deep Charcoal (#121012)</option>
                  <option value="burgundy">Deep Burgundy (#230B10)</option>
                  <option value="offwhite">Warm Off-White (#F5F2EB)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#C8C0B4]">Layout Variant</label>
                <input
                  type="text"
                  value={editingBlock.layout}
                  onChange={(e) => setEditingBlock({ ...editingBlock, layout: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#C8C0B4]">
                Structured Block Content (JSON)
              </label>
              <textarea
                rows={12}
                value={blockContentJson}
                onChange={(e) => setBlockContentJson(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] p-3 font-mono text-xs text-[#E5DFD3]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingBlock(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#C8C0B4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBlockEdit}
                className="rounded-lg bg-[#D4A857] px-5 py-2 text-xs font-semibold text-[#0B0A0B]"
              >
                Save Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Page Modal */}
      {creatingPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F3F0EA]">Create New CMS Page</h3>
            <div>
              <label className="block text-xs text-[#C8C0B4]">Page Title</label>
              <input
                type="text"
                value={newPageTitle}
                onChange={(e) => {
                  setNewPageTitle(e.target.value);
                  if (!newPageSlug) {
                    setNewPageSlug(
                      e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                    );
                  }
                }}
                placeholder="e.g., AI Consulting"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#C8C0B4]">URL Slug</label>
              <input
                type="text"
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value)}
                placeholder="ai-consulting"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 font-mono text-sm text-[#F3F0EA]"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCreatingPage(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#C8C0B4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreatePage}
                className="rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
              >
                Create Draft Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Block Editor Modal */}
      {editingGlobal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F3F0EA]">
              Edit Global Block ({editingGlobal.key})
            </h3>
            <label className="flex items-center gap-2 text-xs text-[#F3F0EA]">
              <input
                type="checkbox"
                checked={editingGlobal.enabled}
                onChange={(e) =>
                  setEditingGlobal({ ...editingGlobal, enabled: e.target.checked })
                }
                className="accent-[#D4A857]"
              />
              <span>Enable across public site</span>
            </label>
            <input
              type="text"
              value={editingGlobal.headline}
              onChange={(e) => setEditingGlobal({ ...editingGlobal, headline: e.target.value })}
              placeholder="Headline"
              className="w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
            <textarea
              rows={3}
              value={editingGlobal.subtext}
              onChange={(e) => setEditingGlobal({ ...editingGlobal, subtext: e.target.value })}
              placeholder="Supporting text"
              className="w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={editingGlobal.primaryLabel}
                onChange={(e) =>
                  setEditingGlobal({ ...editingGlobal, primaryLabel: e.target.value })
                }
                placeholder="Primary CTA Label"
                className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
              />
              <input
                type="text"
                value={editingGlobal.primaryHref}
                onChange={(e) =>
                  setEditingGlobal({ ...editingGlobal, primaryHref: e.target.value })
                }
                placeholder="Primary CTA URL"
                className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingGlobal(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#C8C0B4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await saveGlobalBlock(editingGlobal, adminUid, adminEmail);
                  setEditingGlobal(null);
                  await onRefresh();
                }}
                className="rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
              >
                Save Global Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Publish Page Preview Modal */}
      {previewOpen && pageForm && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0A0B]">
          <div className="flex items-center justify-between border-b border-[#D4A857]/25 bg-[#141214] px-6 py-3">
            <p className="text-xs font-semibold text-[#D4A857]">
              Preview Mode · {pageForm.title} ({pageForm.status})
            </p>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857] px-4 py-1.5 text-xs font-semibold text-[#0B0A0B]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Exit Preview</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <BlockRenderer blocks={blocks} settings={settings} projects={projects} />
          </div>
        </div>
      )}
    </div>
  );
}
