import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { deleteNavItem, saveNavItem, saveSiteSettings } from '../../services/cmsService';
import type { NavItem, SiteSettings } from '../../types/cms';

interface AdminNavigationSettingsProps {
  settings: SiteSettings;
  navItems: NavItem[];
  adminUid: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminNavigationSettings({
  settings,
  navItems,
  adminUid,
  adminEmail,
  onRefresh,
}: AdminNavigationSettingsProps) {
  const [formSettings, setFormSettings] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // New nav item form
  const [newLabel, setNewLabel] = useState('');
  const [newHref, setNewHref] = useState('/');
  const [newLocation, setNewLocation] = useState<'header' | 'footer'>('header');
  const [newTab, setNewTab] = useState(false);

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setStatusMessage('');
    try {
      await saveSiteSettings(formSettings, adminUid, adminEmail);
      await onRefresh();
      setStatusMessage('Global site settings and SEO defaults saved.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddNav = async () => {
    if (!newLabel.trim() || !newHref.trim()) return;
    const siblingCount = navItems.filter((n) => n.location === newLocation).length;
    await saveNavItem(
      {
        id: '',
        label: newLabel.trim(),
        href: newHref.trim(),
        location: newLocation,
        order: siblingCount + 1,
        visible: true,
        openInNewTab: newTab,
      },
      adminUid,
      adminEmail,
    );
    setNewLabel('');
    setNewHref('/');
    await onRefresh();
  };

  const handleMoveNav = async (item: NavItem, direction: -1 | 1) => {
    const group = navItems
      .filter((n) => n.location === item.location)
      .sort((a, b) => a.order - b.order);
    const idx = group.findIndex((n) => n.id === item.id);
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= group.length) return;
    const other = group[swapIdx];
    await saveNavItem({ ...item, order: other.order }, adminUid, adminEmail);
    await saveNavItem({ ...other, order: item.order }, adminUid, adminEmail);
    await onRefresh();
  };

  const handleToggleVisible = async (item: NavItem) => {
    await saveNavItem({ ...item, visible: !item.visible }, adminUid, adminEmail);
    await onRefresh();
  };

  const handleDeleteNav = async (id: string) => {
    await deleteNavItem(id, adminUid, adminEmail);
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Navigation Manager */}
      <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
            Header & Footer Navigation Management
          </h2>
          <p className="mt-1 text-xs text-[#A8A095]">
            Add, reorder, hide, or remove links shown in the public navigation bar and footer.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Label (e.g., Solutions)"
            className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
          />
          <input
            type="text"
            value={newHref}
            onChange={(e) => setNewHref(e.target.value)}
            placeholder="Path or URL (/p/slug)"
            className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
          />
          <select
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value as 'header' | 'footer')}
            className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
          >
            <option value="header">Header Menu</option>
            <option value="footer">Footer Menu</option>
          </select>
          <label className="flex items-center gap-2 text-xs text-[#C8C0B4]">
            <input
              type="checkbox"
              checked={newTab}
              onChange={(e) => setNewTab(e.target.checked)}
              className="accent-[#D4A857]"
            />
            <span>New Tab</span>
          </label>
          <button
            type="button"
            onClick={handleAddNav}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Link</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {(['header', 'footer'] as const).map((loc) => {
            const list = navItems
              .filter((n) => n.location === loc)
              .sort((a, b) => a.order - b.order);
            return (
              <div key={loc} className="rounded-lg border border-white/10 bg-[#0B0A0B] p-4">
                <h3 className="font-display text-sm font-semibold text-[#D4A857] capitalize">
                  {loc} Links ({list.length})
                </h3>
                <div className="mt-3 space-y-2">
                  {list.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#141214] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#F3F0EA] truncate">{item.label}</p>
                        <p className="font-mono text-[11px] text-[#9E9689] truncate">{item.href}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleVisible(item)}
                          className={`rounded px-2 py-1 text-[11px] ${
                            item.visible
                              ? 'bg-[#D4A857]/20 text-[#D4A857]'
                              : 'bg-white/10 text-[#9E9689]'
                          }`}
                        >
                          {item.visible ? 'Visible' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveNav(item, -1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="p-1 text-[#C8C0B4] hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveNav(item, 1)}
                          disabled={idx === list.length - 1}
                          aria-label="Move down"
                          className="p-1 text-[#C8C0B4] hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNav(item.id)}
                          aria-label={`Delete ${item.label}`}
                          className="p-1 text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Global Content Settings */}
      <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F3F0EA]">
              Global Brand, Contact & SEO Settings
            </h2>
            <p className="mt-1 text-xs text-[#A8A095]">
              Update OutLawZ contact details, brand assets, social links, and default SEO metadata.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={savingSettings}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2 text-xs font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{savingSettings ? 'Saving...' : 'Save Global Settings'}</span>
          </button>
        </div>

        {statusMessage && (
          <p className="rounded-lg border border-[#D4A857]/40 bg-[#1A1612] px-4 py-2 text-xs text-[#D4A857]">
            {statusMessage}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs text-[#C8C0B4]">Short Brand Name</label>
            <input
              type="text"
              value={formSettings.brandName}
              onChange={(e) => setFormSettings({ ...formSettings, brandName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">Full Brand Name</label>
            <input
              type="text"
              value={formSettings.fullBrandName}
              onChange={(e) => setFormSettings({ ...formSettings, fullBrandName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">Primary Tagline</label>
            <input
              type="text"
              value={formSettings.tagline}
              onChange={(e) => setFormSettings({ ...formSettings, tagline: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">Secondary Motto</label>
            <input
              type="text"
              value={formSettings.motto}
              onChange={(e) => setFormSettings({ ...formSettings, motto: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">Contact Email</label>
            <input
              type="email"
              value={formSettings.email}
              onChange={(e) => setFormSettings({ ...formSettings, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">WhatsApp Number (Digits Only)</label>
            <input
              type="text"
              value={formSettings.whatsappNumber}
              onChange={(e) => setFormSettings({ ...formSettings, whatsappNumber: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">WhatsApp Display</label>
            <input
              type="text"
              value={formSettings.whatsappDisplay}
              onChange={(e) => setFormSettings({ ...formSettings, whatsappDisplay: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">GitHub Username</label>
            <input
              type="text"
              value={formSettings.githubUsername}
              onChange={(e) => setFormSettings({ ...formSettings, githubUsername: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">Logo Asset URL</label>
            <input
              type="text"
              value={formSettings.logoUrl}
              onChange={(e) => setFormSettings({ ...formSettings, logoUrl: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-[#C8C0B4]">Default SEO Title</label>
            <input
              type="text"
              value={formSettings.seoTitle}
              onChange={(e) => setFormSettings({ ...formSettings, seoTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#C8C0B4]">Default Social Share (OG) Image URL</label>
            <input
              type="text"
              value={formSettings.ogImageUrl}
              onChange={(e) => setFormSettings({ ...formSettings, ogImageUrl: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#C8C0B4]">Default SEO Description</label>
          <textarea
            rows={2}
            value={formSettings.seoDescription}
            onChange={(e) => setFormSettings({ ...formSettings, seoDescription: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
          />
        </div>
      </div>
    </div>
  );
}
