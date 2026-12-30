import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface PreviewStep {
  id: string;
  num: string;
  label: string;
  phase: string;
  title: string;
  summary: string;
  accent: string;
  glow: string;
  icon: typeof FileText;
  fields: Array<{ k: string; v: string; tone?: 'sky' | 'emerald' | 'amber' | 'neutral' }>;
}

const PREVIEW_STEPS: PreviewStep[] = [
  {
    id: 'intake',
    num: '01',
    label: 'Case Intake',
    phase: 'Incoming Report',
    title: 'Hospital Safety Report Logged',
    summary: 'Student opens a synthetic source document and extracts core clinical identifiers.',
    accent: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.24)',
    icon: FileText,
    fields: [
      { k: 'Case ID', v: 'ICSR-SYN-2026-041', tone: 'sky' },
      { k: 'Suspect Drug', v: 'Metoprolol Tartrate 50 mg', tone: 'neutral' },
      { k: 'Reported Event', v: 'Severe Bradycardia (42 bpm)', tone: 'amber' },
      { k: 'Reporter Type', v: 'Hospital Physician (HCP)', tone: 'neutral' },
    ],
  },
  {
    id: 'validity',
    num: '02',
    label: '4-Fact Check',
    phase: 'Validity Gate',
    title: 'ICH E2B Minimum Criteria Verified',
    summary: 'Confirm all 4 mandatory pillars before routing the case for processing.',
    accent: '#34D399',
    glow: 'rgba(52, 211, 153, 0.24)',
    icon: CheckCircle2,
    fields: [
      { k: '1. Patient', v: '58 y/o Male · Identified', tone: 'emerald' },
      { k: '2. Reporter', v: 'Dr. R. Rao · Verified HCP', tone: 'emerald' },
      { k: '3. Suspect Drug', v: 'Metoprolol · Oral OD', tone: 'emerald' },
      { k: '4. Adverse Event', v: 'Bradycardia · Serious', tone: 'emerald' },
    ],
  },
  {
    id: 'seriousness',
    num: '03',
    label: 'Day Zero & SLA',
    phase: 'Regulatory Clock',
    title: 'Seriousness & Deadline Locked',
    summary: 'Classify ICH seriousness criteria and calculate your 15-day expedited clock.',
    accent: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.20)',
    icon: Clock,
    fields: [
      { k: 'Day Zero', v: '12 Dec 2026 (Receipt)', tone: 'sky' },
      { k: 'Seriousness', v: 'Hospitalization Required', tone: 'amber' },
      { k: 'Submission Clock', v: '15-Day Expedited SLA', tone: 'sky' },
      { k: 'Due Date', v: '27 Dec 2026 · On Track', tone: 'emerald' },
    ],
  },
  {
    id: 'ready',
    num: '04',
    label: 'E2B(R3) Ready',
    phase: 'QC Passed',
    title: 'Audit-Ready Narrative & Portfolio File',
    summary: 'Submit concise MedDRA-coded narrative for Trainer QC review and unlock next week.',
    accent: '#7DD3FC',
    glow: 'rgba(125, 211, 252, 0.24)',
    icon: FileCheck2,
    fields: [
      { k: 'MedDRA PT', v: 'Bradycardia (10006093)', tone: 'sky' },
      { k: 'Narrative QC', v: 'Chronology & Action Clear', tone: 'emerald' },
      { k: 'CAPA / Query', v: 'No Missing Follow-Ups', tone: 'emerald' },
      { k: 'Outcome', v: 'Ready for Submission · 96%', tone: 'emerald' },
    ],
  },
];

const TONE_CLASSES: Record<string, string> = {
  sky: 'text-[#7DD3FC]',
  emerald: 'text-[#34D399]',
  amber: 'text-[#FCD34D]',
  neutral: 'text-[#F3F6FA]',
};

interface HeroCasePreviewProps {
  activeStepIndex?: number;
  onStepChange?: (index: number) => void;
}

