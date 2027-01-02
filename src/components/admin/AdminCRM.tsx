import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Download,
  ExternalLink,
  Mail,
  MessageSquare,
  Plus,
  Save,
  Square,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import {
  addInquiryFollowup,
  addInquiryNote,
  listInquiryFollowups,
  listInquiryNotes,
  toggleInquiryFollowup,
  updateInquiryAdmin,
} from '../../services/cmsService';
import {
  INQUIRY_STATUSES,
  type InquiryFollowup,
  type InquiryNote,
  type InquiryRecord,
  type InquiryStatus,
} from '../../types/cms';

interface AdminCRMProps {
  inquiries: InquiryRecord[];
  adminUid: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminCRM({
  inquiries,
  adminUid,
  adminEmail,
  onRefresh,
}: AdminCRMProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InquiryStatus>('All');
  const [selectedId, setSelectedId] = useState<string>(inquiries[0]?.id || '');
  const [detailForm, setDetailForm] = useState<InquiryRecord | null>(inquiries[0] || null);
  const [notes, setNotes] = useState<InquiryNote[]>([]);
  const [followups, setFollowups] = useState<InquiryFollowup[]>([]);
  const [newNoteBody, setNewNoteBody] = useState('');
  const [newNoteType, setNewNoteType] = useState<'note' | 'contact_history' | 'quote'>('note');
  const [newFollowupDate, setNewFollowupDate] = useState('');
  const [newFollowupNote, setNewFollowupNote] = useState('');
  const [smtpStatus, setSmtpStatus] = useState<{ configured: boolean; smtpHost: string } | null>(null);
  const [savingMsg, setSavingMsg] = useState('');

  useEffect(() => {
    authFetch('/api/admin/notifications/status')
      .then((r) => r.json())
      .then((j) => setSmtpStatus(j as { configured: boolean; smtpHost: string }))
      .catch(() => setSmtpStatus(null));
  }, []);

  useEffect(() => {
    const match = inquiries.find((i) => i.id === selectedId) || inquiries[0] || null;
    setDetailForm(match ? { ...match } : null);
    if (match) {
      Promise.all([listInquiryNotes(match.id), listInquiryFollowups(match.id)])
        .then(([n, f]) => {
          setNotes(n);
          setFollowups(f);
        })
        .catch(() => {
          setNotes([]);
          setFollowups([]);
        });
    }
  }, [selectedId, inquiries]);

  const filtered = inquiries.filter((i) => {
    const matchesStatus = statusFilter === 'All' || i.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      i.fullName.toLowerCase().includes(q) ||
      i.email.toLowerCase().includes(q) ||
      i.company.toLowerCase().includes(q) ||
      i.serviceCategory.toLowerCase().includes(q) ||
      i.description.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleSaveDetail = async () => {
    if (!detailForm) return;
    setSavingMsg('');
    await updateInquiryAdmin(detailForm, adminUid, adminEmail);
    await onRefresh();
    setSavingMsg('Inquiry CRM record updated.');
  };

  const handleAddNote = async () => {
    if (!detailForm || !newNoteBody.trim()) return;
    await addInquiryNote(detailForm.id, newNoteType, newNoteBody, adminUid, adminEmail);
    setNewNoteBody('');
    setNotes(await listInquiryNotes(detailForm.id));
  };

  const handleAddFollowup = async () => {
    if (!detailForm || !newFollowupDate || !newFollowupNote.trim()) return;
    await addInquiryFollowup(detailForm.id, newFollowupDate, newFollowupNote, adminUid, adminEmail);
    setNewFollowupDate('');
    setNewFollowupNote('');
    setFollowups(await listInquiryFollowups(detailForm.id));
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'FullName',
      'Email',
      'Phone',
      'Company',
      'Service',
      'RequestType',
      'Budget',
      'Timeline',
      'Status',
      'Quotation',
      'AssignedTo',
    ];
    const rows = filtered.map((i) =>
      [
        i.id,
        i.fullName,
        i.email,
        i.phone,
        i.company,
        i.serviceCategory,
        i.requestType,
        i.budget,
        i.timeline,
        i.status,
        i.quotationAmount,
        i.assignedTo,
      ]
        .map((val) => `"${String(val || '').replace(/"/g, '""')}"`)
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `outlawz-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Filters & Export */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#141214] p-5 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client name, email, company, or scope..."
            className="w-full max-w-xs rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2 text-xs text-[#F3F0EA]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | InquiryStatus)}
            className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
          >
            <option value="All">All Statuses ({inquiries.length})</option>
            {INQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#9E9689]">
            SMTP Alerts:{' '}
            <strong className="text-[#D4A857]">
              {smtpStatus?.configured ? `Active (${smtpStatus.smtpHost})` : 'Env Not Configured'}
            </strong>
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4A857]/40 bg-[#0B0A0B] px-4 py-2 text-xs font-semibold text-[#D4A857] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {savingMsg && (
        <p className="rounded-lg border border-[#D4A857]/40 bg-[#1A1612] px-4 py-2 text-xs text-[#D4A857]">
          {savingMsg}
        </p>
      )}

      {inquiries.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#141214] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#F3F0EA]">
            No client inquiries yet.
          </p>
          <p className="mt-2 text-sm text-[#9E9689]">
            Submissions from the public Contact page inquiry form will appear here immediately for CRM tracking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Inquiry List */}
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  item.id === detailForm?.id
                    ? 'border-[#D4A857] bg-[#1A1612]'
                    : 'border-white/10 bg-[#141214] hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-sm font-semibold text-[#F3F0EA]">
                    {item.fullName}
                  </p>
                  <span className="rounded bg-[#0B0A0B] px-2 py-0.5 text-[11px] font-medium text-[#D4A857]">
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#C8C0B4]">{item.serviceCategory}</p>
                <p className="mt-1 text-[11px] text-[#9E9689]">
                  {item.budget} · {item.timeline}
                  {item.company ? ` · ${item.company}` : ''}
                </p>
              </button>
            ))}
          </div>

          {/* Right Inquiry Detail View */}
          <div className="lg:col-span-7">
            {detailForm && (
              <div className="rounded-xl border border-white/10 bg-[#141214] p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <p className="font-mono text-xs text-[#D4A857]">{detailForm.id}</p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#F3F0EA]">
                      {detailForm.fullName}
                    </h2>
                    <p className="text-xs text-[#A8A095]">
                      {detailForm.email} · {detailForm.phone}
                      {detailForm.company ? ` · ${detailForm.company}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`https://wa.me/${detailForm.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hello ${detailForm.fullName}, regarding your OutLawZ Automation inquiry (${detailForm.serviceCategory})...`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857] px-3 py-1.5 text-xs font-semibold text-[#0B0A0B]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>WhatsApp Client</span>
                    </a>
                    <a
                      href={`mailto:${detailForm.email}?subject=${encodeURIComponent(
                        `OutLawZ Automation — ${detailForm.serviceCategory}`,
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-1.5 text-xs text-[#F3F0EA]"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#D4A857]" />
                      <span>Email</span>
                    </a>
                  </div>
                </div>

                {/* Brief & Links */}
                <div className="rounded-lg border border-white/10 bg-[#0B0A0B] p-4 space-y-2 text-xs">
                  <p className="text-[#D4A857] font-semibold">
                    {detailForm.requestType === 'remix_improvement'
                      ? 'Existing Project Remix / Improvement'
                      : 'New Project Request'}{' '}
                    · {detailForm.serviceCategory}
                  </p>
                  <p className="text-sm leading-relaxed text-[#F3F0EA]">{detailForm.description}</p>
                  <div className="flex flex-wrap gap-4 pt-2 text-[#A8A095]">
                    <span>Budget: {detailForm.budget}</span>
                    <span>Timeline: {detailForm.timeline}</span>
                    {detailForm.relatedProjectTitle && (
                      <span>Related: {detailForm.relatedProjectTitle}</span>
                    )}
                    {detailForm.referenceUrl && (
                      <a
                        href={detailForm.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#D4A857] hover:underline"
                      >
                        <span>Reference URL</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {detailForm.attachmentUrl && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[#D4A857] hover:underline"
                        onClick={async () => {
                          try {
                            const match = detailForm.attachmentUrl.match(/^\/(?:uploads|api\/admin\/inquiries\/file)\/(inquiry_[0-9a-f-]{36}\.(?:jpg|png|webp|gif|pdf|txt))$/i);
                            if (!match) throw new Error('Attachment reference is not valid.');
                            const response = await authFetch('/api/admin/inquiries/file/' + encodeURIComponent(match[1]));
                            if (!response.ok) throw new Error('Unable to download the attachment.');
                            const url = URL.createObjectURL(await response.blob());
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = detailForm.attachmentName || match[1];
                            link.click();
                            setTimeout(() => URL.revokeObjectURL(url), 3000);
                          } catch (error) {
                            setSavingMsg(error instanceof Error ? error.message : 'Attachment unavailable.');
                          }
                        }}
                      >
                        <span>Attachment: {detailForm.attachmentName || 'Download'}</span>
                        <Download className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* CRM Status, Assignee, Quotation & Follow-up */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Pipeline Status</label>
                    <select
                      value={detailForm.status}
                      onChange={(e) =>
                        setDetailForm({
                          ...detailForm,
                          status: e.target.value as InquiryStatus,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    >
                      {INQUIRY_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Assigned Owner</label>
                    <input
                      type="text"
                      value={detailForm.assignedTo}
                      onChange={(e) =>
                        setDetailForm({ ...detailForm, assignedTo: e.target.value })
                      }
                      placeholder="e.g., OutLawZ Lead"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Quotation Amount</label>
                    <input
                      type="text"
                      value={detailForm.quotationAmount}
                      onChange={(e) =>
                        setDetailForm({ ...detailForm, quotationAmount: e.target.value })
                      }
                      placeholder="e.g., $2,500 USD"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8C0B4]">Next Follow-Up Date</label>
                    <input
                      type="date"
                      value={detailForm.followUpDate}
                      onChange={(e) =>
                        setDetailForm({ ...detailForm, followUpDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#C8C0B4]">Quotation Scope Summary</label>
                  <textarea
                    rows={2}
                    value={detailForm.quotationSummary}
                    onChange={(e) =>
                      setDetailForm({ ...detailForm, quotationSummary: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveDetail}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857] px-5 py-2 text-xs font-semibold text-[#0B0A0B]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save CRM Changes</span>
                  </button>
                </div>

                {/* Internal Notes & Contact History */}
                <div className="border-t border-white/10 pt-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-[#F3F0EA]">
                    Internal Notes & Client Contact History
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={newNoteType}
                      onChange={(e) =>
                        setNewNoteType(e.target.value as InquiryNote['type'])
                      }
                      className="rounded-lg border border-white/15 bg-[#0B0A0B] px-2.5 py-2 text-xs text-[#F3F0EA]"
                    >
                      <option value="note">Internal Note</option>
                      <option value="contact_history">Contact Log</option>
                      <option value="quote">Quotation Note</option>
                    </select>
                    <input
                      type="text"
                      value={newNoteBody}
                      onChange={(e) => setNewNoteBody(e.target.value)}
                      placeholder="Log call outcome, WhatsApp thread summary, or internal note..."
                      className="flex-1 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                    <button
                      type="button"
                      onClick={handleAddNote}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D4A857]/40 px-3 py-2 text-xs font-semibold text-[#D4A857]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {notes.map((note) => (
                      <div key={note.id} className="rounded-lg border border-white/8 bg-[#0B0A0B] p-3 text-xs">
                        <span className="font-mono text-[11px] text-[#D4A857] uppercase">
                          {note.type.replace('_', ' ')}
                        </span>
                        <span className="ml-2 text-[11px] text-[#9E9689]">{note.authorEmail}</span>
                        <p className="mt-1 text-[#DDD6CA]">{note.body}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Follow-up Reminders */}
                <div className="border-t border-white/10 pt-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-[#F3F0EA]">
                    Scheduled Follow-Ups
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="date"
                      value={newFollowupDate}
                      onChange={(e) => setNewFollowupDate(e.target.value)}
                      className="rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                    <input
                      type="text"
                      value={newFollowupNote}
                      onChange={(e) => setNewFollowupNote(e.target.value)}
                      placeholder="Follow-up action..."
                      className="flex-1 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-2 text-xs text-[#F3F0EA]"
                    />
                    <button
                      type="button"
                      onClick={handleAddFollowup}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D4A857]/40 px-3 py-2 text-xs font-semibold text-[#D4A857]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Schedule</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {followups.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={async () => {
                          await toggleInquiryFollowup(detailForm.id, f);
                          setFollowups(await listInquiryFollowups(detailForm.id));
                        }}
                        className="flex w-full items-center gap-3 rounded-lg border border-white/8 bg-[#0B0A0B] p-3 text-left text-xs"
                      >
                        {f.completed ? (
                          <CheckSquare className="h-4 w-4 text-[#D4A857] shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-[#9E9689] shrink-0" />
                        )}
                        <span className="font-mono text-[#D4A857] tabular-nums">{f.dueDate}</span>
                        <span className={f.completed ? 'line-through text-[#787166]' : 'text-[#F3F0EA]'}>
                          {f.note}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
