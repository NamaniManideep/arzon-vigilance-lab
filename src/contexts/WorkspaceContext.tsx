import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { SYNTHETIC_CASES } from '../data/cases';
import {
  INITIAL_OPS_CAPAS,
  INITIAL_OPS_QC_ERRORS,
  INITIAL_OPS_QUERIES,
  INITIAL_OPS_QUEUE,
  INITIAL_OPS_RECONCILIATION,
  LITERATURE_ABSTRACTS,
} from '../data/literatureAndQuiz';
import { QUIZ_QUESTION_BANK } from '../data/quizBank';
import {
  db,
  formatActionError,
  functions,
  handleFirestoreError,
  isCallableUnavailableError,
  OperationType,
} from '../lib/firebase';
import {
  computeLiteraturePoints,
  computeOpsPoints,
  computeWeekUnlockStatus,
  createBlankIcsrPayload,
  gradeIcsrSubmission,
  MIN_PASS_ACCURACY_TO_UNLOCK,
  REQUIRED_CASES_PER_WEEK,
  resolvePreservedCaseScore,
  safeSerializeJson,
  type WeekUnlockProgress,
} from '../lib/pvEngine';
import { buildShuffledExam, EXAM_QUESTION_COUNT } from '../lib/quizEngine';
import {
  DEMO_CASE_IDS,
  type AssessmentWorkspaceState,
  type CaseWorkRecord,
  type IcsrPayload,
  type LiteratureWorkspaceState,
  type OpsQualityWorkspaceState,
  type ReminderRecord,
  type TrainerReviewRecord,
} from '../types/pv';
import { useAuth } from './AuthContext';

const DEFAULT_LIT_STATE: LiteratureWorkspaceState = {
  searchLogs: [
    {
      id: 'LOG-1',
      database: 'PubMed (Simulated)',
      dateRun: '2026-12-10',
      booleanQuery: '("adverse drug reaction" OR "case report" OR "toxicity") AND ("2026"[dp])',
      hitsCount: 12,
      notes: 'Baseline monthly literature surveillance sweep across India & global journals.',
    },
  ],
  screenings: {},
  findingsSummary: '',
};

const DEFAULT_OPS_STATE: OpsQualityWorkspaceState = {
  queue: INITIAL_OPS_QUEUE,
  queries: INITIAL_OPS_QUERIES,
  reconciliation: INITIAL_OPS_RECONCILIATION,
  qcErrors: INITIAL_OPS_QC_ERRORS,
  capas: INITIAL_OPS_CAPAS,
  handoverNotes: '',
};

const DEFAULT_ASSESSMENT_STATE: AssessmentWorkspaceState = {
  quizAnswers: {},
  quizSubmitted: false,
  quizScore: 0,
  signalLabCompleted: false,
  signalNotes: '',
  vivaSelfChecks: {},
};

