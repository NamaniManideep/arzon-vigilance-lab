export type DegreeType = 'B.Pharm' | 'M.Pharm' | 'Pharm.D' | 'Life Sciences';
export type UserRole = 'lead' | 'student' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type RecommendationTag = 'none' | 'placement_ready' | 'priority_followup' | 'mentor_review';

export const DEMO_CASE_IDS = ['PV-CASE-101', 'PV-CASE-106'] as const;
export type DemoCaseId = (typeof DEMO_CASE_IDS)[number];

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  role: UserRole;
  requestedRole?: UserRole;
  isSuperAdmin?: boolean;
  approvalStatus?: ApprovalStatus;
  approvedBy?: string;
  departmentTitle?: string;
  degree: DegreeType;
  collegeName?: string;
  graduationYear?: string;
  city?: string;
  cohort: string;
  targetRole: string;
  onboardingComplete: boolean;
  accessCode?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
  lastActiveAtIso?: string;
  unlockedWeekOverride?: number;
  recommendationTag?: RecommendationTag;
  leadershipNote?: string;
  progressSummary?: UserProgressSummary;
}

export interface UserProgressSummary {
  caseCount: number;
  gradedCount: number;
  passedCount: number;
  unlockedWeek: number;
  week6Satisfied: boolean;
  activeWeekGraded: number;
  activeWeekPassed: number;
  activeWeekRequired: number;
  activeWeekSatisfied: boolean;
  icsrPts: number;
  finalExamScore: number | null;
  finalExamCrit: number | null;
  demoCompletedCount: number;
  demoAvgScore: number | null;
  quizScore: number | null;
  quizSubmitted: boolean;
  vivaSelfChecked: number;
  screenedCount: number;
  litPts: number;
  opsCapaCount: number;
  opsQcCount: number;
  opsPts: number;
  updatedAtIso?: string;
}

export type StudentInviteStatus = 'active' | 'redeemed' | 'revoked';

export interface StudentInviteRecord {
  code: string;
  boundEmail?: string;
  studentName?: string;
  cohort?: string;
  status: StudentInviteStatus;
  createdByUid: string;
  createdByName: string;
  redeemedByUid?: string;
  redeemedByEmail?: string;
  createdAtIso?: string;
  redeemedAtIso?: string;
}

export interface ReminderRecord {
  id: string;
  studentUid: string;
  senderUid: string;
  senderName: string;
  senderRole: 'admin' | 'trainer';
  category: 'inactivity' | 'milestone' | 'feedback' | 'general';
  message: string;
  status: 'unread' | 'read';
  createdAtIso?: string;
  readAtIso?: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: 'admin' | 'trainer';
  action: string;
  targetUid?: string;
  targetName?: string;
  detail: string;
  createdAtIso?: string;
}

export interface TrainerRegistryEntry {
  uid: string;
  email: string;
  fullName: string;
  assignedBy: string;
  createdAtIso?: string;
}

export type SourceChannel =
  | 'Spontaneous (HCP Email)'
  | 'India PvPI ADR Form'
  | 'CIOMS-I Form'
  | 'Clinical Trial SAE'
  | 'Literature Report'
  | 'Patient / Consumer Call';

export type CaseDifficulty = 'Foundational' | 'Intermediate' | 'Advanced' | 'Final Exam';

export type SeriousnessCriterion =
  | 'Death'
  | 'Life-threatening'
  | 'Hospitalization'
  | 'Disability'
  | 'Congenital Anomaly'
  | 'Important Medical Event';

export type WhoUmcCategory =
  | 'Certain'
  | 'Probable/Likely'
  | 'Possible'
  | 'Unlikely'
  | 'Conditional/Unclassified'
  | 'Unassessable/Unclassifiable';

export type ExpectednessStatus = 'Expected / Listed' | 'Unexpected / Unlisted' | 'Unassessable';

export interface DuplicateCandidate {
  existingCaseId: string;
  patientInitials: string;
  ageSex: string;
  suspectDrug: string;
  eventTerm: string;
  onsetDate: string;
  country: string;
  reporterName: string;
  matchHint: string;
}

export interface MeddraConcept {
  code: string;
  llt: string;
  pt: string;
  hlt: string;
  hlgt: string;
  soc: string;
}

export interface WhoDrugConcept {
  drugCode: string;
  tradeName: string;
  activeIngredient: string;
  atcCode: string;
  atcClass: string;
  route: string;
  formulation: string;
  regionHint: string;
}

