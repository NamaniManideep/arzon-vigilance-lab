import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Layers,
  Pill,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { AppView } from '../types/pv';

interface PlatformGuideProps {
  onNavigate: (view: AppView) => void;
}

const WORKBENCH_STEPS = [
  {
    step: '1. Validity',
    focus: '4 minimum valid criteria & Day Zero',
    check: 'Confirm identifiable patient, identifiable reporter, suspect product, and adverse event. Set Day Zero to the earliest receipt date meeting all four criteria.',
  },
  {
    step: '2. Duplicate',
    focus: 'Cross-check existing safety database records',
    check: 'Compare patient initials, age/sex, suspect drug, onset date, country, and reporter against candidates before treating the report as new.',
  },
  {
    step: '3. Data Entry',
    focus: 'Structured E2B(R3)-aligned extraction',
    check: 'Transcribe source facts verbatim—dosage, route, indication, start/stop dates, concomitant medications, labs with units, and outcome—without inference.',
  },
  {
    step: '4. Coding',
    focus: 'MedDRA hierarchy & WHODrug ATC lookup',
    check: 'Filter by SOC/HLT in MedDRA to map LLT → PT → HLT → HLGT → SOC (PT for analysis). Verify Active Ingredient, ATC code, and route in WHODrug. Confirm both validators show green.',
  },
  {
    step: '5. Assessment',
    focus: 'Seriousness, expectedness & causality',
    check: 'Keep Seriousness (ICH E2A) distinct from Severity (clinical intensity). Check listedness strictly against the SmPC tab, then complete dechallenge/rechallenge, WHO-UMC, and Naranjo.',
  },
  {
    step: '6. Narrative',
    focus: 'Concise chronological safety summary',
    check: 'Sequence facts objectively: patient profile, indication/exposure, event onset, diagnostic findings, action taken, dechallenge/rechallenge, and outcome.',
  },
  {
    step: '7. Follow-Up',
    focus: 'Targeted missing-data queries',
    check: 'Draft specific, concise queries for missing lab values, dates, concomitant drugs, or outcome details rather than generic requests.',
  },
  {
    step: '8. QC & XML',
    focus: 'Source-to-DB reconciliation & E2B(R3) preview',
    check: 'Verify source, structured fields, codes, and narrative align with zero discrepancies. Submit for auto-grading and inspect the generated training XML.',
  },
];

const QUICK_REFERENCE_TERMS = [
  { term: 'Day Zero', category: 'Intake', meaning: 'Date the organization first receives all 4 minimum valid ICSR criteria; starts the regulatory reporting clock.' },
  { term: 'ICH E2A', category: 'Assessment', meaning: 'International standard defining serious adverse event criteria (death, life-threatening, hospitalization, disability, congenital anomaly, IME).' },
  { term: 'ICH E2B(R3)', category: 'Reporting', meaning: 'Standardized XML data structure for electronic transmission of ICSRs between MAHs and health authorities.' },
  { term: 'CIOMS-I', category: 'Intake', meaning: 'Standardized suspect adverse reaction report form commonly used for spontaneous and expedited safety reporting.' },
  { term: 'PvPI / CDSCO', category: 'Regulatory', meaning: 'Pharmacovigilance Programme of India / Central Drugs Standard Control Organisation (India ADR & SAE timelines).' },
  { term: 'SmPC / IB / CCSI', category: 'Assessment', meaning: 'Reference safety documents used to determine expectedness/listedness (Summary of Product Characteristics, Investigator’s Brochure, Company Core Safety Information).' },
  { term: 'MedDRA', category: 'Coding', meaning: '5-level hierarchical medical terminology (SOC → HLGT → HLT → PT → LLT); PT is used for aggregate analysis and regulatory output.' },
  { term: 'WHODrug / ATC', category: 'Coding', meaning: 'Global medicinal product dictionary linking trade names to active ingredients, routes, formulations, and WHO ATC therapeutic codes.' },
  { term: 'SIM- / WDS- Codes', category: 'Platform', meaning: 'Non-proprietary simulated educational codes mirroring MedDRA and WHODrug structures for safe training without licensed vendor databases.' },
  { term: 'WHO-UMC', category: 'Assessment', meaning: 'Qualitative causality assessment system (Certain, Probable/Likely, Possible, Unlikely, Conditional, Unassessable).' },
  { term: 'Naranjo Scale', category: 'Assessment', meaning: '10-question structured ADR probability algorithm generating a numeric causality score.' },
  { term: 'Dechallenge / Rechallenge', category: 'Assessment', meaning: 'Event response upon drug withdrawal (dechallenge) and re-administration (rechallenge).' },
  { term: 'Boolean Search', category: 'Literature', meaning: 'Structured query logic using AND (narrow), OR (expand synonyms), and NOT (exclude) across medical literature databases.' },
  { term: 'SLA', category: 'Operations', meaning: 'Service Level Agreement—internal turnaround targets ensuring timely regulatory submission (e.g., 7-day / 15-day clocks).' },
  { term: 'QC Error Tiers', category: 'Operations', meaning: 'Critical (impacts validity, seriousness, clock, or regulatory decision), Major (coding/missing key clinical data), Minor (formatting/typos).' },
  { term: 'CAPA', category: 'Operations', meaning: 'Corrective and Preventive Action—documenting root cause, immediate fix, and systemic measure to prevent recurrence.' },
  { term: 'RMP / PBRER / DSUR', category: 'Aggregate', meaning: 'Risk Management Plan, Periodic Benefit-Risk Evaluation Report, and Development Safety Update Report.' },
  { term: 'PRR / ROR', category: 'Signal', meaning: 'Proportional Reporting Ratio and Reporting Odds Ratio—disproportionality metrics for introductory signal detection.' },
];

