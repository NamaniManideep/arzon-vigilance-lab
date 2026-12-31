import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  Bell,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileDown,
  FileSpreadsheet,
  GraduationCap,
  History,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SheetsTrackerDashboard } from './SheetsTrackerDashboard';
import {
  approveUserProfile,
  assignSuperAdminSeat,
  convertLeadToStudent,
  createStudentInvite,
  listStudentInvites,
  loadCohortMonitoringData,
  MAX_SUPER_ADMINS,
  overrideStudentWeek,
  previewCleanSlateCounts,
  RECOMMENDATION_LABELS,
  rejectUserProfile,
  REMINDER_PRESETS,
  resetStudentFinalExam,
  resetStudentQuizAttempt,
  revokeAdminAccess,
  revokeStudentInvite,
  runCleanSlateReset,
  saveTrainerEvaluationBatch,
  sendStudentReminder,
  switchAccountCategory,
  type CleanSlateSummary,
  type StaffActor,
  type StudentCohortRow,
} from '../lib/adminOps';
import { PRIMARY_ADMIN_EMAIL } from '../lib/firebase';
import { downloadTextFile, INACTIVITY_THRESHOLD_DAYS } from '../lib/pvEngine';
import {
  DEMO_CASE_IDS,
  type AuditLogRecord,
  type RecommendationTag,
  type ReminderRecord,
  type StudentInviteRecord,
  type TrainerRegistryEntry,
  type UserProfile,
} from '../types/pv';

type AdminTab = 'approvals' | 'logins' | 'leads' | 'passes' | 'students' | 'sheets' | 'team' | 'audit';
type RosterFilter = 'all' | 'inactive' | 'recommended' | 'completed';
type LeadFilter = 'all' | 'complete' | 'in_progress' | 'not_started';
type LoginFilter = 'all' | 'pending' | 'today' | 'lead' | 'student' | 'admin';

