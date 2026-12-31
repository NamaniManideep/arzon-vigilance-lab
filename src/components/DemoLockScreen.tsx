import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FileSpreadsheet,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import {
  APPROVAL_WHATSAPP_DISPLAY,
  buildApprovalWhatsAppUrl,
  openApprovalWhatsAppLink,
} from '../lib/whatsapp';
import { DEMO_CASE_IDS } from '../types/pv';

interface DemoLockScreenProps {
  featureName?: string;
  onOpenDemoCase?: (caseId: string) => void;
}

const UNLOCKED_AFTER_ENROLL = [
  {
    icon: ClipboardCheck,
    title: 'All 33 Safety Cases (Weeks 1–12)',
    desc: 'Unlock the remaining 31 synthetic cases including special situations, duplicates, pregnancy, medication errors, and the Week 12 Final Exam.',
  },
  {
    icon: BookOpen,
    title: 'Project 1 · Literature Desk',
    desc: 'Screen 12 real-style medical journal summaries, record include/exclude/escalate decisions, and promote valid safety reports.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Project 2 · PV Ops & Quality',
    desc: 'Practice SLA deadline clocks, Attempt 1–3 follow-up queries, QC reconciliation, CAPA root-cause plans, and shift handovers.',
  },
  {
    icon: Award,
    title: '360-Q Timed Exam & Mentor Viva',
    desc: 'Complete the shuffled 25-question timed assessment, Signal Detection Lab, live Trainer Viva evaluation, and final transcript.',
  },
];

