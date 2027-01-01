import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Lock,
  Search,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { CASE_SPECIALTIES, SYNTHETIC_CASES } from '../data/cases';
import task12WeekArt from '../assets/images/pv_icsr_anatomy_xray_1798830381682.jpg';

type StatusFilter = 'all' | 'unlocked' | 'graded' | 'draft' | 'locked';

const WEEK_LIST = Array.from({ length: 12 }, (_, i) => i + 1);

export function CaseLibrary({
  onOpenCase,
  initialWeek = 'all',
  onClearInitialWeek,
}: {
  onOpenCase: (caseId: string) => void;
  initialWeek?: number | 'all';
  onClearInitialWeek?: () => void;
}) {
  const { isTrainer, isLead } = useAuth();
  const {
    caseWorks,
    unlockedWeek,
    weekProgress,
    minPassAccuracy,
    isWeekUnlocked,
    isCaseUnlocked,
    isDemoCase,
    demoCompletedCount,
    demoTotalCount,
    trainerUnlockAll,
    setTrainerUnlockAll,
    getNextUnlockedCaseId,
  } = useWorkspace();

  const [selectedWeek, setSelectedWeek] = useState<number | 'all'>(initialWeek);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Jump cleanly to any week requested from the Overview Unlock Map (e.g. clicking W3)
  useEffect(() => {
    setSelectedWeek(initialWeek);
    if (typeof initialWeek === 'number') {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(`week-section-${initialWeek}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => window.clearTimeout(timer);
    }
  }, [initialWeek]);

  const channels = useMemo(
    () => Array.from(new Set(SYNTHETIC_CASES.map((c) => c.channel))).sort(),
    []
  );

  const weekStats = useMemo(() => {
    return WEEK_LIST.map((wk) => {
      const wp = weekProgress[wk];
      const casesInWeek = SYNTHETIC_CASES.filter((c) => c.weekNumber === wk);
      const graded = wp ? wp.graded : casesInWeek.filter((c) => caseWorks[c.id]?.status === 'graded').length;
      const passed = wp ? wp.passed : 0;
      const required = wp ? wp.required : Math.min(2, casesInWeek.length);
      const unlocked = isWeekUnlocked(wk);
      const satisfied = wp ? wp.satisfied : false;
      const complete = wp ? wp.completedAll : false;
      const isActiveCurrent = wk === unlockedWeek && unlocked && !satisfied;
      return { week: wk, total: casesInWeek.length, graded, passed, required, unlocked, satisfied, complete, isActiveCurrent };
    });
  }, [caseWorks, isWeekUnlocked, unlockedWeek, weekProgress]);

  const totals = useMemo(() => {
    const total = SYNTHETIC_CASES.length;
    const unlocked = SYNTHETIC_CASES.filter((c) => isCaseUnlocked(c.id)).length;
    const graded = SYNTHETIC_CASES.filter((c) => caseWorks[c.id]?.status === 'graded').length;
    return { total, unlocked, graded };
  }, [caseWorks, isCaseUnlocked]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SYNTHETIC_CASES.filter((c) => {
      const unlocked = isCaseUnlocked(c.id);
      const cw = caseWorks[c.id];
      const isGraded = cw?.status === 'graded';
      const isDraft = cw?.status === 'draft';

      if (selectedWeek !== 'all' && c.weekNumber !== selectedWeek) return false;
      if (specialtyFilter !== 'all' && c.specialty !== specialtyFilter) return false;
      if (channelFilter !== 'all' && c.channel !== channelFilter) return false;

      if (statusFilter === 'unlocked' && !unlocked) return false;
      if (statusFilter === 'graded' && !isGraded) return false;
      if (statusFilter === 'draft' && !isDraft) return false;
      if (statusFilter === 'locked' && unlocked) return false;

      if (q) {
        const hay = `${c.id} ${c.title} ${c.subtitle} ${c.specialty} ${c.channel} ${c.country} ${c.difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedWeek, specialtyFilter, channelFilter, statusFilter, searchQuery, caseWorks, isCaseUnlocked]);

  // Group filtered cases cleanly by week (with crisp visual divider lines between each week!)
  const groupedByWeek = useMemo(() => {
    const map = new Map<number, typeof filteredCases>();
    for (const c of filteredCases) {
      const list = map.get(c.weekNumber) || [];
      list.push(c);
      map.set(c.weekNumber, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredCases]);

  const nextCaseId = getNextUnlockedCaseId();
  const nextCase = SYNTHETIC_CASES.find((c) => c.id === nextCaseId) || SYNTHETIC_CASES[0];

  const handleSelectWeek = (wk: number | 'all') => {
    setSelectedWeek(wk);
    if (wk === 'all' && onClearInitialWeek) onClearInitialWeek();
  };

  const resetFilters = () => {
    setSelectedWeek('all');
    if (onClearInitialWeek) onClearInitialWeek();
    setStatusFilter('all');
    setSpecialtyFilter('all');
    setChannelFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="max-w-[1300px] mx-auto space-y-6">
      {/* Dark Clinical Hero Header */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2A303B] bg-[#070B10]">
        <img
          src={task12WeekArt}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-right opacity-65"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D12] via-[#090D12]/82 to-[#090D12]/18"
          aria-hidden="true"
        />
        <div className="relative p-5 sm:p-6 lg:p-8 flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono text-[#34D399] mb-1.5">
              {isLead
                ? `Free Demo · ${demoTotalCount} of ${totals.total} Cases Unlocked`
                : `12-Week Task · Weeks 1–12 · Active: Week ${unlockedWeek}`}
            </p>
            <h1 className="text-3xl font-semibold text-[#F3F6FA]">
              {totals.total} Pharmacovigilance Case Studies
            </h1>
            <p className="text-sm text-[#CBD5E1] mt-1.5 max-w-2xl">
              {isLead ? (
                <>
                  Try <strong className="text-[#34D399]">2 foundational Week 1 cases</strong> free with instant field-level grading. The remaining {totals.total - demoTotalCount} cases and Projects 1–2 unlock once our admissions team converts your account to an enrolled Student.
                </>
              ) : (
                <>
                  Your current active week is highlighted in <strong className="text-[#34D399]">green</strong>. Click any week chip below to view its cases, pick one to start, and pass at least <strong className="text-[#F3F6FA]">2 cases</strong> (or the final exam in W12) at ≥{minPassAccuracy}% to unlock the next week.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 max-w-full">
            {isTrainer && (
              <button
                type="button"
                onClick={() => setTrainerUnlockAll(!trainerUnlockAll)}
                className={`btn-tactile inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                  trainerUnlockAll
                    ? 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40'
                    : 'bg-[#16191F]/90 text-[#F3F6FA] border-white/15 hover:border-[#38BDF8]/40'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {trainerUnlockAll ? 'Admin: Previewing All 12 Weeks' : 'Admin: Preview Student Locks'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenCase(nextCase.id)}
              className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer max-w-full"
            >
              <Sparkles className="w-4 h-4" />
              {isLead ? `Open Demo: ${nextCase.id}` : `Resume W${nextCase.weekNumber}: ${nextCase.id}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-[#16191F] border border-[#2A303B] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#2A303B]">
        <div className="p-4 lg:p-5">
          <p className="text-xs text-[#A3ADBC] mb-0.5">{isLead ? 'Access Tier' : 'Current Active Week'}</p>
          <p className="font-mono text-xl font-semibold text-[#34D399] tabular-nums">
            {isLead ? 'Free Demo' : `Week ${unlockedWeek}`}{' '}
            {!isLead && <span className="text-xs font-normal text-[#7A8597]">of 12</span>}
          </p>
        </div>
        <div className="p-4 lg:p-5">
          <p className="text-xs text-[#A3ADBC] mb-0.5">Available to Practice</p>
          <p className="font-mono text-xl font-semibold text-[#38BDF8] tabular-nums">
            {totals.unlocked} <span className="text-xs font-normal text-[#7A8597]">/ {totals.total}</span>
          </p>
        </div>
        <div className="p-4 lg:p-5">
          <p className="text-xs text-[#A3ADBC] mb-0.5">{isLead ? 'Demo Cases Graded' : 'Graded Cases'}</p>
          <p className="font-mono text-xl font-semibold text-[#F3F6FA] tabular-nums">
            {isLead ? `${demoCompletedCount} / ${demoTotalCount}` : totals.graded}{' '}
            <span className="text-xs font-normal text-[#7A8597]">completed</span>
          </p>
        </div>
        <div className="p-4 lg:p-5">
          <p className="text-xs text-[#A3ADBC] mb-0.5">{isLead ? 'Full Program' : 'Active Week Goal'}</p>
          <p className="font-mono text-xl font-semibold text-[#34D399] tabular-nums">
            {isLead
              ? `${totals.total - demoTotalCount} Locked`
              : weekProgress[unlockedWeek]
              ? `${Math.min(weekProgress[unlockedWeek].passed, weekProgress[unlockedWeek].required)} / ${weekProgress[unlockedWeek].required}`
              : '0 / 2'}{' '}
            <span className="text-xs font-normal text-[#7A8597]">
              {isLead
                ? 'Enroll to unlock'
                : unlockedWeek < 12
                ? `to unlock W${unlockedWeek + 1}`
                : 'Final Exam'}
            </span>
          </p>
        </div>
      </section>

      {/* Week 1–12 Unlock Ribbon (Green highlights where the student left off!) */}
      <section className="bg-[#16191F] border border-[#2A303B] rounded-xl p-4 lg:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-xs font-semibold text-[#F3F6FA]">Weekly Unlock Schedule</h2>
            <div className="flex items-center gap-3 text-[11px] text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                Current Week (W{unlockedWeek})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                Passed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-2.5 h-2.5 text-[#64748B]" />
                Locked
              </span>
            </div>
          </div>
          {selectedWeek !== 'all' && (
            <button
              type="button"
              onClick={() => handleSelectWeek('all')}
              className="btn-tactile text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
            >
              Show all 12 weeks
            </button>
          )}
        </div>
        <div className="flex items-stretch gap-2 overflow-x-auto max-w-full overscroll-x-contain pb-1">
          <button
            type="button"
            onClick={() => handleSelectWeek('all')}
            className={`btn-tactile px-3.5 py-2.5 rounded-lg border text-left shrink-0 cursor-pointer ${
              selectedWeek === 'all'
                ? 'bg-[#38BDF8] border-[#38BDF8] text-[#08111A]'
                : 'bg-[#0F1114] border-[#2A303B] text-[#CBD5E1] hover:border-[#38BDF8]/50'
            }`}
          >
            <p className="text-[11px] font-semibold whitespace-nowrap">All Weeks</p>
            <p className={`text-[11px] font-mono tabular-nums mt-0.5 ${selectedWeek === 'all' ? 'text-[#08111A]/80' : 'text-[#7A8597]'}`}>
              {totals.graded}/{totals.total}
            </p>
          </button>

          {weekStats.map((w) => {
            const selected = selectedWeek === w.week;
            return (
              <button
                key={w.week}
                type="button"
                onClick={() => handleSelectWeek(w.week)}
                className={`btn-tactile min-w-[96px] px-3 py-2.5 rounded-lg border text-left shrink-0 cursor-pointer ${
                  selected && w.isActiveCurrent
                    ? 'bg-[#34D399] border-[#34D399] text-[#08111A]'
                    : selected
                    ? 'bg-[#38BDF8] border-[#38BDF8] text-[#08111A]'
                    : w.isActiveCurrent
                    ? 'bg-[#10B981]/20 border-[#34D399] text-[#ECFDF5] shadow-[0_0_12px_-4px_rgba(52,211,153,0.45)]'
                    : w.satisfied
                    ? 'bg-[#38BDF8]/12 border-[#38BDF8]/40 text-[#F3F6FA] hover:bg-[#38BDF8]/20'
                    : w.unlocked
                    ? 'bg-[#0F1114] border-[#2A303B] text-[#F3F6FA] hover:border-[#38BDF8]/50'
                    : 'bg-[#0F1114]/60 border-white/[0.06] text-[#7A8597] hover:border-white/[0.15]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-semibold whitespace-nowrap">W{w.week}</span>
                  {w.satisfied ? (
                    <CheckCircle2
                      className={`w-3 h-3 shrink-0 ${
                        selected ? 'text-[#08111A]' : 'text-[#38BDF8]'
                      }`}
                    />
                  ) : w.isActiveCurrent ? (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        selected ? 'bg-[#08111A]' : 'bg-[#34D399]'
                      }`}
                    />
                  ) : w.unlocked ? (
                    <Unlock className={`w-3 h-3 shrink-0 ${selected ? 'text-[#08111A]' : 'text-[#38BDF8]'}`} />
                  ) : (
                    <Lock className={`w-3 h-3 shrink-0 ${selected ? 'text-[#08111A]' : 'text-[#475569]'}`} />
                  )}
                </div>
                <p
                  className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                    selected
                      ? 'text-[#08111A]/80'
                      : w.isActiveCurrent
                      ? 'text-[#A7F3D0]'
                      : w.unlocked
                      ? 'text-[#A3ADBC]'
                      : 'text-[#475569]'
                  }`}
                >
                  {isLead
                    ? w.week === 1
                      ? `Demo · ${demoCompletedCount}/${demoTotalCount}`
                      : 'Enroll'
                    : w.isActiveCurrent
                    ? `Now · ${w.passed}/${w.required}`
                    : `${w.passed}/${w.required} req`}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Filters */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search drug, event, specialty, or case ID..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex max-w-full bg-[#16191F] border border-[#2A303B] rounded-lg p-0.5 overflow-x-auto overscroll-x-contain">
            {([
              { id: 'all', label: 'All' },
              { id: 'unlocked', label: 'Unlocked' },
              { id: 'graded', label: 'Graded' },
              { id: 'draft', label: 'Draft' },
              { id: 'locked', label: 'Locked' },
            ] as { id: StatusFilter; label: string }[]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={(e) => {
                  setStatusFilter(opt.id);
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }}
                className={`btn-tactile shrink-0 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  statusFilter === opt.id
                    ? 'bg-[#38BDF8] text-[#08111A] font-semibold'
                    : 'text-[#A3ADBC] hover:text-[#F3F6FA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            aria-label="Filter by specialty"
            className="px-3 py-2 text-xs font-medium bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] focus:outline-none focus:border-[#38BDF8]"
          >
            <option value="all">All Specialties</option>
            {CASE_SPECIALTIES.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter by intake channel"
            className="px-3 py-2 text-xs font-medium bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] focus:outline-none focus:border-[#38BDF8]"
          >
            <option value="all">All Channels</option>
            {channels.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Week-Separated Case Grid with Crisp Light Divider Lines */}
      {groupedByWeek.length === 0 ? (
        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-10 text-center">
          <p className="text-xl font-semibold text-[#F3F6FA] mb-2">No cases match these filters</p>
          <p className="text-sm text-[#A3ADBC] mb-4">
            Try clearing your search or switching back to all weeks.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByWeek.map(([wk, weekCases], groupIdx) => {
            const wStat = weekStats.find((s) => s.week === wk);
            const isCurrent = Boolean(wStat?.isActiveCurrent);
            const isUnlocked = Boolean(wStat?.unlocked);
            const isPassed = Boolean(wStat?.satisfied);

            return (
              <section
                key={wk}
                id={`week-section-${wk}`}
                className={`${groupIdx > 0 ? 'pt-7 border-t border-white/[0.14]' : ''} scroll-mt-24`}
              >
                {/* Clean Week Separator Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-lg font-mono text-xs font-bold border ${
                        isCurrent
                          ? 'bg-[#10B981]/20 border-[#34D399] text-[#34D399]'
                          : isPassed
                          ? 'bg-[#38BDF8]/12 border-[#38BDF8]/40 text-[#38BDF8]'
                          : isUnlocked
                          ? 'bg-[#16191F] border-[#2A303B] text-[#CBD5E1]'
                          : 'bg-[#12151A] border-white/[0.08] text-[#64748B]'
                      }`}
                    >
                      Week {wk}
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-[#F3F6FA] flex items-center gap-2">
                        {wk === 12
                          ? 'Final Exam Case Study'
                          : `Week ${wk} Case Studies (${weekCases.length} ${weekCases.length === 1 ? 'case' : 'cases'})`}
                        {isCurrent && (
                          <span className="text-[11px] font-medium text-[#34D399]">
                            · Where you left off
                          </span>
                        )}
                        {isPassed && (
                          <span className="text-[11px] font-medium text-[#38BDF8]">
                            · Passed
                          </span>
                        )}
                        {!isUnlocked && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        )}
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs font-mono tabular-nums text-[#94A3B8]">
                    {wStat ? `${wStat.passed}/${wStat.required} passed` : '0/2 passed'}
                    {wk === 6 && ' · Passing unlocks Project 1'}
                    {wk < 12 && wk !== 6 && isUnlocked && !isPassed && ` · Pass ${wStat?.required ?? 2} of ${wStat?.total ?? weekCases.length} to unlock W${wk + 1}`}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {weekCases.map((c) => {
                    const realCaseIdx =
                      SYNTHETIC_CASES.filter((x) => x.weekNumber === c.weekNumber).findIndex(
                        (x) => x.id === c.id
                      ) + 1;
                    const unlocked = isCaseUnlocked(c.id);
                    const demoOpen = isLead && isDemoCase(c.id);
                    const cw = caseWorks[c.id];
                    const isGraded = cw?.status === 'graded';
                    const casePassed = isGraded && (cw?.accuracyScore ?? 0) >= minPassAccuracy;
                    const isDraft = cw?.status === 'draft';
                    const isExam = Boolean(c.isFinalExam);
                    const isOptionalBonus = !isLead && unlocked && !casePassed && Boolean(isPassed);

                    return (
                      <article
                        key={c.id}
                        className={`rounded-xl border p-5 flex flex-col justify-between ${
                          !unlocked
                            ? 'bg-[#12151A]/70 border-white/[0.06] text-[#7A8597]'
                            : isCurrent && !casePassed
                            ? 'card-interactive bg-[#111C18] border-[#34D399]/55 shadow-[0_0_24px_-12px_rgba(52,211,153,0.35)]'
                            : isExam
                            ? 'card-interactive border-[#38BDF8]/45 text-[#F3F6FA]'
                            : 'card-interactive bg-[#16191F] border-[#2A303B]'
                        }`}
                        style={
                          unlocked && isExam
                            ? { background: 'linear-gradient(155deg, #16191F 0%, #0C2538 100%)' }
                            : undefined
                        }
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <p
                              className={`text-[11px] font-mono tabular-nums ${
                                isCurrent && !casePassed
                                  ? 'text-[#34D399]'
                                  : unlocked
                                  ? 'text-[#38BDF8]'
                                  : 'text-[#475569]'
                              }`}
                            >
                              W{c.weekNumber} · Case {realCaseIdx} <span aria-hidden="true" className="text-[#475569] mx-0.5">·</span> {c.id}
                            </p>
                            <p
                              className={`text-[11px] font-medium tabular-nums whitespace-nowrap ${
                                !unlocked
                                  ? 'text-[#475569]'
                                  : casePassed
                                  ? 'text-[#38BDF8]'
                                  : isGraded
                                  ? 'text-[#FB7185]'
                                  : isOptionalBonus
                                  ? 'text-[#38BDF8]'
                                  : isDraft
                                  ? 'text-[#FBBF24]'
                                  : isCurrent
                                  ? 'text-[#34D399]'
                                  : 'text-[#A3ADBC]'
                              }`}
                            >
                              {!unlocked
                                ? isLead
                                  ? 'Enroll to Unlock'
                                  : 'Locked'
                                : casePassed
                                ? `Passed · ${cw.accuracyScore}%`
                                : isGraded
                                ? `Retry · ${cw.accuracyScore}%`
                                : demoOpen
                                ? isDraft
                                  ? 'Free Demo · Draft'
                                  : 'Free Demo'
                                : isOptionalBonus
                                ? 'Optional Bonus'
                                : isDraft
                                ? 'Draft saved'
                                : 'Required (2/wk)'}
                            </p>
                          </div>

                          <h3
                            className={`text-base font-semibold leading-snug mb-1.5 ${
                              !unlocked ? 'text-[#A3ADBC]' : 'text-[#F3F6FA]'
                            }`}
                          >
                            {c.title}
                          </h3>
                          <p
                            className={`text-xs leading-relaxed mb-4 line-clamp-2 ${
                              !unlocked ? 'text-[#7A8597]' : 'text-[#A3ADBC]'
                            }`}
                          >
                            {c.subtitle}
                          </p>

                          <p className={`text-[11px] mb-5 ${!unlocked ? 'text-[#475569]' : 'text-[#7A8597]'}`}>
                            {c.specialty} <span aria-hidden="true">·</span> {c.channel}{' '}
                            <span aria-hidden="true">·</span> {c.difficulty}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
                          <span className={`text-[11px] font-mono tabular-nums ${!unlocked ? 'text-[#475569]' : 'text-[#7A8597]'}`}>
                            {c.country}
                          </span>

                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onOpenCase(c.id)}
                              className={`btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                                casePassed
                                  ? 'bg-[#38BDF8]/15 text-[#7DD3FC] hover:bg-[#38BDF8]/25 border border-[#38BDF8]/35'
                                  : isGraded
                                  ? 'bg-[#F43F5E]/15 text-[#FB7185] hover:bg-[#F43F5E]/25 border border-[#FB7185]/35'
                                  : isDraft
                                  ? 'bg-[#F59E0B]/15 text-[#FBBF24] hover:bg-[#F59E0B]/25 border border-[#FBBF24]/35'
                                  : isOptionalBonus
                                  ? 'bg-[#0F1114] text-[#38BDF8] hover:bg-[#38BDF8]/10 border border-[#38BDF8]/35'
                                  : isCurrent
                                  ? 'bg-[#34D399] text-[#08111A] hover:bg-[#6EE7B7]'
                                  : 'bg-[#38BDF8] text-[#08111A] hover:bg-[#7DD3FC]'
                              }`}
                            >
                              {casePassed
                                ? 'Review Grade'
                                : isGraded
                                ? 'Retry to Pass'
                                : isDraft
                                ? 'Continue Draft'
                                : isExam
                                ? 'Start Final Exam'
                                : isOptionalBonus
                                ? 'Practice Bonus'
                                : 'Start Case'}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : isLead ? (
                            <button
                              type="button"
                              onClick={() => onOpenCase(c.id)}
                              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E232B] text-[#CBD5E1] border border-white/[0.1] hover:border-[#38BDF8]/40 hover:text-[#F3F6FA] cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Lock className="w-3.5 h-3.5 text-[#FBBF24]" />
                              Enroll to Unlock
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E232B] text-[#7A8597] border border-white/[0.06] cursor-not-allowed whitespace-nowrap shrink-0"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              Pass W{Math.max(1, c.weekNumber - 1)} First
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
