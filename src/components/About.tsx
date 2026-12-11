import { ABOUT_CONTENT, SITE_CONFIG } from '../data/siteContent';
import { BrandCrest } from './BrandCrest';
import { MediaFrame } from './MediaFrame';

export function About() {
  return (
    <section id="about" className="border-b border-[#D4A857]/15 bg-[#110F11] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Photo Column */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <MediaFrame
              src={ABOUT_CONTENT.image}
              alt={ABOUT_CONTENT.imageAlt}
              aspectClass="aspect-[4/3] lg:h-full"
              className="rounded-xl"
            />
          </div>

          {/* Background & Capabilities Column */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex items-center gap-4">
              <BrandCrest className="h-12 w-12 shrink-0" />
              <div>
                <p className="text-xs font-medium tracking-wide text-[#D4A857]">
                  {ABOUT_CONTENT.kicker}
                </p>
                <p className="text-xs text-[#9E9689]">
                  {SITE_CONFIG.fullBrandName} · {SITE_CONFIG.motto}
                </p>
              </div>
            </div>

            <h2 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-4xl">
              {ABOUT_CONTENT.headline}
            </h2>

            <div className="mt-5 space-y-4 text-base leading-relaxed text-[#C8C0B4]">
              {ABOUT_CONTENT.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#D4A857]/15 pt-8 sm:grid-cols-2 sm:gap-6">
              {ABOUT_CONTENT.capabilities.map((capability) => (
                <div key={capability.title} className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-[#F3F0EA]">
                    {capability.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A8A095]">
                    {capability.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