interface WorkspaceContextValue {
  loading: boolean;
  loadError: string;
  retryLoad: () => void;
  caseWorks: Record<string, CaseWorkRecord>;
  literature: LiteratureWorkspaceState;
  ops: OpsQualityWorkspaceState;
  assessment: AssessmentWorkspaceState;
  trainerReview: TrainerReviewRecord | null;
  reminders: ReminderRecord[];
  unreadReminderCount: number;
  markReminderRead: (reminderId: string) => Promise<void>;
  saveStatus: string;
  saveCaseWork: (caseId: string, payload: IcsrPayload, submitForGrade?: boolean) => Promise<CaseWorkRecord>;
  saveLiterature: (next: LiteratureWorkspaceState) => Promise<void>;
  saveOps: (next: OpsQualityWorkspaceState) => Promise<void>;
  saveAssessment: (next: AssessmentWorkspaceState) => Promise<void>;
  submitTimedQuizAttempt: (
    attemptSeed: string,
    answers: Record<string, number>,
    timeSpentSec: number
  ) => Promise<{ quizScore: number; quizBestScore: number; correctCount: number; totalQuestions: number; quizAttempts: number }>;
  promoteLitToCase: (
    abstractId: string,
    title: string,
    abstractText: string,
    drug?: string,
    event?: string,
    targetCaseId?: string,
    draftOverride?: LiteratureWorkspaceState
  ) => Promise<LiteratureWorkspaceState | undefined>;
  unlockedWeek: number;
  weekProgress: Record<number, WeekUnlockProgress>;
  requiredCasesPerWeek: number;
  minPassAccuracy: number;
  trainerUnlockAll: boolean;
  setTrainerUnlockAll: (val: boolean) => void;
  isWeekUnlocked: (weekNumber: number) => boolean;
  isCaseUnlocked: (caseId: string) => boolean;
  isDemoCase: (caseId: string) => boolean;
  demoCompletedCount: number;
  demoTotalCount: number;
  demoAvgScore: number | null;
  isDemoComplete: boolean;
  screenedLitCount: number;
  totalLitCount: number;
  isProject2Unlocked: boolean;
  isProject3Unlocked: boolean;
  project2LockReason: string;
  project3LockReason: string;
  getNextUnlockedCaseId: (afterCaseId?: string) => string;
  computeWeightedProgress: () => {
    knowledge: number;
    icsr: number;
    literature: number;
    ops: number;
    viva: number;
    total: number;
    finalExamAccuracy: number;
    finalExamCritErrors: number;
    finalExamSubmitted: boolean;
  };
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, profile, isTrainer, isLead, isApproved, touchActivity } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [failedDocs, setFailedDocs] = useState<{
    caseWork?: boolean;
    literature?: boolean;
    ops?: boolean;
    assessment?: boolean;
  }>({});
  const [reloadNonce, setReloadNonce] = useState(0);
  const [caseWorks, setCaseWorks] = useState<Record<string, CaseWorkRecord>>({});
  const [literature, setLiterature] = useState<LiteratureWorkspaceState>(DEFAULT_LIT_STATE);
  const [ops, setOps] = useState<OpsQualityWorkspaceState>(DEFAULT_OPS_STATE);
  const [assessment, setAssessment] = useState<AssessmentWorkspaceState>(DEFAULT_ASSESSMENT_STATE);
  const [trainerReview, setTrainerReview] = useState<TrainerReviewRecord | null>(null);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [saveStatus, setSaveStatus] = useState('');
  const [trainerUnlockAll, setTrainerUnlockAll] = useState(true);

  const retryLoad = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  const uid = firebaseUser?.uid;
  const onboardingComplete = profile?.onboardingComplete;

  useEffect(() => {
    if (!authReady || !uid || !onboardingComplete || !isApproved) {
      setCaseWorks({});
      setLiterature(DEFAULT_LIT_STATE);
      setOps(DEFAULT_OPS_STATE);
      setAssessment(DEFAULT_ASSESSMENT_STATE);
      setTrainerReview(null);
      setReminders([]);
      setSaveStatus('');
      setLoadError('');
      setFailedDocs({});
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function hydrate() {
      setLoading(true);
      setLoadError('');
      const nextFailed: {
        caseWork?: boolean;
        literature?: boolean;
        ops?: boolean;
        assessment?: boolean;
      } = {};
      const nextCases: Record<string, CaseWorkRecord> = {};
      try {
        // 1. Load ICSR caseWork subcollection (bounded)
        const cwPath = `users/${uid}/caseWork`;
        try {
          const cwSnap = await getDocs(query(collection(db, cwPath), limit(60)));
          cwSnap.forEach((d) => {
            const data = d.data();
            try {
              const parsed = JSON.parse(String(data.payloadJson || '{}'));
              nextCases[d.id] = {
                caseId: d.id,
                ownerId: String(data.ownerId || uid),
                status: data.status || 'draft',
                isFinalExam: Boolean(data.isFinalExam),
                accuracyScore: Number(data.accuracyScore || 0),
                criticalErrorCount: Number(data.criticalErrorCount || 0),
                payload: parsed.payload || parsed,
                grade: parsed.grade,
                updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || undefined,
              };
            } catch {
              // ignore corrupt JSON
            }
          });
        } catch (err) {
          console.error('Failed to load caseWork:', err);
          nextFailed.caseWork = true;
        }

        // 2. Load workspace docs + trainer review + direct reminders (bounded)
        const wsPath = `users/${uid}/workspace`;
        const [litRes, opsRes, asmRes, revSnap, remSnap] = await Promise.all([
          getDoc(doc(db, wsPath, 'literature'))
            .then((snap) => ({ ok: true as const, snap }))
            .catch((err) => {
              console.error('Failed to load literature workspace:', err);
              return { ok: false as const, snap: null };
            }),
          getDoc(doc(db, wsPath, 'ops'))
            .then((snap) => ({ ok: true as const, snap }))
            .catch((err) => {
              console.error('Failed to load ops workspace:', err);
              return { ok: false as const, snap: null };
            }),
          getDoc(doc(db, wsPath, 'assessment'))
            .then((snap) => ({ ok: true as const, snap }))
            .catch((err) => {
              console.error('Failed to load assessment workspace:', err);
              return { ok: false as const, snap: null };
            }),
          getDoc(doc(db, 'trainerReviews', uid!)).catch(() => null),
          getDocs(
            query(
              collection(db, 'reminders'),
              where('studentUid', '==', uid!),
              limit(25)
            )
          ).catch(() => null),
        ]);

        if (!litRes.ok) nextFailed.literature = true;
        if (!opsRes.ok) nextFailed.ops = true;
        if (!asmRes.ok) nextFailed.assessment = true;

        if (!cancelled) {
          setFailedDocs(nextFailed);
          const failedLabels = [
            nextFailed.caseWork ? 'Cases' : null,
            nextFailed.literature ? 'Literature Desk' : null,
            nextFailed.ops ? 'Ops & Quality' : null,
            nextFailed.assessment ? 'Exam & Assessment' : null,
          ].filter(Boolean);
          if (failedLabels.length > 0) {
            setLoadError(
              `Could not load your saved data for: ${failedLabels.join(', ')}. Saving is paused for those sections to protect your existing progress.`
            );
          }

          if (!nextFailed.caseWork) setCaseWorks(nextCases);
          if (litRes.ok) {
            if (litRes.snap.exists()) {
              try {
                setLiterature(JSON.parse(String(litRes.snap.data().payloadJson)));
              } catch {
                setLiterature(DEFAULT_LIT_STATE);
              }
            } else {
              setLiterature(DEFAULT_LIT_STATE);
            }
          }
          if (opsRes.ok) {
            if (opsRes.snap.exists()) {
              try {
                setOps(JSON.parse(String(opsRes.snap.data().payloadJson)));
              } catch {
                setOps(DEFAULT_OPS_STATE);
              }
            } else {
              setOps(DEFAULT_OPS_STATE);
            }
          }
          if (asmRes.ok) {
            if (asmRes.snap.exists()) {
              try {
                setAssessment(JSON.parse(String(asmRes.snap.data().payloadJson)));
              } catch {
                setAssessment(DEFAULT_ASSESSMENT_STATE);
              }
            } else {
              setAssessment(DEFAULT_ASSESSMENT_STATE);
            }
          }
          if (revSnap?.exists()) {
            const r = revSnap.data();
            setTrainerReview({
              studentUid: String(r.studentUid),
              trainerUid: String(r.trainerUid),
              vivaScore: Number(r.vivaScore || 0),
              notes: String(r.notes || ''),
              completionStatus: r.completionStatus || 'in_progress',
              updatedAt: r.updatedAt?.toDate?.()?.toISOString?.() || undefined,
            });
          } else {
            setTrainerReview(null);
          }
          if (remSnap) {
            const loadedReminders: ReminderRecord[] = [];
            remSnap.forEach((docSnap) => {
              const r = docSnap.data();
              loadedReminders.push({
                id: docSnap.id,
                studentUid: String(r.studentUid || uid),
                senderUid: String(r.senderUid || ''),
                senderName: String(r.senderName || 'Arzon Team'),
                senderRole: r.senderRole === 'admin' ? 'admin' : 'trainer',
                category: (r.category as ReminderRecord['category']) || 'general',
                message: String(r.message || ''),
                status: r.status === 'read' ? 'read' : 'unread',
                createdAtIso: r.createdAt?.toDate?.()?.toISOString?.() || undefined,
                readAtIso: r.readAt?.toDate?.()?.toISOString?.() || undefined,
              });
            });
            loadedReminders.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
            setReminders(loadedReminders);
          } else {
            setReminders([]);
          }
        }
      } catch (err) {
        console.error('Workspace hydrate error:', err);
        if (!cancelled) {
          setLoadError('Could not load your workspace from the server. Please retry before saving changes.');
          setFailedDocs({ caseWork: true, literature: true, ops: true, assessment: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, onboardingComplete, isApproved, reloadNonce]);

  const showSaved = useCallback((label: string) => {
    setSaveStatus(label);
    window.setTimeout(() => {
      setSaveStatus((prev) => (prev === label ? '' : prev));
    }, 2800);
  }, []);

  const markReminderRead = useCallback(async (reminderId: string) => {
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'reminders', reminderId), {
        status: 'read',
        readAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReminders((prev) =>
        prev.map((r) =>
          r.id === reminderId ? { ...r, status: 'read', readAtIso: new Date().toISOString() } : r
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reminders/${reminderId}`);
    }
  }, [uid]);

  const saveCaseWork = useCallback(
    async (caseId: string, payload: IcsrPayload, submitForGrade = false): Promise<CaseWorkRecord> => {
      if (!uid) throw new Error('Not authenticated');
      if (failedDocs.caseWork) {
        throw new Error('Your saved cases failed to load. Please retry loading before saving changes.');
      }
      const spec = SYNTHETIC_CASES.find((c) => c.id === caseId);
      if (!spec) {
        throw new Error(`Unknown case ID: ${caseId}`);
      }
      if (isLead && !(DEMO_CASE_IDS as readonly string[]).includes(caseId)) {
        throw new Error('This case is locked in Free Demo mode. Enroll to unlock all 33 cases.');
      }
      if (!isLead && !isTrainer) {
        const { weekProgress: wp } = computeWeekUnlockStatus(
          caseWorks,
          SYNTHETIC_CASES,
          false,
          profile?.unlockedWeekOverride
        );
        if (!wp[spec.weekNumber]?.unlocked) {
          throw new Error(`Week ${spec.weekNumber} is locked. Complete the previous week first.`);
        }
      }
      const isFinalExam = Boolean(spec.isFinalExam);
      const existing = caseWorks[caseId];
      if (isFinalExam && existing?.status === 'graded' && !isTrainer) {
        throw new Error(
          'Your Final Exam case is already graded and locked. Contact an administrator if a reset is required.'
        );
      }

      const path = `users/${uid}/caseWork/${caseId}`;
      let finalStatus: 'draft' | 'graded' = 'draft';
      let finalAccuracy = 0;
      let finalCriticalCount = 0;
      let storedGrade = existing?.grade;

      if (submitForGrade || existing?.status === 'graded') {
        try {
          const callable = httpsCallable<
            { caseId: string; payload: IcsrPayload; submitForGrading: boolean },
            {
              caseId: string;
              status: 'draft' | 'graded';
              accuracyScore: number;
              criticalErrorCount: number;
              grade: ReturnType<typeof gradeIcsrSubmission>;
            }
          >(functions, 'submitIcsrCase');
          const res = await callable({ caseId, payload, submitForGrading: submitForGrade });
          finalStatus = res.data.status;
          finalAccuracy = res.data.accuracyScore;
          finalCriticalCount = res.data.criticalErrorCount;
          storedGrade = res.data.grade;
        } catch (err) {
          if (isCallableUnavailableError(err)) {
            const evalGrade = gradeIcsrSubmission(spec, payload);
            const preserved = resolvePreservedCaseScore(
              existing
                ? {
                    status: existing.status,
                    accuracyScore: existing.accuracyScore,
                    criticalErrorCount: existing.criticalErrorCount,
                  }
                : undefined,
              evalGrade.accuracyScore,
              evalGrade.criticalErrors.length,
              submitForGrade
            );
            finalStatus = preserved.status === 'graded' ? 'graded' : 'draft';
            finalAccuracy = preserved.accuracyScore;
            finalCriticalCount = preserved.criticalErrorCount;
            storedGrade = evalGrade;
            const serialized = safeSerializeJson({ payload, grade: storedGrade }, 59500);
            try {
              const ref = doc(db, 'users', uid, 'caseWork', caseId);
              const snap = await getDoc(ref);
              if (snap.exists()) {
                await updateDoc(ref, {
                  status: finalStatus,
                  accuracyScore: finalAccuracy,
                  criticalErrorCount: finalCriticalCount,
                  payloadJson: serialized,
                  updatedAt: serverTimestamp(),
                });
              } else {
                await setDoc(ref, {
                  caseId,
                  ownerId: uid,
                  status: finalStatus,
                  isFinalExam,
                  accuracyScore: finalAccuracy,
                  criticalErrorCount: finalCriticalCount,
                  payloadJson: serialized,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (writeErr) {
              console.error('Admin direct caseWork save failed:', writeErr);
              throw new Error(formatActionError(writeErr, 'Could not save your graded case right now.'));
            }
          } else {
            console.error('submitIcsrCase failed:', err);
            throw new Error(formatActionError(err, 'Could not submit your case for grading. Please try again.'));
          }
        }
      } else {
        // Never leak the gold answer key into an ungraded draft
        storedGrade = existing?.grade;
        const serialized = safeSerializeJson(
          storedGrade ? { payload, grade: storedGrade } : { payload },
          59500
        );
        try {
          const ref = doc(db, 'users', uid, 'caseWork', caseId);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            await updateDoc(ref, {
              payloadJson: serialized,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              caseId,
              ownerId: uid,
              status: 'draft',
              isFinalExam,
              accuracyScore: 0,
              criticalErrorCount: 0,
              payloadJson: serialized,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Draft save failed:', path, err);
          throw new Error(formatActionError(err, 'Could not save your draft right now. Please try again.'));
        }
      }

      const record: CaseWorkRecord = {
        caseId,
        ownerId: uid,
        status: finalStatus,
        isFinalExam,
        accuracyScore: finalAccuracy,
        criticalErrorCount: finalCriticalCount,
        payload,
        grade: storedGrade,
        updatedAt: new Date().toISOString(),
      };
      setCaseWorks((prev) => ({ ...prev, [caseId]: record }));
      touchActivity();
      showSaved(
        submitForGrade
          ? storedGrade && finalAccuracy > storedGrade.accuracyScore
            ? `Attempt ${storedGrade.accuracyScore}% · Best ${finalAccuracy}% kept`
            : `Graded (${finalAccuracy}%)`
          : 'Draft saved'
      );
      return record;
    },
    [uid, failedDocs.caseWork, isLead, isTrainer, profile?.unlockedWeekOverride, caseWorks, showSaved, touchActivity]
  );

  const saveLiterature = useCallback(
    async (next: LiteratureWorkspaceState) => {
      if (!uid) return;
      if (isLead) {
        throw new Error('Project 1 (Literature Desk) is locked in Free Demo mode. Enroll to save screenings.');
      }
      if (failedDocs.literature) {
        throw new Error('Your Literature Desk data failed to load. Please retry loading before saving.');
      }
      const serialized = safeSerializeJson(next, 59500);
      const path = `users/${uid}/workspace/literature`;
      try {
        const callable = httpsCallable<{ docId: 'literature'; payload: LiteratureWorkspaceState }, unknown>(
          functions,
          'syncWorkspaceProgress'
        );
        await callable({ docId: 'literature', payload: next });
        setLiterature(next);
        touchActivity();
        showSaved('Literature saved');
      } catch (err) {
        if (isCallableUnavailableError(err)) {
          const screenedCount = Object.values(next.screenings || {}).filter(
            (s) => s?.decision && s.decision !== 'unscreened'
          ).length;
          const includedCount = Object.values(next.screenings || {}).filter(
            (s) => s?.decision === 'include'
          ).length;
          try {
            const ref = doc(db, 'users', uid, 'workspace', 'literature');
            const snap = await getDoc(ref);
            if (snap.exists()) {
              await updateDoc(ref, {
                screenedCount,
                includedCount,
                payloadJson: serialized,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(ref, {
                ownerId: uid,
                screenedCount,
                includedCount,
                payloadJson: serialized,
                updatedAt: serverTimestamp(),
              });
            }
            setLiterature(next);
            touchActivity();
            showSaved('Literature saved');
            return;
          } catch (writeErr) {
            console.error('Admin direct literature save failed:', path, writeErr);
            throw new Error(formatActionError(writeErr, 'Could not save your literature progress right now.'));
          }
        }
        console.error('syncWorkspaceProgress (literature) failed:', path, err);
        throw new Error(formatActionError(err, 'Could not save your literature progress. Please try again.'));
      }
    },
    [uid, isLead, isTrainer, failedDocs.literature, showSaved, touchActivity]
  );

  const saveOps = useCallback(
    async (next: OpsQualityWorkspaceState) => {
      if (!uid) return;
      if (isLead) {
        throw new Error('Project 2 (PV Ops & Quality Desk) is locked in Free Demo mode. Enroll to save updates.');
      }
      if (failedDocs.ops) {
        throw new Error('Your Operations Desk data failed to load. Please retry loading before saving.');
      }
      const serialized = safeSerializeJson(next, 59500);
      const path = `users/${uid}/workspace/ops`;
      try {
        const callable = httpsCallable<{ docId: 'ops'; payload: OpsQualityWorkspaceState }, unknown>(
          functions,
          'syncWorkspaceProgress'
        );
        await callable({ docId: 'ops', payload: next });
        setOps(next);
        touchActivity();
        showSaved('Operations desk saved');
      } catch (err) {
        if (isCallableUnavailableError(err)) {
          const qcCount = Array.isArray(next.qcErrors) ? next.qcErrors.length : 0;
          const capaCount = Array.isArray(next.capas) ? next.capas.length : 0;
          try {
            const ref = doc(db, 'users', uid, 'workspace', 'ops');
            const snap = await getDoc(ref);
            if (snap.exists()) {
              await updateDoc(ref, {
                qcCount,
                capaCount,
                payloadJson: serialized,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(ref, {
                ownerId: uid,
                qcCount,
                capaCount,
                payloadJson: serialized,
                updatedAt: serverTimestamp(),
              });
            }
            setOps(next);
            touchActivity();
            showSaved('Operations desk saved');
            return;
          } catch (writeErr) {
            console.error('Admin direct ops save failed:', path, writeErr);
            throw new Error(formatActionError(writeErr, 'Could not save your Operations Desk progress right now.'));
          }
        }
        console.error('syncWorkspaceProgress (ops) failed:', path, err);
        throw new Error(formatActionError(err, 'Could not save your Operations Desk progress. Please try again.'));
      }
    },
    [uid, isLead, isTrainer, failedDocs.ops, showSaved, touchActivity]
  );

  const saveAssessment = useCallback(
    async (next: AssessmentWorkspaceState) => {
      if (!uid) return;
      if (failedDocs.assessment) {
        throw new Error('Your Assessment data failed to load. Please retry loading before saving.');
      }
      const serialized = safeSerializeJson(next, 59500);
      const path = `users/${uid}/workspace/assessment`;
      try {
        const ref = doc(db, 'users', uid, 'workspace', 'assessment');
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            signalLabCompleted: Boolean(next.signalLabCompleted),
            payloadJson: serialized,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: uid,
            quizScore: 0,
            signalLabCompleted: Boolean(next.signalLabCompleted),
            payloadJson: serialized,
            updatedAt: serverTimestamp(),
          });
        }
        setAssessment(next);
        touchActivity();
        showSaved('Assessment saved');
      } catch (err) {
        console.error('saveAssessment failed:', path, err);
        throw new Error(formatActionError(err, 'Could not save your assessment progress. Please try again.'));
      }
    },
    [uid, failedDocs.assessment, showSaved, touchActivity]
  );

  const submitTimedQuizAttempt = useCallback(
    async (attemptSeed: string, answers: Record<string, number>, timeSpentSec: number) => {
      if (!uid) throw new Error('Not authenticated');
      if (isLead) {
        throw new Error('The Timed Exam is locked in Free Demo mode. Request Student approval to unlock it.');
      }
      if (failedDocs.assessment) {
        throw new Error('Your Assessment data failed to load. Please retry loading before saving.');
      }
      const path = `users/${uid}/workspace/assessment`;
      const callable = httpsCallable<
        { attemptSeed: string; answers: Record<string, number>; timeSpentSec: number },
        { quizScore: number; quizBestScore: number; correctCount: number; totalQuestions: number; quizAttempts: number }
      >(functions, 'submitTimedQuiz');
      try {
        const res = await callable({ attemptSeed, answers, timeSpentSec });
        const data = res.data;
        setAssessment((prev) => ({
          ...prev,
          quizAnswers: answers,
          quizSubmitted: true,
          quizScore: data.quizBestScore,
          quizBestScore: data.quizBestScore,
          quizAttempts: data.quizAttempts,
          quizAttemptSeed: attemptSeed,
          quizTimeSpentSec: timeSpentSec,
          quizCorrectCount: data.correctCount,
          quizTotalQuestions: data.totalQuestions,
        }));
        touchActivity();
        showSaved(`Quiz graded (${data.quizScore}%)`);
        return data;
      } catch (err) {
        if (isCallableUnavailableError(err)) {
          if (assessment.quizAttemptSeed === attemptSeed && assessment.quizSubmitted) {
            throw new Error('This quiz attempt has already been submitted.');
          }
          const questions = buildShuffledExam(QUIZ_QUESTION_BANK, attemptSeed, EXAM_QUESTION_COUNT);
          let correctCount = 0;
          for (const q of questions) {
            if (answers[q.id] === q.correctIndex) correctCount += 1;
          }
          const totalQuestions = questions.length || EXAM_QUESTION_COUNT;
          const quizScore = Math.round((correctCount / totalQuestions) * 100);
          const prevBest = Number(assessment.quizBestScore ?? assessment.quizScore ?? 0);
          const quizBestScore = Math.max(quizScore, prevBest);
          const quizAttempts = Number(assessment.quizAttempts || 0) + 1;
          const nextAsm: AssessmentWorkspaceState = {
            ...assessment,
            quizAnswers: answers,
            quizSubmitted: true,
            quizScore: quizBestScore,
            quizBestScore,
            quizAttempts,
            quizAttemptSeed: attemptSeed,
            quizTimeSpentSec: Math.max(1, Math.min(3600, Math.round(Number(timeSpentSec || 1)))),
            quizCorrectCount: correctCount,
            quizTotalQuestions: totalQuestions,
          };
          const serialized = safeSerializeJson(nextAsm, 59500);
          try {
            const ref = doc(db, 'users', uid, 'workspace', 'assessment');
            const snap = await getDoc(ref);
            if (snap.exists()) {
              await updateDoc(ref, {
                quizScore: quizBestScore,
                signalLabCompleted: Boolean(nextAsm.signalLabCompleted),
                payloadJson: serialized,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(ref, {
                ownerId: uid,
                quizScore: quizBestScore,
                signalLabCompleted: Boolean(nextAsm.signalLabCompleted),
                payloadJson: serialized,
                updatedAt: serverTimestamp(),
              });
            }
            setAssessment(nextAsm);
            touchActivity();
            showSaved(`Quiz graded (${quizScore}%)`);
            return { quizScore, quizBestScore, correctCount, totalQuestions, quizAttempts };
          } catch (writeErr) {
            console.error('Admin direct quiz save failed:', path, writeErr);
            throw new Error(formatActionError(writeErr, 'Could not save your exam result right now.'));
          }
        }
        console.error('submitTimedQuiz failed:', path, err);
        throw new Error(formatActionError(err, 'Could not submit your exam attempt. Please try again.'));
      }
    },
    [uid, isLead, assessment, failedDocs.assessment, showSaved, touchActivity]
  );

  const promoteLitToCase = useCallback(
    async (
      abstractId: string,
      title: string,
      abstractText: string,
      drug?: string,
      event?: string,
      targetCaseId?: string,
      draftOverride?: LiteratureWorkspaceState
    ): Promise<LiteratureWorkspaceState | undefined> => {
      if (isLead) return undefined;
      const baseLit = draftOverride ?? literature;
      const targetSpec = targetCaseId
        ? SYNTHETIC_CASES.find((c) => c.id === targetCaseId)
        : undefined;
      const { weekProgress: currentWp } = computeWeekUnlockStatus(
        caseWorks,
        SYNTHETIC_CASES,
        Boolean(isTrainer && trainerUnlockAll),
        profile?.unlockedWeekOverride
      );
      const targetUnlocked = Boolean(
        targetSpec && (isTrainer && trainerUnlockAll ? true : currentWp[targetSpec.weekNumber]?.unlocked)
      );
      const shouldAppendToCase = Boolean(
        targetSpec &&
          targetUnlocked &&
          (!targetSpec.isFinalExam || caseWorks[targetSpec.id]?.status !== 'graded' || isTrainer)
      );
      if (targetSpec && shouldAppendToCase) {
        const existingPayload = caseWorks[targetSpec.id]?.payload || createBlankIcsrPayload(targetSpec);
        const marker = `Promoted from Literature ${abstractId}:`;
        if (!existingPayload.validityNote.includes(marker)) {
          const updated = {
            ...existingPayload,
            validityNote: `${existingPayload.validityNote ? existingPayload.validityNote + '\n' : ''}${marker} ${title} (${drug || 'suspect drug'} / ${event || 'event'}). Abstract excerpt: ${abstractText.slice(0, 140)}...`,
          };
          await saveCaseWork(targetSpec.id, updated, false);
        }
      }
      const existingEntry = baseLit.screenings[abstractId] || {
        abstractId,
        decision: 'include' as const,
        rationale: '',
        duplicateCheckDone: false,
        duplicateMatchId: '',
        extractionSummary: '',
        escalationNote: '',
      };
      const nextLit: LiteratureWorkspaceState = {
        ...baseLit,
        screenings: {
          ...baseLit.screenings,
          [abstractId]: {
            ...existingEntry,
            decision: existingEntry.decision === 'escalate' ? 'escalate' : 'include',
            ...(targetSpec ? { promotedCaseId: targetSpec.id } : {}),
          },
        },
      };
      await saveLiterature(nextLit);
      return nextLit;
    },
    [
      isLead,
      isTrainer,
      trainerUnlockAll,
      profile?.unlockedWeekOverride,
      caseWorks,
      literature,
      saveCaseWork,
      saveLiterature,
    ]
  );

  const computeWeightedProgress = useCallback(() => {
    // 1. Knowledge & Regulatory Fundamentals (15%)
    const knowledge = assessment.quizSubmitted
      ? Math.round((assessment.quizScore / 100) * 15)
      : 0;

    // 2. ICSR Case Processing Practical (35%)
    const gradedPractice = Object.values(caseWorks).filter(
      (cw) => !cw.isFinalExam && cw.status === 'graded'
    );
    const avgPractice =
      gradedPractice.length > 0
        ? gradedPractice.reduce((acc, c) => acc + c.accuracyScore, 0) / gradedPractice.length
        : 0;
    const coverageBonus = Math.min(1, gradedPractice.length / 3);
    const finalExam = caseWorks['PV-FINAL-EXAM'];
    const icsrRaw = finalExam?.status === 'graded'
      ? avgPractice * 0.5 + finalExam.accuracyScore * 0.5
      : avgPractice * coverageBonus;
    const icsr = Math.min(35, Math.round((icsrRaw / 100) * 35));

    // 3. Literature Surveillance (15%)
    const literaturePts = computeLiteraturePoints(literature.screenings, LITERATURE_ABSTRACTS);

    // 4. PV Operations & Quality Desk (20%)
    const opsPts = computeOpsPoints(ops);

    // 5. Technical Viva & Documentation (15%)
    const vivaSelfChecked = Object.values(assessment.vivaSelfChecks).filter(Boolean).length;
    const vivaPts = trainerReview
      ? Math.min(15, Math.round(trainerReview.vivaScore))
      : Math.min(12, Math.round((vivaSelfChecked / 8) * 10));

    return {
      knowledge,
      icsr,
      literature: literaturePts,
      ops: opsPts,
      viva: vivaPts,
      total: knowledge + icsr + literaturePts + opsPts + vivaPts,
      finalExamAccuracy: finalExam?.accuracyScore || 0,
      finalExamCritErrors: finalExam?.criticalErrorCount || 0,
      finalExamSubmitted: finalExam?.status === 'graded',
    };
  }, [assessment, caseWorks, literature, ops, trainerReview]);

  const { unlockedWeek: rawUnlockedWeek, weekProgress } = computeWeekUnlockStatus(
    caseWorks,
    SYNTHETIC_CASES,
    Boolean(isTrainer && trainerUnlockAll),
    profile?.unlockedWeekOverride
  );
  const unlockedWeek = isLead ? 1 : rawUnlockedWeek;
  const unreadReminderCount = reminders.filter((r) => r.status === 'unread').length;
  const totalLitCount = LITERATURE_ABSTRACTS.length;
  const screenedLitCount = LITERATURE_ABSTRACTS.filter(
    (a) => literature.screenings[a.id]?.decision && literature.screenings[a.id].decision !== 'unscreened'
  ).length;
  const adminBypass = Boolean(isTrainer && trainerUnlockAll);
  const week6Passed = Boolean(weekProgress[6]?.satisfied);
  const isProject2Unlocked = !isLead && (adminBypass || week6Passed);
  const isProject3Unlocked = !isLead && (adminBypass || (isProject2Unlocked && screenedLitCount >= totalLitCount));
  const project2LockReason = isLead
    ? 'Project 1 (12 Medical Articles) is locked in Free Demo mode. Enroll as a Student to unlock full access.'
    : 'Pass Week 6 in your 12-Week Task (ICSR Case Processing — 2 of 3 cases at 60%+ accuracy) to unlock Project 1.';
  const project3LockReason = isLead
    ? 'Project 2 (PV Ops & Quality Desk) is locked in Free Demo mode. Enroll as a Student to unlock full access.'
    : !isProject2Unlocked
    ? 'Complete Week 6 of the 12-Week Task and screen all 12 short medical articles in Project 1 to unlock Project 2.'
    : `Screen all ${totalLitCount} short medical articles in Project 1 (${screenedLitCount}/${totalLitCount} done) to unlock Project 2.`;

  const isDemoCase = useCallback(
    (caseId: string) => (DEMO_CASE_IDS as readonly string[]).includes(caseId),
    []
  );

  const demoGradedRecords = DEMO_CASE_IDS.map((id) => caseWorks[id]).filter(
    (rec): rec is CaseWorkRecord => Boolean(rec && rec.status === 'graded')
  );
  const demoCompletedCount = demoGradedRecords.length;
  const demoTotalCount = DEMO_CASE_IDS.length;
  const demoAvgScore =
    demoCompletedCount > 0
      ? Math.round(
          demoGradedRecords.reduce((acc, rec) => acc + rec.accuracyScore, 0) / demoCompletedCount
        )
      : null;
  const isDemoComplete = demoCompletedCount >= demoTotalCount;

  const isWeekUnlocked = useCallback(
    (weekNumber: number) => {
      if (isLead) return weekNumber === 1;
      return Boolean(weekProgress[weekNumber]?.unlocked ?? weekNumber <= unlockedWeek);
    },
    [isLead, weekProgress, unlockedWeek]
  );

  const isCaseUnlocked = useCallback(
    (caseId: string) => {
      if (isLead) return (DEMO_CASE_IDS as readonly string[]).includes(caseId);
      const spec = SYNTHETIC_CASES.find((c) => c.id === caseId);
      return spec ? isWeekUnlocked(spec.weekNumber) : false;
    },
    [isLead, isWeekUnlocked]
  );

  const getNextUnlockedCaseId = useCallback(
    (afterCaseId?: string) => {
      if (isLead) {
        const nextDemo = DEMO_CASE_IDS.find(
          (id) => id !== afterCaseId && caseWorks[id]?.status !== 'graded'
        );
        if (nextDemo) return nextDemo;
        const anyUnfinished = DEMO_CASE_IDS.find((id) => caseWorks[id]?.status !== 'graded');
        return anyUnfinished || DEMO_CASE_IDS[0];
      }
      const unlockedCases = SYNTHETIC_CASES.filter((c) => isWeekUnlocked(c.weekNumber));
      if (unlockedCases.length === 0) return SYNTHETIC_CASES[0].id;

      // Prioritize an un-passed case in the active (highest unlocked) week first
      const activeWeekNotPassed = unlockedCases.find(
        (c) =>
          c.weekNumber === unlockedWeek &&
          c.id !== afterCaseId &&
          !(
            caseWorks[c.id]?.status === 'graded' &&
            (caseWorks[c.id]?.accuracyScore ?? 0) >= MIN_PASS_ACCURACY_TO_UNLOCK
          )
      );
      if (activeWeekNotPassed) return activeWeekNotPassed.id;

      if (afterCaseId) {
        const idx = unlockedCases.findIndex((c) => c.id === afterCaseId);
        if (idx >= 0) {
          for (let i = idx + 1; i < unlockedCases.length; i++) {
            if (
              !(
                caseWorks[unlockedCases[i].id]?.status === 'graded' &&
                (caseWorks[unlockedCases[i].id]?.accuracyScore ?? 0) >= MIN_PASS_ACCURACY_TO_UNLOCK
              )
            ) {
              return unlockedCases[i].id;
            }
          }
          if (idx + 1 < unlockedCases.length) return unlockedCases[idx + 1].id;
        }
      }

      const nextUnpassed = unlockedCases.find(
        (c) =>
          !(
            caseWorks[c.id]?.status === 'graded' &&
            (caseWorks[c.id]?.accuracyScore ?? 0) >= MIN_PASS_ACCURACY_TO_UNLOCK
          )
      );
      return nextUnpassed ? nextUnpassed.id : unlockedCases[unlockedCases.length - 1].id;
    },
    [isLead, unlockedWeek, caseWorks, isWeekUnlocked]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        loading,
        loadError,
        retryLoad,
        caseWorks,
        literature,
        ops,
        assessment,
        trainerReview,
        reminders,
        unreadReminderCount,
        markReminderRead,
        saveStatus,
        saveCaseWork,
        saveLiterature,
        saveOps,
        saveAssessment,
        submitTimedQuizAttempt,
        promoteLitToCase,
        unlockedWeek,
        weekProgress,
        requiredCasesPerWeek: REQUIRED_CASES_PER_WEEK,
        minPassAccuracy: MIN_PASS_ACCURACY_TO_UNLOCK,
        trainerUnlockAll,
        setTrainerUnlockAll,
        isWeekUnlocked,
        isCaseUnlocked,
        isDemoCase,
        demoCompletedCount,
        demoTotalCount,
        demoAvgScore,
        isDemoComplete,
        screenedLitCount,
        totalLitCount,
        isProject2Unlocked,
        isProject3Unlocked,
        project2LockReason,
        project3LockReason,
        getNextUnlockedCaseId,
        computeWeightedProgress,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
