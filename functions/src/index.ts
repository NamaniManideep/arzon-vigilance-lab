import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import firebaseConfig from '../../firebase-applet-config.json';
import { SYNTHETIC_CASES } from '../../src/data/cases';
import { LITERATURE_ABSTRACTS } from '../../src/data/literatureAndQuiz';
import { QUIZ_QUESTION_BANK } from '../../src/data/quizBank';
import {
  computeLiteraturePoints,
  computeOpsPoints,
  computeWeekUnlockStatus,
  gradeIcsrSubmission,
  MIN_PASS_ACCURACY_TO_UNLOCK,
  resolvePreservedCaseScore,
  safeSerializeJson,
} from '../../src/lib/pvEngine';
import { buildShuffledExam, EXAM_QUESTION_COUNT } from '../../src/lib/quizEngine';
import {
  DEMO_CASE_IDS,
  type CaseWorkRecord,
  type IcsrPayload,
  type UserProgressSummary,
} from '../../src/types/pv';

initializeApp();
const db = getFirestore(firebaseConfig.firestoreDatabaseId);

async function requireVerifiedUser(auth: { uid: string; token: Record<string, unknown> } | undefined) {
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  if (auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'Email verification is required.');
  }
  const userSnap = await db.doc(`users/${auth.uid}`).get();
  if (!userSnap.exists) {
    throw new HttpsError('failed-precondition', 'User profile not found.');
  }
  const user = userSnap.data() || {};
  const role = String(user.role || 'student');
  const approvalStatus = String(user.approvalStatus || 'pending');
  const unlockedWeekOverride =
    typeof user.unlockedWeekOverride === 'number' ? user.unlockedWeekOverride : undefined;
  return { uid: auth.uid, role, approvalStatus, unlockedWeekOverride };
}

