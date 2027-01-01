import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FileSearch,
  FolderOpen,
  Lock,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import {
  ASSESSMENT_WEIGHTS,
  CORE_COMPETENCIES,
  CURRICULUM_ROADMAP,
} from '../data/curriculum';
import { SYNTHETIC_CASES } from '../data/cases';
import { LITERATURE_ABSTRACTS } from '../data/literatureAndQuiz';
import type { AppView } from '../types/pv';
import { ScrollReveal } from './ScrollReveal';
import {
  Project1LitGraphic,
  Project2OpsGraphic,
  Task12WeekGraphic,
} from './ProgramCardGraphics';
import { CompletionGatesGraphic, type CompletionGateItem } from './CompletionGatesGraphic';
import mentorAbbasImg from '../assets/images/mentor_abbas_real.webp';

export function OverviewDashboard({
  onNavigate,
  onOpenCase,
  onOpenWeek,
}: {
  onNavigate: (v: AppView) => void;
  onOpenCase: (caseId: string) => void;
  onOpenWeek: (week: number | 'all') => void;
}) {
  const { profile, isLead } = useAuth();
  const {
    caseWorks,
    literature,
    ops,
    assessment,
    trainerReview,
    reminders,
    markReminderRead,
    unlockedWeek,
    weekProgress,
    minPassAccuracy,
    isWeekUnlocked,
    screenedLitCount,
    totalLitCount,
    isProject2Unlocked,
    isProject3Unlocked,
    getNextUnlockedCaseId,
    computeWeightedProgress,
    demoCompletedCount,
    demoTotalCount,
    demoAvgScore,
    isDemoComplete,
  } = useWorkspace();
  const [guideHidden, setGuideHidden] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('arzon_pv_guide_hidden') === '1';
    } catch {
      return false;
    }
  });
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [quickTourStep, setQuickTourStep] = useState<number | null>(null);
  const [inspectedStageIdx, setInspectedStageIdx] = useState<number | null>(null);

  const toggleGuide = (hide: boolean) => {
    setGuideHidden(hide);
    try {
      window.localStorage.setItem('arzon_pv_guide_hidden', hide ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  };

  const progress = computeWeightedProgress();
  const nextCaseId = getNextUnlockedCaseId();
  const activeWeekInfo = weekProgress[unlockedWeek];
  const week12Unlocked = isWeekUnlocked(12);
  const unreadReminders = reminders.filter((r) => r.status === 'unread');

  const gradedPracticeCount = Object.values(caseWorks).filter(
    (c) => !c.isFinalExam && c.status === 'graded'
  ).length;
  const screenedCount = Object.values(literature.screenings).filter(
    (s) => s.decision !== 'unscreened'
  ).length;
  const openQcCount = ops.qcErrors.filter((q) => q.status === 'Open').length;

  // Option A: 4-Stage Journey Map (aligned with Arzon Global PIEP Brochure)
  const p1Week6Passed = Boolean(weekProgress[6]?.satisfied);
  const p1AllDone = Boolean(weekProgress[11]?.satisfied);
  const litDone = screenedLitCount >= totalLitCount;
  const opsDone =
    ops.reconciliation.every((r) => r.reconciled) &&
    ops.qcErrors.every((q) => q.status !== 'Open') &&
    ops.capas.length >= 2 &&
    ops.handoverNotes.trim().length > 40;
  const examDone = Boolean(
    assessment.quizSubmitted && progress.finalExamSubmitted && progress.finalExamAccuracy >= 90
  );
  const vivaDone = trainerReview?.completionStatus === 'completed';

  const p1Pct = isLead
    ? demoTotalCount > 0
      ? Math.round((demoCompletedCount / demoTotalCount) * 100)
      : 0
    : p1AllDone
    ? 100
    : Math.min(95, Math.round((Math.min(unlockedWeek - 1, 11) / 11) * 100));
  const litPct =
    isLead || totalLitCount === 0
      ? 0
      : Math.min(100, Math.round((screenedLitCount / totalLitCount) * 100));
  const opsChecksDone =
    (ops.reconciliation.every((r) => r.reconciled) ? 1 : 0) +
    (ops.qcErrors.every((q) => q.status !== 'Open') ? 1 : 0) +
    (ops.capas.length >= 2 ? 1 : 0) +
    (ops.handoverNotes.trim().length > 40 ? 1 : 0);
  const opsPct = isLead ? 0 : Math.round((opsChecksDone / 4) * 100);
  const examChecksDone =
    (assessment.quizSubmitted ? 1 : 0) +
    (progress.finalExamSubmitted && progress.finalExamAccuracy >= 90 ? 1 : 0) +
    (vivaDone ? 1 : 0);
  const examPct = isLead ? 0 : Math.round((examChecksDone / 3) * 100);

  const journeyStages: Array<{
    num: number;
    label: string;
    title: string;
    detail: string;
    done: boolean;
    locked: boolean;
    pct: number;
    accent: string;
    glow: string;
    surfaceTint: string;
    Icon: typeof ClipboardCheck;
    action: () => void;
    cta: string;
  }> = [
    {
      num: 1,
      label: isLead ? 'Free Demo · Step 01' : 'Step 01 · Learn It',
      title: isLead ? '2 Free Demo Safety Cases' : '12-Week Task: Safety Cases',
      detail: isLead
        ? `${demoCompletedCount}/${demoTotalCount} demo cases graded · Week 1 preview`
        : p1AllDone
        ? 'Weeks 1–11 complete'
        : `Week ${Math.min(unlockedWeek, 11)} active · Pass Wk 6 to unlock P1`,
      done: isLead ? isDemoComplete : p1AllDone,
      locked: false,
      pct: p1Pct,
      accent: '#38BDF8',
      glow: 'rgba(56, 189, 248, 0.35)',
      surfaceTint: 'rgba(56, 189, 248, 0.14)',
      Icon: ClipboardCheck,
      action: () => (isLead ? onOpenCase(nextCaseId) : onOpenWeek(unlockedWeek)),
      cta: isLead
        ? isDemoComplete
          ? 'Review Demo Case'
          : 'Open Demo Case'
        : `Open ICSR Workbench (Wk ${unlockedWeek})`,
    },
    {
      num: 2,
      label: 'Step 02 · Do It',
      title: `Project 1: ${totalLitCount} Articles`,
      detail: isLead
        ? 'Locked · Enroll to unlock'
        : isProject2Unlocked
        ? `${screenedLitCount}/${totalLitCount} medical articles screened`
        : 'Locked · Pass 12-Week Task Wk 6',
      done: !isLead && litDone,
      locked: isLead || !isProject2Unlocked,
      pct: litPct,
      accent: '#34D399',
      glow: 'rgba(52, 211, 153, 0.35)',
      surfaceTint: 'rgba(52, 211, 153, 0.13)',
      Icon: FileSearch,
      action: () => onNavigate(isLead ? 'literature' : isProject2Unlocked ? 'literature' : 'library'),
      cta: isLead ? 'Enroll to Unlock' : isProject2Unlocked ? 'Continue Screening' : 'Go to Week 1–6 Cases',
    },
    {
      num: 3,
      label: 'Step 03 · Quality Desk',
      title: 'Project 2: Ops & Quality',
      detail: isLead
        ? 'Locked · Enroll to unlock'
        : isProject3Unlocked
        ? `${openQcCount} open QC · ${ops.capas.length} CAPA`
        : `Locked · Finish ${totalLitCount}/${totalLitCount} articles`,
      done: !isLead && opsDone,
      locked: isLead || !isProject3Unlocked,
      pct: opsPct,
      accent: '#FBBF24',
      glow: 'rgba(251, 191, 36, 0.32)',
      surfaceTint: 'rgba(251, 191, 36, 0.12)',
      Icon: ShieldCheck,
      action: () => onNavigate(isLead ? 'ops' : isProject3Unlocked ? 'ops' : isProject2Unlocked ? 'literature' : 'library'),
      cta: isLead ? 'Enroll to Unlock' : isProject3Unlocked ? 'Open Quality Desk' : 'Complete Project 1 First',
    },
    {
      num: 4,
      label: 'Step 04 · Prove It',
      title: 'Final Exam & Viva',
      detail: isLead
        ? 'Locked · Enroll to unlock'
        : vivaDone
        ? 'Verified complete'
        : examDone
        ? 'Ready for Mentor Viva'
        : '360-Q timed exam + Final Case',
      done: !isLead && examDone && vivaDone,
      locked: isLead,
      pct: examPct,
      accent: '#7DD3FC',
      glow: 'rgba(125, 211, 252, 0.35)',
      surfaceTint: 'rgba(56, 189, 248, 0.14)',
      Icon: Award,
      action: () => onNavigate('assessment'),
      cta: isLead ? 'Enroll to Unlock' : 'Open Exam & Passport',
    },
  ];

  // Dynamic "What to do right now" 3-action checklist (plain English!)
  const activeStageIdx = !p1Week6Passed
    ? 0
    : !litDone
    ? 1
    : !opsDone
    ? 2
    : 3;
  const selectedStageIdx = inspectedStageIdx ?? activeStageIdx;
  const activeStage = journeyStages[activeStageIdx];
  const selectedStage = journeyStages[selectedStageIdx];
  const completedStagesCount = journeyStages.filter((s) => s.done).length;
  const overallJourneyPct = Math.round(
    journeyStages.reduce((sum, s) => sum + (s.done ? 100 : s.pct), 0) / journeyStages.length
  );
  const railFillPct = (selectedStageIdx / Math.max(1, journeyStages.length - 1)) * 100;

  const getChecklistForStage = (idx: number): Array<{ text: string; done: boolean }> => {
    if (isLead) {
      if (idx === 0) {
        return [
          { text: 'Open your unlocked Week 1 demo safety case file', done: demoCompletedCount > 0 },
          { text: 'Check the 4 facts, confirm seriousness, and write a short summary', done: demoCompletedCount >= 1 },
          { text: 'Complete both free demo cases, then request Student upgrade for Admin approval', done: isDemoComplete },
        ];
      }
      return [
        { text: 'Finish your 2 free demo cases inside Step 01', done: isDemoComplete },
        { text: 'Request Student upgrade for Admin approval', done: profile?.requestedRole === 'student' && profile?.approvalStatus === 'pending' },
        { text: `Unlock ${journeyStages[idx].title} automatically once enrolled`, done: false },
      ];
    }
    if (idx === 0) {
      return [
        { text: `Open your active Week ${Math.min(unlockedWeek, 11)} safety case file`, done: gradedPracticeCount > 0 },
        { text: 'Check the 4 facts, confirm seriousness, and write a short summary', done: gradedPracticeCount >= 2 },
        { text: `Pass 2 of 3 cases at ≥${minPassAccuracy}% to unlock the next week (Wk 6 unlocks Project 1)`, done: p1Week6Passed },
      ];
    }
    if (idx === 1) {
      return [
        { text: 'Open Project 1 (Literature Desk) — Article 01 to 12', done: screenedLitCount > 0 },
        { text: 'Read each short journal summary & pick Include, Exclude, or Escalate', done: screenedLitCount >= Math.ceil(totalLitCount / 2) },
        { text: `Save all ${totalLitCount}/${totalLitCount} articles to unlock Project 2`, done: litDone },
      ];
    }
    if (idx === 2) {
      return [
        { text: 'Mark source-to-database checks reconciled & close open QC errors', done: ops.reconciliation.every((r) => r.reconciled) && openQcCount === 0 },
        { text: 'Log at least 2 deviation/CAPA plans with root cause', done: ops.capas.length >= 2 },
        { text: 'Compile your shift handover summary & save', done: ops.handoverNotes.trim().length > 40 },
      ];
    }
    return [
      { text: 'Take the shuffled 25-question timed exam (360-Q pool)', done: Boolean(assessment.quizSubmitted) },
      { text: 'Pass the locked Week 12 Final Exam case (≥90% accuracy)', done: progress.finalExamSubmitted && progress.finalExamAccuracy >= 90 },
      { text: 'Complete your Mentor / Admin Viva review for final sign-off', done: vivaDone },
    ];
  };
  const rightNowChecklist = getChecklistForStage(selectedStageIdx);

  const projCaseDone = Math.min(1, gradedPracticeCount);
  const projLitDone = Math.min(5, screenedCount);
  const projCapaDone = Math.min(1, ops.capas.length);
  const completionGates: CompletionGateItem[] = [
    {
      id: 'overall',
      label: 'Overall Weighted Score',
      target: 'Goal ≥70%',
      valueLabel: `${progress.total}%`,
      ratio: Math.min(1, Math.max(0, progress.total / 70)),
      met: progress.total >= 70,
    },
    {
      id: 'final-acc',
      label: 'Final Case Accuracy',
      target: 'Goal ≥90%',
      valueLabel: progress.finalExamSubmitted ? `${progress.finalExamAccuracy}%` : 'Pending',
      ratio: progress.finalExamSubmitted ? Math.min(1, Math.max(0, progress.finalExamAccuracy / 90)) : 0,
      met: progress.finalExamSubmitted && progress.finalExamAccuracy >= 90,
    },
    {
      id: 'crit-err',
      label: 'Final Critical Errors',
      target: 'Goal 0',
      valueLabel: progress.finalExamSubmitted ? `${progress.finalExamCritErrors} open` : 'Pending',
      ratio:
        progress.finalExamSubmitted && progress.finalExamCritErrors === 0
          ? 1
          : progress.finalExamSubmitted
          ? 0.4
          : 0,
      met: progress.finalExamSubmitted && progress.finalExamCritErrors === 0,
      alert: progress.finalExamSubmitted && progress.finalExamCritErrors > 0,
    },
    {
      id: 'viva',
      label: 'Technical Viva Review',
      target: 'Goal ≥10/15',
      valueLabel: `${progress.viva} / 15`,
      ratio: Math.min(1, Math.max(0, progress.viva / 10)),
      met: progress.viva >= 10,
    },
    {
      id: 'projects',
      label: 'Projects & 12-Week Task',
      target: '1 case · 5 lit · 1 CAPA',
      valueLabel: `${projCaseDone}/1 · ${projLitDone}/5 · ${projCapaDone}/1`,
      ratio: (projCaseDone + projLitDone / 5 + projCapaDone) / 3,
      met: gradedPracticeCount >= 1 && screenedCount >= 5 && ops.capas.length >= 1,
    },
  ];

  const weightValues: Record<string, number> = {
    knowledge: progress.knowledge,
    icsr: progress.icsr,
    literature: progress.literature,
    ops: progress.ops,
    viva: progress.viva,
  };

  return (
    <div className="max-w-[1260px] mx-auto space-y-8">
      {/* Clean Architectural Welcome Banner (No AI photo) */}
      <section
        className="relative overflow-hidden rounded-2xl border border-[#2A303B]"
        style={{
          background:
            'radial-gradient(ellipse 65% 110% at 88% 20%, rgba(16,185,129,0.14), transparent 62%), radial-gradient(ellipse 55% 90% at 15% 100%, rgba(56,189,248,0.11), transparent 65%), linear-gradient(120deg, #11151B 0%, #161B23 100%)',
        }}
      >
        <div className="relative p-5 sm:p-6 lg:p-8 flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#CBD5E1] mb-1.5">
              {isLead ? 'Free Demo Access' : profile?.degree} <span aria-hidden="true" className="text-[#475569] mx-1">·</span> {profile?.cohort} <span aria-hidden="true" className="text-[#475569] mx-1">·</span> Target: {profile?.targetRole}
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-[2.35rem] font-semibold text-[#F3F6FA]">
              Welcome{isLead ? '' : ' back'}, <span className="text-[#38BDF8]">{profile?.fullName || 'Learner'}</span>
            </h1>
            <p className="text-xs text-[#A3ADBC] mt-2 max-w-lg">
              {isLead
                ? 'Try 2 real Week 1 pharmacovigilance safety cases with instant field-level grading before enrolling for the full 12-week program.'
                : "Resume your active week's simulated safety cases, take the shuffled 360-question timed exam, or log QC quality actions."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start xl:self-auto max-w-full">
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#F3F6FA] bg-[#16191F]/90 border border-white/15 rounded-lg hover:border-[#38BDF8]/50 hover:bg-[#1E232B] cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4 text-[#38BDF8]" />
              {isLead ? 'View Demo Cases' : 'Open ICSR Workbench'}
            </button>
            <button
              type="button"
              onClick={() => (isLead ? onOpenCase(nextCaseId) : onOpenWeek(unlockedWeek))}
              className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer whitespace-nowrap"
            >
              {isLead ? (isDemoComplete ? 'Review Demo Case' : 'Start Demo Case') : `Resume Week ${unlockedWeek}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Free Demo Mode Banner for Leads */}
      {isLead && (() => {
        const isUpgradePending =
          profile?.requestedRole === 'student' && profile?.approvalStatus === 'pending';
        return (
          <section
            className={`border rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${
              isUpgradePending
                ? 'bg-[#F59E0B]/[0.08] border-[#FBBF24]/40'
                : 'bg-[#10B981]/10 border-[#34D399]/40'
            }`}
          >
            <div className="space-y-1 min-w-0">
              <p
                className={`text-[11px] font-mono font-semibold uppercase tracking-wider ${
                  isUpgradePending ? 'text-[#FBBF24]' : 'text-[#34D399]'
                }`}
              >
                {isUpgradePending
                  ? `Upgrade Pending Admin Approval · ${demoCompletedCount}/${demoTotalCount} Demo Cases Graded`
                  : `Free Demo Mode · ${demoCompletedCount}/${demoTotalCount} Demo Cases Graded`}
                {demoAvgScore !== null ? ` · Avg ${demoAvgScore}%` : ''}
              </p>
              <h2 className="text-base font-semibold text-[#F3F6FA]">
                {isUpgradePending
                  ? 'Your Student upgrade request is being reviewed by an Admin.'
                  : isDemoComplete
                  ? 'Great work! You completed both free demo cases.'
                  : 'Preview our real 8-tab pharmacovigilance workbench'}
              </h2>
              <p className="text-xs text-[#CBD5E1] max-w-2xl leading-relaxed">
                {isUpgradePending
                  ? 'While you wait for Admin approval, your 2 Free Demo cases stay open. Once approved, all 33 safety cases, Projects 1–2, and the 360-Q Final Exam unlock automatically with your demo grades preserved.'
                  : isDemoComplete
                  ? 'Your demo scores are saved. Already enrolled with a counsellor? Request your Student upgrade to unlock the remaining 31 safety cases, Project 1, Project 2, and the 360-Q Final Exam.'
                  : 'Complete the 2 unlocked Week 1 foundational cases to experience our exact workflow and instant grading. Weeks 2–12 and both practical projects stay locked until an Admin approves your Student upgrade.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 max-w-full">
              <button
                type="button"
                onClick={() => onOpenCase(nextCaseId)}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer whitespace-nowrap"
              >
                {isDemoComplete ? 'Review Demo Cases' : `Open ${nextCaseId}`}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#F3F6FA] bg-[#0F1114] border border-[#38BDF8]/40 rounded-lg hover:bg-[#38BDF8]/10 cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 text-[#38BDF8]" />
                {isUpgradePending ? 'View Upgrade Status' : 'Upgrade to Student'}
              </button>
            </div>
          </section>
        );
      })()}

      {/* Unread Reminders Banner from Trainer / Org Admin */}
      {unreadReminders.length > 0 && (
        <section className="bg-[#38BDF8]/10 border border-[#38BDF8]/35 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Bell className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#F3F6FA]">
                Message from {unreadReminders[0].senderName} ({unreadReminders[0].senderRole === 'admin' ? 'Admin' : 'Mentor'})
                {unreadReminders.length > 1 && ` (+${unreadReminders.length - 1} more in inbox)`}
              </p>
              <p className="text-xs text-[#CBD5E1] mt-0.5">{unreadReminders[0].message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => markReminderRead(unreadReminders[0].id)}
            className="btn-tactile px-3 py-1.5 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer whitespace-nowrap shrink-0"
          >
            Mark as Read
          </button>
        </section>
      )}

      {/* Kinetic Connected 4-Step Journey Path + Tethered Action Dock */}
      {guideHidden ? (
        <div className="flex justify-end -mt-4">
          <button
            type="button"
            onClick={() => toggleGuide(false)}
            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#38BDF8] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/40 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            Show Journey Map
          </button>
        </div>
      ) : (
        <section
          className="relative overflow-hidden rounded-2xl border border-[#2E3848] p-5 lg:p-7 space-y-6 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)]"
          style={{
            background: `radial-gradient(ellipse 55% 65% at ${16 + selectedStageIdx * 23}% 8%, ${selectedStage.surfaceTint}, transparent 68%), radial-gradient(ellipse 50% 60% at 92% 95%, rgba(52, 211, 153, 0.08), transparent 70%), linear-gradient(155deg, #121720 0%, #0D1118 65%, #0A0E14 100%)`,
          }}
        >
          {/* Subtle architectural background grid */}
          <div
            aria-hidden="true"
            className="surface-grid-subtle pointer-events-none absolute inset-0 opacity-65"
          />

          {/* Top Header Bar */}
          <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono">
                <span style={{ color: selectedStage.accent }} className="font-semibold">
                  Your 4-Step Journey Path · Learn it · Do it · Prove it
                </span>
                <span className="text-[#475569]" aria-hidden="true">•</span>
                <span className="text-[#94A3B8] tabular-nums">
                  {completedStagesCount}/4 Complete · {overallJourneyPct}% Overall
                </span>
              </div>
              <h2 className="text-lg lg:text-xl font-semibold text-[#F3F6FA] flex flex-wrap items-center gap-2">
                <span>
                  {selectedStageIdx === activeStageIdx ? 'Active now:' : 'Inspecting stop:'}{' '}
                  <span style={{ color: selectedStage.accent }}>{selectedStage.title}</span>
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {selectedStageIdx !== activeStageIdx && (
                <button
                  type="button"
                  onClick={() => setInspectedStageIdx(null)}
                  className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#38BDF8] bg-[#38BDF8]/10 border border-[#38BDF8]/35 rounded-lg hover:bg-[#38BDF8]/20 cursor-pointer whitespace-nowrap"
                >
                  Jump to Active
                </button>
              )}
              <button
                type="button"
                onClick={() => setQuickTourStep(0)}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#0F1319]/90 border border-white/12 rounded-lg hover:border-[#38BDF8]/50 hover:text-white cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
                Quick 30-sec guide
              </button>
              <button
                type="button"
                onClick={() => setCheatSheetOpen(true)}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#0F1319]/90 border border-white/12 rounded-lg hover:border-[#38BDF8]/50 hover:text-white cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
                Program Cheat Sheet
              </button>
              <button
                type="button"
                onClick={() => toggleGuide(true)}
                className="p-2 text-[#7A8597] hover:text-[#F3F6FA] cursor-pointer rounded-lg hover:bg-white/[0.05]"
                aria-label="Hide journey map"
                title="Hide journey map"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* DESKTOP: True Connected Horizontal Journey Path */}
          <div className="relative z-10 hidden lg:block pt-2">
            {/* Background + Animated Progress Path Rail sitting across node centers */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute top-[28px] left-[12.5%] right-[12.5%] h-[4px] -translate-y-1/2 rounded-full bg-[#1F2937] overflow-hidden"
              >
                <div
                  className="journey-flow-track h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${railFillPct}%`,
                    background: `linear-gradient(90deg, #38BDF8 0%, #34D399 50%, ${selectedStage.accent} 100%)`,
                    boxShadow: `0 0 18px ${selectedStage.glow}`,
                  }}
                />
              </div>

              {/* Animated directional chevron connectors midway between stops */}
              {[0, 1, 2].map((segIdx) => {
                const isLit = segIdx < selectedStageIdx;
                const isCurrentNext = segIdx === selectedStageIdx;
                const leftPct = 25 + segIdx * 25;
                return (
                  <div
                    key={segIdx}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[28px] -translate-x-1/2 -translate-y-1/2 z-10"
                    style={{ left: `${leftPct}%` }}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-300 ${
                        isLit
                          ? 'bg-[#0F1824] border-[#34D399]/70 text-[#34D399] shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                          : isCurrentNext
                          ? 'bg-[#0F1824] border-[#38BDF8]/55 text-[#38BDF8]'
                          : 'bg-[#0E1218] border-white/10 text-[#475569]'
                      }`}
                    >
                      <ChevronRight
                        className={`w-3.5 h-3.5 ${
                          isLit || isCurrentNext ? 'journey-chevron-drift' : ''
                        }`}
                      />
                    </div>
                  </div>
                );
              })}

              {/* 4 Connected Milestone Stops */}
              <div className="grid grid-cols-4 gap-4 relative z-20">
                {journeyStages.map((stage, idx) => {
                  const isActive = idx === activeStageIdx && !stage.done;
                  const isSelected = idx === selectedStageIdx;
                  const isReached = idx < selectedStageIdx || stage.done;
                  const Icon = stage.Icon;

                  return (
                    <div key={stage.num} className="flex flex-col items-center">
                      {/* Circular Glowing Milestone Node */}
                      <button
                        type="button"
                        onClick={() => setInspectedStageIdx(idx)}
                        aria-label={`Inspect ${stage.title}`}
                        className="group relative flex items-center justify-center w-14 h-14 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] transition-transform duration-200 hover:scale-105"
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="journey-node-pulse absolute inset-0 rounded-full border-2 pointer-events-none"
                            style={{ borderColor: stage.accent }}
                          />
                        )}
                        <span
                          className={`relative flex items-center justify-center w-14 h-14 rounded-full border-2 transition-all duration-300 ${
                            stage.done
                              ? 'bg-gradient-to-br from-[#34D399] to-[#059669] border-[#6EE7B7] text-[#05140E] shadow-[0_0_24px_rgba(52,211,153,0.45)]'
                              : isSelected
                              ? 'text-[#06111B] shadow-[0_0_28px_var(--node-glow)]'
                              : isReached
                              ? 'bg-[#112030] border-[#38BDF8]/70 text-[#38BDF8]'
                              : stage.locked
                              ? 'bg-[#0F1319] border-[#26303D] text-[#64748B] group-hover:border-white/30 group-hover:text-[#94A3B8]'
                              : 'bg-[#131922] border-[#334155] text-[#CBD5E1] group-hover:border-[#38BDF8]/60'
                          }`}
                          style={
                            !stage.done && isSelected
                              ? {
                                  background: `linear-gradient(135deg, ${stage.accent} 0%, #0EA5E9 100%)`,
                                  borderColor: '#E0F2FE',
                                  ['--node-glow' as string]: stage.glow,
                                }
                              : undefined
                          }
                        >
                          {stage.done ? (
                            <Check className="w-6 h-6 stroke-[2.75]" />
                          ) : stage.locked ? (
                            <Lock className="w-5 h-5" />
                          ) : (
                            <Icon className="w-5.5 h-5.5" />
                          )}
                        </span>

                        {/* Compact step index dot on top-right rim */}
                        <span
                          className={`absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center border ${
                            stage.done
                              ? 'bg-[#062118] border-[#34D399] text-[#6EE7B7]'
                              : isSelected
                              ? 'bg-[#0B121B] border-[#BAE6FD] text-[#F3F6FA]'
                              : 'bg-[#0F1319] border-[#2A3342] text-[#94A3B8]'
                          }`}
                        >
                          {stage.num}
                        </span>
                      </button>

                      {/* Vertical glowing tether stem from node to stage card */}
                      <div
                        aria-hidden="true"
                        className="w-[2px] h-5 transition-all duration-300"
                        style={{
                          background: isSelected
                            ? `linear-gradient(180deg, ${stage.accent} 0%, ${stage.accent}33 100%)`
                            : stage.done
                            ? 'linear-gradient(180deg, #34D399 0%, rgba(52,211,153,0.2) 100%)'
                            : 'rgba(255,255,255,0.08)',
                        }}
                      />

                      {/* Tethered Stage Card */}
                      <div
                        onClick={() => setInspectedStageIdx(idx)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setInspectedStageIdx(idx);
                          }
                        }}
                        className={`group w-full h-full flex flex-col justify-between p-4 rounded-xl border cursor-pointer transition-all duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                          isSelected
                            ? 'bg-[#151D28]/95 -translate-y-0.5 shadow-[0_16px_34px_-18px_rgba(0,0,0,0.95)]'
                            : stage.done
                            ? 'bg-[#0F1B18]/80 border-[#34D399]/35 hover:border-[#34D399]/65 hover:-translate-y-0.5'
                            : stage.locked
                            ? 'bg-[#0C1016]/70 border-white/[0.06] opacity-75 hover:opacity-100 hover:border-white/20'
                            : 'bg-[#10151D]/85 border-[#252E3C] hover:border-[#38BDF8]/45 hover:-translate-y-0.5'
                        }`}
                        style={
                          isSelected
                            ? {
                                borderColor: stage.accent,
                                boxShadow: `0 16px 34px -18px rgba(0,0,0,0.95), 0 0 24px -12px ${stage.glow}`,
                              }
                            : undefined
                        }
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="text-[10px] font-mono font-semibold uppercase tracking-wide"
                              style={{
                                color: stage.done
                                  ? '#34D399'
                                  : isSelected
                                  ? stage.accent
                                  : '#7A8597',
                              }}
                            >
                              {stage.label}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-semibold uppercase ${
                                stage.done
                                  ? 'text-[#34D399]'
                                  : isActive
                                  ? 'text-[#38BDF8]'
                                  : stage.locked
                                  ? 'text-[#64748B]'
                                  : 'text-[#94A3B8]'
                              }`}
                            >
                              {stage.done ? 'Done' : isActive ? 'Active' : stage.locked ? 'Locked' : 'Next'}
                            </span>
                          </div>
                          <p className="text-[13px] font-semibold text-[#F3F6FA] leading-snug">
                            {stage.title}
                          </p>
                          <p className="text-[11px] text-[#A3ADBC] mt-1 leading-relaxed">
                            {stage.detail}
                          </p>
                        </div>

                        {/* Slim stage progress bar + quick open action */}
                        <div className="mt-3.5 space-y-2">
                          <div className="h-1.5 w-full rounded-full bg-[#1C2430] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500 ease-out"
                              style={{
                                width: `${stage.done ? 100 : Math.max(stage.pct, isActive ? 8 : 0)}%`,
                                backgroundColor: stage.done ? '#34D399' : stage.accent,
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-[#7A8597] tabular-nums">
                              {stage.done ? '100%' : `${stage.pct}%`}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                stage.action();
                              }}
                              className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
                              style={{ color: stage.done ? '#34D399' : stage.locked ? '#94A3B8' : stage.accent }}
                            >
                              {stage.locked ? 'View gate' : 'Open'}
                              <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* MOBILE & TABLET: Vertical Connected Timeline Path */}
          <div className="relative z-10 lg:hidden pl-1">
            <div
              aria-hidden="true"
              className="absolute left-[23px] top-6 bottom-6 w-[3px] rounded-full bg-[#1F2937]"
            >
              <div
                className="w-full rounded-full transition-all duration-500"
                style={{
                  height: `${railFillPct}%`,
                  background: `linear-gradient(180deg, #38BDF8 0%, ${selectedStage.accent} 100%)`,
                }}
              />
            </div>
            <div className="space-y-3">
              {journeyStages.map((stage, idx) => {
                const isActive = idx === activeStageIdx && !stage.done;
                const isSelected = idx === selectedStageIdx;
                const Icon = stage.Icon;
                return (
                  <button
                    key={stage.num}
                    type="button"
                    onClick={() => setInspectedStageIdx(idx)}
                    className={`relative w-full text-left flex items-start gap-3.5 pl-1 pr-3 py-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#151D28]/95 border-[#38BDF8]/70'
                        : stage.done
                        ? 'bg-[#0F1B18]/80 border-[#34D399]/35'
                        : 'bg-[#10151D]/80 border-[#252E3C]'
                    }`}
                  >
                    <span
                      className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 ${
                        stage.done
                          ? 'bg-[#34D399] border-[#6EE7B7] text-[#05140E]'
                          : isSelected
                          ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#06111B]'
                          : stage.locked
                          ? 'bg-[#0F1319] border-[#26303D] text-[#64748B]'
                          : 'bg-[#131922] border-[#334155] text-[#CBD5E1]'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="journey-node-pulse absolute inset-0 rounded-full border border-[#38BDF8]"
                        />
                      )}
                      {stage.done ? <Check className="w-4 h-4 stroke-[2.75]" /> : stage.locked ? <Lock className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-[#38BDF8]">{stage.label}</span>
                        <span className="text-[10px] font-mono uppercase text-[#94A3B8]">
                          {stage.done ? 'Done' : isActive ? 'Active' : stage.locked ? 'Locked' : 'Next'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#F3F6FA] mt-0.5">{stage.title}</p>
                      <p className="text-[11px] text-[#A3ADBC] mt-0.5">{stage.detail}</p>
                      <div className="mt-2 h-1 w-full rounded-full bg-[#1C2430] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${stage.done ? 100 : stage.pct}%`,
                            backgroundColor: stage.done ? '#34D399' : stage.accent,
                          }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tethered "What to do right now" Connected Sub-Path Action Dock */}
          <div
            key={selectedStageIdx}
            className="journey-stage-enter relative z-10 rounded-xl bg-[#0B0F16]/90 border p-4 lg:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            style={{
              borderColor: `${selectedStage.accent}45`,
              boxShadow: `inset 0 1px 0 ${selectedStage.accent}22`,
            }}
          >
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: selectedStage.done ? '#34D399' : selectedStage.accent }}
                />
                <p className="text-xs font-semibold text-[#F3F6FA]">
                  {selectedStageIdx === activeStageIdx
                    ? 'What to do right now'
                    : `Stop ${selectedStage.num} path · ${selectedStage.title}`}
                </p>
              </div>

              {/* Connected 1 → 2 → 3 micro-path */}
              <div className="relative grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute top-[11px] left-5 right-12 h-[1px] bg-gradient-to-r from-[#38BDF8]/40 via-[#38BDF8]/20 to-transparent"
                />
                {rightNowChecklist.map((item, i) => (
                  <div key={item.text} className="relative flex items-start gap-2.5 text-xs">
                    {item.done ? (
                      <CheckCircle2 className="relative z-10 w-5.5 h-5.5 text-[#34D399] bg-[#0B0F16] rounded-full shrink-0" />
                    ) : (
                      <span
                        className="relative z-10 w-5.5 h-5.5 rounded-full bg-[#0E1621] border text-[10px] font-mono font-bold flex items-center justify-center shrink-0"
                        style={{
                          borderColor: `${selectedStage.accent}88`,
                          color: selectedStage.accent,
                        }}
                      >
                        {i + 1}
                      </span>
                    )}
                    <span
                      className={`leading-snug pt-0.5 ${
                        item.done ? 'text-[#94A3B8] line-through' : 'text-[#E2E8F0]'
                      }`}
                    >
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={selectedStage.action}
              className="btn-tactile group inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-[#06111B] rounded-lg cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_24px_-12px_rgba(56,189,248,0.6)]"
              style={{
                background: selectedStage.done
                  ? 'linear-gradient(135deg, #34D399 0%, #6EE7B7 100%)'
                  : `linear-gradient(135deg, ${selectedStage.accent} 0%, #7DD3FC 100%)`,
              }}
            >
              {selectedStage.cta}
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </section>
      )}

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-[#16191F] border border-[#2A303B] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#2A303B]">
        <div className="p-5">
          <p className="text-xs text-[#A3ADBC] mb-1">Weighted Score</p>
          <p className="font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {progress.total} <span className="text-sm font-normal text-[#7A8597]">/ 100</span>
          </p>
          <p className="text-[11px] text-[#7A8597] mt-1">Pass target ≥ 70</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#A3ADBC] mb-1">Practice ICSRs Graded</p>
          <p className="font-mono text-2xl font-semibold text-[#38BDF8] tabular-nums">
            {gradedPracticeCount} <span className="text-sm font-normal text-[#7A8597]">/ {SYNTHETIC_CASES.length - 1}</span>
          </p>
          <p className="text-[11px] text-[#7A8597] mt-1">
            {progress.finalExamSubmitted ? `Final Exam: ${progress.finalExamAccuracy}%` : 'Final Exam pending'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#A3ADBC] mb-1">Abstracts Screened</p>
          <p className="font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
            {screenedCount} <span className="text-sm font-normal text-[#7A8597]">/ {LITERATURE_ABSTRACTS.length}</span>
          </p>
          <p className="text-[11px] text-[#7A8597] mt-1">Project 1 surveillance</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#A3ADBC] mb-1">Active Unlock Window</p>
          <p className="font-mono text-2xl font-semibold text-[#34D399] tabular-nums">
            Week {unlockedWeek} <span className="text-sm font-normal text-[#7A8597]">/ 12</span>
          </p>
          <p className="text-[11px] text-[#7A8597] mt-1">
            {activeWeekInfo
              ? unlockedWeek < 12
                ? `${Math.min(activeWeekInfo.passed, activeWeekInfo.required)}/${activeWeekInfo.required} passed (≥${minPassAccuracy}%) to unlock Wk ${unlockedWeek + 1}`
                : `${activeWeekInfo.passed}/${activeWeekInfo.total} Final Exam passed`
              : `${openQcCount} open QC · ${assessment.quizSubmitted ? `Quiz ${assessment.quizScore}%` : 'Quiz pending'}`}
          </p>
        </div>
      </section>

      {/* Weekly Progression Gate Strip */}
      <ScrollReveal>
        <section className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 lg:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-mono text-[#38BDF8] mb-1">
                Sequential Unlock Policy <span aria-hidden="true" className="text-[#475569] mx-1">·</span> Click any unlocked week to jump right to its cases
              </p>
              <h2 className="text-lg font-semibold text-[#F3F6FA]">Weekly Unlock Map (Weeks 1–12)</h2>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#A3ADBC] mt-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#34D399]" />
                  Current Active Week (W{unlockedWeek})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                  Passed / Unlocked
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-[#64748B]" />
                  Locked
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenWeek('all')}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#38BDF8] bg-[#0F1114] border border-[#38BDF8]/30 rounded-lg hover:bg-[#38BDF8]/10 cursor-pointer whitespace-nowrap shrink-0"
            >
              View All 12 Weeks
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((wk) => {
              const info = weekProgress[wk];
              const isActiveCurrent = wk === unlockedWeek && Boolean(info?.unlocked) && !info?.satisfied;
              return (
                <button
                  key={wk}
                  type="button"
                  onClick={() => onOpenWeek(wk)}
                  className={`btn-tactile rounded-lg border p-2.5 text-left cursor-pointer ${
                    isActiveCurrent
                      ? 'bg-[#10B981]/20 border-[#34D399] text-[#ECFDF5] shadow-[0_0_16px_-4px_rgba(52,211,153,0.45)]'
                      : info?.satisfied
                      ? 'bg-[#38BDF8]/12 border-[#38BDF8]/40 text-[#F3F6FA]'
                      : info?.unlocked
                      ? 'bg-[#0F1114] border-[#2A303B] text-[#CBD5E1] hover:border-[#38BDF8]/45'
                      : 'bg-[#0F1114]/55 border-white/[0.06] text-[#7A8597] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums ${
                        isActiveCurrent ? 'text-[#34D399]' : ''
                      }`}
                    >
                      W{wk}
                    </span>
                    {info?.satisfied ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0 text-[#38BDF8]" />
                    ) : isActiveCurrent ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] shrink-0" />
                    ) : info?.unlocked ? (
                      <Unlock className="w-3 h-3 shrink-0 text-[#38BDF8]" />
                    ) : (
                      <Lock className="w-3 h-3 shrink-0 text-[#475569]" />
                    )}
                  </div>
                  <p
                    className={`font-mono text-[10px] tabular-nums ${
                      isActiveCurrent ? 'text-[#A7F3D0]' : 'text-[#A3ADBC]'
                    }`}
                  >
                    {isActiveCurrent
                      ? `Now · ${info ? `${info.passed}/${info.required}` : '0/2'}`
                      : info
                      ? `${info.passed}/${info.required} req`
                      : '0/2'}
                  </p>
                  <div className="mt-1.5 h-1 w-full bg-[#1E232B] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isActiveCurrent
                          ? 'bg-[#34D399]'
                          : 'bg-[#38BDF8]'
                      }`}
                      style={{
                        width: `${info && info.required > 0 ? Math.min(100, Math.round((info.passed / info.required) * 100)) : 0}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* 12-Week Task & 2 Practical Projects Launcher (No AI photos — clean software-native preview graphics) */}
      <ScrollReveal>
        <section>
          <h2 className="text-xl font-semibold text-[#F3F6FA] mb-4">12-Week Task &amp; 2 Practical Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                tag: isLead ? 'Free Demo · 2 of 33 Cases' : '12-Week Task · 35% Weight',
                title: 'ICSR (Individual Case Safety Report) Workbench',
                desc: `Process ${SYNTHETIC_CASES.length} synthetic cases across Weeks 1–12 covering India PvPI, CIOMS-I, trial SAEs, duplicates, invalid reports, pregnancy, and medication errors.`,
                meta: isLead ? `${demoCompletedCount}/${demoTotalCount} demo cases graded` : `${gradedPracticeCount} graded · Week ${unlockedWeek} active`,
                cta: isLead ? 'Open Demo Cases' : 'Open ICSR Workbench',
                view: 'library' as AppView,
                locked: false,
                graphic: <Task12WeekGraphic compact />,
              },
              {
                tag: 'Project 01 · 15% Weight',
                title: 'LIT (Literature — Medical Article Screening)',
                desc: `Scan ${totalLitCount} short published medical journal summaries, record include / exclude / escalate decisions, and promote valid side-effect reports.`,
                meta: isLead ? 'Locked · Enroll to unlock' : isProject2Unlocked ? `${screenedLitCount} of ${totalLitCount} articles screened` : 'Locked · Pass Week 6 Task',
                cta: isLead ? 'Enroll to Unlock' : isProject2Unlocked ? 'Open Literature Desk' : 'Finish Week 6 First',
                view: (isLead ? 'literature' : isProject2Unlocked ? 'literature' : 'library') as AppView,
                locked: isLead || !isProject2Unlocked,
                graphic: <Project1LitGraphic compact />,
              },
              {
                tag: 'Project 02 · 20% Weight',
                title: 'PV Ops & Quality (CAPA, SLA & QC Desk)',
                desc: 'Track SLA (reporting deadline) clocks, Attempt 1–3 queries, source-to-DB reconciliation, QC (Quality Check) errors, and CAPA (Corrective & Preventive Action) plans.',
                meta: isLead ? 'Locked · Enroll to unlock' : isProject3Unlocked ? `${ops.capas.length} CAPA · ${openQcCount} open QC` : `Locked · Finish P1 (${screenedLitCount}/${totalLitCount})`,
                cta: isLead ? 'Enroll to Unlock' : isProject3Unlocked ? 'Open Ops Desk' : isProject2Unlocked ? 'Finish P1 First' : 'Finish Week 6 First',
                view: (isLead ? 'ops' : isProject3Unlocked ? 'ops' : isProject2Unlocked ? 'literature' : 'library') as AppView,
                locked: isLead || !isProject3Unlocked,
                graphic: <Project2OpsGraphic compact />,
              },
            ].map((proj) => (
              <button
                key={proj.title}
                type="button"
                onClick={() =>
                  proj.view === 'library'
                    ? onOpenWeek(proj.cta === 'Finish Week 6 First' ? unlockedWeek : 'all')
                    : onNavigate(proj.view)
                }
                className={`card-interactive group text-left bg-[#16191F] border rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer ${
                  proj.locked ? 'border-white/[0.08] opacity-85' : 'border-[#2A303B]'
                }`}
              >
                <div className="w-full relative">
                  <div className={proj.locked ? 'opacity-60 grayscale-[35%]' : ''}>
                    {proj.graphic}
                  </div>
                  {proj.locked && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B0D10]/90 border border-white/15 text-[11px] font-medium text-[#CBD5E1]">
                      <Lock className="w-3 h-3 text-[#FBBF24]" />
                      Locked
                    </span>
                  )}
                  <div className="p-5 pb-4">
                    <p className="text-[11px] font-mono text-[#38BDF8] mb-1">{proj.tag}</p>
                    <h3 className="text-base font-semibold text-[#F3F6FA] mb-2">{proj.title}</h3>
                    <p className="text-xs text-[#A3ADBC] leading-relaxed">{proj.desc}</p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3 w-full">
                  <span className="text-xs text-[#7A8597] tabular-nums">{proj.meta}</span>
                  <span className="text-xs font-semibold text-[#38BDF8] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    {proj.cta}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Rubric Breakdown + Completion Criteria */}
      <ScrollReveal>
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-[#16191F] border border-[#2A303B] rounded-xl p-6">
            <h2 className="text-xl font-semibold text-[#F3F6FA] mb-1">Assessment Weighting</h2>
            <p className="text-xs text-[#7A8597] mb-5">Exact Arzon Global 100% competency rubric</p>
            <div className="space-y-4">
              {ASSESSMENT_WEIGHTS.map((item) => {
                const earned = weightValues[item.key] || 0;
                const pct = Math.min(100, Math.round((earned / item.weight) * 100));
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#CBD5E1]">{item.label}</span>
                      <span className="font-mono text-[#F3F6FA] tabular-nums">
                        {earned} / {item.weight}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#0F1114] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#F3F6FA]">Total Weighted Progress</span>
              <span className="font-mono text-lg font-semibold text-[#38BDF8] tabular-nums">
                {progress.total}%
              </span>
            </div>
          </div>

          <div
            className="lg:col-span-5 border border-[#38BDF8]/25 rounded-xl p-6 flex flex-col justify-between bg-gradient-to-br from-[#16191F] to-[#101A26]"
          >
            <CompletionGatesGraphic gates={completionGates} />

            <div className="mt-6 pt-4 border-t border-white/[0.1] flex items-center gap-3.5">
              <img
                src={mentorAbbasImg}
                alt="Mr. Abbas, M.Pharm — Pharmacovigilance Programme Mentor"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover object-top bg-white border border-[#38BDF8]/50 shrink-0"
              />
              <div>
                <p className="text-xs font-semibold text-[#F3F6FA]">Mentor: Mr. Abbas, M.Pharm</p>
                <p className="text-[11px] text-[#A3ADBC]">Manager, Pharmacovigilance · 15 yrs exp</p>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 12-Week Curriculum Journey */}
      <ScrollReveal>
        <section className="bg-[#16191F] border border-[#2A303B] rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-xl font-semibold text-[#F3F6FA]">12-Week Learning Journey</h2>
              <p className="text-xs text-[#7A8597]">Click any stage to open the matching practical workbench</p>
            </div>
            {week12Unlocked && !isLead ? (
              <button
                type="button"
                onClick={() => onOpenCase('PV-FINAL-EXAM')}
                className="btn-tactile text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer whitespace-nowrap"
              >
                Jump to Week 12 Final Exam →
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A8597] whitespace-nowrap">
                <Lock className="w-3.5 h-3.5" />
                {isLead ? 'Final Exam unlocks after enrollment' : 'Final Exam unlocks after Week 11'}
              </span>
            )}
          </div>
          <div className="journey-list space-y-1.5">
            {CURRICULUM_ROADMAP.map((step) => (
              <button
                key={step.weeks}
                type="button"
                onClick={() => onNavigate(step.viewTarget)}
                className="journey-row group w-full py-3.5 pl-5 pr-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-left rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                <div className="sm:w-28 shrink-0">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-medium tabular-nums text-[#38BDF8] bg-[#38BDF8]/[0.06] border border-[#38BDF8]/15 transition-all duration-200 group-hover:bg-[#38BDF8]/20 group-hover:border-[#38BDF8]/50 group-hover:text-[#BAE6FD] group-hover:translate-x-0.5">
                    {step.weeks}
                  </span>
                </div>
                <div className="flex-1 min-w-0 transition-transform duration-200 group-hover:translate-x-1">
                  <p className="text-sm font-semibold text-[#F3F6FA] group-hover:text-white transition-colors duration-200">
                    {step.title}
                  </p>
                  <p className="text-xs text-[#A3ADBC] group-hover:text-[#CBD5E1] mt-0.5 transition-colors duration-200">
                    {step.focus}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7A8597] group-hover:text-[#7DD3FC] group-hover:font-semibold whitespace-nowrap shrink-0 transition-all duration-200">
                  Open
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 9 Core Competencies Checklist */}
      <ScrollReveal>
        <section className="bg-[#16191F] border border-[#2A303B] rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-xl font-semibold text-[#F3F6FA]">9 Core Practical Competencies</h2>
              <p className="text-xs text-[#7A8597]">Brochure-aligned skills practised inside Arzon Vigilance Lab</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="btn-tactile text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer whitespace-nowrap"
            >
              Open ICSR Workbench →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CORE_COMPETENCIES.map((comp) => {
              const target: AppView =
                comp.num === '09'
                  ? 'literature'
                  : comp.num === '06' || comp.num === '08'
                  ? 'ops'
                  : 'library';
              const theme =
                target === 'literature'
                  ? {
                      accent: '#34D399',
                      glow: 'rgba(52, 211, 153, 0.24)',
                      surface: '#11251E',
                      label: 'Literature Desk',
                    }
                  : target === 'ops'
                  ? {
                      accent: '#FBBF24',
                      glow: 'rgba(251, 191, 36, 0.22)',
                      surface: '#241E12',
                      label: 'PV Ops & Quality',
                    }
                  : {
                      accent: '#38BDF8',
                      glow: 'rgba(56, 189, 248, 0.24)',
                      surface: '#122232',
                      label: 'ICSR Workbench',
                    };
              return (
                <button
                  key={comp.num}
                  type="button"
                  onClick={() => onNavigate(target)}
                  style={{
                    ['--comp-accent' as string]: theme.accent,
                    ['--comp-glow' as string]: theme.glow,
                    ['--comp-surface' as string]: theme.surface,
                  }}
                  className="comp-card group p-5 rounded-xl text-left cursor-pointer flex flex-col justify-between min-h-[148px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  <span
                    aria-hidden="true"
                    className="comp-watermark pointer-events-none select-none absolute -bottom-3 right-2 text-6xl font-extrabold font-mono text-white/[0.045] leading-none"
                  >
                    {comp.num}
                  </span>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md font-mono text-[11px] font-semibold border transition-all duration-200 border-white/10 bg-white/[0.04] group-hover:scale-110 group-hover:border-transparent"
                        style={{ color: theme.accent }}
                      >
                        <span className="transition-colors duration-200 group-hover:brightness-125">
                          {comp.num}
                        </span>
                      </span>
                      <span
                        className="w-2 h-2 rounded-full opacity-35 transition-all duration-200 group-hover:opacity-100 group-hover:scale-125"
                        style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                    <p className="text-sm font-semibold text-[#F3F6FA] group-hover:text-white mb-1.5 transition-colors duration-200">
                      {comp.title}
                    </p>
                    <p className="text-xs text-[#A3ADBC] group-hover:text-[#CBD5E1] leading-relaxed transition-colors duration-200">
                      {comp.desc}
                    </p>
                  </div>

                  <div className="relative z-10 mt-4 pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#7A8597] group-hover:text-[#CBD5E1] transition-colors duration-200">
                      {theme.label}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-0 -translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0"
                      style={{ color: theme.accent }}
                    >
                      Practise
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* Inline Quick Cheat Sheet Modal (12-Week Task + 2 Projects) */}
      {cheatSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-[#16191F] border border-[#2A303B] rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono text-[#38BDF8]">How This 12-Week Program Works</p>
                <h3 className="text-base font-semibold text-[#F3F6FA]">12-Week Task &amp; 2-Project Cheat Sheet</h3>
              </div>
              <button
                type="button"
                onClick={() => setCheatSheetOpen(false)}
                className="p-1 text-[#A3ADBC] hover:text-[#F3F6FA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs max-h-[70vh] overflow-y-auto">
              <div className="p-4 rounded-xl bg-[#0F1114] border border-[#2A303B] space-y-1">
                <p className="font-semibold text-[#38BDF8]">12-Week Task — ICSR (Individual Case Safety Report) · 33 Cases · Weeks 1–12 · 35%</p>
                <p className="text-[#CBD5E1] leading-relaxed">
                  <strong>What you do:</strong> Read realistic medicine side-effect reports, check if all 4 minimum rules are present, verify seriousness, code terms, write a clear summary, and submit for instant grading.
                </p>
                <p className="text-[#7A8597]"><strong>Unlock rule:</strong> Pass any <strong>2 of 3 cases</strong> at ≥60% to unlock the next week. Passing Week 6 unlocks Project 1.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#0F1114] border border-[#2A303B] space-y-1">
                <p className="font-semibold text-[#38BDF8]">Project 1 — LIT (Literature Screening) · {totalLitCount} Short Medical Articles · 15%</p>
                <p className="text-[#CBD5E1] leading-relaxed">
                  <strong>What you do:</strong> Read {totalLitCount} short published medical journal summaries (Article 01–{totalLitCount}) and decide whether to <em>Include</em> (valid safety report), <em>Exclude</em>, or <em>Escalate</em>.
                </p>
                <p className="text-[#7A8597]"><strong>Unlock rule:</strong> Unlocks after Week 6 of the 12-Week Task. Screen all {totalLitCount} articles to unlock Project 2.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#0F1114] border border-[#2A303B] space-y-1">
                <p className="font-semibold text-[#38BDF8]">Project 2 — PV Ops &amp; Quality Desk (SLA, QC &amp; CAPA) · 20%</p>
                <p className="text-[#CBD5E1] leading-relaxed">
                  <strong>What you do:</strong> Clear overdue <strong>SLA</strong> (Service Level Agreement / Reporting Deadline) tasks, log follow-up questions (Attempts 1–3), resolve <strong>QC</strong> (Quality Check) errors, write a <strong>CAPA</strong> (Corrective &amp; Preventive Action) plan, and compile a shift handover.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#0F1114] border border-[#2A303B] space-y-1">
                <p className="font-semibold text-[#34D399]">Final Gate — Timed Exam (360-Q Pool) + Final Case + Viva (30% Combined)</p>
                <p className="text-[#CBD5E1] leading-relaxed">
                  Take the shuffled 25-question timed exam (15% Knowledge), pass the locked Week 12 comprehensive case (≥90% accuracy, 0 critical errors), and complete your mentor&apos;s live Technical Viva inside the Admin Portal (15%) to unlock your transcript.
                </p>
              </div>
            </div>
            <div className="p-4 border-t border-white/[0.08] flex justify-end">
              <button
                type="button"
                onClick={() => setCheatSheetOpen(false)}
                className="btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Optional On-Demand 30-Second Quick Guide Modal (Brochure Page 6 4-step workflow) */}
      {quickTourStep !== null && (() => {
        const slides = [
          {
            kicker: 'Step 1 of 3 · How Each Case Runs',
            title: 'Every assignment follows the same 4-step loop',
            body: '1. Case file received (hospital report) → 2. Executed on this tool (check seriousness & write summary) → 3. Weekly challenge (pass 2 of 3 at ≥60%) → 4. Performance recorded for your mentor.',
            cta: 'Next: How Unlocking Works',
          },
          {
            kicker: 'Step 2 of 3 · Automatic Unlocking',
            title: 'Projects unlock step by step — no skipping ahead',
            body: `Start in your 12-Week Task (Weeks 1–6). Once Week 6 is passed, Project 1 (${totalLitCount} short medical articles) unlocks automatically. Screening all ${totalLitCount} articles unlocks Project 2 (Daily Quality Desk).`,
            cta: 'Next: Finishing & Viva',
          },
          {
            kicker: 'Step 3 of 3 · Final Proof',
            title: 'Pass your exam & complete Mentor Viva',
            body: 'Take the shuffled 25-question timed exam (360-Q pool), clear the locked Week 12 comprehensive case (≥90% accuracy), and complete your Mentor Viva inside the Admin Portal to finish.',
            cta: "Open Today's Case",
          },
        ];
        const cur = slides[quickTourStep];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
            <div className="w-full max-w-lg bg-[#16191F] border border-[#38BDF8]/40 rounded-2xl p-6 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono text-[#38BDF8] mb-1">{cur.kicker}</p>
                  <h3 className="text-lg font-semibold text-[#F3F6FA]">{cur.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickTourStep(null)}
                  className="p-1 text-[#A3ADBC] hover:text-[#F3F6FA] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{cur.body}</p>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                <div className="flex items-center gap-1.5">
                  {slides.map((s, idx) => (
                    <span
                      key={s.kicker}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === quickTourStep ? 'w-6 bg-[#38BDF8]' : 'w-1.5 bg-[#2A303B]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {quickTourStep > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuickTourStep(quickTourStep - 1)}
                      className="btn-tactile px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F3F6FA] cursor-pointer"
                    >
                      Back
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (quickTourStep < slides.length - 1) {
                        setQuickTourStep(quickTourStep + 1);
                      } else {
                        setQuickTourStep(null);
                        onOpenCase(nextCaseId);
                      }
                    }}
                    className="btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer"
                  >
                    {cur.cta}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
