import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ILLUST_PROCESS_BLUEPRINT,
  ILLUST_PROCESS_BUILD,
  ILLUST_PROCESS_DISCOVERY,
  ILLUST_PROCESS_LAUNCH,
} from '../../data/cmsDefaults';
import { playUiFeedback } from '../../lib/sound';
import type { BlockBackground, PageBlock, ProjectRecord, SiteSettings } from '../../types/cms';
import { MediaFrame } from '../MediaFrame';
import {
  AmbientFloatFrame,
  HeroParallaxFrame,
  OUTLAWZ_EASE,
  RevealSection,
  StaggerGroup,
  StaggerItem,
} from '../MotionPrimitives';
import { PublicContactSection } from './PublicContactSection';
import { PublicPortfolioBlock } from './PublicPortfolioBlock';

const PROCESS_FALLBACK_ICONS: Record<string, string> = {
  '01': ILLUST_PROCESS_DISCOVERY,
  '02': ILLUST_PROCESS_BLUEPRINT,
  '03': ILLUST_PROCESS_BUILD,
  '04': ILLUST_PROCESS_LAUNCH,
};

interface BlockRendererProps {
  blocks: PageBlock[];
  settings: SiteSettings;
  projects: ProjectRecord[];
}

function getSectionClasses(bg: BlockBackground): {
  wrapper: string;
  heading: string;
  body: string;
  muted: string;
  isDark: boolean;
} {
  switch (bg) {
    case 'offwhite':
      return {
        wrapper: 'border-b border-[#0B0A0B]/10 bg-[#F5F2EB] text-[#171416] py-16 sm:py-24',
        heading: 'text-[#171416]',
        body: 'text-[#3A3336]',
        muted: 'text-[#5E5458]',
        isDark: false,
      };
    case 'burgundy':
      return {
        wrapper: 'border-b border-[#D4A857]/20 bg-[#230B10] text-[#F3F0EA] py-16 sm:py-24',
        heading: 'text-[#F3F0EA]',
        body: 'text-[#E5D7D9]',
        muted: 'text-[#C8B2B6]',
        isDark: true,
      };
    case 'charcoal':
      return {
        wrapper: 'border-b border-[#D4A857]/15 bg-[#121012] text-[#F3F0EA] py-16 sm:py-24',
        heading: 'text-[#F3F0EA]',
        body: 'text-[#C8C0B4]',
        muted: 'text-[#9E9689]',
        isDark: true,
      };
    case 'obsidian':
    default:
      return {
        wrapper: 'border-b border-[#D4A857]/15 bg-[#0B0A0B] text-[#F3F0EA] py-16 sm:py-24',
        heading: 'text-[#F3F0EA]',
        body: 'text-[#C8C0B4]',
        muted: 'text-[#9E9689]',
        isDark: true,
      };
  }
}