/**
 * Precision biotech 4-Step Workflow Panel occupying the Hero left slot.
 * Syncs its active step color & pulse with the Three.js WebGL molecular backdrop,
 * auto-cycles every 2.4s (hover to pause), uses crisp translucent RGBA (no heavy
 * backdrop-filter over WebGL), and responds with subtle 3D pointer tilt.
 */
export function HeroCasePreview({
  activeStepIndex,
  onStepChange,
}: HeroCasePreviewProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const isControlled = typeof activeStepIndex === 'number';
  const activeIndex = isControlled ? activeStepIndex : internalIndex;

  const setActive = (next: number | ((prev: number) => number)) => {
    const resolved =
      typeof next === 'function' ? next(activeIndex) : next;
    const wrapped = ((resolved % PREVIEW_STEPS.length) + PREVIEW_STEPS.length) % PREVIEW_STEPS.length;
    if (!isControlled) setInternalIndex(wrapped);
    onStepChange?.(wrapped);
  };

  useEffect(() => {
    if (paused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      const next = (activeIndex + 1) % PREVIEW_STEPS.length;
      if (!isControlled) setInternalIndex(next);
      onStepChange?.(next);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, isControlled, onStepChange]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: -y * 3.5, ry: x * 4.2 });
  };

  const handleMouseLeave = () => {
    setPaused(false);
    setTilt({ rx: 0, ry: 0 });
  };

  const current = PREVIEW_STEPS[activeIndex];
  const Icon = current.icon;
  const railPct = ((activeIndex + 1) / PREVIEW_STEPS.length) * 100;

  return (
    <div className="relative w-full h-full flex items-stretch [perspective:1100px]">
      {/* Delicate biotech orbital ring halo floating behind the panel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-5 flex items-center justify-center overflow-visible"
      >
        <div
          className="absolute inset-6 rounded-3xl opacity-70 transition-colors duration-700"
          style={{
            background: `radial-gradient(ellipse 68% 60% at 45% 35%, ${current.glow}, transparent 72%)`,
          }}
        />
        <svg
          viewBox="0 0 520 520"
          className="hero-orbital-spin absolute w-[520px] h-[520px] max-w-none opacity-[0.16]"
          fill="none"
        >
          <circle
            cx="260"
            cy="260"
            r="224"
            stroke="url(#heroOrbitGrad)"
            strokeWidth="0.9"
            strokeDasharray="6 10"
          />
          <circle
            cx="260"
            cy="260"
            r="176"
            stroke="rgba(125,211,252,0.4)"
            strokeWidth="0.7"
            strokeDasharray="2 9"
          />
          <circle cx="484" cy="260" r="3.5" fill="#34D399" />
          <circle cx="36" cy="260" r="3" fill="#38BDF8" />
          <defs>
            <linearGradient id="heroOrbitGrad" x1="0" y1="0" x2="520" y2="520">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.15" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Main Precision Obsidian Instrument Box (solid RGBA over WebGL — zero blur stall) */}
      <div
        className="relative z-10 w-full rounded-2xl border bg-[#0C1018]/90 flex flex-col overflow-hidden transition-[border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          borderColor: `${current.accent}44`,
          boxShadow: `0 30px 76px -26px rgba(0,0,0,0.92), 0 0 40px -20px ${current.glow}`,
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transformStyle: 'preserve-3d',
        }}
        onMouseEnter={() => setPaused(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Top horizon specular line */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full transition-colors duration-500"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${current.accent} 45%, #34D399 78%, transparent 100%)`,
          }}
        />

        {/* Minimal Instrument Top Chrome (no Interactive Preview badge) */}
        <div className="px-5 py-3 bg-[#090D14]/96 border-b border-white/[0.07] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[11px] text-[#94A3B8] truncate">
              PV Workbench · Synthetic Training Case
            </span>
          </div>
          <span
            className="font-mono text-[11px] font-semibold tabular-nums shrink-0 transition-colors duration-300"
            style={{ color: current.accent }}
          >
            {current.num} / 04
          </span>
        </div>

        {/* Crisp 4-Step Animated Selector */}
        <div className="p-2 bg-[#0A0E15] border-b border-white/[0.07]">
          <div className="relative grid grid-cols-4 gap-1.5">
            {/* Sliding active step frame */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-lg transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] border"
              style={{
                width: 'calc((100% - 18px) / 4)',
                transform: `translateX(calc(${activeIndex} * (100% + 6px)))`,
                background: `linear-gradient(135deg, ${current.accent}24 0%, rgba(52,211,153,0.12) 100%)`,
                borderColor: `${current.accent}80`,
              }}
            />
            {PREVIEW_STEPS.map((step, idx) => {
              const active = idx === activeIndex;
              const completed = idx < activeIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActive(idx)}
                  className={`relative z-10 px-2 sm:px-2.5 py-2.5 text-left rounded-lg cursor-pointer transition-colors duration-200 ${
                    active
                      ? 'text-[#F3F6FA]'
                      : 'text-[#7A8597] hover:text-[#CBD5E1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span
                      className="inline-flex items-center justify-center font-mono text-[10px] font-semibold tabular-nums transition-colors duration-200"
                      style={{
                        color: active
                          ? current.accent
                          : completed
                          ? '#34D399'
                          : '#64748B',
                      }}
                    >
                      {step.num}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-[2px] w-3 rounded-full transition-colors duration-200"
                      style={{
                        backgroundColor: active
                          ? current.accent
                          : completed
                          ? 'rgba(52,211,153,0.55)'
                          : 'transparent',
                      }}
                    />
                  </div>
                  <span
                    className={`block text-[11px] truncate whitespace-nowrap ${
                      active ? 'font-semibold text-[#F3F6FA]' : 'font-medium'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Flowing step progress rail */}
          <div className="mt-2 h-[2px] w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="journey-flow-track h-full rounded-full transition-[width] duration-300 ease-out"
              style={{
                width: `${railPct}%`,
                background: `linear-gradient(90deg, #38BDF8 0%, #34D399 58%, ${current.accent} 100%)`,
              }}
            />
          </div>
        </div>

        {/* Active Simulated Case Stage */}
        <div
          key={current.id}
          className="journey-stage-enter flex-1 p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${current.accent}16`,
                    borderColor: `${current.accent}4D`,
                    color: current.accent,
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p
                    className="text-[11px] font-mono font-semibold mb-0.5"
                    style={{ color: current.accent }}
                  >
                    Step {current.num} · {current.phase}
                  </p>
                  <h3 className="text-base sm:text-lg font-semibold text-[#F3F6FA] leading-snug">
                    {current.title}
                  </h3>
                </div>
              </div>
              <ShieldAlert className="w-4 h-4 text-[#34D399] shrink-0 mt-1" aria-hidden="true" />
            </div>

            <p className="text-xs text-[#A3ADBC] leading-relaxed mb-4">{current.summary}</p>

            {/* Key-Value Simulated Data Rows */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {current.fields.map((field) => (
                <div
                  key={field.k}
                  className="rounded-xl bg-[#080B11]/95 border border-white/[0.08] px-3.5 py-3 transition-colors hover:border-[#38BDF8]/35"
                >
                  <p className="text-[10px] font-mono text-[#7A8597] mb-0.5">{field.k}</p>
                  <p
                    className={`text-xs font-semibold truncate tabular-nums ${
                      TONE_CLASSES[field.tone || 'neutral']
                    }`}
                  >
                    {field.v}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Mini-Metrics Footer */}
          <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-2 text-[#CBD5E1]">
              <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span className="font-semibold text-[#F3F6FA]">Learn it. Do it. Prove it.</span>
            </div>
            <span className="font-mono text-[#34D399] tabular-nums">
              33 Cases · 12 Articles · 360-Q Exam
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
