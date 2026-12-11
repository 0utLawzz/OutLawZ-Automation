import { useState, type ChangeEvent } from 'react';
import { Check, Copy, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { deleteMediaAsset, saveMediaAsset } from '../../services/cmsService';
import type { MediaAsset } from '../../types/cms';
import { MediaFrame } from '../MediaFrame';

interface AdminMediaLibraryProps {
  assets: MediaAsset[];
  adminUid: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminMediaLibrary({
  assets,
  adminUid,
  adminEmail,
  onRefresh,
}: AdminMediaLibraryProps) {
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('All');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  // Edit state
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const [newExternalUrl, setNewExternalUrl] = useState('');
  const [newExternalTitle, setNewExternalTitle] = useState('');
  const [newExternalAlt, setNewExternalAlt] = useState('');
  const [newFolder, setNewFolder] = useState('Uploads');

  const folders = ['All', ...Array.from(new Set(assets.map((a) => a.folder || 'General')))];
  const filtered = assets.filter((a) => {
    const matchesFolder = folderFilter === 'All' || a.folder === folderFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.altText.toLowerCase().includes(q) ||
      a.filename.toLowerCase().includes(q);
    return matchesFolder && matchesSearch;
  });

  const handleUploadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/admin/media/upload', {
        method: 'POST',
        body: formData,
      });
      const json = (await res.json()) as {
        url?: string;
        filename?: string;
        originalName?: string;
        mimeType?: string;
        sizeBytes?: number;
        error?: string;
      };
      if (!res.ok || !json.url || !json.filename) {
        throw new Error(json.error || 'Upload failed.');
      }

      await saveMediaAsset(
        {
          id: '',
          title: (json.originalName || file.name).replace(/\.[^.]+$/, ''),
          filename: json.filename,
          altText: json.originalName || file.name,
          url: json.url,
          mimeType: json.mimeType || file.type,
          sizeBytes: json.sizeBytes || file.size,
          folder: newFolder || 'Uploads',
          source: 'upload',
          uploadedBy: adminUid,
        },
        adminUid,
        adminEmail,
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddExternal = async () => {
    if (!newExternalUrl.trim() || !newExternalTitle.trim()) return;
    setError('');
    try {
      await saveMediaAsset(
        {
          id: '',
          title: newExternalTitle.trim(),
          filename: newExternalUrl.split('/').pop() || 'external-image',
          altText: newExternalAlt.trim() || newExternalTitle.trim(),
          url: newExternalUrl.trim(),
          mimeType: 'image/jpeg',
          sizeBytes: 0,
          folder: newFolder || 'External',
          source: 'external',
          uploadedBy: adminUid,
        },
        adminUid,
        adminEmail,
      );
      setNewExternalUrl('');
      setNewExternalTitle('');
      setNewExternalAlt('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save external media.');
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    try {
      await saveMediaAsset(editing, adminUid, adminEmail);
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update media metadata.');
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    try {
      if (asset.source === 'upload' && asset.url.startsWith('/uploads/')) {
        const fname = asset.url.replace('/uploads/', '');
        await authFetch(`/api/admin/media/file/${encodeURIComponent(fname)}`, { method: 'DELETE' });
      }
      await deleteMediaAsset(asset.id, adminUid, adminEmail);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete media asset.');
    }
  };

  const copyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      setCopiedId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload & Register Bar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#D4A857]/20 bg-[#141214] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#F3F0EA]">
            Upload Image File
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="Folder (e.g., Portfolio)"
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload PNG / JPG / WEBP'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleUploadFile}
                className="sr-only"
              />
            </label>
          </div>
          <p className="text-xs text-[#9E9689]">
            Files are validated by MIME type, stored securely on server storage, and indexed in Firestore.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#141214] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#F3F0EA]">
            Register Image URL
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newExternalTitle}
              onChange={(e) => setNewExternalTitle(e.target.value)}
              placeholder="Asset title"
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
            <input
              type="text"
              value={newExternalAlt}
              onChange={(e) => setNewExternalAlt(e.target.value)}
              placeholder="Accessible alt text"
              className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={newExternalUrl}
              onChange={(e) => setNewExternalUrl(e.target.value)}
              placeholder="https://... or /assets/..."
              className="flex-1 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
            />
            <button
              type="button"
              onClick={handleAddExternal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4A857]/40 bg-[#0B0A0B] px-4 py-2 text-xs font-semibold text-[#D4A857] hover:bg-[#1B1814]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
          {error}
        </p>
      )}

      {/* Search & Folder Filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search media by title, filename, or alt text..."
          className="w-full max-w-sm rounded-lg border border-white/15 bg-[#141214] px-3.5 py-2 text-sm text-[#F3F0EA]"
        />
        <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-[#141214] p-1">
          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setFolderFilter(folder)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                folderFilter === folder ? 'bg-[#D4A857] text-[#0B0A0B]' : 'text-[#C8C0B4] hover:text-white'
              }`}
            >
              {folder}
            </button>
          ))}
        </div>
      </div>

      {/* Asset Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#141214] p-10 text-center text-sm text-[#9E9689]">
          No media assets match your filter. Upload an image above or initialize default CMS assets from Dashboard.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#141214]"
            >
              <div>
                <MediaFrame
                  src={asset.url}
                  alt={asset.altText || asset.title}
                  aspectClass="aspect-[16/10]"
                  className="border-0 border-b border-white/10"
                />
                <div className="p-4 space-y-1">
                  <p className="text-xs text-[#D4A857]">
                    {asset.folder} · {asset.source}
                  </p>
                  <p className="font-display text-sm font-semibold text-[#F3F0EA] truncate">
                    {asset.title}
                  </p>
                  <p className="text-xs text-[#9E9689] truncate">{asset.altText || 'No alt text'}</p>
                  <p className="font-mono text-[11px] text-[#787166] truncate">{asset.url}</p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/8 px-4 py-2.5 text-xs">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => copyUrl(asset)}
                    className="inline-flex items-center gap-1 text-[#C8C0B4] hover:text-[#D4A857]"
                  >
                    {copiedId === asset.id ? (
                      <Check className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedId === asset.id ? 'Copied' : 'Copy URL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing({ ...asset })}
                    className="text-[#C8C0B4] hover:text-[#F3F0EA]"
                  >
                    Edit
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(asset)}
                  aria-label={`Delete ${asset.title}`}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F3F0EA]">Edit Media Metadata</h3>
            <div>
              <label className="block text-xs text-[#C8C0B4]">Title / Rename</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#C8C0B4]">Alt Text</label>
              <input
                type="text"
                value={editing.altText}
                onChange={(e) => setEditing({ ...editing, altText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#C8C0B4]">Folder</label>
              <input
                type="text"
                value={editing.folder}
                onChange={(e) => setEditing({ ...editing, folder: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-sm text-[#F3F0EA]"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#C8C0B4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