export interface CaseGoldStandard {
  isValidIcsr: boolean;
  hasPatient: boolean;
  hasReporter: boolean;
  hasProduct: boolean;
  hasEvent: boolean;
  dayZero: string; // YYYY-MM-DD
  isDuplicate: boolean;
  duplicateOfId?: string;
  isSerious: boolean;
  seriousnessCriteria: SeriousnessCriterion[];
  expectedness: ExpectednessStatus;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Unknown';
  reportingTimelineDays: 1 | 7 | 15 | 90;
  regulatoryFramework: string;
  primaryPtCode: string;
  primaryPtTerm: string;
  suspectActive: string;
  patientAge: string;
  patientSex: 'Male' | 'Female' | 'Unknown';
  eventOnsetDate: string;
  drugStartDate: string;
  outcome: string;
  dechallenge: 'Positive' | 'Negative' | 'Not applicable' | 'Unknown';
  whoUmc: WhoUmcCategory;
  naranjoExpectedRange: [number, number];
  narrativeKeywords: string[];
  criticalChecks: string[];
  followUpSuggestions: string[];
}

export interface SyntheticCase {
  id: string;
  weekNumber: number;
  specialty: string;
  title: string;
  subtitle: string;
  difficulty: CaseDifficulty;
  channel: SourceChannel;
  specialSituation?: string;
  country: string;
  receiptDate: string; // YYYY-MM-DD
  isFinalExam?: boolean;
  sourceHeader: {
    from: string;
    to: string;
    reference: string;
    receivedAt: string;
  };
  sourceText: string;
  smpcExcerpt: {
    productName: string;
    activeIngredient: string;
    listedEvents: string[];
    warnings: string;
  };
  duplicateCandidates: DuplicateCandidate[];
  gold: CaseGoldStandard;
}

export interface ChronologyEntry {
  id: string;
  date: string;
  event: string;
}

export interface QcChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  correctionNote: string;
}

export interface IcsrPayload {
  // Step 1: Validity & Day Zero
  hasPatient: boolean;
  hasReporter: boolean;
  hasProduct: boolean;
  hasEvent: boolean;
  isValidIcsr: 'yes' | 'no' | '';
  dayZero: string;
  validityNote: string;

  // Step 2: Duplicate Check
  duplicateReviewed: boolean;
  isDuplicate: 'yes' | 'no' | '';
  duplicateOfId: string;
  duplicateRationale: string;

  // Step 3: E2B(R3) Structured Data Entry
  adminSenderType: string;
  adminCountry: string;
  adminReportType: string;
  patientInitials: string;
  patientAge: string;
  patientAgeUnit: 'Years' | 'Months' | 'Days';
  patientSex: 'Male' | 'Female' | 'Unknown' | '';
  patientWeightKg: string;
  medicalHistory: string;
  reporterName: string;
  reporterQualification: string;
  suspectDrugName: string;
  suspectActiveIngredient: string;
  suspectAtcCode: string;
  suspectDose: string;
  suspectRoute: string;
  suspectIndication: string;
  drugStartDate: string;
  drugStopDate: string;
  actionTaken: string;
  concomitantMeds: string;
  eventVerbatim: string;
  eventOnsetDate: string;
  eventResolutionDate: string;
  eventOutcome: string;
  labTestsSummary: string;

  // Step 4: MedDRA & WHODrug Coding
  meddraLlt: string;
  meddraPt: string;
  meddraPtCode: string;
  meddraSoc: string;
  whoDrugCode: string;

  // Step 5: Assessment & Causality
  isSerious: 'yes' | 'no' | '';
  seriousnessCriteria: SeriousnessCriterion[];
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Unknown' | '';
  expectedness: ExpectednessStatus | '';
  dechallenge: 'Positive' | 'Negative' | 'Not applicable' | 'Unknown' | '';
  rechallenge: 'Positive' | 'Negative' | 'Not done' | 'Unknown' | '';
  whoUmc: WhoUmcCategory | '';
  naranjoAnswers: Record<string, 'yes' | 'no' | 'dk'>;
  naranjoTotal: number;
  reportingTimelineDays: string;

  // Step 6: Chronology & Safety Narrative
  chronology: ChronologyEntry[];
  narrative: string;

  // Step 7: Follow-Up Queries
  followUpNeeded: 'yes' | 'no' | '';
  followUpQuestions: string;

  // Step 8: Self-QC Checklist & Tracking
  qcChecklist: QcChecklistItem[];
  trackerStatus: 'Open' | 'Pending Follow-Up' | 'QC In Review' | 'Ready to Submit' | 'Submitted';
}

export interface GradeFeedbackItem {
  field: string;
  label: string;
  passed: boolean;
  isCritical: boolean;
  expected: string;
  actual: string;
  note: string;
}

export interface CaseGradeResult {
  accuracyScore: number;
  passedCount: number;
  totalChecks: number;
  criticalErrors: GradeFeedbackItem[];
  items: GradeFeedbackItem[];
  evaluatedAt: string;
}

