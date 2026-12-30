import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Layers,
  Pill,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { SIMULATED_MEDDRA, SIMULATED_WHODRUG } from '../data/dictionaries';
import type { IcsrPayload, MeddraConcept, WhoDrugConcept } from '../types/pv';

type DictionaryTab = 'meddra' | 'whodrug';

const ATC_LEVEL1_LABELS: Record<string, string> = {
  A: 'A · Alimentary tract & metabolism',
  B: 'B · Blood & blood-forming organs',
  C: 'C · Cardiovascular system',
  D: 'D · Dermatologicals',
  G: 'G · Genitourinary & sex hormones',
  H: 'H · Systemic hormonal preparations',
  J: 'J · Antiinfectives for systemic use',
  L: 'L · Antineoplastic & immunomodulating',
  M: 'M · Musculoskeletal system',
  N: 'N · Nervous system',
  P: 'P · Antiparasitic products',
  R: 'R · Respiratory system',
  S: 'S · Sensory organs',
  V: 'V · Various',
};

interface TerminologyLookupWidgetProps {
  payload: IcsrPayload;
  onApplyMeddra: (term: MeddraConcept) => void;
  onClearMeddra: () => void;
  onUpdateMeddraField: (
    field: 'meddraSoc' | 'meddraPt' | 'meddraPtCode' | 'meddraLlt',
    value: string
  ) => void;
  onApplyWhoDrug: (drug: WhoDrugConcept) => void;
  onClearWhoDrug: () => void;
}

