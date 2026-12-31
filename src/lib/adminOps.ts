import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  writeBatch,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { SYNTHETIC_CASES } from '../data/cases';
import { LITERATURE_ABSTRACTS } from '../data/literatureAndQuiz';
import { db, PRIMARY_ADMIN_EMAIL } from './firebase';
import {
  computeDaysInactive,
  computeLiteraturePoints,
  computeOpsPoints,
  computeWeekUnlockStatus,
  INACTIVITY_THRESHOLD_DAYS,
  MIN_PASS_ACCURACY_TO_UNLOCK,
  safeSerializeJson,
} from './pvEngine';
import { paginateWithCursor } from './pagination';
import {
  DEMO_CASE_IDS,
  type ApprovalStatus,
  type AuditLogRecord,
  type CaseWorkRecord,
  type RecommendationTag,
  type ReminderRecord,
  type StudentInviteRecord,
  type StudentInviteStatus,
  type TrainerRegistryEntry,
  type TrainerReviewRecord,
  type UserProfile,
  type UserProgressSummary,
  type UserRole,
} from '../types/pv';

export const MAX_SUPER_ADMINS = 2;
export const INVITE_CODE_REGEX = /^ARZ-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function fetchAllCollectionDocs(
  colRef: CollectionReference<DocumentData>,
  pageSize = 500,
  maxPages = 20
): Promise<QueryDocumentSnapshot<DocumentData>[]> {
  return paginateWithCursor<QueryDocumentSnapshot<DocumentData>, QueryDocumentSnapshot<DocumentData>>(
    async (cursor, size) => {
      const q = cursor
        ? query(colRef, orderBy(documentId()), startAfter(cursor), limit(size))
        : query(colRef, orderBy(documentId()), limit(size));
      const snap = await getDocs(q);
      const last = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      return { items: snap.docs, nextCursor: last };
    },
    pageSize,
    maxPages
  );
}

export interface CleanSlateSummary {
  users: number;
  caseWorkDocs: number;
  workspaceDocs: number;
  admins: number;
  superAdmins: number;
  trainerReviews: number;
  reminders: number;
  studentInvites: number;
}

export interface StaffActor {
  uid: string;
  name: string;
  role: 'admin';
  isSuperAdmin: boolean;
}

export interface StudentCohortRow {
  profile: UserProfile;
  caseCount: number;
  gradedCount: number;
  passedCount: number;
  unlockedWeek: number;
  stuckLabel: string;
  completionPct: number;
  finalExamScore: number | null;
  finalExamCrit: number | null;
  quizScore: number | null;
  quizSubmitted: boolean;
  screenedCount: number;
  opsCapaCount: number;
  opsQcCount: number;
  lastActiveIso: string;
  daysInactive: number;
  isInactive: boolean;
  review: TrainerReviewRecord | null;
  remindersSent: number;
  unreadReminders: number;
  demoCompletedCount: number;
  demoAvgScore: number | null;
}

export const RECOMMENDATION_LABELS: Record<RecommendationTag, string> = {
  none: 'No Tag',
  placement_ready: 'Placement Ready',
  priority_followup: 'Priority Follow-Up',
  mentor_review: 'Mentor Review',
};

export const REMINDER_PRESETS: Record<ReminderRecord['category'], string[]> = {
  inactivity: [
    'Hi! We noticed you have been inactive for over 3 days on Arzon Vigilance Lab. Please log in today and complete your next active week case to stay on track with your cohort.',
    'Friendly reminder from Arzon Global: consistency builds drug safety mastery. Open your active week in the ICSR Workbench and submit at least 1 case today.',
  ],
  milestone: [
    'You are close to unlocking the next week! Pass one more case at ≥60% accuracy in your current week to unlock new clinical scenarios.',
    'Great progress! Once Week 6 is passed, Project 1 (12 Medical Articles) unlocks automatically.',
  ],
  feedback: [
    'Your mentor has posted updated feedback on your progress. Please check your Overview & Transcript tab and review the coaching notes.',
  ],
  general: [
    'Quick check-in from the Arzon Global training desk. Let us know if you need help with coding, seriousness criteria, or narrative structure.',
  ],
};

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function logAuditEvent(
  actor: StaffActor,
  action: string,
  detail: string,
  target?: { uid: string; name: string }
): Promise<void> {
  const id = makeId('aud');
  await setDoc(doc(db, 'auditLogs', id), {
    actorUid: actor.uid,
    actorName: actor.name.slice(0, 120),
    actorRole: 'admin',
    action: action.slice(0, 80),
    ...(target ? { targetUid: target.uid.slice(0, 128), targetName: target.name.slice(0, 120) } : {}),
    detail: detail.slice(0, 600),
    createdAt: serverTimestamp(),
  });
}

function randomInviteSegment(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return out;
}

export function generateInviteCode(): string {
  return `ARZ-${randomInviteSegment(4)}-${randomInviteSegment(4)}`;
}

export async function listStudentInvites(): Promise<StudentInviteRecord[]> {
  const inviteDocs = await fetchAllCollectionDocs(collection(db, 'studentInvites'), 500);
  const invites: StudentInviteRecord[] = [];
  inviteDocs.forEach((d) => {
    const data = d.data();
    const rawStatus = String(data.status || 'active');
    const status: StudentInviteStatus =
      rawStatus === 'redeemed' || rawStatus === 'revoked' ? rawStatus : 'active';
    invites.push({
      code: String(data.code || d.id),
      boundEmail: data.boundEmail ? String(data.boundEmail) : undefined,
      studentName: data.studentName ? String(data.studentName) : undefined,
      cohort: data.cohort ? String(data.cohort) : undefined,
      status,
      createdByUid: String(data.createdByUid || ''),
      createdByName: String(data.createdByName || 'Admin'),
      redeemedByUid: data.redeemedByUid ? String(data.redeemedByUid) : undefined,
      redeemedByEmail: data.redeemedByEmail ? String(data.redeemedByEmail) : undefined,
      createdAtIso: data.createdAt?.toDate?.()?.toISOString?.() || undefined,
      redeemedAtIso: data.redeemedAt?.toDate?.()?.toISOString?.() || undefined,
    });
  });
  invites.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  return invites;
}

