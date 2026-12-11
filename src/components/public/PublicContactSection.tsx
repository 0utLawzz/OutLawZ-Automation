import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MessageSquare,
  Paperclip,
  Send,
} from 'lucide-react';
import { playUiFeedback } from '../../lib/sound';
import { submitPublicInquiry } from '../../services/cmsService';
import {
  BUDGET_RANGES,
  INQUIRY_SERVICE_CATEGORIES,
  TIMELINE_OPTIONS,
  type ProjectRecord,
  type SiteSettings,
} from '../../types/cms';

interface PublicContactSectionProps {
  kicker: string;
  headline: string;
  subtext: string;
  settings: SiteSettings;
  projects: ProjectRecord[];
}

export function PublicContactSection({
  kicker,
  headline,
  subtext,
  settings,
  projects,
}: PublicContactSectionProps) {
  const [searchParams] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [serviceCategory, setServiceCategory] = useState<string>(INQUIRY_SERVICE_CATEGORIES[0]);
  const [requestType, setRequestType] = useState<'new_project' | 'remix_improvement'>('new_project');
  const [relatedProjectId, setRelatedProjectId] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [budget, setBudget] = useState<string>(BUDGET_RANGES[1]);
  const [timeline, setTimeline] = useState<string>(TIMELINE_OPTIONS[1]);
  const [description, setDescription] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    fullName: string;
    serviceCategory: string;
    emailDelivered: boolean;
  } | null>(null);

  useEffect(() => {
    const mode = searchParams.get('mode');
    const projId = searchParams.get('project');
    const svc = searchParams.get('service');
    if (mode === 'remix') {
      setRequestType('remix_improvement');
      setServiceCategory('Existing Project Improvement / Remix');
    }
    if (projId) {
      setRelatedProjectId(projId);
    }
    if (svc && INQUIRY_SERVICE_CATEGORIES.includes(svc as (typeof INQUIRY_SERVICE_CATEGORIES)[number])) {
      setServiceCategory(svc);
    }
  }, [searchParams]);

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setErrorMessage('');
    try {
      const formData = new FormData();
      formData.append('attachment', file);
      const res = await fetch('/api/uploads/inquiry', {
        method: 'POST',
        body: formData,
      });
      const json = (await res.json()) as { url?: string; originalName?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'File upload failed.');
      }
      setAttachmentUrl(json.url);
      setAttachmentName(json.originalName || file.name);
      playUiFeedback('success');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to upload attachment.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');

    if (fullName.trim().length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 6) {
      setErrorMessage('Please provide a WhatsApp or phone number.');
      return;
    }
    if (description.trim().length < 15) {
      setErrorMessage('Please describe your project requirements (at least 15 characters).');
      return;
    }

    const relatedProject = projects.find((p) => p.id === relatedProjectId);

    setSubmitting(true);
    try {
      const result = await submitPublicInquiry({
        fullName,
        email,
        phone,
        company,
        serviceCategory,
        requestType,
        relatedProjectId,
        relatedProjectTitle: relatedProject?.title || '',
        referenceUrl,
        budget,
        timeline,
        description,
        attachmentUrl,
        attachmentName,
        websiteHoneypot,
      });
      playUiFeedback('success');
      setSubmittedRecord({
        id: result.id,
        fullName,
        serviceCategory,
        emailDelivered: result.emailDelivered,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to submit inquiry right now. Please reach us on WhatsApp.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(settings.email);
      setCopiedEmail(true);
      playUiFeedback('click');
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    settings.whatsappDefaultMessage,
  )}`;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Direct Contact Channels */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-8">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#D4A857]">{kicker}</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-4xl">
              {headline}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#C8C0B4]">{subtext}</p>

            <div className="mt-8 space-y-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3.5 rounded-xl border border-[#D4A857]/35 bg-[#161310] p-5 transition-colors hover:border-[#D4A857]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D4A857] text-[#0B0A0B]">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-base font-semibold text-[#F3F0EA]">
                    WhatsApp Direct Chat
                  </p>
                  <p className="mt-0.5 font-mono text-sm text-[#D4A857] tabular-nums">
                    {settings.whatsappDisplay}
                  </p>
                  <p className="mt-1 text-xs text-[#A8A095]">
                    Fastest response for project discussions & remixes
                  </p>
                </div>
              </a>

              <div className="rounded-xl border border-white/10 bg-[#141214] p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4A857]/25 bg-[#0B0A0B] text-[#D4A857]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-semibold text-[#F3F0EA]">
                      Email Desk
                    </p>
                    <a
                      href={`mailto:${settings.email}`}
                      className="mt-0.5 block truncate font-mono text-sm text-[#D4A857] hover:underline"
                    >
                      {settings.email}
                    </a>
                    <p className="mt-1 text-xs text-[#A8A095]">
                      Response target: {settings.responseTime}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-1.5 text-xs font-medium text-[#E5DFD3] hover:border-[#D4A857]"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6">
            <p className="text-xs font-medium text-[#A8A095]">Official OutLawZ Profiles</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {settings.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C8C0B4] underline-offset-4 hover:text-[#D4A857] hover:underline"
                >
                  {s.label} ({s.handle})
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Right CRM Inquiry Form */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-[#D4A857]/20 bg-[#141214] p-6 sm:p-8">
            {submittedRecord ? (
              <div role="status" className="space-y-5 py-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#D4A857]" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#F3F0EA]">
                      Project Inquiry Recorded
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#C8C0B4]">
                      Thank you, {submittedRecord.fullName}. Reference ID{' '}
                      <span className="font-mono text-[#D4A857]">{submittedRecord.id}</span> has been
                      logged in our client CRM for{' '}
                      <span className="text-[#F3F0EA]">{submittedRecord.serviceCategory}</span>.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <a
                    href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                      `Hello OutLawZ, I just submitted inquiry ${submittedRecord.id} (${submittedRecord.serviceCategory}).`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>Follow Up on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setDescription('');
                      setAttachmentUrl('');
                      setAttachmentName('');
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-[#0B0A0B] px-5 py-2.5 text-sm font-medium text-[#F3F0EA] hover:border-[#D4A857]"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F3F0EA]">
                    Submit a Project Inquiry
                  </h3>
                  <p className="mt-1 text-sm text-[#A8A095]">
                    All inquiries enter our CRM directly for scoping and quotation.
                  </p>
                </div>

                {/* Honeypot spam guard */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website-hp">Leave blank</label>
                  <input
                    id="website-hp"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteHoneypot}
                    onChange={(e) => setWebsiteHoneypot(e.target.value)}
                  />
                </div>

                {/* Request Mode Segmented Control */}
                <div>
                  <span className="block text-xs font-medium text-[#DDD6CA]">Inquiry Type</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg border border-white/15 bg-[#0B0A0B] p-1">
                    <button
                      type="button"
                      onClick={() => setRequestType('new_project')}
                      className={`min-h-[38px] rounded-md px-3 text-xs font-medium transition-colors ${
                        requestType === 'new_project'
                          ? 'bg-[#D4A857] text-[#0B0A0B]'
                          : 'text-[#C8C0B4] hover:text-white'
                      }`}
                    >
                      New Solution Build
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRequestType('remix_improvement');
                        setServiceCategory('Existing Project Improvement / Remix');
                      }}
                      className={`min-h-[38px] rounded-md px-3 text-xs font-medium transition-colors ${
                        requestType === 'remix_improvement'
                          ? 'bg-[#D4A857] text-[#0B0A0B]'
                          : 'text-[#C8C0B4] hover:text-white'
                      }`}
                    >
                      Improve / Remix Existing Project
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="inq-name" className="block text-xs font-medium text-[#DDD6CA]">
                      Full Name *
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-email" className="block text-xs font-medium text-[#DDD6CA]">
                      Email Address *
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="inq-phone" className="block text-xs font-medium text-[#DDD6CA]">
                      WhatsApp / Phone Number *
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 0000000"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-company" className="block text-xs font-medium text-[#DDD6CA]">
                      Company (Optional)
                    </label>
                    <input
                      id="inq-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Business or organization"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="inq-service" className="block text-xs font-medium text-[#DDD6CA]">
                      Service Required *
                    </label>
                    <select
                      id="inq-service"
                      value={serviceCategory}
                      onChange={(e) => setServiceCategory(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4A857] focus:outline-none"
                    >
                      {INQUIRY_SERVICE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="inq-related" className="block text-xs font-medium text-[#DDD6CA]">
                      Related Portfolio / GitHub Project (Optional)
                    </label>
                    <select
                      id="inq-related"
                      value={relatedProjectId}
                      onChange={(e) => setRelatedProjectId(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4A857] focus:outline-none"
                    >
                      <option value="">None selected</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="inq-budget" className="block text-xs font-medium text-[#DDD6CA]">
                      Estimated Budget
                    </label>
                    <select
                      id="inq-budget"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4A857] focus:outline-none"
                    >
                      {BUDGET_RANGES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="inq-timeline" className="block text-xs font-medium text-[#DDD6CA]">
                      Expected Timeline
                    </label>
                    <select
                      id="inq-timeline"
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4A857] focus:outline-none"
                    >
                      {TIMELINE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="inq-ref-url" className="block text-xs font-medium text-[#DDD6CA]">
                    Reference Project / Website URL (Optional)
                  </label>
                  <input
                    id="inq-ref-url"
                    type="url"
                    value={referenceUrl}
                    onChange={(e) => setReferenceUrl(e.target.value)}
                    placeholder="https://github.com/... or https://example.com"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="inq-desc" className="block text-xs font-medium text-[#DDD6CA]">
                    Project Description *
                  </label>
                  <textarea
                    id="inq-desc"
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what you want built, automated, or improved..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="inq-file" className="block text-xs font-medium text-[#DDD6CA]">
                    Attachment (Optional — PDF, PNG, JPG, WEBP, TXT up to 5MB)
                  </label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-[#0B0A0B] px-4 py-2 text-xs font-medium text-[#E5DFD3] hover:border-[#D4A857]">
                      <Paperclip className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                      <span>{uploadingFile ? 'Uploading...' : 'Attach Specification'}</span>
                      <input
                        id="inq-file"
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt"
                        onChange={handleFileUpload}
                        className="sr-only"
                      />
                    </label>
                    {attachmentName && (
                      <span className="text-xs text-[#D4A857]">Attached: {attachmentName}</span>
                    )}
                  </div>
                </div>

                {errorMessage && (
                  <p role="alert" className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-300">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </p>
                )}

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#9E9689]">
                    Typical response: {settings.responseTime}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || uploadingFile}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-6 py-2.5 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70] disabled:opacity-60 whitespace-nowrap"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? 'Submitting...' : 'Submit Project Inquiry'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