export function OrgAdminPortal() {
  const { firebaseUser, profile, isOrgAdmin, isSuperAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('students');
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<StudentCohortRow[]>([]);
  const [pendingStudents, setPendingStudents] = useState<UserProfile[]>([]);
  const [pendingAdmins, setPendingAdmins] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<TrainerRegistryEntry[]>([]);
  const [superAdmins, setSuperAdmins] = useState<TrainerRegistryEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RosterFilter>('all');
  const [selectedUid, setSelectedUid] = useState('');
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Inactivity Popup Alert state
  const [alertPopupOpen, setAlertPopupOpen] = useState(false);
  const [alertDismissed, setAlertDismissed] = useState(false);

  // Merged Mentoring (Viva) + Admin Override form state
  const [vivaScore, setVivaScore] = useState(12);
  const [vivaNotes, setVivaNotes] = useState('');
  const [completionStatus, setCompletionStatus] = useState<'in_progress' | 'reassessment_needed' | 'completed'>('in_progress');
  const [reminderCategory, setReminderCategory] = useState<ReminderRecord['category']>('inactivity');
  const [reminderMsg, setReminderMsg] = useState(REMINDER_PRESETS.inactivity[0]);
  const [overrideWeekInput, setOverrideWeekInput] = useState<number>(0);
  const [cohortInput, setCohortInput] = useState('');
  const [recTag, setRecTag] = useState<RecommendationTag>('none');
  const [leadershipNote, setLeadershipNote] = useState('');

  // Reset / category switch confirmation modal
  const [confirmAction, setConfirmAction] = useState<null | 'reset_exam' | 'reset_quiz' | 'promote_admin'>(null);

  // Super-Admin-only Clean Slate Reset modal
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetPreview, setResetPreview] = useState<CleanSlateSummary | null>(null);
  const [resetPreviewLoading, setResetPreviewLoading] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  // Personal Student Access Passes state
  const [invites, setInvites] = useState<StudentInviteRecord[]>([]);
  const [inviteStudentName, setInviteStudentName] = useState('');
  const [inviteBoundEmail, setInviteBoundEmail] = useState('');
  const [inviteCohort, setInviteCohort] = useState('Hyderabad Cohort 2026');
  const [lastIssuedInvite, setLastIssuedInvite] = useState<StudentInviteRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [inviteFilter, setInviteFilter] = useState<'all' | 'active' | 'redeemed' | 'revoked'>('all');

  // Leads (Free Demo) category & conversion modal state
  const [leadSearch, setLeadSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<LeadFilter>('all');
  const [loginSearch, setLoginSearch] = useState('');
  const [loginFilter, setLoginFilter] = useState<LoginFilter>('all');
  const [convertTarget, setConvertTarget] = useState<StudentCohortRow | null>(null);
  const [convertCohort, setConvertCohort] = useState('Hyderabad Cohort 2026');
  const [leadNoteTarget, setLeadNoteTarget] = useState<StudentCohortRow | null>(null);
  const [leadReminderMsg, setLeadReminderMsg] = useState(
    'Hi! Hope you enjoyed trying the 2 free demo safety cases inside Arzon Vigilance Lab. Ready to unlock all 33 cases, Project 1 (Literature), and Project 2 (Ops & Quality)? Reply to our admissions desk to enroll!'
  );

  const actor: StaffActor | null = useMemo(() => {
    if (!firebaseUser) return null;
    return {
      uid: firebaseUser.uid,
      name: profile?.fullName || firebaseUser.email || 'Admin',
      role: 'admin',
      isSuperAdmin,
    };
  }, [firebaseUser, profile?.fullName, isSuperAdmin]);

  const showToast = (msg: string) => {
    setToast(msg);
    setErrorMsg('');
    window.setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3500);
  };

  const hasAutoSwitchedTabRef = useRef(false);
  const selectedUidRef = useRef(selectedUid);
  const alertDismissedRef = useRef(alertDismissed);

  useEffect(() => {
    selectedUidRef.current = selectedUid;
  }, [selectedUid]);

  useEffect(() => {
    alertDismissedRef.current = alertDismissed;
  }, [alertDismissed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (leadNoteTarget) {
        if (!busy) setLeadNoteTarget(null);
      } else if (convertTarget) {
        if (!busy) setConvertTarget(null);
      } else if (resetModalOpen) {
        if (!busy) setResetModalOpen(false);
      } else if (confirmAction) {
        if (!busy) setConfirmAction(null);
      } else if (alertPopupOpen) {
        setAlertPopupOpen(false);
        setAlertDismissed(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [leadNoteTarget, convertTarget, resetModalOpen, confirmAction, alertPopupOpen, busy]);

  const refresh = useCallback(async () => {
    if (!isOrgAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const [data, inviteList] = await Promise.all([
        loadCohortMonitoringData(isSuperAdmin),
        listStudentInvites().catch(() => [] as StudentInviteRecord[]),
      ]);
      setRows(data.rows);
      setPendingStudents(data.pendingStudents);
      setPendingAdmins(data.pendingAdmins);
      setAdmins(data.admins);
      setSuperAdmins(data.superAdmins);
      setAuditLogs(data.auditLogs);
      setInvites(inviteList);
      if (data.rows.length > 0 && !selectedUidRef.current) {
        const firstStudent = data.rows.find((r) => r.profile.role === 'student') || data.rows[0];
        setSelectedUid(firstStudent.profile.uid);
      }
      // Keep inactivity alerts non-blocking (accessible via the header button & KPI card)
      // Surface Approvals Queue first once on initial load if there are pending requests
      if (!hasAutoSwitchedTabRef.current) {
        hasAutoSwitchedTabRef.current = true;
        if (data.pendingStudents.length > 0 || (isSuperAdmin && data.pendingAdmins.length > 0)) {
          setTab('approvals');
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not load admin portal records. Verify Firestore rules are deployed.');
    } finally {
      setLoading(false);
    }
  }, [isOrgAdmin, isSuperAdmin]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const leadRows = useMemo(
    () => rows.filter((r) => r.profile.role === 'lead'),
    [rows]
  );
  const studentRows = useMemo(
    () => rows.filter((r) => r.profile.role === 'student' && (r.profile.approvalStatus || 'approved') === 'approved'),
    [rows]
  );
  const active = rows.find((r) => r.profile.uid === selectedUid) || null;

  useEffect(() => {
    if (!active) return;
    setVivaScore(active.review?.vivaScore ?? 12);
    setVivaNotes(active.review?.notes ?? '');
    setCompletionStatus(active.review?.completionStatus ?? 'in_progress');
    setOverrideWeekInput(active.profile.unlockedWeekOverride || 0);
    setCohortInput(active.profile.cohort || '');
    setRecTag(active.profile.recommendationTag || 'none');
    setLeadershipNote(active.profile.leadershipNote || '');
    const defaultCat: ReminderRecord['category'] = active.isInactive ? 'inactivity' : 'milestone';
    setReminderCategory(defaultCat);
    setReminderMsg(REMINDER_PRESETS[defaultCat][0]);
  }, [active?.profile.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const inactiveRows = useMemo(() => studentRows.filter((r) => r.isInactive), [studentRows]);
  const completedCount = useMemo(
    () => studentRows.filter((r) => r.review?.completionStatus === 'completed').length,
    [studentRows]
  );
  const recommendedCount = useMemo(
    () => studentRows.filter((r) => r.profile.recommendationTag && r.profile.recommendationTag !== 'none').length,
    [studentRows]
  );
  const totalPendingCount = pendingStudents.length + (isSuperAdmin ? pendingAdmins.length : 0);
  const activeInvitesCount = useMemo(
    () => invites.filter((inv) => inv.status === 'active').length,
    [invites]
  );
  const filteredInvites = useMemo(() => {
    if (inviteFilter === 'all') return invites;
    return invites.filter((inv) => inv.status === inviteFilter);
  }, [invites, inviteFilter]);

  // Track exact Super Admin seats occupied (primary email counts as seat #1)
  const effectiveSuperAdminCount = useMemo(() => {
    const uids = new Set<string>(superAdmins.map((s) => s.uid));
    const primaryRow = rows.find((r) => r.profile.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase());
    if (primaryRow) uids.add(primaryRow.profile.uid);
    return Math.max(1, uids.size);
  }, [superAdmins, rows]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    const list = leadRows.filter((r) => {
      if (leadFilter === 'complete' && r.demoCompletedCount < DEMO_CASE_IDS.length) return false;
      if (leadFilter === 'in_progress' && (r.demoCompletedCount === 0 || r.demoCompletedCount >= DEMO_CASE_IDS.length)) return false;
      if (leadFilter === 'not_started' && r.demoCompletedCount > 0) return false;
      if (!q) return true;
      return (
        r.profile.fullName.toLowerCase().includes(q) ||
        r.profile.email.toLowerCase().includes(q) ||
        (r.profile.mobileNumber || '').toLowerCase().includes(q) ||
        (r.profile.collegeName || '').toLowerCase().includes(q) ||
        (r.profile.city || '').toLowerCase().includes(q) ||
        r.profile.cohort.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const aReq = a.profile.requestedRole === 'student' && a.profile.approvalStatus === 'pending' ? 1 : 0;
      const bReq = b.profile.requestedRole === 'student' && b.profile.approvalStatus === 'pending' ? 1 : 0;
      return bReq - aReq;
    });
  }, [leadRows, leadSearch, leadFilter]);

  const allLoginsSorted = useMemo(() => {
    const q = loginSearch.trim().toLowerCase();
    return [...rows]
      .sort((a, b) => {
        const at = a.lastActiveIso ? new Date(a.lastActiveIso).getTime() : 0;
        const bt = b.lastActiveIso ? new Date(b.lastActiveIso).getTime() : 0;
        return bt - at;
      })
      .filter((r) => {
        const isPending = r.profile.approvalStatus === 'pending';
        if (loginFilter === 'pending' && !isPending) return false;
        if (loginFilter === 'today' && r.daysInactive !== 0) return false;
        if (loginFilter === 'lead' && r.profile.role !== 'lead') return false;
        if (loginFilter === 'student' && r.profile.role !== 'student') return false;
        if (loginFilter === 'admin' && r.profile.role !== 'admin') return false;
        if (!q) return true;
        return (
          r.profile.fullName.toLowerCase().includes(q) ||
          r.profile.email.toLowerCase().includes(q) ||
          (r.profile.mobileNumber || '').toLowerCase().includes(q) ||
          (r.profile.collegeName || '').toLowerCase().includes(q) ||
          (r.profile.city || '').toLowerCase().includes(q) ||
          r.profile.cohort.toLowerCase().includes(q) ||
          r.stuckLabel.toLowerCase().includes(q)
        );
      });
  }, [rows, loginSearch, loginFilter]);

  const demoCompleteLeadsCount = useMemo(
    () => leadRows.filter((r) => r.demoCompletedCount >= DEMO_CASE_IDS.length).length,
    [leadRows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return studentRows.filter((r) => {
      if (filter === 'inactive' && !r.isInactive) return false;
      if (filter === 'recommended' && (!r.profile.recommendationTag || r.profile.recommendationTag === 'none')) return false;
      if (filter === 'completed' && r.review?.completionStatus !== 'completed') return false;
      if (!q) return true;
      return (
        r.profile.fullName.toLowerCase().includes(q) ||
        r.profile.email.toLowerCase().includes(q) ||
        (r.profile.mobileNumber || '').toLowerCase().includes(q) ||
        (r.profile.collegeName || '').toLowerCase().includes(q) ||
        (r.profile.city || '').toLowerCase().includes(q) ||
        (r.profile.graduationYear || '').toLowerCase().includes(q) ||
        r.profile.cohort.toLowerCase().includes(q) ||
        r.stuckLabel.toLowerCase().includes(q)
      );
    });
  }, [studentRows, search, filter]);

  const handleExportContactsCsv = () => {
    const csvCell = (val: string | number | undefined | null) => {
      const s = String(val ?? '');
      // Prevent spreadsheet formula execution on untrusted strings (preserve valid phone numbers starting with '+')
      const isPhoneLike = /^\+?[\d\s()-]{7,20}$/.test(s.trim());
      const safe = !isPhoneLike && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = [
      'Full Name',
      'Email',
      'Mobile Number',
      'Category',
      'Degree',
      'Graduation Year',
      'College / University',
      'City',
      'Cohort',
      'Target Role',
      'Approval Status',
      'Progress (%)',
      'Passed Cases',
      'Last Active',
    ];
    const exportRows = [
      ...leadRows.map((r) => [
        r.profile.fullName,
        r.profile.email,
        r.profile.mobileNumber || '',
        'Lead (Demo)',
        r.profile.degree,
        r.profile.graduationYear || '',
        r.profile.collegeName || '',
        r.profile.city || '',
        r.profile.cohort,
        r.profile.targetRole,
        r.profile.requestedRole === 'student' && r.profile.approvalStatus === 'pending'
          ? `Upgrade Pending (Demo ${r.demoCompletedCount}/${DEMO_CASE_IDS.length})`
          : `Demo ${r.demoCompletedCount}/${DEMO_CASE_IDS.length}`,
        r.demoAvgScore ?? 0,
        r.demoCompletedCount,
        r.lastActiveIso ? r.lastActiveIso.slice(0, 10) : '',
      ]),
      ...pendingStudents
        .filter((u) => u.role !== 'lead')
        .map((u) => [
        u.fullName,
        u.email,
        u.mobileNumber || '',
        'Student',
        u.degree,
        u.graduationYear || '',
        u.collegeName || '',
        u.city || '',
        u.cohort,
        u.targetRole,
        'Pending Approval',
        0,
        0,
        u.createdAtIso ? u.createdAtIso.slice(0, 10) : '',
      ]),
      ...studentRows.map((r) => [
        r.profile.fullName,
        r.profile.email,
        r.profile.mobileNumber || '',
        'Student',
        r.profile.degree,
        r.profile.graduationYear || '',
        r.profile.collegeName || '',
        r.profile.city || '',
        r.profile.cohort,
        r.profile.targetRole,
        r.review?.completionStatus || 'Approved',
        r.completionPct,
        r.passedCount,
        r.lastActiveIso ? r.lastActiveIso.slice(0, 10) : '',
      ]),
    ];
    const csv = [header, ...exportRows]
      .map((line) => line.map(csvCell).join(','))
      .join('\n');
    downloadTextFile(
      `arzon_vigilance_lab_contacts_${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
    showToast(`Exported ${exportRows.length} contact record${exportRows.length === 1 ? '' : 's'} (Leads & Students CSV)`);
  };

  const handleConfirmConvertLead = async () => {
    if (!actor || !convertTarget) return;
    setBusy(true);
    try {
      await convertLeadToStudent(actor, convertTarget.profile, convertCohort);
      showToast(`Converted ${convertTarget.profile.fullName} from Lead to Enrolled Student. Full program unlocked!`);
      setConvertTarget(null);
      await refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to convert lead to student.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendLeadReminder = async () => {
    if (!actor || !leadNoteTarget || !leadReminderMsg.trim()) return;
    setBusy(true);
    try {
      await sendStudentReminder({
        actor,
        studentUid: leadNoteTarget.profile.uid,
        studentName: leadNoteTarget.profile.fullName,
        category: 'general',
        message: leadReminderMsg.trim(),
      });
      showToast(`Follow-up message sent to ${leadNoteTarget.profile.fullName}'s demo inbox`);
      setLeadNoteTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async (target: UserProfile, approveAs: 'student' | 'admin') => {
    if (!actor) return;
    setBusy(true);
    try {
      await approveUserProfile(actor, target, approveAs);
      showToast(
        approveAs === 'admin'
          ? `Approved ${target.fullName} as Admin (incl. Trainer)`
          : target.role === 'lead'
          ? `Upgraded ${target.fullName} from Free Demo to Student — full program unlocked!`
          : `Approved ${target.fullName} as Student`
      );
      await refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to approve request.');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (target: UserProfile) => {
    if (!actor) return;
    setBusy(true);
    try {
      await rejectUserProfile(actor, target);
      showToast(
        target.role === 'lead'
          ? `Declined upgrade request for ${target.fullName} — account stays in Free Demo mode.`
          : `Declined request for ${target.fullName}`
      );
      await refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to decline request.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveVivaAndNotes = async () => {
    if (!firebaseUser || !actor || !active) return;
    setBusy(true);
    try {
      const nextCohort =
        cohortInput.trim() && cohortInput.trim() !== active.profile.cohort
          ? cohortInput.trim()
          : undefined;
      await saveTrainerEvaluationBatch({
        actor,
        studentUid: active.profile.uid,
        studentName: active.profile.fullName,
        vivaScore,
        notes: vivaNotes,
        completionStatus,
        recommendationTag: recTag,
        leadershipNote,
        cohort: nextCohort,
      });
      showToast(`Saved viva evaluation & updates for ${active.profile.fullName}`);
      await refresh();
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to save evaluation.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickReminder = async (target: StudentCohortRow, customText?: string) => {
    if (!actor) return;
    setBusy(true);
    try {
      await sendStudentReminder({
        actor,
        studentUid: target.profile.uid,
        studentName: target.profile.fullName,
        category: target.isInactive ? 'inactivity' : reminderCategory,
        message: (customText || reminderMsg).trim(),
      });
      showToast(`Reminder sent to ${target.profile.fullName}`);
      await refresh();
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to send reminder.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOverrideWeek = async () => {
    if (!actor || !active) return;
    setBusy(true);
    try {
      await overrideStudentWeek(actor, active.profile.uid, active.profile.fullName, overrideWeekInput);
      showToast(
        overrideWeekInput === 0
          ? 'Returned to sequential lock rule'
          : `Unlocked through Week ${overrideWeekInput}`
      );
      await refresh();
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to save week override.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!actor || !active || !confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction === 'reset_exam') {
        await resetStudentFinalExam(actor, active.profile.uid, active.profile.fullName);
        showToast(`Final Exam unlocked for ${active.profile.fullName}`);
      } else if (confirmAction === 'reset_quiz') {
        await resetStudentQuizAttempt(actor, active.profile.uid, active.profile.fullName);
        showToast(`Timed Quiz reset for ${active.profile.fullName}`);
      } else if (confirmAction === 'promote_admin') {
        await switchAccountCategory(actor, active.profile, 'admin');
        showToast(`Switched ${active.profile.fullName} to Admin category`);
      }
      setConfirmAction(null);
      await refresh();
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSuperAdmin = async (row: StudentCohortRow, makeSuper: boolean) => {
    if (!actor) return;
    setBusy(true);
    try {
      await assignSuperAdminSeat(
        actor,
        { uid: row.profile.uid, email: row.profile.email, fullName: row.profile.fullName },
        makeSuper
      );
      showToast(makeSuper ? `${row.profile.fullName} assigned Super Admin Seat #2` : `Removed Super Admin seat from ${row.profile.fullName}`);
      await refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update Super Admin seat.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeAdmin = async (row: StudentCohortRow) => {
    if (!actor) return;
    setBusy(true);
    try {
      await revokeAdminAccess(actor, {
        uid: row.profile.uid,
        email: row.profile.email,
        fullName: row.profile.fullName,
      });
      showToast(`Moved ${row.profile.fullName} to Student category`);
      await refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to revoke Admin access.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenCleanSlateModal = async () => {
    if (!actor || !isSuperAdmin) return;
    setResetModalOpen(true);
    setResetConfirmText('');
    setResetPreview(null);
    setResetPreviewLoading(true);
    try {
      const counts = await previewCleanSlateCounts(actor);
      setResetPreview(counts);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load reset preview.');
      setResetModalOpen(false);
    } finally {
      setResetPreviewLoading(false);
    }
  };

  const handleExecuteCleanSlate = async () => {
    if (!actor || !isSuperAdmin || resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    setBusy(true);
    try {
      const cleared = await runCleanSlateReset(actor);
      setResetModalOpen(false);
      setResetConfirmText('');
      setSelectedUid('');
      showToast(
        `Clean Slate complete: cleared ${cleared.users} user(s), ${cleared.caseWorkDocs} case doc(s), ${cleared.workspaceDocs} workspace doc(s), ${cleared.trainerReviews} review(s), ${cleared.reminders} reminder(s), and ${cleared.studentInvites} access pass(es).`
      );
      setLastIssuedInvite(null);
      await refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Clean Slate Reset failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleIssueInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const created = await createStudentInvite(actor, {
        boundEmail: inviteBoundEmail,
        studentName: inviteStudentName,
        cohort: inviteCohort,
      });
      setLastIssuedInvite(created);
      setInvites((prev) => [created, ...prev]);
      setInviteStudentName('');
      setInviteBoundEmail('');
      showToast(`Issued one-time access pass ${created.code}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not issue access pass.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeInvite = async (code: string) => {
    if (!actor) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await revokeStudentInvite(actor, code);
      setInvites((prev) =>
        prev.map((inv) => (inv.code === code ? { ...inv, status: 'revoked' } : inv))
      );
      if (lastIssuedInvite?.code === code) {
        setLastIssuedInvite(null);
      }
      showToast(`Revoked access pass ${code}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not revoke access pass.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyText = async (text: string, key: string, toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(toastMsg);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2200);
    } catch {
      setErrorMsg('Clipboard copy was blocked by your browser. Please select and copy the code manually.');
    }
  };

  const buildInviteShareMessage = (inv: StudentInviteRecord) => {
    const greeting = inv.studentName ? `Hi ${inv.studentName},` : 'Hi,';
    const emailLine = inv.boundEmail
      ? `\nPlease sign up using this verified email: ${inv.boundEmail}`
      : '';
    return `${greeting}\n\nYour personal one-time access pass for Arzon Vigilance Lab is:\n${inv.code}${emailLine}\n\nLink: ${window.location.origin}\n\nNote: This code works once. After submitting your profile, our team will complete final approval before unlocking your cases.`;
  };

  if (!isOrgAdmin) {
    return (
      <div className="max-w-xl mx-auto bg-[#16191F] border border-[#2A303B] rounded-xl p-8 text-center">
        <p className="text-sm font-semibold text-[#F3F6FA] mb-2">Approved Admin access required</p>
        <p className="text-xs text-[#A3ADBC]">
          Only approved Arzon Global Admins and Super Admins can access approvals, student monitoring, and trainer mentoring tools.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-[1380px] mx-auto space-y-5">
      {/* Header */}
      <div className="bg-[#16191F] border border-[#2A303B] rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-mono text-[#38BDF8] mb-1 inline-flex items-center gap-1.5">
            {isSuperAdmin && <Shield className="w-3.5 h-3.5 text-[#34D399]" />}
            {isSuperAdmin ? 'Super Admin' : 'Admin'} Portal · Includes Approvals, Monitoring &amp; Trainer Viva Mentoring
          </p>
          <h1 className="text-2xl font-semibold text-[#F3F6FA]">Unified Admin &amp; Trainer Portal</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={() => setTab('approvals')}
            className={`btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap border ${
              totalPendingCount > 0
                ? 'text-[#08111A] bg-[#FBBF24] border-[#FBBF24] hover:bg-[#FCD34D]'
                : 'text-[#CBD5E1] bg-[#0F1114] border-[#2A303B] hover:border-[#38BDF8]/50'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            {totalPendingCount > 0 ? `Approve Pending (${totalPendingCount})` : 'Approvals'}
          </button>
          {inactiveRows.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFilter('inactive');
                setTab('students');
              }}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FB7185] bg-[#FB7185]/12 border border-[#FB7185]/40 rounded-lg hover:bg-[#FB7185]/20 cursor-pointer whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {inactiveRows.length} Idle ≥ {INACTIVITY_THRESHOLD_DAYS}d
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              const { downloadNonPharmaGuidePdf } = await import('../lib/nonPharmaGuidePdf');
              downloadNonPharmaGuidePdf();
              showToast('Downloaded Arzon Vigilance Lab Non-Pharma Guide (PDF)');
            }}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#38BDF8] bg-[#38BDF8]/10 border border-[#38BDF8]/35 rounded-lg hover:bg-[#38BDF8]/20 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Non-Pharma Guide (PDF)
          </button>
          <button
            type="button"
            onClick={() => setTab('sheets')}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/35 rounded-lg hover:bg-[#34D399]/20 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Sheets Tracker
          </button>
          <button
            type="button"
            onClick={refresh}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div className="bg-[#10B981]/12 border border-[#34D399]/35 rounded-xl px-4 py-2.5 text-xs font-medium text-[#34D399] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}
      {errorMsg && (
        <div className="bg-[#FB7185]/12 border border-[#FB7185]/35 rounded-xl px-4 py-2.5 text-xs font-medium text-[#FB7185] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* KPI Strip (Direct 1-Tap Navigation) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 bg-[#16191F] border border-[#2A303B] rounded-xl overflow-hidden divide-y xl:divide-y-0 xl:divide-x divide-[#2A303B]">
        <button
          type="button"
          onClick={() => setTab('approvals')}
          className="p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3ADBC]">Pending Approvals</p>
          <p className={`font-mono text-2xl font-semibold tabular-nums mt-0.5 ${totalPendingCount > 0 ? 'text-[#FBBF24]' : 'text-[#34D399]'}`}>
            {totalPendingCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setTab('leads')}
          className="p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3ADBC]">Demo Leads</p>
          <p className="font-mono text-2xl font-semibold text-[#34D399] tabular-nums mt-0.5">
            {leadRows.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => { setFilter('all'); setTab('students'); }}
          className="p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3ADBC]">Approved Students</p>
          <p className="font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums mt-0.5">{studentRows.length}</p>
        </button>
        <button
          type="button"
          onClick={() => { setFilter('inactive'); setTab('students'); }}
          className="p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3ADBC]">Inactive ≥ {INACTIVITY_THRESHOLD_DAYS}d</p>
          <p className={`font-mono text-2xl font-semibold tabular-nums mt-0.5 ${inactiveRows.length > 0 ? 'text-[#FB7185]' : 'text-[#34D399]'}`}>
            {inactiveRows.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => { setFilter('completed'); setTab('students'); }}
          className="p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3ADBC]">Completed</p>
          <p className="font-mono text-2xl font-semibold text-[#34D399] tabular-nums mt-0.5">{completedCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setTab('team')}
          className="p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3ADBC]">Super Admin Seats</p>
          <p className="font-mono text-2xl font-semibold text-[#38BDF8] tabular-nums mt-0.5">
            {effectiveSuperAdminCount} / {MAX_SUPER_ADMINS}
          </p>
        </button>
      </div>

      {/* Unified Tabs — Approvals / All Logins / Leads / Students / Sheets / Admins */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#16191F] border border-[#2A303B] p-1.5 rounded-xl w-fit">
          {(
            [
              { id: 'approvals', label: `Approvals (${totalPendingCount})`, icon: UserCheck },
              { id: 'logins', label: `All Logins (${rows.length})`, icon: History },
              { id: 'leads', label: `Leads (${leadRows.length})`, icon: Sparkles },
              { id: 'passes', label: `Access Passes (${activeInvitesCount})`, icon: KeyRound },
              { id: 'students', label: `Students (${studentRows.length})`, icon: ClipboardCheck },
              { id: 'sheets', label: 'Sheets Tracker', icon: FileSpreadsheet },
              { id: 'team', label: 'Admins', icon: UserCog },
              ...(isSuperAdmin ? ([{ id: 'audit', label: `Audit Log (${auditLogs.length})`, icon: History }] as const) : []),
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? t.id === 'leads'
                      ? 'bg-[#34D399] text-[#08111A]'
                      : 'bg-[#38BDF8] text-[#08111A]'
                    : 'text-[#A3ADBC] hover:text-[#F3F6FA] hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#7A8597] px-1">
          Categories: <span className="text-[#34D399] font-medium">Leads</span> = Free Demo (2 cases) ·{' '}
          <span className="text-[#F3F6FA] font-medium">Students</span> = Enrolled ·{' '}
          <span className="text-[#38BDF8] font-medium">Admins</span> = Staff
        </p>
      </div>

      {loading ? (
        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-10 text-center text-xs text-[#7A8597]">
          Loading portal data...
        </div>
      ) : tab === 'approvals' ? (
        <div className="space-y-5">
          {/* Pending Students */}
          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-white/[0.08]">
              <h2 className="text-sm font-semibold text-[#F3F6FA]">Pending Student Signups ({pendingStudents.length})</h2>
              <p className="text-xs text-[#7A8597] mt-0.5">
                New students cannot access 12-Week Task cases until an Admin approves their profile.
              </p>
            </div>
            {pendingStudents.length === 0 ? (
              <p className="p-6 text-xs text-[#7A8597] text-center">No pending Student requests right now.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pendingStudents.map((u) => {
                  const isDemoUpgrade = u.role === 'lead';
                  return (
                    <div
                      key={u.uid}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isDemoUpgrade ? 'bg-[#F59E0B]/[0.05]' : ''
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#F3F6FA]">{u.fullName}</p>
                          {isDemoUpgrade && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#F59E0B]/15 border border-[#FBBF24]/40 text-[#FDE68A]">
                              Demo → Student Upgrade
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A3ADBC] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3 text-[#38BDF8]" />
                            {u.email}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="w-3 h-3 text-[#34D399]" />
                            {u.mobileNumber || 'Not provided'}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#7A8597] mt-0.5">
                          {u.degree}
                          {u.graduationYear ? ` (${u.graduationYear})` : ''}
                          {u.collegeName ? ` · ${u.collegeName}` : ''}
                          {u.city ? ` · ${u.city}` : ''} · {u.cohort} · Target role: {u.targetRole}
                        </p>
                        {u.accessCode && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#38BDF8]/10 border border-[#38BDF8]/30 text-[11px] font-mono font-semibold text-[#7DD3FC]">
                            <KeyRound className="w-3 h-3 shrink-0" />
                            Verified Pass: {u.accessCode}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 max-w-full">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReject(u)}
                          className="btn-tactile px-3 py-1.5 text-xs font-medium text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg hover:bg-[#FB7185]/10 cursor-pointer"
                        >
                          {isDemoUpgrade ? 'Decline Upgrade' : 'Reject'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(u, 'student')}
                          className="btn-tactile px-3.5 py-1.5 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer"
                        >
                          {isDemoUpgrade ? 'Approve & Unlock Student' : 'Approve Student'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {isSuperAdmin ? (
            <div className="bg-[#16191F] border border-[#38BDF8]/30 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/[0.08]">
                <h2 className="text-sm font-semibold text-[#F3F6FA]">Pending Admin / Trainer Requests ({pendingAdmins.length})</h2>
                <p className="text-xs text-[#7A8597] mt-0.5">
                  Super Admin only: pending Admin accounts have zero access to student records until you approve them.
                </p>
              </div>
              {pendingAdmins.length === 0 ? (
                <p className="p-6 text-xs text-[#7A8597] text-center">No pending Admin requests right now.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {pendingAdmins.map((u) => (
                    <div key={u.uid} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#F3F6FA]">{u.fullName}</p>
                        <p className="text-xs text-[#A3ADBC]">
                          {u.email} · {u.departmentTitle || 'Admin / Trainer'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 max-w-full">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReject(u)}
                          className="btn-tactile px-3 py-1.5 text-xs font-medium text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg hover:bg-[#FB7185]/10 cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(u, 'admin')}
                          className="btn-tactile px-3.5 py-1.5 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer"
                        >
                          Approve as Admin
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-4 flex items-center gap-3 text-xs text-[#A3ADBC]">
              <Shield className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span>
                You can approve or decline <strong className="text-[#F3F6FA]">Student</strong> signups and Demo upgrades above. New <strong className="text-[#F3F6FA]">Admin / Trainer</strong> accounts can only be approved by a <strong className="text-[#38BDF8]">Super Admin</strong>.
              </span>
            </div>
          )}
        </div>
      ) : tab === 'logins' ? (
        <div className="space-y-4">
          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={loginSearch}
                onChange={(e) => setLoginSearch(e.target.value)}
                placeholder="Search any login by name, email, mobile, cohort, or status..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${rows.length})` },
                  { id: 'pending', label: `Pending (${rows.filter((r) => r.profile.approvalStatus === 'pending').length})` },
                  { id: 'today', label: `Active Today (${rows.filter((r) => r.daysInactive === 0).length})` },
                  { id: 'lead', label: 'Leads' },
                  { id: 'student', label: 'Students' },
                  { id: 'admin', label: 'Admins' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLoginFilter(f.id)}
                  className={`btn-tactile px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    loginFilter === f.id
                      ? 'bg-[#38BDF8] text-[#08111A]'
                      : 'text-[#A3ADBC] bg-[#0F1114] border border-[#2A303B] hover:text-[#F3F6FA]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">User</th>
                  <th className="py-2.5 px-3 font-semibold">Category &amp; Status</th>
                  <th className="py-2.5 px-3 font-semibold">Progress</th>
                  <th className="py-2.5 px-3 font-semibold">Last Active</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {allLoginsSorted.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#7A8597]">
                      No logins match this filter.
                    </td>
                  </tr>
                ) : (
                  allLoginsSorted.map((r) => {
                    const isPending = r.profile.approvalStatus === 'pending';
                    const isPendingAdminReq = isPending && r.profile.requestedRole === 'admin';
                    return (
                      <tr key={r.profile.uid} className="hover:bg-[#1E232B]/50">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#F3F6FA]">{r.profile.fullName}</p>
                          <p className="text-[11px] text-[#A3ADBC]">{r.profile.email}</p>
                          {r.profile.mobileNumber && (
                            <p className="text-[11px] text-[#7A8597] tabular-nums">{r.profile.mobileNumber}</p>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              isPending
                                ? 'bg-[#F59E0B]/15 text-[#FDE68A] border border-[#FBBF24]/35'
                                : r.profile.role === 'admin'
                                ? 'bg-[#38BDF8]/12 text-[#7DD3FC]'
                                : r.profile.role === 'lead'
                                ? 'bg-[#34D399]/12 text-[#6EE7B7]'
                                : 'bg-white/[0.06] text-[#F3F6FA]'
                            }`}
                          >
                            {isPendingAdminReq
                              ? 'Pending Admin'
                              : isPending
                              ? r.profile.role === 'lead'
                                ? 'Upgrade Pending'
                                : 'Pending Student'
                              : r.profile.role === 'admin'
                              ? 'Admin'
                              : r.profile.role === 'lead'
                              ? 'Demo Lead'
                              : r.profile.approvalStatus === 'rejected'
                              ? 'Rejected'
                              : 'Student'}
                          </span>
                          <p className="text-[11px] text-[#7A8597] mt-0.5">{r.profile.cohort || '—'}</p>
                        </td>
                        <td className="py-3 px-3 text-[#CBD5E1] tabular-nums">
                          {r.profile.role === 'lead' ? (
                            <span>Demo {r.demoCompletedCount}/{DEMO_CASE_IDS.length}</span>
                          ) : r.profile.role === 'admin' ? (
                            <span className="text-[#7A8597]">Staff account</span>
                          ) : (
                            <span>{r.completionPct}% · {r.passedCount} passed</span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <span className={r.daysInactive === 0 ? 'text-[#34D399] font-medium' : r.isInactive ? 'text-[#FB7185] font-medium' : 'text-[#CBD5E1]'}>
                            {r.daysInactive === 0 ? 'Today' : `${r.daysInactive}d ago`}
                          </span>
                          {r.lastActiveIso && (
                            <p className="text-[10px] text-[#7A8597] font-mono">
                              {r.lastActiveIso.replace('T', ' ').slice(0, 16)}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isPendingAdminReq ? (
                            isSuperAdmin ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleReject(r.profile)}
                                  className="btn-tactile px-2.5 py-1 text-[11px] text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg cursor-pointer"
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleApprove(r.profile, 'admin')}
                                  className="btn-tactile px-2.5 py-1 text-[11px] font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg cursor-pointer"
                                >
                                  Approve Admin
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#7A8597]">Super Admin only</span>
                            )
                          ) : isPending ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleReject(r.profile)}
                                className="btn-tactile px-2.5 py-1 text-[11px] text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg cursor-pointer"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApprove(r.profile, 'student')}
                                className="btn-tactile px-2.5 py-1 text-[11px] font-semibold text-[#08111A] bg-[#34D399] rounded-lg cursor-pointer"
                              >
                                Approve
                              </button>
                            </div>
                          ) : r.profile.role === 'lead' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setConvertTarget(r);
                                setConvertCohort(r.profile.cohort || 'Hyderabad Cohort 2026');
                              }}
                              className="btn-tactile px-2.5 py-1 text-[11px] font-semibold text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/35 rounded-lg cursor-pointer"
                            >
                              Convert to Student
                            </button>
                          ) : r.profile.role === 'student' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUid(r.profile.uid);
                                setFilter('all');
                                setTab('students');
                              }}
                              className="btn-tactile px-2.5 py-1 text-[11px] text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer"
                            >
                              Inspect
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#7A8597]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'sheets' ? (
        <SheetsTrackerDashboard
          studentRows={studentRows}
          leadRows={leadRows}
          pendingStudents={pendingStudents}
          pendingAdmins={pendingAdmins}
          onToast={showToast}
        />
      ) : tab === 'leads' ? (
        <div className="space-y-4">
          <div className="bg-[#16191F] border border-[#34D399]/30 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                placeholder="Search lead name, email, mobile, college, or city..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#34D399] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Leads (${leadRows.length})` },
                  { id: 'complete', label: `Demo Complete (${demoCompleteLeadsCount})` },
                  {
                    id: 'in_progress',
                    label: `In Progress (${leadRows.filter((r) => r.demoCompletedCount > 0 && r.demoCompletedCount < DEMO_CASE_IDS.length).length})`,
                  },
                  {
                    id: 'not_started',
                    label: `Not Started (${leadRows.filter((r) => r.demoCompletedCount === 0).length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLeadFilter(f.id)}
                  className={`btn-tactile px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
                    leadFilter === f.id
                      ? 'bg-[#34D399]/15 border-[#34D399]/50 text-[#34D399]'
                      : 'bg-[#0F1114] border-[#2A303B] text-[#A3ADBC] hover:text-[#F3F6FA]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleExportContactsCsv}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#38BDF8] hover:bg-[#38BDF8]/20 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-x-auto overscroll-x-contain">
            <div className="p-4 border-b border-white/[0.08]">
              <h2 className="text-sm font-semibold text-[#F3F6FA]">
                Free Demo Leads ({leadRows.length})
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5 leading-relaxed">
                Prospective students exploring the 2 Week 1 demo cases. Once a lead enrolls, click{' '}
                <strong className="text-[#34D399]">Convert to Student</strong> to unlock all 33 cases, Projects 1–2, and the 360-Q Final Exam immediately — their demo grades carry right over.
              </p>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Lead &amp; Contact</th>
                  <th className="py-2.5 px-3 font-semibold">Academic Profile</th>
                  <th className="py-2.5 px-3 font-semibold">Demo Progress</th>
                  <th className="py-2.5 px-3 font-semibold">Joined / Active</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#7A8597]">
                      {leadRows.length === 0
                        ? 'No Free Demo leads yet. Share the landing page "Try Demo" option with prospective students.'
                        : 'No leads match this search or filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((r) => {
                    const demoDone = r.demoCompletedCount >= DEMO_CASE_IDS.length;
                    const upgradeRequested =
                      r.profile.requestedRole === 'student' &&
                      r.profile.approvalStatus === 'pending';
                    return (
                      <tr
                        key={r.profile.uid}
                        className={
                          upgradeRequested
                            ? 'bg-[#F59E0B]/[0.06] hover:bg-[#F59E0B]/[0.1]'
                            : 'hover:bg-[#1E232B]/55'
                        }
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#F3F6FA]">{r.profile.fullName}</p>
                            {upgradeRequested && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#F59E0B]/15 border border-[#FBBF24]/40 text-[#FDE68A]">
                                Upgrade Requested
                              </span>
                            )}
                          </div>
                          {r.profile.accessCode && (
                            <p className="text-[10px] font-mono text-[#7DD3FC] mt-0.5 inline-flex items-center gap-1">
                              <KeyRound className="w-2.5 h-2.5 shrink-0" />
                              Verified Pass: {r.profile.accessCode}
                            </p>
                          )}
                          <a
                            href={`mailto:${r.profile.email}`}
                            className="text-[11px] text-[#A3ADBC] hover:text-[#38BDF8] inline-flex items-center gap-1 mt-0.5 block"
                          >
                            <Mail className="w-3 h-3 text-[#38BDF8] shrink-0" />
                            {r.profile.email}
                          </a>
                          {r.profile.mobileNumber && (
                            <p className="text-[11px] text-[#CBD5E1] tabular-nums mt-0.5">
                              <a
                                href={`tel:${r.profile.mobileNumber.replace(/[^\d+]/g, '')}`}
                                className="hover:text-[#34D399] inline-flex items-center gap-1"
                              >
                                <Phone className="w-3 h-3 text-[#34D399] shrink-0" />
                                {r.profile.mobileNumber}
                              </a>
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-[11px] text-[#CBD5E1]">
                          <p className="font-medium">
                            {r.profile.degree}
                            {r.profile.graduationYear ? ` (${r.profile.graduationYear})` : ''}
                          </p>
                          <p className="text-[#7A8597] mt-0.5">
                            {r.profile.collegeName || 'College not listed'}
                            {r.profile.city ? ` · ${r.profile.city}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums ${
                              demoDone
                                ? 'text-[#34D399]'
                                : r.demoCompletedCount > 0
                                ? 'text-[#38BDF8]'
                                : 'text-[#94A3B8]'
                            }`}
                          >
                            {r.demoCompletedCount} / {DEMO_CASE_IDS.length} Cases
                          </span>
                          <p className="text-[11px] text-[#7A8597] tabular-nums mt-0.5">
                            {r.demoAvgScore !== null
                              ? `Avg ${r.demoAvgScore}%${demoDone ? ' · Ready' : ''}`
                              : 'Not graded yet'}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 text-[11px] text-[#94A3B8] whitespace-nowrap tabular-nums">
                          <p>Joined {r.profile.createdAtIso ? r.profile.createdAtIso.slice(0, 10) : '—'}</p>
                          <p className="text-[#7A8597] mt-0.5">
                            {r.daysInactive === 0 ? 'Active today' : `${r.daysInactive}d ago`}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setLeadNoteTarget(r)}
                            className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer"
                          >
                            <Send className="w-3 h-3 text-[#38BDF8]" />
                            Send Message
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setConvertTarget(r);
                              setConvertCohort(r.profile.cohort || 'Hyderabad Cohort 2026');
                            }}
                            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer disabled:opacity-50"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            Convert to Student
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'passes' ? (
        <div className="space-y-5">
          {/* Issue Personal One-Time Student Access Pass */}
          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F3F6FA] inline-flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#38BDF8]" />
                Issue Personal Student Access Pass
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                Every new student needs a unique one-time code (<span className="font-mono text-[#CBD5E1]">ARZ-XXXX-XXXX</span>) before they can submit their profile. Locking a pass to the student&apos;s exact email ensures nobody else can reuse a forwarded code.
              </p>
            </div>

            <form onSubmit={handleIssueInvite} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3">
                <label className="block text-[11px] font-medium text-[#CBD5E1] mb-1">
                  Student Name (optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={inviteStudentName}
                  onChange={(e) => setInviteStudentName(e.target.value)}
                  placeholder="e.g., Ananya Sharma"
                  className="w-full px-3 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-[11px] font-medium text-[#CBD5E1] mb-1">
                  Lock to Student Email (recommended)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={inviteBoundEmail}
                  onChange={(e) => setInviteBoundEmail(e.target.value)}
                  placeholder="student@gmail.com"
                  className="w-full px-3 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-[11px] font-medium text-[#CBD5E1] mb-1">
                  Batch / Cohort
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={inviteCohort}
                  onChange={(e) => setInviteCohort(e.target.value)}
                  placeholder="Hyderabad Cohort 2026"
                  className="w-full px-3 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Generate Pass
                </button>
              </div>
            </form>

            {lastIssuedInvite && (
              <div className="p-4 rounded-xl bg-[#0B151D] border border-[#38BDF8]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#34D399]">
                    Pass Ready — Share privately with this student
                  </p>
                  <p className="font-mono text-2xl font-bold tracking-wider text-[#F3F6FA] tabular-nums">
                    {lastIssuedInvite.code}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {lastIssuedInvite.studentName ? `${lastIssuedInvite.studentName} · ` : ''}
                    {lastIssuedInvite.boundEmail
                      ? `Locked to ${lastIssuedInvite.boundEmail}`
                      : 'Single-use (unlocked email)'}
                    {lastIssuedInvite.cohort ? ` · ${lastIssuedInvite.cohort}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        lastIssuedInvite.code,
                        `code-${lastIssuedInvite.code}`,
                        `Copied code ${lastIssuedInvite.code}`
                      )
                    }
                    className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#F3F6FA] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === `code-${lastIssuedInvite.code}` ? (
                      <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                    )}
                    Copy Code
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        buildInviteShareMessage(lastIssuedInvite),
                        `msg-${lastIssuedInvite.code}`,
                        'Copied ready-to-send WhatsApp / email message'
                      )
                    }
                    className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === `msg-${lastIssuedInvite.code}` ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Copy WhatsApp Message
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Issued Passes Registry */}
          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-x-auto overscroll-x-contain">
            <div className="p-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#F3F6FA]">Issued Access Passes ({invites.length})</h3>
                <p className="text-xs text-[#7A8597] mt-0.5">
                  Revoke any unused pass immediately if it was issued by mistake or forwarded.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'active', 'redeemed', 'revoked'] as const).map((statusKey) => (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setInviteFilter(statusKey)}
                    className={`btn-tactile px-2.5 py-1 text-[11px] font-medium rounded-lg border capitalize cursor-pointer whitespace-nowrap ${
                      inviteFilter === statusKey
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#38BDF8]'
                        : 'bg-[#0F1114] border-[#2A303B] text-[#A3ADBC] hover:text-[#F3F6FA]'
                    }`}
                  >
                    {statusKey}
                  </button>
                ))}
              </div>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Access Code</th>
                  <th className="py-2.5 px-3 font-semibold">Recipient / Lock</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">Issued / Redeemed</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredInvites.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#7A8597]">
                      No access passes match this filter yet.
                    </td>
                  </tr>
                ) : (
                  filteredInvites.map((inv) => (
                    <tr key={inv.code} className="hover:bg-[#1E232B]/50">
                      <td className="py-3 px-4 font-mono font-semibold text-[#F3F6FA] whitespace-nowrap">
                        {inv.code}
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-[#CBD5E1] font-medium">
                          {inv.studentName || 'Any invited student'}
                        </p>
                        <p className="text-[11px] text-[#7A8597]">
                          {inv.boundEmail ? `Locked to ${inv.boundEmail}` : 'Unlocked single-use'}
                          {inv.cohort ? ` · ${inv.cohort}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {inv.status === 'active' ? (
                          <span className="font-semibold text-[#34D399]">Active</span>
                        ) : inv.status === 'redeemed' ? (
                          <span className="font-semibold text-[#38BDF8]">Redeemed</span>
                        ) : (
                          <span className="font-semibold text-[#FB7185]">Revoked</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[#94A3B8]">
                        <p className="tabular-nums">
                          Issued {inv.createdAtIso ? inv.createdAtIso.slice(0, 10) : '—'} by {inv.createdByName}
                        </p>
                        {inv.status === 'redeemed' && (
                          <p className="text-[#7DD3FC] tabular-nums mt-0.5">
                            Used by {inv.redeemedByEmail || 'student'}
                            {inv.redeemedAtIso ? ` (${inv.redeemedAtIso.slice(0, 10)})` : ''}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {inv.status === 'active' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  inv.code,
                                  `row-code-${inv.code}`,
                                  `Copied code ${inv.code}`
                                )
                              }
                              className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer"
                            >
                              {copiedKey === `row-code-${inv.code}` ? (
                                <Check className="w-3 h-3 text-[#34D399]" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  buildInviteShareMessage(inv),
                                  `row-msg-${inv.code}`,
                                  'Copied WhatsApp message'
                                )
                              }
                              className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/30 rounded-lg hover:bg-[#34D399]/20 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              Message
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRevokeInvite(inv.code)}
                              className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg hover:bg-[#FB7185]/10 cursor-pointer disabled:opacity-40"
                            >
                              <Ban className="w-3 h-3" />
                              Revoke
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'students' ? (
        <div className="space-y-4">
          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, email, mobile, college, city, or cohort..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${studentRows.length})` },
                  { id: 'inactive', label: `Inactive ≥3d (${inactiveRows.length})` },
                  { id: 'recommended', label: `Tagged (${recommendedCount})` },
                  { id: 'completed', label: `Completed (${completedCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`btn-tactile px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
                    filter === f.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#38BDF8]'
                      : 'bg-[#0F1114] border-[#2A303B] text-[#A3ADBC] hover:text-[#F3F6FA]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleExportContactsCsv}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399] hover:bg-[#34D399]/20 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7 bg-[#16191F] border border-[#2A303B] rounded-xl overflow-x-auto overscroll-x-contain">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Student</th>
                    <th className="py-2.5 px-3 font-semibold">Progress</th>
                    <th className="py-2.5 px-3 font-semibold">Current / Stuck At</th>
                    <th className="py-2.5 px-3 font-semibold">Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#7A8597]">
                        No approved students match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((r) => (
                      <tr
                        key={r.profile.uid}
                        onClick={() => setSelectedUid(r.profile.uid)}
                        className={`cursor-pointer transition-colors ${
                          selectedUid === r.profile.uid ? 'bg-[#38BDF8]/10' : 'hover:bg-[#1E232B]/70'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#F3F6FA]">{r.profile.fullName}</p>
                          <p className="text-[11px] text-[#7A8597]">
                            {r.profile.cohort} · {r.profile.degree}
                            {r.profile.recommendationTag && r.profile.recommendationTag !== 'none' && (
                              <span className="text-[#34D399] ml-1.5">
                                · {RECOMMENDATION_LABELS[r.profile.recommendationTag]}
                              </span>
                            )}
                          </p>
                          {r.profile.mobileNumber && (
                            <p className="text-[11px] text-[#A3ADBC] tabular-nums mt-0.5">
                              {r.profile.mobileNumber}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-mono font-semibold text-[#F3F6FA] tabular-nums">{r.completionPct}%</p>
                          <div className="h-1 w-16 bg-[#0F1114] rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-[#38BDF8] rounded-full" style={{ width: `${r.completionPct}%` }} />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[#CBD5E1]">
                          <p>{r.stuckLabel}</p>
                          <p className="text-[11px] text-[#7A8597] tabular-nums">
                            {r.passedCount} passed · Art {r.screenedCount}/12
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {r.isInactive ? (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#FB7185] tabular-nums">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {r.daysInactive}d idle
                            </span>
                          ) : (
                            <span className="font-mono text-[#34D399] tabular-nums">
                              {r.daysInactive === 0 ? 'Today' : `${r.daysInactive}d ago`}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {active && (
              <div className="xl:col-span-5 bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-4">
                <div className="pb-3 border-b border-white/[0.08] flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-base font-semibold text-[#F3F6FA]">{active.profile.fullName}</h2>
                    <a
                      href={`mailto:${active.profile.email}`}
                      className="text-xs text-[#A3ADBC] hover:text-[#38BDF8] inline-flex items-center gap-1.5 break-all"
                    >
                      <Mail className="w-3 h-3 text-[#38BDF8] shrink-0" />
                      {active.profile.email}
                    </a>
                    <div className="text-xs text-[#A3ADBC] flex items-center gap-1.5 tabular-nums">
                      <Phone className="w-3 h-3 text-[#34D399] shrink-0" />
                      {active.profile.mobileNumber ? (
                        <a
                          href={`tel:${active.profile.mobileNumber.replace(/[^\d+]/g, '')}`}
                          className="hover:text-[#34D399]"
                        >
                          {active.profile.mobileNumber}
                        </a>
                      ) : (
                        <span className="text-[#7A8597]">Mobile not provided yet</span>
                      )}
                    </div>
                    {(active.profile.collegeName || active.profile.graduationYear || active.profile.city) && (
                      <div className="text-[11px] text-[#CBD5E1] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
                        {(active.profile.collegeName || active.profile.graduationYear) && (
                          <span className="inline-flex items-center gap-1">
                            <GraduationCap className="w-3 h-3 text-[#38BDF8] shrink-0" />
                            {active.profile.collegeName || active.profile.degree}
                            {active.profile.graduationYear ? ` · ${active.profile.graduationYear}` : ''}
                          </span>
                        )}
                        {active.profile.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#34D399] shrink-0" />
                            {active.profile.city}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="text-[11px] text-[#7A8597] pt-0.5 tabular-nums">
                      {active.stuckLabel} · {active.daysInactive === 0 ? 'Active today' : `${active.daysInactive}d ago`}
                    </p>
                  </div>
                  <span className="font-mono text-lg font-semibold text-[#38BDF8] tabular-nums">
                    {active.completionPct}%
                  </span>
                </div>

                {/* Merged Trainer Viva & Evaluation Panel */}
                <div className="p-3.5 bg-[#0F1114] border border-[#2A303B] rounded-xl space-y-3">
                  <p className="text-xs font-semibold text-[#F3F6FA]">Trainer Mentoring &amp; Viva Evaluation</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[#CBD5E1] mb-1">Viva Score (0–15)</label>
                      <input
                        type="number"
                        min={0}
                        max={15}
                        value={vivaScore}
                        onChange={(e) => setVivaScore(Number(e.target.value))}
                        className="w-full px-3 py-1.5 text-xs font-mono bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#CBD5E1] mb-1">Program Status</label>
                      <select
                        value={completionStatus}
                        onChange={(e) => setCompletionStatus(e.target.value as 'in_progress' | 'reassessment_needed' | 'completed')}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA]"
                      >
                        <option value="in_progress">In Progress</option>
                        <option value="reassessment_needed">Reassessment Needed</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[#CBD5E1] mb-1">Cohort</label>
                      <input
                        value={cohortInput}
                        onChange={(e) => setCohortInput(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#CBD5E1] mb-1">Recommendation</label>
                      <select
                        value={recTag}
                        onChange={(e) => setRecTag(e.target.value as RecommendationTag)}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA]"
                      >
                        {Object.entries(RECOMMENDATION_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>{label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={vivaNotes}
                    onChange={(e) => setVivaNotes(e.target.value)}
                    placeholder="Trainer coaching & viva feedback notes..."
                    className="w-full px-3 py-2 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597]"
                  />
                  <textarea
                    rows={2}
                    value={leadershipNote}
                    onChange={(e) => setLeadershipNote(e.target.value)}
                    placeholder="Internal Admin / placement recommendation note..."
                    className="w-full px-3 py-2 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597]"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveVivaAndNotes}
                    className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Evaluation &amp; Student Updates
                  </button>
                </div>

                {/* Send Reminder */}
                <div className="p-3.5 bg-[#0F1114] border border-[#2A303B] rounded-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F3F6FA] inline-flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-[#38BDF8]" />
                      Send Reminder
                    </p>
                    <select
                      value={reminderCategory}
                      onChange={(e) => {
                        const cat = e.target.value as ReminderRecord['category'];
                        setReminderCategory(cat);
                        setReminderMsg(REMINDER_PRESETS[cat][0]);
                      }}
                      className="px-2 py-1 text-[11px] bg-[#16191F] border border-[#2A303B] rounded text-[#F3F6FA]"
                    >
                      <option value="inactivity">Inactivity</option>
                      <option value="milestone">Milestone</option>
                      <option value="feedback">Feedback</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={reminderMsg}
                    onChange={(e) => setReminderMsg(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA]"
                  />
                  <button
                    type="button"
                    disabled={busy || !reminderMsg.trim()}
                    onClick={() => handleQuickReminder(active)}
                    className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#38BDF8] bg-[#38BDF8]/12 border border-[#38BDF8]/35 rounded-lg hover:bg-[#38BDF8]/20 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send to Student Inbox
                  </button>
                </div>

                {/* Override Week & Resets */}
                <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <select
                      value={overrideWeekInput}
                      onChange={(e) => setOverrideWeekInput(Number(e.target.value))}
                      className="flex-1 px-2.5 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA]"
                    >
                      <option value={0}>Default sequential lock rule</option>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((wk) => (
                        <option key={wk} value={wk}>
                          Override unlock to Week {wk}{wk >= 6 ? ' (+Project 1)' : ''}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSaveOverrideWeek}
                      className="btn-tactile inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#38BDF8] bg-[#0F1114] border border-[#38BDF8]/35 rounded-lg hover:bg-[#38BDF8]/10 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Apply
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || active.finalExamScore === null}
                      onClick={() => setConfirmAction('reset_exam')}
                      className="btn-tactile flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-[11px] font-medium text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Final Exam
                    </button>
                    <button
                      type="button"
                      disabled={busy || !active.quizSubmitted}
                      onClick={() => setConfirmAction('reset_quiz')}
                      className="btn-tactile flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-[11px] font-medium text-[#FBBF24] bg-[#0F1114] border border-[#FBBF24]/30 rounded-lg cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Quiz
                    </button>
                  </div>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmAction('promote_admin')}
                      className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-[#38BDF8] bg-[#38BDF8]/8 border border-[#38BDF8]/30 rounded-lg hover:bg-[#38BDF8]/15 cursor-pointer disabled:opacity-40"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Switch Category: Student → Admin (Super Admin Only)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'team' ? (
        <div className="space-y-5">
        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-x-auto overscroll-x-contain">
          <div className="p-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F3F6FA]">Approved Admins &amp; Super Admins</h2>
              <p className="text-xs text-[#7A8597] mt-0.5">
                Hard limit: maximum <strong>{MAX_SUPER_ADMINS} Super Admins</strong>. Only Super Admins can approve new Admin profiles or assign Seat #2.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#38BDF8] tabular-nums">
              Super Admin Seats: {effectiveSuperAdminCount} / {MAX_SUPER_ADMINS}
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Admin / Staff</th>
                <th className="py-2.5 px-3 font-semibold">Department / Title</th>
                <th className="py-2.5 px-3 font-semibold">Level</th>
                {isSuperAdmin && <th className="py-2.5 px-4 font-semibold text-right">Super Admin Controls</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows
                .filter((r) => r.profile.role === 'admin' || admins.some((a) => a.uid === r.profile.uid))
                .map((r) => {
                  const isPrimary = r.profile.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
                  const isRowSa = isPrimary || superAdmins.some((s) => s.uid === r.profile.uid);
                  const seatFull = effectiveSuperAdminCount >= MAX_SUPER_ADMINS;
                  return (
                    <tr key={r.profile.uid} className="hover:bg-[#1E232B]/50">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#F3F6FA]">{r.profile.fullName}</p>
                        <p className="text-[11px] text-[#7A8597]">{r.profile.email}</p>
                      </td>
                      <td className="py-3 px-3 text-[#A3ADBC]">
                        {r.profile.departmentTitle || 'Admin / Trainer'}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`font-mono text-[11px] uppercase font-semibold inline-flex items-center gap-1 ${isRowSa ? 'text-[#34D399]' : 'text-[#38BDF8]'}`}>
                          <Shield className="w-3 h-3" />
                          {isPrimary ? 'Super Admin #1' : isRowSa ? 'Super Admin #2' : 'Admin (incl. Trainer)'}
                        </span>
                      </td>
                      {isSuperAdmin && (
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {isPrimary ? (
                            <span className="text-[11px] text-[#7A8597]">Protected Seat #1</span>
                          ) : (
                            <>
                              {isRowSa ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleToggleSuperAdmin(r, false)}
                                  className="btn-tactile px-2.5 py-1.5 text-[11px] text-[#FBBF24] bg-[#0F1114] border border-[#FBBF24]/30 rounded-lg cursor-pointer"
                                >
                                  Release Seat #2
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy || seatFull}
                                  onClick={() => handleToggleSuperAdmin(r, true)}
                                  className="btn-tactile px-2.5 py-1.5 text-[11px] font-semibold text-[#08111A] bg-[#34D399] rounded-lg cursor-pointer disabled:opacity-40"
                                >
                                  {seatFull ? '2/2 Seats Full' : 'Make Super Admin #2'}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRevokeAdmin(r)}
                                className="btn-tactile px-2.5 py-1.5 text-[11px] text-[#FB7185] bg-[#0F1114] border border-[#FB7185]/30 rounded-lg cursor-pointer"
                              >
                                Move to Student
                              </button>
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {isSuperAdmin && (
          <div className="bg-[#16191F] border border-[#FB7185]/35 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[#F3F6FA] inline-flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-[#FB7185]" />
                Clean Slate Data Reset (Super Admin Only)
              </h3>
              <p className="text-xs text-[#A3ADBC] leading-relaxed max-w-2xl">
                Permanently deletes all previous non-Super-Admin user profiles, Admin entries, case submissions, workspace progress, reviews, and reminders so you can relaunch cleanly. Your Primary Super Admin account (<strong className="text-[#F3F6FA]">{PRIMARY_ADMIN_EMAIL}</strong>) and the immutable Audit Log remain protected.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleOpenCleanSlateModal}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#FECDD3] bg-[#FB7185]/12 border border-[#FB7185]/40 rounded-lg hover:bg-[#FB7185]/20 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Review &amp; Clear Previous Data
            </button>
          </div>
        )}
        </div>
      ) : (
        <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-x-auto overscroll-x-contain">
          <div className="p-4 border-b border-white/[0.08]">
            <h2 className="text-sm font-semibold text-[#F3F6FA]">Immutable Audit Log (Super Admin Only)</h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                <th className="py-2.5 px-3 font-semibold">Actor</th>
                <th className="py-2.5 px-3 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#7A8597]">No audit events logged yet.</td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#7A8597] whitespace-nowrap tabular-nums">
                      {log.createdAtIso ? log.createdAtIso.replace('T', ' ').slice(0, 16) : '—'}
                    </td>
                    <td className="py-3 px-3 text-[#F3F6FA]">{log.actorName}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#38BDF8] whitespace-nowrap">{log.action}</td>
                    <td className="py-3 px-4 text-[#A3ADBC]">
                      {log.targetName && <span className="text-[#F3F6FA] font-medium mr-1.5">[{log.targetName}]</span>}
                      {log.detail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 3-Day Inactivity Popup */}
      {alertPopupOpen && inactiveRows.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-[#16191F] border border-[#FB7185]/40 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-5 bg-[#FB7185]/10 border-b border-[#FB7185]/25 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-[#FB7185] shrink-0" />
                <div>
                  <h3 className="text-base font-semibold text-[#F3F6FA]">
                    Inactivity Alert: {inactiveRows.length} Student{inactiveRows.length > 1 ? 's' : ''} Idle ≥ {INACTIVITY_THRESHOLD_DAYS} Days
                  </h3>
                  <p className="text-xs text-[#CBD5E1]">Send a reminder directly to their inbox or inspect their stuck point.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setAlertPopupOpen(false); setAlertDismissed(true); }}
                className="p-1 text-[#A3ADBC] hover:text-[#F3F6FA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06] px-5">
              {inactiveRows.map((r) => (
                <div key={r.profile.uid} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#F3F6FA]">
                      {r.profile.fullName}{' '}
                      <span className="font-mono text-xs text-[#FB7185] ml-1.5 tabular-nums">{r.daysInactive}d idle</span>
                    </p>
                    <p className="text-xs text-[#A3ADBC]">{r.profile.cohort} · {r.stuckLabel}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUid(r.profile.uid);
                        setTab('students');
                        setAlertPopupOpen(false);
                        setAlertDismissed(true);
                      }}
                      className="btn-tactile px-3 py-1.5 text-xs text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleQuickReminder(r, REMINDER_PRESETS.inactivity[0])}
                      className="btn-tactile inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg cursor-pointer"
                    >
                      <Send className="w-3 h-3" /> Send Reminder
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-white/[0.08] flex justify-end">
              <button
                type="button"
                onClick={() => { setAlertPopupOpen(false); setAlertDismissed(true); }}
                className="btn-tactile px-4 py-2 text-xs text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                Snooze for This Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset / Category Switch Modal */}
      {confirmAction && active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#16191F] border border-[#2A303B] rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#F3F6FA]">
              {confirmAction === 'reset_exam'
                ? 'Reset Final Exam Attempt?'
                : confirmAction === 'reset_quiz'
                ? 'Reset Timed Quiz Attempt?'
                : 'Switch Account to Admin Category?'}
            </h3>
            <p className="text-xs text-[#A3ADBC]">
              {confirmAction === 'promote_admin' ? (
                <>
                  Moves <strong className="text-[#F3F6FA]">{active.profile.fullName}</strong> ({active.profile.email}) from the <strong className="text-[#F3F6FA]">Student</strong> category to the <strong className="text-[#38BDF8]">Admin</strong> category. This grants access to Approvals and Student Monitoring and is logged in the Audit Log.
                </>
              ) : (
                <>
                  Unlocks a fresh attempt for <strong className="text-[#F3F6FA]">{active.profile.fullName}</strong> and records it in the Audit Log.
                </>
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="btn-tactile px-3.5 py-2 text-xs text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmReset}
                className={`btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] rounded-lg cursor-pointer ${
                  confirmAction === 'promote_admin' ? 'bg-[#38BDF8]' : 'bg-[#FB7185]'
                }`}
              >
                {confirmAction === 'promote_admin' ? 'Confirm Switch to Admin' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Clean Slate Reset Modal */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg bg-[#16191F] border border-[#FB7185]/45 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#F3F6FA] inline-flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#FB7185]" />
                  Confirm Clean Slate Data Reset
                </h3>
                <p className="text-xs text-[#A3ADBC] mt-1">
                  This clears Firestore records for everyone except <strong className="text-[#34D399]">{PRIMARY_ADMIN_EMAIL}</strong>.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetModalOpen(false)}
                className="text-[#A3ADBC] hover:text-[#F3F6FA] p-1 cursor-pointer"
                aria-label="Close reset dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetPreviewLoading || !resetPreview ? (
              <div className="py-6 text-center text-xs text-[#94A3B8]">
                Scanning Firestore records to prepare exact deletion preview...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs bg-[#0F1114] border border-[#2A303B] rounded-xl p-4">
                  <div>
                    <p className="text-[#7A8597]">User Profiles</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.users}</p>
                  </div>
                  <div>
                    <p className="text-[#7A8597]">Case Docs</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.caseWorkDocs}</p>
                  </div>
                  <div>
                    <p className="text-[#7A8597]">Workspace Docs</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.workspaceDocs}</p>
                  </div>
                  <div>
                    <p className="text-[#7A8597]">Admin Entries</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.admins + resetPreview.superAdmins}</p>
                  </div>
                  <div>
                    <p className="text-[#7A8597]">Trainer Reviews</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.trainerReviews}</p>
                  </div>
                  <div>
                    <p className="text-[#7A8597]">Reminders</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.reminders}</p>
                  </div>
                  <div>
                    <p className="text-[#7A8597]">Access Passes</p>
                    <p className="font-mono text-lg font-semibold text-[#F3F6FA] tabular-nums">{resetPreview.studentInvites}</p>
                  </div>
                </div>

                <p className="text-[11px] text-[#CBD5E1] leading-relaxed bg-[#0F1114] border border-[#2A303B] rounded-lg px-3.5 py-2.5">
                  Note: This clears all app database records. To also remove old test logins from Firebase Authentication itself, delete them directly in the Firebase Console under <strong>Authentication → Users</strong>.
                </p>

                <div>
                  <label htmlFor="clean-slate-confirm" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Type <strong className="text-[#FB7185] font-mono">RESET</strong> to confirm permanent deletion
                  </label>
                  <input
                    id="clean-slate-confirm"
                    type="text"
                    value={resetConfirmText}
                    onChange={(e) => setResetConfirmText(e.target.value)}
                    placeholder="RESET"
                    className="w-full px-3.5 py-2 text-sm font-mono bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] focus:border-[#FB7185] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetModalOpen(false)}
                className="btn-tactile px-3.5 py-2 text-xs text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  resetPreviewLoading ||
                  !resetPreview ||
                  resetConfirmText.trim().toUpperCase() !== 'RESET'
                }
                onClick={handleExecuteCleanSlate}
                className="btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#FB7185] rounded-lg cursor-pointer disabled:opacity-40"
              >
                {busy ? 'Clearing data...' : 'Permanently Clear Data'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Convert Lead -> Student Confirmation Modal */}
      {convertTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-[#16191F] border border-[#34D399]/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#F3F6FA] inline-flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#34D399]" />
                  Convert Lead to Enrolled Student?
                </h3>
                <p className="text-xs text-[#A3ADBC] mt-1">
                  Unlocks all 33 cases, Projects 1–2, and the 360-Q Final Exam immediately for{' '}
                  <strong className="text-[#F3F6FA]">{convertTarget.profile.fullName}</strong>.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConvertTarget(null)}
                className="text-[#A3ADBC] hover:text-[#F3F6FA] p-1 cursor-pointer"
                aria-label="Close convert dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#0F1114] border border-[#2A303B] rounded-xl p-3.5 text-xs space-y-1 text-[#CBD5E1]">
              <p><strong className="text-[#F3F6FA]">Email:</strong> {convertTarget.profile.email}</p>
              <p><strong className="text-[#F3F6FA]">Mobile:</strong> {convertTarget.profile.mobileNumber || 'Not provided'}</p>
              <p>
                <strong className="text-[#F3F6FA]">Demo Work Saved:</strong>{' '}
                {convertTarget.demoCompletedCount}/{DEMO_CASE_IDS.length} cases graded
                {convertTarget.demoAvgScore !== null ? ` (avg ${convertTarget.demoAvgScore}%)` : ''} — carries straight into Week 1.
              </p>
            </div>
            <div>
              <label htmlFor="convert-cohort-input" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Assign Batch / Cohort
              </label>
              <input
                id="convert-cohort-input"
                type="text"
                maxLength={60}
                value={convertCohort}
                onChange={(e) => setConvertCohort(e.target.value)}
                placeholder="Hyderabad Cohort 2026"
                className="w-full px-3.5 py-2 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] focus:border-[#34D399] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConvertTarget(null)}
                className="btn-tactile px-3.5 py-2 text-xs text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmConvertLead}
                className="btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Converting...' : 'Confirm & Unlock Full Access'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Follow-Up Message to Lead Modal */}
      {leadNoteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-[#16191F] border border-[#38BDF8]/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#F3F6FA]">Message {leadNoteTarget.profile.fullName}</h3>
                <p className="text-xs text-[#A3ADBC] mt-0.5">
                  Appears inside their Free Demo dashboard inbox ({leadNoteTarget.profile.email}).
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setLeadNoteTarget(null)}
                className="text-[#A3ADBC] hover:text-[#F3F6FA] p-1 cursor-pointer"
                aria-label="Close message dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={4}
              value={leadReminderMsg}
              onChange={(e) => setLeadReminderMsg(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] focus:border-[#38BDF8] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setLeadNoteTarget(null)}
                className="btn-tactile px-3.5 py-2 text-xs text-[#CBD5E1] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !leadReminderMsg.trim()}
                onClick={handleSendLeadReminder}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {busy ? 'Sending...' : 'Send to Lead Inbox'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
