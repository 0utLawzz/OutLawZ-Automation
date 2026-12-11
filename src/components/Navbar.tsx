import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS, SITE_CONFIG } from '../data/siteContent';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4A857]/15 bg-[#0B0A0B]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#home"
          className="font-display text-xl font-bold tracking-tight text-[#F3F0EA] transition-colors hover:text-[#D4A857] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A0B]"
        >
          {SITE_CONFIG.brandName}
        </a>

        {/* Zone 2: Concise single-line desktop navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#C8C0B4] underline-offset-4 transition-colors duration-150 hover:text-[#F3F0EA] hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A0B]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#contact"
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0B] transition-colors duration-150 hover:bg-[#E4BC70] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A0B]"
          >
            Discuss Project
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4A857]/25 bg-[#141214] text-[#F3F0EA] transition-colors hover:border-[#D4A857]/50 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile Navigation"
          className="border-t border-[#D4A857]/15 bg-[#110F11] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#E5DFD3] transition-colors hover:bg-[#1C181B] hover:text-[#D4A857]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3">
              <a
                href="#contact"
                onClick={handleLinkClick}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#D4A857] px-4 py-2.5 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70]"
              >
                Discuss Your Project
              </a>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