async function refreshUserProgressSummary(uid: string, unlockedWeekOverride?: number): Promise<void> {
  const [cwSnap, asmSnap, litSnap, opsSnap] = await Promise.all([
    db.collection(`users/${uid}/caseWork`).limit(60).get(),
    db.doc(`users/${uid}/workspace/assessment`).get(),
    db.doc(`users/${uid}/workspace/literature`).get(),
    db.doc(`users/${uid}/workspace/ops`).get(),
  ]);

  const cwMap: Record<string, CaseWorkRecord> = {};
  let gradedCount = 0;
  let passedCount = 0;
  let finalExamScore: number | null = null;
  let finalExamCrit: number | null = null;
  let demoCompletedCount = 0;
  let demoScoreSum = 0;

  cwSnap.forEach((c) => {
    const cd = c.data();
    const status = (cd.status || 'draft') as CaseWorkRecord['status'];
    const acc = Number(cd.accuracyScore || 0);
    const crit = Number(cd.criticalErrorCount || 0);
    cwMap[c.id] = {
      caseId: c.id,
      ownerId: uid,
      status,
      isFinalExam: Boolean(cd.isFinalExam),
      accuracyScore: acc,
      criticalErrorCount: crit,
      payload: {} as CaseWorkRecord['payload'],
    };
    if (c.id === 'PV-FINAL-EXAM' && status === 'graded') {
      finalExamScore = acc;
      finalExamCrit = crit;
    } else if (c.id !== 'PV-FINAL-EXAM' && status === 'graded') {
      gradedCount += 1;
      if (acc >= MIN_PASS_ACCURACY_TO_UNLOCK) passedCount += 1;
    }
    if ((DEMO_CASE_IDS as readonly string[]).includes(c.id) && status === 'graded') {
      demoCompletedCount += 1;
      demoScoreSum += acc;
    }
  });

  const demoAvgScore = demoCompletedCount > 0 ? Math.round(demoScoreSum / demoCompletedCount) : null;
  const { unlockedWeek, weekProgress } = computeWeekUnlockStatus(
    cwMap,
    SYNTHETIC_CASES,
    false,
    unlockedWeekOverride
  );
  const activeWeekInfo = weekProgress[unlockedWeek];

  const gradedPracticeList = Object.values(cwMap).filter(
    (cw) => !cw.isFinalExam && cw.status === 'graded'
  );
  const avgPractice =
    gradedPracticeList.length > 0
      ? gradedPracticeList.reduce((acc, c) => acc + c.accuracyScore, 0) / gradedPracticeList.length
      : 0;
  const coverageBonus = Math.min(1, gradedPracticeList.length / 3);
  const icsrRaw =
    finalExamScore !== null ? avgPractice * 0.5 + finalExamScore * 0.5 : avgPractice * coverageBonus;
  const icsrPts = Math.min(35, Math.round((icsrRaw / 100) * 35));

  const quizScore = asmSnap.exists ? Number(asmSnap.data()?.quizScore || 0) : null;
  let quizSubmitted = false;
  let vivaSelfChecked = 0;
  if (asmSnap.exists) {
    try {
      const parsedAsm = JSON.parse(String(asmSnap.data()?.payloadJson || '{}'));
      quizSubmitted = Boolean(parsedAsm.quizSubmitted);
      if (parsedAsm.vivaSelfChecks && typeof parsedAsm.vivaSelfChecks === 'object') {
        vivaSelfChecked = Object.values(parsedAsm.vivaSelfChecks).filter(Boolean).length;
      }
    } catch {
      quizSubmitted = false;
    }
  }

  const screenedCount = litSnap.exists ? Number(litSnap.data()?.screenedCount || 0) : 0;
  let litPts = Math.min(
    15,
    Math.round((screenedCount / Math.max(1, LITERATURE_ABSTRACTS.length)) * 0.4 * 15)
  );
  if (litSnap.exists) {
    try {
      const litPayload = JSON.parse(String(litSnap.data()?.payloadJson || '{}')) as {
        screenings?: Record<string, { abstractId?: string; decision?: string }>;
      };
      if (litPayload?.screenings) {
        litPts = computeLiteraturePoints(litPayload.screenings, LITERATURE_ABSTRACTS);
      }
    } catch {
      // keep fallback litPts
    }
  }

  const opsCapaCount = opsSnap.exists ? Number(opsSnap.data()?.capaCount || 0) : 0;
  const opsQcCount = opsSnap.exists ? Number(opsSnap.data()?.qcCount || 0) : 0;
  let opsPts = opsSnap.exists
    ? Math.min(20, Math.round((Math.min(1, opsCapaCount / 2) * 0.25 + (opsQcCount > 0 ? 0.25 : 0)) * 20))
    : 0;
  if (opsSnap.exists) {
    try {
      const opsPayload = JSON.parse(String(opsSnap.data()?.payloadJson || '{}')) as {
        reconciliation?: Array<{ reconciled?: boolean }>;
        qcErrors?: Array<{ status?: string }>;
        capas?: Array<unknown>;
        handoverNotes?: string;
      };
      if (opsPayload) {
        opsPts = computeOpsPoints(opsPayload);
      }
    } catch {
      // keep fallback opsPts
    }
  }

  const progressSummary: UserProgressSummary = {
    caseCount: cwSnap.size,
    gradedCount,
    passedCount,
    unlockedWeek,
    week6Satisfied: Boolean(weekProgress[6]?.satisfied),
    activeWeekGraded: activeWeekInfo?.graded ?? 0,
    activeWeekPassed: activeWeekInfo?.passed ?? 0,
    activeWeekRequired: activeWeekInfo?.required ?? 2,
    activeWeekSatisfied: Boolean(activeWeekInfo?.satisfied),
    icsrPts,
    finalExamScore,
    finalExamCrit,
    demoCompletedCount,
    demoAvgScore,
    quizScore,
    quizSubmitted,
    vivaSelfChecked,
    screenedCount,
    litPts,
    opsCapaCount,
    opsQcCount,
    opsPts,
    updatedAtIso: new Date().toISOString(),
  };

  await db.doc(`users/${uid}`).set({ progressSummary }, { merge: true });
}

