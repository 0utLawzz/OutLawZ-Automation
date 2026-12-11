import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { HERO_CONTENT } from '../data/siteContent';
import { MediaFrame } from './MediaFrame';

export function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#D4A857]/15 bg-[#0B0A0B] pt-10 pb-14 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24"
    >
      {/* Subtle architectural radial gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(127,29,29,0.22),transparent_55%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy Block */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-[#D4A857] sm:text-sm">
              {HERO_CONTENT.eyebrow}
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.25rem,4.4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#F3F0EA] text-balance">
              {HERO_CONTENT.headline}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#C8C0B4] sm:text-lg">
              {HERO_CONTENT.supportingText}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <a
                href="#services"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-6 py-3 text-sm font-semibold text-[#0B0A0B] transition-colors duration-150 hover:bg-[#E4BC70] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A0B]"
              >
                <span>{HERO_CONTENT.primaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#contact"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4A857]/35 bg-[#141214] px-6 py-3 text-sm font-semibold text-[#F3F0EA] transition-colors duration-150 hover:border-[#D4A857]/70 hover:bg-[#1B181B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A0B]"
              >
                <span>{HERO_CONTENT.secondaryCta}</span>
                <ArrowUpRight className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Studio Visual */}
          <div className="lg:col-span-6 flex">
            <MediaFrame
              src={HERO_CONTENT.heroImage}
              alt={HERO_CONTENT.heroImageAlt}
              aspectClass="aspect-[16/10] lg:aspect-auto lg:min-h-[400px] w-full"
              priority
              className="rounded-xl"
            />
          </div>
        </div>

        {/* Full-width 4-column verifiable highlights row */}
        <div className="mt-12 grid grid-cols-2 gap-4 border-t border-[#D4A857]/15 pt-8 sm:grid-cols-4 sm:gap-8">
          {HERO_CONTENT.highlights.map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="font-mono text-xl font-medium tracking-tight text-[#D4A857] tabular-nums sm:text-2xl">
                {item.value}
              </p>
              <p className="text-sm font-semibold text-[#F3F0EA]">{item.label}</p>
              <p className="text-xs text-[#9E9689]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
