import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react';
import { SERVICES_LIST, SITE_CONFIG } from '../data/siteContent';

interface ContactProps {
  preselectedService: string;
  preselectedNote: string;
}

interface FormState {
  name: string;
  email: string;
  company: string;
  service: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function Contact({ preselectedService, preselectedNote }: ContactProps) {
  const [formData, setFormData] = useState<FormState>({
    name: '',
    email: '',
    company: '',
    service: SERVICES_LIST[0].title,
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedData, setSubmittedData] = useState<FormState | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (preselectedService) {
      setFormData((prev) => ({ ...prev, service: preselectedService }));
    }
  }, [preselectedService]);

  useEffect(() => {
    if (preselectedNote) {
      setFormData((prev) => ({ ...prev, message: preselectedNote }));
    }
  }, [preselectedNote]);

  const validate = (data: FormState): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!data.name.trim() || data.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(data.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!data.message.trim() || data.message.trim().length < 15) {
      nextErrors.message = 'Please share a brief description of your project (at least 15 characters).';
    }
    return nextErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }
    setSubmittedData({ ...formData });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const buildWhatsappUrl = (customText?: string) => {
    const text = encodeURIComponent(customText || SITE_CONFIG.whatsappDefaultMessage);
    return `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${text}`;
  };

  const buildMailtoUrl = (data: FormState) => {
    const subject = encodeURIComponent(
      `Project Inquiry: ${data.service} – ${data.name}${data.company ? ` (${data.company})` : ''}`
    );
    const body = encodeURIComponent(
      `Name: ${data.name}\nEmail: ${data.email}\nCompany: ${data.company || 'N/A'}\nService: ${data.service}\n\nProject Details:\n${data.message}`
    );
    return `mailto:${SITE_CONFIG.email}?subject=${subject}&body=${body}`;
  };

  return (
    <section id="contact" className="bg-[#110F11] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Direct Channels (WhatsApp + Email) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#D4A857]">Contact</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-4xl">
                Start a conversation with OutLawZ.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#C8C0B4]">
                Reach out directly on WhatsApp for fast project questions, email our engineering desk, or send your brief using the inquiry form.
              </p>

              {/* Direct Channel Cards */}
              <div className="mt-8 space-y-4">
                <a
                  href={buildWhatsappUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-4 rounded-xl border border-[#D4A857]/35 bg-[#161310] p-5 transition-colors hover:border-[#D4A857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D4A857] text-[#0B0A0B]">
                      <MessageSquare className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-display text-base font-semibold text-[#F3F0EA]">
                        WhatsApp Direct Chat
                      </p>
                      <p className="mt-0.5 font-mono text-sm text-[#D4A857] tabular-nums">
                        {SITE_CONFIG.whatsappDisplay}
                      </p>
                      <p className="mt-1 text-xs text-[#A8A095]">
                        Message directly for quick scoping & estimates
                      </p>
                    </div>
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
                        href={`mailto:${SITE_CONFIG.email}`}
                        className="mt-0.5 block truncate font-mono text-sm text-[#D4A857] hover:underline"
                      >
                        {SITE_CONFIG.email}
                      </a>
                      <p className="mt-1 text-xs text-[#A8A095]">
                        Replies typically {SITE_CONFIG.responseTime.toLowerCase()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label="Copy email address"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0A0B] px-3 py-1.5 text-xs font-medium text-[#E5DFD3] transition-colors hover:border-[#D4A857]/50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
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
              <p className="text-xs font-medium text-[#A8A095]">Official Channels</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {SITE_CONFIG.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C8C0B4] underline-offset-4 transition-colors hover:text-[#D4A857] hover:underline"
                  >
                    {social.label} ({social.handle})
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#D4A857]/20 bg-[#141214] p-6 sm:p-8">
              {submittedData ? (
                <div role="status" className="space-y-6 py-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#D4A857]" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#F3F0EA]">
                        Inquiry Prepared Successfully
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#C8C0B4]">
                        Thank you, {submittedData.name}. Your project brief for{' '}
                        <span className="font-medium text-[#F3F0EA]">{submittedData.service}</span>{' '}
                        is ready. Send it immediately via WhatsApp or Email below to open a direct thread with our team.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#0B0A0B] p-4 text-sm text-[#C8C0B4] space-y-1.5">
                    <p>
                      <span className="text-[#9E9689]">From:</span> {submittedData.name} ({submittedData.email})
                    </p>
                    {submittedData.company && (
                      <p>
                        <span className="text-[#9E9689]">Company:</span> {submittedData.company}
                      </p>
                    )}
                    <p>
                      <span className="text-[#9E9689]">Service:</span> {submittedData.service}
                    </p>
                    <p className="pt-1 text-[#F3F0EA]">{submittedData.message}</p>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <a
                      href={buildWhatsappUrl(
                        `Hello OutLawZ Automation, I am ${submittedData.name}${
                          submittedData.company ? ` from ${submittedData.company}` : ''
                        } (${submittedData.email}). I am interested in ${submittedData.service}.\n\nProject Details: ${submittedData.message}`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70]"
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      <span>Send via WhatsApp</span>
                    </a>
                    <a
                      href={buildMailtoUrl(submittedData)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#D4A857]/35 bg-[#0B0A0B] px-5 py-2.5 text-sm font-semibold text-[#F3F0EA] transition-colors hover:border-[#D4A857]/70"
                    >
                      <Mail className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
                      <span>Send via Email App</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedData(null);
                      setFormData({
                        name: '',
                        email: '',
                        company: '',
                        service: SERVICES_LIST[0].title,
                        message: '',
                      });
                    }}
                    className="text-xs font-medium text-[#A8A095] underline-offset-4 hover:text-[#F3F0EA] hover:underline"
                  >
                    Submit another inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F3F0EA]">
                      Project Inquiry Form
                    </h3>
                    <p className="mt-1 text-sm text-[#A8A095]">
                      Tell us what you want to automate or build and we will reply with a clear next step.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-medium text-[#DDD6CA]">
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => {
                          setFormData({ ...formData, name: e.target.value });
                          if (errors.name) setErrors({ ...errors, name: undefined });
                        }}
                        placeholder="Alex Morgan"
                        aria-invalid={Boolean(errors.name)}
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none focus:ring-1 focus:ring-[#D4A857]"
                      />
                      {errors.name && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-400">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.name}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#DDD6CA]">
                        Work Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => {
                          setFormData({ ...formData, email: e.target.value });
                          if (errors.email) setErrors({ ...errors, email: undefined });
                        }}
                        placeholder="alex@company.com"
                        aria-invalid={Boolean(errors.email)}
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none focus:ring-1 focus:ring-[#D4A857]"
                      />
                      {errors.email && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-400">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-company" className="block text-xs font-medium text-[#DDD6CA]">
                        Company / Organization
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        placeholder="Optional"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none focus:ring-1 focus:ring-[#D4A857]"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-service" className="block text-xs font-medium text-[#DDD6CA]">
                        Primary Service Needed
                      </label>
                      <select
                        id="contact-service"
                        value={formData.service}
                        onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4A857] focus:outline-none focus:ring-1 focus:ring-[#D4A857]"
                      >
                        {SERVICES_LIST.map((service) => (
                          <option key={service.id} value={service.title}>
                            {service.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-medium text-[#DDD6CA]">
                      Project Brief *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      value={formData.message}
                      onChange={(e) => {
                        setFormData({ ...formData, message: e.target.value });
                        if (errors.message) setErrors({ ...errors, message: undefined });
                      }}
                      placeholder="Describe the workflow, website, or AI tool you want to build and your target timeline..."
                      aria-invalid={Boolean(errors.message)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0B] px-3.5 py-2.5 text-sm text-[#F3F0EA] placeholder:text-[#6B655D] focus:border-[#D4A857] focus:outline-none focus:ring-1 focus:ring-[#D4A857]"
                    />
                    {errors.message && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-400">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.message}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#9E9689]">
                      Typical response: {SITE_CONFIG.responseTime.toLowerCase()}
                    </p>
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-6 py-2.5 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141214]"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Submit Inquiry</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
