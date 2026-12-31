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
  gradeIcsrSubmission,
  resolvePreservedCaseScore,
  safeSerializeJson,
} from '../../src/lib/pvEngine';
import { buildShuffledExam, EXAM_QUESTION_COUNT } from '../../src/lib/quizEngine';
import { DEMO_CASE_IDS, type IcsrPayload } from '../../src/types/pv';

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
  return { uid: auth.uid, role, approvalStatus };
}

export const submitIcsrCase = onCall(async (request) => {
  const { uid, role, approvalStatus } = await requireVerifiedUser(request.auth);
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
  return {
    caseId,
    status: preserved.status,
    accuracyScore: preserved.accuracyScore,
    criticalErrorCount: preserved.criticalErrorCount,
    grade,
  };
});

export const submitTimedQuiz = onCall(async (request) => {
  const { uid, role, approvalStatus } = await requireVerifiedUser(request.auth);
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

  return { quizScore, quizBestScore, correctCount, totalQuestions, quizAttempts };
});

export const syncWorkspaceProgress = onCall(async (request) => {
  const { uid, role, approvalStatus } = await requireVerifiedUser(request.auth);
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
  return { qcCount: qcErrors.length, capaCount: capas.length, opsPoints };
});