function str(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

export function BlockRenderer({ blocks, settings, projects }: BlockRendererProps) {
  const [selectedProcessIdx, setSelectedProcessIdx] = useState(0);

  return (
    <>
      {blocks
        .filter((b) => b.enabled)
        .map((block) => {
          const theme = getSectionClasses(block.background);
          const c = block.content || {};

          if (block.type === 'hero') {
            return (
              <section
                key={block.id}
                className="relative overflow-hidden border-b border-[#D4A857]/15 bg-[#0B0A0B] pt-12 pb-16 sm:pt-16 sm:pb-24"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(127,29,29,0.24),transparent_58%)]"
                />
                <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                    <div className="flex flex-col justify-center lg:col-span-6">
                      <motion.p
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: OUTLAWZ_EASE }}
                        className="text-xs font-medium tracking-wide text-[#D4A857] sm:text-sm"
                      >
                        {str(c.eyebrow, `${settings.tagline} · ${settings.motto}`)}
                      </motion.p>
                      <motion.h1
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.06, ease: OUTLAWZ_EASE }}
                        className="mt-4 font-display text-[clamp(2.25rem,4.3vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-[#F3F0EA] text-balance"
                      >
                        {str(c.headline, 'Turn Ideas Into Intelligent Digital Solutions.')}
                      </motion.h1>
                      <motion.p
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.52, delay: 0.14, ease: OUTLAWZ_EASE }}
                        className="mt-5 max-w-xl text-base leading-relaxed text-[#C8C0B4] sm:text-lg"
                      >
                        {str(c.supportingText)}
                      </motion.p>
                      <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.22, ease: OUTLAWZ_EASE }}
                        className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
                      >
                        <Link
                          to={str(c.primaryCtaHref, '/services')}
                          onClick={() => playUiFeedback('click')}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-6 py-3 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70] whitespace-nowrap"
                        >
                          <span>{str(c.primaryCtaLabel, 'Explore Our Services')}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link
                          to={str(c.secondaryCtaHref, '/contact')}
                          onClick={() => playUiFeedback('click')}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4A857]/35 bg-[#141214] px-6 py-3 text-sm font-semibold text-[#F3F0EA] transition-colors hover:border-[#D4A857] whitespace-nowrap"
                        >
                          <span>{str(c.secondaryCtaLabel, 'Discuss Your Project')}</span>
                          <ArrowUpRight className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
                        </Link>
                      </motion.div>
                    </div>

                    <div className="lg:col-span-6 flex items-center justify-center">
                      <HeroParallaxFrame className="w-full max-w-[460px]">
                        <MediaFrame
                          src={str(c.imageUrl, settings.bannerUrl)}
                          alt={str(c.imageAlt, settings.fullBrandName)}
                          aspectClass="aspect-square w-full"
                          objectFit="contain"
                          priority
                          className="rounded-2xl border-[#D4A857]/25 bg-[#0E0D0E] shadow-[0_24px_70px_-24px_rgba(212,168,87,0.22)]"
                        />
                      </HeroParallaxFrame>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (block.type === 'statistics') {
            const items = Array.isArray(c.items)
              ? (c.items as Array<{ value: string; label: string; detail: string }>)
              : [];
            return (
              <section key={block.id} className={`${theme.wrapper} py-12 sm:py-14`}>
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <StaggerGroup className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
                    {items.map((item) => (
                      <StaggerItem key={item.label} className="space-y-1">
                        <p className="font-mono text-xl font-medium text-[#D4A857] tabular-nums sm:text-2xl">
                          {item.value}
                        </p>
                        <p className={`text-sm font-semibold ${theme.heading}`}>{item.label}</p>
                        <p className={`text-xs ${theme.muted}`}>{item.detail}</p>
                      </StaggerItem>
                    ))}
                  </StaggerGroup>
                </div>
              </section>
            );
          }

          if (block.type === 'text_image') {
            const imageLeft = block.layout === 'image-left';
            return (
              <section key={block.id} className={theme.wrapper}>
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                    <RevealSection
                      className={`lg:col-span-5 flex ${imageLeft ? 'lg:order-1' : 'lg:order-2'}`}
                    >
                      <MediaFrame
                        src={str(c.imageUrl, settings.logoUrl)}
                        alt={str(c.imageAlt, block.title)}
                        aspectClass="aspect-square w-full"
                        objectFit="contain"
                        hoverZoom
                        className="rounded-2xl border-[#D4A857]/20 bg-[#0E0D0E] shadow-[0_20px_50px_-24px_rgba(0,0,0,0.6)]"
                      />
                    </RevealSection>
                    <RevealSection
                      delay={0.08}
                      className={`lg:col-span-7 flex flex-col justify-center ${
                        imageLeft ? 'lg:order-2' : 'lg:order-1'
                      }`}
                    >
                      {str(c.kicker) && (
                        <p className="text-xs font-medium tracking-wide text-[#9A6F26] sm:text-sm">
                          {str(c.kicker)}
                        </p>
                      )}
                      <h2
                        className={`mt-2.5 font-display text-2xl font-bold tracking-tight text-balance sm:text-4xl ${theme.heading}`}
                      >
                        {str(c.headline, block.title)}
                      </h2>
                      <p className={`mt-4 text-base leading-relaxed ${theme.body}`}>{str(c.body)}</p>
                      {str(c.ctaLabel) && (
                        <div className="mt-6">
                          <Link
                            to={str(c.ctaHref, '/contact')}
                            onClick={() => playUiFeedback('click')}
                            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                              theme.isDark
                                ? 'bg-[#D4A857] text-[#0B0A0B] hover:bg-[#E4BC70]'
                                : 'bg-[#171416] text-[#F5F2EB] hover:bg-[#2B2528]'
                            }`}
                          >
                            <span>{str(c.ctaLabel)}</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                    </RevealSection>
                  </div>
                </div>
              </section>
            );
          }

          if (block.type === 'services_grid') {
            const items = Array.isArray(c.items)
              ? (c.items as Array<{ number: string; title: string; summary: string; outcome: string }>)
              : [];
            return (
              <section key={block.id} className={theme.wrapper}>
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <RevealSection className="flex flex-col justify-between gap-6 border-b border-[#D4A857]/15 pb-8 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                      <p className="text-xs font-medium tracking-wide text-[#D4A857]">
                        {str(c.kicker, 'Services')}
                      </p>
                      <h2
                        className={`mt-2 font-display text-2xl font-bold tracking-tight text-balance sm:text-4xl ${theme.heading}`}
                      >
                        {str(c.headline, block.title)}
                      </h2>
                    </div>
                    {str(c.subtext) && (
                      <p className={`max-w-md text-sm leading-relaxed sm:text-base ${theme.muted}`}>
                        {str(c.subtext)}
                      </p>
                    )}
                  </RevealSection>

                  <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => (
                      <StaggerItem key={item.title} className="flex">
                        <motion.article
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.2, ease: OUTLAWZ_EASE }}
                          className={`flex w-full flex-col justify-between rounded-xl border p-6 transition-colors ${
                            theme.isDark
                              ? 'border-[#D4A857]/18 bg-[#141214] hover:border-[#D4A857]/45'
                              : 'border-[#171416]/12 bg-white hover:border-[#9A6F26]/45'
                          }`}
                        >
                          <div>
                            <h3 className={`font-display text-lg font-semibold ${theme.heading}`}>
                              <span className="mr-2 font-mono text-sm text-[#D4A857] tabular-nums">
                                {item.number}.
                              </span>
                              {item.title}
                            </h3>
                            <p className={`mt-3 text-sm leading-relaxed ${theme.body}`}>
                              {item.summary}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                            <span className="flex items-start gap-1.5 text-xs text-[#D4A857]">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{item.outcome}</span>
                            </span>
                            <Link
                              to={`/contact?service=${encodeURIComponent(item.title)}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4A857] hover:underline whitespace-nowrap shrink-0"
                            >
                              <span>Inquire</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </motion.article>
                      </StaggerItem>
                    ))}
                  </StaggerGroup>
                </div>
              </section>
            );
          }

          if (block.type === 'portfolio_grid') {
            return (
              <section key={block.id} className={theme.wrapper}>
                <PublicPortfolioBlock
                  kicker={str(c.kicker, 'Portfolio')}
                  headline={str(c.headline, block.title)}
                  subtext={str(c.subtext)}
                  projects={projects}
                  showFeaturedOnly={Boolean(c.showFeaturedOnly)}
                  darkSurface={theme.isDark}
                />
              </section>
            );
          }

          if (block.type === 'project_showcase') {
            return (
              <section key={block.id} className={theme.wrapper}>
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <RevealSection className="lg:col-span-7">
                      <MediaFrame
                        src={str(c.imageUrl, settings.bannerUrl)}
                        alt={str(c.imageAlt, block.title)}
                        aspectClass="aspect-[16/9]"
                        hoverZoom
                        className="rounded-xl"
                      />
                    </RevealSection>
                    <RevealSection delay={0.08} className="lg:col-span-5">
                      {str(c.kicker) && (
                        <p className="text-xs font-medium tracking-wide text-[#D4A857]">
                          {str(c.kicker)}
                        </p>
                      )}
                      <h2
                        className={`mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl ${theme.heading}`}
                      >
                        {str(c.headline, block.title)}
                      </h2>
                      <p className={`mt-4 text-sm leading-relaxed sm:text-base ${theme.body}`}>
                        {str(c.description)}
                      </p>
                      {str(c.ctaLabel) && (
                        <div className="mt-6">
                          <Link
                            to={str(c.ctaHref, '/contact')}
                            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
                          >
                            <span>{str(c.ctaLabel)}</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                    </RevealSection>
                  </div>
                </div>
              </section>
            );
          }

          if (block.type === 'process_steps') {
            const steps = Array.isArray(c.steps)
              ? (c.steps as Array<{
                  number: string;
                  title: string;
                  duration: string;
                  summary: string;
                  clientInput: string;
                  deliverable: string;
                  imageUrl?: string;
                }>)
              : [];
            const active = steps[selectedProcessIdx] || steps[0];
            const getStepIcon = (step: { number: string; imageUrl?: string }) =>
              step.imageUrl || PROCESS_FALLBACK_ICONS[step.number] || '';

            return (
              <section key={block.id} className={theme.wrapper}>
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <RevealSection className="border-b border-[#D4A857]/20 pb-8">
                    <p className="text-xs font-medium tracking-wide text-[#D4A857]">
                      {str(c.kicker, 'Our Process')}
                    </p>
                    <h2
                      className={`mt-2 font-display text-2xl font-bold tracking-tight text-balance sm:text-4xl ${theme.heading}`}
                    >
                      {str(c.headline, block.title)}
                    </h2>
                  </RevealSection>

                  {steps.length > 0 && active && (
                    <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
                      <div className="space-y-3 lg:col-span-6">
                        {steps.map((step, idx) => {
                          const isSelected = idx === selectedProcessIdx;
                          const iconUrl = getStepIcon(step);
                          return (
                            <button
                              key={step.number}
                              type="button"
                              onClick={() => {
                                playUiFeedback('tab');
                                setSelectedProcessIdx(idx);
                              }}
                              className={`relative w-full overflow-hidden rounded-xl border p-4 sm:p-5 text-left transition-colors ${
                                isSelected
                                  ? 'border-[#D4A857]/80 bg-[#0B0A0B]/85 text-[#F3F0EA]'
                                  : 'border-white/15 bg-[#0B0A0B]/40 text-[#E5DFD3] hover:border-[#D4A857]/40'
                              }`}
                            >
                              {isSelected && (
                                <motion.span
                                  layoutId={`process-active-ring-${block.id}`}
                                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-[#D4A857]"
                                />
                              )}
                              <div className="flex items-start gap-4">
                                {iconUrl && (
                                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#D4A857]/25 bg-[#0E0D0E]">
                                    <img
                                      src={iconUrl}
                                      alt=""
                                      aria-hidden="true"
                                      loading="lazy"
                                      className="h-full w-full object-contain"
                                    />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-4">
                                    <h3 className="font-display text-base font-semibold sm:text-lg">
                                      <span className="mr-2 font-mono text-sm text-[#D4A857] tabular-nums">
                                        {step.number}.
                                      </span>
                                      {step.title}
                                    </h3>
                                    <span className="font-mono text-xs text-[#D4A857] tabular-nums shrink-0">
                                      {step.duration}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-sm text-[#C8C0B4]">{step.summary}</p>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="lg:col-span-6 flex">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={active.number}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.28, ease: OUTLAWZ_EASE }}
                            className="flex w-full flex-col justify-between rounded-xl border border-[#D4A857]/30 bg-[#0B0A0B]/90 p-6 text-[#F3F0EA] sm:p-8"
                          >
                            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                              <div className="flex-1">
                                <p className="font-mono text-xs text-[#D4A857] tabular-nums">
                                  Stage {active.number} · {active.duration}
                                </p>
                                <h3 className="mt-3 font-display text-2xl font-bold">{active.title}</h3>
                                <p className="mt-3 text-base leading-relaxed text-[#C8C0B4]">
                                  {active.summary}
                                </p>
                              </div>
                              {getStepIcon(active) && (
                                <AmbientFloatFrame duration={6.2} amplitude={4} className="shrink-0">
                                  <MediaFrame
                                    src={getStepIcon(active)}
                                    alt={`${active.title} illustration`}
                                    aspectClass="aspect-square w-36 sm:w-40"
                                    objectFit="contain"
                                    className="rounded-xl border-[#D4A857]/30 bg-[#0E0D0E]"
                                  />
                                </AmbientFloatFrame>
                              )}
                            </div>

                            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
                              <div className="rounded-lg border border-white/10 bg-[#141214] p-4">
                                <p className="text-xs font-semibold text-[#A8A095]">Client Input</p>
                                <p className="mt-1 text-sm text-[#F3F0EA]">{active.clientInput}</p>
                              </div>
                              <div className="rounded-lg border border-[#D4A857]/30 bg-[#141214] p-4">
                                <p className="text-xs font-semibold text-[#D4A857]">Deliverable</p>
                                <p className="mt-1 text-sm text-[#F3F0EA]">{active.deliverable}</p>
                              </div>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (block.type === 'testimonials') {
            const items = Array.isArray(c.items)
              ? (c.items as Array<{ quote: string; author: string; role: string }>)
              : [];
            return (
              <section key={block.id} className={theme.wrapper}>
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <RevealSection>
                    <p className="text-xs font-medium tracking-wide text-[#9A6F26]">
                      {str(c.kicker, 'Client Outcomes')}
                    </p>
                    <h2 className={`mt-2 font-display text-2xl font-bold tracking-tight sm:text-4xl ${theme.heading}`}>
                      {str(c.headline, block.title)}
                    </h2>
                  </RevealSection>
                  <StaggerGroup className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                    {items.map((item) => (
                      <StaggerItem key={item.author}>
                        <blockquote
                          className={`h-full rounded-xl border p-6 ${
                            theme.isDark
                              ? 'border-[#D4A857]/20 bg-[#141214]'
                              : 'border-[#171416]/12 bg-white'
                          }`}
                        >
                          <p className={`text-base leading-relaxed ${theme.body}`}>“{item.quote}”</p>
                          <footer className="mt-4 border-t border-current/10 pt-3">
                            <p className={`text-sm font-semibold ${theme.heading}`}>{item.author}</p>
                            <p className={`text-xs ${theme.muted}`}>{item.role}</p>
                          </footer>
                        </blockquote>
                      </StaggerItem>
                    ))}
                  </StaggerGroup>
                </div>
              </section>
            );
          }

          if (block.type === 'cta') {
            return (
              <section key={block.id} className={theme.wrapper}>
                <RevealSection className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
                  <div className="max-w-2xl">
                    <h2 className={`font-display text-2xl font-bold tracking-tight sm:text-3xl ${theme.heading}`}>
                      {str(c.headline, block.title)}
                    </h2>
                    <p className={`mt-2 text-sm sm:text-base ${theme.body}`}>{str(c.subtext)}</p>
                  </div>
                  <div className="flex flex-wrap gap-3 shrink-0">
                    {str(c.primaryLabel) && (
                      <Link
                        to={str(c.primaryHref, '/contact')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
                      >
                        <span>{str(c.primaryLabel)}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                    {str(c.secondaryLabel) && (
                      <Link
                        to={str(c.secondaryHref, '/portfolio')}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-[#D4A857]/40 px-5 py-2.5 text-sm font-semibold text-[#F3F0EA] hover:border-[#D4A857]"
                      >
                        {str(c.secondaryLabel)}
                      </Link>
                    )}
                  </div>
                </RevealSection>
              </section>
            );
          }

          if (block.type === 'contact') {
            return (
              <section key={block.id} className={theme.wrapper}>
                <RevealSection>
                  <PublicContactSection
                    kicker={str(c.kicker, 'Contact')}
                    headline={str(c.headline, 'Discuss your project with OutLawZ.')}
                    subtext={str(c.subtext)}
                    settings={settings}
                    projects={projects}
                  />
                </RevealSection>
              </section>
            );
          }

          if (block.type === 'custom_embed') {
            const safeIframeUrl = str(c.iframeUrl);
            const validHttps = safeIframeUrl.startsWith('https://');
            const noteText = str(c.plainTextBody);
            return (
              <section key={block.id} className={theme.wrapper}>
                <RevealSection className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <h2 className={`font-display text-2xl font-bold ${theme.heading}`}>
                    {str(c.headline, block.title)}
                  </h2>
                  {noteText && <p className={`mt-3 text-base leading-relaxed ${theme.body}`}>{noteText}</p>}
                  {validHttps && (
                    <div className="mt-6 overflow-hidden rounded-xl border border-[#D4A857]/25 bg-[#0B0A0B]">
                      <iframe
                        src={safeIframeUrl}
                        title={block.title}
                        sandbox="allow-scripts allow-same-origin"
                        loading="lazy"
                        className="h-[420px] w-full border-0"
                      />
                    </div>
                  )}
                </RevealSection>
              </section>
            );
          }

          return null;
        })}
    </>
  );
}
