import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, GitBranch, GitCommit, Star, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { playUiFeedback } from '../../lib/sound';
import type { ProjectRecord } from '../../types/cms';
import { MediaFrame } from '../MediaFrame';
import { OUTLAWZ_EASE, RevealSection } from '../MotionPrimitives';

interface PublicPortfolioBlockProps {
  kicker: string;
  headline: string;
  subtext: string;
  projects: ProjectRecord[];
  showFeaturedOnly?: boolean;
  darkSurface?: boolean;
}

export function PublicPortfolioBlock({
  kicker,
  headline,
  subtext,
  projects,
  showFeaturedOnly = false,
  darkSurface = true,
}: PublicPortfolioBlockProps) {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [detailProject, setDetailProject] = useState<ProjectRecord | null>(null);

  const visibleProjects = useMemo(() => {
    const base = showFeaturedOnly ? projects.filter((p) => p.featured) : projects;
    if (selectedCategory === 'All') return base;
    return base.filter((p) => p.category === selectedCategory);
  }, [projects, showFeaturedOnly, selectedCategory]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    projects.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [projects]);

  const handleRemix = (project: ProjectRecord) => {
    playUiFeedback('click');
    setDetailProject(null);
    navigate(`/contact?project=${encodeURIComponent(project.id)}&mode=remix`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <RevealSection className="flex flex-col justify-between gap-6 border-b border-[#D4A857]/15 pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#D4A857]">{kicker}</p>
          <h2
            className={`mt-2 font-display text-2xl font-bold tracking-tight text-balance sm:text-4xl ${
              darkSurface ? 'text-[#F3F0EA]' : 'text-[#171416]'
            }`}
          >
            {headline}
          </h2>
          {subtext && (
            <p className={`mt-3 text-sm leading-relaxed sm:text-base ${darkSurface ? 'text-[#A8A095]' : 'text-[#544B4E]'}`}>
              {subtext}
            </p>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Filter projects by category"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[#D4A857]/25 bg-[#0B0A0B] p-1"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playUiFeedback('tab');
                  setSelectedCategory(cat);
                }}
                className={`relative min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#0B0A0B]' : 'text-[#C8C0B4] hover:text-[#F3F0EA]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="portfolio-filter-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-[#D4A857]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </RevealSection>

      {visibleProjects.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#D4A857]/20 bg-[#141214] p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#F3F0EA]">
            No published projects match this filter yet.
          </p>
          <p className="mt-2 text-sm text-[#A8A095]">
            Select another category or publish repositories from the OutLawZ Admin Console.
          </p>
        </div>
      ) : (
        <motion.div layout className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {visibleProjects.map((project) => {
              const displayDescription = project.customDescription || project.description;
              return (
                <motion.article
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.32, ease: OUTLAWZ_EASE }}
                  whileHover={{ y: -4 }}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#D4A857]/20 bg-[#141214] text-[#F3F0EA] transition-colors hover:border-[#D4A857]/55"
                >
                  <div>
                    {project.imageUrl && (
                      <MediaFrame
                        src={project.imageUrl}
                        alt={project.title}
                        aspectClass="aspect-[4/3]"
                        objectFit="contain"
                        hoverZoom
                        className="border-0 border-b border-[#D4A857]/15 bg-[#0E0D0E]"
                      />
                    )}
                  <div className="p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A095]">
                      <span>{project.category}</span>
                      {project.language && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{project.language}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{project.source === 'github' ? 'GitHub Repository' : 'Client Build'}</span>
                    </div>

                    <h3 className="mt-2.5 font-display text-xl font-semibold text-[#F3F0EA] sm:text-2xl">
                      {project.title}
                    </h3>

                    {project.metric && (
                      <p className="mt-2 font-mono text-xs font-medium text-[#D4A857] tabular-nums sm:text-sm">
                        {project.metric}
                      </p>
                    )}

                    <p className="mt-3 text-sm leading-relaxed text-[#C8C0B4]">
                      {displayDescription}
                    </p>

                    {project.source === 'github' && (
                      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-white/8 pt-3 text-xs text-[#A8A095] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                          {project.stars}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitBranch className="h-3.5 w-3.5 text-[#D4A857]" aria-hidden="true" />
                          {project.forks}
                        </span>
                        {project.latestCommitMessage && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[260px]">
                            <GitCommit className="h-3.5 w-3.5 shrink-0 text-[#D4A857]" aria-hidden="true" />
                            <span className="truncate">{project.latestCommitMessage}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 px-6 py-4 sm:px-7">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        playUiFeedback('click');
                        setDetailProject(project);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#D4A857] hover:text-[#F0D28C]"
                    >
                      <span>Project Details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1 text-xs font-medium text-[#C8C0B4] hover:text-[#F3F0EA]"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemix(project)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-[#C8C0B4] hover:text-[#D4A857]"
                  >
                    <span>Request Remix</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.article>
            );
          })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Project Showcase Modal */}
      <AnimatePresence>
        {detailProject && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="showcase-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setDetailProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.25, ease: OUTLAWZ_EASE }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 text-[#F3F0EA] sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs text-[#D4A857]">
                    {detailProject.category} · {detailProject.language || 'Full-Stack'}
                  </p>
                  <h3 id="showcase-title" className="mt-1 font-display text-xl font-bold sm:text-2xl">
                    {detailProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailProject(null)}
                  aria-label="Close project details"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#0B0A0B] text-[#C8C0B4] hover:text-white"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {detailProject.imageUrl && (
                <div className="mt-5">
                  <MediaFrame
                    src={detailProject.imageUrl}
                    alt={detailProject.title}
                    aspectClass="aspect-[4/3] max-h-[340px] w-full"
                    objectFit="contain"
                    className="rounded-lg bg-[#0E0D0E]"
                  />
                </div>
              )}

            <p className="mt-5 text-sm leading-relaxed text-[#C8C0B4] sm:text-base">
              {detailProject.customDescription || detailProject.description}
            </p>

            {(detailProject.beforeState || detailProject.afterState) && (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {detailProject.beforeState && (
                  <div className="rounded-lg border border-white/10 bg-[#0B0A0B] p-4">
                    <p className="text-xs font-semibold text-[#A8A095]">Challenge</p>
                    <p className="mt-1.5 text-sm text-[#C8C0B4]">{detailProject.beforeState}</p>
                  </div>
                )}
                {detailProject.afterState && (
                  <div className="rounded-lg border border-[#D4A857]/30 bg-[#1A1612] p-4">
                    <p className="text-xs font-semibold text-[#D4A857]">Delivered Solution</p>
                    <p className="mt-1.5 text-sm text-[#F3F0EA]">{detailProject.afterState}</p>
                  </div>
                )}
              </div>
            )}

            {detailProject.deliverables.length > 0 && (
              <div className="mt-5 border-t border-white/10 pt-4 text-xs text-[#C8C0B4]">
                <span className="font-semibold text-[#F3F0EA]">Key Deliverables: </span>
                {detailProject.deliverables.join(' · ')}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div className="flex gap-3">
                {detailProject.githubUrl && (
                  <a
                    href={detailProject.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0A0B] px-4 py-2 text-xs font-semibold text-[#F3F0EA] hover:border-[#D4A857]"
                  >
                    <span>View Source on GitHub</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {detailProject.liveUrl && (
                  <a
                    href={detailProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0A0B] px-4 py-2 text-xs font-semibold text-[#F3F0EA] hover:border-[#D4A857]"
                  >
                    <span>Live Demo</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleRemix(detailProject)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2 text-sm font-semibold text-[#0B0A0B] hover:bg-[#E4BC70]"
              >
                <span>Remix / Build Similar</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
