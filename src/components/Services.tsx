import { ArrowRight, Check } from 'lucide-react';
import { SERVICES_LIST } from '../data/siteContent';

interface ServicesProps {
  onSelectService: (serviceTitle: string) => void;
}

export function Services({ onSelectService }: ServicesProps) {
  return (
    <section id="services" className="border-b border-[#D4A857]/15 bg-[#0B0A0B] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D4A857]/15 pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#D4A857]">Services</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-4xl">
              What clients hire OutLawZ Automation to build.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#A8A095] sm:text-base">
            Focused web engineering, scripting, AI integration, and dependable technical support designed for immediate operational clarity.
          </p>
        </div>

        {/* Asymmetric bento grid: first two featured services span wider on large screens */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
          {SERVICES_LIST.map((service) => {
            const spanClass = service.featured ? 'lg:col-span-3' : 'lg:col-span-3';
            return (
              <article
                key={service.id}
                className={`flex flex-col justify-between rounded-xl border border-[#D4A857]/18 bg-[#141214] p-6 transition-colors duration-150 hover:border-[#D4A857]/45 sm:p-8 ${spanClass}`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-xl font-semibold text-[#F3F0EA] sm:text-2xl">
                      <span className="mr-2 font-mono text-sm font-medium text-[#D4A857] tabular-nums">
                        {service.number}.
                      </span>
                      {service.title}
                    </h3>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#C8C0B4] sm:text-base">
                    {service.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-white/8 pt-5">
                    {service.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-[#DDD6CA]">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A857]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-4 border-t border-white/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-relaxed text-[#9E9689]">{service.outcome}</p>
                  <button
                    type="button"
                    onClick={() => onSelectService(service.title)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 self-start text-sm font-semibold text-[#D4A857] transition-colors hover:text-[#F0D28C] whitespace-nowrap shrink-0 sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
                  >
                    <span>Inquire</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
