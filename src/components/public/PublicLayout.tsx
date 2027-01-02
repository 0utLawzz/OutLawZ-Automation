import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, MessageSquare, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getSoundPreference, playUiFeedback, setSoundPreference } from '../../lib/sound';
import type { GlobalBlock, NavItem, SiteSettings } from '../../types/cms';
import { OUTLAWZ_EASE, RevealSection, ScrollProgressBar } from '../MotionPrimitives';

interface PublicLayoutProps {
  settings: SiteSettings;
  navItems: NavItem[];
  globalBlocks: GlobalBlock[];
  hideGlobalCta?: boolean;
  children: ReactNode;
}

export function PublicLayout({
  settings,
  navItems,
  globalBlocks,
  hideGlobalCta = false,
  children,
}: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getSoundPreference());
  const location = useLocation();

  const headerLinks = navItems.filter((item) => item.location === 'header' && item.visible);
  const footerLinks = navItems.filter((item) => item.location === 'footer' && item.visible);
  const ctaBlock = globalBlocks.find((b) => b.key === 'cta' && b.enabled);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundPreference(next);
    if (next) {
      playUiFeedback('success');
    }
  };

  const renderNavLink = (item: NavItem, className: string, onClick?: () => void) => {
    const isExternal = item.href.startsWith('http://') || item.href.startsWith('https://');
    if (isExternal || item.openInNewTab) {
      return (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
          className={className}
        >
          {item.label}
        </a>
      );
    }
    return (
      <Link key={item.id} to={item.href} onClick={onClick} className={className}>
        {item.label}
      </Link>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0A0B] text-[#F3F0EA]">
      <ScrollProgressBar />
      {/* Top Bar Contract: Brand — Nav Links — Single Primary Action */}
      <header className="sticky top-0 z-40 border-b border-[#D4A857]/15 bg-[#0B0A0B]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            onClick={() => playUiFeedback('click')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
          >
            <motion.img
              src={settings.logoUrl}
              alt={settings.fullBrandName}
              whileHover={{ scale: 1.07, rotate: 2 }}
              transition={{ duration: 0.2, ease: OUTLAWZ_EASE }}
              className="h-9 w-9 shrink-0 object-contain"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#F3F0EA]">
              {settings.brandName}
            </span>
          </Link>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
            {headerLinks.map((item) => {
              const active = location.pathname === item.href;
              const isExternal = item.href.startsWith('http://') || item.href.startsWith('https://');
              const linkClass = `relative py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                active ? 'text-[#D4A857]' : 'text-[#C8C0B4] hover:text-[#F3F0EA]'
              }`;
              const underline = active ? (
                <motion.span
                  layoutId="nav-active-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#D4A857]"
                />
              ) : null;

              if (isExternal || item.openInNewTab) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playUiFeedback('tab')}
                    className={linkClass}
                  >
                    {item.label}
                    {underline}
                  </a>
                );
              }
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => playUiFeedback('tab')}
                  className={linkClass}
                >
                  {item.label}
                  {underline}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/contact"
              onClick={() => playUiFeedback('click')}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
            >
              Discuss Project
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4A857]/25 bg-[#141214] text-[#F3F0EA] md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: OUTLAWZ_EASE }}
              className="border-t border-[#D4A857]/15 bg-[#110F11] px-4 py-4 md:hidden"
            >
              <div className="flex flex-col gap-1">
                {headerLinks.map((item) =>
                  renderNavLink(
                    item,
                    'flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#E5DFD3] hover:bg-[#1C181B] hover:text-[#D4A857]',
                    () => {
                      playUiFeedback('tab');
                      setMobileOpen(false);
                    },
                  ),
                )}
                <div className="pt-3">
                  <Link
                    to="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#D4A857] px-4 py-2.5 text-sm font-semibold text-[#0B0A0B]"
                  >
                    Discuss Your Project
                  </Link>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      {/* Reusable Global CTA Block */}
      {!hideGlobalCta && ctaBlock && (
        <section className="border-t border-[#D4A857]/20 bg-[#230B10] py-14">
          <RevealSection className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-3xl">
                {ctaBlock.headline}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#E5D7D9] sm:text-base">
                {ctaBlock.subtext}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              {ctaBlock.primaryLabel && (
                <Link
                  to={ctaBlock.primaryHref || '/contact'}
                  onClick={() => playUiFeedback('click')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70] whitespace-nowrap"
                >
                  <span>{ctaBlock.primaryLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              {ctaBlock.secondaryLabel && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                    settings.whatsappDefaultMessage,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4A857]/40 bg-[#0B0A0B]/70 px-5 py-2.5 text-sm font-semibold text-[#F3F0EA] transition-colors hover:border-[#D4A857] whitespace-nowrap"
                >
                  <MessageSquare className="h-4 w-4 text-[#D4A857]" aria-hidden="true" />
                  <span>{ctaBlock.secondaryLabel}</span>
                </a>
              )}
            </div>
          </RevealSection>
        </section>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-[#D4A857]/15 bg-[#0B0A0B] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-8 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <img
                src={settings.logoUrl}
                alt={settings.fullBrandName}
                className="h-11 w-11 shrink-0 object-contain"
                referrerPolicy="no-referrer"
              />
              <div>
                <p className="font-display text-base font-bold text-[#F3F0EA]">
                  {settings.fullBrandName}
                </p>
                <p className="text-xs text-[#A8A095]">
                  {settings.tagline} · {settings.motto}
                </p>
              </div>
            </div>

            <nav aria-label="Footer Navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {footerLinks.map((item) =>
                renderNavLink(item, 'text-[#C8C0B4] transition-colors hover:text-[#D4A857]'),
              )}
              <Link to="/admin" className="text-[#9E9689] transition-colors hover:text-[#D4A857]">
                Admin Console
              </Link>
            </nav>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-4 text-xs text-[#9E9689] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {settings.fullBrandName}. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <a href={`mailto:${settings.email}`} className="hover:text-[#D4A857]">
                {settings.email}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#D4A857]"
              >
                WhatsApp {settings.whatsappDisplay}
              </a>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                className="inline-flex items-center gap-1.5 text-[#9E9689] transition-colors hover:text-[#D4A857]"
                title="Optional subtle UI click feedback (off by default)"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>UI Sound: {soundEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