export interface CaseWorkRecord {
  caseId: string;
  ownerId: string;
  status: 'draft' | 'submitted' | 'graded';
  isFinalExam: boolean;
  accuracyScore: number;
  criticalErrorCount: number;
  payload: IcsrPayload;
  grade?: CaseGradeResult;
  updatedAt?: string;
}

// Project 2: Literature Surveillance
export interface LiteratureAbstract {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  month: string;
  database: 'PubMed (Simulated)' | 'Embase (Simulated)' | 'Indian J Pharmacol (Simulated)';
  keywords: string[];
  abstract: string;
  isValidCandidate: boolean;
  goldDecision: 'include' | 'exclude' | 'escalate';
  goldReason: string;
  potentialDuplicateId?: string;
  extractedDrug?: string;
  extractedEvent?: string;
}

export interface LitSearchLogEntry {
  id: string;
  database: string;
  dateRun: string;
  booleanQuery: string;
  hitsCount: number;
  notes: string;
}

export interface LitScreeningEntry {
  abstractId: string;
  decision: 'unscreened' | 'include' | 'exclude' | 'escalate';
  rationale: string;
  duplicateCheckDone: boolean;
  duplicateMatchId: string;
  extractionSummary: string;
  escalationNote: string;
  promotedCaseId?: string;
}

export interface LiteratureWorkspaceState {
  searchLogs: LitSearchLogEntry[];
  screenings: Record<string, LitScreeningEntry>;
  findingsSummary: string;
}

// Project 3: PV Operations & Quality Desk
export interface OpsQueueItem {
  id: string;
  caseRef: string;
  drugEvent: string;
  source: string;
  country: string;
  dayZero: string;
  dueDate: string;
  seriousness: 'Serious' | 'Non-Serious';
  status: 'Intake' | 'Data Entry' | 'Pending Follow-Up' | 'QC In Review' | 'Submitted' | 'Overdue';
  missingDetails: string;
  owner: string;
  qcFlag?: string;
}

export interface OpsQueryLogEntry {
  id: string;
  caseRef: string;
  attempt: 1 | 2 | 3;
  question: string;
  sentDate: string;
  dueDate: string;
  status: 'Open' | 'Responded' | 'No Response' | 'Closed';
}

export interface OpsQcErrorEntry {
  id: string;
  caseRef: string;
  field: string;
  severity: 'Critical' | 'Major' | 'Minor';
  errorDescription: string;
  correctedValue: string;
  rootCause: string;
  status: 'Open' | 'Corrected' | 'Verified';
}

export interface OpsCapaEntry {
  id: string;
  deviationRef: string;
  issueTitle: string;
  classification: 'Critical' | 'Major' | 'Minor';
  rootCause: string;
  correction: string;
  correctiveAction: string;
  preventiveAction: string;
  owner: string;
  dueDate: string;
  status: 'Open' | 'In Progress' | 'Closed';
}

export interface OpsReconciliationItem {
  id: string;
  check: string;
  sourceCount: number;
  dbCount: number;
  discrepancyNote: string;
  reconciled: boolean;
}

export interface OpsQualityWorkspaceState {
  queue: OpsQueueItem[];
  queries: OpsQueryLogEntry[];
  reconciliation: OpsReconciliationItem[];
  qcErrors: OpsQcErrorEntry[];
  capas: OpsCapaEntry[];
  handoverNotes: string;
}

// Quiz & Signal Detection
export interface QuizQuestion {
  id: string;
  category: 'Fundamentals' | 'ICH & GVP' | 'PvPI / CDSCO' | 'Coding & Assessment' | 'Quality & Ops';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SignalScenario {
  id: string;
  drug: string;
  event: string;
  a: number; // Drug + Event
  b: number; // Drug + Other Events
  c: number; // Other Drugs + Event
  d: number; // Other Drugs + Other Events
  clinicalNote: string;
}

export interface AssessmentWorkspaceState {
  quizAnswers: Record<string, number>;
  quizSubmitted: boolean;
  quizScore: number;
  quizBestScore?: number;
  quizAttempts?: number;
  quizAttemptSeed?: string;
  quizTimeSpentSec?: number;
  quizCorrectCount?: number;
  quizTotalQuestions?: number;
  signalLabCompleted: boolean;
  signalNotes: string;
  signalScenarioIdx?: number;
  signalCells?: { a: number; b: number; c: number; d: number };
  vivaSelfChecks: Record<string, boolean>;
}

export interface TrainerReviewRecord {
  studentUid: string;
  trainerUid: string;
  vivaScore: number; // 0-15
  notes: string;
  completionStatus: 'in_progress' | 'reassessment_needed' | 'completed';
  updatedAt?: string;
}

export type AppView =
  | 'overview'
  | 'library'
  | 'icsr'
  | 'literature'
  | 'ops'
  | 'assessment'
  | 'guide'
  | 'admin';
