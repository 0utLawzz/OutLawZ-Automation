import { NAV_LINKS, SITE_CONFIG } from '../data/siteContent';
import { BrandCrest } from './BrandCrest';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#D4A857]/15 bg-[#0B0A0B] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <BrandCrest className="h-10 w-10 shrink-0" />
            <div>
              <p className="font-display text-base font-bold text-[#F3F0EA]">
                {SITE_CONFIG.fullBrandName}
              </p>
              <p className="text-xs text-[#9E9689]">
                {SITE_CONFIG.motto} · {SITE_CONFIG.pillars}
              </p>
            </div>
          </div>

          <nav aria-label="Footer Navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[#C8C0B4] transition-colors hover:text-[#D4A857]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 text-xs text-[#9E9689] sm:flex-row sm:items-center">
          <p>© {year} {SITE_CONFIG.fullBrandName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <a href={`mailto:${SITE_CONFIG.email}`} className="hover:text-[#D4A857]">
              {SITE_CONFIG.email}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#D4A857]"
            >
              WhatsApp {SITE_CONFIG.whatsappDisplay}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