export function PlatformGuide({ onNavigate }: PlatformGuideProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const categories = useMemo(
    () => Array.from(new Set(QUICK_REFERENCE_TERMS.map((t) => t.category))),
    []
  );

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return QUICK_REFERENCE_TERMS.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query, categoryFilter]);

  return (
    <div className="max-w-[1160px] mx-auto space-y-6 pb-8">
      {/* Header */}
      <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8]">
            <Compass className="w-3.5 h-3.5" />
            Platform Guide · Orientation for Pharma Graduates
          </div>
          <h1 className="text-2xl font-semibold text-[#F3F6FA] tracking-tight">
            How to navigate &amp; use Arzon Vigilance Lab
          </h1>
          <p className="text-sm text-[#A3ADBC] leading-relaxed">
            A concise operational reference covering unlock rules, the 8-tab ICSR Workbench workflow,
            dictionary coding validation, simulated literature screening, and quick acronym lookup.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 max-w-full">
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F1114] bg-[#38BDF8] hover:bg-[#7DD3FC] rounded-lg cursor-pointer transition-colors"
          >
            Open ICSR Workbench
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] hover:border-[#38BDF8]/40 rounded-lg cursor-pointer transition-colors"
          >
            Back to Overview
          </button>
        </div>
      </div>

      {/* Progression & Unlock Rules */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
              <ClipboardCheck className="w-4 h-4" />
              Stage 1 · 12-Week Task
            </div>
            <p className="text-sm font-semibold text-[#F3F6FA]">2 cases unlock the next week</p>
            <p className="text-xs text-[#A3ADBC] leading-relaxed">
              Weeks 1–10 have 3 cases each, Week 11 has 2 cases, and Week 12 has 1 Final Exam case. Score <strong className="text-[#F3F6FA] tabular-nums">&ge;60%</strong> on at least 2 cases in a week (all 2 in Week 11) to unlock the next week.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="btn-tactile self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
          >
            Open Case Library
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
              <BookOpen className="w-4 h-4" />
              Project 1 · Literature Desk
            </div>
            <p className="text-sm font-semibold text-[#F3F6FA]">Unlocks after Week 6</p>
            <p className="text-xs text-[#A3ADBC] leading-relaxed">
              Screen all <strong className="text-[#F3F6FA] tabular-nums">12</strong> short medical journal abstracts (PubMed, Embase, and Indian J Pharmacol simulated excerpts). Complete 12/12 to unlock Project 2.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('literature')}
            className="btn-tactile self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
          >
            Open Literature Desk
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
              <FileSpreadsheet className="w-4 h-4" />
              Project 2 · PV Ops &amp; Quality
            </div>
            <p className="text-sm font-semibold text-[#F3F6FA]">SLA, QC, CAPA &amp; Handover</p>
            <p className="text-xs text-[#A3ADBC] leading-relaxed">
              Manage trackers, reconciliation, deviation/CAPA logs, and shift handovers before finishing the <strong className="text-[#F3F6FA]">Exam &amp; Signal Lab</strong> checklist.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('ops')}
              className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
            >
              Open Ops Desk
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:text-[#6EE7B7] cursor-pointer"
            >
              Exam &amp; Signal Lab
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 8-Tab ICSR Workbench Workflow */}
      <section className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F3F6FA]">
              ICSR Workbench — 8-Tab Case Workflow
            </h2>
            <p className="text-xs text-[#A3ADBC] mt-0.5">
              Keep the left pane (<strong className="text-[#F3F6FA]">Source / SmPC / Clock</strong>) open while completing tabs 1 through 8 on the right.
            </p>
          </div>
          <span className="text-[11px] font-medium text-[#7A8597] tabular-nums">
            Save drafts anytime · Submit in Tab 8
          </span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {WORKBENCH_STEPS.map((item) => (
            <div
              key={item.step}
              className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline hover:bg-[#1E232B]/40 transition-colors"
            >
              <div className="md:col-span-2 text-xs font-semibold text-[#38BDF8] tabular-nums">
                {item.step}
              </div>
              <div className="md:col-span-3 text-xs font-semibold text-[#F3F6FA]">
                {item.focus}
              </div>
              <div className="md:col-span-7 text-xs text-[#A3ADBC] leading-relaxed">
                {item.check}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coding & Simulated Data Rules */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#F3F6FA] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#38BDF8]" />
            Tab 4 · Dictionary Coding &amp; Validator Rules
          </h2>
          <ul className="space-y-2.5 text-xs text-[#A3ADBC] leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#F3F6FA]">MedDRA Lookup:</strong> Search by LLT, PT, HLT, HLGT, SOC, or <span className="tabular-nums">SIM-</span> code. Use the SOC/HLT dropdowns to narrow large organ classes, verify the 5-level path, and apply so the <strong>PT</strong> populates correctly for analysis.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#F3F6FA]">Hierarchical Validator:</strong> The validator checks that LLT rolls up to PT, PT maps to its primary SOC, and the code matches PT. Any mismatch turns rose with a 1-click <strong>Auto-Align to Valid Chain</strong> fix.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Pill className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#F3F6FA]">WHODrug Lookup:</strong> Filter by ATC Level 1 class or route to verify trade name, active ingredient, ATC code, and formulation match the source report before applying.
              </span>
            </li>
          </ul>
        </div>

        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#F3F6FA] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
            Simulated Literature &amp; Non-Production Scope
          </h2>
          <ul className="space-y-2.5 text-xs text-[#A3ADBC] leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#F3F6FA]">Boolean Search Log:</strong> In real PV surveillance teams combine terms with <code className="text-[#F3F6FA]">AND</code>, <code className="text-[#F3F6FA]">OR</code>, and <code className="text-[#F3F6FA]">NOT</code> to log reproducible queries (e.g., <em>(&quot;drug&quot; OR &quot;ingredient&quot;) AND (&quot;reaction&quot; OR &quot;toxicity&quot;)</em>).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#F3F6FA]">Simulated Sources:</strong> Excerpts labeled <em>PubMed</em>, <em>Embase</em>, and <em>Indian J Pharmacol</em> are synthetic training abstracts modeling real indexing workflows without live paywalled APIs.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#F3F6FA]">Training Codes:</strong> <span className="tabular-nums">SIM-</span> and <span className="tabular-nums">WDS-</span> identifiers avoid misrepresenting licensed MedDRA, WHODrug, Argus Safety, or ARISg production records.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Searchable Quick Reference Glossary */}
      <section className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F3F6FA]">
              Quick Reference · Acronyms &amp; Platform Terms
            </h2>
            <p className="text-xs text-[#A3ADBC] mt-0.5">
              Fast lookup for terms referenced across the workbench, projects, and viva checklist.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-2.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter acronym or term..."
                className="w-full sm:w-56 pl-8 pr-3 py-1.5 text-xs text-[#F3F6FA] bg-[#0F1114] border border-[#2A303B] rounded-lg placeholder:text-[#7A8597] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter reference category"
              className="px-2.5 py-1.5 text-xs text-[#F3F6FA] bg-[#0F1114] border border-[#2A303B] rounded-lg focus:outline-none focus:border-[#38BDF8] cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0F1114] text-[#7A8597] border-b border-white/[0.06]">
              <tr>
                <th className="py-2.5 px-5 font-semibold w-48">Term / Standard</th>
                <th className="py-2.5 px-4 font-semibold w-28">Area</th>
                <th className="py-2.5 px-5 font-semibold">Operational Definition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredTerms.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-[#7A8597]">
                    No matching terms found.
                  </td>
                </tr>
              ) : (
                filteredTerms.map((row) => (
                  <tr key={row.term} className="hover:bg-[#1E232B]/40 transition-colors">
                    <td className="py-2.5 px-5 font-semibold text-[#F3F6FA] whitespace-nowrap">
                      {row.term}
                    </td>
                    <td className="py-2.5 px-4 text-[#38BDF8] whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-2.5 px-5 text-[#A3ADBC] leading-relaxed">
                      {row.meaning}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