export async function createStudentInvite(
  actor: StaffActor,
  input: {
    boundEmail?: string;
    studentName?: string;
    cohort?: string;
  }
): Promise<StudentInviteRecord> {
  const cleanEmail = (input.boundEmail || '').trim().toLowerCase().slice(0, 160);
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid student email address or leave it blank.');
  }
  const cleanStudentName = (input.studentName || '').trim().slice(0, 120);
  const cleanCohort = (input.cohort || '').trim().slice(0, 60);

  let code = generateInviteCode();
  // Best-effort collision avoidance (1 in ~1 trillion keyspace)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const existing = await getDoc(doc(db, 'studentInvites', code)).catch(() => null);
    if (!existing || !existing.exists()) break;
    code = generateInviteCode();
  }

  await setDoc(doc(db, 'studentInvites', code), {
    code,
    boundEmail: cleanEmail,
    ...(cleanStudentName ? { studentName: cleanStudentName } : {}),
    ...(cleanCohort ? { cohort: cleanCohort } : {}),
    status: 'active',
    createdByUid: actor.uid,
    createdByName: actor.name.slice(0, 120),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await logAuditEvent(
    actor,
    'ISSUE_ACCESS_PASS',
    `Issued one-time student access pass ${code}${cleanEmail ? ` locked to ${cleanEmail}` : ' (single-use)'}${cleanStudentName ? ` for ${cleanStudentName}` : ''}.`
  );

  return {
    code,
    boundEmail: cleanEmail || undefined,
    studentName: cleanStudentName || undefined,
    cohort: cleanCohort || undefined,
    status: 'active',
    createdByUid: actor.uid,
    createdByName: actor.name,
    createdAtIso: new Date().toISOString(),
  };
}

export async function revokeStudentInvite(actor: StaffActor, code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase();
  if (!INVITE_CODE_REGEX.test(cleanCode)) {
    throw new Error('Invalid access pass code.');
  }
  await updateDoc(doc(db, 'studentInvites', cleanCode), {
    status: 'revoked',
    updatedAt: serverTimestamp(),
  });
  await logAuditEvent(actor, 'REVOKE_ACCESS_PASS', `Revoked unused student access pass ${cleanCode}.`);
}

export async function convertLeadToStudent(
  actor: StaffActor,
  target: UserProfile,
  cohort?: string
): Promise<void> {
  const cleanCohort = (cohort ?? target.cohort).trim().slice(0, 60) || 'Hyderabad Cohort 2026';
  await updateDoc(doc(db, 'users', target.uid), {
    role: 'student',
    requestedRole: 'student',
    approvalStatus: 'approved',
    approvedBy: actor.uid,
    cohort: cleanCohort,
    updatedAt: serverTimestamp(),
  });
  await logAuditEvent(
    actor,
    'CONVERT_LEAD_TO_STUDENT',
    `Converted Lead (Free Demo) ${target.email} into an enrolled Student in "${cleanCohort}". Full 12-week program unlocked.`,
    { uid: target.uid, name: target.fullName }
  );
}

export async function approveUserProfile(
  actor: StaffActor,
  target: UserProfile,
  approveAs: 'student' | 'admin'
): Promise<void> {
  if (approveAs === 'admin') {
    if (!actor.isSuperAdmin) {
      throw new Error('Only Super Admins can approve new Admin accounts.');
    }
    const adminRef = doc(db, 'admins', target.uid);
    const adminSnap = await getDoc(adminRef);
    const batch = writeBatch(db);
    if (adminSnap.exists()) {
      batch.update(adminRef, {
        email: target.email.slice(0, 160),
        fullName: target.fullName.slice(0, 120),
        assignedBy: actor.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(adminRef, {
        uid: target.uid,
        email: target.email.slice(0, 160),
        fullName: target.fullName.slice(0, 120),
        assignedBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'users', target.uid), {
      role: 'admin',
      requestedRole: 'admin',
      approvalStatus: 'approved',
      approvedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAuditEvent(actor, 'APPROVE_ADMIN', `Approved Admin/Trainer profile for ${target.email}.`, {
      uid: target.uid,
      name: target.fullName,
    });
  } else if (target.role === 'lead') {
    await convertLeadToStudent(actor, target);
  } else {
    await updateDoc(doc(db, 'users', target.uid), {
      approvalStatus: 'approved',
      approvedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent(actor, 'APPROVE_STUDENT', `Approved Student profile for ${target.email}.`, {
      uid: target.uid,
      name: target.fullName,
    });
  }
}

export async function rejectUserProfile(
  actor: StaffActor,
  target: UserProfile
): Promise<void> {
  if (target.requestedRole === 'admin' && !actor.isSuperAdmin) {
    throw new Error('Only Super Admins can reject Admin requests.');
  }
  if (target.role === 'lead') {
    await updateDoc(doc(db, 'users', target.uid), {
      requestedRole: 'lead',
      approvalStatus: 'approved',
      approvedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent(
      actor,
      'DECLINE_LEAD_UPGRADE',
      `Declined Student upgrade request for ${target.email} — account remains in Free Demo (Lead) mode.`,
      { uid: target.uid, name: target.fullName }
    );
    return;
  }
  await updateDoc(doc(db, 'users', target.uid), {
    approvalStatus: 'rejected',
    approvedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  await logAuditEvent(actor, 'REJECT_PROFILE', `Rejected ${target.requestedRole || target.role} request for ${target.email}.`, {
    uid: target.uid,
    name: target.fullName,
  });
}

export async function assignSuperAdminSeat(
  actor: StaffActor,
  target: { uid: string; email: string; fullName: string },
  makeSuper: boolean
): Promise<void> {
  if (!actor.isSuperAdmin) {
    throw new Error('Only a Super Admin can manage Super Admin seats.');
  }
  if (!makeSuper && target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Primary Super Admin #1 cannot be removed.');
  }

  const cfgRef = doc(db, 'orgConfig', 'superAdmins');
  const cfgSnap = await getDoc(cfgRef);
  const currentUids: string[] = cfgSnap.exists() && Array.isArray(cfgSnap.data().uids)
    ? cfgSnap.data().uids.map(String)
    : [actor.uid];

  if (makeSuper) {
    const nextUids = Array.from(new Set([...currentUids, target.uid]));
    if (nextUids.length > MAX_SUPER_ADMINS) {
      throw new Error(`Maximum ${MAX_SUPER_ADMINS} Super Admins allowed. Remove Seat #2 first.`);
    }
    const adminRef = doc(db, 'admins', target.uid);
    const adminSnap = await getDoc(adminRef);
    const batch = writeBatch(db);
    batch.set(cfgRef, { uids: nextUids, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'superAdmins', target.uid), {
      uid: target.uid,
      email: target.email.slice(0, 160),
      fullName: target.fullName.slice(0, 120),
      assignedBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (adminSnap.exists()) {
      batch.update(adminRef, {
        email: target.email.slice(0, 160),
        fullName: target.fullName.slice(0, 120),
        assignedBy: actor.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(adminRef, {
        uid: target.uid,
        email: target.email.slice(0, 160),
        fullName: target.fullName.slice(0, 120),
        assignedBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'users', target.uid), {
      role: 'admin',
      requestedRole: 'admin',
      isSuperAdmin: true,
      approvalStatus: 'approved',
      approvedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAuditEvent(actor, 'ASSIGN_SUPER_ADMIN', `Assigned Super Admin Seat #2 to ${target.email}.`, {
      uid: target.uid,
      name: target.fullName,
    });
  } else {
    const nextUids = currentUids.filter((id) => id !== target.uid);
    if (nextUids.length === 0) nextUids.push(actor.uid);
    const saRef = doc(db, 'superAdmins', target.uid);
    const saSnap = await getDoc(saRef);
    const batch = writeBatch(db);
    if (saSnap.exists()) {
      batch.delete(saRef);
    }
    batch.set(cfgRef, { uids: nextUids, updatedAt: serverTimestamp() });
    batch.update(doc(db, 'users', target.uid), {
      isSuperAdmin: false,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAuditEvent(actor, 'REMOVE_SUPER_ADMIN', `Removed Super Admin status from ${target.email}.`, {
      uid: target.uid,
      name: target.fullName,
    });
  }
}

export async function revokeAdminAccess(
  actor: StaffActor,
  target: { uid: string; email: string; fullName: string }
): Promise<void> {
  if (!actor.isSuperAdmin) throw new Error('Only Super Admins can revoke Admin accounts.');
  if (target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Primary Super Admin cannot be revoked.');
  }
  const saRef = doc(db, 'superAdmins', target.uid);
  const cfgRef = doc(db, 'orgConfig', 'superAdmins');
  const adminRef = doc(db, 'admins', target.uid);
  const [saSnap, cfgSnap, adminSnap] = await Promise.all([
    getDoc(saRef).catch(() => null),
    getDoc(cfgRef).catch(() => null),
    getDoc(adminRef).catch(() => null),
  ]);
  const batch = writeBatch(db);
  if (saSnap?.exists()) {
    batch.delete(saRef);
  }
  if (cfgSnap?.exists() && Array.isArray(cfgSnap.data().uids)) {
    const nextUids = cfgSnap.data().uids.map(String).filter((id: string) => id !== target.uid);
    if (nextUids.length === 0) nextUids.push(actor.uid);
    batch.set(cfgRef, { uids: nextUids, updatedAt: serverTimestamp() });
  }
  if (adminSnap?.exists()) {
    batch.delete(adminRef);
  }
  batch.update(doc(db, 'users', target.uid), {
    role: 'student',
    requestedRole: 'student',
    isSuperAdmin: false,
    approvalStatus: 'approved',
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  await logAuditEvent(actor, 'REVOKE_ADMIN', `Moved ${target.email} from Admin to Student category.`, {
    uid: target.uid,
    name: target.fullName,
  });
}

export async function switchAccountCategory(
  actor: StaffActor,
  target: UserProfile,
  nextRole: 'student' | 'admin'
): Promise<void> {
  if (!actor.isSuperAdmin) {
    throw new Error('Only the Super Admin can change an account category.');
  }
  if (target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Primary Super Admin account category cannot be changed.');
  }
  if (nextRole === 'admin') {
    const adminRef = doc(db, 'admins', target.uid);
    const adminSnap = await getDoc(adminRef);
    const batch = writeBatch(db);
    if (adminSnap.exists()) {
      batch.update(adminRef, {
        email: target.email.slice(0, 160),
        fullName: target.fullName.slice(0, 120),
        assignedBy: actor.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(adminRef, {
        uid: target.uid,
        email: target.email.slice(0, 160),
        fullName: target.fullName.slice(0, 120),
        assignedBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'users', target.uid), {
      role: 'admin',
      requestedRole: 'admin',
      approvalStatus: 'approved',
      approvedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAuditEvent(
      actor,
      'SWITCH_CATEGORY_ADMIN',
      `Switched ${target.email} from Student category to Admin category (Super Admin override).`,
      { uid: target.uid, name: target.fullName }
    );
  } else {
    await revokeAdminAccess(actor, {
      uid: target.uid,
      email: target.email,
      fullName: target.fullName,
    });
  }
}

export async function sendStudentReminder(params: {
  actor: StaffActor;
  studentUid: string;
  studentName: string;
  category: ReminderRecord['category'];
  message: string;
}): Promise<ReminderRecord> {
  const id = makeId('rem');
  const cleanMsg = params.message.trim().slice(0, 1000);
  await setDoc(doc(db, 'reminders', id), {
    studentUid: params.studentUid,
    senderUid: params.actor.uid,
    senderName: params.actor.name.slice(0, 120),
    senderRole: 'admin',
    category: params.category,
    message: cleanMsg,
    status: 'unread',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAuditEvent(
    params.actor,
    'SEND_REMINDER',
    `Sent ${params.category} reminder: "${cleanMsg.slice(0, 140)}${cleanMsg.length > 140 ? '...' : ''}"`,
    { uid: params.studentUid, name: params.studentName }
  );
  return {
    id,
    studentUid: params.studentUid,
    senderUid: params.actor.uid,
    senderName: params.actor.name,
    senderRole: 'admin',
    category: params.category,
    message: cleanMsg,
    status: 'unread',
    createdAtIso: new Date().toISOString(),
  };
}

export async function overrideStudentWeek(
  actor: StaffActor,
  studentUid: string,
  studentName: string,
  maxWeek: number
): Promise<void> {
  const clamped = Math.max(0, Math.min(12, Math.floor(maxWeek)));
  await updateDoc(doc(db, 'users', studentUid), {
    unlockedWeekOverride: clamped,
    updatedAt: serverTimestamp(),
  });
  await logAuditEvent(
    actor,
    'OVERRIDE_WEEK_UNLOCK',
    clamped === 0
      ? 'Cleared manual week unlock override (returned to sequential rule).'
      : `Granted manual unlock through Week ${clamped}${clamped >= 6 ? ' (also unlocks Project 1)' : ''}.`,
    { uid: studentUid, name: studentName }
  );
}

export async function updateStudentCohort(
  actor: StaffActor,
  studentUid: string,
  studentName: string,
  cohort: string
): Promise<void> {
  const cleanCohort = cohort.trim().slice(0, 60);
  await updateDoc(doc(db, 'users', studentUid), {
    cohort: cleanCohort,
    updatedAt: serverTimestamp(),
  });
  await logAuditEvent(actor, 'UPDATE_COHORT', `Reassigned cohort to "${cleanCohort}".`, {
    uid: studentUid,
    name: studentName,
  });
}

export async function updateStudentRecommendation(
  actor: StaffActor,
  studentUid: string,
  studentName: string,
  tag: RecommendationTag,
  leadershipNote?: string
): Promise<void> {
  const patch: Record<string, unknown> = {
    recommendationTag: tag,
    updatedAt: serverTimestamp(),
  };
  if (typeof leadershipNote === 'string') {
    patch.leadershipNote = leadershipNote.trim().slice(0, 1000);
  }
  await updateDoc(doc(db, 'users', studentUid), patch);
  await logAuditEvent(
    actor,
    'SET_RECOMMENDATION',
    `Updated recommendation tag to ${RECOMMENDATION_LABELS[tag]}.`,
    { uid: studentUid, name: studentName }
  );
}

export async function saveTrainerEvaluationBatch(params: {
  actor: StaffActor;
  studentUid: string;
  studentName: string;
  vivaScore: number;
  notes: string;
  completionStatus: 'in_progress' | 'reassessment_needed' | 'completed';
  recommendationTag: RecommendationTag;
  leadershipNote: string;
  cohort?: string;
}): Promise<void> {
  const clampedViva = Math.max(0, Math.min(15, Number(params.vivaScore) || 0));
  const cleanCohort = typeof params.cohort === 'string' ? params.cohort.trim().slice(0, 60) : '';
  const userPatch: Record<string, unknown> = {
    recommendationTag: params.recommendationTag,
    leadershipNote: params.leadershipNote.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  };
  if (cleanCohort) {
    userPatch.cohort = cleanCohort;
  }
  const batch = writeBatch(db);
  batch.set(doc(db, 'trainerReviews', params.studentUid), {
    studentUid: params.studentUid,
    trainerUid: params.actor.uid,
    vivaScore: clampedViva,
    notes: params.notes.slice(0, 4000),
    completionStatus: params.completionStatus,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', params.studentUid), userPatch);
  await batch.commit();
  await logAuditEvent(
    params.actor,
    'SET_RECOMMENDATION',
    `Saved viva (${clampedViva}/15, ${params.completionStatus}) and tag ${RECOMMENDATION_LABELS[params.recommendationTag]}${cleanCohort ? `, cohort "${cleanCohort}"` : ''}.`,
    { uid: params.studentUid, name: params.studentName }
  );
}

export async function resetStudentFinalExam(
  actor: StaffActor,
  studentUid: string,
  studentName: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, `users/${studentUid}/caseWork`, 'PV-FINAL-EXAM'));
  batch.update(doc(db, 'users', studentUid), {
    progressSummary: deleteField(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  await logAuditEvent(
    actor,
    'RESET_FINAL_EXAM',
    'Cleared graded Final Exam record so learner can re-attempt Week 12 assessment.',
    { uid: studentUid, name: studentName }
  );
}

export async function resetStudentQuizAttempt(
  actor: StaffActor,
  studentUid: string,
  studentName: string
): Promise<void> {
  const ref = doc(db, `users/${studentUid}/workspace`, 'assessment');
  const snap = await getDoc(ref);
  const batch = writeBatch(db);
  if (snap.exists()) {
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(String(snap.data().payloadJson || '{}'));
    } catch {
      parsed = {};
    }
    const nextPayload = {
      ...parsed,
      quizAnswers: {},
      quizSubmitted: false,
      quizScore: 0,
      quizBestScore: 0,
      quizAttempts: 0,
      quizAttemptSeed: '',
      quizTimeSpentSec: 0,
      quizCorrectCount: 0,
      quizTotalQuestions: 0,
    };
    batch.update(ref, {
      quizScore: 0,
      payloadJson: safeSerializeJson(nextPayload, 59500),
      updatedAt: serverTimestamp(),
    });
  }
  batch.update(doc(db, 'users', studentUid), {
    progressSummary: deleteField(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  await logAuditEvent(
    actor,
    'RESET_TIMED_QUIZ',
    'Reset learner timed quiz status for a fresh attempt.',
    { uid: studentUid, name: studentName }
  );
}

export async function loadCohortMonitoringData(isSuperAdmin: boolean): Promise<{
  rows: StudentCohortRow[];
  pendingStudents: UserProfile[];
  pendingAdmins: UserProfile[];
  admins: TrainerRegistryEntry[];
  superAdmins: TrainerRegistryEntry[];
  auditLogs: AuditLogRecord[];
}> {
  const [userDocs, reminderDocs, reviewDocs, adminsSnap, superAdminsSnap, auditSnap] = await Promise.all([
    fetchAllCollectionDocs(collection(db, 'users'), 500),
    fetchAllCollectionDocs(collection(db, 'reminders'), 500).catch(() => null),
    fetchAllCollectionDocs(collection(db, 'trainerReviews'), 500).catch(() => null),
    getDocs(query(collection(db, 'admins'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'superAdmins'), limit(10))).catch(() => null),
    isSuperAdmin ? getDocs(query(collection(db, 'auditLogs'), limit(200))).catch(() => null) : Promise.resolve(null),
  ]);

  const remindersByStudent: Record<string, { total: number; unread: number }> = {};
  reminderDocs?.forEach((d) => {
    const r = d.data();
    const sUid = String(r.studentUid || '');
    const status = r.status === 'read' ? 'read' : 'unread';
    remindersByStudent[sUid] = remindersByStudent[sUid] || { total: 0, unread: 0 };
    remindersByStudent[sUid].total += 1;
    if (status === 'unread') remindersByStudent[sUid].unread += 1;
  });

  const reviewsMap: Record<string, TrainerReviewRecord> = {};
  reviewDocs?.forEach((d) => {
    const r = d.data();
    reviewsMap[d.id] = {
      studentUid: String(r.studentUid || d.id),
      trainerUid: String(r.trainerUid || ''),
      vivaScore: Number(r.vivaScore || 0),
      notes: String(r.notes || ''),
      completionStatus: r.completionStatus || 'in_progress',
      updatedAt: r.updatedAt?.toDate?.()?.toISOString?.() || undefined,
    };
  });

  const pendingStudents: UserProfile[] = [];
  const pendingAdmins: UserProfile[] = [];
  const rows: StudentCohortRow[] = [];

  const USER_BATCH_SIZE = 25;
  for (let i = 0; i < userDocs.length; i += USER_BATCH_SIZE) {
    const batchDocs = userDocs.slice(i, i + USER_BATCH_SIZE);
    await Promise.all(
      batchDocs.map(async (uDoc) => {
      const d = uDoc.data();
      const createdAtIso = d.createdAt?.toDate?.()?.toISOString?.() || undefined;
      const updatedAtIso = d.updatedAt?.toDate?.()?.toISOString?.() || createdAtIso;
      const lastActiveAtIso = d.lastActiveAt?.toDate?.()?.toISOString?.() || updatedAtIso;
      const storedRole: UserRole =
        d.role === 'admin' || d.role === 'trainer'
          ? 'admin'
          : d.role === 'lead'
          ? 'lead'
          : 'student';
      const requestedRole: UserRole =
        d.requestedRole === 'admin' || storedRole === 'admin'
          ? 'admin'
          : d.requestedRole === 'lead' || storedRole === 'lead'
          ? 'lead'
          : 'student';
      const approvalStatus: ApprovalStatus = (d.approvalStatus as ApprovalStatus) || 'approved';

      const profile: UserProfile = {
        uid: uDoc.id,
        fullName: String(d.fullName || 'Learner'),
        email: String(d.email || ''),
        mobileNumber: d.mobileNumber ? String(d.mobileNumber) : undefined,
        role: storedRole,
        requestedRole,
        isSuperAdmin: Boolean(d.isSuperAdmin) || String(d.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase(),
        approvalStatus,
        approvedBy: d.approvedBy ? String(d.approvedBy) : undefined,
        departmentTitle: d.departmentTitle ? String(d.departmentTitle) : undefined,
        degree: d.degree || 'B.Pharm',
        collegeName: d.collegeName ? String(d.collegeName) : undefined,
        graduationYear: d.graduationYear ? String(d.graduationYear) : undefined,
        city: d.city ? String(d.city) : undefined,
        cohort: String(d.cohort || ''),
        targetRole: String(d.targetRole || ''),
        onboardingComplete: Boolean(d.onboardingComplete),
        accessCode: d.accessCode ? String(d.accessCode) : undefined,
        createdAtIso,
        updatedAtIso,
        lastActiveAtIso,
        unlockedWeekOverride:
          typeof d.unlockedWeekOverride === 'number' ? d.unlockedWeekOverride : undefined,
        recommendationTag: (d.recommendationTag as RecommendationTag) || 'none',
        leadershipNote: d.leadershipNote ? String(d.leadershipNote) : undefined,
      };

      if (approvalStatus === 'pending') {
        if (requestedRole === 'admin') pendingAdmins.push(profile);
        else pendingStudents.push(profile);
      }

      const rawSummary = d.progressSummary as Partial<UserProgressSummary> | undefined;
      const hasFreshSummary =
        rawSummary &&
        typeof rawSummary === 'object' &&
        typeof rawSummary.caseCount === 'number' &&
        typeof rawSummary.unlockedWeek === 'number';

      let caseCount = 0;
      let gradedCount = 0;
      let passedCount = 0;
      let unlockedWeek = 1;
      let week6Satisfied = false;
      let activeWeekGraded = 0;
      let activeWeekPassed = 0;
      let activeWeekRequired = 2;
      let activeWeekSatisfied = false;
      let icsrPts = 0;
      let finalExamScore: number | null = null;
      let finalExamCrit: number | null = null;
      let demoCompletedCount = 0;
      let demoAvgScore: number | null = null;
      let screenedCount = 0;
      let litPts = 0;
      let opsCapaCount = 0;
      let opsQcCount = 0;
      let opsPts = 0;
      let quizScore: number | null = null;
      let quizSubmitted = false;
      let vivaSelfChecked = 0;

      if (hasFreshSummary) {
        // Fast O(1) path: read server-maintained summary directly from users/{uid} (0 extra subcollection reads)
        caseCount = Number(rawSummary.caseCount || 0);
        gradedCount = Number(rawSummary.gradedCount || 0);
        passedCount = Number(rawSummary.passedCount || 0);
        const overrideWk = profile.unlockedWeekOverride;
        unlockedWeek =
          typeof overrideWk === 'number' && overrideWk > Number(rawSummary.unlockedWeek || 1)
            ? overrideWk
            : Number(rawSummary.unlockedWeek || 1);
        week6Satisfied = Boolean(rawSummary.week6Satisfied);
        activeWeekGraded = Number(rawSummary.activeWeekGraded || 0);
        activeWeekPassed = Number(rawSummary.activeWeekPassed || 0);
        activeWeekRequired = Number(rawSummary.activeWeekRequired || 2);
        activeWeekSatisfied = Boolean(rawSummary.activeWeekSatisfied);
        icsrPts = Number(rawSummary.icsrPts || 0);
        finalExamScore = typeof rawSummary.finalExamScore === 'number' ? rawSummary.finalExamScore : null;
        finalExamCrit = typeof rawSummary.finalExamCrit === 'number' ? rawSummary.finalExamCrit : null;
        demoCompletedCount = Number(rawSummary.demoCompletedCount || 0);
        demoAvgScore = typeof rawSummary.demoAvgScore === 'number' ? rawSummary.demoAvgScore : null;
        screenedCount = Number(rawSummary.screenedCount || 0);
        litPts = Number(rawSummary.litPts || 0);
        opsCapaCount = Number(rawSummary.opsCapaCount || 0);
        opsQcCount = Number(rawSummary.opsQcCount || 0);
        opsPts = Number(rawSummary.opsPts || 0);
        quizScore = typeof rawSummary.quizScore === 'number' ? rawSummary.quizScore : null;
        quizSubmitted = Boolean(rawSummary.quizSubmitted);
        vivaSelfChecked = Number(rawSummary.vivaSelfChecked || 0);
        profile.progressSummary = rawSummary as UserProgressSummary;
      } else {
        // Legacy fallback for profiles created before server-side progressSummary existed (or after a reset)
        const [cwSnap, asmSnap, litSnap, opsSnap] = await Promise.all([
          getDocs(query(collection(db, `users/${uDoc.id}/caseWork`), limit(60))),
          getDoc(doc(db, `users/${uDoc.id}/workspace`, 'assessment')),
          getDoc(doc(db, `users/${uDoc.id}/workspace`, 'literature')),
          getDoc(doc(db, `users/${uDoc.id}/workspace`, 'ops')),
        ]);

        const cwMap: Record<string, CaseWorkRecord> = {};
        let demoScoreSum = 0;

        cwSnap.forEach((c) => {
          const cd = c.data();
          const status = (cd.status || 'draft') as CaseWorkRecord['status'];
          const acc = Number(cd.accuracyScore || 0);
          const crit = Number(cd.criticalErrorCount || 0);
          cwMap[c.id] = {
            caseId: c.id,
            ownerId: uDoc.id,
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
        caseCount = cwSnap.size;
        demoAvgScore =
          demoCompletedCount > 0 ? Math.round(demoScoreSum / demoCompletedCount) : null;

        const computedUnlock = computeWeekUnlockStatus(
          cwMap,
          SYNTHETIC_CASES,
          false,
          profile.unlockedWeekOverride
        );
        unlockedWeek = computedUnlock.unlockedWeek;
        week6Satisfied = Boolean(computedUnlock.weekProgress[6]?.satisfied);
        const activeWeekInfo = computedUnlock.weekProgress[unlockedWeek];
        activeWeekGraded = activeWeekInfo?.graded ?? 0;
        activeWeekPassed = activeWeekInfo?.passed ?? 0;
        activeWeekRequired = activeWeekInfo?.required ?? 2;
        activeWeekSatisfied = Boolean(activeWeekInfo?.satisfied);

        screenedCount = litSnap.exists() ? Number(litSnap.data().screenedCount || 0) : 0;
        opsCapaCount = opsSnap.exists() ? Number(opsSnap.data().capaCount || 0) : 0;
        opsQcCount = opsSnap.exists() ? Number(opsSnap.data().qcCount || 0) : 0;

        quizScore = asmSnap.exists() ? Number(asmSnap.data().quizScore || 0) : null;
        if (asmSnap.exists()) {
          try {
            const parsedAsm = JSON.parse(String(asmSnap.data().payloadJson || '{}'));
            quizSubmitted = Boolean(parsedAsm.quizSubmitted);
            if (parsedAsm.vivaSelfChecks && typeof parsedAsm.vivaSelfChecks === 'object') {
              vivaSelfChecked = Object.values(parsedAsm.vivaSelfChecks).filter(Boolean).length;
            }
          } catch {
            quizSubmitted = false;
          }
        }

        const gradedPracticeList = Object.values(cwMap).filter(
          (cw) => !cw.isFinalExam && cw.status === 'graded'
        );
        const avgPractice =
          gradedPracticeList.length > 0
            ? gradedPracticeList.reduce((acc, c) => acc + c.accuracyScore, 0) / gradedPracticeList.length
            : 0;
        const coverageBonus = Math.min(1, gradedPracticeList.length / 3);
        const icsrRaw =
          finalExamScore !== null
            ? avgPractice * 0.5 + finalExamScore * 0.5
            : avgPractice * coverageBonus;
        icsrPts = Math.min(35, Math.round((icsrRaw / 100) * 35));

        let litPayload: { screenings?: Record<string, { abstractId?: string; decision?: string }> } | undefined;
        if (litSnap.exists()) {
          try {
            litPayload = JSON.parse(String(litSnap.data().payloadJson || '{}'));
          } catch {
            litPayload = undefined;
          }
        }
        let opsPayload:
          | {
              reconciliation?: Array<{ reconciled?: boolean }>;
              qcErrors?: Array<{ status?: string }>;
              capas?: Array<unknown>;
              handoverNotes?: string;
            }
          | undefined;
        if (opsSnap.exists()) {
          try {
            opsPayload = JSON.parse(String(opsSnap.data().payloadJson || '{}'));
          } catch {
            opsPayload = undefined;
          }
        }

        litPts = litPayload?.screenings
          ? computeLiteraturePoints(litPayload.screenings, LITERATURE_ABSTRACTS)
          : Math.min(15, Math.round((screenedCount / Math.max(1, LITERATURE_ABSTRACTS.length)) * 0.4 * 15));
        opsPts = opsPayload
          ? computeOpsPoints(opsPayload)
          : opsSnap.exists()
          ? Math.min(20, Math.round((Math.min(1, opsCapaCount / 2) * 0.25 + (opsQcCount > 0 ? 0.25 : 0)) * 20))
          : 0;
      }

      let stuckLabel = '12-Week Task & 2 Projects completed';
      if (storedRole === 'lead') {
        stuckLabel =
          requestedRole === 'student' && approvalStatus === 'pending'
            ? 'Upgrade Requested · Waiting for Admin approval'
            : demoCompletedCount >= DEMO_CASE_IDS.length
            ? `Demo Complete (${demoCompletedCount}/${DEMO_CASE_IDS.length}) · Ready to convert`
            : `Free Demo · ${demoCompletedCount}/${DEMO_CASE_IDS.length} cases graded`;
      } else if (approvalStatus === 'pending') {
        stuckLabel = 'Waiting for approval';
      } else if (reviewsMap[uDoc.id]?.completionStatus === 'completed') {
        stuckLabel = 'Completed & Signed Off';
      } else if (week6Satisfied && screenedCount < LITERATURE_ABSTRACTS.length) {
        stuckLabel = `Project 1 · ${screenedCount}/${LITERATURE_ABSTRACTS.length} articles`;
      } else if (unlockedWeek === 12 && finalExamScore === null) {
        stuckLabel = 'Final Exam pending (Week 12)';
      } else if (!activeWeekSatisfied) {
        stuckLabel =
          activeWeekGraded === 0
            ? `12-Wk Task W${unlockedWeek} · Not started`
            : `12-Wk Task W${unlockedWeek} · ${activeWeekPassed}/${activeWeekRequired} passed`;
      }

      // Align with WorkspaceContext.computeWeightedProgress (15% Knowledge + 35% ICSR + 15% Lit + 20% Ops + 15% Viva)
      const knowledgePts = quizSubmitted ? Math.round(((quizScore || 0) / 100) * 15) : 0;
      const vivaPts = reviewsMap[uDoc.id]
        ? Math.min(15, Math.round(reviewsMap[uDoc.id].vivaScore))
        : Math.min(12, Math.round((vivaSelfChecked / 8) * 10));
      const completionPct = Math.min(100, knowledgePts + icsrPts + litPts + opsPts + vivaPts);

      const effectiveLastActive = lastActiveAtIso || createdAtIso || new Date().toISOString();
      const daysInactive = computeDaysInactive(effectiveLastActive);
      const isInactive =
        profile.role === 'student' &&
        approvalStatus === 'approved' &&
        reviewsMap[uDoc.id]?.completionStatus !== 'completed' &&
        daysInactive >= INACTIVITY_THRESHOLD_DAYS;

      rows.push({
        profile,
        caseCount,
        gradedCount,
        passedCount,
        unlockedWeek,
        stuckLabel,
        completionPct,
        finalExamScore,
        finalExamCrit,
        quizScore: quizSubmitted ? quizScore : null,
        quizSubmitted,
        screenedCount,
        opsCapaCount,
        opsQcCount,
        lastActiveIso: effectiveLastActive,
        daysInactive,
        isInactive,
        review: reviewsMap[uDoc.id] || null,
        remindersSent: remindersByStudent[uDoc.id]?.total || 0,
        unreadReminders: remindersByStudent[uDoc.id]?.unread || 0,
        demoCompletedCount,
        demoAvgScore,
      });
      })
    );
  }

  rows.sort((a, b) => {
    if (a.isInactive !== b.isInactive) return a.isInactive ? -1 : 1;
    if (b.daysInactive !== a.daysInactive) return b.daysInactive - a.daysInactive;
    return a.profile.fullName.localeCompare(b.profile.fullName);
  });

  const admins: TrainerRegistryEntry[] = [];
  adminsSnap?.forEach((d) => {
    const t = d.data();
    admins.push({
      uid: d.id,
      email: String(t.email || ''),
      fullName: String(t.fullName || ''),
      assignedBy: String(t.assignedBy || ''),
      createdAtIso: t.createdAt?.toDate?.()?.toISOString?.() || undefined,
    });
  });

  const superAdmins: TrainerRegistryEntry[] = [];
  superAdminsSnap?.forEach((d) => {
    const t = d.data();
    superAdmins.push({
      uid: d.id,
      email: String(t.email || ''),
      fullName: String(t.fullName || ''),
      assignedBy: String(t.assignedBy || ''),
      createdAtIso: t.createdAt?.toDate?.()?.toISOString?.() || undefined,
    });
  });

  const auditLogs: AuditLogRecord[] = [];
  auditSnap?.forEach((d) => {
    const a = d.data();
    auditLogs.push({
      id: d.id,
      actorUid: String(a.actorUid || ''),
      actorName: String(a.actorName || ''),
      actorRole: 'admin',
      action: String(a.action || ''),
      targetUid: a.targetUid ? String(a.targetUid) : undefined,
      targetName: a.targetName ? String(a.targetName) : undefined,
      detail: String(a.detail || ''),
      createdAtIso: a.createdAt?.toDate?.()?.toISOString?.() || undefined,
    });
  });
  auditLogs.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));

  return { rows, pendingStudents, pendingAdmins, admins, superAdmins, auditLogs };
}

async function commitBatchDeletes(refs: DocumentReference[]): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = refs.slice(i, i + CHUNK_SIZE);
    for (const ref of slice) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

async function collectCleanSlateRefs(actor: StaffActor): Promise<{
  summary: CleanSlateSummary;
  childRefs: DocumentReference[];
  topLevelRefs: DocumentReference[];
}> {
  if (!actor.isSuperAdmin) {
    throw new Error('Only the Super Admin can run a Clean Slate Reset.');
  }

  const primaryLower = PRIMARY_ADMIN_EMAIL.toLowerCase();
  const [userDocs, adminDocs, saSnap, reviewDocs, reminderDocs, inviteDocs] = await Promise.all([
    fetchAllCollectionDocs(collection(db, 'users'), 500),
    fetchAllCollectionDocs(collection(db, 'admins'), 500),
    getDocs(query(collection(db, 'superAdmins'), limit(20))),
    fetchAllCollectionDocs(collection(db, 'trainerReviews'), 500),
    fetchAllCollectionDocs(collection(db, 'reminders'), 500),
    fetchAllCollectionDocs(collection(db, 'studentInvites'), 500),
  ]);

  const childRefs: DocumentReference[] = [];
  const topLevelRefs: DocumentReference[] = [];
  const summary: CleanSlateSummary = {
    users: 0,
    caseWorkDocs: 0,
    workspaceDocs: 0,
    admins: 0,
    superAdmins: 0,
    trainerReviews: 0,
    reminders: 0,
    studentInvites: 0,
  };

  const targetUserDocs = userDocs.filter(
    (d) => String(d.data().email || '').toLowerCase() !== primaryLower
  );

  const CLEAN_BATCH_SIZE = 25;
  for (let i = 0; i < targetUserDocs.length; i += CLEAN_BATCH_SIZE) {
    const batch = targetUserDocs.slice(i, i + CLEAN_BATCH_SIZE);
    await Promise.all(
      batch.map(async (uDoc) => {
        summary.users += 1;
        topLevelRefs.push(uDoc.ref);
        const [cwSnap, wsSnap] = await Promise.all([
          getDocs(query(collection(db, `users/${uDoc.id}/caseWork`), limit(200))),
          getDocs(query(collection(db, `users/${uDoc.id}/workspace`), limit(50))),
        ]);
        cwSnap.forEach((c) => {
          summary.caseWorkDocs += 1;
          childRefs.push(c.ref);
        });
        wsSnap.forEach((w) => {
          summary.workspaceDocs += 1;
          childRefs.push(w.ref);
        });
      })
    );
  }

  adminDocs.forEach((d) => {
    if (String(d.data().email || '').toLowerCase() !== primaryLower) {
      summary.admins += 1;
      topLevelRefs.push(d.ref);
    }
  });

  saSnap.forEach((d) => {
    if (String(d.data().email || '').toLowerCase() !== primaryLower) {
      summary.superAdmins += 1;
      topLevelRefs.push(d.ref);
    }
  });

  reviewDocs.forEach((d) => {
    summary.trainerReviews += 1;
    topLevelRefs.push(d.ref);
  });

  reminderDocs.forEach((d) => {
    summary.reminders += 1;
    topLevelRefs.push(d.ref);
  });

  inviteDocs.forEach((d) => {
    summary.studentInvites += 1;
    topLevelRefs.push(d.ref);
  });

  return { summary, childRefs, topLevelRefs };
}

export async function previewCleanSlateCounts(actor: StaffActor): Promise<CleanSlateSummary> {
  const { summary } = await collectCleanSlateRefs(actor);
  return summary;
}

export async function runCleanSlateReset(actor: StaffActor): Promise<CleanSlateSummary> {
  const { summary, childRefs, topLevelRefs } = await collectCleanSlateRefs(actor);

  // Delete nested subcollections first, then top-level documents
  if (childRefs.length > 0) {
    await commitBatchDeletes(childRefs);
  }
  if (topLevelRefs.length > 0) {
    await commitBatchDeletes(topLevelRefs);
  }

  // Ensure Primary Super Admin remains the sole seat holder in orgConfig/superAdmins
  await setDoc(doc(db, 'orgConfig', 'superAdmins'), {
    uids: [actor.uid],
    updatedAt: serverTimestamp(),
  });

  await logAuditEvent(
    actor,
    'CLEAN_SLATE_RESET',
    `Cleared ${summary.users} non-primary user(s), ${summary.caseWorkDocs} case doc(s), ${summary.workspaceDocs} workspace doc(s), ${summary.admins} admin(s), ${summary.superAdmins} seat #2 record(s), ${summary.trainerReviews} review(s), ${summary.reminders} reminder(s), and ${summary.studentInvites} access pass(es). Primary Super Admin preserved.`
  );

  return summary;
}
