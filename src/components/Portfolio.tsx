import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Play, RotateCcw, X } from 'lucide-react';
import {
  PORTFOLIO_PROJECTS,
  type PortfolioProject,
  type ProjectCategory,
} from '../data/siteContent';
import { MediaFrame } from './MediaFrame';

interface PortfolioProps {
  onRequestSimilar: (projectTitle: string) => void;
}

const FILTER_OPTIONS: Array<'All' | ProjectCategory> = [
  'All',
  'Web Development',
  'Workflow Automation',
  'AI Operations',
];

export function Portfolio({ onRequestSimilar }: PortfolioProps) {
  const [activeFilter, setActiveFilter] = useState<'All' | ProjectCategory>('All');
  const [activeProject, setActiveProject] = useState<PortfolioProject | null>(null);
  const [simulatedStep, setSimulatedStep] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const filteredProjects =
    activeFilter === 'All'
      ? PORTFOLIO_PROJECTS
      : PORTFOLIO_PROJECTS.filter((project) => project.category === activeFilter);

  useEffect(() => {
    if (!activeProject) {
      setSimulatedStep(0);
      setIsSimulating(false);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeProject]);

  useEffect(() => {
    if (!isSimulating || !activeProject) return;
    if (simulatedStep >= activeProject.demoNodes.length) {
      setIsSimulating(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSimulatedStep((prev) => prev + 1);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [isSimulating, simulatedStep, activeProject]);

  const handleRunDemo = () => {
    setSimulatedStep(1);
    setIsSimulating(true);
  };

  return (
    <section id="portfolio" className="border-b border-[#D4A857]/15 bg-[#110F11] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D4A857]/15 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#D4A857]">Portfolio</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-4xl">
              Selected builds and workflow demonstrations.
            </h2>
          </div>

          {/* Interactive segmented filter bar */}
          <div
            role="tablist"
            aria-label="Filter portfolio projects by capability"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-[#D4A857]/20 bg-[#0B0A0B] p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = activeFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveFilter(option)}
                  className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                    isSelected
                      ? 'bg-[#D4A857] text-[#0B0A0B]'
                      : 'text-[#C8C0B4] hover:text-[#F3F0EA]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Project Grid */}
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#D4A857]/18 bg-[#141214] transition-colors duration-150 hover:border-[#D4A857]/45"
            >
              <div>
                <MediaFrame
                  src={project.image}
                  alt={project.imageAlt}
                  aspectClass="aspect-[4/3]"
                  className="border-0 border-b border-[#D4A857]/15"
                />

                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A095]">
                    <span>{project.client}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{project.year}</span>
                  </div>

                  <h3 className="mt-2.5 font-display text-xl font-semibold text-[#F3F0EA] sm:text-2xl">
                    {project.title}
                  </h3>

                  <p className="mt-2 font-mono text-xs font-medium text-[#D4A857] tabular-nums sm:text-sm">
                    {project.metric}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-[#C8C0B4] sm:text-base">
                    {project.summary}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/8 px-6 py-4 sm:px-8">
                <button
                  type="button"
                  onClick={() => {
                    setActiveProject(project);
                    setSimulatedStep(project.demoNodes.length);
                    setIsSimulating(false);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#D4A857] transition-colors hover:text-[#F0D28C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Demonstration</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRequestSimilar(project.title)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#C8C0B4] transition-colors hover:text-[#F3F0EA] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
                >
                  <span>Request Similar</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Interactive Case Study & Workflow Demonstration Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-demo-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#D4A857]/30 bg-[#141214] p-6 shadow-2xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A095]">
                  <span>{activeProject.client}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProject.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeProject.year}</span>
                </div>
                <h3
                  id="project-demo-title"
                  className="mt-1.5 font-display text-xl font-bold text-[#F3F0EA] sm:text-2xl"
                >
                  {activeProject.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close demonstration"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0B0A0B] text-[#C8C0B4] transition-colors hover:text-[#F3F0EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Before vs After operational comparison */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#0B0A0B] p-4">
                <p className="text-xs font-semibold text-[#A8A095]">Before OutLawZ</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#C8C0B4]">
                  {activeProject.beforeState}
                </p>
              </div>
              <div className="rounded-lg border border-[#D4A857]/30 bg-[#1A1612] p-4">
                <p className="text-xs font-semibold text-[#D4A857]">Automated System</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#F3F0EA]">
                  {activeProject.afterState}
                </p>
              </div>
            </div>

            {/* Interactive Workflow Execution Preview */}
            <div className="mt-6 rounded-lg border border-white/10 bg-[#0B0A0B] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#F3F0EA]">
                    Interactive Workflow Walkthrough
                  </h4>
                  <p className="text-xs text-[#9E9689]">
                    Step through the live execution chain implemented for this deployment.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRunDemo}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#D4A857]/40 bg-[#141214] px-3.5 py-1.5 text-xs font-semibold text-[#D4A857] transition-colors hover:bg-[#1E1A16] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSimulating ? 'Running Steps...' : 'Replay Flow'}</span>
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {activeProject.demoNodes.map((node, index) => {
                  const completed = index < simulatedStep;
                  return (
                    <div
                      key={node.label}
                      className={`flex flex-col justify-between gap-2 rounded-lg border p-3.5 transition-all duration-200 sm:flex-row sm:items-center ${
                        completed
                          ? 'border-[#D4A857]/40 bg-[#161310] opacity-100'
                          : 'border-white/8 bg-[#121012] opacity-55'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            completed ? 'text-[#D4A857]' : 'text-[#6B655D]'
                          }`}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#F3F0EA]">{node.label}</p>
                          <p className="text-xs text-[#A8A095]">{node.detail}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#D4A857] tabular-nums shrink-0">
                        {completed ? node.latency : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Deliverables & Action */}
            <div className="mt-6 flex flex-col justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8C0B4]">
                <span className="font-semibold text-[#F3F0EA]">Delivered:</span>
                {activeProject.deliverables.map((item, idx) => (
                  <span key={item}>
                    {item}
                    {idx < activeProject.deliverables.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const title = activeProject.title;
                  setActiveProject(null);
                  onRequestSimilar(title);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-sm font-semibold text-[#0B0A0B] transition-colors hover:bg-[#E4BC70] whitespace-nowrap shrink-0"
              >
                <span>Build Something Similar</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
