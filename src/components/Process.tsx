import { useState } from 'react';
import { PROCESS_STEPS } from '../data/siteContent';

export function Process() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeStep = PROCESS_STEPS[selectedIndex];

  return (
    <section id="process" className="border-b border-[#D4A857]/15 bg-[#0B0A0B] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D4A857]/15 pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#D4A857]">Our Process</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F3F0EA] text-balance sm:text-4xl">
              How we take projects from idea to reliable operations.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#A8A095] sm:text-base">
            Structured milestones, early staging previews, and zero-surprises handovers keep every build predictable.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Interactive Step Selector List */}
          <div className="space-y-3 lg:col-span-6">
            {PROCESS_STEPS.map((step, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border p-5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                    isSelected
                      ? 'border-[#D4A857]/60 bg-[#171412]'
                      : 'border-white/10 bg-[#121012] hover:border-[#D4A857]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-lg font-semibold text-[#F3F0EA]">
                      <span className="mr-2.5 font-mono text-sm font-medium text-[#D4A857] tabular-nums">
                        {step.number}.
                      </span>
                      {step.title}
                    </h3>
                    <span className="font-mono text-xs text-[#A8A095] tabular-nums shrink-0">
                      {step.duration}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#C8C0B4]">{step.summary}</p>
                </button>
              );
            })}
          </div>

          {/* Active Stage Details Panel */}
          <div className="lg:col-span-6 flex">
            <div className="flex w-full flex-col justify-between rounded-xl border border-[#D4A857]/25 bg-[#141214] p-6 sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <span className="font-mono text-xs font-medium text-[#D4A857] tabular-nums">
                    Stage {activeStep.number} of 04
                  </span>
                  <span className="font-mono text-xs text-[#A8A095] tabular-nums">
                    Timeline: {activeStep.duration}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-2xl font-bold text-[#F3F0EA] sm:text-3xl">
                  {activeStep.title}
                </h3>

                <p className="mt-4 text-base leading-relaxed text-[#C8C0B4]">
                  {activeStep.summary}
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
                <div className="rounded-lg border border-white/8 bg-[#0B0A0B] p-4">
                  <p className="text-xs font-semibold text-[#A8A095]">What We Need From You</p>
                  <p className="mt-1.5 text-sm font-medium text-[#F3F0EA]">
                    {activeStep.clientInput}
                  </p>
                </div>
                <div className="rounded-lg border border-[#D4A857]/25 bg-[#0B0A0B] p-4">
                  <p className="text-xs font-semibold text-[#D4A857]">What You Receive</p>
                  <p className="mt-1.5 text-sm font-medium text-[#F3F0EA]">
                    {activeStep.deliverable}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