export function TerminologyLookupWidget({
  payload,
  onApplyMeddra,
  onClearMeddra,
  onUpdateMeddraField,
  onApplyWhoDrug,
  onClearWhoDrug,
}: TerminologyLookupWidgetProps) {
  const [activeTab, setActiveTab] = useState<DictionaryTab>('meddra');

  // MedDRA lookup state
  const [meddraQuery, setMeddraQuery] = useState('');
  const [socFilter, setSocFilter] = useState('ALL');
  const [hltFilter, setHltFilter] = useState('ALL');
  const [previewMeddraCode, setPreviewMeddraCode] = useState<string>(
    () => payload.meddraPtCode || SIMULATED_MEDDRA[0].code
  );
  const [showValidator, setShowValidator] = useState(true);

  // WHODrug lookup state
  const [drugQuery, setDrugQuery] = useState('');
  const [atcGroupFilter, setAtcGroupFilter] = useState('ALL');
  const [routeFilter, setRouteFilter] = useState('ALL');
  const [previewDrugCode, setPreviewDrugCode] = useState<string>(
    () => payload.whoDrugCode || SIMULATED_WHODRUG[0].drugCode
  );

  useEffect(() => {
    if (payload.meddraPtCode) {
      setPreviewMeddraCode(payload.meddraPtCode);
    }
  }, [payload.meddraPtCode]);

  useEffect(() => {
    if (payload.whoDrugCode) {
      setPreviewDrugCode(payload.whoDrugCode);
    }
  }, [payload.whoDrugCode]);

  // Unique MedDRA options for filters & hierarchical validator
  const socOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of SIMULATED_MEDDRA) {
      counts.set(m.soc, (counts.get(m.soc) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, []);

  const hltOptions = useMemo(() => {
    const pool =
      socFilter === 'ALL'
        ? SIMULATED_MEDDRA
        : SIMULATED_MEDDRA.filter((m) => m.soc === socFilter);
    return Array.from(new Set(pool.map((m) => m.hlt))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [socFilter]);

  const allPts = useMemo(
    () => Array.from(new Set(SIMULATED_MEDDRA.map((m) => m.pt))).sort((a, b) => a.localeCompare(b)),
    []
  );

  const allLlts = useMemo(
    () => Array.from(new Set(SIMULATED_MEDDRA.map((m) => m.llt))).sort((a, b) => a.localeCompare(b)),
    []
  );

  // Reset HLT filter when SOC changes and HLT no longer applies
  useEffect(() => {
    if (hltFilter !== 'ALL' && !hltOptions.includes(hltFilter)) {
      setHltFilter('ALL');
    }
  }, [hltFilter, hltOptions]);

  const filteredMeddra = useMemo(() => {
    const q = meddraQuery.trim().toLowerCase();
    return SIMULATED_MEDDRA.filter((m) => {
      if (socFilter !== 'ALL' && m.soc !== socFilter) return false;
      if (hltFilter !== 'ALL' && m.hlt !== hltFilter) return false;
      if (!q) return true;
      return (
        m.llt.toLowerCase().includes(q) ||
        m.pt.toLowerCase().includes(q) ||
        m.hlt.toLowerCase().includes(q) ||
        m.hlgt.toLowerCase().includes(q) ||
        m.soc.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q)
      );
    });
  }, [meddraQuery, socFilter, hltFilter]);

  const previewMeddra = useMemo(
    () =>
      SIMULATED_MEDDRA.find((m) => m.code === previewMeddraCode) ||
      filteredMeddra[0] ||
      SIMULATED_MEDDRA[0],
    [previewMeddraCode, filteredMeddra]
  );

  // Live MedDRA Hierarchical Validation
  const meddraValidation = useMemo(() => {
    const hasAnyField = Boolean(
      payload.meddraSoc || payload.meddraPt || payload.meddraPtCode || payload.meddraLlt
    );
    const hasAllFields = Boolean(
      payload.meddraSoc && payload.meddraPt && payload.meddraPtCode && payload.meddraLlt
    );
    const byCode = payload.meddraPtCode
      ? SIMULATED_MEDDRA.find((m) => m.code === payload.meddraPtCode)
      : undefined;
    const byPt = payload.meddraPt
      ? SIMULATED_MEDDRA.find((m) => m.pt === payload.meddraPt)
      : undefined;
    const byLlt = payload.meddraLlt
      ? SIMULATED_MEDDRA.find((m) => m.llt === payload.meddraLlt)
      : undefined;

    const codeValid = Boolean(byCode && (!payload.meddraPt || byCode.pt === payload.meddraPt));
    const lltMatchesPt = Boolean(
      payload.meddraLlt && payload.meddraPt && byLlt && byLlt.pt === payload.meddraPt
    );
    const ptMatchesSoc = Boolean(
      payload.meddraPt && payload.meddraSoc && byPt && byPt.soc === payload.meddraSoc
    );
    const verbatimPresent = Boolean(payload.eventVerbatim.trim());

    const referenceTerm = byPt || byCode || byLlt;

    let status: 'empty' | 'incomplete' | 'mismatch' | 'valid' = 'empty';
    let summary = 'Select a MedDRA concept from the dictionary to code the primary adverse event.';

    if (!hasAnyField) {
      status = 'empty';
    } else if (!hasAllFields) {
      status = 'incomplete';
      if (byPt && (!ptMatchesSoc || !lltMatchesPt)) {
        summary = 'Some hierarchy levels are missing or do not yet align with the selected PT.';
      } else {
        summary = 'Complete SOC, PT, PT code, and LLT to finish hierarchical validation.';
      }
    } else if (codeValid && lltMatchesPt && ptMatchesSoc) {
      status = 'valid';
      summary = 'Valid 5-level MedDRA chain verified (LLT → PT → HLT → HLGT → SOC).';
    } else {
      status = 'mismatch';
      const issues: string[] = [];
      if (!lltMatchesPt) {
        issues.push(`LLT "${payload.meddraLlt}" does not roll up under PT "${payload.meddraPt}"`);
      }
      if (!ptMatchesSoc) {
        issues.push(`PT "${payload.meddraPt}" does not belong to SOC "${payload.meddraSoc}"`);
      }
      if (!codeValid) {
        issues.push(`code "${payload.meddraPtCode}" does not match PT "${payload.meddraPt}"`);
      }
      summary = `Hierarchy mismatch: ${issues.join('; ')}.`;
    }

    return {
      status,
      summary,
      hasAnyField,
      codeValid,
      lltMatchesPt,
      ptMatchesSoc,
      verbatimPresent,
      referenceTerm,
      activeRecord: status === 'valid' ? byCode : undefined,
    };
  }, [
    payload.meddraSoc,
    payload.meddraPt,
    payload.meddraPtCode,
    payload.meddraLlt,
    payload.eventVerbatim,
  ]);

  // Unique WHODrug filter options
  const atcGroups = useMemo(() => {
    const letters = new Set<string>();
    for (const d of SIMULATED_WHODRUG) {
      if (d.atcCode) letters.add(d.atcCode[0].toUpperCase());
    }
    return Array.from(letters).sort();
  }, []);

  const routeOptions = useMemo(
    () => Array.from(new Set(SIMULATED_WHODRUG.map((d) => d.route))).sort(),
    []
  );

  const filteredDrugs = useMemo(() => {
    const q = drugQuery.trim().toLowerCase();
    return SIMULATED_WHODRUG.filter((d) => {
      if (atcGroupFilter !== 'ALL' && d.atcCode[0]?.toUpperCase() !== atcGroupFilter) return false;
      if (routeFilter !== 'ALL' && d.route !== routeFilter) return false;
      if (!q) return true;
      return (
        d.tradeName.toLowerCase().includes(q) ||
        d.activeIngredient.toLowerCase().includes(q) ||
        d.atcCode.toLowerCase().includes(q) ||
        d.atcClass.toLowerCase().includes(q) ||
        d.drugCode.toLowerCase().includes(q) ||
        d.formulation.toLowerCase().includes(q) ||
        d.regionHint.toLowerCase().includes(q)
      );
    });
  }, [drugQuery, atcGroupFilter, routeFilter]);

  const previewDrug = useMemo(
    () =>
      SIMULATED_WHODRUG.find((d) => d.drugCode === previewDrugCode) ||
      filteredDrugs[0] ||
      SIMULATED_WHODRUG[0],
    [previewDrugCode, filteredDrugs]
  );

  // Live WHODrug Validation
  const drugValidation = useMemo(() => {
    const hasAnyField = Boolean(
      payload.whoDrugCode ||
        payload.suspectActiveIngredient ||
        payload.suspectAtcCode
    );
    const byCode = payload.whoDrugCode
      ? SIMULATED_WHODRUG.find((d) => d.drugCode === payload.whoDrugCode)
      : undefined;
    const byActive = payload.suspectActiveIngredient
      ? SIMULATED_WHODRUG.find(
          (d) => d.activeIngredient.toLowerCase() === payload.suspectActiveIngredient.toLowerCase()
        )
      : undefined;

    const codeExists = Boolean(byCode);
    const activeMatches = Boolean(
      byCode && byCode.activeIngredient === payload.suspectActiveIngredient
    );
    const atcMatches = Boolean(byCode && byCode.atcCode === payload.suspectAtcCode);
    const routeMatches = Boolean(byCode && byCode.route === payload.suspectRoute);

    let status: 'empty' | 'incomplete' | 'mismatch' | 'valid' = 'empty';
    let summary = 'Search and apply a suspect product to populate active ingredient, ATC code, and route.';

    if (!hasAnyField) {
      status = 'empty';
    } else if (!payload.whoDrugCode) {
      status = 'incomplete';
      summary = 'Active ingredient or ATC entered without a verified WHODrug training code.';
    } else if (codeExists && activeMatches && atcMatches && routeMatches) {
      status = 'valid';
      summary = 'Product identity verified against WHODrug training subset.';
    } else {
      status = 'mismatch';
      const issues: string[] = [];
      if (!codeExists) issues.push(`code "${payload.whoDrugCode}" not found`);
      else {
        if (!activeMatches) issues.push('active ingredient does not match code');
        if (!atcMatches) issues.push('ATC code does not match product');
        if (!routeMatches) issues.push('route differs from registered formulation');
      }
      summary = `Product mismatch: ${issues.join('; ')}.`;
    }

    return {
      status,
      summary,
      codeExists,
      activeMatches,
      atcMatches,
      routeMatches,
      referenceDrug: byCode || byActive,
    };
  }, [
    payload.whoDrugCode,
    payload.suspectActiveIngredient,
    payload.suspectAtcCode,
    payload.suspectRoute,
  ]);

  const inputCls =
    'w-full px-3 py-2 text-xs text-[#F3F6FA] bg-[#0F1114] border border-[#2A303B] rounded-lg placeholder:text-[#7A8597] focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/15 transition-colors';

  const selectCls =
    'w-full px-2.5 py-2 text-xs text-[#F3F6FA] bg-[#0F1114] border border-[#2A303B] rounded-lg focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/15 transition-colors cursor-pointer';

  const hasMeddraFilters = meddraQuery.trim() !== '' || socFilter !== 'ALL' || hltFilter !== 'ALL';
  const hasDrugFilters = drugQuery.trim() !== '' || atcGroupFilter !== 'ALL' || routeFilter !== 'ALL';

  const renderStatusDot = (status: 'empty' | 'incomplete' | 'mismatch' | 'valid') => {
    if (status === 'valid') return <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />;
    if (status === 'mismatch') return <AlertTriangle className="w-3.5 h-3.5 text-[#FB7185] shrink-0" />;
    if (status === 'incomplete') return <AlertTriangle className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />;
    return <span className="w-2 h-2 rounded-full bg-[#4B5563] shrink-0" />;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#F3F6FA] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#38BDF8]" />
            MedDRA &amp; WHODrug Terminology Lookup
          </h3>
          <p className="text-xs text-[#A3ADBC] mt-1">
            Look up standardized adverse event hierarchies (<strong className="text-[#F3F6FA]">SOC → HLGT → HLT → PT → LLT</strong>) and suspect drug products with real-time validation.
          </p>
        </div>
        <span className="text-[11px] text-[#7A8597] shrink-0 tabular-nums">
          Simulated training subset · <span className="text-[#A3ADBC]">SIM- / WDS-</span>
        </span>
      </div>

      {/* Applied Case Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('meddra')}
          className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
            activeTab === 'meddra'
              ? 'bg-[#16191F] border-[#38BDF8]/50'
              : 'bg-[#0F1114] border-[#2A303B] hover:border-[#38BDF8]/30'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#A3ADBC] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
              Adverse Event · MedDRA
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                meddraValidation.status === 'valid'
                  ? 'text-[#34D399]'
                  : meddraValidation.status === 'mismatch'
                  ? 'text-[#FB7185]'
                  : meddraValidation.status === 'incomplete'
                  ? 'text-[#FBBF24]'
                  : 'text-[#7A8597]'
              }`}
            >
              {renderStatusDot(meddraValidation.status)}
              {meddraValidation.status === 'valid'
                ? 'Valid Chain'
                : meddraValidation.status === 'mismatch'
                ? 'Mismatch'
                : meddraValidation.status === 'incomplete'
                ? 'Incomplete'
                : 'Not Coded'}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#F3F6FA] mt-1.5 truncate">
            {payload.meddraPt || 'No Preferred Term applied'}
          </p>
          <p className="text-[11px] text-[#7A8597] mt-0.5 truncate tabular-nums">
            {payload.meddraPtCode || '—'} · {payload.meddraSoc || 'SOC pending'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('whodrug')}
          className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
            activeTab === 'whodrug'
              ? 'bg-[#16191F] border-[#38BDF8]/50'
              : 'bg-[#0F1114] border-[#2A303B] hover:border-[#38BDF8]/30'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#A3ADBC] flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-[#38BDF8]" />
              Suspect Drug · WHODrug
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                drugValidation.status === 'valid'
                  ? 'text-[#34D399]'
                  : drugValidation.status === 'mismatch'
                  ? 'text-[#FB7185]'
                  : drugValidation.status === 'incomplete'
                  ? 'text-[#FBBF24]'
                  : 'text-[#7A8597]'
              }`}
            >
              {renderStatusDot(drugValidation.status)}
              {drugValidation.status === 'valid'
                ? 'Valid Product'
                : drugValidation.status === 'mismatch'
                ? 'Mismatch'
                : drugValidation.status === 'incomplete'
                ? 'Incomplete'
                : 'Not Coded'}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#F3F6FA] mt-1.5 truncate">
            {payload.suspectActiveIngredient || 'No active ingredient applied'}
          </p>
          <p className="text-[11px] text-[#7A8597] mt-0.5 truncate tabular-nums">
            {payload.whoDrugCode || '—'} · ATC {payload.suspectAtcCode || '—'}
            {payload.suspectRoute ? ` · ${payload.suspectRoute}` : ''}
          </p>
        </button>
      </div>

      {/* Dictionary Switcher */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('meddra')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'meddra'
                ? 'border-[#38BDF8] text-[#F3F6FA]'
                : 'border-transparent text-[#7A8597] hover:text-[#CBD5E1]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            MedDRA Dictionary
            <span className="text-[11px] font-normal text-[#7A8597] tabular-nums">
              ({SIMULATED_MEDDRA.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('whodrug')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'whodrug'
                ? 'border-[#38BDF8] text-[#F3F6FA]'
                : 'border-transparent text-[#7A8597] hover:text-[#CBD5E1]'
            }`}
          >
            <Pill className="w-3.5 h-3.5" />
            WHODrug Dictionary
            <span className="text-[11px] font-normal text-[#7A8597] tabular-nums">
              ({SIMULATED_WHODRUG.length})
            </span>
          </button>
        </div>

        {activeTab === 'meddra' && (
          <button
            type="button"
            onClick={() => setShowValidator((v) => !v)}
            className="text-[11px] font-medium text-[#A3ADBC] hover:text-[#38BDF8] pb-1.5 cursor-pointer transition-colors"
          >
            {showValidator ? 'Hide Validator' : 'Show Validator'}
          </button>
        )}
      </div>

      {/* ================= MEDDRA TAB ================= */}
      {activeTab === 'meddra' && (
        <div className="space-y-4">
          {/* Verbatim hint bar */}
          {payload.eventVerbatim.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F1114] border border-[#2A303B] rounded-lg px-3 py-2 text-xs">
              <div className="min-w-0">
                <span className="text-[#7A8597]">Entered verbatim event: </span>
                <span className="font-medium text-[#F3F6FA]">&ldquo;{payload.eventVerbatim.trim()}&rdquo;</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSocFilter('ALL');
                  setHltFilter('ALL');
                  setMeddraQuery(payload.eventVerbatim.trim().split(/\s+/).slice(0, 2).join(' '));
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#38BDF8] hover:underline shrink-0 cursor-pointer"
              >
                <Search className="w-3 h-3" />
                Search verbatim
              </button>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="relative md:col-span-5">
              <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-2.5" />
              <input
                value={meddraQuery}
                onChange={(e) => setMeddraQuery(e.target.value)}
                placeholder="Search LLT, PT, HLT, HLGT, SOC, or SIM- code..."
                className={`${inputCls} pl-8`}
              />
            </div>
            <div className="md:col-span-4">
              <select
                value={socFilter}
                onChange={(e) => setSocFilter(e.target.value)}
                aria-label="Filter by System Organ Class"
                className={selectCls}
              >
                <option value="ALL">All SOCs ({SIMULATED_MEDDRA.length})</option>
                {socOptions.map(([soc, count]) => (
                  <option key={soc} value={soc}>
                    {soc} ({count})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3 flex gap-1.5">
              <select
                value={hltFilter}
                onChange={(e) => setHltFilter(e.target.value)}
                aria-label="Filter by High Level Term"
                className={selectCls}
              >
                <option value="ALL">All HLTs ({hltOptions.length})</option>
                {hltOptions.map((hlt) => (
                  <option key={hlt} value={hlt}>
                    {hlt}
                  </option>
                ))}
              </select>
              {hasMeddraFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setMeddraQuery('');
                    setSocFilter('ALL');
                    setHltFilter('ALL');
                  }}
                  title="Clear filters"
                  className="px-2 rounded-lg border border-[#2A303B] bg-[#0F1114] text-[#A3ADBC] hover:text-[#F3F6FA] hover:border-[#38BDF8]/40 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Browser + 5-Level Hierarchy Explorer */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
            {/* Results list */}
            <div className="xl:col-span-7 border border-[#2A303B] bg-[#0F1114] rounded-lg overflow-hidden flex flex-col">
              <div className="px-3 py-2 border-b border-white/[0.06] flex items-center justify-between text-[11px] text-[#7A8597]">
                <span>Matching concepts</span>
                <span className="tabular-nums">
                  {filteredMeddra.length} of {SIMULATED_MEDDRA.length}
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                {filteredMeddra.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#7A8597]">
                    No MedDRA training concepts match your search or SOC filter.
                  </div>
                ) : (
                  filteredMeddra.map((m) => {
                    const isPreview = previewMeddra?.code === m.code;
                    const isApplied =
                      payload.meddraPtCode === m.code &&
                      payload.meddraPt === m.pt &&
                      payload.meddraLlt === m.llt &&
                      payload.meddraSoc === m.soc;
                    return (
                      <div
                        key={m.code}
                        onClick={() => setPreviewMeddraCode(m.code)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPreviewMeddraCode(m.code);
                          }
                        }}
                        className={`px-3 py-2.5 flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer ${
                          isPreview
                            ? 'bg-[#38BDF8]/[0.08] border-l-2 border-l-[#38BDF8]'
                            : 'hover:bg-[#1E232B]/60 border-l-2 border-l-transparent'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-[#F3F6FA]">{m.pt}</span>
                            <span className="text-[11px] text-[#7A8597] tabular-nums">{m.code}</span>
                            {isApplied && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#34D399]">
                                <Check className="w-3 h-3" />
                                Applied
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#A3ADBC] truncate mt-0.5">
                            LLT: {m.llt}
                          </p>
                          <p className="text-[11px] text-[#7A8597] truncate">
                            {m.soc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewMeddraCode(m.code);
                            onApplyMeddra(m);
                          }}
                          className={`btn-tactile px-2.5 py-1 text-[11px] font-semibold rounded border shrink-0 cursor-pointer transition-colors ${
                            isApplied
                              ? 'text-[#34D399] border-[#34D399]/35 bg-[#34D399]/10'
                              : 'text-[#38BDF8] border-[#38BDF8]/35 hover:bg-[#38BDF8]/15'
                          }`}
                        >
                          {isApplied ? 'Applied' : 'Apply'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* 5-Level Hierarchy Explorer */}
            <div className="xl:col-span-5 border border-[#2A303B] bg-[#16191F] rounded-lg p-3.5 flex flex-col justify-between gap-3">
              {previewMeddra ? (
                <>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-[#7A8597]">
                          5-Level Hierarchy Path
                        </p>
                        <p className="text-xs font-semibold text-[#F3F6FA] mt-0.5">
                          {previewMeddra.pt}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-[#38BDF8] tabular-nums shrink-0">
                        {previewMeddra.code}
                      </span>
                    </div>

                    {/* Vertical Tree */}
                    <div className="space-y-1.5 relative">
                      {[
                        {
                          level: 'SOC',
                          title: 'System Organ Class',
                          value: previewMeddra.soc,
                          highlight: false,
                          indent: 'ml-0',
                        },
                        {
                          level: 'HLGT',
                          title: 'High Level Group Term',
                          value: previewMeddra.hlgt,
                          highlight: false,
                          indent: 'ml-2.5',
                        },
                        {
                          level: 'HLT',
                          title: 'High Level Term',
                          value: previewMeddra.hlt,
                          highlight: false,
                          indent: 'ml-5',
                        },
                        {
                          level: 'PT',
                          title: 'Preferred Term · Analysis Level',
                          value: previewMeddra.pt,
                          highlight: true,
                          indent: 'ml-7',
                        },
                        {
                          level: 'LLT',
                          title: 'Lowest Level Term · Verbatim Match',
                          value: previewMeddra.llt,
                          highlight: false,
                          indent: 'ml-9',
                        },
                      ].map((node, idx) => (
                        <div key={node.level} className={`flex items-start gap-2 ${node.indent}`}>
                          <span className="mt-1 text-[#4B5563] shrink-0">
                            {idx === 0 ? (
                              <span className="block w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                            ) : (
                              <ChevronRight className="w-3 h-3 text-[#4B5563]" />
                            )}
                          </span>
                          <div
                            className={`flex-1 min-w-0 rounded px-2 py-1.5 border ${
                              node.highlight
                                ? 'bg-[#38BDF8]/[0.09] border-[#38BDF8]/40'
                                : 'bg-[#0F1114]/70 border-white/[0.06]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-semibold tracking-wide ${
                                  node.highlight ? 'text-[#38BDF8]' : 'text-[#7A8597]'
                                }`}
                              >
                                {node.level}
                              </span>
                              <span className="text-[10px] text-[#7A8597] truncate">
                                {node.title}
                              </span>
                            </div>
                            <p
                              className={`text-xs mt-0.5 leading-snug ${
                                node.highlight
                                  ? 'font-semibold text-[#F3F6FA]'
                                  : 'text-[#CBD5E1]'
                              }`}
                            >
                              {node.value}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onApplyMeddra(previewMeddra)}
                      className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#38BDF8] text-[#0F1114] hover:bg-[#7DD3FC] cursor-pointer transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply Hierarchy to Case
                    </button>
                    {meddraValidation.hasAnyField && (
                      <button
                        type="button"
                        onClick={onClearMeddra}
                        title="Clear MedDRA fields"
                        className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[#2A303B] text-[#A3ADBC] hover:text-[#FB7185] hover:border-[#FB7185]/40 cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#7A8597]">Select a term to inspect its hierarchy.</p>
              )}
            </div>
          </div>

          {/* Interactive Hierarchical Validation Panel */}
          {showValidator && (
            <div className="border border-[#2A303B] bg-[#0F1114] rounded-lg p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 ${
                      meddraValidation.status === 'valid'
                        ? 'text-[#34D399]'
                        : meddraValidation.status === 'mismatch'
                        ? 'text-[#FB7185]'
                        : meddraValidation.status === 'incomplete'
                        ? 'text-[#FBBF24]'
                        : 'text-[#7A8597]'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#F3F6FA]">
                      Hierarchical SOC · PT · LLT Validator
                    </p>
                    <p
                      className={`text-[11px] ${
                        meddraValidation.status === 'valid'
                          ? 'text-[#34D399]'
                          : meddraValidation.status === 'mismatch'
                          ? 'text-[#FB7185]'
                          : meddraValidation.status === 'incomplete'
                          ? 'text-[#FBBF24]'
                          : 'text-[#7A8597]'
                      }`}
                    >
                      {meddraValidation.summary}
                    </p>
                  </div>
                </div>

                {meddraValidation.status !== 'valid' && meddraValidation.referenceTerm && (
                  <button
                    type="button"
                    onClick={() => onApplyMeddra(meddraValidation.referenceTerm!)}
                    className="btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8] hover:bg-[#38BDF8]/20 shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Auto-Align to Valid Chain
                  </button>
                )}
              </div>

              {/* Editable hierarchy fields so students can practice & verify parent-child links */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#A3ADBC] mb-1">
                    SOC (Primary Axis)
                  </label>
                  <select
                    value={payload.meddraSoc}
                    onChange={(e) => onUpdateMeddraField('meddraSoc', e.target.value)}
                    className={`${selectCls} ${
                      payload.meddraSoc && payload.meddraPt && !meddraValidation.ptMatchesSoc
                        ? 'border-[#FB7185]/60'
                        : ''
                    }`}
                  >
                    <option value="">Select SOC...</option>
                    {socOptions.map(([soc]) => (
                      <option key={soc} value={soc}>
                        {soc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#A3ADBC] mb-1">
                    PT (Preferred Term)
                  </label>
                  <select
                    value={payload.meddraPt}
                    onChange={(e) => onUpdateMeddraField('meddraPt', e.target.value)}
                    className={`${selectCls} ${
                      payload.meddraPt && payload.meddraSoc && !meddraValidation.ptMatchesSoc
                        ? 'border-[#FB7185]/60'
                        : ''
                    }`}
                  >
                    <option value="">Select PT...</option>
                    {allPts.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#A3ADBC] mb-1">
                    LLT (Lowest Level Term)
                  </label>
                  <select
                    value={payload.meddraLlt}
                    onChange={(e) => onUpdateMeddraField('meddraLlt', e.target.value)}
                    className={`${selectCls} ${
                      payload.meddraLlt && payload.meddraPt && !meddraValidation.lltMatchesPt
                        ? 'border-[#FB7185]/60'
                        : ''
                    }`}
                  >
                    <option value="">Select LLT...</option>
                    {allLlts.map((llt) => (
                      <option key={llt} value={llt}>
                        {llt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4-point validation checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 text-[11px]">
                {[
                  {
                    ok: meddraValidation.verbatimPresent,
                    label: 'Verbatim event entered',
                  },
                  {
                    ok: meddraValidation.lltMatchesPt,
                    label: 'LLT rolls up to PT',
                  },
                  {
                    ok: meddraValidation.ptMatchesSoc,
                    label: 'PT maps to primary SOC',
                  },
                  {
                    ok: meddraValidation.codeValid,
                    label: `Code matches PT (${payload.meddraPtCode || 'missing'})`,
                  },
                ].map((chk) => (
                  <div
                    key={chk.label}
                    className={`flex items-center gap-1.5 rounded px-2 py-1.5 border ${
                      chk.ok
                        ? 'border-[#34D399]/25 bg-[#34D399]/[0.06] text-[#34D399]'
                        : 'border-white/[0.06] bg-[#16191F] text-[#7A8597]'
                    }`}
                  >
                    {chk.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <span className="w-3 h-3 rounded-full border border-[#4B5563] shrink-0" />
                    )}
                    <span className="truncate">{chk.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= WHODRUG TAB ================= */}
      {activeTab === 'whodrug' && (
        <div className="space-y-4">
          {/* Suspect drug reference hint */}
          {payload.suspectDrugName.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F1114] border border-[#2A303B] rounded-lg px-3 py-2 text-xs">
              <div className="min-w-0">
                <span className="text-[#7A8597]">Entered suspect product: </span>
                <span className="font-medium text-[#F3F6FA]">{payload.suspectDrugName.trim()}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAtcGroupFilter('ALL');
                  setRouteFilter('ALL');
                  setDrugQuery(payload.suspectDrugName.trim().split(/\s+/)[0]);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#38BDF8] hover:underline shrink-0 cursor-pointer"
              >
                <Search className="w-3 h-3" />
                Search product
              </button>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="relative md:col-span-5">
              <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-2.5" />
              <input
                value={drugQuery}
                onChange={(e) => setDrugQuery(e.target.value)}
                placeholder="Search trade name, active ingredient, ATC code, or WDS-..."
                className={`${inputCls} pl-8`}
              />
            </div>
            <div className="md:col-span-4">
              <select
                value={atcGroupFilter}
                onChange={(e) => setAtcGroupFilter(e.target.value)}
                aria-label="Filter by ATC Level 1 class"
                className={selectCls}
              >
                <option value="ALL">All ATC Classes ({SIMULATED_WHODRUG.length})</option>
                {atcGroups.map((letter) => (
                  <option key={letter} value={letter}>
                    {ATC_LEVEL1_LABELS[letter] || `${letter} · Therapeutic group`}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3 flex gap-1.5">
              <select
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                aria-label="Filter by route of administration"
                className={selectCls}
              >
                <option value="ALL">All Routes</option>
                {routeOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {hasDrugFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setDrugQuery('');
                    setAtcGroupFilter('ALL');
                    setRouteFilter('ALL');
                  }}
                  title="Clear filters"
                  className="px-2 rounded-lg border border-[#2A303B] bg-[#0F1114] text-[#A3ADBC] hover:text-[#F3F6FA] hover:border-[#38BDF8]/40 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Browser + Detail Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
            <div className="xl:col-span-7 border border-[#2A303B] bg-[#0F1114] rounded-lg overflow-hidden">
              <div className="px-3 py-2 border-b border-white/[0.06] flex items-center justify-between text-[11px] text-[#7A8597]">
                <span>Matching medicinal products</span>
                <span className="tabular-nums">
                  {filteredDrugs.length} of {SIMULATED_WHODRUG.length}
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                {filteredDrugs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#7A8597]">
                    No WHODrug training products match your filters.
                  </div>
                ) : (
                  filteredDrugs.map((d) => {
                    const isPreview = previewDrug?.drugCode === d.drugCode;
                    const isApplied = payload.whoDrugCode === d.drugCode;
                    return (
                      <div
                        key={d.drugCode}
                        onClick={() => setPreviewDrugCode(d.drugCode)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPreviewDrugCode(d.drugCode);
                          }
                        }}
                        className={`px-3 py-2.5 flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer ${
                          isPreview
                            ? 'bg-[#38BDF8]/[0.08] border-l-2 border-l-[#38BDF8]'
                            : 'hover:bg-[#1E232B]/60 border-l-2 border-l-transparent'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-[#F3F6FA]">{d.tradeName}</span>
                            {isApplied && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#34D399]">
                                <Check className="w-3 h-3" />
                                Applied
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#A3ADBC] truncate mt-0.5">
                            {d.activeIngredient}
                          </p>
                          <p className="text-[11px] text-[#7A8597] truncate tabular-nums">
                            {d.drugCode} · ATC {d.atcCode} · {d.route} · {d.regionHint}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewDrugCode(d.drugCode);
                            onApplyWhoDrug(d);
                          }}
                          className={`btn-tactile px-2.5 py-1 text-[11px] font-semibold rounded border shrink-0 cursor-pointer transition-colors ${
                            isApplied
                              ? 'text-[#34D399] border-[#34D399]/35 bg-[#34D399]/10'
                              : 'text-[#38BDF8] border-[#38BDF8]/35 hover:bg-[#38BDF8]/15'
                          }`}
                        >
                          {isApplied ? 'Applied' : 'Apply'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* WHODrug Record Card */}
            <div className="xl:col-span-5 border border-[#2A303B] bg-[#16191F] rounded-lg p-3.5 flex flex-col justify-between gap-3">
              {previewDrug ? (
                <>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-[#7A8597]">
                          Product Record Details
                        </p>
                        <p className="text-sm font-semibold text-[#F3F6FA] mt-0.5">
                          {previewDrug.tradeName}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-[#38BDF8] tabular-nums shrink-0">
                        {previewDrug.drugCode}
                      </span>
                    </div>

                    <dl className="space-y-2 text-xs">
                      {[
                        { label: 'Active Ingredient', value: previewDrug.activeIngredient },
                        { label: 'ATC Code', value: previewDrug.atcCode, tabular: true },
                        { label: 'ATC Therapeutic Class', value: previewDrug.atcClass },
                        { label: 'Route of Admin', value: previewDrug.route },
                        { label: 'Formulation', value: previewDrug.formulation },
                        { label: 'Market / Region', value: previewDrug.regionHint },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-start justify-between gap-3 pb-1.5 border-b border-white/[0.05] last:border-b-0"
                        >
                          <dt className="text-[11px] text-[#7A8597] shrink-0">{row.label}</dt>
                          <dd
                            className={`text-right text-[#F3F6FA] font-medium ${
                              row.tabular ? 'tabular-nums text-[#38BDF8]' : ''
                            }`}
                          >
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onApplyWhoDrug(previewDrug)}
                      className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#38BDF8] text-[#0F1114] hover:bg-[#7DD3FC] cursor-pointer transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply Product to Case
                    </button>
                    {payload.whoDrugCode && (
                      <button
                        type="button"
                        onClick={onClearWhoDrug}
                        title="Clear WHODrug fields"
                        className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[#2A303B] text-[#A3ADBC] hover:text-[#FB7185] hover:border-[#FB7185]/40 cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#7A8597]">Select a product to inspect details.</p>
              )}
            </div>
          </div>

          {/* WHODrug Validation Panel */}
          <div className="border border-[#2A303B] bg-[#0F1114] rounded-lg p-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    drugValidation.status === 'valid'
                      ? 'text-[#34D399]'
                      : drugValidation.status === 'mismatch'
                      ? 'text-[#FB7185]'
                      : drugValidation.status === 'incomplete'
                      ? 'text-[#FBBF24]'
                      : 'text-[#7A8597]'
                  }`}
                />
                <div>
                  <p className="text-xs font-semibold text-[#F3F6FA]">WHODrug Product Validator</p>
                  <p
                    className={`text-[11px] ${
                      drugValidation.status === 'valid'
                        ? 'text-[#34D399]'
                        : drugValidation.status === 'mismatch'
                        ? 'text-[#FB7185]'
                        : drugValidation.status === 'incomplete'
                        ? 'text-[#FBBF24]'
                        : 'text-[#7A8597]'
                    }`}
                  >
                    {drugValidation.summary}
                  </p>
                </div>
              </div>
              {drugValidation.status !== 'valid' && drugValidation.referenceDrug && (
                <button
                  type="button"
                  onClick={() => onApplyWhoDrug(drugValidation.referenceDrug!)}
                  className="btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8] hover:bg-[#38BDF8]/20 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  Auto-Align Product
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
              {[
                { ok: drugValidation.codeExists, label: `Code valid (${payload.whoDrugCode || 'missing'})` },
                { ok: drugValidation.activeMatches, label: 'Active ingredient matches' },
                { ok: drugValidation.atcMatches, label: 'ATC code matches' },
                { ok: drugValidation.routeMatches, label: 'Route matches product' },
              ].map((chk) => (
                <div
                  key={chk.label}
                  className={`flex items-center gap-1.5 rounded px-2 py-1.5 border ${
                    chk.ok
                      ? 'border-[#34D399]/25 bg-[#34D399]/[0.06] text-[#34D399]'
                      : 'border-white/[0.06] bg-[#16191F] text-[#7A8597]'
                  }`}
                >
                  {chk.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <span className="w-3 h-3 rounded-full border border-[#4B5563] shrink-0" />
                  )}
                  <span className="truncate">{chk.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