export function DemoLockScreen({ featureName, onOpenDemoCase }: DemoLockScreenProps) {
  const { profile, refreshProfile, requestStudentUpgrade } = useAuth();
  const { demoCompletedCount, demoTotalCount, demoAvgScore } = useWorkspace();
  const [checking, setChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [upgradeError, setUpgradeError] = useState('');
  const [upgradeSuccess, setUpgradeSuccess] = useState('');

  const demoDone = demoCompletedCount >= demoTotalCount;
  const isUpgradePending =
    profile?.role === 'lead' &&
    profile?.requestedRole === 'student' &&
    profile?.approvalStatus === 'pending';

  const whatsappDetails = {
    fullName: profile?.fullName || 'Learner',
    email: profile?.email || '',
    mobileNumber: profile?.mobileNumber,
    degree: profile?.degree,
    collegeName: profile?.collegeName,
    graduationYear: profile?.graduationYear,
    city: profile?.city,
    cohort: profile?.cohort,
    targetRole: profile?.targetRole,
    isDemoUpgrade: true,
  };

  const whatsappUrl = buildApprovalWhatsAppUrl(whatsappDetails);

  const handleRequestUpgrade = async () => {
    setUpgradeError('');
    setUpgradeSuccess('');
    setStatusMsg('');
    setUpgradeBusy(true);
    try {
      await requestStudentUpgrade();
      openApprovalWhatsAppLink(whatsappDetails);
      setUpgradeSuccess(
        `Upgrade request sent! Please send the pre-filled WhatsApp message to ${APPROVAL_WHATSAPP_DISPLAY} so an Admin can approve your account in one click.`
      );
    } catch (err) {
      setUpgradeError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not submit your upgrade request right now. Please try again.'
      );
    } finally {
      setUpgradeBusy(false);
    }
  };

  const handleCheckUnlock = async () => {
    setChecking(true);
    setStatusMsg('');
    setUpgradeError('');
    try {
      await refreshProfile();
      setStatusMsg(
        isUpgradePending
          ? 'Status refreshed. If your account is still showing Free Demo, your upgrade request is waiting for Admin approval — your 2 demo cases stay open in the meantime.'
          : 'Status refreshed. If your account is still showing Free Demo, submit an upgrade request above or ask your Arzon Global coordinator to approve it.'
      );
    } catch {
      setStatusMsg('Could not check account status right now. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const handleCopyEmail = async () => {
    if (!profile?.email) return;
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard refusal
    }
  };

  return (
    <div className="max-w-[960px] mx-auto space-y-6">
      <section
        className="rounded-2xl border border-[#38BDF8]/35 p-6 lg:p-8 space-y-6"
        style={{
          background:
            'radial-gradient(ellipse 65% 110% at 88% 10%, rgba(56,189,248,0.14), transparent 60%), linear-gradient(135deg, #16191F 0%, #0F1620 100%)',
        }}
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#FBBF24]">
              {isUpgradePending ? (
                <Clock className="w-4 h-4 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isUpgradePending
                  ? 'Upgrade Pending Admin Approval · Demo Cases Still Open'
                  : demoDone
                  ? 'Free Demo Complete · Enroll to Unlock Remaining Work'
                  : featureName
                  ? `${featureName} · Locked in Free Demo`
                  : 'Full Training Program · Locked in Free Demo'}
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold text-[#F3F6FA] leading-tight">
              {isUpgradePending
                ? 'Your Student upgrade request is waiting for Admin approval'
                : demoDone
                ? 'Great work completing both demo cases!'
                : 'Upgrade from Free Demo to full Student access'}
            </h1>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {isUpgradePending
                ? 'Thank you for enrolling! You can sign in through either Free Demo or Student anytime — once an Arzon Global Admin approves your request, all 33 safety cases, Projects 1–2, and the timed exam unlock automatically with your demo progress intact.'
                : demoDone
                ? `You completed ${demoCompletedCount}/${demoTotalCount} demo safety cases${demoAvgScore !== null ? ` with an average score of ${demoAvgScore}%` : ''}. Your progress is saved securely — if you have already enrolled with a counsellor, request your Student upgrade below so an Admin can unlock all 12 weeks.`
                : 'You are previewing Arzon Vigilance Lab with Free Demo access (2 foundational Week 1 safety cases). Already enrolled with a counsellor? Request your Student upgrade below for Admin approval.'}
            </p>
          </div>

          <div className="bg-[#0F1114] border border-[#2A303B] rounded-xl p-4 w-full md:w-auto md:min-w-[190px] shrink-0 text-center">
            <p className="text-[11px] font-medium text-[#94A3B8]">Demo Progress</p>
            <p className="font-mono text-2xl font-bold text-[#34D399] tabular-nums mt-1">
              {demoCompletedCount} / {demoTotalCount}
            </p>
            <p className="text-[11px] text-[#CBD5E1] mt-1">
              {demoAvgScore !== null ? `Avg Accuracy: ${demoAvgScore}%` : 'Cases graded'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {UNLOCKED_AFTER_ENROLL.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-4 rounded-xl bg-[#0F1114]/85 border border-white/[0.08] flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#38BDF8]/12 border border-[#38BDF8]/25 text-[#38BDF8] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#F3F6FA]">{item.title}</p>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed mt-1">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Enrollment / Upgrade Request Panel */}
        {isUpgradePending ? (
          <div className="p-5 rounded-xl bg-[#F59E0B]/[0.08] border border-[#FBBF24]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#FDE68A] inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#FBBF24]" />
                Upgrade Request Pending Admin Approval
              </p>
              <p className="text-xs text-[#CBD5E1] leading-relaxed max-w-xl">
                Our team reviews enrollment payments and approves Demo → Student upgrades directly from the Admin Portal. Your 2 Free Demo cases remain open while you wait.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {profile?.email && (
                  <span className="font-mono text-xs text-[#7DD3FC] bg-[#16191F] border border-[#2A303B] px-2.5 py-1 rounded-md">
                    {profile.email}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Remind on WhatsApp ({APPROVAL_WHATSAPP_DISPLAY})
              </a>
              <button
                type="button"
                disabled={checking}
                onClick={handleCheckUnlock}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Checking...' : 'Check Approval Status'}
              </button>
              <a
                href={`mailto:info@arzonglobal.com?subject=${encodeURIComponent(
                  `Student Upgrade Pending — ${profile?.fullName || 'Learner'}`
                )}&body=${encodeURIComponent(
                  `Hi Arzon Global Team,\n\nI submitted a Student upgrade request from my Free Demo account and would like to confirm activation.\n\nName: ${profile?.fullName || ''}\nRegistered Email: ${profile?.email || ''}\nMobile: ${profile?.mobileNumber || ''}`
                )}`}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#F3F6FA] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                Contact Counsellor
              </a>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-xl bg-[#0B1218] border border-[#2A303B] space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#F3F6FA] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#34D399]" />
                  Already paid or enrolled? Request your Student upgrade
                </p>
                <p className="text-xs text-[#A3ADBC] leading-relaxed max-w-xl">
                  Submit a one-click upgrade request below using your existing Demo account. No re-registration is needed — once an Admin approves it, your full 12-week program unlocks with all demo grades preserved.
                </p>
                {profile?.email && (
                  <div className="inline-flex items-center gap-2 pt-1">
                    <span className="font-mono text-xs text-[#7DD3FC] bg-[#16191F] border border-[#2A303B] px-2.5 py-1 rounded-md">
                      {profile.email}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] bg-[#16191F] border border-[#2A303B] rounded-md hover:border-[#38BDF8]/50 cursor-pointer"
                    >
                      {copiedEmail ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                      {copiedEmail ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={upgradeBusy}
                  onClick={handleRequestUpgrade}
                  className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  {upgradeBusy ? 'Submitting...' : "I've Enrolled · Request Student Upgrade"}
                </button>
                <button
                  type="button"
                  disabled={checking}
                  onClick={handleCheckUnlock}
                  className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#F3F6FA] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                  {checking ? 'Checking...' : 'Check if Unlocked'}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#94A3B8]">
                After requesting an upgrade, you&apos;ll be redirected to WhatsApp ({APPROVAL_WHATSAPP_DISPLAY}) to remind an Admin for one-click approval.
              </p>

              <a
                href={`mailto:info@arzonglobal.com?subject=${encodeURIComponent(
                  `Enroll from Free Demo — ${profile?.fullName || 'Learner'}`
                )}&body=${encodeURIComponent(
                  `Hi Arzon Global Team,\n\nI completed the Free Demo on Arzon Vigilance Lab and would like to enroll for full Student access.\n\nName: ${profile?.fullName || ''}\nRegistered Email: ${profile?.email || ''}\nMobile: ${profile?.mobileNumber || ''}\nDemo Completed: ${demoCompletedCount}/${demoTotalCount}`
                )}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#34D399] whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5 text-[#34D399]" />
                Contact Counsellor
              </a>
            </div>
          </div>
        )}

        {upgradeError && (
          <p className="text-xs text-[#FECDD3] bg-[#F43F5E]/10 border border-[#F43F5E]/35 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#FB7185] shrink-0 mt-0.5" />
            <span>{upgradeError}</span>
          </p>
        )}

        {upgradeSuccess && (
          <p className="text-xs text-[#A7F3D0] bg-[#10B981]/10 border border-[#34D399]/35 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
            <span>{upgradeSuccess}</span>
          </p>
        )}

        {statusMsg && (
          <p className="text-xs text-[#CBD5E1] bg-[#16191F] border border-[#38BDF8]/30 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <span>{statusMsg}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08] text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
            <Phone className="w-3.5 h-3.5 text-[#34D399]" />
            Enrolling by call or WhatsApp? Mention your email above for fast Admin activation.
          </span>
          {onOpenDemoCase && !demoDone && (
            <button
              type="button"
              onClick={() => onOpenDemoCase(DEMO_CASE_IDS[0])}
              className="btn-tactile inline-flex items-center gap-1.5 font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Practice Free Demo Cases ({demoCompletedCount}/{demoTotalCount})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