export const submitIcsrCase = onCall(async (request) => {
  const { uid, role, approvalStatus, unlockedWeekOverride } = await requireVerifiedUser(request.auth);
  const { caseId, payload, submitForGrading } = (request.data || {}) as {
    caseId?: string;
    payload?: IcsrPayload;
    submitForGrading?: boolean;
  };

  if (typeof caseId !== 'string' || !caseId) {
    throw new HttpsError('invalid-argument', 'Valid caseId is required.');
  }
  const spec = SYNTHETIC_CASES.find((c) => c.id === caseId);
  if (!spec) {
    throw new HttpsError('not-found', `Unknown case ID: ${caseId}`);
  }
  if (!payload || typeof payload !== 'object') {
    throw new HttpsError('invalid-argument', 'Valid ICSR payload is required.');
  }

  const isLead = role === 'lead';
  const isApprovedStudent = role === 'student' && approvalStatus === 'approved';
  const isStaff = role === 'admin' || role === 'trainer';

  if (isLead && !(DEMO_CASE_IDS as readonly string[]).includes(caseId)) {
    throw new HttpsError('permission-denied', 'Free Demo Leads are restricted to demo cases.');
  }
  if (!isLead && !isApprovedStudent && !isStaff) {
    throw new HttpsError('permission-denied', 'Account must be approved before submitting cases.');
  }

  const ref = db.doc(`users/${uid}/caseWork/${caseId}`);
  const existingSnap = await ref.get();
  const existing = existingSnap.exists ? existingSnap.data() : undefined;

  if (spec.isFinalExam && existing?.status === 'graded' && !isStaff) {
    throw new HttpsError('failed-precondition', 'Graded Final Exam cannot be modified.');
  }

  const grade = gradeIcsrSubmission(spec, payload);
  const preserved = resolvePreservedCaseScore(
    existing
      ? {
          status: (existing.status as 'draft' | 'submitted' | 'graded') || 'draft',
          accuracyScore: Number(existing.accuracyScore || 0),
          criticalErrorCount: Number(existing.criticalErrorCount || 0),
        }
      : undefined,
    grade.accuracyScore,
    grade.criticalErrors.length,
    Boolean(submitForGrading)
  );

  const serializedPayload = safeSerializeJson({ payload, grade }, 59500);
  const writeData: Record<string, unknown> = {
    caseId,
    ownerId: uid,
    status: preserved.status,
    isFinalExam: Boolean(spec.isFinalExam),
    accuracyScore: preserved.accuracyScore,
    criticalErrorCount: preserved.criticalErrorCount,
    payloadJson: serializedPayload,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (!existingSnap.exists) {
    writeData.createdAt = FieldValue.serverTimestamp();
  }

  await ref.set(writeData, { merge: true });
  await refreshUserProgressSummary(uid, unlockedWeekOverride);
  return {
    caseId,
    status: preserved.status,
    accuracyScore: preserved.accuracyScore,
    criticalErrorCount: preserved.criticalErrorCount,
    grade,
  };
});

export const submitTimedQuiz = onCall(async (request) => {
  const { uid, role, approvalStatus, unlockedWeekOverride } = await requireVerifiedUser(request.auth);
  if (!(role === 'student' && approvalStatus === 'approved') && role !== 'admin' && role !== 'trainer') {
    throw new HttpsError('permission-denied', 'Approved student account required.');
  }

  const { attemptSeed, answers, timeSpentSec } = (request.data || {}) as {
    attemptSeed?: string;
    answers?: Record<string, number>;
    timeSpentSec?: number;
  };

  if (typeof attemptSeed !== 'string' || attemptSeed.trim().length < 6) {
    throw new HttpsError('invalid-argument', 'Valid attemptSeed is required.');
  }
  if (!answers || typeof answers !== 'object') {
    throw new HttpsError('invalid-argument', 'Answers map is required.');
  }

  const ref = db.doc(`users/${uid}/workspace/assessment`);
  const existingSnap = await ref.get();
  const existingData = existingSnap.exists ? existingSnap.data() : undefined;
  let existingPayload: Record<string, unknown> = {};
  if (existingData?.payloadJson) {
    try {
      existingPayload = JSON.parse(String(existingData.payloadJson));
    } catch {
      existingPayload = {};
    }
  }

  // Prevent replay of the exact same attemptSeed
  if (existingPayload.quizAttemptSeed === attemptSeed && existingPayload.quizSubmitted === true) {
    throw new HttpsError('already-exists', 'This quiz attempt has already been submitted.');
  }

  const questions = buildShuffledExam(QUIZ_QUESTION_BANK, attemptSeed, EXAM_QUESTION_COUNT);
  let correctCount = 0;
  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) {
      correctCount += 1;
    }
  }

  const totalQuestions = questions.length || EXAM_QUESTION_COUNT;
  const quizScore = Math.round((correctCount / totalQuestions) * 100);
  const prevBest = Number(existingPayload.quizBestScore ?? existingData?.quizScore ?? 0);
  const quizBestScore = Math.max(quizScore, prevBest);
  const quizAttempts = Number(existingPayload.quizAttempts || 0) + 1;

  const nextPayload = {
    ...existingPayload,
    quizAnswers: answers,
    quizSubmitted: true,
    quizScore,
    quizBestScore,
    quizAttempts,
    quizAttemptSeed: attemptSeed,
    quizTimeSpentSec: Math.max(1, Math.min(3600, Math.round(Number(timeSpentSec || 1)))),
    quizCorrectCount: correctCount,
    quizTotalQuestions: totalQuestions,
  };

  await ref.set(
    {
      ownerId: uid,
      quizScore: quizBestScore,
      signalLabCompleted: Boolean(existingData?.signalLabCompleted),
      payloadJson: safeSerializeJson(nextPayload, 59500),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  await refreshUserProgressSummary(uid, unlockedWeekOverride);

  return { quizScore, quizBestScore, correctCount, totalQuestions, quizAttempts };
});

export const syncWorkspaceProgress = onCall(async (request) => {
  const { uid, role, approvalStatus, unlockedWeekOverride } = await requireVerifiedUser(request.auth);
  if (!(role === 'student' && approvalStatus === 'approved') && role !== 'admin' && role !== 'trainer') {
    throw new HttpsError('permission-denied', 'Approved student account required.');
  }

  const { docId, payload } = (request.data || {}) as {
    docId?: 'literature' | 'ops';
    payload?: Record<string, unknown>;
  };

  if (docId !== 'literature' && docId !== 'ops') {
    throw new HttpsError('invalid-argument', 'docId must be literature or ops.');
  }
  if (!payload || typeof payload !== 'object') {
    throw new HttpsError('invalid-argument', 'Valid payload is required.');
  }

  const ref = db.doc(`users/${uid}/workspace/${docId}`);
  const serialized = safeSerializeJson(payload, 59500);

  if (docId === 'literature') {
    const screenings = (payload.screenings || {}) as Record<string, { abstractId?: string; decision?: string }>;
    const screenedCount = Object.values(screenings).filter(
      (s) => s?.decision && s.decision !== 'unscreened'
    ).length;
    const includedCount = Object.values(screenings).filter((s) => s?.decision === 'include').length;
    const litPoints = computeLiteraturePoints(screenings, LITERATURE_ABSTRACTS);
    await ref.set(
      {
        ownerId: uid,
        screenedCount,
        includedCount,
        payloadJson: serialized,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    await refreshUserProgressSummary(uid, unlockedWeekOverride);
    return { screenedCount, includedCount, litPoints };
  }

  const qcErrors = Array.isArray(payload.qcErrors) ? payload.qcErrors : [];
  const capas = Array.isArray(payload.capas) ? payload.capas : [];
  const opsPoints = computeOpsPoints(
    payload as {
      reconciliation?: Array<{ reconciled?: boolean }>;
      qcErrors?: Array<{ status?: string }>;
      capas?: Array<unknown>;
      handoverNotes?: string;
    }
  );
  await ref.set(
    {
      ownerId: uid,
      qcCount: qcErrors.length,
      capaCount: capas.length,
      payloadJson: serialized,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  await refreshUserProgressSummary(uid, unlockedWeekOverride);
  return { qcCount: qcErrors.length, capaCount: capas.length, opsPoints };
});
